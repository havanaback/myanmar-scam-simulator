const fs=require('fs'),{join,dirname}=require('path'),{spawn}=require('child_process'),{createHash}=require('crypto')
const official={'qwen3.5:4b':3350000000,'qwen3.5:9b':6700000000}
const catalog={
 ...official,
 'qwen3:4b':['Qwen3-4B-GGUF/resolve/master/Qwen3-4B-Q4_K_M.gguf',2497280256,'7485fe6f11af29433bc51cab58009521f205840f5b4ae3a32fa7f92e8534fdf5'],
 'qwen2.5:1.5b':['Qwen2.5-1.5B-Instruct-GGUF/resolve/master/qwen2.5-1.5b-instruct-q4_k_m.gguf',1117320736,'6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e']
}
const size=p=>fs.statSync(p,{throwIfNoEntry:false})?.size||0
const manifest=m=>join('manifests-v2','ollama.com','library',...m.split(':'))
function has(dir,m){
 if(!dir||!Object.hasOwn(catalog,m))return false
 if(Object.hasOwn(official,m)){
  const paths=[manifest(m),join('manifests','registry.ollama.ai','library',...m.split(':'))]
  return paths.some(p=>{
   try{
    const doc=JSON.parse(fs.readFileSync(join(dir,p),'utf8'))
    return doc.layers.length>0&&[doc.config,...doc.layers].every(({digest,size:len})=>/^sha256:[a-f0-9]{64}$/.test(digest)&&len>0&&size(join(dir,'blobs',digest.replace(':','-')))===len)
   }catch{return false}
  })
 }
 const [,bytes,hash]=catalog[m]
 return size(join(dir,'blobs','sha256-'+hash))===bytes&&!!size(join(dir,manifest(m)))
}
async function pull(model,port,onUpdate,signal){
 if(!Object.hasOwn(official,model))throw Error('不支持此模型')
 const r=await fetch('http://127.0.0.1:'+port+'/api/pull',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model,stream:true}),redirect:'error',signal})
 if(!r.ok)throw Error('无法连接 Ollama 下载服务，请检查网络后重试。')
 const decoder=new TextDecoder(),layers=new Map()
 let buffer='',success=false,last=0
 for await(const chunk of r.body){
  const rows=(buffer+decoder.decode(chunk,{stream:true})).split('\n')
  buffer=rows.pop()
  for(const row of rows){
   if(!row.trim())continue
   const item=JSON.parse(row)
   if(item.error)throw Error('模型下载中断，请检查网络及磁盘空间后继续。')
   if(item.status==='success'){success=true;continue}
   if(item.digest&&item.total)layers.set(item.digest,{total:item.total,done:item.completed||0})
   if(Date.now()-last<240&&item.digest)continue
   last=Date.now()
   const list=[...layers.values()]
   const bytes=Math.max(official[model],list.reduce((n,b)=>n+b.total,0))
   const done=list.reduce((n,b)=>n+b.done,0)
   const status=/verif|writ|remov/.test(item.status)?'正在校验并保存模型…':layers.size?'正在从 Ollama 下载…':'正在获取模型清单…'
   onUpdate({model,bytes,done,status})
  }
 }
 if(!success)throw Error('连接中断，可点击下载继续。')
}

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
module.exports={install,has,catalog,official,pull}
