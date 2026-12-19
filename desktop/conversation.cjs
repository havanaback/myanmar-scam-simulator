// Game state and speech acts are determined locally. Sample lines illustrate tone only.
const missions={
 '误拨':{aim:'你在星港站丢了绿皮箱，打来问车站失物招领处有没有人捡到。你不知道箱子在哪。',mark:/皮箱|失物|行李|箱子|箱包|招领/},
 '求助':{aim:'你正要去坐末班车，还没上车，你是迷路的乘客，你打来向对方求助，想知道检票口在哪。',mark:/检票|末班|赶车|车站|赶不上|问路|哪边走/},
 '未知':{aim:'你打电话是为了问对方愿不愿意互换一张星卡，看看谁运气好。还没开局，不解释规则，不暴露同行身份。',mark:/星卡|换卡|换张|交换|比运气|碰碰运气/}
}
const voices=[
 ['外冷内热，先克制，烦了说反话。','还好我开了免提，不然这句得贴着耳朵挨。','淡淡地点破对方没教养，像“好大的本事”这样的反话。'],
 ['沉稳直接，冷幽默，专挑逻辑漏洞。','你这话我倒回去听了两遍，还是没对上。','用反问挤兑他，嘴上很凶却没半点道理。'],
 ['性子急，嘴快，爱吐槽，火大时爆粗口。','好家伙，你这弯拐得我差点没跟上。','劈头就是一句“靠”或“你他妈”，用一句损人的反问怼他。'],
 ['慢悠悠，亲切，爱用生活里的事调侃，真生气时会训人。','我这老花镜都戴上了，也没看明白。','先叹口气，再用长辈的口气损一下他的臭脾气。']
]
function intent(g,msg){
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
 if(!mission)return
 const match=g.purpose==='求助'?/左转|右转|直走|往[左右前]|[一二三四五六七八九\d]号[口门]/:g.purpose==='误拨'?/捡到|找到了|在.{0,6}(服务台|前台)|没人交/:/同意|不玩|不换|愿意换/
 if(g.act==='wrong')g.progress='wrong'
 else if(match.test(msg)&&!g.tags.includes('insult')){g.progress='answered';g.lead=msg.slice(0,70)}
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
 else if(g.progress==='answered')move='仅跟进对方的答复。'
 else if(g.round>=2&&!mission.mark.test(g.history.at(-1)?.content||''))move='接完对方的话，用后半句具体提回原来的事。'
 if(g.purpose==='求助'&&g.progress==='answered'&&act==='chat')move='对方刚给你指了路。你才是接受帮助的乘客，用第一人称向对方道谢，说你这就去。只说自己的行动。'
 if(g.purpose==='求助'&&g.progress!=='answered')move+='你完全不知道路线和方位，不准给对方指路。'
 return '你是主动拨号的人。'+mission.aim+progress+move+'绝不能编造新来意。'
}
function strategy(g,msg){
 const act=intent(g,msg),[style,banter,retort]=voices[g.who]
 const mission=scene(g,msg)
 let goal=''
 if(act==='insult'){
  const family=/[你泥尼妮][妈玛马麻娘]|[家祖]人|全家|爹|nmsl|cnm/i.test(msg)
  const hurt=family?'对方说的是骂人话。别提任何亲戚家人或动物，只回击他的态度。':'对方在故意羞辱你，别按字面去回答。'
  goal=hurt+(g.history.length&&g.feeling==='anger'&&g.anger>=85?'对方再次挑衅，嘲笑他只会翻来覆去骂那几个字。':'')+'你听懂了，要有自尊。'+(g.anger>=60?'你已经火大，直接反呛。可以说“靠”“他妈的”“有病吧”，别威胁人身安全。':'当面顶回去，表达不爽。')+
  '别照抄或解释脏话，不拼接原句，不问是不是在骂人，不说教。说法：'+retort
 }else if(act==='threat')goal='对方在吓你，严厉制止，别反过来威胁。'
 else if(act==='sensitive')goal='你听出了不合理的要求。明确拒绝，抓住荒唐的地方质疑他。绝不提供资料、操作方法或支付信息。'
 else if(act==='doubt')goal='光一句保证没有说服你。抓住具体矛盾吐槽。'
 else if(act==='apology')goal='用自己的口头习惯给个台阶，别说接受道歉这种书面话，也别继续骂人。'+['小声舒口气。','干脆利落，把刚才的不快翻篇。','还有点委屈，抱怨一句刚才差点吓到自己。','像长辈一样让人别往心里去。'][g.who]
 else if(act==='recall')goal='只回答他问的事实，用一个短句收尾，不要转到其他事。'
 else if(act==='chat'&&/搞笑|离谱|笑死|荒唐|开玩笑|哈哈|吹牛/.test(msg)&&['plain','joy','curious'].includes(g.feeling))goal='可以拿具体细节开玩笑。语感示例（不要照搬）：'+banter
 return style+mission+goal
}
function offTarget(g,msg,line){
 const act=intent(g,msg),mission=missions[g.purpose]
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
module.exports={missions,advance,intent,scene,strategy,offTarget}
