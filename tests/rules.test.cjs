const {test}=require('node:test'),assert=require('node:assert/strict')
const G=require('../desktop/game.cjs'),AI=require('../desktop/ai.cjs')
const game=()=>{const g=G.create();G.answer(g);return g}
test('unrevealed credential stays in main process and terminal locked',()=>{
 const g=G.create()
 assert.match(g.code,/^GAME-\d{4}-\d{4}$/)
 assert.equal(JSON.stringify(G.view(g)).includes(g.code),false)
 assert.equal(G.search(g),false)
 G.answer(g);assert.equal(G.verify(g,g.code),'locked')
 assert.equal(g.earned,0)
})
test('20s cooldown, no duplicates, pool exhausted',()=>{
 const g=game()
 for(let j=0;j<5;j++){
  assert.ok(G.search(g,j*20000))
  assert.equal(G.search(g,j*20000+19999),false)
 }
 assert.equal(G.search(g,100000),false)
 assert.equal(new Set(g.unlocked).size,5)
})
test('hit, repeated hit, mismatch, ordinary message',()=>{
 const g=game()
 G.search(g,0)
 const c=g.unlocked[0]
 assert.equal(G.turn(g,c.value).delta,15)
 assert.equal(G.turn(g,c.value).delta,0)
 assert.equal(G.turn(g,c.options.find(s=>s!==c.value)).delta,-10)
 assert.equal(G.turn(g,'你好').delta,0)
 assert.deepEqual([g.trust,g.patience,g.round],[35,83,4])
})
test('3 clues, wrong code, success only once, clean restart',()=>{
 const g=game()
 for(let j=0;j<3;j++){G.search(g,20000*j);G.turn(g,g.unlocked[j].value)}
 assert.equal(g.trust,75)
 assert.equal(g.revealed,true)
 assert.equal(G.verify(g,g.code+' '),'wrong')
 assert.equal(g.earned,0)
 assert.equal(G.verify(g,g.code),'won')
 assert.equal(g.earned,g.reward)
 assert.equal(G.verify(g,g.code),'locked')
 assert.equal(g.tries,2)
 const r=G.create(g.who)
 assert.deepEqual([r.phase,r.trust,r.patience,r.round,r.start,r.end,r.tries,r.earned,r.history.length,r.unlocked.length],['ring',30,100,0,0,0,0,0,0,0])
})
test('zero trust locks terminal',()=>{
 const g=game(),wrong=g.clues[0].options.find(x=>x!==g.clues[0].value)
 for(let j=0;j<3;j++)G.turn(g,wrong)
 assert.equal(g.reason,'被来电者识破')
 assert.equal(G.verify(g,g.code),'locked')
})
test('zero patience locks terminal',()=>{
 const g=game()
 for(let j=0;j<34;j++)G.turn(g,'晚上好')
 assert.equal(g.reason,'耐心耗尽')
 assert.equal(G.verify(g,g.code),'locked')
})
for(const cloud of [true,false])test((cloud?'SSE':'NDJSON')+' handles split UTF-8 chunks',async()=>{
 const raw=cloud?'data: {"choices":[{"delta":{"content":"午夜"}}]}\n\ndata: [DONE]\n':'{"message":{"content":"午夜"}}\n{"done":true}'
 let line=''
 for await(const s of AI.decode([...Buffer.from(raw)].map(v=>Buffer.from([v])),cloud))line+=s
 assert.equal(line,'午夜')
})
