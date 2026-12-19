const test=require('node:test'),assert=require('node:assert/strict')
const G=require('../desktop/game.cjs'),AI=require('../desktop/ai.cjs')
const C=require('../desktop/conversation.cjs'),E=require('../desktop/emotion.cjs')
test('slurs are directed speech acts, not questions or reported speech',()=>{
 for(const msg of ['你妈','你妈！','尼玛死了','草泥马','草 泥 马','你他妈的','操你妈','你丫的','你有病吧','ＮＭＳＬ','玩家 1：你妈'])assert.ok(E.classify(msg).includes('insult'),msg)
 for(const msg of ['你妈最近身体还好吗？','你妈没来吗','我妈的手机','他妈的今天真倒霉','他骂我草泥马','有人喊“你妈”','你好吗','你妈妈的名字','这个词是什么意思'])assert.ok(!E.classify(msg).includes('insult'),msg)
})
test('after a tangent, all incoming calls keep the same mission and remember progress',()=>{
 for(const [purpose,answer] of [['误拨','有人捡到了，在前台'],['求助','前面左转'],['未知','我不玩']]){
  const g=G.create();g.purpose=purpose;G.answer(g)
  for(const msg of ['你妈','不好意思','你打来干嘛的？',answer,'你到底要问什么？']){
   const e=G.turn(g,msg)
   assert.match(AI.cue(g,e,msg),C.missions[purpose].mark)
   assert.equal(g.purpose,purpose)
  }
  assert.equal(g.progress,'answered');assert.equal(g.lead,answer)
  G.turn(g,'你打错了');assert.equal(g.progress,'wrong')
 }
})
test('local checks identify literal replies, swapped roles and drift',()=>{
 const g=G.create(-2);G.answer(g)
 assert.equal(C.offTarget(g,'','喂，你找我什么事？'),true)
 G.turn(g,'草泥马')
 for(const bad of ['我他妈的草泥马是什么玩意儿！','你问的是羊驼吗？','我妈没死过！','啧，你这是在骂我孙子吧？','你妈怎么了？我可没你那么低级。'])assert.equal(C.offTarget(g,'草泥马',bad),true)
 assert.equal(C.offTarget(g,'草泥马','靠，嘴上能积点德吗？'),false)
})
test('retry keeps caller data out of the instructions and preserves a mixed question',async t=>{
 const g=G.create(-2);G.answer(g)
 g.history.push({role:'user',content:'我叫小雨'},{role:'assistant',content:'你好'})
 const msg='你妈，车站在哪？',e=G.turn(g,msg),requests=[]
 t.mock.method(global,'fetch',async(_,o)=>{
  requests.push(JSON.parse(o.body).messages)
  return new Response(JSON.stringify({message:{content:requests.length===1?'我妈没死过！':'你会不会好好说话？'}})+'\n')
 })
 let text=''
 for await(const v of AI.stream({backend:'ollama',model:'qwen3:4b',port:11435},'',g,e,msg,AbortSignal.timeout(5000)))text+=v
 assert.equal(requests.length,2);assert.equal(text,'你会不会好好说话？')
 for(const request of requests){
  assert.doesNotMatch(request[0].content,/小雨|车站在哪/)
  assert.match(request.at(-1).content,/车站在哪/)
  assert.ok(request.some(h=>h.role==='user'&&h.content.includes('小雨')))
  assert.ok(request.at(-1).content.endsWith(msg))
 }
})

test('incoming call stays in role after an apology and a change of subject',()=>{
 const g=G.create(-2);G.answer(g)
 G.turn(g,'对不起')
 assert.equal(C.offTarget(g,'对不起','我正急着去取快递呢'),true)
 g.purpose='求助'
 assert.equal(C.offTarget(g,'对不起','我给你指路，先直走。'),true)
 assert.equal(C.offTarget(g,'我叫小雨','我这站的检票口在东侧，你得先过那条小巷。'),true)
 assert.equal(C.offTarget(g,'你打给我是为了啥？','我的检票口在左边。'),true)
 assert.equal(C.offTarget(g,'对不起','没事，刚刚是我着急了。'),false)
 assert.equal(AI.dialogue('咳了一声，他说：“够呛！”'),'够呛！')
})

test('the passenger stays the one receiving help after directions arrive',()=>{
 const g=G.create();g.purpose='求助';G.answer(g)
 const msg='直走，前面左转就是检票口。'
 G.turn(g,msg)
 assert.equal(g.progress,'answered')
 assert.match(C.scene(g,msg),/接受帮助/)
 assert.equal(C.offTarget(g,msg,'左边那盏灯亮着呢，你跟着走就行。'),true)
 assert.equal(C.offTarget(g,msg,'多谢，我这就去。'),false)
 assert.equal(C.offTarget(g,'你打给我是为了啥？','我刚从末班车下来，想找检票口。'),true)
 G.turn(g,'我道歉')
 assert.equal(C.offTarget(g,'我道歉','你要是再这么大声，我可真要报警了。'),true)
})
