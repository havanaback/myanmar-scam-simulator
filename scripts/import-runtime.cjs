const path=require('node:path'),fs=require('node:fs')
if(!process.argv[2])throw Error('Pass the installed resources/engine folder as the first argument')
const source=path.resolve(process.argv[2]),dest=path.resolve(__dirname,'../engine')
const parts=['ollama.exe','lib','asr','voices','catalog',...fs.readdirSync(source).filter(n=>/license.*\.txt$/i.test(n))]
for(const item of [...parts,'voices/model.onnx','asr/model.int8.onnx','catalog/manifests-v2']){
 if(!fs.existsSync(path.join(source,item)))throw Error('Missing runtime file '+item)
}
if(fs.realpathSync(source)===fs.realpathSync(dest))throw Error('Choose the installed copy as source')
for(const name of parts){
 fs.cpSync(path.join(source,name),path.join(dest,name),{recursive:true,filter:file=>{
  const info=fs.lstatSync(file)
  if(info.isSymbolicLink()||info.size>400*1024*1024||/\.(gguf|safetensors|pem|key|env|log)$/i.test(file))throw Error('Unexpected runtime file')
  return true
 }})
}
console.log('Runtime ready. Run npm ci --prefix engine/speech to install the speech bindings.')
