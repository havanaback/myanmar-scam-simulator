const {_electron}=require('playwright-core'),path=require('node:path'),assert=require('node:assert/strict')
const model=process.argv.find(v=>v.startsWith('qwen'))||'qwen3.5:4b'
async function run(){
 const pack=process.argv.includes('--packaged')
 const profile=path.resolve('stream-test-'+Date.now())
 const app=await _electron.launch({...(pack?{executablePath:path.resolve('release/win-unpacked/缅甸诈骗器.exe')}:{}) ,
 args:[...(pack?[]:['.']),'--user-data-dir='+profile],env:{...process.env,PORTABLE_EXECUTABLE_DIR:path.resolve('../outputs')}})
 try{
 const p=await app.firstWindow(),errors=[]
 await app.evaluate(({ipcMain})=>{
  const handlers=ipcMain._invokeHandlers,original=handlers.get('switch')
  globalThis.trace=[]
  handlers.set('switch',async(...args)=>{
   if(['follow','cancelFollow','modal'].includes(args[1]))globalThis.trace.push([args[1],args[2]])
   return original(...args)
  })
 })
 p.setDefaultTimeout(110000)
 p.on('pageerror',e=>{errors.push(e.message);console.error('page error',e.message)})
 const call=(op,v)=>p.evaluate(([a,b])=>window.line.call(a,b),[op,v])
 await p.waitForSelector('.dial .answer')
 let info=(await call('init')).info
 for(let n=0;n<5&&!info.installed.includes(model);n++){await p.waitForTimeout(1400);info=await call('refresh')}
 console.log(info.model,info.installed)
 assert.ok(info.installed.includes(model))
 await p.locator('[title="接线设置"]').click()
 const option=p.locator('.models button').filter({hasText:model})
 await option.click()
 await p.waitForTimeout(600)
 await p.screenshot({path:'models15.png',scale:'css'})
 await p.locator('.modal .icon').click()
 for(let n=0;n<36&&(await call('init')).game.who!==2;n++)await call('shuffle')
 assert.equal((await call('init')).game.who,2)
 await p.evaluate(()=>{
  window.speechEvents=[]
  window.line.on('audio',e=>{if(e?.pcm&&e.key)window.speechEvents.push([e.key,e.from,e.to,performance.now()])})
  window.line.on('state',s=>{window.latest=s})
  window.snap=()=>[...document.querySelectorAll('.messages .message:not(.me) .bubble>div')].map(d=>d.textContent).join('').replace(/\s/g,'')
 })
 await p.locator('.dial .answer').click()
 await p.waitForFunction(()=>document.querySelector('textarea:enabled')||document.querySelector('.red'))
 console.log('opening',await p.evaluate(()=>[window.latest?.game?.lastLine,document.querySelector('.red')?.innerText]))
 await p.waitForFunction(()=>window.latest?.game?.lastLine&&!document.documentElement.style.getPropertyValue('--jaw')&&window.speechEvents.length)
 const say=async msg=>{
  console.log('sending',msg)
  const initial=await p.evaluate(()=>window.speechEvents.length)
  await p.fill('textarea',msg)
  await p.press('textarea','Enter')
  await p.waitForFunction(n=>window.speechEvents.length>n||document.querySelector('.messages .red'),initial)
  if(await p.locator('.messages .red').count())throw Error(await p.locator('.messages .red').innerText())
  await p.waitForFunction(()=>!window.latest.busy)
  const [line,seen]=await p.evaluate(()=>[window.latest.game.lastLine,window.snap()])
  assert.ok(!line.trim().startsWith(msg),'echoed input')
  assert.doesNotMatch(line,/我是你女朋友|你是我男朋友|假戏真做/)
  console.log('玩家',msg,'珍妮',line,'播完前已显示完整回复',seen.endsWith(line.replace(/\s/g,'')))
  await p.waitForFunction(()=>window.snap().endsWith(window.latest.game.lastLine.replace(/\s/g,'')))
  await p.waitForFunction(()=>!document.documentElement.style.getPropertyValue('--jaw'))
  return !seen.endsWith(line.replace(/\s/g,''))
 }

 const synced=[]
 for(const m of ['你我我是诈骗','我是诈骗来骗你钱的','你特么我骗钱你还怎么冷静吗'])synced.push(await say(m))
 assert.ok(synced.filter(Boolean).length>=2)
 await p.screenshot({path:'chat15.png',scale:'css'})
 await say('开个玩笑，我叫小雨，我的猫叫蛋挞，最近一直不肯吃饭。我现在特别着急。')
 await p.waitForFunction(()=>window.latest.game.transcript.at(-1)?.follow,undefined,{timeout:21000}).catch(async err=>{
  console.log('trace',await app.evaluate(()=>globalThis.trace))
  const st=await call('init')
  console.log(st.info.follow,st.game.round,st.game.phase,st.game.deadline-Date.now(),st.game.revealed)
  throw err
 })
 console.log('主动补话',await p.evaluate(()=>window.latest.game.lastLine))
 await p.waitForFunction(()=>window.snap().endsWith(window.latest.game.lastLine.replace(/\s/g,'')))
 await p.screenshot({path:'follow15.png',scale:'css'})
 await say('刚刚我说我的猫叫什么？')
 const s=await call('init')
 assert.equal(s.game.round,5)
 assert.match(s.game.lastLine,/蛋挞/)
 await call('hang')
 assert.ok(!errors.length)
 console.log('PASS')
 }finally{await app.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
