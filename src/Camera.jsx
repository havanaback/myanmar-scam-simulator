import {levels} from './levels'
import React,{useEffect,useRef} from 'react'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
function scene(host,live,punish,gag){
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'})
 renderer.setSize(862,604,false);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 host.appendChild(renderer.domElement)
 const world=new T.Scene(),cam=new T.PerspectiveCamera(33,862/604,.1,40)
 world.background=new T.Color(0x352024)
 cam.position.set(-1.9,4.25,5.4);cam.lookAt(0,1.56,0)
 const {PI}=Math,materials=new Map(),shapes=new Map()
 function material(c){
 if(c.isMaterial)return c
 if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.83}))
 return materials.get(c)}
 function place(parent,obj,x,y,z){parent.add(obj);obj.position.set(x,y,z);return obj}
 function mesh(p,x,y,z,c,key,make){
 if(!shapes.has(key))shapes.set(key,make())
 const obj=place(p,new T.Mesh(shapes.get(key),material(c)),x,y,z);obj.castShadow=obj.receiveShadow=true;return obj}
 function box(p,x,y,z,w,h,d,c,r=0){
 return mesh(p,x,y,z,c,[w,h,d,r].join('/'),()=>r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d))}
 function ball(p,x,y,z,w,h,d,c){
 const a=mesh(p,x,y,z,c,'ball',()=>new T.SphereGeometry(1,22,16));a.scale.set(w,h,d);return a}
 function rod(p,a,b,r,c,r2=r){
 const start=new T.Vector3(...a),end=new T.Vector3(...b),center=start.clone().lerp(end,.5)
 const obj=mesh(p,...center.toArray(),c,'c'+r+'/'+r2,()=>new T.CylinderGeometry(r2,r,1,16))
 obj.scale.y=start.distanceTo(end);obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),end.sub(start).normalize());return obj}
 function group(p,x,y,z){return place(p,new T.Group(),x,y,z)}
 const dark=0x201921,black=0x141216,beige=0xb59a7f,wood=0x8d6250
 world.add(new T.HemisphereLight(0xffe3d3,0x936656,1.25))
 const sun=place(world,new T.DirectionalLight(0xffdeb4,2.1),4,8,4)
 sun.castShadow=true;sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.2,far:20});sun.shadow.normalBias=.018
 place(world,new T.PointLight(0xffce98,24,11),2,4,-2)
 place(world,new T.PointLight(0xfba56f,11,9),-4,3,-2)
 for(let i=-11;i<12;i++)for(let j=-8;j<6;j++)box(world,i,-.055,j,1,.1,1,[0x574548,0x49393b,0x705456,0x564046][Math.abs(i*j+i+3*j)%4])
 box(world,0,2,-5.15,24,6,.2,0x382938)
 function screen(p,x,y,z,seed){
 const a=document.createElement('canvas');a.width=160;a.height=120
 const ctx=a.getContext('2d')
 for(let i=0;i<160;i+=2)for(let j=0;j<120;j+=2){
 let u=i-80,v=j-60
 const h=seed?Math.sin(i/22)*130+Math.cos(j/16)*137:Math.atan2(v,u)*110+Math.hypot(u,v)*4
 ctx.fillStyle='hsl('+h+',97%,51%)';ctx.fillRect(i,j,2,2)}
 const tex=new T.CanvasTexture(a);tex.colorSpace=T.SRGBColorSpace
 box(p,x,y,z,1.08,.88,.82,beige,.05)
 box(p,x,y,z+.412,.9,.71,.02,new T.MeshBasicMaterial({map:tex}))
 box(p,x,y-.48,z,.65,.13,.56,beige)
 }
 function chair(p,x,z){
 const a=group(p,x,0,z)
 rod(a,[0,.1,0],[0,.69,0],.078,dark)
 for(let j=0;j<5;j++){let dx=Math.cos(j*1.256)*.53,dz=Math.sin(j*1.256)*.53;rod(a,[0,.19,0],[dx,.13,dz],.043,dark);ball(a,dx,.07,dz,.071,.084,.071,black)}
 box(a,0,.69,0,1.05,.23,1,0x523e36,.11)
 box(a,0,1.29,-.43,1.02,1.35,.23,0x624939,.11).rotation.x=-.12
 for(let s of [-1,1])box(a,s*.51,.94,-.03,.115,.34,.72,0x463933,.04)
 return a
 }
 for(let k=-3;k<=3;k++){
 const a=group(world,k*3.9-.48,0,-4.03)
 box(a,0,1,0,3.87,.15,1.48,wood,.04)
 for(let s of [-1,1])box(a,s*1.85,.5,0,.14,1,1.43,0x664638)
 box(a,0,.65,-.63,3.8,.68,.1,0x55362b)
 box(a,1.76,1.73,-.16,.12,1.4,1.25,0x49343d)
 screen(a,-.25,1.61,-.09,k%2)
 box(a,-.23,1.105,.52,1,.065,.29,beige,.015)
 box(a,-1.16,1.49,-.08,.4,.83,.81,beige,.025)
 box(a,.93,1.215,.36,.37,.29,.45,beige,.04)
 box(a,.93,1.36,.23,.46,.11,.13,0x594336,.05)
 for(let j=0;j<3;j++)for(let v=0;v<3;v++)box(a,.82+.1*j,1.365,.38+.07*v,.065,.02,.05,0x665655)
 for(let j=0;j<3;j++)box(a,1.45-j*.33,2.12+(j%2)*.21,-1.21,.22,.22,.015,j%2?0xf19e61:0xfae28c).rotation.z=.1*j
 const seat=chair(a,-.35,1.7);seat.rotation.y=Math.PI+.26
 if(k%2!==0){box(seat,0,1.23,0,.8,1,.55,0x597d41,.16);ball(seat,0,2,0,.45,.54,.41,0x342723);rod(seat,[.4,1.48,.12],[.43,1.13,.75],.12,0xad5528)}
 }
 box(world,.45,.01,-1, .38,.01,.55,0xdcba98).rotation.y=.46
 const man=chair(world,-.93,.16);man.rotation.y=.05
 const shirt=0x57969a,skin=0xdd521a
 box(man,0,1.21,.02,.98,1.02,.64,shirt,.18)
 for(const s of [-1,1])box(man,s*.17,1.63,.337,.31,.16,.055,0x447478,.025).rotation.z=s*.58
 for(let j=0;j<3;j++)ball(man,0,1.45-.17*j,.351,.022,.022,.014,dark)
 box(man,-.289,1.36,.381,.353,.226,.034,dark).rotation.z=.1
 box(man,-.289,1.36,.403,.315,.185,.014,0xe8c6a6).rotation.z=.1
 rod(man,[0,1.58,0],[0,1.84,0],.22,skin)
 ball(man,-.622,1.223,.17,.152,.137,.15,skin);const head=group(man,0,2.1,.085)
 ball(head,0,0,0,.52,.64,.497,0xff1010)
 const eyes=[],brows=[]
 const mouth=group(head,0,-.392,.391)
 mouth.rotation.x=.57
 ball(mouth,0,0,0,.143,.073,.025,0x320c18)
 ball(mouth,0,-.035,.016,.088,.026,.012,0xe86568)
 box(mouth,0,.035,.019,.193,.027,.012,0xffefd8,.005)
 ball(head,0,-.227,.469,.065,.062,.078,0xdb160f)
 for(let s of [-1,1]){
 const eye=group(head,s*.186,-.136,.458)
 ball(eye,0,0,0,.112,.101,.051,0xffebe0)
 const pupil=group(eye,-.018*s,0,.047)
 ball(pupil,0,0,0,.046,.052,.023,black)
 ball(pupil,-.013,.019,.021,.011,.012,.005,0xffffff)
 eyes.push({s,eye,pupil})
 const brow=box(head,s*.186,-.016,.48,.285,.057,.051,black,.021)
 brows.push({s,brow})
 ball(head,s*.101,-.299,.445,.137,.047,.044,black).rotation.z=s*.17
 ball(head,s*.521,.011,-.012,.079,.222,.164,black)
 }
 const arc=mesh(head,0,.04,-.02,black,'band',()=>new T.TorusGeometry(.55,.034,10,32,PI));arc.scale.y=1.16
 rod(head,[-.53,-.097,.025],[-.38,-.359,.48],.016,black);ball(head,-.37,-.356,.49,.068,.044,.046,dark)
 rod(man,[-.393,1.54,.03],[-.622,1.21,.17],.207,shirt,.165)
 rod(man,[-.622,1.24,.17],[-.63,.84,.34],.155,skin,.124)
 rod(man,[-.63,.84,.34],[-.51,1.07,1.38],.122,skin,.084)
 rod(man,[.39,1.51,0],[.86,1.51,.23],.218,shirt,.165)
 rod(man,[.85,1.51,.23],[2.98,1.11,1.32],.15,skin,.088)
 const desk=group(world,0,1.09,2)
 box(desk,0,0,0,7,.17,1.55,wood,.034)
 box(desk,-.72,.136,-.18,2.05,.11,.68,0x8a6e5a,.03)
 for(let y=0;y<5;y++)for(let x=0;x<16;x++)box(desk,-1.64+x*.12,.21,-.404+y*.116,.109,.045,.103,0xb99c7e,.008)
