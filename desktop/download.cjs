const fs=require('fs'),{join,dirname}=require('path'),{spawn}=require('child_process'),{createHash}=require('crypto')
const catalog={
 'qwen3:4b':['Qwen3-4B-GGUF/resolve/master/Qwen3-4B-Q4_K_M.gguf',2497280256,'7485fe6f11af29433bc51cab58009521f205840f5b4ae3a32fa7f92e8534fdf5'],
 'qwen2.5:1.5b':['Qwen2.5-1.5B-Instruct-GGUF/resolve/master/qwen2.5-1.5b-instruct-q4_k_m.gguf',1117320736,'6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e']
}
const size=p=>fs.statSync(p,{throwIfNoEntry:false})?.size||0
const manifest=m=>join('manifests-v2','ollama.com','library',...m.split(':'))
function has(dir,m){const [,bytes,hash]=catalog[m];return !!dir&&size(join(dir,'blobs','sha256-'+hash))===bytes&&!!size(join(dir,manifest(m)))}
async function install(model,target,base,onUpdate,signal){
 if(!Object.hasOwn(catalog,model))throw Error('不支持此模型')
 const [suffix,bytes,hash]=catalog[model],file=join(target,'blobs','sha256-'+hash),part=file+'.part'
 fs.mkdirSync(dirname(file),{recursive:true})
 if(size(part)>bytes)fs.truncateSync(part)
 const stat=fs.statfsSync(target)
 if(stat.bavail*stat.bsize<bytes-size(part)+50000000)throw Error('磁盘空间不足')
 const update=()=>onUpdate({model,bytes,done:size(part),status:'下载中'})
 update()
 const timer=setInterval(update,450)
 try{
 if(size(part)<bytes)await new Promise((ok,fail)=>{
  const child=spawn(join(process.env.SystemRoot,'System32','curl.exe'),['-q','--proto','=https','--fail','-sSL','--retry','3','--retry-delay','2','--connect-timeout','15','--speed-time','35','--speed-limit','1024','-C','-','-o',part,'https://modelscope.cn/models/Qwen/'+suffix],{signal,windowsHide:true,stdio:'ignore'})
  child.on('error',fail);child.on('close',n=>n===0?ok():fail(Error('下载暂停，请检查网络后继续下载。')))
 })
 }finally{clearInterval(timer)}
 signal.throwIfAborted()
 onUpdate({model,bytes,done:size(part),status:'正在校验 SHA-256'})
 const digest=createHash('sha256')
 for await(const b of fs.createReadStream(part,{signal}))digest.update(b)
 if(size(part)!==bytes||digest.digest('hex')!==hash){
  if(size(part)>=bytes||size(part)<100000)fs.truncateSync(part)
  throw Error('模型校验失败，请重新下载。')
 }
 signal.throwIfAborted()
 fs.renameSync(part,file)
 for(const folder of ['blobs','metadata'])fs.cpSync(join(base,folder),join(target,folder),{recursive:true,force:false})
 fs.mkdirSync(dirname(join(target,manifest(model))),{recursive:true})
 fs.copyFileSync(join(base,manifest(model)),join(target,manifest(model)))
}
module.exports={install,has,catalog}
