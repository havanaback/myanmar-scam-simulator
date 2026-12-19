const G=require('../desktop/game.cjs'),AI=require('../desktop/ai.cjs')
async function run(port,model){
 const cfg={backend:'ollama',port,model}
 if(!(await AI.detect(port))?.includes(model))throw Error('请先下载并加载指定模型')
 let g
 do{g=G.outgoing()}while(g.who!==2)
 G.answer(g)
 g.history=[{role:'user',content:AI.opening(g)},{role:'assistant',content:'嗯？你这是谁啊？'}]
 for(const msg of ['你我我是诈骗','我是诈骗来骗你钱的','你特么我骗钱你还怎么冷静吗']){
  const event=G.turn(g,msg)
  console.log('玩家',msg,'怀疑',g.suspicion,'状态',g.feeling,g.act)
  let line='',first
  const t=Date.now()
  for await(const bit of AI.stream(cfg,'',g,event,msg,AbortSignal.timeout(120000))){
   if(!line)first=Date.now()-t
   line+=bit
  }
  line=AI.dialogue(line,msg)
  console.log(g.name,line,first,Date.now()-t)
  g.history.push({role:'user',content:msg},{role:'assistant',content:line})
 }
}
run(Number(process.argv[2]||11435),process.argv[3]||'qwen3.5:4b').catch(e=>{console.error(e.message);process.exitCode=1})
