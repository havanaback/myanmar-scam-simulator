const p=require('node:path'),sherpa=require('sherpa-onnx-node')
const path=f=>p.join(process.argv[2],f)
let tts
const {perform}=require('./performance.cjs')
function load(){
 if(!tts)tts=new sherpa.OfflineTts({model:{kokoro:{model:path('model.onnx'),tokens:path('tokens.txt'),voices:path('voices.bin'),lexicon:path('lexicon-zh.txt')+','+path('lexicon-us-en.txt')},numThreads:4,provider:'cpu',debug:0},maxNumSentences:1,silenceScale:.68})
}
function synth(data){
 const {id,text,who,anger}=data
 load()
 const shape=perform(data),{speed}=shape
 const sid=[3,61,17,78][who]
 const spoken=text.replace(/GAME-|GIFT-|STAR-|DATE-/g,'号码，').replace(/[0-9]/g,x=>'零一二三四五六七八九'[x]).replace(/-/g,'，').replace(/[。！]$/,anger>=60?'！':'。')
 const {samples,sampleRate}=tts.generate({text:spoken,sid,speed,enableExternalBuffer:false})
 if(!samples.length)throw Error('empty voice')
 let left=0,right=samples.length
 while(left<right&&Math.abs(samples[left])<.0025)left++
 while(right>left&&Math.abs(samples[right-1])<.0025)right--
 left=Math.max(0,left-1056);right=Math.min(samples.length,right+1536)
 return {id,pcm:Buffer.from(samples.buffer,samples.byteOffset+left*4,(right-left)*4).toString('base64'),sampleRate,...shape,anger,index:data.index||0}

}
if(process.parentPort)process.parentPort.on('message',({data})=>{
 try{if(data.preload){load();return}process.parentPort.postMessage(synth(data))}catch{process.parentPort.postMessage({id:data.id,error:true})}
})
else if(require.main===module)for(let i=0;i<4;i++){
 const t=Date.now(),a=synth({text:'你好，我想问问，过了午夜还能使用这张票吗？',who:i,anger:0})
 const f=Buffer.from(a.pcm,'base64')
 console.log(i,a.sampleRate,f.length/4/a.sampleRate,Date.now()-t)
 require('fs').writeFileSync('voice'+i+'.pcm',f)
}



module.exports={synth}
