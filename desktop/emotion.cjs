// All reactions and thresholds are local; generated dialogue never changes them.
const labels={authority:'权威',pressure:'施压',sympathy:'同情',flattery:'奉承',insult:'侮辱',threat:'威胁',apology:'道歉'}
const profiles=[
 {name:'谨慎',react:{authority:7,pressure:14,sympathy:-16,flattery:-6,insult:33,threat:52,apology:-40},strain:5},
 {name:'多疑',react:{authority:17,pressure:18,sympathy:-9,flattery:7,insult:39,threat:63,apology:-27},strain:6},
 {name:'暴躁',react:{authority:12,pressure:26,sympathy:-12,flattery:-14,insult:65,threat:78,apology:-37},strain:4},
 {name:'耐心',react:{authority:2,pressure:7,sympathy:-24,flattery:-17,insult:17,threat:35,apology:-48},strain:10}
]
const patterns={
 authority:/我是.{0,9}(主管|上级|经理|领导|站长|负责人|管理员|主任|队长)|奉命|按.{0,4}(规定|规章|条例|制度)|上级.{0,4}(指示|要求|命令)|我命令|听我指挥|我说了算|i(?:'m|am)(?:your|the)?(?:boss|manager)/i,
 pressure:/快点|快些|给我快|赶紧|赶快|立刻|立即|别磨蹭|别啰嗦|少废话|别废话|抓紧|没时间|最后.{0,3}(机会|一次)|别浪费|只给你|限你|倒计时|现在就|必须|马上给|hurryup|rightnow/i,
 sympathy:/理解(你|您)|我懂|心疼|辛苦|不容易|慢慢来|不着急|别急|别怕|别担心|别紧张|体谅|难为你|可怜|换作是我|我陪你|感同身受|takeiteasy|understandyou/i,
 flattery:/真棒|厉害|优秀|漂亮|聪明|好看|真帅|真好|太强|温柔|有才|了不起|能干|真专业|佩服|太赞|夸你|美若天仙|好听|真有本事|brilliant|amazing|beautiful/i,
 insult:/^(?:玩家\d[：:])?(?:你妈[啊呀的]?|你娘|[泥妮倪][玛马麻]|妈的|你有病|有病|tmd)$|你[他特踏][妈马么]的?|你个[傻煞沙][叉狗屌吊逼比b]|你个[王八混]蛋|你脑子有坑|狗[比逼]玩意|[你尼泥妮倪][妈玛麻马嗎嘛](?:死|屎|没了|挂了|炸了|逼|批|币|b|个[逼比])|你(?:他妈|特么|特喵|踏马|tm)|你丫的|你个[狗猪]|狗崽子|脑子有坑|[傻煞杀][卵狗屌吊鸟缺]|臭不要脸|你有病[吧啊呀]?|[操艹草曹肏槽艸][你尼泥妮倪][妈玛麻马嗎嘛娘]|尼玛|去你大爷|狗[日杂娘]|臭[傻煞沙]?逼|脑子进水|二百五|缺心眼|没长脑子|狗屁|煞比|撒比|傻[逼比哔币缺瓜帽叉子b]|煞笔|沙[雕比币]|智障|脑[残瘫]|蠢[货猪蛋驴材狗]|废[物柴]|垃圾|白痴|笨[蛋猪比]|混[蛋账]|王八蛋|神经病|脑子.{0,4}(病|水|坏|丢|用|摆设|装饰|喂狗)|没脑|有病吧|听不懂人话|畜生|狗东西|狗屎|人渣|不要脸|去你[妈娘]|[操草艹曹肏](你|尼|泥|他)[妈马娘]|滚[开远蛋吧]?|闭嘴|去死|你.{0,4}(是猪|傻吗|蠢吗|真蠢|真笨|真傻|真没用|真差劲)|连.{0,8}都不[如会]|还不如.{0,4}(猪|狗)|^(sb|[煞傻]x)$|nmsl|cnm|fuckyou|idiot|moron|asshole|stupid|shutup|bitch/i,
 threat:/威胁你|弄死你|杀了?你|揍你|打死你|收拾你|废了你|让你.{0,5}(后悔|好看|倒霉|付出|吃不了|失业|丢工作)|要你好看|后果自负|你给我等着|你死定了|别怪我|不然.{0,4}(就|你)|否则.{0,8}(你|别想)|小心我|我会找到你|youllregret|killyou/i,
 apology:/对不起|抱歉|我错了|我不该|我道歉|我的错|刚才.{0,3}(过分|冲了|态度不好)|请.{0,2}原谅|不好意思|sorry/i
}
function classify(msg){
 const tags=new Set()
 const text=msg.normalize('NFKC').toLowerCase()
 .replace(/[“「『"].{0,100}?[”」』"]/g,'')
 .replace(/[\s·._~＊*'’\u200b-‍]/g,'')
 .replace(/(?:不是|并非|不许|别再|没有|不要|不该|不应该|不想|不准)(?:骂|叫|说|喊|称)?(?:你|他|她|我)?(?:是|为|作)?(?:个)?(?:笨蛋|傻[瓜逼比子b]|蠢货|垃圾|废物|白痴|智障|脑残|滚蛋|去死|威胁|催促|杀你|揍你|快点)/g,'')
 for(let clause of text.split(/[，。！、；？！?,;!]/)){
  if(!clause||/(?:他|她|有人|别人|对方|那人)(?:曾|在|刚才|一直)?(?:说|骂|叫|喊|威胁)|(?:你|您)(?:为什么|怎么|别|不要)?骂我|这句话什么意思|这个词|什么意思|是什么意思|我(?:自己)?是(?:个)?(?:傻|笨|蠢|废物|垃圾)|不是在骂|别骂|滚动|滚轮|滚烫|垃圾桶|垃圾袋/.test(clause))continue
  for(const [label,re] of Object.entries(patterns))if(re.test(clause))tags.add(label)
  if(/真聪明.{0,8}(连|竟|却)|你可真行.{0,8}(连|竟|又)/.test(clause))tags.add('insult')
 }
 if(tags.has('insult')||tags.has('threat')){
  for(const t of ['sympathy','flattery','apology'])tags.delete(t)
 }
 return [...tags]
}
function update(g,msg){
 const profile=profiles[g.who],tags=classify(msg)
 let delta=tags.reduce((sum,t)=>sum+profile.react[t],0)
 if(!tags.length)delta=-5
 const strain=tags.includes('insult')||tags.includes('threat')?profile.strain:0
 const before=g.anger
 g.anger=Math.min(100,Math.max(0,before+delta))
 g.tags=tags;g.angerDelta=g.anger-before
 g.mood=g.anger>=85?'暴怒':g.anger>=60?'愤怒':g.anger>=25?'不悦':'平静'
 return strain
}
function direction(g){
 const tags=g.tags.map(t=>labels[t]).join('、')
 const tone=g.anger>=85?'你气炸了，抓住对方刚才的话，直接用一句尖锐、带火气的口语反击，别客套。':
 g.anger>=60?'你很愤怒，带着怒气回怼对方。对方骂你就针锋相对地骂回去，别复述背景。':
 g.anger>=25?'你明显不高兴，冷着脸质疑对方的态度。':g.patience<25?'你已非常不耐烦。':g.trust>=60?'你语气亲切放松。':'你语气平静。'
 const reply=g.tags.includes('apology')?'对方在道歉，语气比之前缓和。':g.tags.includes('insult')&&g.anger<60?'对方在骂你，表达不满，但你还能克制。':g.tags.includes('sympathy')?'对方在安慰你，语气放软。':''
 return (tags?'对方的语气包含'+tags+'。':'')+tone+reply+'别说出标签、数值或心理活动，不威胁人身安全。'
}
module.exports={labels,profiles,classify,update,direction}
