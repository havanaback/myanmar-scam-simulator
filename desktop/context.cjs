// Dialogue evidence stays inside this call. Only quoted player statements can become facts.
function speaker(msg){return msg.match(/^玩家 [12]：/)?.[0].slice(0,-1)||'对方'}
const plain=msg=>msg.replace(/^玩家 [12]：/,'').normalize('NFKC').trim()
function admits(msg){
 const t=plain(msg).replace(/[“「"].*?[”」"]/g,'').replace(/[\s，,。！!]/g,'')
 if(/(?:说|问|怀疑|以为|觉得|骂|质疑|诬陷|冤枉|说过)我|如果我|假如我|假设我|要是我|我(?:真|可|才|又)?不(?:是|会|想|可能|打算)|我没有|我没骗|我被|我是(?:反诈|防诈|诈骗受害|被骗)|我(?:就)?是(?:诈骗|骗子).{0,2}[吗么嘛?]/.test(t))return false
 return /我(?:就|真|确实|其实|也|本来|特么|他妈的?)*(?:是(?:个|搞|干|做)?(?:诈骗|骗子|骗钱|骗你钱)|(?:专门|打电话|打来|就是|过来|来|想|准备|要|打算|为了)*(?:诈骗你|骗(?:你|您|你的|你点|点)?钱|骗你的钱|骗你来的))/.test(t)
}
function stance(g,msg){
 if((g.admitted||admits(msg))&&/(?:冷静|镇定|淡定|不怕|不急|不慌|没反应|不紧张|不生气|不害怕|还笑|怎么还没挂)/.test(msg))return 'reaction'
 if(admits(msg))return 'admission'
 return ''
}
function track(g,msg){
 const role=speaker(msg),t=plain(msg)
 g.facts??={}
 const facts=g.facts[role]??={}
 if(stance(g,msg)==='admission'){
  g.repeatedAdmission=!!g.admitted?.[role]
  g.admitted??={}
  g.admitted[role]=t.slice(0,120)
 }
 const update=(field,value)=>{
  value=value?.split(/(?:其实|不过|但是|然后|我还|我也|是只|今年|他是|她是|它是|你呢|记住|叫我|在这|住在|能不能|喜欢吃)/)[0]?.trim()
  if(value&&!/^(?:啥|什么|谁|哪|怎么|多少)|[?？]|(?:吗|呢|来着)$/.test(value))facts[field]=value.slice(0,32)
 }
 let prev=g.subject?.role===role?g.subject.field:''
 for(const part of t.split(/[，,。！!；;\n]/)){
  if(!part||/别人说|他说我|她说我|要是|假设|如果/.test(part))continue
  const pet=part.match(/(?:我家|我的|我养的|这只)?(猫|狗|小猫|小狗|宠物|猫咪|狗狗)(?:的名字)?(?:其实|现在|改名|是)?叫(?:做)?(.+)$/)
  const self=part.match(/(?:^|^其实|^对了|^更正一下|^记好了|^不是.+?是)(?:我叫|我名字叫|我的名字是|我改名叫|叫我|喊我)(.+)$/)
  const location=part.match(/^(?:我现在|我家|我)(?:住在|来自|搬到了|住)(.+)$/)
  const fav=part.match(/^我(?:最|特别|很)?喜欢(吃|喝|听|看)?(.+)$/)
  let field='',value
  if(pet){field=pet[1].includes('猫')?'猫名':pet[1].includes('狗')?'狗名':'宠物名';value=pet[2]}
  else if(self){field='称呼';value=self[1]}
  else if(location){field='居住地';value=location[1]}
  else if(fav){field='喜欢'+(fav[1]||'');value=fav[2]}
  else if(prev&&/^(?:是|应该是|改成|改叫|叫|其实是)/.test(part)&&/说错|记错|改叫|改成|不是|更正|口误|不对/.test(t)){
   field=prev;value=part.replace(/^(?:是|应该是|改成|改叫|叫|其实是)/,'')
  }
  if(field){update(field,value);prev=field;g.subject={role,field}}
 }
}
function memory(g,msg,history){
 const memo={}
 if(g.facts&&Object.values(g.facts).some(f=>Object.keys(f).length))memo.各人最新自述=g.facts
 if(g.admitted&&(/骗|钱|不怕|冷静|淡定|记得|刚才|信我/.test(msg)||g.act==='reaction'))memo.曾经自称来骗钱的人=Object.keys(g.admitted)
 if(g.progress==='answered'&&g.lead&&g.lead!==msg)memo.已收到的答复=g.lead
 // Recover older relevant utterances outside the window, while retaining speaker labels.
 const keys=new Set(plain(msg).match(/[\p{L}0-9]{2,}/gu)?.flatMap(w=>Array.from(w.slice(1),(_,i)=>w.slice(i,i+2)))||[])
 const older=g.history.slice(0,g.history.length-history.length)
 const relevant=older.filter(r=>r.role==='user').map((r,i)=>({i,s:r.content.slice(0,150),n:[...keys].filter(k=>r.content.includes(k)).length})).filter(r=>r.n>0).sort((a,b)=>b.n-a.n||b.i-a.i).slice(0,3)
 if(relevant.length)memo.更早的原话=relevant.map(r=>r.s)
 return memo
}
module.exports={admits,stance,track,memory,speaker}
