import fs from 'node:fs';
function track(prefix){let data=fs.readFileSync(fs.readdirSync('.').find(f=>f.startsWith(prefix)&&f.endsWith('.wav')));if(data.toString('ascii',36,40)!=='data'||data.readUInt32LE(24)!==48000)throw Error("PCM required");return [data,new Int16Array(data.buffer,data.byteOffset+44,(data.length-44)/2)]}
let [wav,music]=track("music-120s"),[,fx]=track("music-16s");
let master=Float32Array.from(music,x=>x*.87);
let samples=[[.16,1.34,3],[2,2.5,.56],[3.985,4.7,2.5],[8.51,8.72,.51],[8.71,9.96,.59],[10.03,12.1,.76],[13.94,15.99,1.41]];
for(let [at,cue] of JSON.parse(fs.readFileSync('cues.json'))){
 const [a,b,g]=samples[cue];
 let p=Math.round(at*48000)*2,u=Math.round(a*48000)*2,len=Math.floor((b-a)*48000)*2;
 for(let i=0;i<len;i++)master[p+i]+=fx[u+i]*g*Math.min(1,i/320,(len-i)/Math.min(len*.2,13200));
}
let peak=0;for(let i=0;i<master.length;i++)peak=Math.max(peak,Math.abs(master[i]));
for(let i=0;i<master.length;i++)music[i]=Math.round(master[i]*Math.min(1,29800/peak)*Math.min(1,(master.length-i)/20000));
console.log('Source peak',peak,'PCM samples per channel',music.length/2);fs.writeFileSync('mix.wav',wav)
