// One emotional state drives the conversation, face and voice for this turn.
const cast=[
 {style:'夜班摄影师，刚洗完一卷胶片。爱观察细节，有点认生，熟了会不动声色地开玩笑。',care:'先替人觉得委屈，轻声说。',joy:'嘴角带笑，拿自己打趣。',anger:'越气越冷，话短，反讽。',ease:'心软了，想和好但有点别扭。'},
 {style:'现场调音师，才从吵闹的演出现场出来。惜字如金，严肃脸讲冷笑话。',care:'不太会安慰人，笨拙但实在。',joy:'绷不住笑，破例多说两句。',anger:'压着火，干脆戳破对方的荒唐逻辑。',ease:'接受道歉，给对方留台阶。'},
 {style:'面包店学徒，站了一整天，终于能歇会儿。脑子转得快，喜欢自嘲，嘴硬心软。',care:'先替对方打抱不平，随后放软。',joy:'被逗乐了，顺着对方的话接个梗。',anger:'当场炸毛，短促回怼，偶尔带句他妈的。',ease:'气消得快，半嗔半笑地和好。'},
 {style:'旧书摊老板，正在给旧书包封皮。爱琢磨小事，偶尔使坏，有街坊聊天的亲切感。',care:'像长辈拉家常，心疼，别讲大道理。',joy:'乐呵呵，拿生活里的糗事打趣。',anger:'平常让着人，真火了才沉着脸训一句。',ease:'宽厚地揭过，别再教育对方。'}
]
const labels={plain:'平静',curious:'好奇',care:'心疼',joy:'乐了',warm:'亲近',shy:'害羞',guard:'警惕',ease:'缓和',annoy:'不悦',anger:'愤怒',tired:'疲惫',surprise:'意外'}
function feel(g,text){
 const has=t=>g.tags.includes(t)
 if(has('apology'))return 'ease'
 if(has('insult')||has('threat'))return g.anger>=60?'anger':'annoy'
 if(g.anger>=60&&g.angerDelta>=-5)return 'anger'
 if(/难过|委屈|崩溃|累死|累了|好累|加班|心烦|失恋|心情不好|想哭|伤心|生病|好饿|没吃|失眠|孤独|去世|好怕|焦虑|被裁|倒霉|好惨|好痛|烫伤/.test(text))return 'care'
 if(g.suspicion>=65||has('authority')||has('threat'))return 'guard'
 if(has('pressure')||g.anger>=25)return 'annoy'
 if(has('flattery')||/喜欢你|想你了|真可爱|心动|好看|声音好听/.test(text))return ['shy','guard','joy','warm'][g.who]
 if(has('sympathy')||/谢谢|辛苦|抱抱|没关系|陪你|晚安/.test(text))return 'warm'
 if(/哈哈|笑死|太逗|笑话|好笑|开心|逗你|开玩笑|中奖|太好了|嘿嘿|搞笑/.test(text))return 'joy'
 if(/居然|没想到|不敢信|真的假的|突然/.test(text))return 'surprise'
 if(g.patience<25)return 'tired'
 if(['care','ease','shy','joy'].includes(g.feeling)&&!/[?？]/.test(text))return 'warm'
 return /我家|我叫|我养|我有个|今天我/.test(text)?'curious':'plain'
}
function direction(g,msg){
 const c=cast[g.who]
 const cues={plain:'自在闲聊。',curious:'真有点好奇，接住细节。',warm:'放下点戒心，亲切些。',shy:'被夸得有点不好意思，别客套。',guard:'心里打鼓，只针对可疑细节质疑。',annoy:'有点恼了，直接表示不爽。',tired:'没多少耐性了。',surprise:'愣了一下，流露惊讶。'}
 let tone=c[g.feeling]||cues[g.feeling]||cues.plain
 if(g.tags.includes('insult'))return tone+'对方在骂你，你觉得受到了冒犯，不必客气，别照搬他的词，不威胁。'
 if(g.anger>=85&&g.feeling!=='ease')tone+='忍无可忍，直接回击。'
 if(g.feeling==='ease'&&g.anger>=25)tone+='还有余怒。'
 if(g.suspicion>=70)tone+='仍对对方的承诺存疑。'
 if(g.phase==='lost')return tone+'你要挂了，简短告别。'
 if(g.feeling==='ease')return tone+'与他和解，不再攻击，只说一句简短的口语。'
 if(/还记得|记不记得|叫什么|叫啥|忘了|刚才.{0,8}(说|讲|提)|上次提/.test(msg))return '对方在考你的记忆。优先用对方原话中的正确名字或细节直接回答。不要反问或猜测。'
 if(g.feeling==='care')return tone+'挑对方刚说的一个具体细节，替他委屈一下，像朋友那样心疼他。别说“我理解”“别太辛苦”，别反问或讲道理。'
 if(/没[啊呀呢]?[？?]?$|了吗|了没|有没有|是不是|能不能|要不要/.test(msg)&&!g.tags.includes('insult'))return tone+'先明确回答是或否，再随口补个生活细节，别反问。'
 if(/吗|没[啊呀呢]?[？?]?$|几点|[？?]|怎么|什么|为啥|哪儿|咋/.test(msg))tone+='先正面回答这一问，不要用问题回避。'
 if(g.history.at(-1)?.content.match(/[?？]$/))tone+='这次以陈述句收尾。'
 return tone
}
function recall(g,msg){
 const words=msg.replace(/^玩家 \d：/,'').replace(/[，。？！?、\s]/g,'')
 const candidates=[]
 for(let j=2;j<g.history.length;j+=2){
  const raw=g.history[j].content
  const text=raw.replace(/^玩家 \d：/,'')
  let score=0
  if(/我叫|我的名字|叫我|昵称/.test(text)&&/名|我叫|叫我|我是谁/.test(words))score+=7
  for(const noun of ['猫','狗','宠物','同事','孩子','生日','爱好','喜欢','吃','工作','上班','住','车站','城市','颜色','外号','朋友','妹妹','哥哥']){
   if(text.includes(noun)&&words.includes(noun))score+=4
  }
  for(let k=1;k<words.length;k++)if(text.includes(words.slice(k-1,k+1)))score++
  if(/叫|名字|喜欢/.test(text)&&!/[?？]|叫啥|叫什么/.test(text))score+=1
  if(score>=3)candidates.push({score,j,raw})
 }
 return candidates.sort((a,b)=>b.score-a.score||b.j-a.j).slice(0,2).map(x=>x.raw.slice(0,92)).join(' / ')
}
module.exports={cast,feel,direction,recall,labels}
