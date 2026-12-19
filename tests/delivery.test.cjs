const test=require('node:test'),assert=require('node:assert/strict')
const G=require('../desktop/game.cjs'),AI=require('../desktop/ai.cjs')
const acting=require('../desktop/acting.cjs'),{phrases}=require('../desktop/phrases.cjs'),{perform}=require('../engine/speech/performance.cjs')
test('emotion changes with the conversation for every character',()=>{
 for(let i=0;i<4;i++){
  const g=G.outgoing();g.who=i;G.answer(g)
  for(const [msg,expected]of [['我忙了一天没吃饭','care'],['哈哈太逗了','joy'],['谢谢你','warm'],['你这个蠢货',i===2?'anger':'annoy'],['对不起，我道歉','ease']]){
   G.turn(g,msg);assert.equal(g.feeling,expected);assert.equal(G.view(g).feeling,expected)
   assert.ok(acting.direction(g,msg))
  }
 }
})
test('an older question can recall a specific fact outside the recent history',()=>{
 const g=G.outgoing()
 g.history=[{role:'user',content:'你好'},{role:'assistant',content:'你好啊'},{role:'user',content:'我家的猫叫小雨'},{role:'assistant',content:'挺好听'}]
 for(let i=0;i<18;i++)g.history.push({role:'user',content:'聊点别的吧'},{role:'assistant',content:'行啊'})
 assert.match(AI.cue(g,{},'我家的猫叫啥？'),/小雨/)
 assert.doesNotMatch(AI.cue(g,{},'对不起我刚才太急了'),/小雨/)
})
test('segment playback starts early, avoids duplicating the first phrase and keeps codes intact',()=>{
 const list=[],feed=phrases((s,i)=>list.push([s,i]))
 const text='先别收拾了，你的手没烫着吧？'
 for(let k=1;k<=text.length;k++)feed(text.slice(0,k))
 assert.equal(list[0][0],'先别收拾了，')
 feed(text+'\n任务凭证  GAME-1234-5678',true)
 assert.deepEqual(list,[['先别收拾了，',0],['你的手没烫着吧？',1],['任务凭证  GAME-1234-5678',2]])
})
test('quoted actions do not get read before cleanup',()=>{
 const lines=[],feed=phrases(s=>lines.push(s))
 const raw='他皱眉问：“有事不能好好说？”'
 feed(raw);assert.deepEqual(lines,[])
 feed(AI.dialogue(raw),true);assert.deepEqual(lines,['有事不能好好说？'])
})
test('voice controls change pace without changing speaker and keep anger bounded',()=>{
 for(let who=0;who<4;who++){
 const p=(feeling,rate)=>perform({who,text:'你没事吧？',feeling,rate})
 assert.ok(p('care').speed<p('joy').speed)
 assert.ok(p('plain',.85).speed<p('plain',1.2).speed)
 assert.equal(p('plain',.85).pitch,p('plain',1.2).pitch)
 assert.ok(p('anger',1.2).speed<=1.34)
 }
})
test('avoid replaying stale replies',()=>{
 assert.ok(AI.repeat('猫又打翻了面？它是不是在报复你？',['猫叫蛋挞？它是不是又在报复你？']))
 assert.ok(AI.repeat('蛋挞。',['蛋挞！']))
 assert.ok(!AI.repeat('你吃的那碗面呢？',['蛋挞！']))
})

test('local repeat regenerated once, no stale line in playback, no cloud retry',async t=>{
 const g=G.outgoing()
 G.answer(g)
 g.history.push({role:'user',content:'嗨'},{role:'assistant',content:'你谁啊？'})
 const urlLog=[]
 t.mock.method(global,'fetch',async(url,opts)=>{
  urlLog.push(url)
  const remote=url.startsWith('https:')
  const answer=urlLog.length===2?'我刚收工。':'你谁啊？'
  const raw=remote?'data: '+JSON.stringify({choices:[{delta:{content:answer}}]})+'\n\n':JSON.stringify({message:{content:answer}})+'\n'
  return new Response(raw)
 })
 async function line(backend){
  let text=''
  for await(const bit of AI.stream({backend,model:'qwen3:4b',port:11435},'',g,{},'下班了吗？',new AbortController().signal))text+=bit
  return text
 }
 assert.equal(await line('ollama'),'我刚收工。')
 assert.equal(urlLog.length,2)
 assert.equal(await line('deepseek'),'你谁啊？')
 assert.equal(urlLog.length,3)
})
test('newest speaker apology overrides previous argument and keeps all earlier facts',async t=>{
 const g=G.outgoing(-1,true)
 G.answer(g)
 g.history.push({role:'user',content:'玩家 2：我叫阿福'},{role:'assistant',content:'你有病吧？'})
 const msg='玩家 1：抱歉，我说重了。'
 const event=G.turn(g,msg)
 let request
 t.mock.method(global,'fetch',async(_,o)=>{
  request=JSON.parse(o.body)
  return new Response('{"message":{"content":"好啦，算了。"}}\n')
 })
 for await(const bit of AI.stream({backend:'ollama',model:'qwen3:4b',port:11435},'',g,event,msg,new AbortController().signal))assert.ok(bit)
 assert.match(request.messages[0].content,/和解/)
 assert.ok(request.messages.at(-1).content.endsWith(msg))
 assert.ok(JSON.stringify(request.messages).includes('玩家 2：我叫阿福'))
 assert.equal(g.history.length,2)
})
