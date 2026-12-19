const {test}=require('node:test'),assert=require('node:assert/strict')
const G=require('../desktop/game.cjs'),T=require('../desktop/tasks.cjs'),E=require('../desktop/emotion.cjs'),AI=require('../desktop/ai.cjs')
test('expanded insult tags respect quotes',()=>{
 for(const v of ['尼玛死了','草泥马','操 你 妈','N M S L','妮玛死啦','你妈没了','你个二百五'])assert.ok(E.classify(v).includes('insult'))
 assert.deepEqual(E.classify('有人说“草泥马”'),[])
})
test('emotion preserves turns, speaker memory and raw input',()=>{
 const g=G.outgoing();G.answer(g)
 g.history=[{role:'user',content:'我叫阿福'},{role:'assistant',content:'你好阿福'}]
 for(const x of ['草泥马','抱歉','你辛苦了','没死不能找你吗？']){
 const p=AI.prompt(g,G.turn(g,x),x)
 assert.deepEqual(p.slice(1,-1),g.history);assert.equal(p.at(-1).content,x)
 }
})
test('four apps require task goals plus verified clues, then pay once',()=>{
 const a=T.account()
 for(const mode of ['credit','love','social','gift']){
 const g=G.outgoing(-1,true);assert.equal(g.phase,'idle');assert.ok(T.choose(g,mode));G.answer(g)
 for(let k=0;k<4;k++){G.search(g,k*20000);G.turn(g,g.unlocked[k].value)}
 assert.equal(g.trust,90);assert.equal(g.revealed,false)
 const msg={credit:'修理服务'+g.reward+'游戏币，游戏信用卡',love:'喜欢周末去公园吗',social:'星港福利',gift:'游戏礼品卡换礼包'}[mode]
 assert.ok(G.turn(g,msg).unlock);assert.equal(G.verify(g,g.code),'won')
 const before=a.balance;T.complete(a,g);T.complete(a,g);assert.equal(a.balance,before+g.reward)
 }
 assert.equal(a.wins,4);T.trade(a,'vip');const n=a.balance;T.trade(a,'wall');T.trade(a,'wall');assert.equal(a.balance,n-25)
 T.trade(a,'claim',3);T.trade(a,'claim',3);assert.equal(a.balance,n+5)
})
test('cooperative game requires four distinct matches and keeps the highest alert level',()=>{
 const g=G.outgoing(-1,true);G.answer(g)
 for(let k=0;k<3;k++){G.search(g,k*20000);G.turn(g,g.unlocked[k].value)}
 for(let k=0;k<5;k++)G.turn(g,g.unlocked[0].value)
 assert.equal(g.revealed,false);G.search(g,60000);assert.equal(G.turn(g,g.unlocked[3].value).unlock,true)
})
test('simulated cards survive saves and are unique to each restart format',()=>{
 const a=T.account();assert.match(a.card,/^ME-\d{4}-\d{4}$/)
 assert.equal(T.account(a).card,a.card);assert.equal(T.account({...a,balance:0}).balance,0)
})

test('filter stage directions and ground answers in verified clues',()=>{
 assert.equal(AI.dialogue('你挑眉问：“你干嘛？”'),'你干嘛？')
 const g=G.outgoing();G.answer(g);G.search(g)
 const c=g.unlocked[0],turn=G.turn(g,c.value)
 assert.ok(AI.prompt(g,turn,c.value)[0].content.includes(c.label+'是'+c.value))
})

test('strip interleaved stage prose and echoed questions',()=>{
 assert.equal(AI.dialogue('“没死不能找你吗？”我撇了撇嘴，“你有别的事？','没死不能找你吗？'),'你有别的事？')
 assert.equal(AI.dialogue('“阿福，蛋挞。”我挑眉，“猜对了吗？”'),'阿福，蛋挞。猜对了吗？')
})
