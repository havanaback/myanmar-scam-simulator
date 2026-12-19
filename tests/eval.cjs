const {spawn}=require('node:child_process'),path=require('node:path'),fs=require('node:fs'),os=require('node:os')
const AI=require('../desktop/ai.cjs'),G=require('../desktop/game.cjs'),C=require('../desktop/conversation.cjs')
const port=11436,model=process.argv[3]||'qwen3:4b'
const cfg={port,model,backend:'ollama'}
const scenarios=[
 [2,'误拨',['','你妈','草泥马','对不起，刚才我口气不好。','所以你找我到底有什么事？','你打错了，我不是车站的人。']],
 [0,'求助',['','我叫小雨，我也在赶车。','你还记得我叫啥吗？','你打给我是为了啥？','直走，前面左转就是检票口。']],
 [1,'未知',['','尼玛死了','抱歉，刚才那句话我收回。','你打来干嘛的？']],
 [3,'主动外呼',['','草泥马','对不起，我说话太冲了。']]
]
async function run(){
 if(await AI.detect(port))throw Error('Port 11436 is occupied')
 const home=fs.mkdtempSync(path.join(os.tmpdir(),'game-eval-'))
 const proc=spawn(path.resolve('engine/ollama.exe'),['serve'],{cwd:home,stdio:'ignore',windowsHide:true,
 env:{...process.env,USERPROFILE:home,HOME:home,OLLAMA_HOST:'127.0.0.1:'+port,OLLAMA_MODELS:path.resolve(process.argv[2]||'../outputs/LocalAI'),OLLAMA_NO_CLOUD:'1'}})
 try{
  for(let i=0;i<50&&!await AI.detect(port);i++)await new Promise(r=>setTimeout(r,250))
  if(!(await AI.detect(port))?.includes(model))throw Error('Supply a model directory and installed model name')
  let total=0,passed=0,checks=0,first=[],end=[]
  for(const [who,purpose,lines] of scenarios){
   let g
   do{g=purpose==='主动外呼'?G.outgoing():G.create()}while(g.who!==who||g.purpose!==purpose)
   G.answer(g)
   for(const msg of lines){
    const event=msg?G.turn(g,msg):{}
    const start=Date.now()
    let result='',latency
    for await(const t of AI.stream(cfg,'',g,event,msg,AbortSignal.timeout(100000))){
     if(!result)latency=Date.now()-start
     result+=t
    }
    const duration=Date.now()-start
    if(total){first.push(latency);end.push(duration)}
    const line=AI.dialogue(result,msg),act=C.intent(g,msg)
    total++
    const scored=act==='insult'||C.missions[purpose]&&['opening','purpose'].includes(act)||act==='recall'
    const pass=act==='recall'?line.includes('小雨'):!C.offTarget(g,msg,line)
    if(scored){checks++;passed+=Number(pass)}
    console.log([g.name,purpose,msg||'<开场>',act,line,latency,duration,scored?pass?'ok':'FAIL':'-'].join(' | '))
    g.history.push({role:'user',content:msg||AI.opening(g)},{role:'assistant',content:line})
   }
  }
  const pct=(a,p)=>a.sort((a,b)=>a-b)[Math.ceil(a.length*p)-1]
  console.log({model,total,passed,checks,p50first:pct(first,.5),p95first:pct(first,.95),p50end:pct(end,.5),p95end:pct(end,.95)})
 }finally{proc.kill()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
