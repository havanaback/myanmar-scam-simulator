// Only start speech early for complete, unambiguous phrases. Quoted role-play
// waits for the dialogue filter. Never synthesize a partial task code.
function boundary(text,index,final){
 if(!final&&/[“”「」"【】（()*:：]/.test(text))return 0
 const credential=text.indexOf('\n任务凭证')
 if(credential===0)return final?text.length:0
 if(credential>0)return credential
 const parts=/[。！？!?，,；…\n]+/g
 for(const m of text.matchAll(parts)){
  const n=m.index+m[0].length
  if(n<3||n<5&&!/[。！？!?\n]/.test(m[0]))continue
  if(/[，,]/.test(m[0])&&index>0&&n<15)continue
  if(final&&text.length-n<5)return text.length
  return n
 }
 return final?text.length:0
}
function phrases(enqueue){
 let sent='',index=0
 return function feed(text,final=false){
  if(!text.startsWith(sent))return
  for(;;){
   const rest=text.slice(sent.length)
   const n=boundary(rest,index,final)
   if(!n)break
   const part=rest.slice(0,n)
   sent+=part
   if(/[\p{L}\d]/u.test(part))enqueue(part.trim(),index++,sent.length,part.length)
  }
 }
}
module.exports={phrases,boundary}
