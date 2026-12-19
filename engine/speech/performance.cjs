const actors=[
 // base tempo, pitch, pause in seconds, how quickly anger changes the tempo
 [1.01,1,.115,-.035],
 [1.04,.989,.092,-.025],
 [1.07,1.018,.072,.055],
 [.965,.975,.151,-.047]
]
const emotions={
 plain:[1,1,1,1],curious:[1.01,1.012,.98,1],care:[.943,.99,1.3,.91],
 joy:[1.043,1.022,.84,1.06],warm:[.978,1.006,1.08,.97],shy:[.968,1.017,1.3,.93],
 guard:[.969,.986,1.16,1.01],ease:[.957,.994,1.21,.94],annoy:[1.014,.993,.94,1.05],
 anger:[1,1.018,.81,1.11],tired:[.947,.977,1.3,.89],surprise:[1.015,1.028,1.15,1.08]
}
function perform({who,text,feeling,anger,rate=1,index=0}){
 const [pace,pitch,gap,fire]=actors[who]
 const mood=feeling||(anger>=60?'anger':'plain')
 const [tempo,tone,space,volume]=emotions[mood]||emotions.plain
 const question=/[?？]$/.test(text),force=/[!！]$/.test(text),hesitant=/[……]|^唉|^嗯/.test(text)
 const attack=mood==='anger'&&/靠|他妈|有病|放屁|滚|扯淡/.test(text)
 const stress=attack?1.05:1
 const settle=mood==='ease'||mood==='care'
 const emphasis=attack?-.034:settle&&!question?-.022:question?.017:force?.014:hesitant?-.012:-.009
 const speed=pace*tempo*rate*(1+(mood==='anger'?fire:0)+(attack?.026:0)+(index?-0.012:0)+(force?.02:0)-(hesitant?.03:0))
 return {speed:Math.max(.77,Math.min(1.34,speed)),pitch:pitch*tone,tail:emphasis,volume:volume*stress,
  gap:gap*space*(attack?1.27:hesitant?1.55:/[，、,]$/.test(text)?.58:1)/rate}
}
module.exports={perform}
