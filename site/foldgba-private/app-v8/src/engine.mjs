// BESCHERMD. Enige bestand dat EmulatorJS (EJS_*) kent. Een pagina draait een game;
// voor een andere game moet de pagina herladen.
const BASE = new URL('api.php?route=file&name=vendor/emulatorjs/', document.baseURI).href;
const INDEX = { b: 0, select: 2, start: 3, up: 4, down: 5, left: 6, right: 7, a: 8, l: 10, r: 11 };
const fail = (code, text) => Object.assign(new Error(text), { code });

function createEngine() {
  let ffRatio=null, used = false, gm = null;
  const live = () => { if (!gm) throw fail('NOT_RUNNING', 'Er draait geen game.'); return gm; };
  return {
    // save: eerder bewaarde in-game save (Uint8Array) of null.
    async start({ container, rom, id, save = null, colors = true, rewind = false }) {
      if (used) throw fail('RELOAD_NEEDED', 'Herlaad de pagina voor een andere game.');
      const status = await fetch('api.php?route=file&name=vendor/status.json').then(r => r.json()).catch(() => ({}));
      if (!status.installed) throw fail('EMULATOR_MISSING', 'Emulator niet bereikbaar. Controleer je sessie en start de apparaatcontrole.');
      used = true;
      const mount = document.createElement('div');
      mount.id = 'ejs-mount';
      const css = document.createElement('style');
      css.textContent = '#ejs-mount{width:100%;height:100%}.ejs_virtualGamepad_parent,.ejs_virtualGamepad_open,.ejs_menu_bar,.ejs_context_menu{display:none!important}';
      document.head.append(css);
      container.append(mount);
      const none = { 0: {}, 1: {}, 2: {}, 3: {} };
      Object.assign(window, {
        EJS_player: '#ejs-mount', EJS_core: 'mgba', EJS_pathtodata: BASE, EJS_gameName: id,
        EJS_gameUrl: new File([rom], id + '.gba'), EJS_startOnLoaded: true, EJS_threads: false,
        EJS_noAutoFocus: true, EJS_volume: 0.5, EJS_disableLocalStorage: true, EJS_disableAutoLang: false,
        EJS_defaultControls: none, EJS_backgroundColor: '#111111',
        EJS_defaultOptions: { rewindEnabled: rewind ? 'enabled' : 'disabled', mgba_color_correction: colors ? 'GBA' : 'OFF' }
      });
      await new Promise((ok, no) => {
        const timer=setTimeout(()=>no(new Error('Starten duurt te lang. Herlaad en probeer opnieuw.')),35000);
        window.EJS_onGameStart = ()=>{clearTimeout(timer);ok()};
        const s = document.createElement('script');
        s.src = BASE + 'loader.js';
        s.onerror = () => no(fail('EMULATOR_MISSING', 'De emulator kon niet laden.'));
        document.head.append(s);
      });
      gm = window.EJS_emulator.gameManager;
      if (save) {
        gm.writeFile(gm.getSaveFilePath(), save);
        gm.loadSaveFiles();
        gm.restart();
      }
    },
    press(button) { if (gm) gm.simulateInput(0, INDEX[button], 1); },
    release(button) { if (gm) gm.simulateInput(0, INDEX[button], 0); },
    saveState: () => live().getState(),
    loadState: bytes => live().loadState(bytes),
    setFastForward(on, speed = 3) { const g=live(), e=window.EJS_emulator;
      if(!on){e.handleSpecialOptions('fastForward','disabled');return}
      if(ffRatio!==speed){
        if(e.isFastForward)e.handleSpecialOptions('ff-ratio',String(speed));
        else g.setFastForwardRatio(speed);
        ffRatio=speed;
      }
      if(!e.isFastForward)e.handleSpecialOptions('fastForward','enabled'); },
    setRewind: on => live().simulateInput(0, 28, on ? 1 : 0),
    // crisp | smooth | crt. Het lcd-raster doet de CSS.
    setFilter: name => { live(); window.EJS_emulator.enableShader({ smooth: '2xScaleHQ.glslp', crt: 'crt-easymode.glslp' }[name] || 'disabled'); },
    setColors: on => live().setVariable('mgba_color_correction', on ? 'GBA' : 'OFF'),
    setPaused: on => live().toggleMainLoop(on ? 0 : 1),
    restart: () => live().restart(),
    volume: v => window.EJS_emulator.setVolume(v), setMuted: on => { live(); window.EJS_emulator.setVolume(on ? 0 : 0.5); },
    getSave: () => live().getSaveFile()
  };
}
export const engine = createEngine();
