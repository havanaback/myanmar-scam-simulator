const {test}=require('node:test'),assert=require('node:assert/strict'),G=require('../desktop/game.cjs')
test('caller and purpose rotate, with reset suspicion and clock',()=>{
 let g=G.create(-2)
 for(let j=0;j<40;j++){let next=G.create(g.who,g.purpose)
 assert.notEqual(next.who,g.who);assert.notEqual(next.purpose,g.purpose)
 assert.equal(next.deadline,0);assert.equal(next.suspicion,0);g=next}
})
test('suspicion can be lowered and full suspicion disconnects',()=>{
 let g=G.create(-2);G.answer(g)
 G.turn(g,'赶紧给我凭证号码');assert.equal(g.suspicion,52)
 G.turn(g,'对不起');assert.equal(g.suspicion,38)
 G.turn(g,'赶紧给我凭证号码');G.turn(g,'赶紧给我凭证号码')
 assert.equal(g.suspicion,100);assert.equal(g.phase,'lost');assert.equal(g.trust,30)
 assert.equal(G.verify(g,g.code),'locked')
})
test('timeout disallows a late match and cannot revoke a completed call',()=>{
 const g=G.create();G.answer(g);g.revealed=true;g.trust=80;g.deadline=Date.now()-1
 assert.equal(G.verify(g,g.code),'locked');assert.equal(g.reason,'任务超时');assert.equal(g.earned,0)
 const v=G.create();G.answer(v);v.revealed=true;v.trust=80;v.deadline=Date.now()+5000
 assert.ok(!G.expire(v,v.deadline-1));assert.equal(G.verify(v,v.code),'won');assert.ok(!G.expire(v,v.deadline+1))
})
