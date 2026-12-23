// ---------------------------------------------------------------- 10.19: GB, GBC, NES and SNES picture
// The core draws its own small picture (160 x 144 for a Game Boy) into a hidden canvas. PocketFold takes
// that picture and enlarges it with ScaleFX (Sp00kyFox, MIT), which follows the lines of the drawing
// instead of blowing up squares. Run twice it gives 9 x 9 points per game pixel: 1440 x 1296 for GB and
// GBC, 2304 x 2016 for NES and SNES. That is brought back to the real pixels of the screen in one smooth step.
const SCALEFX = SCALEFX_SOURCES;
const BLIT_V = `#version 300 es
in vec4 VertexCoord;in vec4 TexCoord;out vec2 v;uniform float flip;
void main(){gl_Position=VertexCoord*vec4(1.0,flip,1.0,1.0);v=TexCoord.xy;}`;
// SNES: every game pixel arrives as 2 x 2 points; high-resolution parts are blended to one pixel, as a TV does.
const REDUCE_F = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D Texture;uniform vec4 crop;uniform vec2 full;
void main(){vec2 p=(crop.xy+v*crop.zw)/full;o=vec4(texture(Texture,p).rgb,1.0);}`;
const FINAL_F = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D Texture;uniform vec2 TextureSize,OutputSize,game;uniform float colour,grid,lines;
vec3 s(vec2 p){vec3 c=texture(Texture,p/TextureSize).rgb;return c*c;}
void main(){
 vec2 p=v*TextureSize,r=TextureSize/OutputSize;vec3 c;
 if(r.x>1.0){vec2 q=r*0.25;c=(s(p+q*vec2(-1.0,-1.0))+s(p+q*vec2(1.0,-1.0))+s(p+q*vec2(-1.0,1.0))+s(p+q))*0.25;}
 else{vec2 k=1.0/r,i=floor(p),f=p-i;c=s(i+clamp(f*k,0.0,0.5)+clamp((f-1.0)*k+0.5,0.0,0.5));}
 if(colour>0.0){float y=dot(c,vec3(0.2126,0.7152,0.0722));c=max(mix(vec3(y),c,1.0+0.32*colour),0.0);c=mix(c,c*c*(3.0-2.0*c),0.22*colour);}
 if(grid>0.0||lines>0.0){vec2 g=v*game;float l=max(c.r,max(c.g,c.b));vec3 d=c;
  if(grid>0.0){d*=1.0+0.42*grid*cos(6.2831853*(g.x-vec3(0.2,0.5,0.8)));d*=1.0+0.34*grid*cos(6.2831853*(g.y-0.5));}
  if(lines>0.0)d*=1.0+0.3*lines+0.55*lines*cos(6.2831853*(g.y-0.5));
  c=mix(d,c,0.45*max(grid,lines)*l*l);}
 o=vec4(sqrt(clamp(c,0.0,1.0)),1.0);
}`;
// source: { w, h } of one game picture; double: the canvas holds 2 x 2 points per game pixel.
function createUpscaler(canvas, source, onRestore) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  let P = null, sizes = '', chain = [], lost = false, last = false, crop = [0, 0, source.w, source.h];
  const look = { level: 9, colour: 0, grid: 0, lines: 0 };
  const compile = (type, text) => {
    const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('shader: ' + gl.getShaderInfoLog(s));
    return s;
  };
  const link = (v, f) => {
    const p = gl.createProgram(), u = {};
    gl.attachShader(p, compile(gl.VERTEX_SHADER, v)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, f));
    gl.bindAttribLocation(p, 0, 'VertexCoord'); gl.bindAttribLocation(p, 1, 'TexCoord'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('link: ' + gl.getProgramInfoLog(p));
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  };
  const target = (w, h, half, linear) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    if (w) gl.texImage2D(gl.TEXTURE_2D, 0, half ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, half ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
    const f = linear ? gl.LINEAR : gl.NEAREST;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    let fb = null;
    if (w) { fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); }
    return { t, fb, w, h };
  };
  const drop = (t) => { if (t) { gl.deleteTexture(t.t); if (t.fb) gl.deleteFramebuffer(t.fb); } };
  const setup = () => {
    P = null; sizes = ''; chain = [];
    const half = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    const head = (d) => '#version 300 es\n#define ' + d + '\nprecision highp float;\nprecision highp int;\n';
    const fx = SCALEFX.map((s) => { const b = s.replace(/^#version.*$/m, '').replace(/^#pragma parameter.*$/mg, ''); return link(head('VERTEX') + b, head('FRAGMENT') + b); });
    const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 0, 1, -1, 1, 0, -1, 1, 0, 1, 1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 16, 8);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); // the core's canvas is premultiplied already: a plain copy
    gl.disable(gl.BLEND); gl.disable(gl.DITHER);
    P = { half, fx, reduce: link(BLIT_V, REDUCE_F), final: link(BLIT_V, FINAL_F), raw: target(0, 0, false, true) };
  };
  const ident = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const draw = (prog, out, w, h, inputs, set) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, out); gl.viewport(0, 0, w, h); gl.useProgram(prog.p);
    let unit = 0;
    for (const [name, t] of inputs) {
      if (!prog.u[name + 'Texture'] && !prog.u[name]) continue;
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.uniform1i(prog.u[name + 'Texture'] || prog.u[name], unit++);
    }
    const u = prog.u;
    if (u.MVPMatrix) gl.uniformMatrix4fv(u.MVPMatrix, false, ident);
    if (u.OutputSize) gl.uniform2f(u.OutputSize, w, h);
    if (u.TextureSize) gl.uniform2f(u.TextureSize, inputs[0][1].w, inputs[0][1].h);
    if (u.InputSize) gl.uniform2f(u.InputSize, inputs[0][1].w, inputs[0][1].h);
    if (u.PassPrev5TextureSize) gl.uniform2f(u.PassPrev5TextureSize, inputs[1][1].w, inputs[1][1].h);
    if (u.PassPrev5InputSize) gl.uniform2f(u.PassPrev5InputSize, inputs[1][1].w, inputs[1][1].h);
    set?.(u);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  // textures for the picture itself and for each ScaleFX round
  const prepare = () => {
    const [, , w, h] = crop, rounds = look.level === 9 ? 2 : look.level === 3 ? 1 : 0, key = [w, h, rounds].join();
    if (key === sizes) return;
    for (const r of chain) r.forEach(drop);
    chain = [[target(w, h, false, rounds === 0)]];
    let a = w, b = h;
    for (let i = 0; i < rounds; i++) {
      chain.push([target(a, b, P.half), target(a, b, P.half), target(a, b), target(a, b), target(a * 3, b * 3, false, i === rounds - 1)]);
      a *= 3; b *= 3;
    }
    sizes = key;
  };
  const render = () => {
    if (!P || lost || !last) return;
    prepare();
    let cur = chain[0][0];
    draw(P.reduce, cur.fb, cur.w, cur.h, [['', P.raw]], (u) => {
      gl.uniform1f(u.flip, 1); gl.uniform4f(u.crop, ...crop); gl.uniform2f(u.full, source.w, source.h);
    });
    for (let i = 1; i < chain.length; i++) {
      const [m, s, r, l, o] = chain[i], src = cur, fx = P.fx;
      draw(fx[0], m.fb, m.w, m.h, [['', src]]);
      draw(fx[1], s.fb, s.w, s.h, [['', m]]);
      draw(fx[2], r.fb, r.w, r.h, [['', s], ['PassPrev2', m]]);
      draw(fx[3], l.fb, l.w, l.h, [['', r]]);
      draw(fx[4], o.fb, o.w, o.h, [['', l], ['PassPrev5', src]]);
      cur = o;
    }
    draw(P.final, null, canvas.width, canvas.height, [['', cur]], (u) => {
      gl.uniform1f(u.flip, -1); gl.uniform2f(u.game, crop[2], crop[3]);
      gl.uniform1f(u.colour, look.colour); gl.uniform1f(u.grid, look.grid); gl.uniform1f(u.lines, look.lines);
    });
  };
  setup();
  // Android may take the graphics context away while the browser is in the background.
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; last = false; try { setup(); onRestore?.(); } catch (e) { console.warn(e); } });
  return {
    look,
    // a new picture from the core
    frame(src) {
      if (!P || lost) return;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, P.raw.t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      last = true; render();
    },
    crop(l, t, r, b) { crop = [l, t, source.w - l - r, source.h - t - b]; },
  };
}
