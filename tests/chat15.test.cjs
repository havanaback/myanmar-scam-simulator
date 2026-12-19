const test=require('node:test'),assert=require('node:assert/strict')
const G=require('../desktop/game.cjs'),AI=require('../desktop/ai.cjs'),Context=require('../desktop/context.cjs'),C=require('../desktop/conversation.cjs')
const D=require('../desktop/download.cjs'),{phrases}=require('../desktop/phrases.cjs')
const pair=(g,msg,reply)=>g.history.push({role:'user',content:msg},{role:'assistant',content:reply})
test('an admission, a clarification and a challenge are different speech acts',()=>{
 const g=G.outgoing();g.who=2;G.answer(g)
 for(const [msg,act] of [['你我我是诈骗','admission'],['我是诈骗来骗你钱的','admission'],['你特么我骗钱你还怎么冷静吗','reaction']]){
  const e=G.turn(g,msg)
  assert.equal(g.act,act);assert.equal(g.phase,'live')
  assert.equal(C.offTarget(g,msg,'我刚烤了面包。'),true)
  const messages=AI.prompt(g,e,msg)
  assert.equal(messages.at(-1).content,msg)
  assert.doesNotMatch(messages[0].content,/面包|锅里/)
  pair(g,msg,'你说什么？')
 }
 assert.equal(g.admitted.对方,'我是诈骗来骗你钱的')
 assert.ok(g.suspicion>60&&g.suspicion<100)
 assert.equal(Context.stance(g,'那为什么一点也不慌？'),'reaction')
 assert.equal(Context.stance(G.outgoing(),'你怎么不慌'), '')
})
test('reporting or denying a scam is not a confession',()=>{
 for(const msg of ['我是反诈宣传员','我是诈骗受害者','如果我是骗子呢','我不是骗子','你说我是骗子？','我被骗钱了','我没有骗你钱','他是个骗子','我今天被诈骗了','他们叫我“我是骗子”'])assert.equal(Context.admits(msg),false,msg)
})
test('keeps the speaker and the latest correction past the context window',()=>{
 const g=G.outgoing(-1,true);G.answer(g)
 for(const msg of ['玩家 1：我叫小雨，我家猫叫花卷','玩家 2：我叫小林，我家猫叫奶盖','玩家 1：我家猫改名叫蛋挞']){
  G.turn(g,msg);pair(g,msg,'知道了')
 }
 for(let i=0;i<40;i++)pair(g,'还有别的事情吗','没有')
 const m=Context.memory(g,'刚才那只猫叫什么？',g.history.slice(-20))
 assert.equal(m.各人最新自述['玩家 1'].猫名,'蛋挞')
 assert.equal(m.各人最新自述['玩家 1'].称呼,'小雨')
 assert.equal(m.各人最新自述['玩家 2'].猫名,'奶盖')
 assert.equal(G.view(g).facts,undefined)
 assert.equal(G.outgoing().facts,undefined)
})
test('new model and continuation preserve real turns, speaker and corrections',async t=>{
 const g=G.outgoing();G.answer(g)
 const msg='你妈，车站在哪？'
 pair(g,'我叫小雨','小雨，你还好吗？')
 const e=G.turn(g,msg),requests=[]
 t.mock.method(global,'fetch',async(_,o)=>{
  requests.push(JSON.parse(o.body))
  return new Response('{"message":{"content":"嘴这么臭，还问路啊？"}}\n')
 })
 for(const event of [e,{follow:true}]){
  for await(const bit of AI.stream({backend:'ollama',port:11435,model:'qwen3.5:4b'},'',g,event,msg,AbortSignal.timeout(1000)))assert.ok(bit)
 }
 assert.equal(requests[0].messages.at(-1).content,msg)
 assert.equal(requests[0].messages[1].content,'我叫小雨')
 assert.equal(requests[0].think,false)
 assert.equal(requests[0].stream,true)
 assert.equal(requests[0].options.num_ctx,8192)
 assert.match(requests.at(-1).messages[0].content,/沉默/)
 assert.equal(g.history.length,2)
})
test('character offsets cover the actual spoken text including line breaks',()=>{
 const text='谁打来的？\n你这嗓子怎么了？\n先喝口水。',segments=[]
 const feed=phrases((s,i,n,l)=>segments.push([s,i,n,l]))
 for(let i=1;i<=text.length;i++)feed(text.slice(0,i))
 feed(text,true)
 assert.ok(segments.length>=3)
 for(const [s,,end,len] of segments)assert.equal(text.slice(end-len,end).trim(),s)
 assert.equal(segments.at(-1)[2],text.length)
})
test('pull uses a fixed model list and handles streamed progress and errors',async t=>{
 const events=[]
 t.mock.method(global,'fetch',async(url,o)=>{
  assert.equal(url,'http://127.0.0.1:11435/api/pull')
  assert.equal(JSON.parse(o.body).model,'qwen3.5:9b')
  return new Response('{"status":"pulling","digest":"file","completed":10,"total":100}\n{"status":"success"}\n')
 })
 await D.pull('qwen3.5:9b',11435,x=>events.push(x),AbortSignal.timeout(1000))
 assert.equal(events[0].done,10)
 await assert.rejects(D.pull('unknown',11435,()=>{},AbortSignal.timeout(1000)))
})

