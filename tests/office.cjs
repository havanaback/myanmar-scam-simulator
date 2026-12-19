const {_electron}=require('playwright-core'),path=require('path'),assert=require('assert/strict')
;(async()=>{
const pack=process.argv.includes('--packaged')
const opts=pack?{executablePath:path.resolve('release/win-unpacked/缅甸诈骗器.exe'),args:[],env:{...process.env,PORTABLE_EXECUTABLE_DIR:path.resolve('../outputs')}}:{args:['.']}
opts.args.push('--user-data-dir='+path.resolve('office-test-'+Date.now()),'--use-fake-device-for-media-stream')
const app=await _electron.launch(opts)
try{
 const p=await app.firstWindow();p.setDefaultTimeout(85000)
 const errors=[];p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 const call=(op,v)=>p.evaluate(([a,b])=>window.line.call(a,b),[op,v])
 const lit=selector=>{
  const c=document.querySelector(selector)
  if(!c)return false
  const data=c.getContext('2d').getImageData(0,0,c.width,32).data
  let count=0
  for(let j=3;j<data.length;j+=4)if(data[j])count++
  return count>200
 }
 const shot=async name=>p.screenshot({path:'game14-'+name+'.png',scale:'css'})
 await p.waitForSelector('.dial .answer')
 await p.waitForTimeout(600)
 await shot('dial')
 await p.locator('.shortcut').first().click();await p.waitForTimeout(500);await shot('market')
 await p.locator('.titlebar').filter({hasText:'斯卡马松'}).locator('button').last().click()
 await p.locator('.dial .answer').click()
 await p.waitForSelector('textarea:enabled')
 assert.ok(await p.locator('.camera canvas').count())
 await p.evaluate(()=>window.line.call('preview',{who:2,feeling:'anger'}))
 await p.waitForFunction(()=>document.documentElement.style.getPropertyValue('--jaw')>1.12)
 await p.waitForFunction(lit,'canvas.voicebars',{timeout:9000})
 await shot('voice')
 await p.locator('[title=语音输入]').click()
 await p.waitForSelector('canvas.levels.mic')
 await p.waitForFunction(lit,'canvas.levels.mic',{timeout:9000})
 await shot('mic')
 await p.locator('[title=语音输入]').click()
 await p.waitForFunction(()=>!document.querySelector('.listening'))
 await p.fill('textarea','今天上班太累了，你们也要加班吗？')
 await p.press('textarea','Enter')
 await p.waitForTimeout(380);await shot('typing')
 await p.waitForSelector('textarea:enabled')
 await p.waitForSelector('.officeGag:visible',{timeout:44000});await p.waitForTimeout(450)
 await shot('coworker')
 console.log('co-worker',await p.locator('.officeGag').innerText())
 const g=(await call('init')).game,offset=g.deadline-Date.now()+20
 for(const proc of [p,app])await proc.evaluate(n=>{const now=Date.now;Date.now=()=>now()+n},offset)
 await p.waitForSelector('.penalized')
 await p.waitForTimeout(1750);await shot('shock')
 await p.waitForTimeout(3100);await shot('gas')
 assert.equal(errors.length,0);console.log('PASS')
}finally{await app.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
