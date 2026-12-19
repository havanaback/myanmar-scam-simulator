const {randomInt}=require('node:crypto')
const names={base:'凭证终端',credit:'信用卡',gift:'礼品卡',love:'浪漫骗局',social:'社会保障'}
const goals={
 base:[],
 credit:[['介绍一项服务，例如修理星图仪',/服务|修理|维修|清洁|保养|订阅|代办|配送|翻译|设计|拍照|摄影/],['商定本局标价（写出金额）',null],['约定使用游戏信用卡',/信用卡|刷卡|游戏卡/]],
 gift:[['说明游戏内的服务或商品',/服务|商品|礼包|礼物|套餐|门票|修理|配送|星图|花束|摄影/],['确认使用虚构礼品卡',/礼品卡|礼物卡|兑换券/]],
 love:[['询问兴趣或表达好感',/兴趣|爱好|喜欢|有趣|好感|心动|欣赏|好听|聊得来/],['提议第一次约会的地点',/咖啡|公园|海边|书店|电影|剧院|餐厅|花园|广场|奶茶|海滩|码头|车站|灯塔/],['约好见面时间',/周[一二三四五六日末天]|明天|今晚|后天|上午|下午|晚上|[一二三四五六七八九十0-9]点/]],
 social:[['说出已检索的城市或车站',null],['提及星港居民的保障项目',/保障|星港福利|居民补贴|居民福利|互助金/]]
}
function choose(g,mode){
 if(!Object.hasOwn(goals,mode)||!['idle','ring','live'].includes(g.phase)||g.revealed)return false
 if(g.mode===mode)return true
 g.mode=mode;g.steps=goals[mode].map(()=>false)
 g.task=mode==='base'?g.original:names[mode]
 g.code=({base:'GAME',credit:'GAME',gift:'GIFT',social:'STAR',love:'DATE'})[mode]+'-'+String(randomInt(1e8)).padStart(8,'0').replace(/^(....)/,'$1-')
 return true
}
function update(g,msg){
 const arr=goals[g.mode]
 for(let i=0;i<arr.length;i++){
  const re=arr[i][1]
  if(re?re.test(msg):g.mode==='credit'?new RegExp('(^|[^0-9])'+g.reward+'([^0-9]|$)').test(msg.replace(/[,，]/g,'')):g.unlocked.some(c=>['所在城市','出发站'].includes(c.label)&&msg.includes(c.value)))g.steps[i]=true
 }
}
function view(g){
 return {mode:g.mode,goals:goals[g.mode].map(([label],i)=>({label:!i&&g.mode==='social'?label:g.mode==='credit'&&i===1?'商定本局价格 '+g.reward+' 游戏币':label,done:g.steps[i]}))}
}
function account(data={}){
 return {card:/^ME-\d{4}-\d{4}$/.test(data.card)?data.card:'ME-'+randomInt(1000,10000)+'-'+randomInt(1000,10000),bankrupt:!!data.bankrupt,balance:Math.max(0,Number(data.balance??300)||0),wins:Math.max(0,Number(data.wins)||0),cleared:Array.isArray(data.cleared)?data.cleared:[],wall:!!data.wall,theme:data.theme||0,claimed:data.claimed||[],vip:!!data.vip}
}
function complete(a,g){
 if(g.phase!=='won'||g.paid)return
 g.paid=true;a.balance+=g.earned;a.wins++
 if(g.mode!=='base'&&!a.cleared.includes(g.mode))a.cleared.push(g.mode)
}
function trade(a,id,value){
 if(id==='vip'){
  if(a.cleared.length<4)return '完成四种应用任务后可获得半价资格'
  a.vip=true;return '游戏内 VIP 已激活'
 }
 if(id==='theme'){
  if(!Number.isInteger(value)||value<0||value>5)return '无效背景'
  if(!a.wall&&value!==0)return '请先购买背景应用'
  a.theme=value;return '桌面已更新'
 }
 if(id==='wall'){
  if(a.wall)return '已经购买'
  const price=a.vip?25:50
  if(a.balance<price)return '模拟余额不足，请先完成一通任务'
  a.balance-=price;a.wall=true;return '已购买背景'
 }
 if(id==='claim'&&Number.isInteger(value)&&value>=3&&value<=21&&value<=a.wins+3&&!a.claimed.includes(value)){
  const amount=value*10;a.balance+=amount;a.claimed.push(value);return '已领取 $'+amount
 }
 return '尚未解锁或已经领取'
}
module.exports={choose,update,view,account,complete,trade,names}
