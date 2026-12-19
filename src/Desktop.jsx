import {Meter,textGesture} from './levels'
import React,{useState as use,useEffect,useRef} from 'react'
import {PhoneCall,ShoppingBag,Folder,Camera as Cam,BookText,Power,Search,Settings,Languages,Volume2,VolumeX,Mic,Copy,SendHorizontal,Check,X,LockKeyhole,Square,Minus} from 'lucide-react'
import {Market,Wallpaper,AppIcon,apps,colors} from './Market'
import {capture,stop} from './mic'
import {Users,Shuffle,Phone,PhoneOutgoing,WalletCards} from 'lucide-react'
import logo from '../assets/logo.svg'
import Face from './Face'
import Camera from './Camera'
const call=window.line.call
const money=n=>'$'+n.toLocaleString('en-US')
const icons={phone:PhoneCall,camera:Cam,folder:Folder,shop:ShoppingBag,book:BookText,power:Power,scan:Search}
function Icon({id}){if(id==="terminal")id="base";if(apps[id])return <AppIcon id={id}/>;const Tag=icons[id];return <span className={'appIcon '+id}><Tag size="78%" fill={['folder','shop','phone','camera','book'].includes(id)?'currentColor':'none'}/></span>}
function Window({title,id,layer,rect,hide,focus,close,children,screen}){
 const [pos,move]=use(),[large,zoom]=use(false),drag=useRef()
 const [w,h]=screen, [left,top,width,height]=rect
 const sw=large?Math.min(w,width*1.55):width,sh=large?Math.min(h,height*1.55):height
 const x=large?(w-sw)/2:Math.max(0,Math.min(w-sw,pos?.x??left))
 const y=large?(h-sh)/2:Math.max(0,Math.min(h-sh,pos?.y??top))
 return <article style={{width:sw,height:sh,left:x,top:y,zIndex:layer,display:layer?'flex':'none'}} onPointerDown={focus}>
 <div className="titlebar" onDoubleClick={()=>zoom(!large)}
 onPointerDown={e=>{if(large||e.target.closest('button'))return;drag.current={x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture(e.pointerId)}}
 onPointerMove={e=>{if(!drag.current)return
 const dx=(e.clientX-drag.current.x)*w/innerWidth,dy=(e.clientY-drag.current.y)*w/innerWidth
 drag.current={x:e.clientX,y:e.clientY};move({x:x+dx,y:y+dy})}}
 onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null}>
 <Icon id={id}/>{title}<div className="controls" onDoubleClick={e=>e.stopPropagation()}>
 <button title="最小化" onClick={hide}><Minus strokeWidth={4}/></button>
 <button title="切换窗口大小" onClick={()=>zoom(!large)}><Square size={17} strokeWidth={3}/></button>
 <button title="关闭窗口" onClick={close}><X size={21} strokeWidth={4}/></button>
 </div></div>{children}</article>
}
export default function Desktop(props){
 const {s,i,setI,show,g,now,seconds,time,punishing,penaltyAt,voicing,live,ring,busy,open,cd,all,chat,waiting,writing,input,bottom,draft,edit,talk,submit,insert,verify,num,type,err,error,warn}=props
 const [windows,set]=use({camera:1,phone:2,shop:null,folder:null,terminal:null,wall:null}),[selection,sel]=use('phone'),[compact,short]=use(false),[tip,notify]=use(''),[mic,listen]=use(false)
 const z=useRef(3),timer=useRef(),[size,resize]=use([innerWidth,innerHeight])
 useEffect(()=>{const on=()=>resize([innerWidth,innerHeight]);addEventListener('resize',on);return ()=>removeEventListener('resize',on)},[])
 const scale=Math.min(size[0]/1360,size[1]/891)
 const w=size[0]/scale,h=size[1]/scale-80
 function change(id,v){set(o=>({...o,[id]:v}))}
 function focus(id){change(id,++z.current);sel(id)}
 function pop(msg){notify(msg);clearTimeout(timer.current);timer.current=setTimeout(()=>notify(''),3900)}
 const app=(id,title,rect)=>({id,title,layer:windows[id],rect,screen:[w,h],focus:()=>focus(id),hide:()=>change(id,0),close:()=>change(id,id==='camera'?0:null)})
 const center=Math.min(w*.515-174,w-905)
 const controlX=Math.max(4,center-460)
 useEffect(()=>{if(open){focus('terminal');pop('已收到任务凭证，请输入完整号码。')}},[open])
 useEffect(()=>{if(live&&!busy&&!g.round&&chat.length&&windows.folder===null)pop('打开 Random Apps 检索线索，或点击左下角蓝色手册。')},[live,busy])
 useEffect(()=>{if(windows.phone)bottom.current?.scrollIntoView({block:'end'})},[!!windows.phone])
 const nowDate=new Date(now),clock=nowDate.toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})
 const date=nowDate.getFullYear()+'/'+String(nowDate.getMonth()+1).padStart(2,'0')+'/'+String(nowDate.getDate()).padStart(2,'0')
 const status=g.trust<20?'警觉':g.trust<40?'戒备':g.trust<g.threshold?'中性':'信任'
 async function copy(t){try{await navigator.clipboard.writeText(t);pop('已复制')}catch{pop('请选择文字，按 Ctrl + C 复制')}}
 const seen=useRef('')
 useEffect(()=>{
  const last=s.pending||g.transcript.at(-1)
  if(!live||!last?.me||last.tag==='玩家 '+(s.room.role==='guest'?1:2))return
  const k=g.id+'/'+(s.pending?g.transcript.length:g.transcript.length-1)
  if(seen.current===k)return
  seen.current=k;textGesture(last.text)
 },[s.pending,g.transcript.length,g.id,live])
 const guest=s.room.role==='guest',idle=g.phase==='idle',capturing=useRef(0)
 useEffect(()=>{props.setListening(!!mic)},[mic])
 useEffect(()=>{if(!live||busy){capturing.current++;stop(true);listen(false)}},[live,busy])
 async function record(){
 if(mic){stop();return}
 if(!live||busy){pop('接通并等待对方说完后可语音输入');return}
 const k=++capturing.current;listen(true)
 try{
  await call('silence')
  const data=await capture()
  if(k!==capturing.current)return
  listen('decoding')
  const a=data.pcm?await call('mic',data):{}
  if(k!==capturing.current)return
  if(a?.text){edit(d=>(d+a.text).slice(0,400));input.current?.focus()}else pop(a?.error||'没听清，请靠近麦克风再试一次。')
 }catch{pop('无法打开麦克风，请到游戏设置 → 麦克风权限中允许桌面应用访问。')}
 finally{if(k===capturing.current)listen(false)}
 }
 const disconnected=g.phase==='lost'
 const name=g.name
 async function choose(id){
  if(disconnected)return
  if(guest){pop('本局由房主选择任务');return}
  if(busy){pop('请等对方说完再切换任务');return}
  if(g.mode!==id){
   const ok=await call('choose',id)
   if(ok!==true){pop('凭证已生成，请先完成本局');focus('terminal');return}
   warn('');type('')
  }
  change('shop',0);change('folder',0);focus('terminal')
 }
 useEffect(()=>{if(disconnected){focus('phone');change('shop',0);change('terminal',0);change('folder',0)}},[disconnected])
 useEffect(()=>{if(idle){change('terminal',null);focus('phone')}},[g.id])

 const left=g.deadline?Math.max(0,Math.ceil((g.deadline-(g.end||now))/1000)):i.limit
 const age=(now-penaltyAt)/1000
 useEffect(()=>{if(punishing){short(false);focus('camera');notify('')}},[punishing])
 useEffect(()=>{if(ring||live){focus('phone');notify('')}},[ring,live])

 return <div className={punishing?"screen penalized":"screen"} style={{width:w,height:h+80,transform:'scale('+scale+')'}}>
 <div className={s.profile.theme?"desk custom":"desk"} style={{"--wall":colors[s.profile.theme]}} onClick={()=>sel('')}/>
 {['shop','folder','phone'].map((id,j)=><button key={id} className={'shortcut '+(selection===id?'chosen':'')} style={{left:j===1?136:12,top:j===2?137:7}} title={['应用市场与每日解锁','线索检索、设置和玩法','接听来电'][j]} onClick={()=>focus(id)}><Icon id={id}/>{['斯卡马松','Random Apps','电话'][j]}{j===0&&!g.earned&&<b>!</b>}</button>)}
 {['credit','love','gift','social'].map((id,j)=><button key={id} className={'shortcut '+(g.mode===id?'chosen':'')} style={{left:12,top:267+j*130}} onClick={()=>choose(id)}><AppIcon id={id}/>{apps[id][0]}</button>)}
 {s.profile.wall&&<button className="shortcut" style={{left:136,top:137}} onClick={()=>focus('wall')}><AppIcon id="wall"/>背景</button>}
 <button className="shortcut" style={{left:136,top:267}} onClick={()=>show('rooms')}><span className="appIcon people"><Users size={46}/></span>双人群聊</button>
 <button className="shortcut" style={{left:136,top:397}} onClick={()=>show('options')}><span className="appIcon config"><Settings size={46}/></span>模型与语音</button>
 {ring?<div className="caller" style={{left:center,top:(h-450)*.37,zIndex:9999}}>
 <div className="halo"><Face id={g.who}/></div><div className="contact">{g.kind}</div>
 <span>来电…</span><div className="callbuttons"><button title="拒接" onClick={()=>call('shuffle')}><X size={51} strokeWidth={4}/></button>
 <button className="answer" title="接听" onClick={()=>talk()}><PhoneCall size={39} fill="white"/></button></div>
 {err&&<small className="red">{err}</small>}</div>:<Window {...app('phone',g.coop?'双人群聊　·　'+(s.room.connected?'2':'1')+' / 2':idle?'电话　·　拨号台':'电话',[center,h-707,348,680])}>
 {idle?<div className="dial">
 <div className="brand"><img src={logo}/><b>缅甸诈骗器</b><button title="模型与语音" onClick={()=>show('options')}><Settings size={20}/></button></div>
 <div className="directory"><div><span>{g.coop?'双人挑战':'外呼名单'}</span>{!g.coop&&<button onClick={()=>call('shuffle')}><Shuffle size={16}/>换一个</button>}</div>
 <div className="portrait"><Face id={g.who}/></div>
 <strong>{g.kind}</strong><small>{g.age} 岁　·　{g.trait}　·　{g.coop?'极高警觉':g.who===3?'一般警觉':'高度警觉'}</small>
 </div>
 <div className="target"><b>{g.task}</b><strong>{money(g.reward)}</strong></div>
 <div className="target"><span>信任目标 {g.threshold}%</span><span>{time(i.limit)} 限时</span></div>
 <button className="answer" disabled={busy||!!s.room.role&&(!s.room.connected||guest)} onClick={()=>talk()}><PhoneOutgoing size={23}/>{s.room.role?!s.room.connected?'等待朋友加入':guest?'等待房主开始':'开始群聊':i.ready?'拨打电话':'选择 AI 模型'}</button>
 <button className="roomlink" onClick={()=>show('rooms')}><Users size={19}/>{s.room.role?s.room.online?'互联网房间 · 查看房间号':'房间 '+s.room.code:'创建或加入双人群聊'}</button>
 <div className="dialinfo">{err||s.room.error||(s.room.role?'每人轮流发言，共享进度':'待机时可收到陌生来电')}</div>
 <div className="cardstrip"><WalletCards size={21}/><span>{s.profile.card}</span><b>{money(s.amount)}</b></div>
 </div>:<>
 {disconnected?<div className="disconnected">
 <div className="blackout"><span>呼叫已断开</span><div className="terminated"><b>!!!</b><div>呼叫<br/>已终止</div><small>连接已断开</small></div></div>
 <div className="actions"><button onClick={()=>show('options')}><Languages/></button><i/><button onClick={async()=>setI(await call('tts',!i.tts))}>{i.tts?<Volume2/>:<VolumeX/>}</button><button title="通话已结束" disabled><Mic/></button></div>
 <b className="count">{Math.min(7,Math.max(0,7-Math.floor((now-g.end)/1000)))}</b></div>:<div className="telephone">
 <div className="trust"><div>对方信任<span className={g.suspicion>=70?"red":""}>{status} · 怀疑 {g.suspicion}%</span></div><div><div className="meter"><div style={{width:g.trust+'%'}}/></div><span>{g.trust}%</span></div></div>
 <div className="identity"><div className="faceplate"><div>{g.kind}</div><Face id={g.who} speaking={voicing||!i.tts&&!!writing} feeling={g.feeling} audio={voicing} anger={g.anger}/></div>
 <Meter source="caller"/>
 <div className="details" title={g.tags.length?'本轮语气 · '+g.tags.join('、')+'　愤怒变化 '+(g.angerDelta>0?'+':'')+g.angerDelta:'语气平和时愤怒逐轮下降'}>{ring?<span>{i.ready?g.purpose+' · '+name+' · '+g.age+' 岁':'AI 待连接'}</span>:<><span>{g.age} 岁 · {g.trait==='耐心'?'温和':g.trait} · 耐心 {g.patience}</span><span className={g.anger>=60?"red":""}>{g.mood}{g.anger>0?' · 怒 '+g.anger:''}</span><span>{time(seconds)}</span></>}</div></div>
 <div className="dialogue"><div className="tagline"><small title="本轮识别到的语气与愤怒变化">{live&&g.tags.length?g.tags.join(" · ")+"　愤怒 "+(g.angerDelta>0?"+":"")+g.angerDelta:""}</small><button title="复制对话" className="copyChat" onClick={()=>copy(chat.map(m=>(m.me?m.tag||'我':name)+'：'+m.text).join('\n'))}><Copy size={15}/></button></div>
 <div className="messages">{ring&&<div className="incoming"><PhoneCall size={30}/><strong>{name} 正在来电</strong><small>{i.ready?'主动来电 · 接听后自由对话':'点击下方按钮配置 AI'}</small></div>}
 {[...chat,...(waiting?[{text:writing,pending:true}]:[])].flatMap(m=>{
  if(m.me||!m.text)return [m]
  const parts=m.text.split(/(?<=[。！？!?])(?=[^。！？!?\s])|\n+(?!任务凭证)/u).filter(v=>v.trim())
  return parts.length?parts.map((text,j)=>({...m,text,pending:m.pending&&j===parts.length-1})): [m]
 }).map((m,k)=>{
 const code=m.text.match(/(?:GAME|STAR|GIFT|DATE)-\d{4}-\d{4}$/)?.[0]
 return <div key={k} className={'message '+(m.me?(m.tag==='玩家 2'?'me second':'me'):'')}><div className="bubble">
 <b>{m.me?m.tag||'我':g.kind.toLowerCase().replace(/(^| |")[a-z]/g,c=>c.toUpperCase())}</b>
 <div>{m.text||(!g.deadline?g.coop?'正在加入群聊…':seconds>3&&i.backend==='ollama'?'正在加载本地模型…':'正在接通…':'…')}{m.pending&&<i/>}</div>
 {code&&!m.me&&!m.pending&&<button className="copy" onClick={()=>copy(code)}><Copy size={14}/>复制凭证</button>}
 </div></div>})}
 {err&&<div className="red">{err}</div>}<div ref={bottom}/></div>
 <div className="compose"><textarea ref={input} disabled={!live||busy} maxLength={400} rows={1} placeholder={mic?mic==='decoding'?'本地识别中…':'正在听，再点一次结束…':ring?'':busy?'对方正在说话…':'输入消息…'} value={draft} onChange={e=>edit(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();submit()}}}/>
 {mic===true&&<Meter source="mic"/>}
 <button title={busy?'停止生成':'发送'} onClick={busy?()=>call('stop'):submit} disabled={busy?guest:!draft.trim()||!live}>{busy?<Square size={18}/>:<SendHorizontal fill="currentColor"/>}</button></div></div>
 <div className="actions">
 <button title="语言与 AI 设置" disabled={busy} onClick={()=>show('options')}><Languages/></button>
 {ring?<button className="answer" disabled={busy} onClick={()=>talk()}>{i.ready?'接听':'配置 AI'}</button>:<button className="hang" onClick={()=>call(guest?'leave':'hang')}>{guest?'离开群聊':g.coop?'结束群聊':'挂断'}</button>}
 <button title={i.tts?'关闭朗读':'开启朗读'} onClick={async()=>setI(await call('tts',!i.tts))}>{i.tts?<Volume2 size={40} fill="white"/>:<VolumeX size={35}/>}</button>
 <button title="语音输入" className={mic?'listening':''} onClick={record}><Mic size={32} fill="white"/></button>
 </div></div>}</>}</Window>}
 {disconnected&&<div className="afterglow"/>}
 <Window key={punishing?'boss':'desk'} {...app('camera','相机',[w-540,h-(compact?64:438),539,compact?62:436])}>
 {!compact&&<Camera active={live} answering={voicing} fx={i.fx} turn={g.round} penaltyAt={penaltyAt}/>}<div className="camBar">{punishing?<strong>{age<1.3?'业绩超时 · 老板来了！':age<3.65?'惩罚 1 / 2　电棍警告':'惩罚 2 / 2　老板的臭屁攻击'}</strong>:<button onClick={()=>short(!compact)}>{compact?'▼ 展开':'▲ 展示'}</button>}</div></Window>
 <Window {...app('folder','Random Apps',[controlX,Math.max(0,h-676),422,552])}>
 <div className="utility"><div className="uLine"><b>线索检索</b><span>{g.unlocked.length} / {g.total}</span></div>
 <p>把查到的关键词放进对话里，每轮核对一条。首次命中 +15，重复不加分。</p>
 <div className="list">{Array.from({length:g.total},(_,idx)=>{
 const c=g.unlocked[idx]
 return c?<button key={idx} className="found" disabled={busy} onClick={()=>{insert(c);focus('phone')}}><small>{c.label}</small><b>{c.value}</b>{c.used?<Check size={18}/>:'插入'}</button>:<div className="unknown" key={idx}><LockKeyhole size={16}/>线索 0{idx+1}</div>})}</div>
 <button className="search" disabled={!live||busy||!!cd||all} onClick={()=>call('search')}>{all?'已全部解锁':cd?'冷却 '+cd+' 秒':ring?'请先接听电话':'获取线索'}</button>
 <div className="uLine"><button disabled={busy} onClick={()=>show('options')}><Settings size={16}/>设置</button><button onClick={()=>show('help')}>玩法说明</button><button onClick={()=>focus('terminal')}>验证终端</button></div></div></Window>
 <Window {...app('shop','斯卡马松',[(w-932)/2,Math.max(6,(h-718)/2),932,718])}>
 <Market s={s} choose={choose} busy={busy} openWall={()=>{change('shop',0);focus('wall')}}/></Window>
 <Window {...app('wall','背景',[controlX+12,130,395,385])}><Wallpaper s={s} pop={pop}/></Window>
 <Window {...app('terminal',apps[g.mode][0],[controlX+12,h-640,414,553])}>
 <div className="utility terminal"><div className="uLine"><b>{g.task}</b><span>{money(g.reward)}</span></div>
 <p>{g.mode==="base"?"信任达到 "+g.threshold+" 后，对方会提供本局虚构凭证。":"聊天完成以下目标，并让信任达到 "+g.threshold+"。仅限游戏虚构资料，切换任务会重置目标。"}</p>
 <div className="goals">{g.goals.map(q=><div key={q.label} className={q.done?'done':''}>{q.done?<Check size={17}/>:<Square size={15}/>} {q.label}</div>)}</div>
 <div className="uLine">{g.mode==='love'?'约会凭证':g.mode==='gift'?'礼品卡代码':g.mode==='social'?'星港保障编号':g.mode==='credit'?'虚构游戏卡号':'任务号码'} <small>{open?num?'待验证':'已获得':'未获得'}</small></div>
 <input className="number" value={num} onChange={e=>{type(e.target.value.toUpperCase());warn('')}} onKeyDown={e=>{if(e.key==='Enter')verify()}} disabled={guest||!open||busy} maxLength={18} spellCheck="false" placeholder={({base:"GAME",credit:"GAME",gift:"GIFT",love:"DATE",social:"STAR"})[g.mode]+"-0000-0000"}/>
 <button className="search" disabled={guest||!open||!num||busy} onClick={verify}>{guest?'等待房主验证':'验证号码'}</button>
 <p className={error?'red':''}>{error||(open?'请输入对话中的完整虚构凭证':'可在 Random Apps 中检索线索')}</p>
 <div className="income uLine">本局收益 <b>{money(g.earned)}</b><button onClick={()=>focus('shop')}>市场</button><button onClick={()=>focus('folder')}>检索线索</button></div>
 </div></Window>
 {tip&&<div className="toast">{tip}</div>}
 <div className="taskbar">
 <button title="系统菜单" onClick={()=>show('menu')}><Icon id="power"/></button>
 <button title="玩法手册" onClick={()=>show('help')}><Icon id="book"/></button>
 {['phone','camera','folder','shop','terminal','wall'].filter(id=>windows[id]!==null).map(id=><button key={id} title={{phone:'电话',camera:'相机',folder:'线索检索',shop:'应用市场',terminal:'任务验证',wall:'背景'}[id]} className={'running '+(windows[id]?'visible':'')} onClick={()=>windows[id]?change(id,0):focus(id)}><Icon id={id==="terminal"?g.mode:id}/></button>)}
 <div className="spacer"/>
 {live&&!g.coop&&<button className={'owncard '+(g.offer?'exchange':'')} title="虚构星卡，泄露给同行将导致出局" onClick={()=>{edit(s.profile.card);focus('phone');pop('这是你自己的游戏星卡，发给同行会导致出局。')}}><WalletCards size={23}/><span>{g.offer?'对方提议对换星卡':'我的星卡'}<br/>{s.profile.card}</span></button>}
 {live&&g.coop&&<button className="owncard" onClick={()=>show('rooms')}><Users/>{guest?'玩家 2':'玩家 1'} · 房间</button>}
 <button className="scores" onClick={()=>focus('terminal')}><span>个人{money(s.amount)}</span><div>团队{money(g.earned)} <em>/</em> <strong>配额 {money(g.reward)}</strong></div><span>{live?"剩余时间":idle||ring?"任务时限":"业绩回顾"} {time(left)}</span></button>
 <button className="clock" title="接线设置" disabled={busy} onClick={()=>show('options')}>{clock}<span>{date}</span></button><div className="endbar"/>
 </div>
 </div>
}


