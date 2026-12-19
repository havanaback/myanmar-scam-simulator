import {sample,levels,clear} from './levels'
let active
export function stop(abort=false){active?.(abort)}
export async function capture(){
 const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false})
 let ctx
 try{
  ctx=new AudioContext({sampleRate:16000})
  await ctx.resume()
  const input=ctx.createMediaStreamSource(stream),node=ctx.createScriptProcessor(1024,1,1)
  const samples=new Float32Array(16000*12)
  let n=0,heard=0
  await new Promise(resolve=>{
   const timer=setTimeout(()=>active?.(),12500)
   active=cancel=>{if(cancel)n=0;clearTimeout(timer);node.onaudioprocess=null;resolve()}
   node.onaudioprocess=e=>{
    const data=e.inputBuffer.getChannelData(0)
    sample(levels.mic,data)
    samples.set(data.subarray(0,samples.length-n),n);n=Math.min(n+data.length,samples.length)
    if(data.some(v=>Math.abs(v)>.032))heard=n
    if(n>=samples.length||heard>4000&&n-heard>11400)active()
   }
   input.connect(node);node.connect(ctx.destination)
  })
  if(n<3200||!heard)return {}
  let s='',raw=new Uint8Array(samples.buffer,0,n*4)
  for(let k=0;k<raw.length;k+=8192)s+=String.fromCharCode(...raw.subarray(k,k+8192))
  return {pcm:btoa(s),sampleRate:16000}
 }finally{clear(levels.mic);active=null;stream.getTracks().forEach(t=>t.stop());await ctx?.close()}
}
