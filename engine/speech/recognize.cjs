const path=require('path'),s=require('sherpa-onnx-node')
const asset=x=>path.join(__dirname,'../asr',x)
let model
function load(){
 if(!model)model=new s.OfflineRecognizer({featConfig:{sampleRate:16000,featureDim:80},modelConfig:{senseVoice:{model:asset('model.int8.onnx'),language:'zh',useInverseTextNormalization:1},tokens:asset('tokens.txt'),numThreads:4,provider:'cpu',debug:0}})
}
function decode({pcm,sampleRate}){
 load()
 const b=Buffer.from(pcm,'base64'),stream=model.createStream()
 stream.acceptWaveform({samples:new Float32Array(b.buffer,b.byteOffset,b.length/4),sampleRate})
 model.decode(stream)
 return model.getResult(stream).text.replace(/<\|.*?\|>/g,'').trim()
}
if(process.parentPort)process.parentPort.on('message',({data})=>{
 try{if(data.preload){load();return}process.parentPort.postMessage({text:decode(data)})}catch{process.parentPort.postMessage({error:'本地中文识别启动失败，请检查安装文件。'})}
})
else console.log(decode({pcm:require('fs').readFileSync('voice0.pcm').toString('base64'),sampleRate:24000}))
