const net=require('node:net'),os=require('node:os'),{randomInt}=require('node:crypto')
const {Internet,invite,valid}=require('./internet.cjs')
const LAN=/^(?:10\.|192\.168\.|172\.(?:1[6-9]|2[0-9]|3[01])\.|100\.(?:6[4-9]|[78]\d|9\d|1[01]\d|12[0-7])\.|127\.0\.0\.1$)/
function addresses(){return [...new Set(Object.values(os.networkInterfaces()).flat().filter(a=>a.family==='IPv4'&&!a.internal&&LAN.test(a.address)).map(a=>a.address)),'127.0.0.1']}
function roomCode(ip,pin){return ip.split('.').map(n=>(+n).toString(16).padStart(2,'0')).join('').toUpperCase()+'-'+pin}
function write(s,o){if(!s||s.destroyed)return;if(s.writableLength>512000)return s.destroy();s.write(JSON.stringify(o)+'\n')}
function watch(s,read,close){
 s.setNoDelay();s.setKeepAlive(true,5000);s.setTimeout(5500,()=>s.destroy())
 let buf=''
 s.setEncoding('utf8')
 s.on('data',x=>{
  buf+=x
  if(buf.length>256000)return s.destroy()
  let k
  while((k=buf.indexOf('\n'))>=0){
   try{const o=JSON.parse(buf.slice(0,k));buf=buf.slice(k+1);read(o)}catch{return s.destroy()}
  }
 })
 s.on('close',close);s.on('error',()=>s.destroy())
}
class Room{
 constructor(onData,onChange){this.data=onData;this.changed=onChange;this.role='';this.connected=false}
 info(){return {role:this.role,online:!!this.internet,ready:this.internet?!!this.internet.ready:true,code:this.code,connected:this.connected,error:this.error,addresses:addresses()}}
 send(o){if(this.internet)return this.internet.send(o);if(this.connected)write(this.socket,o)}
 leave(){
  this.role='';this.error='';this.connected=false;this.code=''
  const s=this.socket;this.socket=null;s?.destroy()
  this.internet?.close();this.internet=null
  this.server?.close();this.server=null
 }
 drop(s){
  if(s!==this.socket)return
  this.leave();this.error='房间已断开或已满，请重新建房。';this.changed()
 }
 online(code,host){
  this.leave();this.role=host?'host':'guest';this.code=code
  let start=Date.now(),count=0
  const fail=reason=>{this.leave();this.error=reason;this.changed()}
  try{
   this.internet=new Internet(code,host,{
    ready:()=>this.changed(),
    connected:()=>{this.connected=true;this.changed()},
    error:fail,
    data:o=>{
     if(host){
      if(Date.now()-start>1000){start=Date.now();count=0}
      if(++count>12)return fail('操作过于频繁，房间已断开。')
      if(o.op==='message'&&typeof o.val==='string'&&o.val.trim()&&o.val.length<=400)this.data({op:o.op,val:o.val.trim()})
      if(o.op==='search')this.data({op:'search'})
     }else{
      if(typeof o.reject==='string'&&o.reject.length<=400)this.data({reject:o.reject})
      if(o.state?.game?.coop&&Array.isArray(o.state.game.transcript))this.data(o.state)
     }
    }
   })
  }catch{fail('互联网组件未能启动，请检查安装文件。')}
 }
 host(ip){
  if(ip==='E'||ip==='H')return this.online(invite(ip),true)
  if(!addresses().includes(ip))return
  this.leave();this.role='host';this.code=roomCode(ip,randomInt(100000,1000000))
  const server=net.createServer(s=>{
   if(this.connected||!LAN.test(s.remoteAddress)||this.server!==server)return s.destroy()
   let count=0,start=Date.now()
   watch(s,o=>{
    if(!o||this.server!==server)return s.destroy()
    if(this.socket!==s){
     if(o.join!==this.code||this.connected)return s.destroy()
     this.socket=s;this.connected=true;s.setTimeout(0);write(s,{ok:true});this.changed();return
    }
    if(Date.now()-start>1000){start=Date.now();count=0}
    if(++count>12)return s.destroy()
    if(o.op==='message'&&typeof o.val==='string'&&o.val.trim()&&o.val.length<=400)this.data({op:o.op,val:o.val.trim()})
    if(o.op==='search')this.data({op:'search'})
   },()=>this.drop(s))
  })
  this.server=server;server.maxConnections=6
  server.on('error',()=>{if(this.server===server){this.leave();this.error='此网卡的房间端口不可用。';this.changed()}})
  server.listen(39383,ip,()=>this.changed())
 }
 join(code){
  if(valid(code))return this.online(code,false)
  if(!/^[0-9A-F]{8}-\d{6}$/.test(code))return '房间号格式错误'
  const ip=code.slice(0,8).match(/../g).map(x=>parseInt(x,16)).join('.')
  if(!LAN.test(ip))return '仅限局域网房间'
  this.leave();this.role='guest';this.code=code
  const s=net.connect(39383,ip,()=>write(s,{join:code}));this.socket=s
  watch(s,o=>{
   if(this.socket!==s)return
   if(!this.connected){
    if(o.ok!==true)return s.destroy()
    s.setTimeout(0);this.connected=true;this.changed();return
   }
   if(typeof o?.reject==='string'&&o.reject.length<=400)this.data({reject:o.reject})
   if(o?.state?.game?.coop&&Array.isArray(o.state.game.transcript))this.data(o.state)
  },()=>this.drop(s))
 }
}
module.exports=Room
