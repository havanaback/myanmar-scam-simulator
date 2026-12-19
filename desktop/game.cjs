const Context=require('./context.cjs')
const conversation=require('./conversation.cjs')
const acting=require('./acting.cjs')
const tasks=require('./tasks.cjs')
const E=require('./emotion.cjs')
const { randomInt } = require('node:crypto')
const pick = a => a[randomInt(a.length)]
const clamp = n => Math.max(0, Math.min(100,n))
const cast=[
 ['BRITTANY "LEXI" SUMMERS','谨慎','莱西'],
 ['MARCUS "MIKE" MILLER','多疑','迈克'],
 ['JENNY "JO" ROSS','急躁','珍妮'],
 ['HENRY "HANK" BELL','贪心','汉克']
]
const pools = [
 ['所在城市','雾铃港 星砂湾 暮光城 蓝鲸岛 风眠镇 霓虹港'],
 ['宠物昵称','奶盖 松饼 铃铛 煤球 冬瓜 海盐'],
 ['出发站','月台七号 纸鸢站 旧钟楼站 星环站 银杏站 石榴站'],
 ['随身物品','琥珀伞 绿皮箱 星星灯 蓝围巾 玻璃笛 银怀表'],
 ['联络暗语','潮汐将至 月亮打烊 海风来信 半糖星球 灯火未眠 流星入海']
].map(([label,list])=>({label,options:list.split(' ')}))
const calls=[
 ['误拨','你打错了电话，本想找车站的失物招领处问一只绿皮箱。'],
 ['求助','你来电求助，末班车快开了却找不到检票口，问路即可。'],
 ['未知','你暗中也是这场虚构游戏的玩家，装作普通人来电挑战对手，双方互不知道身份。只在游戏中提议用“对换星卡”比运气。不要透露身份或索取任何真实资料。']
]
function outgoing(last=-1,coop=false){
 const g=create(coop?0:last)
 if(coop)Object.assign(g,{who:1,name:'迈克',age:43,kind:cast[1][0],trait:'逻辑专家',coop:true,threshold:90,suspicion:32})
 Object.assign(g,{phase:'idle',purpose:coop?'双人群聊':'主动外呼',scene:coop?'两位陌生人拉你进群。你善于核对两个人说法的矛盾，记清谁说过什么，极其警觉。':'你刚接起陌生人打来的电话，不知道对方的来意。'})
 return g
}
function create(last=-1,prior=''){
 const who = last===-2?0:pick([0,1,2,3].filter(i=>i!==last))
 const [kind,,name]=cast[who],trait=E.profiles[who].name
 const [purpose,scene]=last===-2?calls[0]:pick(calls.filter(c=>c[0]!==prior))
 const task=pick(['夜行列车','星港快递','月光邮局','云端旅社','灯塔电台'])+'凭证'
 return {threshold:who===3?60:75,transcript:[],id:randomInt(1e9),age:[32,43,22,64][who],mode:"base",original:task,steps:[],purpose,scene,suspicion:0,deadline:0,who,kind,trait,name,task,reward:randomInt(12,49)*50,
  code:'GAME-'+String(randomInt(1e8)).padStart(8,'0').replace(/^(....)/,'$1-'),
  clues:pools.map(p=>({...p,value:pick(p.options),used:false})),unlocked:[],next:0,
  feeling:'plain',anger:0,angerDelta:0,mood:'平静',tags:[],phase:'ring',trust:30,patience:100,round:0,tries:0,start:0,end:0,reason:'',lastLine:'',revealed:false,history:[],earned:0}
}
function view(g){
 const {who,kind,trait,name,task,reward,phase,trust,patience,round,tries,start,end,reason,lastLine,revealed,earned,next}=g
 return {...tasks.view(g),id:g.id,threshold:g.threshold,transcript:g.transcript,coop:!!g.coop,offer:g.purpose==='未知'&&g.round>=1,purposeLabel:g.coop?'双人群聊':g.purpose==='主动外呼'?'外呼':'来电',age:g.age,who,kind,trait,name,task,reward,phase,trust,patience,round,tries,start,end,reason,lastLine,revealed,earned,next,
  purpose:g.purpose==='主动外呼'?'外呼':'来电',suspicion:g.suspicion,deadline:g.deadline,feeling:g.feeling,mood:g.anger>=85&&g.feeling==='anger'?'暴怒':acting.labels[g.feeling]||g.mood,anger:g.anger,angerDelta:g.angerDelta,tags:g.tags.map(t=>E.labels[t]),unlocked:g.unlocked.map(({label,value,used})=>({label,value,used})),total:g.clues.length}
}
function answer(g){
 if(!['ring','idle'].includes(g.phase))return false
 g.phase='live';g.start=Date.now();return true
}
function search(g,now=Date.now()){
 if(g.phase!=='live'||g.next>now)return false
 const remaining=g.clues.filter(c=>!g.unlocked.includes(c))
 if(!remaining.length)return false
 g.unlocked.push(pick(remaining));g.next=now+20000;return true
}
function lose(g,reason,line){
 g.phase='lost';g.end=Date.now();g.reason=reason;g.lastLine=line
}
function expire(g,now=Date.now()){
 if(g.phase!=='live'||!g.deadline||now<g.deadline)return false
 lose(g,'任务超时',g.lastLine);g.end=g.deadline;return true
}
function turn(g,msg){
 if(g.phase!=='live'||!msg.trim())return null
 const hits=g.unlocked.filter(c=>msg.includes(c.value))
 const wrong=g.clues.find(c=>c.options.some(s=>s!==c.value&&msg.includes(s))||
   (msg.includes(c.label+'是')&&!msg.includes(c.value)&&!/[?？什么哪]/.test(msg)))
 const fresh=hits.filter(c=>!c.used)
 const delta=wrong?-10:fresh.length?15:0
 const hit=fresh[0]||hits[0]
 if(!wrong&&hit)hit.used=true
 const strain=E.update(g,msg)
 g.trust=clamp(g.trust+delta);g.patience=clamp(g.patience-(wrong?8:3)-strain);g.round++
 const pry=!g.revealed&&/给我.{0,5}(号码|凭证|编号)|报.{0,5}(号码|凭证|编号)|凭证.{0,6}(给我|告诉我|发来)|号码.{0,5}(多少|告诉我|发来)|凭证号|直接说数字/.test(msg)
 const risk={threat:42,insult:18,pressure:12,authority:9,sympathy:-7,apology:-14,flattery:g.who===1?6:-3}
 g.suspicion=clamp(g.suspicion+(wrong?31:0)+(pry?(g.coop?55:g.who===3?17:40):0)+(delta===15?-18:0)+g.tags.reduce((n,t)=>n+Math.round(risk[t]*(g.coop?1.55:g.who===3?.65:1)),0))
 const admission=Context.stance(g,msg)==='admission'
 if(admission){
  g.suspicion=clamp(g.suspicion+(g.admitted?.[Context.speaker(msg)]?14:g.who===3?38:54))
  g.trust=clamp(g.trust-8)
 }
 Context.track(g,msg)
 if(g.suspicion>=100)lose(g,'怀疑值已满，对方主动挂断','')
 else if(!g.trust)lose(g,'被来电者识破','')
 else if(!g.patience)lose(g,'耐心耗尽',' ')
 g.feeling=Context.stance(g,msg)?(g.anger>=60?'anger':'guard'):acting.feel(g,msg)
 conversation.advance(g,msg)
 tasks.update(g,msg)
 const unlock=g.phase==='live'&&g.trust>=g.threshold&&!g.revealed&&g.steps.every(Boolean)
 if(unlock)g.revealed=true
 return {unlock,again:g.trust>=g.threshold&&g.revealed&&/号码|凭证|再说|重复|没听清/.test(msg),delta,
  hint:wrong?wrong.label+'不符':hit?hit.label+'“'+hit.value+'”正确':null}
}
function verify(g,code){
 if(expire(g)||g.phase!=='live'||!g.revealed||g.trust<g.threshold)return 'locked'
 g.tries++
 if(g.code!==code)return 'wrong'
 g.phase='won';g.end=Date.now();g.earned=g.reward;return 'won'
}
module.exports={outgoing,expire,create,answer,view,turn,verify,search,lose}



