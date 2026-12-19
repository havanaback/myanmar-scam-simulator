// The public broker carries ciphertext only. The invitation is shared out of band.
const crypto=require('node:crypto')
const brokers={E:'broker.emqx.io',H:'broker.hivemq.com'}
const random=n=>crypto.randomBytes(n).toString('hex').toUpperCase()
const invite=id=>id+'-'+random(16).match(/.{8}/g).join('-')
const valid=code=>/^[EH](?:-[A-F0-9]{8}){4}$/.test(code)
function seal(key,value){
 const nonce=crypto.randomBytes(12),cipher=crypto.createCipheriv('aes-256-gcm',key,nonce)
 const body=Buffer.concat([cipher.update(JSON.stringify(value),'utf8'),cipher.final()])
 return Buffer.concat([nonce,cipher.getAuthTag(),body])
}
function unseal(key,b){
 if(!key||b.length<30||b.length>196608)return
 const cipher=crypto.createDecipheriv('aes-256-gcm',key,b.subarray(0,12))
 cipher.setAuthTag(b.subarray(12,28))
 return JSON.parse(Buffer.concat([cipher.update(b.subarray(28)),cipher.final()]).toString())
}
class Internet{
 constructor(code,hosting,callbacks){
  if(!valid(code))throw Error('invalid room')
  this.cb=callbacks;this.hosting=hosting;this.id=random(12);this.counter=0;this.last=0
  this.secret=crypto.createHash('sha256').update('sb-room-1/'+code).digest()
  this.topic='sbgame/v1/'+crypto.createHash('sha256').update(this.secret).digest('hex')
  this.keys=crypto.generateKeyPairSync('x25519')
  this.pub=this.keys.publicKey.export({format:'der',type:'spki'}).toString('base64')
  this.created=Date.now();this.seen=this.created
  const client=this.client=require('mqtt').connect('mqtts://'+brokers[code[0]]+':8883',{
   clientId:'sb'+random(10),clean:true,protocolVersion:4,reconnectPeriod:0,connectTimeout:9500,
   keepalive:20,rejectUnauthorized:true,queueQoSZero:false,properties:{maximumPacketSize:196608}
  })
  client.on('connect',()=>{
   client.subscribe(this.topic,{qos:1},(e,ok)=>{
    if(this.done)return
    if(e||!ok?.length||ok[0].qos>1)return this.fail('线路不可用，请换一条线路建房。')
    this.ready=true;this.cb.ready()
    if(!hosting)this.hello()
   })
  })
  client.on('message',(t,b)=>{
   if(this.done||t!==this.topic||b.length>196608)return
   try{this.receive(b)}catch{}
  })
  client.on('error',()=>this.fail('无法连接互联网房间，请换线路重建。'))
  client.on('close',()=>this.fail('互联网连接已断开，请重建房间。'))
  this.timer=setInterval(()=>this.tick(),3000)
 }
 out(o,handshake=false){
  if(!this.ready||this.done||!this.client.connected)return
  const v=handshake?{...o,from:this.id}:{...o,from:this.id,seq:++this.counter}
  const key=handshake?this.secret:this.shared
  if(!key)return
  const packet=Buffer.concat([Buffer.from([handshake?1:0]),seal(key,v)])
  this.client.publish(this.topic,packet,{qos:1,retain:false},()=>{})
 }
 hello(){this.out({kind:'join',pub:this.pub},true)}
 setPeer(o){
  if(typeof o.pub!=='string'||o.pub.length>90)return
  const publicKey=crypto.createPublicKey({key:Buffer.from(o.pub,'base64'),format:'der',type:'spki'})
  if(publicKey.asymmetricKeyType!=='x25519')return
  const shared=crypto.diffieHellman({privateKey:this.keys.privateKey,publicKey})
  this.shared=Buffer.from(crypto.hkdfSync('sha256',shared,this.secret,'sb-session-v1',32))
  this.peer=o.from;this.seen=Date.now()
 }
 receive(packet){
  const handshake=packet[0]===1,o=unseal(handshake?this.secret:this.shared,packet.subarray(1))
  if(!o||typeof o.from!=='string'||!/^[A-F0-9]{24}$/.test(o.from)||o.from===this.id)return
  if(handshake){
   if(this.hosting&&o.kind==='join'){
    if(this.peer&&this.peer!==o.from)return this.out({kind:'full',to:o.from},true)
    if(!this.peer)this.setPeer(o)
    if(this.peer===o.from)this.out({kind:'accept',to:o.from,pub:this.pub},true)
   }else if(!this.hosting&&o.to===this.id&&!this.connected){
    if(o.kind==='full')return this.fail('房间已满，只能加入两位玩家。')
    if(o.kind==='accept'){
     this.setPeer(o)
     if(this.peer)this.out({kind:'confirm'})
    }
   }
   return
  }
  if(o.from!==this.peer||!Number.isSafeInteger(o.seq)||o.seq<=this.last)return
  this.seen=Date.now();this.last=o.seq
  if(o.kind==='quit')return this.fail('对方已退出房间。')
  if(!this.connected){
   if(this.hosting&&o.kind!=='confirm'||!this.hosting&&o.kind!=='start')return
   this.connected=true
   if(this.hosting)this.out({kind:'start'})
   this.cb.connected()
  }
  if(o.kind==='game'&&o.data)this.cb.data(o.data)
 }
 tick(){
  const now=Date.now()
  if(!this.ready&&now-this.created>15000)return this.fail('连接超时，请换线路重建。')
  if(!this.hosting&&!this.connected){
   if(now-this.created>23000)return this.fail('找不到房间，请核对房间号或请房主换线路。')
   if(this.ready)this.hello()
  }
  if(this.peer&&now-this.seen>22000)return this.fail('对方连接超时，请重新建房。')
  if(this.connected&&now-(this.pingAt||0)>5500){this.pingAt=now;this.out({kind:'ping'})}
  if(this.hosting&&!this.connected&&now-this.created>900000)this.fail('房间等待超时，请重新创建。')
 }
 send(data){if(this.connected)this.out({kind:'game',data})}
 fail(reason){if(this.done)return;this.close();this.cb.error(reason)}
 close(){
  if(this.done)return
  if(this.connected&&this.client.connected)this.out({kind:'quit'})
  this.done=true;clearInterval(this.timer)
  this.client.end(!this.client.connected)
  setTimeout(()=>this.client.stream?.destroy(),900).unref()
 }
}
module.exports={Internet,invite,valid}
