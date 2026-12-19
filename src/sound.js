import {sample,levels,clear} from './levels'
import {useEffect,useRef} from 'react'
let ctx,level
function init(on){
 if(!ctx){ctx=new AudioContext();level=ctx.createGain();level.connect(ctx.destination)}
 level.gain.value=on?.34:0
 if(ctx.state==='suspended')ctx.resume().catch(()=>{})
}
function note(f,d,at=0,amp=.15,wave='sine',end=f){
 const t=ctx.currentTime+at,o=ctx.createOscillator(),v=ctx.createGain()
 o.type=wave;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+d)
 v.gain.setValueAtTime(.00001,t);v.gain.exponentialRampToValueAtTime(amp,t+.013);v.gain.exponentialRampToValueAtTime(.00001,t+d)
 o.connect(v);v.connect(level);o.start(t);o.stop(t+d+.01)
}
export function useSound(phase,enabled,punish,queued){
 const previous=useRef('')
 useEffect(()=>{
  if(enabled==null)return
  init(enabled)
  const old=previous.current;previous.current=phase
  if(!enabled)return
  if(phase==='ring'){
   let n=0
   function ring(){for(let j=0;j<12;j++){const t=j*.071+(j>5?.15:0),f=j%2?1280:1060;note(f,.22,t,.21);note(f*1.48,.17,t,.11);note(f*2.46,.205,t,.066);note(400,.035,t,.07,'triangle',85)}}
   ring();const id=setInterval(ring,2300)
   return ()=>clearInterval(id)
  }
  if(old==='live'&&['lost','won'].includes(phase)){
   note(220,.12,0,.35,'triangle',60)
   note(570,.055,.02,.25,'square',145)
   for(const [f,v] of [[1220,.19],[1243,.13],[2470,.09],[3380,.05],[4840,.02]])note(f,2.25,.066,v,'sine',f*.996)
   if(phase==='won'){[660,830,990,1320].forEach((f,j)=>note(f,.33,.87+j*.085,.21))}
   if(punish){
    for(let j=0;j<16;j++)note(160+Math.random()*380,.12,1.5+j*.09,.15,'sawtooth',55)
    for(let j=0;j<29;j++)note(108-j*1.5,.19,4.1+j*.051,.31,'triangle',39)
    note(110,.8,5.75,.2,'square',58)
   }
  }
 },[phase,enabled,queued])
}

const voices=new Set()
let until=0,analyser,frame,captionKey='',showCaption,failSafe
const timings=new Map()
function release(){
 clearTimeout(failSafe)
 timings.clear();captionKey='';showCaption?.(null)
}
function advanceCaption(){
 const t=ctx.currentTime
 for(const {start,end,key,from,to} of timings.values()){
  if(t<start||key!==captionKey)continue
  const progress=Math.min(1,(t-start)/Math.max(.02,end-start))
  const n=from+Math.max(1,Math.floor((to-from)*progress))
  showCaption(prev=>prev?.key===key&&prev.n<n?{key,n}:prev)
 }
}
function watchDelay(){
 clearTimeout(failSafe)
 failSafe=setTimeout(release,12000)
}
function idle(set){
 clear(levels.caller);cancelAnimationFrame(frame);frame=0
 document.documentElement.style.removeProperty('--jaw')
 set(false)
}
export function listenVoice(d,set,caption){
 showCaption=caption
 if(d?.begin){
  release();captionKey=d.key;showCaption({key:d.key,n:0});watchDelay()
  return
 }
 if(d?.release){release();return}
 if(!d){
  for(const v of voices){v.onended=null;v.stop();v.disconnect()}
  voices.clear();until=0;release();idle(set);return
 }
 if(!ctx)init(true)
 if(ctx.state==='suspended')ctx.resume().catch(()=>{})
 if(!analyser){
  analyser=ctx.createAnalyser();analyser.fftSize=512;analyser.connect(ctx.destination)
 }
 const raw=Uint8Array.from(atob(d.pcm),x=>x.charCodeAt(0))
 const data=new Float32Array(raw.buffer)
 const buf=ctx.createBuffer(1,data.length,d.sampleRate);buf.copyToChannel(data,0)
 const src=ctx.createBufferSource(),gain=ctx.createGain(),tone=ctx.createBiquadFilter()
 tone.type='peaking';tone.frequency.value=2200;tone.Q.value=.7;tone.gain.value=d.anger>=60?2:1
 src.buffer=buf
 const start=Math.max(ctx.currentTime+.008,until)
 const pitch=d.pitch||1,tail=d.tail||0
 const ramp=Math.min(.19,buf.duration/pitch*.18)
 const end=start+buf.duration/pitch-ramp*tail/2
 src.playbackRate.value=pitch
 src.playbackRate.setValueAtTime(pitch,end-ramp)
 src.playbackRate.linearRampToValueAtTime(pitch*(1+tail),end)
 const volume=.79*(d.volume||1)
 gain.gain.setValueAtTime(0,start)
 gain.gain.linearRampToValueAtTime(volume,start+.009)
 gain.gain.setValueAtTime(volume,Math.max(start+.01,end-.026))
 gain.gain.linearRampToValueAtTime(0,end)
 until=end+(d.gap??.1)
 src.connect(tone);tone.connect(gain);gain.connect(analyser)
 if(d.key&&d.key===captionKey){
  clearTimeout(failSafe)
  timings.set(src,{key:d.key,from:d.from,to:d.to,start,end})
 }
 voices.add(src);set(true)
 src.onended=()=>{
  if(timings.delete(src)&&d.key===captionKey){
   showCaption(prev=>prev?.key===d.key&&prev.n<d.to?{key:d.key,n:d.to}:prev)
   if(!timings.size)watchDelay()
  }
  voices.delete(src);src.disconnect();tone.disconnect();gain.disconnect()
  if(!voices.size)idle(set)
 }
 src.start(start)
 if(!frame){
  const samples=new Float32Array(analyser.fftSize)
  let jaw=1
  function measure(){
   advanceCaption()
   analyser.getFloatTimeDomainData(samples);sample(levels.caller,samples)
   let rms=0
   for(const n of samples)rms+=n*n
   jaw=jaw*.38+.62*(1+Math.min(1.8,Math.sqrt(rms/samples.length)*18))
   document.documentElement.style.setProperty('--jaw',jaw.toFixed(2))
   frame=requestAnimationFrame(measure)
  }
  measure()
 }
}
