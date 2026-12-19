import React,{useState as use,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {Check,X,RefreshCw,FolderOpen} from 'lucide-react'
import {useSound,listenVoice} from './sound'
import Desktop from './Desktop'
import logo from '../assets/logo.svg'
import './style.css'
const call=window.line.call
const money=n=>'$'+n.toLocaleString('en-US')
const time=n=>[Math.floor(n/60),Math.floor(n%60)].map(x=>String(x).padStart(2,'0')).join(':')
const mode=i=>i?.backend==='deepseek'?'DeepSeek':'Ollama'
function Modal({title,close,children}){
 return <div className="veil" onMouseDown={e=>{if(e.target===e.currentTarget)close?.()}}><section className="modal" role="dialog" aria-modal="true"><div className="row"><h2>{title}</h2>{close&&<button className="icon" onClick={close}><X/></button>}</div>{children}</section></div>
}
function Options({i,setI,close,transfer}){
 const [sample,setSample]=use('plain'),[key,setKey]=use(''),[tip,setTip]=use(''),[wait,pending]=use(false)
 async function update(k,v){
  if(wait)return
  pending(true);setTip('')
  try{const x=await call(k,v)
   if(x?.error){setTip(x.error);return}
   setI(x)
   if(k==='key'){setTip(v===null?'已删除密钥':'校验通过，密钥已加密保存');setKey('')}
  }finally{pending(false)}
 }
 return <Modal title="接线设置" close={wait?null:close}>
 <div className="tabs">{['ollama','deepseek'].map(b=><button key={b} disabled={wait} className={b===i.backend?'on':''} onClick={()=>update('backend',b)}>{b==='ollama'?'Ollama · 本地':'DeepSeek · 云端'}</button>)}</div>
 {i.backend==='ollama'?<>
 <div className="row"><strong>本地模型</strong><button disabled={wait} onClick={()=>update('refresh')}><RefreshCw size={15}/>重新检测</button></div>
 <select disabled={wait} value={i.model} onChange={e=>update('model',e.target.value)}>{i.models.map(m=><option key={m} value={m} disabled={!i.installed.includes(m)}>{m}　{!i.connected?'服务未连接':i.installed.includes(m)?'已安装':'未安装'}</option>)}</select>
 <p>{i.ready?'本地 AI 已连接 · 127.0.0.1:'+i.port:'内置运行环境，任选一个模型下载后即可拨号。'}</p>
 <div className="models">{[['qwen3.5:4b','推荐 · 日常通话','约 3.3 GB'],['qwen3.5:9b','进阶 · 更吃显存','约 6.6 GB'],['qwen3:4b','经典 · 占用较低','2.50 GB'],['qwen2.5:1.5b','轻量 · 速度优先','1.12 GB']].map(([m,label,bytes])=><button className={i.model===m?'selected':''} key={m} disabled={!!transfer?.model||wait} onClick={()=>i.installed.includes(m)?update('model',m):call('download',m)}><b>{m}</b><small>{label}</small><strong>{i.installed.includes(m)?i.model===m?'正在使用':'切换模型':'下载 '+bytes}</strong></button>)}</div>
 <small>Qwen3.5 由 Ollama 官方模型库下载。8 GB 显存建议先用 4B，9B 在显存不足时可能更慢。</small>
 {transfer&&<div className="progress">{transfer.status} {transfer.bytes?Math.floor(100*transfer.done/transfer.bytes)+'%':''}{!!transfer.model&&<button onClick={()=>call('cancelDownload')}>暂停</button>}{!!transfer.bytes&&<progress max={transfer.bytes} value={transfer.done}/>}</div>}
 <button disabled={wait} onClick={()=>update('directory')}><FolderOpen size={16}/>选择 LocalAI 文件夹</button>
 </>:<>
 <strong>DeepSeek API Key　{i.hasKey?'已加密保存':'未配置'}</strong>
 <input type="password" value={key} maxLength="512" autoComplete="off" placeholder={i.hasKey?'留空校验现有密钥，输入新密钥可替换':'输入 API Key'} onChange={e=>setKey(e.target.value)}/>
 <div className="row"><button disabled={wait||!i.hasKey&&!key} onClick={()=>update('key',key)}>校验并保存</button><button disabled={wait||!i.hasKey} onClick={()=>update('key',null)}>删除密钥</button></div>
 <p>使用在线模型时，相应请求中的人设、对话、记忆上下文会发送给你配置的服务商，可能产生 API 费用。不要在公开 Issue 中粘贴密钥或未经检查的存档、日志。</p>
 </>}
 {(wait||tip)&&<p className="orange">{wait?'正在连接…':tip}</p>}
 <div className="row option"><span>铃声、挂断与惩罚音效</span><button disabled={wait} onClick={()=>update('fx',!i.fx)}>{i.fx?'已开启':'已关闭'}</button></div>
 <div className="row"><span>每通时限（下次接听生效）</span><select style={{width:130}} disabled={wait} value={i.limit} onChange={e=>update('limit',Number(e.target.value))}>{[90,180,300].map(k=><option key={k} value={k}>{k} 秒</option>)}</select></div>
 <div className="row option"><span>单人本地 · 停顿后主动补一句</span><button disabled={wait} onClick={()=>update('autoFollow',!i.follow)}>{i.follow?'已开启':'已关闭'}</button></div>
 <div className="row option"><span>角色语音 · 本地多音色</span><button disabled={wait} onClick={()=>update('tts',!i.tts)}>{i.tts?'已开启':'已关闭'}</button></div>
 <div className="row"><b>语速 · {i.rate}×</b><small>选好语速后，点击角色试听</small></div>
 <div className="rateChoice">{[.85,.95,1,1.1,1.2].map((r,j)=><button key={r} aria-pressed={i.rate===r} className={i.rate===r?'selected':''} disabled={wait} onClick={()=>update('rate',r)}>{['慢速','舒缓','自然','轻快','快速'][j]}<br/>{r}×</button>)}</div>
 <div className="row"><span>试听情绪</span><select aria-label="试听情绪" style={{width:170}} value={sample} onChange={e=>setSample(e.target.value)}>{Object.entries({plain:'日常闲聊',care:'心疼',joy:'被逗乐',anger:'生气回嘴',ease:'和好'}).map(([k,label])=><option key={k} value={k}>{label}</option>)}</select></div>
 <div className="actors">{['莱西 · 32 岁','迈克 · 43 岁','珍妮 · 22 岁','汉克 · 64 岁'].map((v,j)=><button key={j} onClick={()=>call('preview',{who:j,feeling:sample})}>▶ {v}</button>)}</div>
 <div className="row"><span>内置中文识别 · 点麦克风说话</span><button onClick={()=>call("privacy")}>麦克风权限</button></div>
 <div className="row"><small>缅甸诈骗器　v{i.version}</small><button disabled={wait} onClick={()=>call('logs')}>打开日志目录</button></div>
 <button className="primary full" disabled={wait} onClick={close}>完成</button>
 </Modal>
}
function Rooms({s,i,close,options}){
 const room=s.room,[ip,choose]=use('E'),[code,change]=use(''),[tip,set]=use('')
 return <Modal title="双人群聊" close={close}>
 <p>两台电脑可以使用不同网络。房主运行 AI，朋友只需安装游戏，粘贴房间号即可。两人轮流发言，合力挑战逻辑专家迈克。</p>
 {room.role?<><h4>{room.role==='host'?'你是房主 · 玩家 1':'你是玩家 2'}　{room.connected?'2 / 2 已到齐':!room.ready?'正在连接线路…':room.role==='host'?'等待朋友加入':'正在加入…'}</h4><input className="invitation" readOnly value={room.ready?room.code:'正在连接…'} onClick={e=>e.target.select()}/><div className="row"><small>{room.online?'互联网 · '+(room.code[0]==='E'?'线路一':'线路二'):'本地直连'}</small><button disabled={!room.ready} onClick={()=>navigator.clipboard.writeText(room.code).then(()=>set('已复制')).catch(()=>set('请选中房间号复制'))}>复制房间号</button></div>
 <button className="primary" onClick={close}>{room.connected?'进入房间':'返回桌面等待'}</button><button onClick={()=>call('leave')}>退出房间</button></>:<>
 <h4>创建房间　·　限两人</h4>
 <div className="row"><select value={ip} onChange={e=>choose(e.target.value)}><option value="E">互联网 · 线路一</option><option value="H">互联网 · 线路二</option>{room.addresses.map(a=><option key={a} value={a}>局域网 · {a}</option>)}</select><button disabled={s.game.phase!=='idle'} onClick={()=>i.ready?call('host',ip):options()}>{i.ready?'创建房间':'连接 AI'}</button></div>
 <small>连不上时，请房主换一条线路重建，并分享新房间号。</small>
 <h4>加入朋友的房间</h4><div className="row"><input placeholder="粘贴朋友的房间号" maxLength={52} value={code} onChange={e=>change(e.target.value.trim().toUpperCase())}/><button disabled={!code||s.game.phase!=='idle'} onClick={async()=>set((await call('join',code))?.error||'')}>加入房间</button></div>
 {s.game.phase!=='idle'&&<p>请先回到拨号页再建房或加入。</p>}</>}
 {(tip||room.error)&&<strong className="orange">{tip||room.error}</strong>}
 <p>房间号请私下分享。互联网房间通过 EMQX 或 HiveMQ 公共测试服务中转加密数据，服务可见连接地址和流量。局域网为明文直连。在线 AI 会将人设、双方对话和记忆发送给房主配置的服务商。</p>
 </Modal>
}
function App(){
 const [s,setS]=use(null),[i,setI]=use(null),[now,tick]=use(Date.now()),[modal,show]=use(''),[draft,edit]=use(''),[num,type]=use(''),[error,warn]=use(''),[err,alert]=use(''),[waiting,wait]=use(false)
 const [caption,setCaption]=use(null),[voicing,voice]=use(false),[transfer,download]=use(null)
 const [listening,setListening]=use(false)
 const bottom=useRef(),input=useRef(),lock=useRef(false)
 useEffect(()=>{
  window.line.on('rejected',v=>{edit(v);alert('消息未送达，请等待对方说完后重试。')});window.line.on('audio',d=>listenVoice(d,voice,setCaption));window.line.on('state',setS);window.line.on('config',setI);window.line.on('download',download)
  call('init').then(a=>{setI(a.info);setS(a);download(a.transfer);if(!a.info.ready)show('options')})
  const id=setInterval(()=>tick(Date.now()),125)
  return ()=>clearInterval(id)
 },[])
 useEffect(()=>{call('modal',!!modal)},[modal])
 useEffect(()=>{bottom.current?.scrollIntoView({block:'end'})},[caption,s?.partial,s?.game?.transcript?.length,waiting])
 useEffect(()=>{if(!s?.busy&&!waiting&&s?.game?.phase==='live'&&!modal)input.current?.focus()},[s?.busy,waiting,modal,s?.game?.phase])
 const penaltyAt=s?.game?.reason==='任务超时'?s.game.end:0
 const punishing=!!penaltyAt&&now-penaltyAt<6900
 const queued=!!s?.game?.end&&now-s.game.end>=7000
 useSound(s?.game?.phase,i?.fx,penaltyAt,false)
 useEffect(()=>{if(s?.game?.end)show('')},[s?.game?.end])
 useEffect(()=>{edit('');warn('');type('');alert('')},[s?.game?.id])
 useEffect(()=>{if(s?.game?.phase==='ring')show('')},[s?.game?.phase])
 const last=s?.game?.transcript.at(-1)
 const idleKey=s?.game?.id+'/'+s?.game?.round
 const canFollow=i?.follow&&i.backend==='ollama'&&s?.game?.phase==='live'&&s.game.round>0&&!s.room.role&&!s.busy&&!waiting&&!modal&&!draft&&!voicing&&!listening&&!last?.follow&&!last?.me&&(!i.tts||!caption||caption.n>=last?.text.length)
 useEffect(()=>{
  if(!canFollow)return
  const timer=setTimeout(()=>call('follow',idleKey),4800)
  return ()=>{clearTimeout(timer);call('cancelFollow')}
 },[canFollow,idleKey])
 if(!s||!i)return <div className="splash"><img src={logo}/>正在连接夜班线路…</div>
 const {game:g,amount}=s,live=g.phase==='live',ring=g.phase==='ring',won=g.phase==='won',busy=waiting||s.busy,open=live&&g.revealed&&g.trust>=g.threshold
 const chat=[...g.transcript,...(s.pending?[s.pending]:[])]
 const visible=(line,pos)=>i.tts&&live&&caption?.key===g.id+'/'+pos?line.slice(0,caption.n):line
 const writing=visible(s.partial,chat.length)
 const tail=chat.at(-1)
 if(tail&&!tail.me){
  const text=visible(tail.text,chat.length-1)
  if(text!==tail.text)chat[chat.length-1]={...tail,text,pending:true}
 }
 const seconds=g.start?Math.max(0,((g.end||now)-g.start)/1000):0,cd=Math.max(0,Math.min(20,Math.ceil((g.next-now)/1000))),all=g.unlocked.length===g.total
 async function talk(message=''){
  if(lock.current||busy)return
  if(!i.ready&&s.room.role!=='guest'){show('options');return}
  lock.current=true;wait(true);alert('')
  if(message)edit('')
  try{
   const r=await call(message?'message':'answer',message)
   if(!r?.line)throw Error(r?.error||'请稍后重试')
   
  }catch(e){alert(e.message);if(message){edit(message)}}
  finally{wait(false);lock.current=false}
 }
 function submit(){if(live&&draft.trim())talk(draft.trim())}
 async function reset(){edit('');type('');warn('');alert('');show('');await call('reset')}
 function insert(c){edit(d=>(d+(d?' ':'')+c.value).slice(0,400));input.current?.focus()}
 async function verify(){if(open&&num&&!busy){const r=await call('verify',num);warn(r==='wrong'?'号码不匹配，请核对后重试':'')}}
 return <>
 <Desktop {...{setListening,s,i,setI,show,g,now,seconds,time,punishing,penaltyAt,voicing,live,ring,busy,open,cd,all,chat,waiting:s.busy,writing,input,bottom,draft,edit,talk,submit,insert,verify,num,type,err,error,warn}}/>
 {modal==='menu'&&<Modal title="系统菜单" close={()=>show('')}><button disabled={busy} onClick={()=>show('options')}>AI 与语音设置</button><button onClick={()=>show('help')}>玩法说明</button><button onClick={()=>call('quit')}>退出游戏</button></Modal>}
 {modal==='rooms'&&<Rooms {...{s,i}} close={()=>show('')} options={()=>show('options')}/>}
 {modal==='options'&&<Options {...{i,setI,transfer}} close={()=>show('')}/>}
 {modal==='help'&&<Modal title="接线手册" close={()=>show('')}>
 <h4>01　外呼与接听</h4><p>点拨打电话主动外呼。待机偶尔会有误拨、求助或隐藏同行来电。如果把自己的 ME 星卡发给同行，模拟余额会清零，本局立即结束。Enter 发送，Shift + Enter 换行。电话左下角打开设置，麦克风按钮使用内置中文识别，停顿或再点一次转成文字。接听后从首句回复完成开始计时。超时会触发相机惩罚动画。每轮耐心减少 3，侮辱和威胁还会额外消耗耐心。耐心归零时对方挂断。</p>
 <h4>情绪与语气</h4><p>电话头像下方显示愤怒值。达到 60 时对方会生气回击，85 时暴怒。过早索要号码、威胁或错报资料会增加怀疑，达到 100 时对方主动挂断。安慰和道歉可以降温。</p><h4>02　核对登记信息</h4><p>打开桌面的 Random Apps 检索线索，每 20 秒解锁一条。点击线索，把原词放进你的话里。每轮计一条，首次命中信任 +15，重复不加分。说错登记信息会使信任 −10、耐心额外 −5，信任归零即被识破。</p>
 <h4>03　验证游戏凭证</h4><p>信任达到本局要求并完成应用目标时，对方会读出凭证。将完整号码输入弹出的验证终端。也可以在接听前打开「斯卡马松」市场，选择信用卡、礼品卡、浪漫骗局或社会保障任务，验证通过即可领取模拟奖励。模拟余额和市场进度保存在本机。</p>
 <button className="primary full" onClick={()=>show('')}>明白了</button></Modal>}
 {modal==='hang'&&<Modal title="挂断本次通话？" close={()=>show('')}><p>本局将以失败结束，不会获得奖励。</p><div className="row"><button onClick={()=>show('')}>继续通话</button><button onClick={()=>{show('');call('hang')}}>确认挂断</button></div></Modal>}
 {!live&&!ring&&!waiting&&!punishing&&(won||queued)&&<Modal title={won?'任务完成':'通话结束'}>
 <div className="result">{won?<><Check/>{' + '+money(g.earned)}</>:g.reason}</div>
 <p>{won?'凭证验证通过，模拟奖励已计入余额。':g.lastLine?'“'+g.lastLine+'”':'通话已断开'}</p>
 <div className="stats">{['通话时长','已用线索','对话轮数','验证次数'].map((x,j)=><div key={x}><small>{x}</small><b>{[time(seconds),g.unlocked.filter(c=>c.used).length,g.round,g.tries][j]}</b></div>)}</div>
 {s.room.role==='guest'?<p>等待房主开启下一局。<button onClick={()=>call('leave')}>退出房间</button></p>:<button className="primary full" onClick={reset}><RefreshCw size={17}/>{s.profile.bankrupt?'新开一局 · 重发星卡':'返回拨号页'}</button>}
 </Modal>}
 </>
}
createRoot(document.getElementById('root')).render(<App/>)
import './desktop.css'
import './market.css'

