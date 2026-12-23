const max=33554432;
export async function readGame(file){
 if(!file.size||file.size>40*1024*1024)throw Error('Kies een lokaal bestand tot 40 MB.');
 const bytes=new Uint8Array(await file.arrayBuffer());
 if(bytes[0]!==80||bytes[1]!==75){
  if(bytes[178]!==150)throw Error('Geen GBA-ROM. Pak .7z of .rar eerst uit. DS-games werken hier niet.');
  return {bytes,name:/\.gba$/i.test(file.name)?file.name:file.name+'.gba'};
 }
 const view=new DataView(bytes.buffer),u=i=>view.getUint16(i,true),v=i=>view.getUint32(i,true);
 let end=bytes.length-22;
 while(end>=Math.max(0,bytes.length-65557)&&v(end)!==0x06054b50)end--;
 if(end<0||v(end)!==0x06054b50||u(end+10)>512)throw Error('Ongeldig of te groot ZIP-archief.');
 let pos=v(end+16),entry;
 for(let i=0;i<u(end+10);i++){
  if(v(pos)!==0x02014b50)throw Error('Beschadigde ZIP.');
  const name=new TextDecoder().decode(bytes.subarray(pos+46,pos+46+u(pos+28))).split('/').pop();
  if(/\.gba$/i.test(name)&&!name.startsWith('._')){
    if(entry)throw Error('Meerdere games in de ZIP. Pak hem uit en kies één .gba.');
    entry={name,method:u(pos+10),len:v(pos+24),size:v(pos+20),start:v(pos+42),crc:v(pos+16),encrypted:u(pos+8)&1};
  }
  pos+=46+u(pos+28)+u(pos+30)+u(pos+32);
 }
 if(!entry)throw Error('Geen .gba in de ZIP.');
 const {name,method,len,size,start,crc,encrypted}=entry;
 if(encrypted||len>max||![0,8].includes(method)||v(start)!==0x04034b50)throw Error('Pak de ZIP eerst uit en open het .gba-bestand.');
 const off=start+30+u(start+26)+u(start+28);
 if(off+size>end)throw Error('Onvolledige ZIP.');
 let output=bytes.slice(off,off+size);
 if(method===8){
  if(!globalThis.DecompressionStream)throw Error('Pak de ZIP uit op je telefoon en kies de .gba.');
  const reader=new Blob([output]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  output=new Uint8Array(len);let n=0;
  while(true){const {done,value}=await reader.read();if(done)break;if(n+value.length>len){await reader.cancel();throw Error('ZIP te groot.')}output.set(value,n);n+=value.length}
  if(n!==len)throw Error('Onvolledige game.');
 }
 let c=-1;const table=Uint32Array.from({length:256},(_,x)=>{for(let i=0;i<8;i++)x=x&1?0xedb88320^(x>>>1):x>>>1;return x});
 for(const b of output)c=table[(c^b)&255]^(c>>>8);
 if(output.length!==len||((~c)>>>0)!==crc)throw Error('Beschadigde game in ZIP.');
 return {bytes:output,name};
}
