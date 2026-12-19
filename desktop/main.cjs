const {utilityProcess,app,BrowserWindow,ipcMain,safeStorage,shell,dialog,session}=require('electron')
const path=require('node:path'), fs=require('node:fs')
const {spawn}=require('node:child_process')
const {setTimeout:delay}=require('node:timers/promises')
const {phrases}=require('./phrases.cjs')
const rates=[.85,.95,1,1.1,1.2]
const Tasks=require('./tasks.cjs')
const G=require('./game.cjs'),AI=require('./ai.cjs')
const join=path.join
const base=app.isPackaged?process.resourcesPath:join(__dirname,'..')
const home=process.env.PORTABLE_EXECUTABLE_DIR|| (app.isPackaged?path.dirname(process.execPath):join(base,'../outputs'))
const settings=join(app.getPath('userData'),'line.json')
const logs=app.getPath('logs')
const Room=require('./room.cjs'),download=require('./download.cjs'),privateModels=join(app.getPath('userData'),'models')
let servicePort=11435
let win,g=G.outgoing(),busy=false,controller,voice,server,startedDir,status=[],amount=0
const progress=join(app.getPath('userData'),'market.json')
let profile=Tasks.account()
try{profile=Tasks.account(JSON.parse(fs.readFileSync(progress,'utf8')))}catch{}
function storeMarket(){fs.mkdirSync(path.dirname(progress),{recursive:true});fs.writeFileSync(progress,JSON.stringify(profile))}
let cfg={follow:true,rate:1,fx:true,limit:180,backend:'ollama',model:AI.models[2],tts:true,secret:'',dir:''}
try{let s=JSON.parse(fs.readFileSync(settings,'utf8'))
 cfg={follow:s.follow!==false,rate:rates.includes(s.rate)?s.rate:1,fx:s.fx!==false,limit:[90,180,300].includes(s.limit)?s.limit:180,backend:s.backend==='deepseek'?'deepseek':'ollama',model:AI.models.includes(s.model)?s.model:AI.models[0],tts:s.speechV2?s.tts:true,secret:s.secret||'',dir:s.dir||''}
}catch{}
function save(){
 fs.mkdirSync(path.dirname(settings),{recursive:true})
 fs.writeFileSync(settings,JSON.stringify({...cfg,speechV2:true}))
}
function note(event){
 try{fs.mkdirSync(logs,{recursive:true});fs.appendFileSync(join(logs,'switchboard.log'),new Date().toISOString()+' '+event+'\n')}catch{}
}
function key(){
 try{return cfg.secret?safeStorage.decryptString(Buffer.from(cfg.secret,'base64')):''}catch{return ''}
}
function localDir(){
 let installed=''
 try{installed=fs.readFileSync(join(base,'model-path.txt'),'utf16le').replace(/^\uFEFF/,'')}catch{}
 return [cfg.dir,privateModels,join(home,'LocalAI'),installed].find(p=>Object.keys(download.catalog).some(m=>download.has(p,m)))
}
async function launch(dir){
 if(!dir||server)return
 servicePort=await require('./local-port.cjs')(servicePort)
 const bin=join(base,'engine','ollama.exe')
 if(!fs.existsSync(bin))return
 const root=join(app.getPath('userData'),'engine')
 fs.mkdirSync(root,{recursive:true})
 const child=spawn(bin,['serve'],{cwd:root,windowsHide:true,stdio:'ignore',env:{...process.env,USERPROFILE:root,HOME:root,OLLAMA_MODELS:dir,OLLAMA_HOST:'127.0.0.1:'+servicePort,OLLAMA_NO_CLOUD:'1',OLLAMA_CONTEXT_LENGTH:'4096',OLLAMA_KEEP_ALIVE:'10m'}})
 server=child;startedDir=dir
 const clear=()=>{if(server===child){server=null;startedDir=null}}
 child.on('exit',clear);child.on('error',clear)
 for(let i=0;i<30&&server;i++){await delay(190);if(await AI.detect(servicePort))break}
}
let checking
async function scan(){
 if(checking)return checking
 checking=(async()=>{
  const dir=localDir()
  if(server&&dir&&startedDir!==dir){server.kill();server=null;await delay(650)}
  let [other,own]=await Promise.all([AI.detect(),server?AI.detect(servicePort):null])
  if(cfg.backend==='ollama'&&dir&&!own&&(!other?.includes(cfg.model)||AI.models.slice(2).includes(cfg.model))){
   await launch(dir);own=await AI.detect(servicePort)
  }
  status=[{port:servicePort,list:own},{port:11434,list:other}]
  if(!fs.existsSync(settings)||cfg.backend==='ollama'&&!status.some(s=>s.list?.includes(cfg.model))){
   const first=[...AI.models.slice(2),...AI.models.slice(0,2)].find(m=>other?.includes(m)||own?.includes(m))
   if(first){cfg.model=first;if(dir)cfg.dir=dir;save()}
  }
 })().finally(()=>checking=null)
 return checking
}
function info(){
 const route=status.find(s=>s.list?.includes(cfg.model))
 return {follow:cfg.follow,rate:cfg.rate,limit:cfg.limit,fx:cfg.fx,backend:cfg.backend,model:cfg.model,models:AI.models,installed:AI.models.filter(m=>status.some(s=>s.list?.includes(m))),connected:status.some(s=>s.list),hasKey:!!key(),tts:cfg.tts,ready:cfg.backend==='deepseek'?!!key():!!route,port:route?.port,version:app.getVersion(),local:!!localDir()}
}
function send(topic,data){if(win&&!win.isDestroyed())win.webContents.send(topic,data)}
let paused=false,pending='',partial='',remote=null,nextCall=0,ringEnd=0,job,transfer=null,readyOnce=false
function schedule(){nextCall=Date.now()+35000+Math.random()*35000;ringEnd=0}
function reset(){
 controller?.abort();mute();remote=null;pending=partial=''
 g=G.outgoing(g.who,room.role==='host');schedule()
 if(profile.bankrupt&&!room.role){G.lose(g,'被骗出局','游戏星卡已失效');g.end-=8000}
 prepare()
}
const room=new Room(o=>{
 if(room.role==='host'){
  if(o.op==='message'){
   if(g.phase!=='live'||busy)room.send({reject:o.val})
   else talk(o.val,2).then(r=>{if(r?.error)room.send({reject:o.val})}).catch(()=>note('room reply failed'))
  }
  if(o.op==='search'&&!busy){G.search(g);push()}
 }else{
  if(o.reject){send('rejected',o.reject);return}
  const old=remote
  if(Number.isFinite(o.clock)){
   const shift=Date.now()-o.clock
   for(const k of ['start','end','deadline','next'])if(o.game[k])o.game[k]+=shift
  }
  remote=o
  if(remote.busy||remote.game.phase!=='live')mute()
  else if(remote.game.lastLine&&remote.game.phase==='live'&&(!old||old.game.lastLine!==remote.game.lastLine))speak(remote.game.lastLine,remote.game)
  push()
 }
},()=>{if(!room.role)reset();push()})
function state(){
 const data={game:G.view(g),busy,pending,partial,clock:Date.now()}
 return {...(remote||data),amount:profile.balance,profile,room:room.info()}
}
let lastSent=0,lastSync=0
function push(){
 const a=state();send('state',a)
 if(room.role==='host'&&room.connected){
  const {game,busy,pending,partial,clock}=a
  if(!room.internet||!busy||!partial||clock-lastSync>=550){
   lastSync=clock;room.send({state:{game,busy,pending,partial,clock}})
  }
 }
}
function tick(){
 checkClock()
 if(room.role||busy||profile.bankrupt||!readyOnce||paused||job)return
 if(g.phase==='idle'&&Date.now()>=nextCall){
  if(!info().ready){schedule();return}
  const mode=g.mode;g=G.create(g.who);Tasks.choose(g,mode);ringEnd=Date.now()+20000;prepare();push()
 }else if(g.phase==='ring'&&Date.now()>ringEnd){reset();push()}
}
function notifyTransfer(d){transfer=d;send('download',d)}
async function fetchModel(m){
 if(job||!Object.hasOwn(download.catalog,m))return
 job=new AbortController()
 try{
  const dir=localDir()||privateModels
  if(Object.hasOwn(download.official,m)&&!download.has(dir,m)){
   fs.mkdirSync(dir,{recursive:true})
   notifyTransfer({model:m,status:'正在连接 Ollama 模型库…'})
   if(server&&startedDir!==dir){server.kill();server=null;await delay(500)}
   if(!server)await launch(dir)
   if(!server)throw Error('本地服务启动失败，请重新打开游戏。')
   await download.pull(m,servicePort,notifyTransfer,job.signal)
   job.signal.throwIfAborted()
  }else if(!download.has(dir,m))await download.install(m,dir,join(base,'engine','catalog'),notifyTransfer,job.signal)
  cfg.dir=dir;cfg.backend='ollama';cfg.model=m;save()
  notifyTransfer({model:m,status:'正在启动模型…'})
  await scan()
  const a=info();send('config',a);prepare();schedule()
  notifyTransfer({status:a.ready&&a.model===m?'模型已就绪，可以拨号。':'下载完成，请重新检测本地服务。'})
 }catch(e){notifyTransfer({status:job.signal.aborted?'已暂停，再次点击即可续传。':/^[一-龥]/.test(e.message)?e.message:'下载失败，请检查网络与磁盘写入权限。'})}
 finally{job=null}
}
let continuation
function cancelFollow(){continuation?.abort();continuation=null}
let engine,seq=0,inflight,queue=[]
function mute(){
 cancelFollow();seq++;queue=[];voice?.kill();voice=null;send('audio',null)
}
function getEngine(){
 if(engine)return engine
 const dir=join(base,'engine'),lib=join(dir,'speech','worker.cjs')
 if(!fs.existsSync(join(dir,'voices','model.onnx'))||!fs.existsSync(lib))return
 const worker=engine=utilityProcess.fork(lib,[join(dir,'voices')],{stdio:'ignore',serviceName:'角色语音'})
 worker.on('message',d=>{
  if(engine!==worker||!inflight||d.id!==inflight.id)return
  const job=inflight;inflight=null
  if(job.id===seq){
   if(d.error)fallback(job.text,job)
   else send('audio',{...d,key:job.key,from:job.from,to:job.to})
  }
  dispatch()
 })
 worker.on('exit',()=>{
  if(engine!==worker)return
  engine=null
  const remaining=[inflight,...queue].filter(j=>j&&j.id===seq)
  inflight=null;queue=[]
  if(remaining.length)fallback(remaining.map(j=>j.text).join(''),remaining[0])
 })
 return worker
}
function dispatch(){
 if(inflight||!queue.length)return
 const worker=getEngine()
 const job=queue.shift()
 if(!worker){fallback(job.text,job);return}
 inflight=job;worker.postMessage(job)
}
function speech(actor,preview=false,position=actor.transcript.length-1){
 const id=seq,key=actor.id+'/'+position
 if(!preview&&cfg.tts&&actor.phase==='live')send('audio',{begin:true,key})
 return phrases((text,index,end,length)=>{
  if(id!==seq||(!preview&&!cfg.tts))return
  try{
   queue.push({id,text,index,key,from:end-length,to:end,rate:cfg.rate,who:actor.who,feeling:actor.feeling,anger:actor.anger})
   dispatch()
  }catch{note('speech unavailable')}
 })
}
function speak(line,actor=g,preview=false){
 mute()
 if(!line)return
 if(preview){queue.push({id:seq,text:line,index:0,rate:cfg.rate,who:actor.who,anger:actor.anger,feeling:actor.feeling});dispatch()}
 else speech(actor)(line,true)
}
let prepared,prepareTimer
function clearPrepared(){
 clearTimeout(prepareTimer);prepared?.controller.abort();prepared=null
}
function prepare(){
 clearPrepared()
 if(cfg.tts&&!engine)try{getEngine()?.postMessage({preload:true,id:-1})}catch{note('speech unavailable')}
 if(!['ring','idle'].includes(g.phase)||cfg.backend!=='ollama'||room.role==='guest')return
 const a=info()
 if(!a.ready)return
 const current=structuredClone(g)
 prepareTimer=setTimeout(()=>{
  if(g.id!==current.id||busy||!['idle','ring'].includes(g.phase))return
  const task=prepared={id:current.id,model:a.model,port:a.port,controller:new AbortController(),text:''}
  task.result=(async()=>{
   const timeout=setTimeout(()=>task.controller.abort(),110000)
   try{
    for await(const bit of AI.stream(a,'',current,{},'',task.controller.signal)){
     task.text+=bit;task.onText?.(task.text)
    }
    return task.text
   }catch{return ''}finally{clearTimeout(timeout)}
  })()
 },180)
}
function fallback(line,actor){
 send('audio',{release:true});note('speech fallback')
 const ps="$v=New-Object -ComObject SAPI.SpVoice; $v.Rate="+([0,-1,3,-3][actor.who]+(actor.anger>=60?2:0))+"; [void]$v.Speak([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String([Console]::ReadLine())),16)"
 voice=spawn(join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe'),['-NoProfile','-NonInteractive','-Command',ps],{windowsHide:true,stdio:['pipe','ignore','ignore']})
 voice.on('error',()=>note('speech unavailable'));voice.stdin.on('error',()=>{})
 voice.stdin.end(Buffer.from(line.replace(/\d/g,'$& ')).toString('base64')+'\n')
}
function checkClock(){
 if(!G.expire(g))return false
 controller?.abort();mute();releaseMic();push();return true
}
// Let the local character pick up a loose end once after a real pause.
// This never creates a user turn or triggers scoring, unlocks, or paid requests.
async function followUp(id){
 const a=info(),current=g
 if(!cfg.follow||!a.ready||a.backend!=='ollama'||busy||continuation||paused||room.role||g.phase!=='live'||!g.round||g.revealed||g.followed===g.round||g.deadline-Date.now()<11000||id!==g.id+'/'+g.round)return
 const msg=g.history.at(-2)?.content
 if(!msg||/再见|别说了|等一下|先别说|闭嘴|不要再|挂了|说完了|不用了|安静/.test(msg))return
 const request=continuation=new AbortController()
 const timeout=setTimeout(()=>request.abort(),12000)
 const round=g.round
 try{
  let line=''
  for await(const part of AI.stream(a,'',g,{follow:true},msg,request.signal))line+=part
  line=AI.dialogue(line,msg)
  if(current!==g||g.round!==round||request.signal.aborted||busy||paused||g.phase!=='live'||checkClock())return
  g.followed=round
  if(!line||line.length>56||/对方沉默|短暂停顿|没有开口|对方还没|接着说|^\s*[（(]/.test(line))return
  g.history.at(-1).content+='\n'+line
  g.transcript.push({text:line,follow:true})
  g.lastLine=line
  speak(line,g)
  push()
 }catch{ /* An optional remark can be interrupted without an error toast. */ }
 finally{clearTimeout(timeout);if(continuation===request)continuation=null}
}
async function talk(msg,player=1){
 if(busy||!info().ready|| (msg?g.phase!=='live':!['idle','ring'].includes(g.phase)))return {error:'请先检查 AI 连接'}
 if(g.coop&&!room.connected)return {error:'等待第二位玩家加入'}
 if(msg&&/\d{7,}/.test(msg.normalize('NFKC').replace(/(?:GAME|ME|STAR|DATE|GIFT)-\d{4}-\d{4}/gi,'').replace(/[\s-]/g,'')))return {error:'请勿输入真实号码，仅使用本局虚构资料。'}
 if(!g.coop&&msg&&msg.toUpperCase().includes(profile.card)){
  if(g.purpose!=='未知')return {error:'这是你自己的星卡，请妥善保管。'}
  profile.balance=0;profile.bankrupt=true;storeMarket();mute()
  G.lose(g,'被骗出局','对方原来是同行，拿走了全部模拟余额。');push();return {line:'被骗出局'}
 }
 busy=true;mute()
 const original=g, next=structuredClone(g)
 if(!msg)G.answer(next)
 const e=msg?G.turn(next,msg):{}
 if(!msg)g={...g,phase:'live',start:next.start}
 const active=g,tag=g.coop?'玩家 '+player:'我'
 pending=msg?{me:true,text:msg,tag}:null;partial=''
 const input=msg&&g.coop?tag+'：'+msg:msg
 push()
 const request=new AbortController();controller=request
 const timeout=setTimeout(()=>request.abort(),msg?65000:120000)
 let line=''
 const speakPart=speech(next,false,next.transcript.length+(pending?1:0)),config=info()
 function receive(value){
  if(request.signal.aborted||active!==g)return
  line=value;partial=line
  if(next.phase==='live')speakPart(line)
  if(Date.now()-lastSent>=40||value.length<3){push();lastSent=Date.now()}
 }
 const opener=!msg&&config.backend==='ollama'&&prepared?.id===next.id&&prepared?.model===cfg.model&&prepared?.port===config.port?prepared:null
 try{
  if(opener){
   prepared=null
   request.signal.addEventListener('abort',()=>opener.controller.abort(),{once:true})
   if(opener.text)receive(opener.text)
   opener.onText=receive
   const generated=await opener.result
   if(!generated&&line)throw Error('opening interrupted')
  }else clearPrepared()
  if(!line&&!request.signal.aborted){
   for await(const bit of AI.stream(config,key(),next,e,input,request.signal)){
    if(request.signal.aborted)throw Error()
    receive(line+bit)
   }
  }
  line=AI.dialogue(line,input||AI.opening(next))
  if(checkClock()||g!==active||request.signal.aborted||!line.trim())throw Error()
  next.history.push({role:'user',content:input||AI.opening(next)},{role:'assistant',content:line})
  if(e.unlock||e.again)line+='\n任务凭证  '+next.code
  if(pending)next.transcript.push(pending)
  next.transcript.push({text:line})
  if(!msg)next.deadline=Date.now()+cfg.limit*1000
  next.lastLine=line
  if(next.phase==='lost')next.end=Date.now()
  g=next
  if(g.phase==='live')speakPart(line,true)
  return {line,delta:e.delta}
 }catch(err){
  if(active===g)mute()
  if(g===active&&g.phase==='live'){
   if(next.suspicion>=100){g=next;g.lastLine='';g.end=Date.now();return {error:'对方已挂断'}}
   if(!msg)g=original
  }
  note('generation failed')
  return {error:request.signal.aborted?'请求已取消或超时，本轮未扣分。':({'401':'密钥失效，请重新校验。','402':'云端余额不足。','429':'请求过于频繁，请稍后重试。'})[err.message]||'AI 回复中断，本轮未扣分。请检查服务后重试。'}
 }finally{clearTimeout(timeout);busy=false;controller=null;pending=partial='';push()}
}
let recognizer,recognition,reap
function releaseMic(){
 clearTimeout(reap)
 const c=recognizer
 recognizer=null
 if(recognition){clearTimeout(recognition.timer);recognition.resolve({});recognition=null}
 c?.kill()
}
function readyMic(){
 clearTimeout(reap)
 if(recognizer)return recognizer
 const c=recognizer=utilityProcess.fork(join(base,'engine','speech','recognize.cjs'),[],{stdio:'ignore',serviceName:'中文语音输入'})
 c.on('message',v=>{
  if(c!==recognizer||!recognition)return
  clearTimeout(recognition.timer)
  recognition.resolve(v);recognition=null
  reap=setTimeout(releaseMic,90000)
 })
 c.on('exit',()=>{if(c===recognizer){recognizer=null;releaseMic()}})
 c.postMessage({preload:true})
 reap=setTimeout(releaseMic,90000)
 return c
}
function microphone(data){
 if(recognition||state().busy||state().game.phase!=='live'||typeof data?.pcm!=='string'||data.pcm.length>1400000||data.sampleRate!==16000)return {}
 mute()
 const c=readyMic()
 return new Promise(resolve=>{
  recognition={resolve,timer:setTimeout(releaseMic,18000)}
  c.postMessage(data)
 })
}
async function action(_,op,val){
 if(_.sender!==win.webContents||_.senderFrame!==win.webContents.mainFrame)return
 try{
  checkClock()
  if(op==='cancelFollow'){cancelFollow();return}
  if(op==='follow'){return followUp(val)}
  if(op==='autoFollow'){cfg.follow=!!val;cancelFollow();save();return info()}
  if(op==='modal'){paused=!!val;if(paused)cancelFollow();if(!paused&&g.phase==='idle')schedule();return}
  if(op==='fx'){cfg.fx=!!val;save();return info()}
  if(op==='limit'&&[90,180,300].includes(val)){cfg.limit=val;save();return info()}
  if(op==='quit'){app.quit();return}
  if(op==='mic')return microphone(val)
  if(op==='silence'){mute();if(state().game.phase==='live')readyMic();return}
  if(op==='privacy')return shell.openExternal('ms-settings:privacy-microphone')
  if(op==='download'){if(!busy&&typeof val==='string')fetchModel(val);return}
  if(op==='cancelDownload'){job?.abort();return}
  if(op==='leave'){room.leave();reset();push();return}
  if(op==='host'&&g.phase==='idle'&&!busy&&info().ready&&!room.role){room.host(val);reset();push();return}
  if(op==='join'&&g.phase==='idle'&&!busy&&!room.role&&typeof val==='string'){const error=room.join(val);if(!error)clearPrepared();push();return {error}}
  if(room.role==='guest'&&['message','search','verify','hang','reset','answer','stop','choose','shuffle'].includes(op)){
    if(!room.connected||!['message','search'].includes(op))return {error:'请由房主操作'}
    room.send({op,val});return {line:'已发送'}
  }
  if(op==='shuffle'&&['idle','ring'].includes(g.phase)&&!busy&&!g.coop){const mode=g.mode;reset();Tasks.choose(g,mode);push();return}
  if(op==='micStop'){releaseMic();return}
  if(['hang','reset','verify'].includes(op)||op==='message'&&recognition)releaseMic()
  if(op==='init'){await scan();if(!readyOnce){if(profile.bankrupt)reset();readyOnce=true;schedule();if(!prepared)prepare()}return {...state(),info:info(),transfer}}
  if(op==='hang'&&g.phase==='live'){controller?.abort();mute();G.lose(g,'主动挂断',g.lastLine);push();return}
  if(op==='stop'){controller?.abort();return}
  if(op==='logs'){note('log directory opened');await shell.openPath(logs);return}
  if(op==='rate'&&rates.includes(val)){cfg.rate=val;save();return info()}
  if(op==='tts'){cfg.tts=!!val;if(!val)mute();else getEngine()?.postMessage({preload:true,id:-1});save();return info()}
  if(busy)return {error:'请等待 AI 回复'}
  if(op==='choose'){
   const ok=Tasks.choose(g,val);push();return ok
  }
  if(op==='trade'){
   const msg=Tasks.trade(profile,val?.id,val?.value)
   storeMarket();push();return msg
  }
  if(op==='preview'){
   const who=typeof val==='number'?val:val?.who
   const lines=require('./audition.cjs')
   const feeling=typeof val?.feeling==='string'&&Object.hasOwn(lines,val.feeling)?val.feeling:'plain'
   if(Number.isInteger(who)&&who>=0&&who<4){
    speak(lines[feeling][who],{who,feeling,anger:feeling==='anger'?72:0},true);return true
   }
  }
  if(op==='refresh'){await scan();prepare();return info()}
  if(op==='directory'){
   const r=await dialog.showOpenDialog(win,{properties:['openDirectory'],title:'选择 LocalAI 模型文件夹'})
   if(!r.canceled){
    const dir=r.filePaths[0]
    if(!Object.keys(download.catalog).some(m=>download.has(dir,m)))return {error:'请选择包含模型的 LocalAI 文件夹'}
    cfg.dir=dir;cfg.model=Object.keys(download.catalog).find(m=>download.has(dir,m));cfg.backend='ollama';save();await scan()
   }
   return info()
  }
  if(op==='key'){
   if(val===null){cfg.secret='';save();return info()}
   if(!safeStorage.isEncryptionAvailable())return {error:'系统加密服务不可用'}
   const input=String(val||'').trim()||key()
   const error=await AI.validate(input)
   if(error)return {error}
   cfg.secret=safeStorage.encryptString(input).toString('base64');save();return info()
  }
  if(op==='backend'&&['ollama','deepseek'].includes(val)){
   cfg.backend=val;save();if(val==='ollama')await scan();prepare();return info()
  }
  if(op==='model'&&AI.models.includes(val)&&info().installed.includes(val)){cfg.model=val;save();await scan();prepare();return info()}
  if(op==='reset'){if(profile.bankrupt){profile=Tasks.account({...profile,balance:300,card:null,bankrupt:false});storeMarket()}reset();push();return}
  if(op==='answer')return talk('')
  if(op==='message'&&typeof val==='string'&&val.trim()&&val.length<=400)return talk(val.trim())
  if(op==='search'){G.search(g);push();return}
  
  if(op==='verify'&&typeof val==='string'){
   const result=G.verify(g,val)
   if(result==='won'){Tasks.complete(profile,g);mute();storeMarket()}
   push();return result
  }
 }catch{note('operation failed');return {error:'操作失败，请检查本地设置。'}}
}
app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required')
app.whenReady().then(()=>{
 setInterval(tick,200).unref()
 scan().then(()=>{if(!readyOnce)prepare()}).catch(()=>note('model startup failed'))
 session.defaultSession.setPermissionCheckHandler((wc,p,_,d)=>wc===win?.webContents&&p==='media'&&d.mediaType==='audio')
 session.defaultSession.setPermissionRequestHandler((wc,p,cb,d)=>cb(wc===win?.webContents&&p==='media'&&d.mediaTypes?.length===1&&d.mediaTypes[0]==='audio'))
 win=new BrowserWindow({width:1500,height:882,minWidth:1010,minHeight:670,show:false,autoHideMenuBar:true,backgroundColor:'#101817',icon:join(__dirname,'../assets/icon.ico'),webPreferences:{preload:join(__dirname,'preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,devTools:!app.isPackaged}})
 win.setMenu(null)
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 win.webContents.on('will-navigate',e=>e.preventDefault())
 ipcMain.handle('switch',action)
 win.once('ready-to-show',()=>{win.maximize();win.show()})
 win.loadFile(join(__dirname,'../dist/index.html'))
 note('launched')
})
app.on('window-all-closed',()=>app.quit())
app.on('before-quit',()=>{clearPrepared();controller?.abort();mute();releaseMic();engine?.kill();job?.abort();room.leave();server?.kill()})





