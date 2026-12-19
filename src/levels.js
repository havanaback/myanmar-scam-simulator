import React,{useRef,useEffect} from 'react'
// Store amplitudes only. Raw microphone audio stays in the recognizer path.
function channel(){return {level:0,columns:new Float32Array(30)}}
export const levels={mic:channel(),caller:channel(),typed:0,until:0}
export function textGesture(text){
 levels.typed=performance.now()
 levels.until=levels.typed+Math.max(1050,Math.min(4250,Array.from(text).length*138))
}
export function sample(bus,samples){
 const n=bus.columns.length
 let total=0
 for(let j=0;j<n;j++){
  const from=Math.floor(samples.length*j/n),to=Math.floor(samples.length*(j+1)/n)
  let energy=0
  for(let i=from;i<to;i++)energy+=samples[i]*samples[i]
  total+=energy
  const v=Math.min(1,Math.max(0,Math.sqrt(energy/(to-from))-.003)*11)
  bus.columns[j]=Math.max(bus.columns[j]*.63,v)
 }
 const level=Math.max(0,Math.min(1,(Math.sqrt(total/samples.length)-.003)*13))
 bus.level=Math.max(bus.level*.52,level)
}
export function clear(bus){bus.columns.fill(0);bus.level=0}
export function Meter({source}){
 const ref=useRef()
 useEffect(()=>{
  const c=ref.current.getContext('2d')
  let frame,was=-1,last=0
  function paint(t){
   frame=requestAnimationFrame(paint)
   if(t-last<30)return
   last=t
   const {columns,level}=levels[source]
   if(!level&&!was)return
   was=level
   c.clearRect(0,0,600,50)
   c.fillStyle=source==='mic'?'#ff9056':'#54afff'
   for(let j=0;j<30;j++){
    const h=4+Math.round(40*columns[j])
    c.fillRect(4+20*j,48-h,8,h)
   }
  }
  paint(0)
  return ()=>cancelAnimationFrame(frame)
 },[source])
 return React.createElement('canvas',{className:'levels '+(source==='caller'?'voicebars':source),ref,width:600,height:50,'aria-label':source==='mic'?'我的音量':'对方音量'})
}
