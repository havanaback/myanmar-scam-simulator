import React,{useState,useRef} from 'react'
import {CreditCard,Gift,Heart,IdCard,ImagePlus,Star,User,TicketCheck,CalendarCheck,Coins} from 'lucide-react'
export const apps={
 credit:['信用卡',CreditCard,'#00868b','谈妥游戏服务和价格，取得游戏卡凭证。'],
 love:['浪漫骗局',User,'#c94d84','聊聊兴趣，约好第一次见面的时间和地点。'],
 gift:['礼品卡',Gift,'#f09322','介绍一项服务，约定以游戏礼品卡兑换。'],
 social:['社会保障',IdCard,'#ac2036','帮星港居民核实来自哪一站，领取虚构保障凭证。'],
 wall:['背景',ImagePlus,'#287c94','个性化你的桌面，随时切换六种配色。'],
 base:['凭证终端',TicketCheck,'#337ea8','核对三条线索，收取本局游戏凭证。'],
 bonus:['签到奖励',Coins,'#c98313','领取当日的模拟资金。']
}
export const colors=['#157bca','#336468','#4d427e','#9c4c35','#344057','#8f486c']
export function AppIcon({id}){
 const [,Tag,bg]=apps[id]
 return <span className={'appIcon taskicon '+id} style={{background:bg}}><Tag size="68%" strokeWidth={2.6}/>{id==='love'&&<Heart fill="white" size="26%"/>}</span>
}
const call=window.line.call
export function Market({s,choose,openWall,busy}){
 const p=s.profile,day=Math.min(21,p.wins+3),[week,tab]=useState(0),[msg,note]=useState(''),body=useRef()
 async function trade(id,value){
 const r=await call('trade',{id,value})
 note(typeof r==='string'?r:'请等待 AI 回复')
 if(r==='已购买背景')openWall()
 }
 const regular=[['credit','gift'],['love','wall'],['social','bonus']]
 return <div className="market">
 <header><span className="dollar">$</span><b>斯卡马松</b><strong>市场</strong><label>你好，接线员　余额 ${p.balance.toLocaleString()}</label></header>
 <nav><b>每日解锁</b><span>第 {day} 天　·　完成一次任务推进一天</span></nav>
 <div className="vip"><b>✦ DISCORD VIP 专属 · 开启全场半价促销</b><button disabled={busy||p.vip} title="仅验证本地成就，无需外部登录" onClick={()=>trade('vip')}>{p.vip?'半价已生效':'验证 Discord VIP'}</button></div>
 <div className="weeks">{[0,1,2].map(k=><button key={k} className={k===week?'current':''} disabled={day<=k*7} onClick={()=>{tab(k);body.current.scrollTop=0}}>第 {k+1} 周{day<=k*7?'（已锁定）':''}</button>)}<small>{msg||'本地 VIP · 完成四种应用任务 '+p.cleared.length+' / 4'}</small></div>
 <div className="stock" ref={body}>
 {Array.from({length:7},(_,k)=>k+1+week*7).map(d=><div className="day" key={d}>
 <aside>天<b>{d}</b><span>{d<=day?'可用':'未解锁'}</span></aside>
 {(regular[d-1]||['bonus']).map(id=>{
 const [title,,,desc]=apps[id],gift=id==='bonus',wall=id==='wall',done=p.claimed.includes(d)
 return <div className="product" key={id}>{wall&&<Star fill="#e3a20a" color="#e3a20a" size={19}/>}<AppIcon id={id}/><span>{gift?'签到奖励':wall?'趣味应用':'诈骗应用'}</span>
 <b>{gift?'夜班津贴 $'+d*10:title}</b><p>{gift?'每个游戏日限领一次，资金可用于购买桌面背景。':desc}</p>
 <button disabled={busy||d>day||gift&&done} onClick={()=>gift?trade('claim',d):wall?p.wall?openWall():trade('wall'):choose(id)}>{d>day?'已锁定':gift?done?'已领取':'领取 $'+d*10:wall&&!p.wall?'购买 $'+(p.vip?25:50):'打开应用程序'}</button></div>
 })}
 </div>)}
 </div>
 </div>
}
export function Wallpaper({s,pop}){
 return <div className="utility"><b>选择桌面背景</b>
 <div className="themes">{colors.map((c,k)=><button className={'theme'+k} style={{background:c}} onClick={async()=>pop(await call('trade',{id:'theme',value:k}))} key={k}>{s.profile.theme===k?'✓ ':''}{['海蓝','松林','暮紫','落霞','深空','玫瑰'][k]}</button>)}</div></div>
}