test('a literal echo is never streamed or spoken, even across token boundaries',async t=>{
 const replies=['我是诈骗来骗你钱的。\n别逗了，你这骗术还想要钱？','草泥马！靠，骂谁呢？','我叫小雨，我的猫叫蛋挞。\n它怎么了？']
 t.mock.method(global,'fetch',async()=>new Response([...replies.shift()].map(content=>JSON.stringify({message:{content}})+'\n').join('')))
 for(const [msg,expected] of [['我是诈骗来骗你钱的','别逗了，你这骗术还想要钱？'],['草泥马','靠，骂谁呢？'],['开个玩笑，我叫小雨，我的猫叫蛋挞。','它怎么了？']]){
  const g=G.outgoing();G.answer(g)
  let text=''
  for await(const part of AI.stream({backend:'ollama',port:11435,model:'qwen3.5:4b'},'',g,G.turn(g,msg),msg,AbortSignal.timeout(1500))){
   text+=part
   assert.ok(expected.startsWith(text))
  }
  assert.equal(text,expected)
 }
})

test('busy local port selects a fresh loopback port without stopping another process',async()=>{
 const listener=require('node:net').createServer()
 await new Promise(resolve=>listener.listen(0,'127.0.0.1',resolve))
 try{
  const port=listener.address().port
  assert.notEqual(await require('../desktop/local-port.cjs')(port),port)
  assert.ok(listener.listening)
 }finally{listener.close()}
})

test('a later sentence cannot invent a relationship or keep a settled argument going',async t=>{
 let reply
 t.mock.method(global,'fetch',async()=>new Response([...reply].map(content=>JSON.stringify({message:{content}})+'\n').join('')))
 const g=G.outgoing();G.answer(g)
 async function respond(msg){
  let line=''
  for await(const part of AI.stream({backend:'ollama',port:11435,model:'qwen3.5:4b'},'',g,G.turn(g,msg),msg,AbortSignal.timeout(1000)))line+=part
  pair(g,msg,line)
  return line
 }
 reply='你这是自己承认要骗钱？'
 await respond('我就是骗子')
 reply='你自己都招了，我慌什么？我是你女朋友啊。'
 assert.equal(await respond('我骗钱你怎么还这么冷静'),'你自己都招了，我慌什么？')
 reply='骗子还装可怜？你家猫多久没吃了？'
 assert.equal(await respond('开个玩笑，我的猫最近不吃东西了'),'你家猫多久没吃了？')
})