const boss=group(world,1.8,0,-.53)
 const jacket=0x273459,face=0xe7a475
 for(let s of [-1,1]){
  rod(boss,[s*.26,.16,0],[s*.25,1.24,0],.16,0x242039,.21)
  box(boss,s*.26,.095,.09,.36,.19,.52,black,.065)
 }
 box(boss,0,1.66,0,1.22,1.25,.78,jacket,.19)
 box(boss,0,1.9,.38,.45,.63,.05,0xfff6d1)
 box(boss,0,1.82,.43,.13,.75,.05,0xe12432,.03)
 box(boss,.37,1.81,.412,.19,.07,.03,0xfede80)
 const bossHead=group(boss,0,2.57,.04)
 ball(bossHead,0,0,0,.51,.58,.48,face)
 ball(bossHead,0,-.12,.45,.102,.092,.086,0xb95538)
 for(const s of [-1,1]){
  ball(bossHead,s*.44,.095,-.03,.106,.28,.34,0x888078)
  ball(bossHead,s*.48,-.05,0,.088,.14,.12,face)
  box(bossHead,s*.192,.055,.466,.325,.19,.095,0x131324,.04)
  box(bossHead,s*.175,.193,.46,.277,.051,.044,black,.02).rotation.z=s*.29
  box(bossHead,s*.22,.085,.517,.106,.019,.008,0xc8efff).rotation.z=.81
  ball(bossHead,s*.12,-.206,.453,.154,.05,.028,0x59362a).rotation.z=s*.21
 }
 box(bossHead,0,.079,.48,.22,.027,.045,black)
 rod(boss,[.49,2.065,0],[.77,1.34,.17],.215,jacket,.157)
 ball(boss,.77,1.29,.18,.165,.177,.16,face)
 const arm=group(boss,-.49,2.03,0)
 rod(arm,[0,0,0],[-.63,0,.44],.208,jacket,.145)
 ball(arm,-.64,.01,.44,.164,.18,.165,face)
 const stick=group(arm,-.67,0,.44)
 rod(stick,[.18,0,0],[-.93,0,0],.092,black)
 for(let j=0;j<4;j++)rod(stick,[-.26-.145*j,0,0],[-.32-.145*j,0,0],.096,0xffc424)
 const tip=ball(stick,-.932,0,0,.123,.124,.123,new T.MeshBasicMaterial({color:0x89ffff}))
 const lamp=place(tip,new T.PointLight(0x5fe5ff,0,3),0,0,0)
 const sparks=group(world,0,0,0)
 const arcs=Array.from({length:6},(_,j)=>{
  const geo=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(33),3))
  const o=new T.Line(geo,new T.LineBasicMaterial({depthTest:false,transparent:true,color:j%2?0x61e6ff:0xffffff}))
  sparks.add(o);o.renderOrder=10;o.frustumCulled=false;return o
 })
 // Soft billowing particles drawn in the camera plane with irregular lobes.
 function vaporTexture(seed){
  const sheet=document.createElement('canvas');sheet.width=sheet.height=128
  const c=sheet.getContext('2d')
  for(let k=0;k<22;k++){
   const phase=k*2.4+seed*.77,r=Math.sqrt(k/22)*35
   const x=64+Math.cos(phase)*r,y=64+Math.sin(phase)*r
   const grad=c.createRadialGradient(x,y,0,x,y,29+Math.sin(k*7)*6)
   grad.addColorStop(0,'rgba(255,255,246,.55)');grad.addColorStop(.5,'rgba(255,255,240,.22)');grad.addColorStop(1,'rgba(255,255,244,0)')
   c.fillStyle=grad;c.fillRect(0,0,128,128)
  }
  return new T.CanvasTexture(sheet)
 }
 const smoke=[0,1,2].map(vaporTexture)
 const cloud=Array.from({length:44},(_,j)=>{
  const mat=new T.SpriteMaterial({map:smoke[j%3],color:[0xffca05,0xffef5e,0xffd711,0xfff476][j%4],transparent:true,depthWrite:false,opacity:0})
  return place(world,new T.Sprite(mat),0,0,0)
 })
 const buddy=group(world,0,0,0),sleeve=0x904bb8,skin2=0xf09e51
 const shoes=[]
 for(let sign of [-1,1]){
  const foot=group(buddy,sign*.19,1,0);shoes.push(foot)
  rod(foot,[0,0,0],[0,-.88,0],.147,0x282a4c,.12)
  box(foot,0,-.879,.071,.3,.21,.43,black,.07)
 }
 box(buddy,0,1.43,0,.91,1,.63,sleeve,.17)
 box(buddy,.21,1.58,.33,.22,.125,.03,0xffce56,.018)
 const pal=group(buddy,0,2.23,.04)
 ball(pal,0,0,0,.45,.51,.435,skin2)
 ball(pal,0,.313,-.052,.467,.267,.434,0x422522)
 for(const sign of [-1,1]){
  ball(pal,sign*.441,-.021,.014,.084,.13,.1,skin2)
  ball(pal,sign*.151,.014,.419,.13,.127,.04,0xfff9db)
  ball(pal,sign*.15-.025,.006,.46,.045,.061,.022,black)
  box(pal,sign*.151,.182,.416,.231,.041,.035,black,.02).rotation.z=sign*.24
  const rim=mesh(pal,sign*.151,.018,.455,black,'rim',()=>new T.TorusGeometry(.14,.018,8,32))
  rim.scale.y=.92
 }
 box(pal,0,.035,.454,.066,.024,.026,black)
 const grin=ball(pal,0,-.205,.397,.13,.061,.047,black)
 ball(pal,0,-.182,.431,.102,.023,.015,0xfff7df)
 rod(buddy,[.36,1.69,0],[.55,1.36,.29],.15,sleeve)
 rod(buddy,[.55,1.36,.29],[.37,1.22,.53],.115,skin2)
 const prank=group(buddy,-.37,1.73,.07)
 rod(prank,[0,0,0],[-.4,.07,.17],.16,sleeve,.116)
 rod(prank,[-.4,.07,.17],[-.82,.33,.37],.12,skin2,.084)
 const hand=group(prank,-.83,.34,.38)
 ball(hand,0,0,0,.138,.157,.12,skin2)
 for(let sign of [-1,1])rod(hand,[sign*.049,.05,0],[sign*.112,.34,.01],.047,skin2)
 const plunger=group(hand,0,.1,.05)
 rod(plunger,[0,-.23,0],[0,.58,0],.036,wood)
 rod(plunger,[0,.53,0],[0,.71,0],.087,0xba2226,.24)
 const times={next:0,begin:-10000,id:0,prev:false}
 function antics(t,game,occupied){
  if(game.active&&!times.prev){times.next=t+4600;times.begin=-10000}
  times.prev=game.active
  if(game.active&&t>=times.next&&!occupied){
   times.begin=t;times.next=t+18000+Math.random()*13000
   times.id=(times.id+1)%3
  }
  const sec=(t-times.begin)/1000
  buddy.visible=game.active&&!occupied&&sec>=0&&sec<5.8
  const caption=buddy.visible&&sec>1.5&&sec<4.55
  gag.current.hidden=!caption
  if(!buddy.visible)return 0
  const enter=smooth(sec/1.65),exit=smooth((sec-4.1)/1.7),near=enter-exit
  const wave=Math.sin(sec*8),step=Math.sin(sec*11)
  const tilt=times.id===1?.34:.06
  buddy.position.set(3.48-near*3.16,Math.abs(step)*.087*(1-near),-1.51+near*.93)
  buddy.rotation.y=-.65+.29*near
  buddy.rotation.z=near*(.05+.026*wave)
  shoes[0].rotation.x=step*.55*(1-near);shoes[1].rotation.x=-shoes[0].rotation.x
  pal.rotation.z=near*(tilt+.085*wave);pal.rotation.x=-.22
  grin.scale.y=.033+.063*Math.abs(wave)
  prank.rotation.z=1.45*(1-near)+near*(.12+.26*wave)
  hand.rotation.z=.21*wave
  plunger.visible=times.id===2
  if(caption)gag.current.textContent=['老板在你后面！','别动，借我比个耶！','耳机堵了？我来通！'][times.id]
  return near
 }
 const clamp=x=>Math.max(0,Math.min(1,x))
 const smooth=x=>clamp(x)**2*(3-2*clamp(x))
 const source=new T.Vector3(),dest=new T.Vector3()
 function penalty(t){
  boss.visible=t>=0&&t<6.8
  sparks.visible=t>1.5&&t<3
  lamp.intensity=0
  man.rotation.z=0
  if(!boss.visible){cloud.forEach(x=>x.visible=false);return}
  const enter=smooth(t/.95),leave=smooth((t-5.62)/1.13),turn=smooth((t-3.12)/.89)
  boss.position.set(3.6-1.95*enter-.75*turn+3*leave,Math.sin(t*12)*.04,-.25+.28*turn)
  boss.rotation.y=-.18+1.76*turn
  bossHead.rotation.x=.23
  arm.rotation.z= -1.05*smooth(t/.83)+1.16*smooth((t-1)/.52)-1.07*smooth((t-2.9)/.53)+.10*Math.sin(t*18)
  arm.rotation.x=-.2
  if(sparks.visible){
   tip.getWorldPosition(source);head.getWorldPosition(dest)
   lamp.intensity=1.3+Math.sin(t*24)*.6
   man.rotation.z=Math.sin(t*60)*.084
   head.rotation.x=-.4+Math.sin(t*47)*.16
   head.position.y+=.052*Math.cos(t*57)
   for(let j=0;j<arcs.length;j++){
    const a=arcs[j].geometry.attributes.position
    for(let n=0;n<11;n++){
     const p=n/10,q=Math.sin(p*Math.PI)
     a.setXYZ(n,source.x*(1-p)+dest.x*p+.3*Math.sin(j*3)*p+.32*q*(Math.random()-.5),source.y*(1-p)+dest.y*p+.64*Math.cos(j)*p+.4*q*(Math.random()-.5),source.z*(1-p)+(dest.z+.55)*p+.24*q*Math.random())
    }
    a.needsUpdate=true
   }
  }
  if(t>4) {
   man.rotation.z=.19*Math.sin((t-4)*3)*smooth((t-4)*3)*(1-smooth(t-5.7))
   head.rotation.x+=.39*smooth((t-4)*3)*(1-smooth(t-5.7))
  }
  cloud.forEach((p,j)=>{
   const u=(t-3.97-j*.027)/1.66
   p.visible=u>0&&u<1
   if(!p.visible)return
   p.position.set(.57-2.86*u+.36*Math.sin(j*17+u*4),1.34+1.33*u+.39*Math.sin(j*3.91+u*5),.1+u*.69+.25*Math.sin(j*4.4))
   p.scale.setScalar((.66+1.19*u)*(.9+.23*Math.cos(j)));p.material.rotation=j*2.3+u*(j%2?1.2:-1.2)
   p.material.opacity=.32*Math.sin(Math.PI*u)**1.3
  })
 }

 let previous=0
 renderer.setAnimationLoop(t=>{
 if(t-previous<42||!host.offsetWidth)return
 previous=t
 const game=live.current,now=performance.now(),pen=punish.current?(Date.now()-punish.current)/1000:-1
 const distraction=antics(t,game,pen>=0&&pen<7)
 const typed=game.active&&now<levels.until?.26+.64*Math.abs(Math.sin((now-levels.typed)*.018)*Math.cos(t*.008)):0
 const speech=game.active?Math.max(levels.mic.level,typed):0
 const listening=game.answering?.12:0
 const shock=pen>1.5&&pen<3,smelly=pen>4&&pen<6.6
 const shockLevel=shock?1:smelly?.58:0
 const blink=1-.94*Math.max(0,1-Math.abs(((t+1850)%3550)-110)/95)
 const turn=distraction*.69
 const look=.026*Math.sin(t*.0019)+distraction*.032
 for(const {eye,pupil,s} of eyes){
  eye.scale.y=blink*(smelly?.23:1+shockLevel*.21)
  pupil.position.x=look-s*.018
  pupil.position.y=-.008+.019*Math.sin(t*.0029)+.02*speech
  pupil.scale.setScalar(1-.3*shockLevel)
 }
 for(const {brow,s} of brows){
  brow.position.y=-.016+speech*.039+shockLevel*.07+distraction*(s>0?.065:0)
  brow.rotation.z=s*(.23+speech*.19-distraction*.26-shockLevel*.48)
 }
 mouth.scale.y=.21+speech*1.08+shockLevel*.94+listening
 mouth.scale.x=.89+.16*Math.cos(t*.013)*speech
 head.rotation.x=-.38+Math.sin(t*.002)*.048+speech*Math.sin(t*.015)*.115+listening*Math.sin(t*.008)
 head.rotation.y=-.26+.119*Math.sin(t*.001)+turn+.077*speech*Math.sin(t*.011)
 head.rotation.z=.034*Math.cos(t*.002)-.125*distraction+.056*speech
 head.position.y=2.1+Math.sin(t*.003)*.021+.035*speech
 penalty(pen)
 renderer.render(world,cam)
 })
 return ()=>{renderer.setAnimationLoop(null);world.traverse(o=>{if(o.isMesh||o.isLine||o.isSprite){o.geometry.dispose();o.material.map?.dispose();o.material.dispose()}});renderer.dispose();renderer.domElement.remove()}
}
export default function Camera({active,answering,penaltyAt}){
 const host=useRef(),live=useRef(),punish=useRef(),gag=useRef()
 live.current={active,answering};punish.current=penaltyAt
 useEffect(()=>{try{return scene(host.current,live,punish,gag)}catch{host.current.innerText='3D 画面不可用，请检查显卡驱动'}},[])
 return <div ref={host} className="camera"><span hidden ref={gag} className="officeGag"/></div>
}


