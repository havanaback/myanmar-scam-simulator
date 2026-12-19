const Context=require('./context.cjs')
const missions={
 '误拨':{aim:'你在星港站丢了绿皮箱，打来问车站失物招领处有没有人捡到。你不知道箱子在哪。',mark:/皮箱|失物|行李|箱子|箱包|招领/},
 '求助':{aim:'你正要去坐末班车，还没上车，你是迷路的乘客，你打来向对方求助，想知道检票口在哪。',mark:/检票|末班|赶车|车站|赶不上|问路|哪边走/},
 '未知':{aim:'你打电话是为了问对方愿不愿意互换一张星卡，看看谁运气好。还没开局，不解释规则，不暴露同行身份。',mark:/星卡|换卡|换张|交换|比运气|碰碰运气/}
}
const voices=[
 '慢热，喜欢反话，生气时越说越短。','说话干脆，用冷幽默指出矛盾。','22岁女生，嘴快，真被惹毛时会直接骂回去，日常普通话，不用方言。','像老街坊，平常宽厚，真生气时会训人。'
]
function intent(g,msg){
 const stance=Context.stance(g,msg)
 if(stance)return stance
 if(g.tags.includes('insult'))return 'insult'
 if(g.tags.includes('threat'))return 'threat'
 if(g.tags.includes('apology'))return 'apology'
 if(!msg)return 'opening'
 if(/为啥打|你找我|找我干|打来做|打来干|打电话过来|打给我|来干啥|问啥|有事吗|啥事|什么事|打.{0,5}(干[嘛吗啥]|为什么|目的|什么|做啥)|来意|你到底要|你想干|找谁|干[嘛吗]来的|你要问|你要找/.test(msg))return 'purpose'
 if(/还记得|记不记|叫什么|叫啥|之前说|刚才.{0,8}(说|讲|提)/.test(msg))return 'recall'
 if(/打错|拨错|不是.{0,6}(车站|招领|客服)|帮不了/.test(msg))return 'wrong'
 if(/卡号|银行卡|密码|验证码|身份证|转账|汇款|把钱|发钱|给钱/.test(msg))return 'sensitive'
 if(/我不会的|相信我|我保证|没骗|没必要怀疑/.test(msg)&&g.suspicion>=25)return 'doubt'
 return 'chat'
}
function advance(g,msg){
 const mission=missions[g.purpose]
 g.act=intent(g,msg)
 g.justAnswered=false
 if(!mission)return
 const match=g.purpose==='求助'?/左转|右转|直走|往[左右前]|[一二三四五六七八九\d]号[口门]/:g.purpose==='误拨'?/捡到|找到了|在.{0,6}(服务台|前台)|没人交/:/同意|不玩|不换|愿意换/
 if(g.act==='wrong')g.progress='wrong'
 else if(match.test(msg)&&!/[?？]|怎么走|是不是/.test(msg)&&!g.tags.includes('insult')){g.justAnswered=true;g.progress='answered';g.lead=msg.slice(0,70)}
}
function scene(g,msg){
 const mission=missions[g.purpose]
 if(!mission)return ''
 const act=intent(g,msg)
 const progress=g.progress==='wrong'?'已被告知可能打错，不再把对方当工作人员。':g.progress==='answered'?'对方已给过答复，承接、核实或致谢，别再从头问。':'事情尚未解决。'
 let move='接住对方这句话，找到机会再回到来意。'
 if(['purpose','opening'].includes(act))move='直接说出你打来的具体目的，必须提及事情本身，不问别人找你做什么。'
 else if(act==='insult')move='只针对刚才的冒犯回嘴，暂时搁置正事。'
 else if(act==='recall')move='先回答记忆问题。'
 else if(act==='apology')move='接下道歉，若提正事只能是刚才这件事。'
 else if(act==='wrong')move='反应过来自己可能打错，保留原来要办的事。'
 else if(g.progress==='answered')move='之前的问题已经回应过，继续接他现在的话。'
 else if(g.round>=3&&!g.history.slice(-6).some(h=>mission.mark.test(h.content)))move='优先回应当前话题，合适时再自然提起还没办完的事。'
 if(g.purpose==='求助'&&g.justAnswered&&act==='chat')move='对方刚给你指了路。你才是接受帮助的乘客，用第一人称向对方道谢，说你这就去。只说自己的行动。'
 if(g.purpose==='求助'&&g.progress!=='answered')move+='你完全不知道路线和方位，不准给对方指路。'
 return '你是主动拨号的人。'+mission.aim+progress+move+'绝不能编造新来意。'
}
function strategy(g,msg){
 const act=intent(g,msg),style=voices[g.who]
 if(act==='admission'&&g.repeatedAdmission)return style+(g.who===2?'你已经很烦了，用带脏字的反问怼他。':'')+'他第二次承认要骗你的钱，已经不是口误。针对他明说想骗钱这件事，明确拒绝掏钱，指出他完全暴露了自己，不要再感叹他直白。'
 if(act==='admission')return style+'对方亲口承认是骗子、来骗你的钱。你是接到骚扰电话的人，直接吐槽他自己暴露身份有多荒唐。严拒付钱。开头不要重复他自称骗子，别问他怎么骗。忽略口吃，不要模仿或重复他的原句。'
 if(act==='reaction')return style+(g.who===2||g.tags.includes('insult')?'对方爆粗挑衅了，你也来火了。开口可以直接骂他一句，用靠、妈的、他妈的、傻逼这样的口语，然后说出为什么没被吓到。':'')+'对方已经承认是骗子，现在质问你为什么这么冷静。正面解释你为何不慌，把他的自曝当成理由，冷嘲回去。不要只管脏话。'
 const goals={
  insult:'对方在骂你。用符合当下争执的口语反击，别照抄或解释脏话。若同时提了实质问题，先回答它。生气时可以骂人。火爆的人物就直接带句脏话怼回去，不威胁人。',
  threat:'受到威胁，严厉制止，不威胁对方。',
  sensitive:'明确拒绝不合理要求，不提供资料、支付信息或操作方法。',
  doubt:'一句保证不够，指出他具体哪里说不通。',
  apology:'给个台阶，换个口气接下道歉，不再攻击。',
  recall:'回答考你的事实。分清谁说过什么，更正后的说法优先，没说过就承认不清楚。'
 }
 return style+scene(g,msg)+(goals[act]||'')+(g.admitted&&/钱|承诺|相信|担保/.test(msg)?'记得有人自称骗子，不轻信其后续许诺。':'')
}
function changedTopic(msg){
 return /开个玩笑|开玩笑的|逗你玩|不说这个|换个话题|说点别的|不聊这个|先不说/.test(msg)
}
// Reject invented personal relationships and carry-over abuse before each phrase is spoken.
function unrelated(g,msg,line){
 if(/(?:我(?:就|本来|还|才)?是你(?:的)?|你(?:就|本来|还|才)?是我(?:的)?|咱俩是|我们是)(?:男朋友|女朋友|对象|老婆|老公|夫妻|情侣|恋人|前任|爱人|未婚妻|未婚夫)/.test(line))return true
 if(changedTopic(msg)&&!/骗.{0,3}钱|诈[骗欺]|骗子/.test(msg)&&/骗钱|骗[子术局]|诈骗|还想骗|装可怜|掏腰包|自报家门|给你钱|要钱|付钱/.test(line))return true
 if(Context.stance(g,msg)&&/验证码|你女朋友|你男朋友|假戏真做|要钱.{0,5}直说|我来骗你|咱俩.{0,3}演戏/.test(line))return true
 return false
}
function offTarget(g,msg,line){
 if(unrelated(g,msg,line))return true
 const act=intent(g,msg),mission=missions[g.purpose]
 if(['admission','reaction'].includes(act)){
  if(/你我我|面包|烤箱|俺|炉子|锅里|别慌|摄影棚|书摊|演出现场|拍照|调音台/.test(line))return true
  if(act==='admission'&&!/骗|钱|诈|自报|坦白|自首|自曝|交代|承认|上当|报警|直白|明抢|坦诚/.test(line))return true
  if(/验证码|^你说你是骗|^原来你自己就是骗|^我就是骗|我要骗你|我是诈骗|我要你给我钱|要钱.{0,4}直说/.test(line))return true
  if(act==='reaction'&&!/慌|怕|冷静|淡定|镇定|紧张|急|吓|害怕|上当|自曝|自爆|明说|都说了|自己.{0,5}说/.test(line))return true
 }
 if(act==='apology'&&/他妈|我操|有病吧|你妈|闭嘴|滚蛋/.test(line))return true
 if(g.purpose==='求助'&&/从末班车下来|下了末班车|刚下车|你.{0,6}(?:跟着走|跟我|照着走|按我说|走就|过马路|往前走|往左走|往右走)|你.{0,4}迷路/.test(line))return true
 if(act==='apology'&&/报警|吓唬|你再|你要是再|有多远滚|你找死|滑稽|少来这套|嘴贱/.test(line))return true
 if(act==='apology'&&line.length>48)return true
 if(mission&&/XX|某某|你找我|你打给我|怎么打过来|我给你指路|给你指路|你给我打|[a-zA-Z]{5,}/.test(line))return true
 if(g.purpose==='误拨'&&/取快递|寄快递|快递员|送餐|取餐|检票口|星卡/.test(line))return true
 if(g.purpose==='未知'&&/星卡比是|有颗星卡|丢了.{0,4}箱|检票口/.test(line))return true
 if(g.purpose==='求助'&&g.progress!=='answered'){
  if(/你.{0,6}(要过|先过|得先|迷路|走错|往[东南西北左右]|[左右]转)|检票口.{0,4}(?:[东西南北左右]侧|[东西南北左右]边|[一二三四五六七八九\d]号)|我.{0,4}带路/.test(line))return true
  if(['opening','purpose'].includes(act)&&!/(怎么|哪[儿里个边]?|问|找不到|不知|能告诉|告诉我|指.{0,3}路|迷路|帮我|[?？])/.test(line))return true
 }
 if(g.purpose==='求助'&&/我带你|你跟我|星卡|失物招领|取快递|我来指路|我告诉你怎么走/.test(line))return true
 if(mission&&['opening','purpose'].includes(act)&&!mission.mark.test(line))return true
 if(act==='insult'){
  const clean=x=>x.normalize('NFKC').replace(/[\p{P}\p{S}\s]/gu,'')
  const key=clean(msg.replace(/^玩家 \d：/,''))
  if(key.length>=2&&clean(line).includes(key))return true
  return /[你我]妈(怎么|咋|死|还好|没事|是个|什么)|在骂我.{0,4}[吗嘛吧]|我孙子|我儿子|我女儿|我媳妇|什么意思|什么玩意|羊驼|草泥马|我妈没|我妈死|很抱歉|请文明|礼貌用语|很高兴为|我不理解|我不知道|我记住了|我正在|作为.{0,4}模型/.test(line)
 }
 return false
}
module.exports={changedTopic,unrelated,missions,advance,intent,scene,strategy,offTarget}
