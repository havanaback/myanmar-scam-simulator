const {test}=require('node:test'),assert=require('node:assert/strict')
const E=require('../desktop/emotion.cjs'),G=require('../desktop/game.cjs')
test('detect tone tags, NFKC, multi-tag messages and quoted speech',()=>{
 for(const [msg,tag] of [['我是这里的主管','authority'],['快点','pressure'],['你辛苦了','sympathy'],['你真聪明','flattery'],['你个傻 逼','insult'],['你给我等着','threat'],['我错了','apology']])assert.ok(E.classify(msg).includes(tag))
 assert.deepEqual(E.classify('你不是笨蛋'),[])
 assert.deepEqual(E.classify('有人骂我“蠢货”，我很难过'),[])
 assert.deepEqual(E.classify('快点！你这蠢货！'),['pressure','insult'])
})
test('same insult, hot temper vs patient',()=>{
 for(const [id,anger,patience,mood] of [[2,65,93,'愤怒'],[3,17,87,'平静']]){
  const g=G.create();g.who=id;G.answer(g);G.turn(g,'你这蠢货！')
  assert.deepEqual([g.anger,g.patience,g.mood,g.trust],[anger,patience,mood,30])
 }
})
test('rage saturation, cool down and restart',()=>{
 const g=G.create();g.who=2;G.answer(g)
 G.turn(g,'你这个白痴');G.turn(g,'你这个白痴')
 assert.equal(g.anger,100);assert.equal(g.mood,'暴怒')
 G.turn(g,'抱歉，我错了。');assert.equal(g.anger,63)
 G.turn(g,'你辛苦了');assert.equal(g.anger,51)
 G.turn(g,'你好');assert.equal(g.anger,46)
 const next=G.create();assert.deepEqual([next.tags,next.anger,next.mood],[[],0,'平静'])
})
