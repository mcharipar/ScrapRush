
const $=s=>document.getElementById(s),cv=$('view'),hud=$('ui'),c=hud.getContext('2d'),g=cv.getContext('webgl',{antialias:true}),menu=$('menu')
if(!g){$('desc').textContent='WebGL unavailable. Enable graphics acceleration in Chrome or Edge.';throw Error('WebGL')}
const {sin:S,cos:C,hypot:H,random:rand,max,min,abs}=Math,clamp=(x,a,b)=>max(a,min(b,x))
let combo=0,chain=0,bonus=0,evade=0,indicator=0,impactAngle=0
let settings=false,triggerReady=false,navButton=null,navHeld=false
let mx=0,my=0,pfire=false,zoom=false,aim=false,old=[],connected=false,particles=[],sector=0
const maps=['SLAG CITY','HELLFIRE WORKS','COLD STORAGE','THE BONEYARD','VICE HEIGHTS','LAST EXIT']
let recoilUntil=0,leaving=false,saving=Promise.resolve(),turnTime=0,turnLock=0,turnOrigin=0,turnSign=1,smoothTurn=true,gyro=true,gx=0,gy=0,motionAt=-1000
let actions=[],activeClock=0,lastShotAt=-1,moveInput=false,aimInput=false
function action(){if(playing)actions.push(activeClock)}
function quickTurn(direction=1){
 if(turnLock>0||!playing)return
 turnOrigin=yaw;turnSign=direction<-.2?-1:1;turnLock=.48;action()
 if(smoothTurn&&!throughScope()){turnTime=.24}
 else yaw+=turnSign*Math.PI
}
function stepTurn(dt){
 if(turnTime<=0)return
 turnTime=max(0,turnTime-dt)
 let t=1-turnTime/.24
 yaw=turnOrigin+turnSign*Math.PI*t*t*(3-2*t)
}
$('turnStyle').onclick=()=>{smoothTurn=!smoothTurn;$('turnStyle').textContent=smoothTurn?'TURN • SMOOTH':'TURN • SNAP'}
function applyMotion(dt,p){
 if(!zoom||!gyro||turnTime>0)return
 dt*=tuning.gain/100
 if(p.motion){
  if(performance.now()-p.motion.time<120){
   const clean=v=>abs(v)<.018?0:v
   yaw-=clean(p.motion.y)*dt*.82
   pitch=clamp(pitch+clean(p.motion.x)*dt*.8,-1.25,1.25)
  }
  return
 }
 if(!p.id.startsWith('DualSense HID')||performance.now()-motionAt>90)return
 let vibrating=performance.now()<recoilUntil
 const rate=n=>Math.sign(n)*clamp(abs(n)-(vibrating?58:12),0,2300)*Math.PI/(180*16.4)
 yaw-=rate(gy)*dt*.72
 pitch=clamp(pitch+rate(gx)*dt*.69,-1.25,1.25)
}
let clockLeft=0,slideLeft=0,tapLeft=0,runX=0,runZ=0,burstLeft=0
function waveTime(){return 15+(wave>=3&&wave<=5?3:0)+min(6,Math.floor(wave/3))+stage*2+(stage===3&&wave%2===0?12:0)}
let navRevision=0,decks=[];let altitude=0,rise=0,jumps=0
function jump(){
 if(jumps>=2)return;action()
 slideLeft=tapLeft=0
 rise=++jumps===1?10:9.5;if(jumps===2)aside(7)
 note(jumps===1?99:185,.19,.055,'triangle',jumps===1?320:620)
 noise(.12,1800,.06)
}
function eyeHeight(){return altitude+1.65-.82*min(1,slideLeft*7,(.72-slideLeft)*10)}
function dashPress(){if(tapLeft>0||dash<=0)action();
 if(tapLeft>0&&!jumps){tapLeft=0;slideLeft=.72;aside(2);noise(.36,570,.23);return}
 if(dash>0)return
 if(countMod(30))hp=min(maxhp(),hp+4)
 if(countMod(26))shots=shots.filter(q=>{
 if(H(x-q.x,z-q.z,eyeHeight()-q.y)>5)return true
 sparks(q.x,q.y,q.z,6);return false})
 dash=2.5;tapLeft=.32;tone(90,.2,550)
 let a=mx+(keys.KeyD||0)-(keys.KeyA||0),b=my+(keys.KeyW||0)-(keys.KeyS||0)
 if(H(a,b)<.15){a=0;b=1}
 runX=(a*C(yaw)+b*S(yaw))/H(a,b);runZ=(b*C(yaw)-a*S(yaw))/H(a,b)
}
let arena=0,stage=1
// Width, depth and top height are shared by rendering, navigation and collision.
const districts=[
 {route:'Twin rail lanes',roster:'thtdthd',elite:'hound',name:'Pit bull',color:0xff9c26,
 platforms:[[-15,-8,4,14,3.05],[15,-8,4,14,3.05],[-15,8,4,14,5.65],[15,8,4,14,5.65],[0,15,22,4,5.65],[0,20,10,3,3.05]]},
 {route:'Furnace ring',roster:'tdttdht',elite:'trooper',name:'Furnace guard',color:0xff3d19,
 platforms:[[0,-11,13,4,3.05],[0,11,13,4,3.05],[10,0,4,18,5.65],[-10,0,4,18,5.65],[-18,0,4,10,3.05],[18,0,4,10,3.05]]},
 {route:'Freezer aisles',roster:'smdtsmd',elite:'medic',name:'Cryo medic',color:0x67faff,
 platforms:[[-18,-9,4,16,3.05],[-18,10,4,18,5.65],[-6,6,4,24,3.05],[6,-6,4,24,3.05],[18,-10,4,18,5.65],[18,9,4,16,3.05]]},
 {route:'Split ravine',roster:'hthhsht',elite:'hound',name:'Ravager',color:0xffe6b5,
 platforms:[[-12,-14,12,4,3.05],[-12,-6,4,9,5.65],[0,0,22,4,5.65],[12,6,4,9,5.65],[12,14,12,4,3.05],[0,8,6,4,3.05]]},
 {route:'Skyline stairs',roster:'sdsmdst',elite:'sniper',name:'Phantom',color:0xf245ff,
 platforms:[[-15,-12,8,6,3.05],[-6,-7,7,5,5.65],[3,-2,7,5,5.65],[12,3,7,5,5.65],[17,11,6,7,3.05],[-12,11,9,6,3.05],[-10,18,11,4,5.65]]},
 {route:'Central interchange',roster:'ddmhtsd',elite:'drone',name:'Interceptor',color:0x56ffbe,
 platforms:[[0,0,9,9,5.65],[-12,0,12,4,3.05],[12,0,12,4,3.05],[0,-9,4,7,3.05],[0,12,4,12,3.05],[-16,14,7,7,5.65],[16,-14,7,7,5.65]]}
]
const layouts=[
 [[-6,-6],[6,-6],[-6,6],[6,6],[0,2],[-10,0],[10,0],[-15,-12],[15,-12],[-15,12],[15,12],[0,15]],
 [[-16,0],[16,0],[-8,-11],[8,-11],[-8,11],[8,11],[-4,0],[4,0],[-15,14],[15,-14],[0,16]],
 [[-8,-5],[3,-5],[8,4],[-3,5],[0,0],[0,10],[-15,8],[15,-8],[11,15],[-11,-15],[0,-12]],
 [[-17,2],[-9,2],[0,2],[9,2],[17,2],[-5,-10],[5,-10],[-14,-13],[14,-13],[-12,13],[12,13],[0,14]],
 [[-4,-7],[4,-7],[4,7],[-4,7],[-8,0],[8,0],[-15,-7],[15,7],[-12,14],[12,-14],[0,16]],
 [[0,0],[7,7],[-7,-7],[7,-7],[-7,7],[0,13],[0,-13],[-14,0],[14,0],[-15,15],[15,-15],[15,15],[-15,-15]]
]

const mods=[
 ['Tungsten tips','+18% shot damage',6],['Overclock','+16% firing speed',6],['Split chamber','Twin 70% shots or 3 more shotgun pellets',12],['Lucky strike','+10% double damage chance',5],['Drum kit','35% more reserve ammo (+10 / 2 / 16 / 1)',5],['Speed loader','20% faster reload speed',4],['Plating','35 extra health (135 total), minimum 3',6],['Reinforced core','+25 max health and heal 25',6],['Siphon','Heal 1 HP per kill',8],['Afterburner','+15% running speed',4],['Quickstep','Dash recharges 20% faster',5],['Shock coil','Your shot pulses nearby enemies for 3 damage. 3s cooldown.',8],['Wingman','Your shot triggers a linked bolt for 2 damage. 1s cooldown.',9],['Frost rounds','Hits slow movement for 2 seconds',6],['Blast core','Kills explode for 2 damage within 3.5 meters',10],['Hot swap','More boosted rounds per perfect reload (+6 / 2 / 9 / 1)',4],['Stasis field','Enemy projectiles travel 12% slower',6],['Emergency kit','Heal 35 HP immediately',3]]
mods.push(['Triad','ARC-9 • Last burst round deals 75% more damage'],['Gyro mount','ARC-9 • Half recoil and 25% shorter burst recovery'],
 ['Flechettes','BREACH • Four additional pellets per shell'],['Full choke','BREACH • Aim for a 45% tighter pattern'],
 ['Slipstream','WASP • Double damage while sliding'],['Stinger','WASP • Extend effective range by 50%'],
 ['Shockwave','LANCE • Increase blast radius from 4.2 to 6 metres'],['Sabot','LANCE • Pierce two extra targets and boost splash damage'])
mods.push(['Storm step','Dashing erases incoming shots within 5 m.'],
 ['Reclaimer','Every third kill in a chain restores 12 HP.'],
 ['Executioner','Deal 50% more direct damage to enemies below half health.'])
mods.push(['Capacitor','Perfect reload clears bullets within 6 m.'],['Field medic','Dash restores 4 HP.'],['Airstrike','Double damage while airborne.'])
const pairs=[[0,2],[1,0],[2,3],[3,1]]
const kit=()=>build.slots||pairs[build.rig],otherGun=()=>kit().find(n=>n!==gun)
const rigs=[
 ['GUNNER','Overtime again.',[1],'ARC-9  /  Burst rifle','16% faster fire rate','35% more reserve ammo','#6fe1c9'],
 ['BREACHER','Knock first? Nah.',[14],'BREACH  /  Shotgun','35 extra health (135 total)','Kills blast nearby enemies','#ff763e'],
 ['ENGINEER','Warranty void.',[12,10],'WASP  /  Machine pistol','Extra linked shot every 1s','20% faster dash cooldown','#ffc741'],
 ['MARKSMAN','No witnesses.',[5],'LANCE  /  Rail rifle','40% extra damage while aiming','20% faster reload speed','#bf99ff']]
function makeFace(n){
 const p=document.createElement('canvas');p.width=72;p.height=60
 const d=p.getContext('2d'),ink='#100e18',hot=rigs[n][6],dark=['#163638','#542026','#513421','#312447'][n],paint=['#297670','#a73621','#b16b1e','#5b418a'][n]
 let flesh=['#d98858','#aa5b3d','#e89b69','#b37a61'][n],shade=['#8b4437','#70362f','#a24c33','#703b38'][n],sun=['#ffcc8d','#e19355','#ffdf98','#e6a17f'][n],hair=['#b9864b','#382128','#a33722','#ced0c9'][n]
 function f(c,x,y,w,h){d.fillStyle=c;d.fillRect(x,y,w,h)}
 function poly(c,...a){d.fillStyle=c;d.beginPath();for(let i=0;i<a.length;i+=2)d.lineTo(a[i],a[i+1]);d.closePath();d.fill()}
 function disc(x,y,r,c){for(let i=-r;i<=r;i++){let w=Math.round(Math.sqrt(r*r-i*i));f(c,x-w,y+i,2*w+1,1)}}
 poly(ink,0,60,3,48,17,43,20,34,53,34,56,43,69,47,72,60)
 for(let i=0;i<2;i++){d.save();if(i){d.translate(72,0);d.scale(-1,1)}
 poly(dark,1,60,6,49,18,45,23,38,30,57,24,60)
 poly(paint,4,55,7,49,17,47,19,51,10,51)
 poly(hot,6,51,7,49,17,47,16,49)
 poly(ink,9,60,18,52,24,53,21,60)
 for(let k=0;k<3;k++)f('#8e7771',16+k*3,56-k,2,2)
 d.restore()}
 poly(ink,18,26,20,12,28,6,46,7,53,15,53,27,50,39,41,51,32,51,21,40)
 poly(shade,20,24,23,12,47,11,51,23,47,39,40,48,33,48,23,38)
 poly(flesh,23,17,39,11,45,21,40,29,44,37,36,46,30,42,25,33)
 poly(sun,24,17,36,14,31,21,25,22)
 poly(shade,20,21,35,24,49,20,46,31,38,29,27,32,21,27)
 poly(ink,22,21,34,25,34,28,25,25)
 poly(ink,37,24,49,20,47,25,37,27)
 f('#ffebae',27,26,5,1);f('#fff3d2',39,25,5,1)
 f(ink,29,26,2,1);f(ink,41,25,2,1)
 poly(sun,34,25,36,25,37,31,32,32)
 poly(ink,32,32,38,31,36,34)
 poly(sun,24,29,31,29,26,32)
 poly(shade,27,35,33,34,28,38)
 poly(ink,28,38,39,36,44,34,40,39,32,40)
 f('#ffe4b8',32,38,5,1);f('#fff4dd',37,37,3,1)
 f(sun,32,42,5,2)
 if(n===0){
 poly(ink,17,21,14,10,21,12,18,4,26,7,29,2,47,5,54,10,51,22,44,14,25,18,22,25)
 poly(hair,20,12,22,8,29,9,30,5,46,7,50,12,32,13,23,17)
 for(let i=0;i<5;i++)f(sun,24+i*4,9-i%2,2,3)
 poly(ink,18,21,35,23,53,19,47,29,39,30,35,25,33,30,24,30)
 f(hot,23,23,9,1);f(hot,39,23,7,1);f('#fff',24,24,3,1)
 poly(ink,25,38,33,45,40,44,46,38,43,47,38,51,31,48)
 f('#d3b092',40,37,14,2);f('#ff461d',54,37,2,2)
 }else if(n===1){
 poly(ink,17,20,18,10,31,4,45,5,53,12,53,21,46,15,28,16)
 poly(paint,18,14,23,9,45,8,52,13,49,17,18,19)
 f(hot,23,11,18,2)
 poly(hair,21,30,29,36,32,41,42,38,49,29,47,44,39,54,27,49)
 f(ink,26,35,15,3);f(sun,30,37,7,1)
 disc(44,25,7,ink);disc(44,25,5,'#715557');disc(44,25,4,'#370e19');disc(44,25,2,'#ff3213');f('#fff',43,24,2,1)
 for(let k=0;k<4;k++)f('#c18f5e',27+k*4,43+k%2,2,3)
 }else if(n===2){
 poly(ink,16,33,14,14,23,6,36,4,49,8,54,19,52,44,46,37,48,19,29,14,22,30)
 poly(hair,15,24,18,10,31,5,47,9,40,15,26,15,21,26,19,42)
 poly('#ff7736',18,18,22,10,34,7,29,11)
 f(ink,17,12,37,5)
 for(let j of [27,43]){disc(j,14,8,ink);disc(j,14,6,paint);disc(j,14,5,'#203240');f('#69dbe7',j-4,11,7,2);f('#fff',j-3,13,2,2)}
 f(ink,49,20,6,12);f(hot,51,21,2,8);f(ink,47,31,6,2);f(ink,43,33,5,3)
 f('#322439',25,31,6,2);f('#322439',26,34,3,1)
 }else{
 poly(ink,13,40,16,16,29,3,43,3,57,17,60,48,51,43,46,20,24,19,21,38)
 poly(paint,15,36,19,16,31,5,44,6,52,16,34,11,24,15)
 poly(hair,21,26,24,14,42,10,34,18,30,25,30,18)
 poly(dark,20,32,35,37,51,28,54,48,38,56,21,44)
 poly(paint,24,35,37,39,49,33,41,42,31,41)
 f(hot,39,25,6,2);f(ink,21,25,12,5);f('#dc987a',38,43,2,3)
 for(let k=0;k<4;k++)f('#9984c1',31+k*3,44-k,2,3)
 }
 for(let y=1;y<60;y+=2)f('#19091d24',0,y,72,1)
 return p
}
const faces=rigs.map((_,i)=>makeFace(i))
// Draw at native portrait resolution. The four launch portraits stay untouched.
function specialistFace(sab){
 const cv=document.createElement('canvas');cv.width=72;cv.height=60
 const c=cv.getContext('2d'),ink='#120e20',steel='#374458',lit='#94abb7',hot=sab?'#62ffeb':'#ffb13c'
 function r(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function oval(x,y,w,h,col){for(let a=-h;a<=h;a++){let n=Math.round(w*Math.sqrt(1-a*a/(h*h)));r(x-n,y+a,n*2+1,1,col)}}
 function stripe(x,y,w,h,col){for(let i=0;i<h;i++)r(x+(i>>1),y+i,w,1,col)}
 const skin=sab?'#d78b69':'#824435',light=sab?'#ffc596':'#bf7651'
 oval(36,60,33,17,ink);oval(36,58,30,12,steel)
 r(28,36,16,16,ink);r(30,38,11,11,skin)
 for(let x of [6,49]){
  oval(x+8,58,11,13,ink);oval(x+8,58,9,10,sab?'#11655f':'#9e4321')
  r(x+3,48,11,2,hot);r(x+1,51,14,2,sab?'#2ab5a7':'#e36e24')
  stripe(x+1,54,4,6,ink);stripe(x+8,54,4,6,ink)
 }
 oval(36,26,17,21,ink);oval(36,27,14,17,skin);oval(33,25,10,15,light)
 r(24,25,23,4,skin);r(30,28,4,5,light);r(32,33,6,2,'#58272c')
 if(!sab){
  // Orange breaching helmet, single optical shield, square beard and radio.
  oval(36,19,19,16,ink);oval(36,18,17,13,'#9b3920');oval(33,16,13,10,'#dc6924')
  r(31,5,7,12,ink);r(32,5,2,11,'#f5c67d');r(37,6,2,10,'#733729')
  r(17,16,38,6,ink);r(18,16,34,3,'#ed852c');r(20,16,18,1,'#ffdf94')
  r(20,22,31,8,ink);r(22,23,26,4,'#8a3718');r(22,24,25,2,hot);r(24,24,9,1,'#fffdd5')
  r(20,30,5,9,ink);r(45,29,6,11,ink);r(24,36,22,9,ink);r(28,42,14,5,ink)
  r(27,37,12,2,skin);r(29,37,7,1,'#f5c592');r(31,41,6,4,steel)
  r(22,20,25,1,'#6b2816');r(23,27,24,1,'#903423')
  r(34,30,3,3,'#e09561');r(26,32,3,1,skin);r(40,32,4,2,'#522434')
  for(let k=0;k<5;k++){r(25+k*4,40+k%2,2,2,'#302438');r(24+k*5,17,2,1,light)}
  r(24,9,5,1,'#ffcd76');r(22,11,4,1,'#ffcd76');r(43,11,4,3,'#b34118')
  r(52,9,2,18,ink);r(50,21,6,13,ink);r(51,23,4,7,steel);r(52,24,2,3,hot)
  for(let x of [15,44]){r(x,40,13,18,ink);r(x+2,42,9,13,steel);r(x+3,43,6,2,lit);r(x+4,48,4,5,hot)}
 }else{
  // Asymmetric turquoise crest, fuse pins, cheek paint and a detonator collar.
  for(let k=0;k<3;k++){oval(51+k*4,14+k*9,7-k,8,ink);r(50+k*4,13+k*9,5,3,'#167f88')}
  oval(36,15,17,13,ink)
  for(let k=0;k<7;k++){let x=15+k*4,y=9-Math.floor(k/2)
   stripe(x,y,9,15,ink);stripe(x+1,y+1,6,13,'#107781');stripe(x+2,y+1,3,9,hot)}
  r(24,22,19,5,light);r(24,25,7,2,ink);r(36,24,8,2,ink)
  for(let x of [25,37]){r(x,28,6,2,ink);r(x+1,28,3,1,'#fffbe3');r(x+3,28,1,2,'#11948d')}
  stripe(40,31,2,5,'#105866');stripe(43,31,2,5,'#105866')
  r(28,36,12,3,ink);r(30,36,8,2,'#fff4cd');r(38,35,3,2,ink)
  r(22,23,4,2,skin);r(27,22,9,1,'#ffe0a5');r(29,32,3,1,'#fff0bc')
  r(25,31,3,2,'#be5844');r(31,40,7,1,'#b75744');r(37,37,2,1,'#fbbe56')
  r(24,35,2,4,'#773446');r(41,36,3,3,'#943d42')
  for(let k=0;k<6;k++){r(21+k*4,18-(k>>1),2,3,'#094253');r(18+k*4,11-(k>>1),2,1,'#cbfff3')}
  r(47,18,6,17,ink);r(48,20,4,11,steel);r(49,22,2,6,hot)
  r(49,34,2,6,'#ffc331');r(20,44,8,13,ink);r(22,45,4,10,'#df4540')
  for(let x=30;x<49;x+=6){r(x,49,5,11,ink);r(x+1,50,3,7,'#cb4238');r(x+1,51,3,2,hot)}
 }
 return cv
}
faces.push(specialistFace(false),specialistFace(true))
const specialists=[
 ['VANGUARD','Single file, please.',[6,26],'','Dash clears bullets within 5 m','120 HP and damage reduction','#ffa54e'],
 ['SABOTEUR','I love a short fuse.',[11,13],'','Shock pulse every 3 seconds','Frost rounds slow targets','#54f5dc']]
const rewardNames=['Starter arsenal','RIVET gun','Vanguard + Capacitor','TESLA gun','Saboteur + Field medic','Airstrike']
function classInfo(id){return id<4?rigs[id]:specialists[id-4]}
function operator(id){return id<4?id:id===4?0:2}
function roleId(){return build.role??build.rig}
function className(){return classInfo(roleId())[0]}
function gunName(n){return n===0&&build.rivet?'RIVET':n===2&&build.tesla?'TESLA':namesGun[n]}
function fresh(){return {layoutVersion:3,seed:1+Math.floor(rand()*2147483645),rig:0,mods:mods.map(()=>0),draft:true,shop:false,stock:[],coil:0,turret:0}}
let build=fresh(),panel='',cursor=0,stickHeld=false,ring=0,beam=null
const countMod=i=>build.mods[i]||0,maxhp=()=>(build.role===4?120:build.rig===1?135:100)+25*countMod(7)
function capacity(){mag.forEach((m,i)=>cap[i]=m+extra[i]*countMod(4))}
const limits=[4,4,1,4,3,3,3,3,2,3,3,3,3,2,2,2,3,1]
limits.push(...Array(14).fill(1))
function stock(){
 let bag=mods.map((_,i)=>i).filter(i=>i<26&&(i<18||kit().includes(Math.floor((i-18)/2)))&&countMod(i)<limits[i]&&(i!==17||hp<maxhp()-34))
 let pool=bag.filter(i=>i>=18&&Math.floor((i-18)/2)===gun)
 if(!pool.length)pool=bag.filter(i=>i>=18)
 if(!pool.length)pool=bag.slice()
 let attack=pool[Math.floor(rand()*pool.length)]
 if(attack!==undefined)bag.splice(bag.indexOf(attack),1)
 bag=bag.filter(i=>i<18)
 build.stock=[attack??bag.pop(),...Array.from({length:2},()=>bag.splice(Math.floor(rand()*bag.length),1)[0])]
 build.stock=build.stock.filter(Number.isInteger)
 if(!build.stock.length)build.stock=[17]
 const drops=[29,30,31].filter((id,j)=>rankLevel()>=[3,5,6][j]&&!countMod(id))
 if(drops.length&&wave%2===1)build.stock[min(2,build.stock.length)]=drops[Math.floor(rand()*drops.length)]
 if(wave%2===0){
 const pool=[26,27,28].filter(id=>!countMod(id))
 if(pool.length)build.stock[min(2,build.stock.length)]=pool[Math.floor(rand()*pool.length)]
 }
}
let releaseWait=0,neutralTime=0,holdTime=0,holdIndex=-1
function guardPad(){
 buffered=0;releaseWait=.3;neutralTime=0;navHeld=false;cancelHold()
}
function cancelHold(){
 holdTime=0;holdIndex=-1
 $('confirmFill').style.width='0%'
}
function padReady(b,dt){
 if(releaseWait<=0)return true
 const released=!b[0]&&!b[1]&&!b[9]
 neutralTime=released?neutralTime+min(.04,dt):0
 releaseWait=max(.001,releaseWait-dt)
 if(releaseWait<=.001&&neutralTime>=.12)releaseWait=0
 return false
}
function acceptUpgrade(dt,tap,b){
 if(!b[0]||holdIndex!==cursor)cancelHold()
 if(tap(0)){holdIndex=cursor;holdTime=0}
 if(holdIndex<0)return
 holdTime+=min(.04,dt)
 $('confirmFill').style.width=min(100,100*holdTime/.45)+'%'
 if(holdTime>=.45){let chosen=holdIndex;cancelHold();choose(chosen,false)}
}
function showPanel(kind){if(kind==='rig'){setupStep=0;picks=[];rolePick=0;}navButton=null;if(kind==='buy')guardPad();
 panel=kind;cursor=0;playing=false;keys={};fire=aim=pfire=false;menu.style.display='none';document.exitPointerLock?.();$('shop').hidden=false;displayPanel()
}
function displayPanel(){
 if(panel==='rig')return setupScreen()
 const items=build.stock
 $('shop').className=''
 $('phase').textContent='ROUND '+wave+' CLEAR    /    UPGRADE'
 $('bank').textContent='1 PICK'
 $('heading').textContent='CHOOSE ONE UPGRADE'
 $('stats').textContent=className()+'    •    '+hp+' / '+maxhp()+' HP   •   '+Math.round(100+18*countMod(0))+'% damage   •   '+(100+16*countMod(1))+'% fire rate   •   '+min(100,10*countMod(3))+'% critical chance'
 $('cards').innerHTML=items.map((id,j)=>{let [name,desc]=mods[id]
 if(build.rivet&&id===18){name='Hot rivets';desc='RIVET • 75% more damage per bolt'}
 if(build.rivet&&id===19)desc='RIVET • Half recoil and 25% faster cycling'
 if(build.tesla)desc=desc.replace('WASP','TESLA')
 return '<button class="'+(cursor===j?'active':'')+'"><small>0'+(j+1)+(id>=29?'  /  CAREER':id>=26?'  /  ★ LEGENDARY':id>=18?'  /  '+gunName(Math.floor((id-18)/2)):'')+'</small><strong>'+name+'</strong><span>'+desc+'</span>'+upgradeHint(id)+'<b>'+(id===17?'INSTANT HEAL':'LEVEL '+(countMod(id)+1)+' / '+limits[id])+'</b></button>'}).join('')
 Array.from($('cards').children).forEach((btn,i)=>btn.onclick=()=>choose(i,true))
 $('actions').innerHTML=''
 $('confirmTrack').hidden=false
 $('help').textContent=label('D-pad to browse   •   Hold ✕ for 0.45s or press Enter to start round '+(wave+1))
 $('inventory').textContent=mods.map((m,i)=>countMod(i)?m[0]+' ×'+countMod(i):'').filter(Boolean).join('   /   ')
}
const requiredRank=[1,1,1,1,3,5]
const armory=[
 ['ARC-9',0,1,'1.92 × 3','385','Three-round burst'],
 ['BREACH',1,1,'1 × 12','77','Close-range spread'],
 ['WASP',2,1,'0.84','1333','Automatic • close range'],
 ['LANCE',3,1,'11','45','Piercing blast • 5× scope'],
 ['RIVET',0,2,'4.51','134','Pierces three targets'],
 ['TESLA',2,4,'1.13','635','Arcs to a second target']]
const allowed=[[0,2,1],[1,0,3],[2,3,0],[3,1,2],[0,1,3],[2,1,0]]
// Transparent side profiles at native pixel scale, cached once per weapon.
function weaponSprite(id){
 const canvas=document.createElement('canvas')
 canvas.width=148;canvas.height=48
 const c=canvas.getContext('2d'),ink='#080d18',black='#202937',mid='#526477',silver='#acbdc8'
 const paint=['#44746a','#96462b','#c88428','#ccd6dc','#c25520','#257589'][id]
 const glow=['#60ffff','#ffb348','#ddff4d','#66eaff','#ffb528','#52fff9'][id]
 function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function plate(x,y,w,h,col){
  rect(x-1,y,w+2,h,ink);rect(x,y-1,w,h+2,ink)
  rect(x,y,w,h,col);rect(x,y,w,1,silver);rect(x,y+h-2,w,2,'#0006')
  if(h>6){rect(x+1,y+2,1,h-5,'#ffffff47');rect(x+w-2,y+2,1,h-4,'#0005')}
 }
 function slope(x,y,w,h,dx,col){
  for(let j=0;j<h;j++){
   const u=x+Math.floor(j*dx/h)
   rect(u-1,y+j,w+2,1,ink);rect(u,y+j,w,1,col);rect(u,y+j,1,1,silver)
  }
 }
 function ribs(x,y,count,gap,h,col){for(let k=0;k<count;k++)rect(x+k*gap,y,2,h,col)}
 function scope(x,y,w){
  plate(x+5,y+6,w-10,6,black);plate(x,y+1,w,6,mid)
  for(let i of [x,x+w-6])plate(i,y,6,9,black)
  rect(x+w-1,y+1,2,6,glow);rect(x+6,y+3,w-12,1,glow)
 }
 const short=id===2||id===5,offset=short?17:0
 c.translate(offset,0)
 // Buttstock, grip, trigger guard and magazine.
 if(!short){
  slope(6,17,32,8,-2,black);slope(5,24,21,9,-2,id===1?paint:mid)
  slope(4,16,4,19,-2,ink);rect(9,19,18,2,paint);rect(10,26,10,3,ink)
  plate(28,18,15,6,mid)
 }
 const grip=short?27:43
 plate(grip+3,27,17,8,black);rect(grip+7,28,11,5,ink);rect(grip+11,28,2,3,silver)
 slope(grip,28,10,15,-5,black);slope(grip+2,30,6,10,-4,paint)
 plate(grip-5,42,11,3,black)
 if(id===0||id===3){slope(66,26,12,17,4,mid);slope(69,29,4,12,3,black);plate(69,41,15,3,black)}
 if(id===0){
  plate(79,17,53,7,mid);plate(124,15,15,11,black);ribs(127,17,3,4,6,mid)
  plate(34,13,52,16,paint);plate(81,14,34,12,black);ribs(85,15,7,4,10,mid)
  plate(45,10,59,3,black);ribs(46,9,15,4,2,mid);scope(48,2,18)
  plate(56,17,20,5,black);rect(59,19,13,1,silver);ribs(39,19,3,4,4,glow)
 }else if(id===1){
  for(let y of [13,21]){
   plate(53,y,80,7,mid);rect(62,y+2,64,1,silver)
   for(let x of [76,80,84,111,125])plate(x,y-1,3,9,black)
  }
  plate(33,12,27,18,paint);plate(68,25,35,6,paint);ribs(71,26,8,4,4,ink)
  for(let x of [36,43,50]){plate(x,14,5,12,'#be3326');rect(x,15,5,3,glow)}
  rect(117,10,4,2,glow)
 }else if(id===2){
  plate(13,14,70,15,black);plate(8,9,69,11,paint);plate(74,13,24,7,mid)
  plate(94,11,9,11,black);plate(56,22,14,15,black);plate(55,34,17,4,mid)
  ribs(15,11,7,4,7,ink);rect(46,12,23,4,black);rect(48,13,13,1,silver)
  ribs(15,22,5,4,4,glow);rect(18,5,5,4,mid);rect(69,5,4,4,mid)
 }else if(id===3){
  plate(70,16,72,9,black);plate(36,14,52,14,paint)
  plate(79,13,49,4,mid);plate(79,24,49,4,mid);rect(85,19,54,3,glow)
  plate(132,14,9,13,black);rect(135,15,2,10,glow);scope(43,3,35)
  plate(56,1,8,4,mid);plate(46,18,29,6,black);ribs(51,19,6,4,3,mid)
 }else{
  const start=short?11:34
  plate(start,12,64,19,black);plate(start+3,14,19,15,paint)
  plate(start+18,29,13,5,mid)
  if(short){
   for(let y of [12,24]){plate(65,y,36,6,mid);rect(71,y+2,36,3,glow);plate(90,y-1,6,8,black)}
   for(let k=0;k<17;k++)rect(88+k,20+Math.round(2*S(k*1.7)),2,2,glow)
  }else{
   plate(95,13,36,17,mid);plate(119,11,13,21,black);plate(131,16,10,11,mid)
   rect(100,19,16,4,ink);rect(103,20,10,2,glow);plate(48,7,41,4,paint)
   plate(60,30,24,10,black);ribs(64,32,4,5,5,paint)
  }
  for(let k=0;k<6;k++){
   const x=start+24+k*7
   plate(x,10,5,23,paint);rect(x+1,12,2,18,glow);rect(x+1,14,2,4,'#fff9c9')
  }
  rect(start+6,18,12,7,ink);rect(start+8,20,7,2,glow)
 }
 return canvas.toDataURL()
}
const weaponSprites=armory.map((_,id)=>weaponSprite(id))
let setupStep=0,rolePick=0,picks=[]
function loadoutOptions(){
 if(!setupStep)return [0,1,2,3,4,5]
 if(setupStep===2)return [0]
 return allowed[rolePick].flatMap(slot=>armory.flatMap((g,i)=>g[1]===slot?[i]:[]))
}
function ammoTotal(i){
 const slot=armory[i][1]
 return mag[slot]+supply(1,rolePick,[slot])[slot]
}
function setupFocus(i){
 cursor=i
 const buttons=Array.from($('cards').children)
 buttons.forEach((b,j)=>b.classList.toggle('active',j===i))
 const id=loadoutOptions()[i]
 let hint=''
 if(!setupStep)hint=rankLevel()<requiredRank[id]?'Unlock at rank '+requiredRank[id]:classInfo(id)[1]
 else if(setupStep===1){
  const g=armory[id]
  hint=g[2]>rankLevel()?'Unlock at rank '+g[2]:picks.includes(id)?'Select again to remove':picks.length&&armory[picks[0]][1]===g[1]?'Replaces '+armory[picks[0]][0]+' in the same slot':g[5]
 }else hint='Ammo refills after all three waves.'
 $('inventory').textContent=hint
}
function setupScreen(){
 const step=setupStep,level=rankLevel(),next=rewardNames[level],who=classInfo(rolePick)
 $('shop').className='setup step'+step
 $('phase').textContent=['01   CLASS','02   WEAPONS','03   CONFIRM'].map((s,i)=>i===step?'[ '+s+' ]':s).join('    /    ')
 $('bank').textContent=selectEndless?'ENDLESS':'CAMPAIGN   /   12 ROUNDS'
 $('heading').textContent=['Choose your class','Pick two weapons','Review loadout'][step]
 const xp=rankXP(),floor=400*(level-1)**2,goal=400*level**2
 $('stats').innerHTML='<strong>RANK '+level+'</strong><progress max="'+(goal-floor)+'" value="'+(xp-floor)+'"></progress>'+xp+' / '+goal+' XP    •    '+(next?'Rank '+(level+1)+' unlocks '+next:'All gear unlocked')
 const ids=loadoutOptions()
 $('cards').innerHTML=ids.map((id,i)=>{
  if(!step){
   const a=classInfo(id),locked=level<requiredRank[id]
   return '<button style="--hot:'+a[6]+'" aria-disabled="'+locked+'"><img alt="" src="'+faces[id].toDataURL()+'"><div><small>'+(locked?'LOCKED • RANK '+requiredRank[id]:'AVAILABLE')+'</small><strong>'+a[0]+'</strong><span>'+a[4]+'</span><span>'+a[5]+'</span></div></button>'
  }
  if(step===1){
   const [name,slot,need,dmg,rpm,desc]=armory[id]
   return '<button aria-disabled="'+(level<need)+'" data-chosen="'+picks.includes(id)+'"><small>'+(level<need?'LOCKED • RANK '+need:picks.includes(id)?'✓ PRIMARY':picks.length&&armory[picks[0]][1]===slot?'REPLACE PRIMARY':picks.length?'ADD SECONDARY':'AVAILABLE')+'</small><img class="gunSprite" alt="" src="'+weaponSprites[id]+'"><strong>'+name+'</strong><span>'+desc+'</span><b>'+dmg+' DMG   /   '+Math.round(rpm*(rolePick===0?1.16:1))+' RPM   /   '+ammoTotal(id)+' AMMO</b></button>'
  }
  return '<button style="--hot:'+who[6]+'"><img alt="" src="'+faces[rolePick].toDataURL()+'"><div><strong>'+who[0]+'</strong><span>'+who[4]+' • '+who[5]+'</span>'+picks.map((n,j)=>'<b>'+(j?'SECONDARY':'PRIMARY')+'   /   '+armory[n][0]+'   •   '+ammoTotal(n)+' rounds</b>').join('')+'<small>'+label('✕  DEPLOY')+'</small></div></button>'
 }).join('')
 Array.from($('cards').children).forEach((b,i)=>{b.onclick=()=>choose(i,true);b.onpointermove=()=>setupFocus(i)})
 $('confirmTrack').hidden=true
 $('actions').innerHTML='<button id="cancel">'+label('○ BACK')+'</button>'
 $('cancel').onclick=setupBack
 $('help').textContent=label('D-pad / stick    •    ✕ or Enter  '+(step===2?'Deploy':'Select')+'    •    ○ or Esc  Back')
 if(step===1)$('heading').textContent=who[0]+'  /  '+(picks.length?armory[picks[0]][0]+' + ?':'Pick two weapons')
 setupFocus(cursor)
}
function setupBack(){
 if(setupStep===0){cancelRig();return}
 if(setupStep===2){setupStep=1;cursor=loadoutOptions().indexOf(picks.pop())}
 else if(picks.length){cursor=loadoutOptions().indexOf(picks.pop())}
 else{setupStep=0;cursor=rolePick}
 setupScreen()
}
function setupMove(dx,dy){
 const n=loadoutOptions().length
 let i=(cursor+dx+n)%n
 if(dy)i=cursor>=3?cursor-3:cursor+3<n?cursor+3:n-1
 setupFocus(i)
}
function setupSelect(i,mouse){
 const id=loadoutOptions()[i]
 if(id===undefined)return
 if(!setupStep){
  if(rankLevel()<requiredRank[id])return setupFocus(i)
  rolePick=id;setupStep=1;cursor=0;picks=[];setupScreen();return
 }
 if(setupStep===1){
  if(rankLevel()<armory[id][2])return setupFocus(i)
  if(picks.includes(id))picks=[]
  else if(picks.length&&armory[picks[0]][1]===armory[id][1])picks=[id]
  else picks.push(id)
  if(picks.length===2){setupStep=2;cursor=0;guardPad()}
  else cursor=picks.length?loadoutOptions().findIndex(k=>armory[k][1]!==armory[id][1]):i
  setupScreen();return
 }
 if(picks.length!==2)return
 build=fresh();build.endless=selectEndless;selectEndless=false;build.role=rolePick;build.rig=operator(rolePick)
 build.slots=picks.map(n=>armory[n][1]);build.rivet=picks.includes(4);build.tesla=picks.includes(5)
 for(const m of classInfo(rolePick)[2])build.mods[m]++
 capacity();reset();gun=kit()[0];build.start.gun=gun;panel='';$('shop').hidden=true;paused=true;deploy(mouse)
}
function cancelRig(){selectEndless=false;panel='';$('shop').hidden=true;menu.style.display='flex';options()}
function choose(i,mouse){
 if(panel==='rig')return setupSelect(i,mouse)
 if(panel!=='buy'||!build.shop||!Number.isInteger(build.stock[i]))return
 let n=build.stock[i];if(n!==17)build.mods[n]=countMod(n)+1
 if(n===7||n===17)hp=min(maxhp(),hp+(n===7?25:35))
 capacity();build.stock=[];note(600,.25,.08,'sine',950);advance(mouse)
}
function advance(mouse){build.layoutVersion=3;if(!build.seed)build.seed=fresh().seed;panel='';build.shop=false;$('shop').hidden=true;delay=0;spawn();paused=true;deploy(mouse);if(wave%3===0){heard.clear();aside(5)}}
function cycle(n){navButton=null;let size=build.stock.length;cursor=(cursor+n+size)%size;displayPanel()}
function nearest(front=true){
 let target=null,best=100
 for(let v of bots){let a=v.x-x,b=v.z-z,d=H(a,b),dot=(a*S(yaw)+b*C(yaw))/max(.01,d)
 if(front&&dot<.74)continue
 let score=d+(front?12*(1-dot):0);if(score>=best)continue
 let visible=true;for(let j=.4;j<d;j+=.4)if(obstruction(x+a*j/d,eyeHeight()+(v.y-eyeHeight())*j/d,z+b*j/d)){visible=false;break}
 if(visible){target=v;best=score}}
 return target
}
const evolutions=[
 ['CHAIN REACTION','Burst finisher arcs to a second robot within 8 m for 4 damage.'],
 ['PILEDRIVER','Each shell interrupts nearby targets hit for 0.65s. Walkers resist.'],
 ['RECYCLER','Direct kills return up to 6 rounds to the magazine from reserve.'],
 ['NULL FIELD','Rail impacts erase hostile shots within 7 m.']]
function evolved(n){return countMod(18+n*2)&&countMod(19+n*2)}
function upgradeHint(id){
 if(id>=29)return '<span>CAREER REWARD</span>'
 if(id>=26)return '<span style="color:#ffbf48">WALKER SALVAGE</span>'
 if(id<18)return ''
 let [title,effect]=evolutions[(id-18)>>1]
 return '<span style="color:#ffce73">'+(countMod(id^1)?'UNLOCK ':'ADD '+mods[id^1][0].toUpperCase()+' FOR ')+title+' · '+effect+'</span>'
}
function armored(v){return v.boss||v.kind==='trooper'}
let combatMsg='',combatTime=0
function announceHit(msg){combatMsg=msg;combatTime=.62}
function arcTarget(v){
 let best=null,range=8
 for(let u of bots){
 if(u===v)continue
 let dx=u.x-v.x,dy=u.y-v.y,dz=u.z-v.z,d=H(dx,dy,dz)
 if(d>range)continue
 let clear=true
 for(let t=.2;t<d;t+=.2)if(obstruction(v.x+dx*t/d,v.y+dy*t/d,v.z+dz*t/d)){clear=false;break}
 if(clear){range=d;best=u}
 }
 return best
}
function evolveHit(v,n){
 if(n===0){
 let u=arcTarget(v)
 if(!u)return
 for(let i=0;i<22;i++){
 let t=i/22
 particles.push({x:v.x+(u.x-v.x)*t,y:v.y+(u.y-v.y)*t+.1*S(i*5),z:v.z+(u.z-v.z)*t,a:0,b:1,d:0,t:.13,arc:true})
 }
 harm(u,4);note(1320,.14,.06,'sawtooth',96)
 }else if(n===1){
 if(v.h<=0||v.boss)return
 v.stunned=.65;v.cd=max(v.cd,.36);v.lock=null
 }else if(n===2){
 if(v.h>0)return
 let refund=min(6,reserve[n],cap[n]-ammo[n])
 if(!refund)return
 ammo[n]+=refund;reserve[n]-=refund
 }else{
 let before=shots.length
 shots=shots.filter(q=>{
 if(H(v.x-q.x,v.y-q.y,v.z-q.z)>7)return true
 sparks(q.x,q.y,q.z,6);return false})
 if(before===shots.length)return
 }
 announceHit(evolutions[n][0])
}
function coreHit(v,a,b){
 if(!v.broken)return false
 let scale=v.boss?1.64:1,dx=v.x-x,dz=v.z-z
 let d=H(dx,dz),forward=dx*S(a)+dz*C(a)-.4*scale
 let vertical=(v.base||0)+1.45*scale-eyeHeight()
 return d>0&&forward>0&&H(dx*C(a)-dz*S(a),vertical*C(b)-forward*S(b))<.26*scale
}
function harm(v,amount){
 if(!bots.includes(v))return
 v.hurt=.12;hit=.12;v.ice=countMod(13)?2:0;v.h-=amount
 if(armored(v)&&!v.broken&&v.h>0&&v.h<=v.full*.6){
 v.broken=true;announceHit('PLATE OFF  /  AIM FOR CYAN')
 note(210,.16,.09,'square',48);sparks(v.x,v.y,v.z,13)
 for(let i=-1;i<=1;i++)particles.push({x:v.x,y:v.y,z:v.z,a:i*4,b:4,d:2,t:.65,plate:true})
 }
 if(v.h>0)return
 bots.splice(bots.indexOf(v),1);burst(v);kills++;combo=chain>0?combo+1:1;chain=3.35
 career.kills++;career.classes|=1<<build.rig;career.combo=max(career.combo,combo)
 if(v.boss)career.bosses++
 award()
 if(v.boss)dispatchLine(bossArena()%2?5+bossTier():5)
 else if(combo===3||combo===5||combo===10)dispatchLine(combo===3?0:combo===5?1:2)
 if(combo===6)aside(6)
 if(v.kind==='medic')aside(13)
 if(!v.boss)taunt(combo>=4?'chain':v.kind)
 if(combo%3===0){
  points+=50;bonus=1.65
  const repair=min(maxhp()-hp,5+(countMod(27)?12:0))
  hp+=repair
  if(repair>0)announceHit('CHAIN REPAIR   +'+repair+' HP')
 }
 points+=(v.boss?500:100)+min(5,combo-1)*25
 hp=min(maxhp(),hp+countMod(8))
 sample(2,.85,((v.x-x)*C(yaw)-(v.z-z)*S(yaw))/10,.72)
 if(countMod(14))for(let u of [...bots])if(H(u.x-v.x,u.z-v.z)<3.5)harm(u,2*countMod(14))
}
const namesGun=['ARC-9','BREACH','WASP','LANCE'],mag=[30,6,48,5],extra=[10,2,16,1],sweet=[.52,.67,.42,.73]
let charge=[0,0,0,0],span=1,miss=false,tag="",tagTime=0,kick=0,walk=0
let reserve=[0,0,0,0]
function supply(round=wave,role=roleId(),slots=kit()){
 let scale=(1+Math.floor((round-1)/3)*.24)*(role===0?1.35:1)
 return [45,9,72,8].map((n,i)=>slots.includes(i)?Math.ceil(n*scale-1e-6):0)
}
function refill(){
 let give=min(cap[gun]-ammo[gun],reserve[gun])
 ammo[gun]+=give;reserve[gun]-=give
}
function dry(){return kit().every(i=>ammo[i]+reserve[i]===0)}
function loadGun(){
 if(!reserve[gun]){if(ammo[gun]<cap[gun]){tag='NO RESERVE';tagTime=.6}return}
 if(ammo[gun]===cap[gun]||miss)return
 action();if(!reload){burstLeft=0;span=reload=[1.46,1.84,1.24,2.03][gun]/(1+.2*countMod(5));charge[gun]=0;noise(.15,2100,.3);return}
 let progress=1-reload/span,center=sweet[gun]
 if(abs(progress-center)<=.078){
 refill();reload=0;charge[gun]=[12,3,18,2][gun]+[6,2,9,1][gun]*countMod(15);if(countMod(29))shots=shots.filter(q=>H(q.x-x,q.z-z)>6);career.perfect++;award();aside(0);tag="PERFECT  /  2× DAMAGE";tagTime=1.2
 note(640,.32,.13,'sine',1200);pulse(1)
 }else{miss=true;reload+=.42;tagTime=.55;tag="MISSED";aside(10);noise(.32,900,.24)}
}
let wheelReady=0
addEventListener('wheel',e=>{
 if(!playing||!e.deltaY||e.ctrlKey)return
 e.preventDefault()
 const now=performance.now()
 if(now>=wheelReady)swap(otherGun())
 wheelReady=now+140
},{passive:false})
function swap(n){if(!kit().includes(n)||n===gun)return;action();burstLeft=0;gun=n;reload=0;miss=false;kick=0;cd=max(.18,cd);if(!ammo[gun]&&reserve[gun])loadGun()}
let points=0,saveTask=Promise.resolve(),board=$('board'),revision=Date.now()*100,checkpoint=null,historyRows=[]
const hosted=location.hostname==='127.0.0.1'
try{historyRows=JSON.parse(hosted?'__SCORES__':localStorage.siegeRanks||'[]')}catch{}
try{checkpoint=JSON.parse(hosted?atob('__DATA__')||'null':localStorage.siegeSave||'null')}catch{}
// Versioned save includes both modes. Legacy saves are single campaign checkpoints.
let career={kills:0,bosses:0,perfect:0,rounds:0,endless:0,combo:0,classes:0,won:0,lines:[[],[],[],[]],replies:[[],[],[],[]]}
let endlessSave=null,selectEndless=false
if(checkpoint?.format===2){
 const data=checkpoint
 career={...career,...data.career}
 endlessSave=data.endless
 checkpoint=data.campaign
}
const medals=[
 ['CLOCKED IN','First kill',()=>career.kills>0],
 ['SHREDDER','100 kills',()=>career.kills>=100],
 ['CHAIN REACTION','5 kills in a streak',()=>career.combo>=5],
 ['TEN DEEP','10 kills in a streak',()=>career.combo>=10],
 ['QUICK HANDS','10 perfect reloads',()=>career.perfect>=10],
 ['PINK SLIP','Kill a boss',()=>career.bosses>0],
 ['BOARD MEETING','Kill 5 bosses',()=>career.bosses>=5],
 ['CROSS TRAINED','Kill with all 4 classes',()=>career.classes===15],
 ['PUNCH OUT','Beat the campaign',()=>career.won],
 ['NIGHT OWL','Clear Endless round 12',()=>career.endless>=12]]
function rankXP(){return career.kills*10+career.bosses*250+career.rounds*100+career.perfect*15}
function rankLevel(){return 1+Math.floor(Math.sqrt(rankXP()/400))}
let lastLevel=rankLevel()
let unlocked=medals.map(m=>!!m[2]()),toastTimer
function award(){
 let prize=[]
 if(rankLevel()>lastLevel){
  lastLevel=rankLevel();prize.push('RANK '+lastLevel+'   '+(rewardNames[lastLevel-1]||''))
 }
 medals.forEach(([name,,test],i)=>{if(!unlocked[i]&&test()){unlocked[i]=true;prize.push(name)}})
 if(!prize.length)return
 clearTimeout(toastTimer)
 $('prize').textContent='★  '+prize.join('   +   ');$('prize').hidden=false
 toastTimer=setTimeout(()=>$('prize').hidden=true,3400)
}
function careerView(){
 ranks()
 $('boardTitle').textContent='CAREER   /   RANK '+rankLevel()
 $('boardHint').textContent=rankXP()+' / '+(400*rankLevel()**2)+' XP   •   '+career.kills+' KILLS   •   '+career.bosses+' BOSSES   •   BEST ENDLESS CLEAR '+career.endless
 $('rows').innerHTML='<div class="arsenal">'+rewardNames.map((n,i)=>'<span style="color:'+(rankLevel()>i?'#89f7d7':'#ccbca7')+'">'+(i+1)+' · '+n+'</span>').join('')+'</div><div class="medals">'+medals.map(([name,hint,test])=>'<div class="'+(test()?'earned':'')+'"><strong>'+(test()?'★ ':'◇ ')+name+'</strong><br>'+hint+'</div>').join('')+'</div>'
}
$('career').onclick=careerView
$('infinite').onclick=()=>{selectEndless=true;showPanel('rig')}
$('returnInfinite').onclick=()=>resumeRun(true,endlessSave)
function options(){
 $('modeLinks').hidden=paused
 $('returnInfinite').hidden=!endlessSave
 $('returnInfinite').textContent='RESUME ∞   /   R'+(endlessSave?.wave||1)
 $('career').textContent='CAREER   •   LV '+rankLevel()
 $('menu').classList.toggle('paused',paused)
 $('home').hidden=!paused
 let available=!!checkpoint&&!paused
 $('resume').hidden=!available
 $('start').textContent=label(paused?'✕ RESUME':available?'L1  NEW CAMPAIGN':'✕ CAMPAIGN')
 $('record').textContent=(available?'SAVED   •   ROUND '+checkpoint.wave+'   /   '+checkpoint.points+' PTS      ':'')+'BEST   '+(historyRows[0]?.[0]||0).toLocaleString()+' PTS'
}
function storeState(clear=false){
 let value=clear?null:{arena,reserve,altitude,rise,jumps,clockLeft,stage,wave,points,hp,kills,x,z,yaw,pitch,tm,bots,shots,ammo,gun,charge,reload,span,miss,dash,cd,delay,build}
 const snapshot=value?JSON.parse(JSON.stringify(value)):null
 if(build.endless)endlessSave=snapshot
 else checkpoint=snapshot
 let body=JSON.stringify({format:2,campaign:checkpoint,endless:endlessSave,career})
 if(hosted)saving=fetch('save/'+(++revision),{method:'POST',body,keepalive:true}).then(r=>r.json()).then(ok=>{if(!ok)throw Error()}).catch(()=>{$('record').textContent='SAVE FAILED';return false})
 else localStorage.siegeSave=body
}
function resumeRun(mouse,data=checkpoint){
 if(!data||playing)return
 let savedStart=data.build.start;build=data.build;capacity();reset();wave=data.wave-1;
 // Older saves used two rounds per district. Keep their geometry until round end.
 const savedArena=data.arena??Math.floor(wave/2)%6
 if(savedArena!==districtFor(wave+1))build.restoredDistrict=[wave+1,savedArena]
 spawn();build.start=savedStart||{points:0,kills:0,hp:maxhp(),gun:kit()[0]};stage=data.stage||(data.build.shop?3:1)
 ;({wave,points,hp,kills,x,z,yaw,pitch,tm,bots,shots,ammo,gun,charge,reload,span,miss,dash,cd,delay,build}=data);reserve=data.reserve||supply();altitude=data.altitude||0;rise=data.rise||0;jumps=data.jumps||0;clockLeft=data.clockLeft??waveTime();dash=min(dash,2.33)
 while(ammo.length<4)ammo.push(cap[ammo.length]);while(charge.length<4)charge.push(0)
 for(let j=0;j<4;j++)if(!kit().includes(j))ammo[j]=reserve[j]=charge[j]=0
 if(!kit().includes(gun)){gun=kit()[0];reload=0;miss=false}
 if(build.shop&&build.stock.some(i=>i>=18&&i<26&&!kit().includes(Math.floor((i-18)/2))))stock()
 if(deckBody(x,z,altitude)){altitude=support(x,z,altitude);rise=jumps=0}
 if(tower(x,z,.32)||altitude<3.05&&blocked(x,z,.32)){
 let best=Infinity,pt
 for(let i=-22;i<=22;i++)for(let j=-22;j<=22;j++)if(!blocked(i,j,.32)&&H(i-x,j-z)<best){best=H(i-x,j-z);pt=[i,j]}
 if(pt)[x,z]=pt
 }
 for(let v of bots)if(!safeSpot(v,v.x,v.z))placeEnemy(v,false)
 if(!build.draft){build.draft=true;delete build.cash;if(build.shop){if(build.stock.includes(-1)){build.shop=false;delay=0;spawn()}else stock()}}
 if(build.shop){showPanel('buy');return}paused=true;notice=.65;deploy(mouse)
}
$('home').onclick=()=>{if(!paused)return;storeState();paused=false;$('title').innerHTML='SCRAP <b>RUSH</b>';$('desc').textContent='Run saved. Continue when ready.';options();navButton=null}
$('resume').onclick=()=>resumeRun(true)
setInterval(()=>{if(playing)storeState()},1500)
addEventListener('pagehide',()=>{if(playing||paused)storeState()})
let pending=null,tagName='',letter=0,alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
function preview(){
 $('call').textContent=tagName.padEnd(8,'_')
 Array.from($('letters').children).forEach((b,i)=>b.classList.toggle('picked',letter===i))
}
function addLetter(ch){tagName=(tagName+ch).slice(0,8);preview()}
for(let ch of alphabet){let b=document.createElement('button');b.textContent=ch;b.onclick=()=>addLetter(ch);$('letters').append(b)}
function erase(){tagName=tagName.slice(0,-1);preview()}
function qualify(){
 let place=historyRows.filter(row=>row[0]>=points).length+1
 if(place>10||points<=0)return
 guardPad();pending=[points,wave,kills];letter=0;tagName='';navHeld=false
 $('entry').hidden=false;$('place').textContent='#'+place+'   /   '+points.toLocaleString()+' PTS   /   ROUND '+wave
 preview()
}
function submitName(){
 if(!pending)return
 if(!tagName){$('call').textContent='NAME?';return}
 let result=pending;pending=null;$('entry').hidden=true;navButton=null
 historyRows.push([...result,Number(new Date().toISOString().slice(0,10).replaceAll('-','')),tagName])
 historyRows.sort((a,b)=>b[0]-a[0]);historyRows=historyRows.slice(0,10)
 options();board.hidden=true;ranks()
 saveTask=scores([...result,tagName].join(',')).then(rows=>{historyRows=rows;options();if(!board.hidden){board.hidden=true;ranks()}}).catch(()=>{$('record').textContent='Score saved for this session only';$('rows').append('Session only — disk save failed')})
}
$('post').onclick=submitName;$('erase').onclick=erase
function namePad(tap,b,axis){
 let dx=Number(b[15])-Number(b[14]),dy=Number(b[13])-Number(b[12])
 if(!dx&&!dy){if(abs(axis(0))>.55)dx=Math.sign(axis(0));else if(abs(axis(1))>.55)dy=Math.sign(axis(1))}
 if((dx||dy)&&!navHeld){letter=(letter+dx+9*dy+36)%36;preview()}
 navHeld=!!(dx||dy)
 if(tap(0))addLetter(alphabet[letter]);else if(tap(1))erase();else if(tap(9))submitName()
}
async function scores(path=''){
 if(location.hostname==='127.0.0.1')return (await fetch('scores/'+path)).json()
 let rows=JSON.parse(localStorage.siegeRanks||'[]')
 if(path){let parts=path.split(','),name=parts.pop();rows.push([...parts.map(Number),Number(new Date().toISOString().slice(0,10).replaceAll('-','')),name]);rows.sort((a,b)=>b[0]-a[0]);localStorage.siegeRanks=JSON.stringify(rows.slice(0,10))}
 return rows.slice(0,10)
}
function ranks(){
 board.hidden=!board.hidden
 if(board.hidden)return
 $('boardTitle').textContent='HIGH SCORES  //  TOP 10';$('boardHint').textContent='100 per hostile  •  500 per boss  •  Both modes'
 guardPad()
 let head='<table><thead><tr><th>RANK</th><th>NAME</th><th>SCORE</th><th>ROUND</th><th>KILLS</th><th>DATE</th></tr></thead><tbody>'
 $('rows').innerHTML=head+historyRows.slice(0,10).map(([p,w,k,d,n],i)=>'<tr><td>'+(i+1)+'</td><td>'+(/^[A-Z0-9_-]{1,8}$/.test(n)?n:'LEGACY')+'</td><td>'+Number(p).toLocaleString()+'</td><td>'+Number(w)+'</td><td>'+Number(k)+'</td><td>'+String(Number(d)).replace(/(....)(..)(..)/,'$2/$3/$1')+'</td></tr>').join('')+'</tbody></table>'
 if(!historyRows.length)$('rows').textContent='Finish a run to post your first score.'
}
$('back').onclick=$('rank').onclick=ranks
$('test').onclick=()=>{if(!feedback)$('fx').click();pulse(3);$('test').textContent='DAMAGE TEST…';setTimeout(()=>$('test').textContent=label('R1 TEST DAMAGE'),1320)}
const AUDIO=__SFX__;const clips=[];let bus
async function loadClips(){
 bus=ac.createDynamicsCompressor();bus.threshold.value=-14;bus.ratio.value=4;bus.connect(ac.destination)
 for(let [i,raw] of AUDIO.entries())clips[i]=await ac.decodeAudioData(Uint8Array.from(atob(raw),q=>q.charCodeAt(0)).buffer)
}
function sample(i,vol=1,pan=0,rate=1){
 if(ac?.state!=='running'||!clips[i])return
 let src=ac.createBufferSource(),amp=ac.createGain(),p=ac.createStereoPanner()
 src.buffer=clips[i];src.playbackRate.value=rate;amplifier();return src
 function amplifier(){amp.gain.value=vol;p.pan.value=clamp(pan,-1,1);src.connect(amp).connect(p).connect(bus);src.start()}
}
let intensity=0,combat=0,fired=0,impulse=0,feedback=true,sent='idle',muted=false,beat=0
function pulse(n){if(n===3&&playing&&hp>maxhp()*.3)taunt("pain");if(feedback&&n===3)recoilUntil=performance.now()+1320;combat=min(1,combat+(n===3?.72:n===6?.13:n===7?.09:n===1?.18:.4));if(impulse!==3)impulse=n}
$('fx').onclick=()=>{feedback=!feedback;if(!feedback&&webMotor)try{webMotor.reset()}catch{}$('fx').textContent=label('△ FEEDBACK • ')+(feedback?'ON':'OFF')}
function audioStart(){if(muted)return;
 if(!ac){ac=new AudioContext();loadClips()}
 ac.resume()
}
$('sound').onclick=()=>{muted=!muted;if(muted)ac?.suspend();else audioStart();$('sound').textContent=label('□ AUDIO • ')+(muted?'OFF':'ON')}
function unlock(){if(!muted)audioStart()}
addEventListener('pointerdown',unlock);addEventListener('keydown',unlock)
function note(f,d,v=.04,kind='sine',end=f){
 if(ac?.state!=='running')return
 let t=ac.currentTime,o=ac.createOscillator(),a=ac.createGain()
 o.type=kind;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+d)
 a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(v,t+.012);a.gain.exponentialRampToValueAtTime(.0001,t+d)
 o.connect(a).connect(ac.destination);o.start();o.stop(t+d)
}
function noise(d,f,v){
 if(ac?.state!=='running')return
 let t=ac.currentTime,b=ac.createBuffer(1,Math.ceil(ac.sampleRate*d),ac.sampleRate),a=ac.createGain(),o=ac.createBufferSource(),l=ac.createBiquadFilter()
 let samples=b.getChannelData(0);for(let i=0;i<samples.length;i++)samples[i]=rand()*2-1
 o.buffer=b;l.frequency.setValueAtTime(f,t);l.frequency.exponentialRampToValueAtTime(120,t+d)
 a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.0001,t+d)
 o.connect(l).connect(a).connect(ac.destination);o.start()
}
$('start').onmouseenter=()=>note(520,.14,.04,'sine',840)
const glyphs=[
 ['✕','○','□','△','L1','R1','L2','R2','CREATE','OPTIONS','L3','R3'],
 ['A','B','X','Y','LB','RB','LT','RT','VIEW','MENU','LS','RS'],
 ['B','A','Y','X','L','R','ZL','ZR','−','+','LS','RS'],
 ['B','A','Y','X','L','R','L2','R2','SELECT','START','L3','R3']]
let family=0,style=0,activeKey='',padTarget=-1,deviceList=[],profilePrefs={},prevBits={},lastDriver='',webMotor=null,webHit=0
try{profilePrefs=JSON.parse(hosted?'__PAD_PREFS__':localStorage.scrapPads||'{}')}catch{}
function pref(){return profilePrefs[family]||[0,false]}
function physical(i){return i<4&&pref()[1]?i^1:i}
function buttonName(i){return glyphs[style][physical(i)]}
function drawGuide(){
 const g=glyphs[style],offset=style===1||style===2
 const text=(x,y,s,color='#ffeccc',size=19)=>`<text x="${x}" y="${y}" text-anchor="middle" fill="${color}" font-size="${size}">${s}</text>`
 const key=(x,y,i,r=19,name=g[i])=>`<circle data-key="${physical(i)}" cx="${x}" cy="${y}" r="${r}" fill="#17161b" stroke="#96816c" stroke-width="2"/>`+text(x,y+6,name,'#fff',name.length>3?13:18)
 const action=(x,y,i,s)=>text(x,y,buttonName(i)+'   '+s,'#ffbf59')
 const dx=offset?195:109,dy=offset?281:215
 $('diagram').innerHTML=`<svg viewBox="0 0 560 524" role="img" aria-label="Controller bindings">
 ${text(280,41,['DUALSENSE','XBOX','SWITCH PRO','8BITDO'][style]+'   /   CONTROLS','#ffae42',26)}
 ${action(135,84,6,'AIM')}${action(425,84,7,'FIRE')}
 ${action(135,111,4,'SWITCH')}${action(425,111,5,'RELOAD')}
 <path d="M65 180Q74 129 130 143L206 165H354L430 143Q486 129 495 180L534 338Q539 407 483 377L393 316H167L77 377Q21 407 26 338Z" fill="#423e3c" stroke="#ab9781" stroke-width="4"/>
 ${key(107,143,6,21)}${key(157,153,4,21)}${key(455,132,7,21)}${key(403,153,5,21)}
 <path d="M-10 -33H10V-10H33V10H10V33H-10V10H-33V-10H-10Z" transform="translate(${dx} ${dy})" fill="#18171b" stroke="#998674"/>
 ${key(304-dx,496-dy,10,39,'MOVE')}${key(365,281,11,39,'LOOK')}
 ${key(451,264,0)}${key(494,223,1)}${key(408,223,2)}${key(451,182,3,18)}
 ${key(280,204,9,42)}${text(280,272,'PAUSE')}
 ${text(280,365,g[11]+'   CLICK TO TURN 180°','#8cead8')}
 ${action(142,411,0,'DASH')}${action(418,411,1,'JUMP')}
 ${text(142,436,'Double tap to slide')}${text(418,436,'Tap again in air')}
 ${action(142,474,3,'SWITCH')}${action(418,474,2,'GRENADE ×1')}
 ${text(280,508,'D-pad   Navigate     /     '+buttonName(0)+'   Select     /     '+buttonName(1)+'   Back','#91e9da',17)}
 </svg>`
}

function label(text){
 let g=glyphs[style]
 return text.replace(/✕|○|□|△|L1|R1|L2|R2|L3|R3|Options|OPTIONS/g,t=>buttonName(glyphs[0].indexOf(t.toUpperCase())))
}
const guide=$('controllerGuide').innerHTML,nameGuide=$('nameGuide').textContent
function updateLabels(){
 let [layout,flip]=pref()
 style=layout?[0,1,2,3,0][layout]:family===1?1:family===2?2:family===3?3:0
 drawGuide()
 $('layout').textContent='LABELS • '+['AUTO','XBOX','SWITCH','8BITDO','PS'][layout]
 $('swapFace').textContent='SWAP A/B + X/Y • '+(flip?'ON':'OFF')
 $('controllerGuide').innerHTML=label(style?guide.replace(' + Gyro',''):guide)
 $('nameGuide').textContent=label(nameGuide)
 $('resume').textContent=label('✕ CONTINUE')
 $('rank').textContent=label('○ HIGH SCORES')
 $('done').textContent=$('back').textContent=label('○ BACK')
 $('fx').textContent=label('△ FEEDBACK • ')+(feedback?'ON':'OFF')
 $('sound').textContent=label('□ AUDIO • ')+(muted?'OFF':'ON')
 $('test').textContent=label('R1 TEST DAMAGE')
 if($('title').querySelector('b'))$('desc').innerHTML=label('Campaign  /  12 rounds across 6 arenas<br>Endless  /  Survive escalating rounds with a separate save<br>△ / L1 cycle weapons　 •　 R1 reload　 •　 L2 aim')
 $('gyro').textContent='GYRO '+(gyro?'ON':'OFF');if(panel)displayPanel()
 if(!playing)options()
}
function changePref(which){
 let [layout,swap]=pref()
 let val=[which?layout:(layout+1)%5,which?!swap:swap]
 profilePrefs[family]=val
 if(hosted)fetch('layout/'+family+'/'+val[0]+'/'+Number(val[1]),{method:'POST'}).catch(()=>{})
 else localStorage.scrapPads=JSON.stringify(profilePrefs)
 updateLabels();guardPad()
}
$('layout').onclick=()=>changePref(0)
$('swapFace').onclick=()=>changePref(1)
function motor(n){
 if(!webMotor||!feedback||!n||document.hidden||n!==3&&performance.now()<webHit)return
 if(n===3)webHit=performance.now()+1200
 let [duration,strongMagnitude,weakMagnitude]=({1:[53,.69,1],2:[390,1,.94],3:[1200,1,1],5:[255,1,.62],6:[74,.21,1],7:[70,.37,.88],8:[575,1,.49]})[n]||[140,.65,.55]
 strongMagnitude*=tuning.power/100;weakMagnitude*=tuning.power/100
 try{webMotor.playEffect('dual-rumble',{duration,strongMagnitude,weakMagnitude}).catch(()=>{})}catch{}
}
let buffered=0,lastKey="",lastKeyTime=0,nativePad=null,lastSample=0
function sony(id,axes,bits){
 return {id,mapping:'standard',axes,buttons:[1,2,0,3,4,5,6,7,8,9,10,11,12,13,14,15].map(i=>({pressed:!!(bits&(1<<i))}))}
}
function triggerProfile(){
 if(!playing||document.hidden||!feedback||reload)return 0
 if(!gun&&build.rivet)return 7
 if(gun===2&&build.tesla)return 8
 return gun===3&&cd>.22?6:gun===2&&pfire?5:gun+1
}
async function pollSony(){if(leaving)return
 try{
 let mode=triggerProfile(),f=impulse,shot=fired;impulse=fired=0
 if(webMotor)motor(f)
 let [a,status,pads]=await (await fetch('pad/'+mode+'/'+f+'/'+(muted||document.hidden||loss?0:playing?(ac?.state==='running'?3:2):1)+'/'+Number(feedback)+'/'+shot+'/'+(Math.round(playing?intensity*100:0)+(chatter?101:0))+'/'+padTarget+'/'+tuning.power,{cache:'no-store'})).json()
 deviceList=pads||[]
 sent=padTarget===0?status:'idle' 
 if(a?.length===11&&a[2]>=64){gx=.42*gx+.58*a[7];gy=.42*gy+.58*a[8];motionAt=performance.now()}
 if(a?.length===11)buffered|=a[10];nativePad=a?sony(a.length===11?'DualSense HID '+a[1]:'DualSense / Windows',[3,4,5,6].map(i=>(a[i]-32767)/32768),a[9]):null
 lastSample=performance.now()
 }catch{nativePad=null}
 setTimeout(pollSony,document.hidden?1000:16)
}
if(location.hostname==='127.0.0.1')pollSony()
function pickPad(){
 let pads=[]
 try{pads=Array.from(navigator.getGamepads()||[]).filter(Boolean)}catch{}
 let live=performance.now()-lastSample<450,choices=[]
 if(live&&nativePad){
 let held=sony(nativePad.id,nativePad.axes,buffered);buffered=0
 held.buttons.forEach((b,i)=>b.pressed ||= nativePad.buttons[i].pressed)
 choices.push({key:'ps',pad:held,target:0,type:0,rumble:nativePad.id.startsWith('DualSense HID')})
 }
 if(live)for(let row of deviceList){
 let [id,type,mask,edges,lx,ly,rx,ry,cap,sx,sy]=row
 let name=['','Xbox / XInput','Switch Pro','8BitDo','PlayStation'][type]
 let pad={id:name+' #'+id,axes:[lx,ly,rx,ry].map(n=>n/32768),buttons:Array.from({length:16},(_,i)=>({pressed:!!((mask|edges)&(1<<i))}))}
 if(Number.isFinite(sx)){pad.motion={x:sx/10000,y:sy/10000,time:lastSample}}
 row[3]=0
 choices.push({key:'s'+id,pad,target:id,type,rumble:!!cap})
 }
 if(!choices.length)for(let p of pads){
 let ps=/054c|dualsense|playstation/i.test(p.id)
 if(p.mapping!=='standard'&&!ps)continue
 let type=ps?4:/8bitdo|2dc8/i.test(p.id)?3:/057e|switch|nintendo/i.test(p.id)?2:1
 let pad=p.mapping==='standard'?p:sony('DualSense / browser',[0,1,2,p.axes.length>=6?5:3].map(i=>p.axes[i]||0),p.buttons.reduce((m,b,i)=>m|(b.pressed?1<<i:0),0))
 choices.push({key:'w'+p.index,pad,target:-1,type,web:p})
 }
 let current=choices.find(q=>q.key===activeKey)
 let fresh={},winner
 for(let q of choices){
 let mask=q.pad.buttons.reduce((v,b,i)=>v|((b.pressed||b.value>.22)?1<<i:0),0)
 fresh[q.key]=mask
 if((mask&~(prevBits[q.key]||0))&&(!winner||q.rumble))winner=q
 }
 prevBits=fresh
 let q=winner||current||choices.find(q=>q.rumble)||choices[0]
 if(!q){
 if(webMotor)try{webMotor.reset()}catch{}
 webMotor=null;activeKey='';padTarget=-1;return null
 }
 if(q.key!==activeKey||family!==q.type){
 if(webMotor)try{webMotor.reset()}catch{}
 if(activeKey){old=[];triggerReady=false;impulse=0;webHit=0;cancelHold();if(!playing)guardPad()}
 activeKey=q.key;family=q.type;padTarget=q.target;lastKey='';lastKeyTime=-5000;updateLabels()
 }
 let web=q.web||(!q.rumble&&pads.find(p=>q.type===3?/8bitdo|2dc8/i.test(p.id):q.type===2?/057e|switch|nintendo/i.test(p.id):q.type===1?/xinput|xbox/i.test(p.id):/054c|dualsense/i.test(p.id)))
 webMotor=web?.vibrationActuator?.playEffect?web.vibrationActuator:null
 lastDriver=q.rumble||webMotor?'':q.type===3?'NO RUMBLE • TRY X MODE':'NO RUMBLE'
 if(q.pad.motion)motionAt=q.pad.motion.time
 if(!pref()[1])return q.pad
 let buttons=Array.from(q.pad.buttons)
 for(let j of [0,2])[buttons[j],buttons[j+1]]=[buttons[j+1],buttons[j]]
 return {...q.pad,id:q.pad.id,axes:q.pad.axes,buttons}
}
const tuning={gain:100,power:100,motion:0,motor:0,lower:true,...profilePrefs.tuning}
const deviceRoutes=['AUTO','TABLET','CONTROLLER']
const tuneRows=[]
let tuningOpen=false
function tuneRow(...specs){
 tuneRows.push(specs.map(([title,key,values])=>{
  const b=document.createElement('button')
  const refresh=()=>b.textContent=title+'  •  '+(key==='lower'?(tuning.lower?'ON':'OFF'):key==='motion'||key==='motor'?deviceRoutes[tuning[key]]:tuning[key]+'%')
  b.onclick=()=>{
   tuning[key]=values[(values.indexOf(tuning[key])+1)%values.length]
   refresh()
   profilePrefs.tuning=tuning
   if(hosted)fetch('tune/'+tuning.gain+'/'+tuning.power,{method:'POST'}).catch(()=>{})
   else localStorage.scrapPads=JSON.stringify(profilePrefs)
   if(window.AndroidFeedback)configureAndroid()
   if(key==='power'||key==='motor')$('test').click()
  }
  refresh();b.hidden=true;$('done').before(b);return b
 }))
}
tuneRow(['GYRO SPEED','gain',[25,50,75,100,125,150,175,200,250,300]],['VIBRATION','power',[10,25,50,75,100]])
if(window.AndroidFeedback){
 tuneRow(['GYRO FROM','motion',[0,1,2]],['RUMBLE ON','motor',[0,1,2]])
 tuneRow(['LOWER SCREEN','lower',[true,false]])
}
const tuneBtn=document.createElement('button')
tuneBtn.textContent='MOTION + HAPTICS'
$('done').style.gridColumn='auto'
$('done').before(tuneBtn)
function openTuning(on){
 tuningOpen=on
 for(const id of ['sound','fx','layout','swapFace','turnStyle','quality'])$(id).hidden=on
 tuneBtn.hidden=on
 for(const b of tuneRows.flat())b.hidden=!on
 $('done').style.gridColumn=on?'1/-1':'auto'
 navButton=null
}
tuneBtn.onclick=()=>{openTuning(true);if(connected)highlight(tuneRows[0][0])}
function settingsView(state){
 if(tuningOpen){openTuning(false);if(!state)return}
 settings=state;navButton=null;if(state)drawGuide()
 $('mainlinks').hidden=state;$('preferences').hidden=!state;$('record').hidden=state;$('start').parentElement.hidden=state
 $('title').style.display=state?'none':'';$('desc').style.display=state?'none':''
}
$('gyro').onclick=()=>{gyro=!gyro;$('gyro').textContent=gyro?'GYRO ON':'GYRO OFF'}
$('exitGame').onclick=async()=>{
 if(leaving)return
 if(paused)storeState()
 if(await saving===false)return
 await saveTask
 leaving=true;muted=true;feedback=false;ac?.suspend()
 if(hosted)try{await fetch('exit',{method:'POST',keepalive:true})}catch{}
 window.close()
 document.body.innerHTML='<h2 style="padding:12vh;text-align:center">GAME CLOSED<br>You can close this window.</h2>'
}
function fullScreenActive(){
 return !!document.fullscreenElement||matchMedia('(display-mode: fullscreen)').matches||
 (Math.abs(innerHeight-screen.height)<2&&Math.abs(innerWidth-screen.width)<2)
}
function screenLabel(){
 $('fullscreen').textContent=fullScreenActive()?'WINDOWED':'FULLSCREEN'
}
addEventListener('resize',screenLabel)
document.addEventListener('fullscreenchange',screenLabel)
screenLabel()
$('fullscreen').onclick=async()=>{
 const button=$('fullscreen'),wasFull=fullScreenActive()
 button.disabled=true
 try{
 if(document.fullscreenElement)await document.exitFullscreen()
 else if(!wasFull)await document.documentElement.requestFullscreen()
 else throw Error()
 }catch{
 // Native controller input does not grant browser user activation.
 if(hosted)try{await fetch('fullscreen',{method:'POST'})}catch{}
 }
 setTimeout(()=>{
 button.disabled=false;screenLabel()
 if(wasFull===fullScreenActive())button.textContent='PRESS F11'
 },850)
}
$('prefs').onclick=()=>settingsView(true)
$('done').onclick=()=>settingsView(false)
function navRows(){
 if(tuningOpen)return [[$('test'),$('gyro')],...tuneRows,[$('done')]]
 if(settings)return [['sound','fx'].map($),['test','gyro'].map($),['layout','swapFace'].map($),['turnStyle','quality'].map($),[tuneBtn,$('done')]]
 if(!board.hidden)return [[$('back')]]
 if(panel)return [Array.from($('cards').children),Array.from($('actions').children)].filter(a=>a.length)
 return [[$('resume'),$('start'),$('home')].filter(btn=>!btn.hidden),...(!paused?[[$('infinite'),$('returnInfinite')].filter(b=>!b.hidden)]:[]),['career','rank','prefs'].map($),['fullscreen','exitGame'].map($)]
}
function highlight(btn){
 if(btn===navButton&&btn.classList.contains('padChoice'))return
 document.querySelectorAll('.padChoice').forEach(el=>el.classList.remove('padChoice'))
 navButton=btn;btn.classList.add('padChoice')
 if(panel)Array.from($('cards').children).forEach((el,i)=>{el.classList.toggle('active',el===btn);if(el===btn){cursor=i}})
 btn.scrollIntoView({block:'nearest',inline:'nearest'})
}
function selectButton(btn){
 if(btn.id==='resume')resumeRun(false)
 else if(btn.id==='start')deploy(false)
 else if(btn.id==='returnInfinite')resumeRun(false,endlessSave)
 
 else if(btn.parentNode===$('cards'))choose(Array.from($('cards').children).indexOf(btn),false)
 else btn.click()
}
function browse(tap,b,axis,dt){
 if(panel==='rig'){
  let dx=Number(!!b[15])-Number(!!b[14]),dy=Number(!!b[13])-Number(!!b[12])
  const a=axis(0),v=axis(1)
  if(!dx&&!dy&&max(abs(a),abs(v))>.52){if(abs(a)>abs(v))dx=Math.sign(a);else dy=Math.sign(v)}
  if((dx||dy)&&!navHeld){setupMove(dx,dy);note(520,.065,.02,'sine',630)}
  navHeld=!!(dx||dy)
  if(tap(1))setupBack()
  else if(tap(0))setupSelect(cursor,false)
  return
 }
 let rows=navRows(),flat=rows.flat()
 if(!flat.includes(navButton))highlight(panel?rows[0][cursor]:flat[0])
 let dx=Number(!!b[15])-Number(!!b[14]),dy=Number(!!b[13])-Number(!!b[12])
 if(!dx&&!dy){let a=axis(0),v=axis(1);if(max(abs(a),abs(v))>.52){if(abs(a)>abs(v))dx=Math.sign(a);else dy=Math.sign(v)}}
 if((dx||dy)&&!navHeld){
 let row=rows.findIndex(arr=>arr.includes(navButton)),col=rows[row].indexOf(navButton)
 if(dy){let line=rows[(row+dy+rows.length)%rows.length];highlight(line[min(col,line.length-1)])}
 else highlight(flat[(flat.indexOf(navButton)+dx+flat.length)%flat.length])
 note(520,.065,.02,'sine',630)
 }
 navHeld=!!(dx||dy)
 if(!board.hidden){if(tap(1)){ranks();guardPad();highlight($('rank'))}return}
 if(panel==='buy'){acceptUpgrade(dt,tap,b);return}
 if(tap(0)){selectButton(navButton);return}
 if(settings){if(tap(1)||tap(9))settingsView(false);else if(tap(2))$('sound').click();else if(tap(3))$('fx').click();else if(tap(5))$('test').click();return}
 if(tap(1)){if(paused)deploy(false);else ranks();return}
 if(tap(9)){if(checkpoint&&!paused)resumeRun(false);else deploy(false);return}
 if(tap(2))$('sound').click()
 if(tap(5))$('test').click()
 if(tap(3))$('fx').click()
 if(tap(4)&&checkpoint&&!paused)deploy(false)
}
function controller(dt,p=pickPad()){

 mx=my=0;pfire=zoom=false
 if(!p){if(connected)guardPad();navHeld=false;if(connected&&playing)stop('PAUSED',true);connected=false;old=[];$('pad').textContent='Press a controller button to connect';return}
 connected=true;$('pad').textContent='CONNECTED  /  '+p.id.slice(0,36)+'  •  '+(p.buttons.some(q=>q.pressed)?'INPUT':'READY')
 let b=p.buttons.map(q=>q.pressed||q.value>.22),tap=i=>b[i]&&!old[i],axis=i=>{let a=p.axes[i]||0;return Math.sign(a)*max(0,(abs(a)-.15)/.85)}
 if(settings)for(const el of $('diagram').querySelectorAll('[data-key]'))el.classList.toggle('lit',!!b[el.dataset.key])
 let names=[...glyphs[style].map((_,i)=>buttonName(i)),'UP','DOWN','LEFT','RIGHT']
 if(b.some(Boolean)){lastKey=names.filter((n,i)=>b[i]).join(' / ');lastKeyTime=performance.now()}
 $('pad').textContent=p.id.split(' HID')[0]+'  •  '+(sent.startsWith('unavailable')?'OUTPUT UNAVAILABLE':lastDriver||(paused?'RESUME':'ONLINE'))+'   /   '+(performance.now()-lastKeyTime<1800&&lastKey?lastKey:label('D-pad / stick   •   ✕ select   •   ○ back'))
 if(document.hidden){old=b;cancelHold();return}
 if(!playing&&!padReady(b,dt)){old=b;return}
 if(loss){lossPad(tap,b,axis);old=b;return}
 if(pending){namePad(tap,b,axis);old=b;return}
 if(!playing){browse(tap,b,axis,dt);old=b;return}
 else if(tap(9))stop('PAUSED',true)
 else{
 mx=axis(0);my=-axis(1);zoom=b[6];if(!b[7])triggerReady=true;pfire=triggerReady&&b[7]
 if(tap(2))launchGrenade();if(tap(11))quickTurn(axis(2));if(!turnTime&&!tap(11)){yaw+=axis(2)*dt*(zoom?([.89,1.35,1.45,.5][gun]??1):3.35);pitch=clamp(pitch-axis(3)*dt*(zoom?([.72,1,1.1,.44][gun]??.8):2.4),-1.25,1.25)
 applyMotion(dt,p)}if(tap(0))dashPress();if(tap(1))jump()
 if(tap(3)||tap(4))swap(otherGun())
 if(tap(5))loadGun()
 }
 old=b
}
cv.addEventListener('pointerdown',()=>{if(ac?.state!=='running')audioStart()});cv.oncontextmenu=e=>e.preventDefault()
let impact=[0,0,0,0,0]
function sparks(x,y,z,n){
 if(n>=10)impact=[x,y,z,performance.now(),min(1,n/28)]
 for(let i=0;i<n;i++)particles.push({x,y,z,a:rand()*6-3,b:rand()*4,d:rand()*6-3,t:.15+rand()*.25,spark:true})
}
function shatter(v){
 for(let i=0;i<(v.boss?14:5);i++){
 const angle=rand()*6.28,speed=2+rand()*5
 particles.push({x:v.x,y:v.y,z:v.z,a:S(angle)*speed,b:3+rand()*5,d:C(angle)*speed,t:1.1,scrap:i%3+1,size:v.boss?1.7:1})
 }
}
function burst(v){shatter(v);sparks(v.x,v.y,v.z,19);for(let i=0;i<24;i++)particles.push({x:v.x,y:v.y,z:v.z,a:rand()*10-5,b:rand()*8,d:rand()*10-5,t:.3+rand()*.55})}
let pg=g.createProgram()
function shader(type,src){let s=g.createShader(type);g.shaderSource(s,src);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));g.attachShader(pg,s)}
shader(g.VERTEX_SHADER,`attribute vec3 a,n;uniform vec3 pos,dim,eye,col;uniform mat3 basis;uniform float custom;uniform vec4 cam;uniform vec2 rot;uniform float aspect,light,fov,depthOnly;varying vec3 sunUV;varying vec3 localP;varying vec3 rgb;varying vec3 world;varying vec3 norm;
void main(){mat3 m=mat3(rot.x,0.,-rot.y,0.,1.,0.,rot.y,0.,rot.x);
if(custom>.5)m=basis;localP=a;vec3 p=m*(a*dim)+pos-eye;world=p+eye;norm=normalize(m*(n/dim));float x=p.x*cam.x-p.z*cam.y,z=p.x*cam.y+p.z*cam.x,y=p.y*cam.z-z*cam.w;z=z*cam.z+p.y*cam.w;
gl_Position=vec4(x*fov/aspect,y*fov,z*1.001-.12,z);
sunUV=vec3((world.x+.70*world.y )/68.+.5,(world.z-.52*world.y )/68.+.5,.85-world.y/32.);
if(depthOnly>.5){gl_Position=vec4(sunUV*2.-1.,1.);rgb=vec3(0.);return;}
float rim=pow(max(0.,1.-abs(dot(normalize(p),norm))),3.);float l=.59+.47*dot(norm,normalize(vec3(-.45,.8,.35)));rgb=mix(col*mix(l,1.25,light)+vec3(.16,.23,.29)*rim+vec3(.42,.34,.24)*pow(max(0.,dot(reflect(normalize(p),norm),normalize(vec3(-.6,.75,-.3)))),18.),vec3(.63,.54,.49),smoothstep(14.,83.,length(p))*.87);}`)
shader(g.FRAGMENT_SHADER,`precision highp float;
varying vec3 world,norm,rgb;
uniform sampler2D grit,shadowTex,monsters,metalMap,skyMap,wallMap;
uniform vec4 flare;
uniform vec4 plasma[2];
uniform float finish,metalMapReady,skyMapReady,wallMapReady;
vec3 panel(vec2 tile,vec2 p){
 return texture2D(metalMap,.5*(tile+.017+.966*clamp(p,0.,1.))).rgb;
}
uniform float depthOnly,heldGun,fireLight,zone;
uniform highp float light;
varying vec3 sunUV;varying vec3 localP;
uniform vec3 eye;
uniform float terrain,armor,region;
void main(){
 if(depthOnly>.5){float z=gl_FragCoord.z;gl_FragColor=vec4(floor(z*255.)/255.,fract(z*255.),0.,1.);return;}
 if(heldGun>.5&&light>1.45){
 vec2 lens=localP.xy;
 float d=length(lens);
 vec3 glass=mix(vec3(.025,.069,.117),vec3(.11,.46,.49),smoothstep(-.4,.5,lens.y));
 glass+=vec3(.29,.16,.54)*pow(max(0.,1.-abs(d-.4)*7.),3.);
 glass+=vec3(.85,.9,1.)*.73*exp(-90.*dot(lens-vec2(-.18,.21),lens-vec2(-.18,.21)));
 glass+=vec3(.21,.35,.32)*exp(-45.*abs(lens.y+.48*lens.x-.21));
 gl_FragColor=vec4(glass*(1.-smoothstep(.36,.52,d)),1.);return;
 }
 if(light<-.5){
  float r=length(localP.xz)*2.;
  gl_FragColor=vec4(.018,.027,.046,.66*(1.-smoothstep(.06,1.,r)));return;
 }
 if(light>1.9){
 vec2 cell=clamp(vec2(.5-localP.x,.5-localP.y),.001,.999);
 vec4 skin=texture2D(monsters,vec2((floor(light-1.9)+cell.x)/6.,cell.y));
 if(skin.a<.5)discard;
 float sculpt=.47+.59*smoothstep(-.03,.46,localP.z)+.19*localP.y-.2*localP.x;
 vec3 grain=panel(vec2(0.,1.),cell);
 vec3 paint=skin.rgb*sculpt*(1.+metalMapReady*(grain.r-.44)*.71);
 paint+=vec3(.17,.32,.41)*pow(1.-abs(dot(normalize(norm),normalize(eye-world))),3.);
 if(max(skin.r,skin.g)>.84)paint+=skin.rgb*.12;
 gl_FragColor=vec4(paint,1.);return;
 }
 if(terrain<-.5){
 vec3 ray=normalize(world-eye);
 float turn=region*.89+.58;
 vec3 sun=normalize(vec3(sin(turn),.39,cos(turn)));
 float arc=distance(ray,sun);
 float day=clamp(.52+.48*dot(normalize(ray.xz+vec2(.00001)),normalize(sun.xz)),0.,1.);
 vec3 horizon=zone<.5?mix(vec3(.28,.12,.28),vec3(1.,.47,.12),day):zone<1.5?mix(vec3(.32,.43,.58),vec3(.96,.91,.77),day):mix(vec3(.05,.12,.29),vec3(.65,.18,.4),day);
 vec3 upper=zone<.5?vec3(.08,.035,.12):zone<1.5?vec3(.045,.18,.33):vec3(.007,.009,.055);
 vec3 sky=mix(horizon,upper,smoothstep(.03,.87,ray.y));
 vec2 uv=ray.xz/(.24+max(0.,ray.y))*vec2(.18,.28)+region*.22;
 float vapor=texture2D(grit,uv).r*.7+texture2D(grit,uv*2.73).r*.3;
 sky=mix(sky,zone>1.5?vec3(.21,.17,.36):horizon*.56+.31,smoothstep(.48,.64,vapor)*.54);
 if(zone>1.5)sky+=step(.997,texture2D(grit,ray.xy*.47+ray.z*.13).g)*.8;
 vec3 tint=zone>1.5?vec3(.55,.84,1.):vec3(1.,.87,.56);
 sky+=tint*(.32*exp(-arc*6.)+.15*exp(-arc*17.));
 sky=mix(sky,tint,1.-smoothstep(.069,.072,arc));
 if(region==1.)sky=sky*vec3(.96,.53,.49)+vec3(.2,.023,.01)*(1.-ray.y);
 if(region==3.)sky=mix(sky,vec3(.95,.56,.28),.38);
 if(region==5.)sky=sky.gbr*vec3(.35,1.,1.)+vec3(.02,.075,.085);
 sky+=tint*.095*pow(max(0.,dot(ray,sun)),14.);
 float az=fract(.5+atan(ray.x,ray.z)/6.2831853+region*.157);
 float elevation=.67-.84*asin(clamp(ray.y,-1.,1.));
 vec3 foundry=texture2D(skyMap,vec2(az,clamp(elevation,.01,.99))).rgb;
 if(zone>.5)foundry=mix(foundry.bgr,foundry.ggg,.38)*(zone>1.5?vec3(.8,.42,1.1):vec3(.86,1.16,1.32));
 float fade=smoothstep(.0,.12,elevation)*smoothstep(.0,.045,min(az,1.-az));
 sky=mix(sky,foundry+sky*.13,skyMapReady*fade*.94);
 // Backlit atmospheric dust around the sun and a bright solar disc.
 vec3 sunColor=zone<.5?vec3(1.,.52,.18):zone<1.5?vec3(.72,.88,1.):vec3(.51,.29,.76);
 sky+=sunColor*(.18*exp(-arc*3.4)+.32*exp(-arc*14.)+.7*(1.-smoothstep(.037,.041,arc)));
 sky=mix(sky,horizon,.15*(1.-smoothstep(.0,.21,abs(ray.y))));
 gl_FragColor=vec4(sky,1.);return;
 }
 vec3 n=normalize(norm);vec2 uv=world.xz+world.y*vec2(.53,.91);
 float rough=texture2D(grit,uv*.077).r;
 float fine=texture2D(grit,uv*.86).g;
 float scratches=texture2D(grit,uv*vec2(.07,1.7)).r;
 float dist=length(world-eye);
 vec3 color=rgb*(.8+.24*rough+.15*fine);
 if(metalMapReady>.5&&light<.5){
 vec2 plane=abs(n.y)>.65?localP.xz:vec2(abs(n.x)>.65?localP.z:localP.x,-localP.y);
 if(finish>2.5&&wallMapReady>.5){
 vec2 tile=finish<3.5?vec2(0.):finish<4.5?vec2(1.,0.):finish<5.5?vec2(0.,1.):vec2(1.);
 vec3 wall=texture2D(wallMap,.5*(tile+.5+plane*.991)).rgb;
 color=wall*(.97+.22*rgb)+wall*wall*.22;
 // Inset utility bays, raised steel mullions and individual light strips.
 vec2 facade=vec2(abs(n.x)>.6?world.z:world.x,world.y);
 vec2 cell=fract(facade/vec2(3.6,3.05));
 vec2 edgeDist=min(cell,1.-cell);
 float rail=1.-smoothstep(.012,.028,min(edgeDist.x,edgeDist.y));
 color=mix(color,vec3(.095,.124,.15)+rough*.095,rail*.86);
 color*=.76+.24*smoothstep(.02,.10,min(edgeDist.x,edgeDist.y));
 float bay=step(.075,cell.x)*step(cell.x,.925)*step(.66,cell.y)*step(cell.y,.81);
 float lit=step(.36,fract(sin(dot(floor(facade/vec2(3.6,3.05)),vec2(17.13,33.71)))*735.6));
 vec3 stripColor=zone<.5?vec3(1.,.49,.11):zone<1.5?vec3(.26,.74,1.):vec3(.25,1.,.87);
 color=mix(color,vec3(.042,.067,.091)+stripColor*lit*(.38+.54*step(.745,cell.y)),bay*.9);
 color+=stripColor*lit*.16*exp(-abs(cell.y-.73)*13.);
 }else if(finish>1.5){
 vec3 cargo=panel(vec2(1.,0.),plane+.5);
 color=cargo*(.37+rgb*1.32);
 }else if(finish>.5){
 vec3 slab=panel(vec2(0.),abs(fract(world.xz/15.)*2.-1.));
 color=(color+.08)*(.32+slab*1.8);
 }else if(armor>.5||heldGun>.5){
 vec3 grain=panel(vec2(0.,1.),plane+.5);
 color=color*(.57+grain*1.15)+max(grain-.54,0.)*.24;
 }else if(terrain==0.&&abs(n.y)<.2&&world.y>.1){
 vec2 side=vec2(abs(n.x)>.65?world.z:world.x,-world.y);
 vec3 cladding=panel(vec2(1.),abs(fract(side/9.)*2.-1.));
 color*=.71+cladding*.96;
 }
 }
 if(terrain>0.5){
 float rock=texture2D(grit,uv*.028).r;
 color*=.55+.8*rock+.21*rough;
 if(terrain>1.5)color=mix(color,vec3(.81,.86,.89),smoothstep(7.,13.,world.y+rough*3.)*max(0.,n.y));
 color=mix(color,vec3(.64,.59,.56),smoothstep(21.,66.,dist)*.64);
 }else{
 vec3 v=normalize(eye-world);
 float shine=pow(max(0.,dot(n,normalize(v+normalize(vec3(-.63,.75,-.4))))),36.);
 color+=shine*(.05+.38*scratches)*vec3(.9,.92,1.);
 color+=vec3(.08,.095,.11)*pow(max(0.,1.-abs(dot(v,n))),4.);
 if(world.y>=-.01&&world.y<.05&&dist>1.45){
 float patchiness=texture2D(grit,uv*.024).r;
 color*=.52+.52*patchiness+.29*fine;
 color*=1.-.19*(1.-smoothstep(.0,.12,abs(abs(world.x)-1.46)));
 }
 }
 if((armor>.5||heldGun>.5)&&light<.5){
 vec2 p=localP.xy+localP.z*vec2(.41,.67);
 float patina=texture2D(grit,p*.46).r;
 float speck=texture2D(grit,p*.93).g;
 float cutline=abs(fract((localP.y+localP.x*.12)*3.2)-.5);
 color*=.78+.35*patina+.13*speck;
 color*=.80+.2*smoothstep(.006,.023,cutline);
 color+=vec3(.18,.18,.17)*smoothstep(.63,.74,patina)*speck;
 color+=vec3(.09,.095,.105)*smoothstep(.74,.96,speck);
 }
 float shade=0.;
 if(heldGun<.5&&terrain<.5&&abs(n.y)>.13&&max(abs(sunUV.x-.5),abs(sunUV.y-.5))<.495){
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
 vec2 d=texture2D(shadowTex,sunUV.xy+vec2(float(i),float(j))*.00055).rg;
 shade+=step(d.r+d.g/255.+.00125+.002*(1.-abs(n.y)),sunUV.z)/9.;}
 }
 if(light<.5){
 color*=mix(vec3(1.16,1.06,.94),vec3(.56,.64,.78),shade);
 if(zone>1.5)color*=vec3(.57,.69,.97);else if(zone>.5)color*=vec3(.87,.98,1.08);
 color+=fireLight*vec3(.84,.40,.12)/(1.+dist*dist*.4);
 color*=.88+.19*rough;
 }else color*=1.32;
 vec3 V=normalize(eye-world);
 vec3 neon=region<1.5?vec3(1.,.35,.09):region<2.5?vec3(.16,.84,1.):region<3.5?vec3(1.,.74,.32):region<4.5?vec3(1.,.12,.56):vec3(.08,1.,.78);
 if(light<.5){
 float edge=pow(1.-clamp(abs(dot(n,V)),0.,1.),3.);
 vec3 halfVec=normalize(V+normalize(vec3(.4,.72,.35)));
 float shine=pow(max(0.,dot(n,halfVec)),24.);
 if(armor>.5||heldGun>.5){
 vec3 R=reflect(-V,n);
 float band=pow(max(0.,1.-abs(R.y-.19)),14.);
 color+=edge*vec3(.18,.31,.4)+shine*.28;
 color+=neon*band*(.09+.24*rough)+vec3(.15,.22,.28)*smoothstep(.68,.94,R.y);
 color*=.8+.2*smoothstep(-.85,.25,n.y);
 }
 if(world.y<.1&&n.y>.7&&heldGun<.5){
 float stripes=abs(abs(world.x)-3.3);
 color+=neon*(.24/(1.+stripes*stripes*3.))*(.4+rough);
 color+=edge*neon*.16+shine*.18;
 // Broken sky reflections on wet concrete and spill from the furnace trenches.
 vec3 reflected=reflect(-V,n);
 float water=smoothstep(.42,.63,texture2D(grit,world.xz*.046).r+.085*fine);
 vec2 suv=vec2(fract(.5+atan(reflected.x,reflected.z)/6.2831853+region*.157),.67-.84*asin(clamp(reflected.y,0.,1.)));
 vec3 reflection=texture2D(skyMap,suv+.016*(fine-.5),2.).rgb;
 color=mix(color,reflection*(zone<.5?vec3(1.):vec3(.46,.79,1.35)),skyMapReady*water*(.12+.48*edge));
 vec2 lane=max(abs(abs(world.xz)-vec2(4.65,10.))-vec2(.47,3.45),0.);
 color+=neon*.51/(1.+dot(lane,lane)*3.2);
 }
 color+=neon*.13*max(0.,dot(n,normalize(vec3(-.48,.13,-.75))));
 }
 float fog=smoothstep(8.,42.,dist);
 color=mix(color,(zone<.5?vec3(.86,.26,.09):zone>1.5?vec3(.52,.12,.42):vec3(.15,.56,.62)),.31*fog);
 color=pow(max(vec3(.0),color),vec3(1.09));
 color=max(vec3(.0),(color-.32)*1.11+.32);
 color=mix(vec3(dot(color,vec3(.299,.587,.114))),color,1.22);
 color=max(vec3(0.),color);
 if(armor>.5||heldGun>.5){
 float dither=mod(floor(gl_FragCoord.x/2.)+floor(gl_FragCoord.y/2.),2.);
 if(light<.5){
 vec3 refl=reflect(-V,n);
 float bevel=pow(1.-clamp(dot(n,V),0.,1.),3.);
 float strip=pow(max(0.,1.-abs(refl.y-.38)),16.);
 vec2 brush=localP.xz+vec2(localP.y*.27,localP.y*.65);
 float scuff=texture2D(grit,brush*vec2(.49,3.7)).g;
 float wear=smoothstep(.43,.5,max(abs(localP.x),abs(localP.y)));
 color=mix(color,vec3(.52,.56,.57),wear*smoothstep(.64,.94,scuff)*.38);
 color+=vec3(.61,.72,.85)*strip*(.07+.16*scuff);
 color+=vec3(.23,.145,.072)*clamp(bevel,0.,1.)*max(0.,refl.x);
 // Anisotropic brushed highlights and fine machined scoring.
 vec3 brushed=texture2D(grit,brush*vec2(2.7,18.)).rgb;
 float grooves=smoothstep(.42,.76,brushed.g);
 float sheen=pow(max(0.,1.-abs(refl.y+.16+(grooves-.5)*.085)),22.);
 color*=.86+.17*scuff+.095*grooves;
 color+=vec3(.29,.39,.52)*sheen*(.19+.46*grooves);
 color+=vec3(.34,.17,.055)*pow(max(0.,dot(refl,normalize(vec3(-.72,.48,.25)))),26.);
 if(heldGun>.5)color+=bevel*vec3(.075,.13,.17);
 }
 color+=.007*(dither-.5);
 if(heldGun>.5&&light<.5){
 color*=vec3(.74,.8,.88);
 color=mix(color,vec3(dot(color,vec3(.27,.6,.13))),.16);
 color+=fireLight*vec3(.52,.27,.11)*smoothstep(.45,1.55,world.z);
 }
 }
 if(flare.w>0.&&heldGun<.5){
 vec3 delta=flare.xyz-world;
 float falloff=1./(1.+.43*dot(delta,delta));
 color+=vec3(1.,.37,.075)*flare.w*falloff*(.27+max(0.,dot(n,normalize(delta))));
 }
 // Short-range light pools follow the two closest rounds.
 if(heldGun<.5&&light<.5){
  for(int i=0;i<2;i++){
   vec3 L=plasma[i].xyz-world;
   float r2=dot(L,L);
   float fall=pow(max(0.,1.-r2*.047),2.)/(1.+r2*.38);
   vec3 tint=plasma[i].w>1.5?vec3(.97,.08,.61):vec3(1.,.29,.04);
   color+=tint*step(.5,plasma[i].w)*fall*(.12+.78*max(dot(n,L*inversesqrt(.01+r2)),0.));
  }
 }
 // Separate metal silhouettes from the background with a cool sky rim.
 if(light<.5&&armor>.5){
  float rim=pow(1.-clamp(abs(dot(n,V)),0.,1.),2.);
  color+=rim*mix(vec3(.13,.29,.41),neon,.28)*(.52+.48*n.y);
 }
 if(heldGun<.5){
  vec3 haze=mix(vec3(.52,.36,.29),vec3(.22,.39,.55),smoothstep(.4,1.,zone));
  float fog=smoothstep(9.,58.,dist)*(.24+.12*clamp(1.-world.y*.12,0.,1.));
  color=mix(color,haze,fog);
 }
 // Soft shoulder preserves detail in hot highlights.
 vec3 peak=max(color-.72,vec3(0.));
 color=min(color,vec3(.72))+.28*peak/(.28+peak);
 gl_FragColor=vec4(color,1.);
}`)
g.linkProgram(pg);g.useProgram(pg);g.enable(g.DEPTH_TEST)
const region=g.getUniformLocation(pg,'region'),armor=g.getUniformLocation(pg,'armor'),terrain=g.getUniformLocation(pg,'terrain')
let tex=g.createTexture();g.bindTexture(g.TEXTURE_2D,tex)
let pix=new Uint8Array(512*512*4)
for(let i=0;i<pix.length;i+=4){pix[i]=128;pix[i+1]=rand()*255;pix[i+3]=255}
for(let size of [8,16,32,64,128,256,512]){
 let noise=Float32Array.from({length:size*size},()=>rand()-.5),sample=(i,j)=>noise[(i%size)+(j%size)*size]
 for(let y=0;y<512;y++)for(let x=0;x<512;x++){
 let X=x*size/512,Y=y*size/512,i=X|0,j=Y|0,u=X-i,v=Y-j,k=4*(y*512+x)
 let f=(1-v)*((1-u)*sample(i,j)+u*sample(i+1,j))+v*((1-u)*sample(i,j+1)+u*sample(i+1,j+1))
 pix[k]=clamp(pix[k]+f*120*(8/size)**.31,0,255)
 }}
g.texImage2D(g.TEXTURE_2D,0,g.RGBA,512,512,0,g.RGBA,g.UNSIGNED_BYTE,pix);g.generateMipmap(g.TEXTURE_2D)

const depthLoc=g.getUniformLocation(pg,'depthOnly'),heldLoc=g.getUniformLocation(pg,'heldGun'),flareLoc=g.getUniformLocation(pg,'fireLight'),zoneLoc=g.getUniformLocation(pg,'zone')
const shadowMap=g.createFramebuffer(),shadowDepth=g.createRenderbuffer(),sm=g.createTexture(),size=2048
g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,sm)
g.texImage2D(g.TEXTURE_2D,0,g.RGBA,size,size,0,g.RGBA,g.UNSIGNED_BYTE,null)
for(let k of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,k,g.NEAREST)
g.bindFramebuffer(g.FRAMEBUFFER,shadowMap);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,sm,0)
g.bindRenderbuffer(g.RENDERBUFFER,shadowDepth);g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT16,size,size)
g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,shadowDepth)
g.bindFramebuffer(g.FRAMEBUFFER,null);g.uniform1i(g.getUniformLocation(pg,'shadowTex'),1);g.activeTexture(g.TEXTURE0)
let data=[]
for(let i=0;i<3;i++)for(let s of [-1,1])for(let [a,b] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){let p=[0,0,0],n=p.slice();n[i]=s;p[i]=s/2;p[(i+1)%3]=a/2;p[(i+2)%3]=b/2;data.push(...p,...n)}
function vertex(a,b){let n=[C(a)*C(b),S(b),S(a)*C(b)];data.push(...n.map(t=>t*.5),...n)}
for(let i=0;i<18;i++)for(let j=0;j<12;j++)for(let [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]])vertex((i+u)*Math.PI/9,(j+v-6)*Math.PI/12)
const sphereCount=data.length/6-36
for(let i=0;i<9;i++){let a=i*6.283/9,b=(i+1)*6.283/9
for(let p of [[C(a)*.5,-.5,S(a)*.5],[C(b)*.5,-.5,S(b)*.5],[.08,.5,0]])data.push(...p,C(a)*.88,.46,S(a)*.88)}
let tube=data.length/6
for(let i=0;i<20;i++){
 let a=i*Math.PI/10,b=(i+1)*Math.PI/10
 for(let [t,z] of [[a,-1],[a,1],[b,1],[a,-1],[b,1],[b,-1]])data.push(C(t)/2,S(t)/2,z/2,C(t),S(t),0)
 for(let z of [-1,1])for(let t of [a,b,null])data.push(t===null?0:C(t)/2,t===null?0:S(t)/2,z/2,0,0,z)
}
const hull=data.length/6
function facet(a,b,c){
 let u=b.map((v,i)=>v-a[i]),v=c.map((x,i)=>x-a[i])
 let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],m=H(...n)||1
 for(let p of [a,b,c])data.push(...p,...n.map(t=>t/m))
}
function hullRing(i,j){
 let [y,w,d,z]=[[-.5,.64,.67,.07],[-.32,.93,.92,.05],[.23,1,1,0],[.44,.83,.86,-.05],[.5,.48,.54,-.08]][j]
 let a=i*Math.PI/6,curve=q=>Math.sign(q)*abs(q)**.64
 return [curve(C(a))*w*.5,y,curve(S(a))*d*.5+z]
}
for(let i=0;i<12;i++){
 for(let j=0;j<4;j++){let a=hullRing(i,j),b=hullRing(i+1,j),c=hullRing(i+1,j+1),d=hullRing(i,j+1);facet(a,d,c);facet(c,b,a)}
 facet([0,.5,0],hullRing(i+1,4),hullRing(i,4));facet([0,-.5,0],hullRing(i,0),hullRing(i+1,0))
}
let rangeStart=data.length/6
function ridge(i,j){
 let a=i*2*Math.PI/250,r=32+j*1.9
 let h=1.5+5*S(a+.8)+4*S(a*8+j*.14)+3*C(a*13-j*.18)+1.7*S(a*37+j*.3)+.7*S(i*379+j*693)
 return [r*S(a),-3+Math.min(1,j*.15)*(h+6+j*.43+1.6*S(j*.8+a*8)),r*C(a)]
}
for(let i=0;i<250;i++)for(let j=0;j<25;j++){
 let a=ridge(i,j),b=ridge(i+1,j),c=ridge(i+1,j+1),d=ridge(i,j+1)
 facet(a,d,c);facet(c,b,a)
}
let rangeCount=data.length/6-rangeStart
const basisLoc=g.getUniformLocation(pg,'basis'),customLoc=g.getUniformLocation(pg,'custom')
const surfaces=[]
function surface(profile,exponent){
 let start=data.length/6
 function vertexAt(i,j){
 let t=i*Math.PI/10,[y,w,d,shift]=profile[j],curve=u=>Math.sign(u)*abs(u)**exponent
 return [w*curve(C(t)),y,d*curve(S(t))+shift]}
 function put(i,j){
 let p=vertexAt(i,j),delta=(q,r)=>q.map((n,k)=>n-r[k])
 let u=delta(vertexAt(i,min(profile.length-1,j+1)),vertexAt(i,max(0,j-1))),v=delta(vertexAt(i+1,j),vertexAt(i-1,j))
 let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=H(...n)||1
 data.push(...p,...n.map(z=>z/l))}
 for(let j=0;j<profile.length-1;j++)for(let i=0;i<20;i++){put(i,j);put(i,j+1);put(i+1,j);put(i+1,j);put(i,j+1);put(i+1,j+1)}
 surfaces.push([start,data.length/6-start])
}
surface([[-.5,.001,.001,0],[-.47,.29,.31,0],[-.32,.33,.37,0],[.05,.44,.44,.02],[.27,.5,.49,.01],[.42,.46,.43,-.03],[.49,.31,.28,-.05],[.5,.001,.001,0]],.78)
surface([[-.5,.001,.001,.06],[-.46,.28,.31,.12],[-.28,.42,.47,.06],[.045,.5,.5,0],[.2,.48,.49,-.03],[.35,.39,.427,-.04],[.46,.25,.29,-.03],[.5,.001,.001,0]],.92)
surface([[-.5,.001,.001,0],[-.445,.18,.27,.01],[-.30,.34,.43,.04],[.09,.46,.49,.03],[.25,.5,.48,-.015],[.44,.38,.36,-.05],[.5,.001,.001,0]],.66)
// Rounded plate, piston and turned longitudinal barrels with machined lips.
surface([[-.5,.001,.001,0],[-.499,.38,.4,0],[-.48,.46,.46,0],[-.39,.499,.5,0],[.29,.5,.5,0],[.42,.47,.48,0],[.49,.4,.42,0],[.5,.001,.001,0]],.38)
surface([[-.5,.001,.001,0],[-.499,.46,.46,0],[-.46,.5,.5,0],[.46,.5,.5,0],[.499,.46,.46,0],[.5,.001,.001,0]],1)
function longitudinal(profile,exponent){
 let idx=data.length
 surface(profile.map(([z,w,d=w,offset=0])=>[z,w,d,-offset]),exponent)
 for(let k=idx;k<data.length;k+=3){
 let vertical=data[k+1];data[k+1]=-data[k+2];data[k+2]=vertical
 }
}
longitudinal([[-.5,.001],[-.499,.43],[-.47,.49],[-.41,.5],[.41,.5],[.47,.49],[.499,.43],[.5,.001]],1)
longitudinal([[-.5,.001],[-.497,.36,.37],[-.46,.465,.446],[-.38,.495,.477],[-.23,.5,.5],[.24,.49,.49],[.42,.456,.47,.01],[.495,.39,.4,.04],[.5,.001]],.42)
longitudinal([[-.5,.001],[-.49,.39],[-.44,.5],[-.33,.5],[-.26,.44],[.12,.4],[.32,.48],[.46,.48],[.49,.435],[.5,.001]],1)
// Hollow rolled edges for optics and barrel collars.
function rimMesh(radius){
 let start=data.length/6
 function put(i,j){
 let a=i*Math.PI/20,b=j*Math.PI/6,r=.5-radius+radius*C(b)
 data.push(r*C(a),r*S(a),.5*S(b),C(a)*C(b),S(a)*C(b),2*radius*S(b))
 }
 for(let i=0;i<40;i++)for(let j=0;j<12;j++){
 put(i,j);put(i+1,j);put(i,j+1);put(i+1,j);put(i+1,j+1);put(i,j+1)
 }
 surfaces.push([start,data.length/6-start])
}
rimMesh(.066);rimMesh(.026)
// 16: swept brow. 17: flared pauldrons. 18: stepped receiver with a fluted spine.
surface([[-.5,.01,.01,.17],[-.43,.29,.32,.15],[-.22,.49,.49,.08],[.03,.5,.5,.07],[.18,.46,.47,.04],[.41,.32,.36,-.09],[.5,.04,.08,-.18]],.52)
surface([[-.5,.01,.01,0],[-.46,.44,.36,0],[-.41,.49,.46,0],[-.28,.475,.42,0],[-.22,.5,.49,0],[.17,.44,.48,-.02],[.43,.31,.36,-.04],[.5,.08,.09,-.1]],.57)
longitudinal([[-.5,.002],[-.496,.349,.366],[-.47,.435,.448],[-.38,.5,.5],[-.34,.47,.475],[.13,.47,.48],[.16,.5,.5],[.21,.5,.5],[.44,.4,.42],[.5,.001]],.31)
function bone(p,q,w,d,col,mesh=6,lit=0){
 let [i,j,k]=q.map((t,e)=>t-p[e]),len=H(i,j,k)||.001,f=H(i,k)
 i/=len;j/=len;k/=len
 let u=f>.00001?k*len/f:1,v=f>.00001?-i*len/f:0
 g.uniformMatrix3fv(basisLoc,false,[u,0,v,i,j,k,-v*j,v*i-u*k,u*j]);g.uniform1f(customLoc,1)
 box((p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2,w,len,d,col,0,lit,mesh)
 g.uniform1f(customLoc,0)
}
const geometry=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,geometry);g.bufferData(g.ARRAY_BUFFER,new Float32Array(data),g.STATIC_DRAW)
for(let [i,k] of ['a','n'].entries()){let l=g.getAttribLocation(pg,k);g.enableVertexAttribArray(l);g.vertexAttribPointer(l,3,g.FLOAT,false,24,i*12)}
let u={};for(let k of 'pos dim eye col cam rot aspect light fov'.split(' '))u[k]=g.getUniformLocation(pg,k)
function box(x,y,z,w,h,d,color,r=0,l=0,mesh=0){g.uniform3f(u.pos,x,y,z);g.uniform3f(u.dim,w,h,d);g.uniform3f(u.col,(color>>16)/255,(color>>8&255)/255,(color&255)/255);g.uniform2f(u.rot,C(r),S(r));g.uniform1f(u.light,l);if(mesh>=6){g.drawArrays(g.TRIANGLES,...surfaces[mesh-6]);return}g.drawArrays(g.TRIANGLES,mesh===5?rangeStart:mesh===4?hull:mesh===3?tube:mesh===2?36+sphereCount:mesh?36:0,mesh===5?rangeCount:mesh===4?rangeStart-hull:mesh===3?240:mesh===2?27:mesh?sphereCount:36)}
// Six indexed-colour face plates with hand-drawn half profiles.
function monsterAtlas(){
 const patterns=[
 ['......kk','....kkrr','...krrro','..krooob','.kroobbo','.kbogggg','kroggkkk','kbgkkrkk','kggkfyrr','kgrkkfyf','krbggkkk','.kbbgggk','.krkwdbg','..kkdddk','..kbkwkw','...kkwkw','....kdkd','.....kkk'],
 ['....kggg','...kgbgg','..kgbbbg','.kggbbkk','kbbgkkrr','kbgkrooo','kgkrooyw','kgkboyww','kgkroyww','kbgkrooo','kbbgkkrr','.kkggkkk','..krkggb','..kkwkdk','...kwkwk','....kkwk','.....kkk','........'],
 ['....kwwg','...kwbgg','..kwggkk','.kwgkkrr','kwgkrrro','kwgkroog','kwgkrogg','kwgkryyy','kwgkryyy','kwgkrogg','kwgkroog','kwgkrrro','.kwgkkrr','..kwggkk','...kwbgg','....kwwg','.....kkk','........'],
 ['.kk.....','.kwk....','.kdwk.kk','..kwdkrr','..kdwroo','...krrbo','..krbbbk','.krkkrrk','.kbkyyyf','.krrkkky','krggbbkk','kbrgggkk','krkkgggb','.kwkkrrr','.kwkwkkk','..dkwkwk','....kdkd','.....kkk'],
 ['.....kkk','...kgggg','..kgrrro','.kgrrorg','.kbrbgkk','kbrbgkkk','kbbgkroo','kgrkoyww','kgrkkoyw','kbbggkkk','.kbrggkk','.kgrrggb','..kgrgbk','..kkgkgk','...kgkgk','....kgkg','.....kkk','........'],
 ['....kkkk','...kwggg','..kwwggg','.kwggggg','kwgggbbb','kwggkkkk','kggkkrro','kggkroff','kbgkkkfy','kbggggkk','krbkwggk','.kwkkgbk','.kgkwkkk','.kkkwkwk','..kwdkwk','..kdkkwk','...kgggg','....kkkk']]
 const hues=[['#8d0e11','#fc4313','#fff03a'],['#a4130a','#ff4a10','#ffcc14'],['#11654c','#21fb85','#b5ffdf'],['#9a120d','#ed440f','#ff9e12'],['#671c95','#dd42ff','#ff9bfc'],['#b0100a','#f75b14','#ffce36']]
 let art=document.createElement('canvas');art.width=192;art.height=36;let d=art.getContext('2d')
 d.scale(2,2);patterns.forEach((rows,i)=>{
 const [r,o,y]=hues[i],pal={k:'#110b11',w:'#ffe3a3',b:'#482633',g:i===2?'#a9bda6':i===5?'#af916b':'#856258',d:'#b59666',f:'#fffba1',r,o,y}
 rows.forEach((row,h)=>[...row].forEach((letter,j)=>{
 if(letter=='.')return
 d.fillStyle=pal[letter];d.fillRect(i*16+j,h,1,1);d.fillRect(i*16+15-j,h,1,1)
 }))
 })
 d.setTransform(1,0,0,1,0,0)
 for(let id=0;id<6;id++){
 let lens=['#ff270a','#ff610c','#00ff9a','#ff3916','#e844ff','#ff2315'][id],rim=['#74808d','#916455','#6aa5a4','#686672','#78728b','#926242'][id]
 function fill(c,x,y,w,h){d.fillStyle=c;d.fillRect(id*32+x,y,w,h)}
 function both(c,x,y,w,h){fill(c,x,y,w,h);fill(c,32-x-w,y,w,h)}
 for(let k=0;k<4;k++){
 both('#0c111c',5+k*2,7-k,3,4);both(rim,5+k*2,7-k,2,2)
 both('#c9d2d8',7+k*2,6-k,1,1)
 }
 if(id===1||id===2||id===4){
 for(let k=0;k<5;k++){both('#141424',1+k,11-k,4,2);both(rim,2+k,11-k,3,1)}
 for(let j=0;j<7;j++){let ww=7-j%2;fill('#230f19',16-ww,11+j*2,2*ww,2)}
 fill(lens,12,13,8,10);fill(lens,10,15,12,6);fill('#fff3bb',13,15,6,5);fill('#fff',14,14,3,3)
 both('#535361',4,25,3,3)
 }else{
 both('#10131a',4,12,12,8)
 for(let k=0;k<5;k++){
 both(rim,4+k*2,9+k,3,3);both('#dbd4bb',5+k*2,9+k,2,1)
 both(lens,5+k*2,13+k,2,3);both('#fff8c2',6+k*2,14+k,1,1)
 }
 both('#303744',3,20,6,4);both('#a3aab2',4,20,4,1)
 both('#151321',8,23,8,8)
 for(let k=0;k<4;k++){both('#858895',8+k*2,24+k%2,1,6);both(lens,9+k*2,26,1,2)}
 if(id===5){both('#dfa447',4,22,3,10);both('#ffdf9e',5,23,1,7)}
 }
 }
 g.activeTexture(g.TEXTURE2);g.bindTexture(g.TEXTURE_2D,g.createTexture())
 g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,art)
 for(let a of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,a,g.CLAMP_TO_EDGE)
 for(let a of [g.TEXTURE_MAG_FILTER,g.TEXTURE_MIN_FILTER])g.texParameteri(g.TEXTURE_2D,a,g.NEAREST)
 g.uniform1i(g.getUniformLocation(pg,'monsters'),2);g.activeTexture(g.TEXTURE0)
}
monsterAtlas()
const impactLoc=g.getUniformLocation(pg,'flare')
const plasmaLoc=g.getUniformLocation(pg,'plasma[0]'),lightData=new Float32Array(8)
function projectileLights(){
 let first,second,d1=400,d2=400
 if(playing)for(const q of shots){
  const d=(q.x-x)**2+(q.z-z)**2
  if(d<d1){second=first;d2=d1;first=q;d1=d}
  else if(d<d2){second=q;d2=d}
 }
 lightData.fill(0)
 for(let i=0;i<2;i++){
  const q=i?second:first
  if(q){lightData[4*i]=q.x;lightData[4*i+1]=q.y;lightData[4*i+2]=q.z;lightData[4*i+3]=q.heavy?2:1}
 }
 g.uniform4fv(plasmaLoc,lightData)
}
const finish=g.getUniformLocation(pg,'finish')
function sceneArt(unit,name,src,h){
 const tex=g.createTexture(),image=new Image()
 function bind(){g.activeTexture(g.TEXTURE0+unit);g.bindTexture(g.TEXTURE_2D,tex)}
 bind()
 g.uniform1i(g.getUniformLocation(pg,name),unit)
 g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array([128,128,128,255]))
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR)
 g.activeTexture(g.TEXTURE0)
 image.onload=()=>{
  const canvas=document.createElement('canvas')
  canvas.width=2048;canvas.height=h
  canvas.getContext('2d').drawImage(image,0,0,2048,h)
  bind()
  g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,canvas)
  g.generateMipmap(g.TEXTURE_2D)
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR)
  g.uniform1f(g.getUniformLocation(pg,name+'Ready'),1)
  g.activeTexture(g.TEXTURE0)
 }
 image.src='data:image/png;base64,'+src
}
sceneArt(5,'wallMap','__facades__',2048)
sceneArt(3,'metalMap','__materials__',2048)
sceneArt(4,'skyMap','__horizon__',1024)
let W,Y,detail=true
$('quality').onclick=()=>{detail=!detail;$('quality').textContent=detail?'DETAIL • HIGH':'DETAIL • FAST';onresize()}
onresize=()=>{W=hud.width=innerWidth;Y=hud.height=innerHeight;let f=detail?min(2560/W,max(1,devicePixelRatio)):min(1,1440/W);cv.width=W*f;cv.height=Y*f;g.viewport(0,0,cv.width,cv.height);g.uniform1f(u.aspect,W/Y)}
onresize()
let keys={},playing=false,paused=false,fire=false,ac,tm=0,x,z,yaw,pitch,hp,wave,kills,bots,shots,cd,dash,ammo,reload,gun,red,hit,flash,delay,notice
const cover=[[-6,-6],[6,-6],[-6,6],[6,6],[0,1],[-11,0],[11,0]],cap=mag.slice()
function tone(freq,len=.1,end=55,type='sawtooth'){if(!ac)return;let o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(end,ac.currentTime+len);a.gain.value=.055;a.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+len);o.connect(a).connect(ac.destination);o.start();o.stop(ac.currentTime+len)}
// Volatile casings stay on the same cover until spent. The solid frame survives.
function fueled(i){return (i+wave)%3===0&&!build.spent?.includes(i)}
function ignite(X,y,Z){
 if(y>3.05)return
 const i=cover.findIndex(([a,b])=>abs(a-X)<1.6&&abs(b-Z)<1.6)
 if(i<0||!fueled(i))return
 ;(build.spent??=[]).push(i)
 let [a,b]=cover[i],v={x:a,y:2,z:b}
 shatter(v);sparks(X,y,Z,30);noise(.46,330,.42);note(95,.48,.18,'sawtooth',28)
 for(let k=0;k<18;k++)particles.push({x:a+1.9*S(k),z:b+1.9*C(k),y:1.7,a:6*S(k),d:6*C(k),b:rand()*6,t:.73,flame:true})
 for(let u of [...bots])if(H(u.x-a,u.y-1.5,u.z-b)<7)harm(u,12)
 if(H(x-a,eyeHeight()-1.5,z-b)<5&&dash<=2.34){
 if(hp>0)lastDamage='FUEL BLAST';hp-=14;red=.35;pulse(3);impactAngle=Math.atan2(a-x,b-z);indicator=.67
 }
 announceHit('FUEL BLAST');aside(9)
}
function launchGrenade(){
 if(!playing||build.usedGL||hp<=0)return
 build.usedGL=true
 build.grenade={x,y:eyeHeight(),z,a:30*S(yaw)*C(pitch),b:30*C(yaw)*C(pitch),rise:30*S(pitch)+2.8,t:0}
 pulse(2);note(173,.25,.16,'triangle',44);noise(.18,490,.14)
 announceHit('GRENADE OUT');aside(3)
}
function stepGrenade(dt){
 let q=build.grenade
 if(!q)return
 let n=Math.ceil(dt*250)
 for(let k=0;k<n;k++){
 let h=dt/n
 q.t+=h;q.x+=q.a*h;q.z+=q.b*h;q.rise-=14*h;q.y+=q.rise*h
 if(q.y>0&&q.t<2&&max(abs(q.x),abs(q.z))<23&&!obstruction(q.x,q.y,q.z)&&
 !bots.some(v=>H(v.x-q.x,v.y-q.y,v.z-q.z)<(v.boss?1.55:1)))continue
 build.grenade=null
 noise(.52,440,.4);note(122,.55,.22,'sawtooth',31);pulse(8)
 sparks(q.x,q.y,q.z,32)
 for(let i=0;i<30;i++)particles.push({x:q.x,y:q.y,z:q.z,a:10*S(i),d:10*C(i),b:rand()*9,t:.68,flame:true})
 ignite(q.x,q.y,q.z)
 for(let v of [...bots]){
 let d=H(v.x-q.x,v.y-q.y,v.z-q.z)
 if(d<7)harm(v,20-d*2)
 }
 break
 }
}
function blinkValid(v,a,b){
 return safeSpot(v,a,b)&&H(x-a,z-b)>4&&bots.every(u=>u===v||H(a-u.x,b-u.z)>=bodyRadius(v)+bodyRadius(u))
}
function sniperBlink(v,dt){
 if(!v.blink){
 v.blinkIn=(v.blinkIn??3.4)-dt
 if(v.blinkIn>0||v.lock||v.cd<.8)return false
 v.blinkIn=.7
 let best=-1
 for(let i=0;i<20;i++){
 let angle=i*Math.PI/10,range=v.base?2.4:4+rand()*2
 let a=v.x+S(angle)*range,b=v.z+C(angle)*range
 if(!blinkValid(v,a,b))continue
 let score=rand()-.08*abs(H(x-a,z-b)-13)
 if(score>best){best=score;v.blink={x:a,z:b,t:.68}}
 }
 if(!v.blink)return false
 note(340,.28,.035,'triangle',1300)
 }
 let p=v.blink
 p.t-=dt;v.pace=0
 if(p.t<=.34&&!p.moved){
 p.moved=true
 if(blinkValid(v,p.x,p.z)){
 sparks(v.x,v.y,v.z,9);v.x=p.x;v.z=p.z;v.stall=0;v.repath=0
 sparks(v.x,v.y,v.z,12);if(H(x-v.x,z-v.z)<17)aside(12)
 }
 }
 if(p.t<=0){v.blink=null;v.blinkIn=4.8;v.cd=max(1.1,v.cd)}
 return true
}
function mortar(v,dt){
 if(!v.strike){
 v.salvo=(v.salvo??3)-dt
 if(v.salvo<=0){
 v.strike={x,z,y:altitude,t:1.55}
 note(440,.33,.1,'triangle',1170)
 }
 return
 }
 let p=v.strike
 p.t-=dt
 if(p.t>0)return
 v.strike=null;v.salvo=v.broken?3.3:5
 sparks(p.x,p.y+.3,p.z,36);noise(.4,370,.4);shatter({x:p.x,y:p.y+.4,z:p.z})
 if(H(x-p.x,z-p.z)<3.6&&abs(altitude-p.y)<2.2&&dash<=2.34){
 if(hp>0)lastDamage='WALKER MORTAR';hp-=max(12,26-countMod(6));red=.45;pulse(3);sample(2)
 }
}
let loss=null,tape=[],recordAt=-1,lastDamage=''
function recordFrame(final=false){
 if(!final&&activeClock<recordAt)return
 recordAt=activeClock+.06
 const frame=tape.length>=51?tape.shift():document.createElement('canvas')
 const w=clamp(Math.round(288*cv.width/max(1,cv.height)),1,760)
 if(frame.width!==w||frame.height!==288){frame.width=w;frame.height=288}
 let ctx=frame.getContext('2d',{alpha:false})
 ctx.drawImage(cv,0,0,w,288);ctx.drawImage(hud,0,0,w,288)
 frame.at=activeClock;tape.push(frame)
 while(tape.length>1&&activeClock-tape[0].at>3.1)tape.shift()
}
const continueScore=5000
function canRetry(){return !build.continued&&points>=continueScore}
const radioLines=["Three down. That's a whole carpool. Who's driving now?", "Five in a row! Don't tell payroll.", "Ten kills. They've cancelled your lunch break.", "Rook, you're leaking company property.", "Low health. Walk it off. Slowly.", "Boss down! Management is hiring.", "You just flattened middle management.", "That's the last boss. Clock out, Rook."],fatalLines=["Rook, the hound brought you back. Well, most of you.", "That sniper just took your employee photo. Closed casket.", "Fuel crates are red for a reason, Rook.", "Direct mortar hit. Your desk is now a parking space.", "A drone took your job. And your head.", "The medic killed you? That's a paperwork nightmare.", "That walker just promoted you to floor tile.", "Friendly reminder. Those bullets were not friendly.", "Your performance review was brutal. So was the shrapnel."]
const asides=["Perfect reload. Finally, some transferable skills.","You're out of ammo. Try a strongly worded letter.","Nice slide. That's coming out of the cleaning budget.","Grenade out. Someone's losing their security deposit.","We call that a team building exercise. For the survivors.","New round. Same pay. Let's keep it that way.","You just voided six warranties.","A second jump? Gravity's filed a complaint."]
let asideReady=0,heard=new Set()
function aside(id){
 if(!playing||hp<=maxhp()*.25||chatter||queuedStreak||activeClock<radioUntil||activeClock<asideReady||heard.has(id))return
 heard.add(id);asideReady=activeClock+10
 dispatchLine(id+8)
}
const calls=[
 [[0,"Rook, great news. Your overtime's been approved."],[3700,'Oh. They need you alive to collect it.'],[7100,''],[8400,"That's how they get you."],[10600,'']],
 [[0,"Rook, you made employee of the month."],[3400,"Could you send us a photo with fewer holes?"],[7600,""]],
 [[0,"Good news. We recovered your body."],[3600,"Bad news. It's in three different departments."],[7800,""]],
 [[0,"Rook, your replacement's already here."],[3600,"Wow. He brought his own chair."],[7400,""]],
 [[0,"Rook, your health plan covers everything."],[3500,"Except, apparently, work."],[7700,""]],
 [[0,"Please rate your rescue team from one to five."],[3600,"Zero isn't an option, Rook."],[7950,""]]
]
const extraDeaths=["We've notified your next of kin. They asked about the dental plan.","Rook, your exit interview has been shortened considerably.","On the bright side, your uniform is now machine washable.","Your funeral is at noon. Please arrive fifteen minutes early."]
for(let line of extraDeaths)calls.push([[0,line],[5450,'']])
let callBag=[],lastCall=-1
function nextCall(){
 if(!callBag.length){
  callBag=calls.map((_,i)=>i)
  for(let i=callBag.length-1;i>0;i--){
   let j=Math.floor(rand()*(i+1))
   ;[callBag[i],callBag[j]]=[callBag[j],callBag[i]]
  }
  if(callBag[callBag.length-1]===lastCall)callBag.unshift(callBag.pop())
 }
 return lastCall=callBag.pop()
}
const fieldLines=["Oh, beautiful. They lined up like they were boarding a plane.", "Three confirmed. The fourth one's pretending to be a printer.", "I've seen this before. Next they send a guy with a bigger hat.", "That last one was two payments away from owning his legs.", "Well, there goes the office softball team.", "You got five! Hang on, I had money on four.", "Five in a row. My screen just asked if I'm a robot.", "Ten down. I think you're the boss fight now.", "Double digits, Rook. They're sending thoughts and spare parts.", "You have one good lung. Use your indoor voice.", "That red stuff? We need most of that inside you.", "Right in the core. That's where they keep the little guy.", "Oh, that was the expensive bit.", "A fuel explosion. Finally, some affordable heating.", "Rook, that reload was painful. And I only heard it.", "That was the practice magazine, right?", "They've got a sniper. Try looking less interesting.", "He teleported. Apparently the stairs are for poor people.", "You shot the medic. There goes my ride home."]
// Samples 11–18 are the original radio bank, 40+ are the new takes.
fieldLines.push("Three down. You're doing the work of two interns.")
const replies=[["Then where's my second paycheck?","I get paid by the bullet.","I'm bleeding on company time.","Dock it from my pension."],["Good. They can carry the door.","I knocked. Nobody answered.","You should see the door.","Send me a bigger one!"],["Both of them quit. I checked.","I turned them off. Skip step two.","Plug the leak with my warranty.","Relax. I kept the receipt."],["Which one gets the dental plan?","They stood very still.","Still got my good eye.","You wanted it alive?"]]
const retorts=[["Put that on my résumé.","Dear bullets, please come back.","That floor was filthy anyway.","I never got my deposit back.","I was counting the wrong holes.","Tell him to take a number."],["I can do it with my teeth.","Can I throw the gun?","That's how I mop.","That was my downstairs neighbor.","The spring bit me!","Come down here and say that!"],["I fixed it while it was running.","Have you tried printing more?","I just calibrated my knees.","That one's a factory reset.","Who installed this thing backwards?","I see the little red pixel."],["Don't sound so surprised.","One stamp. One kill.","I dropped a contact lens.","Subtle enough for you?","Delete that footage.","Finally. Someone with standards."]]
retorts.forEach((row,r)=>replies[r].push(...row))
function replySample(r,k){return r>=4?180+(r-4)*30+k:k<4?60+r*4+k:76+r*6+k-4}
function replyIndex(clip){
 if(clip>=28&&clip<=31)return clip-24
 if(clip===54||clip===55)return 8
 if(clip===56)return 9
 if(clip===59)return 0
 if([11,12,40,41,42,43,44,45,46,47,48].includes(clip))return 1
 if([14,15,49,50].includes(clip))return 2
 if([34,52,53].includes(clip))return 3
 return -1
}
const taunts=[["Punch out, asshole.","Another shift covered.","That's your two weeks.","Keep the change, tin can.","Some assembly required.","You picked the wrong union.","Hope you kept the box.","Take five. Take forever.","That's a whole damn department.","Now we're short staffed.","Anybody else want overtime?","I'm taking both breaks.","Bad dog. Worse engineering.","Grounded, you flying toaster.","Nice scope. Shame about the head.","Heal that, smartass.","Management can kiss my ass.","Put that on my timesheet.","I'm too old for this shit.","That better count as sick leave."],["Knock knock, dickhead!","Found the soft bit!","Ha! Do that again!","You dropped your face!","That's my good side!","Get up! I'm still mad!","Cleanup on every aisle!","I love this job!","Line up, you beautiful idiots!","Is that all you've got?","I can do this all night!","Who's next? Both of you?","Fetch your teeth!","Get down here, you flying prick!","How's the view down there?","Medic! Oh, wait.","Big bastard fell hard!","I want his parking space!","Oh, now it's personal!","You chipped my tooth!"],["I found the off switch.","Oh good, spare parts.","That's out of warranty.","Your fan was rattling.","I'm keeping that motherboard.","Nice welds. Terrible aim.","That fixed the squeak.","Straight into the recycling.","Bulk uninstall complete.","I love a clean workshop.","There goes the server budget.","So much for redundancy.","Who put teeth on a vacuum?","Your flight trial just expired.","I'll take that lens.","Physician, repair thyself.","Oh, that's a lot of copper.","I've got plans for that chassis.","That's my soldering arm!","Well, that voids my warranty."],["You blinked.","Send someone competent.","You were a little off.","Almost impressive.","Should've stayed in cover.","I barely had to aim.","You made that embarrassingly easy.","I was aiming for the other one.","They keep forming a line.","How considerate. A group photo.","Anybody here shoot back?","I'm running out of targets.","Sit. Stay.","Clear skies.","Second best is still dead.","That was my favorite target.","All that armor. One little gap.","I expected a longer meeting.","All right. Who touched me?","Steady. Breathe. Return the favor."]]
const specialistLines=[["They can stand behind me.","I held the door.","Still got a pulse.","Bill it to the building.","Safety first.","I'll throw the shield.","Floor's clear.","Deposit was gone anyway.","I meant to drop that.","Let him try.","Road closed.","That's a dent.","Watch the paint.","You're blocking the exit.","Denied.","I said single file.","Walk it off, champ.","Next in line.","Everybody stay behind me.","That's a traffic jam.","Three lanes. No waiting.","Crowd control.","No pets allowed.","Flight canceled.","Nice shot. My turn.","Nobody's coming for you.","Big truck. Bad brakes.","I wanted that parking spot.","That one got through.","Okay. That hurt."],["Oh, okay. Everything!","Look at the sparks!","That's just a fuse.","Put it on my tab.","Still got all ten fingers!","Can I use the bad grenades?","Whee!","Worth every penny.","That was the wrong wire.","I see him. Hi!","Pop goes the circuits!","Aw, it squeaked!","That's my favorite noise.","I love a short fuse.","Whoops. Permanent.","Bits everywhere!","I call that modern art.","I barely touched it.","Look, a fireworks show!","One big happy accident!","Oh, that was gorgeous.","Can we do that again?","Bad puppy!","Look out below!","Smile for the scope!","No refunds, doc.","Did you see that blast?","I found the big red button!","Hey! I'm working here!","Ow! That's my good hand!"]]
for(const row of specialistLines){replies.push(row.slice(0,10));taunts.push(row.slice(10))}
for(let i=4;i<6;i++){career.lines[i]??=[];career.replies[i]??=[]}
let barkAfter=0
function chooseTaunt(rig,kind){
 const recent=career.lines[rig],specific={hound:12,drone:13,sniper:14,medic:15}[kind]
 const range=(n,k)=>Array.from({length:k},(_,i)=>i+n)
 let choices=kind==='pain'?[18,19]:kind==='boss'?[16,17]:kind==='chain'?range(8,4):specific!==undefined?[specific]:[]
 choices=choices.filter(i=>!recent.includes(i))
 if(!choices.length&&kind!=='pain'&&kind!=='boss')choices=range(0,12).filter(i=>!recent.includes(i)&&(i<8||kind==='chain'))
 if(!choices.length&&kind!=='pain'&&kind!=='boss')choices=range(0,8).sort((a,b)=>recent.lastIndexOf(a)-recent.lastIndexOf(b)).slice(0,1)
 if(!choices.length)return -1
 const k=choices[Math.floor(rand()*choices.length)]
 recent.push(k);if(recent.length>10)recent.shift()
 return k
}
function taunt(kind){
 if(!playing||paused||chatter||queuedStreak||hp<=0||activeClock<radioUntil||activeClock<barkAfter)return
 const rig=roleId(),k=chooseTaunt(rig,kind)
 if(k<0)return
 const clip=rig>=4?190+(rig-4)*30+k:100+rig*20+k,duration=clips[clip]?.duration||2.5
 const call=chatter={id:22,reply:true,voice:muted?null:sample(clip,.92),clip}
 const el=$('comms')
 el.dataset.reply=className();el.style.setProperty('--speaker',classInfo(rig)[6])
 el.textContent=taunts[rig][k];el.hidden=false
 radioUntil=activeClock+duration+.12;barkAfter=activeClock+6+rand()*3
 setTimeout(()=>{if(chatter===call)silenceRadio()},duration*1000)
}
let lastReply=-1,replyAfter=0
const radioPools={
 0:[11,40,41,42,43,44,59],1:[12,45,46],2:[13,47,48],3:[14,15,49,50],
 16:[51,52],17:[53],18:[54,55],19:[56],20:[57],21:[58]
}
const rotations=new Map()
function pickLine(id){
 const group=id===4?3:id,pool=radioPools[group]
 let clip
 if(!pool)clip=id<8?11+id:28+id-8
 else{
  let state=rotations.get(group)
  if(!state){state={bag:[],last:-1};rotations.set(group,state)}
  if(!state.bag.length){
   state.bag=pool.slice()
   for(let i=state.bag.length-1;i>0;i--){
    const j=Math.floor(rand()*(i+1))
    ;[state.bag[i],state.bag[j]]=[state.bag[j],state.bag[i]]
   }
   if(state.bag.length>1&&state.bag.at(-1)===state.last)state.bag.unshift(state.bag.pop())
  }
  clip=state.last=state.bag.pop()
 }
 const text=clip>=40?fieldLines[clip-40]:clip>=28?asides[clip-28]:radioLines[clip-11]
 return {clip,text}
}
let queuedStreak=null,chatter=null,radioUntil=0,healthWarned=false,lastLow=3,lastFatal=-1
function silenceRadio(){
 if(chatter?.voice)chatter.voice.stop()
 chatter=null;$('comms').hidden=true;delete $('comms').dataset.reply
}
function dispatchLine(id){
 if(!playing||hp<=0)return
 if((id<5||id>=8)&&activeClock<radioUntil&&!((id===3||id===4)&&chatter?.reply)){
  if(id<=2&&(!chatter||chatter.id<3||chatter.id>=8)&&(!queuedStreak||queuedStreak.id<id))
   queuedStreak={id,until:activeClock+5.9}
  return
 }
 queuedStreak=null
 silenceRadio()
 const {clip,text}=pickLine(id)
 const voice=muted?null:sample(clip,1.22)
 const duration=clips[clip]?.duration||5.6
 chatter={id,voice,clip}
 radioUntil=activeClock+max(5.1,duration+.15)
 const call=chatter
 $('comms').classList.toggle('hr',id===12||clip===11);$('comms').textContent=text;$('comms').hidden=false
 const rig=roleId(),k=replyIndex(clip)
 setTimeout(()=>{
  if(chatter!==call)return
  if(id>=5&&id<=7){silenceRadio();radioUntil=barkAfter=0;taunt('boss');return}
  if(k<0||!playing||paused||hp<=0||roleId()!==rig||queuedStreak||
     (k!==0&&(activeClock<replyAfter||lastReply===k||career.replies[rig].includes(k))))return silenceRadio()
  career.replies[rig].push(k);if(career.replies[rig].length>3)career.replies[rig].shift()
  lastReply=k;replyAfter=activeClock+10
  const index=replySample(rig,k),seconds=clips[index]?.duration||2.6
  call.reply=true;call.voice=muted?null:sample(index,1.12)
  const el=$('comms')
  el.dataset.reply=className();el.style.setProperty('--speaker',classInfo(rig)[6])
  el.textContent=replies[rig][k]
  radioUntil=max(radioUntil,activeClock+seconds+.2)
  setTimeout(()=>{if(chatter===call)silenceRadio()},seconds*1000)
 },duration*1000+90)
}
function deathCall(source){
 let id=({HOUND:0,SNIPER:1,'FUEL BLAST':2,'WALKER MORTAR':3,DRONE:4,MEDIC:5,WALKER:6,TROOPER:7,'SHOCKWAVE':8})[source]
 if(id==null||id===lastFatal){
  let generic=nextCall();lastFatal=-1
  return [generic<6?5+generic:36+generic-6,calls[generic]]
 }
 lastFatal=id
 return [19+id,[[0,fatalLines[id]],[4900,'']]]
}
const districtBoss=['SCRAPJACK','THE FOREMAN','WHITEOUT','BONE PRESS','THE BROKER','THE DIRECTOR']
const phaseNames=['RAM  /  SIDESTEP','CROSSFIRE  /  JUMP','FROST FAN  /  DODGE','AFTERSHOCK  /  JUMP','BLINK  /  TURN','SPIRAL  /  KEEP MOVING']
// Each half visits every district. Even rounds cover all six bosses.
function districtFor(round){return [0,2,3,1,5,4,1,3,4,0,2,5][max(0,round-1)%12]}
function bossArena(){
 return build.restoredDistrict?.[0]===wave?build.restoredDistrict[1]:districtFor(wave)
}
function bossTier(){return Math.floor(bossArena()/2)}
function districtAttack(v,dt){
 const id=bossArena()
 if(id%2){if(id!==3)mortar(v,dt);if(id!==1)seismic(v,dt);bossPhase(v,dt);return}
 v.special=(v.special??2.5)-dt
 if(v.special<.85&&!v.mark){
  v.mark=[x,z];note(360,.35,.06,'triangle',920)
 }
 if(v.special>0)return
 const [a,b]=v.mark
 v.mark=null;v.special=v.broken?3.4:4.8
 if(id===0){
  const len=max(1,H(a-v.x,b-v.z))
  v.ram=[(a-v.x)/len,(b-v.z)/len,min(.85,len/21+.08)]
 }else if(id===2){
  const dir=Math.atan2(a-v.x,b-v.z)
  for(let j=-4;j<=4;j++){
   const angle=dir+j*.16,speed=v.broken?18:14
   shots.push({x:v.x,z:v.z,y:1.22,a:S(angle)*speed,b:C(angle)*speed,h:0,source:'WHITEOUT',power:12})
  }
 }else{
  sparks(v.x,2,v.z,18)
  const theta=Math.atan2(v.x-a,v.z-b)+Math.PI*.63
  v.x=a+12*S(theta);v.z=b+12*C(theta);placeEnemy(v,true)
  sparks(v.x,2,v.z,18);v.cd=.78
 }
}
// Broken-armor phase. A radial salvo, a second jump, or a rotating spiral.
function bossPhase(v,dt){
 if(!v.broken)return
 const tier=bossTier()
 v.phaseTimer=(v.phaseTimer??2)-dt
 if(v.phaseTimer>0)return
 v.phaseTimer=[4.8,5.5,.44][tier]
 if(tier===1){if(!v.ripple)v.quake=0;else v.echo=true;return}
 const count=tier===0?14:3
 v.spin=(v.spin||0)+.34
 for(let n=0;n<count;n++){
  const a=v.spin+Math.PI*2*n/count
  shots.push({source:'WALKER',power:12,x:v.x,z:v.z,y:1.14,a:12*S(a),b:12*C(a),h:0})
 }
}
function seismic(v,dt){
 if(!v.ripple){
  v.quake=(v.quake??1.7)-dt
  if(v.quake<=0){
   v.ripple={x:v.x,z:v.z,r:-9,hit:false}
   note(150,.75,.09,'triangle',570)
  }
  return
 }
 let q=v.ripple
 q.r+=dt*(bossTier()===2?12:9)
 if(!q.hit&&abs(H(x-q.x,z-q.z)-q.r)<.76&&altitude<.85&&dash<=2.34){
  if(hp>0)lastDamage='SHOCKWAVE'
  q.hit=true;hp-=max(10,19-countMod(6));pulse(3);red=.36;sample(2)
 }
 if(q.r>51){v.ripple=null;v.quake=v.echo?.12:1.7;v.echo=false}
}

function loseSignal(){
 silenceRadio()
 hp=0;draw();recordFrame(true)
 playing=paused=fire=pfire=aim=zoom=false;keys={};triggerReady=false
 document.exitPointerLock?.();guardPad();storeState(true)
 loss={time:0,index:0,duration:activeClock-tape[0].at,choice:false}
 $('blackbox').hidden=false;$('verdict').hidden=true;$('skipFilm').hidden=false
 $('fatal').textContent=lastDamage||'SYSTEM FAILURE'
 $('runStats').textContent='ROUND '+wave+'   /   WAVE '+stage+'     •     '+kills+' KILLS     •     '+points.toLocaleString()+' PTS'
 $('retryRound').hidden=!canRetry()
 $('retryInfo').textContent=build.continued?'Continue already used this run':!canRetry()?'One continue unlocks at 5,000 points':'Only continue  /  Restart round '+wave+' with your upgrades and '+(build.start?.points||0).toLocaleString()+' pts'
 if(!muted){noise(.28,650,.15);note(240,.8,.15,'triangle',32)}
 playTape(0)
 const scene=loss
 const [call,subtitles]=deathCall(lastDamage)
 $('transmission').dataset.sender=call===36?'HR':'DISPATCH'
 $('transmission').textContent=''
 for(const [delay,line] of subtitles)setTimeout(()=>{
 if(loss!==scene)return
 if(!delay&&!muted)scene.radio=sample(call,1)
 $('transmission').textContent=line?$('transmission').dataset.sender+'   //   '+line:''
 },delay+520)
}
function playTape(dt){
 if(loss.choice||document.hidden)return
 let d=loss.duration
 loss.time+=dt
 let elapsed=max(0,loss.time-.25),cut=max(0,d-.72)
 let t=elapsed<cut?elapsed:cut+(elapsed-cut)*.48
 while(loss.index+1<tape.length&&tape[loss.index+1].at<=tape[0].at+t)loss.index++
 let f=tape[loss.index],screen=$('film')
 if(screen.width!==f.width||screen.height!==f.height){screen.width=f.width;screen.height=f.height}
 if(loss.shown!==loss.index){screen.getContext('2d').drawImage(f,0,0);loss.shown=loss.index}
 $('timecode').textContent='T − '+max(0,d-t).toFixed(2)+' s'
 $('filmBar').style.width=100*min(1,t/max(.01,d))+'%'
 $('skipFilm').textContent=label('✕  /  ENTER    SKIP')
 if(t>d+.25)showLoss()
}
function showLoss(){
 if(!loss||loss.choice)return
 const final=tape[tape.length-1]
 $('film').getContext('2d').drawImage(final,0,0)
 $('filmBar').style.width='100%';$('timecode').textContent='T − 0.00 s'
 tape=[]
 loss.choice=true;loss.ready=performance.now()+420;loss.time=0;guardPad();navHeld=false
 $('skipFilm').hidden=true;$('verdict').hidden=false
 markLoss(0)
 if(!muted){
 note(110,1.7,.18,'triangle',55);note(165,1.5,.09,'sine',82)
 for(let [delay,hz] of [[120,659],[360,493],[690,294]])setTimeout(()=>{
 if(loss?.choice&&!muted)note(hz,.57,.025,'triangle',hz*.98)
 },delay)
 }
}
function markLoss(i){
 if(!canRetry())i=1
 loss.selected=i
 $('retryRound').classList.toggle('chosen',i===0)
 $('endRun').classList.toggle('chosen',i===1)
 $('lossHint').textContent=label((canRetry()?'◀  ▶   CHOOSE     /     ':'')+'✕  OR  ENTER   CONFIRM')
}
function lossPad(tap,b,axis){
 if(!loss.choice){if(tap(0)||tap(9))showLoss();return}
 markLoss(loss.selected)
 let dir=b[14]||b[12]||axis(0)<-.5?-1:b[15]||b[13]||axis(0)>.5?1:0
 if(dir&&!navHeld)markLoss(dir<0?0:1)
 navHeld=!!dir
 if(tap(0))finishLoss(loss.selected,false)
}
function finishLoss(i,mouse){
 if(!loss?.choice||performance.now()<loss.ready)return
 if(i===0&&!canRetry())return
 loss.radio?.stop();loss=null;tape=[];$('blackbox').hidden=true;guardPad()
 if(i===1){
 stop('SHIFT OVER');qualify();return
 }
 build.continued=true
 const start=build.start||{points:0,kills:0,hp:maxhp(),gun}
 points=start.points;kills=start.kills;hp=start.hp;gun=start.gun
 build.grenade=null;build.usedGL=false;build.spent=[];build.coil=build.turret=0;wave--
 bots=[];particles=[];beam=null;ring=cd=red=flash=hit=delay=0
 spawn();hp=start.hp;build.start=start;paused=true;deploy(mouse)
}
$('skipFilm').onclick=showLoss
$('retryRound').onclick=()=>finishLoss(0,true)
$('endRun').onclick=()=>finishLoss(1,true)
function lossKey(e){
 e.preventDefault()
 if(e.repeat)return
 if(!loss.choice){if(['Enter','Escape','Space'].includes(e.code))showLoss();return}
 if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD'].includes(e.code))markLoss(1-loss.selected)
 if(e.code==='Enter')finishLoss(loss.selected,true)
}

function spawn(){
 tape=[];recordAt=-1;lastDamage='';healthWarned=false;queuedStreak=null;radioUntil=0;lastReply=-1;replyAfter=0;silenceRadio()
turnTime=turnLock=0;altitude=rise=jumps=0;slideLeft=tapLeft=burstLeft=0;dash=0;combo=chain=bonus=evade=indicator=0;
 charge=[0,0,0,0];miss=false;combatTime=tagTime=kick=0;wave++;if(build.fuelRound!==wave){build.grenade=null;build.usedGL=false;build.spent=[];build.fuelRound=wave}stage=1;arena=bossArena();sector=Math.floor(arena/2);notice=2;hp=min(maxhp(),hp+18);ammo=cap.map((n,i)=>kit().includes(i)?n:0);reserve=supply();shots=[];reload=0
 {
x=0;z=-17.8;yaw=pitch=0;generateArena()}
 build.start={points,kills,hp,gun:kit().includes(gun)?gun:kit()[0]}
 sendWave()
}
function sendWave(){
 clockLeft=waveTime();notice=1.9;delay=0;chain=combo=0
 let elevated=false,count=2+stage+min(12,Math.floor((wave-1)*.54))
 if(wave<=5)count=max(3,count-min(3,bots.length))
 for(let i=0;i<count;i++){let a=i*6.283/count+.31*wave+stage*1.61,b=19.4*S(a),d=19.4*C(a)
 if(H(x-b,z-d)<7){b=-b;d=-d}
 let boss=stage===3&&i===0&&wave%2===0
 const district=districts[arena],roster=district.roster
 const code=roster[(i+stage*2+wave)%roster.length]
 let kind=boss?'walker':i===1?district.elite:i===2?(arena===2||arena===4?'sniper':'trooper'):({s:'sniper',h:'hound',m:'medic',t:'trooper',d:'drone'})[code]
 let scout=kind==='medic'||kind==='drone'
 let health=boss?34+wave*3:kind==='hound'?4+sector:kind==='medic'?6+sector:kind==='sniper'?9+sector*3:scout?4+sector:5+sector*2
 if(boss&&arena%2===0)health=Math.ceil(health*.78)
 if(boss&&wave===4)health=40
 const elite=!boss&&kind===district.elite&&(arena!==1||i===1)
 if(elite)health+=arena===1?2:1
 if(build.endless&&!boss)health+=Math.floor((wave-1)/12)*2
 bots.push({x:b,z:d,y:kind==="hound"?.8:1.35,r:a,boss,scout,kind,elite,h:health,full:health,cd:1.3+i*.26,hurt:0});let v=bots[bots.length-1]
 if(v.scout&&nearPlatform(b,d,1.55))v.y=7.1
 if((kind==='sniper'||kind==='trooper'&&!elevated)&&perch(v))elevated=true;else placeEnemy(v,true)}}
let hitGrace=0
function reset(){hitGrace=0;heard.clear();asideReady=0;actions=[];barkAfter=activeClock=turnTime=turnLock=0;lastShotAt=-1;intensity=combat=0;points=0;particles=[];x=0;z=-12;yaw=pitch=wave=kills=cd=dash=reload=gun=red=hit=flash=delay=0;hp=maxhp();bots=[];spawn()}
reset()
options()
function stop(label,resume=false){if(chatter?.id!==7||label!=='SECURED')silenceRadio();stepTurn(1);if(!resume)guardPad();navButton=null;if(resume)storeState();else if(playing){
 storeState(true);qualify()}
 playing=false;paused=resume;keys={};fire=aim=false;document.exitPointerLock?.();menu.style.display='flex';$('title').textContent=label;$('desc').textContent='Round '+wave+(build.endless?' / ∞':' / 12')+'  •  Wave '+stage+'/3   •   '+kills+' hostiles down   •   '+points+' points';$('start').textContent=resume?'RESUME  ❯':'REDEPLOY  ❯';options()}
$('start').onclick=()=>deploy(true);function deploy(mouse){releaseWait=0;fire=pfire=false;triggerReady=false;if(!mouse)cv.focus();if(!paused){selectEndless=false;showPanel('rig');return}storeState();paused=false;playing=true;menu.style.display='none';audioStart();if(mouse)cv.requestPointerLock()?.catch(()=>{});tone(240,.4,850,'sine')}
document.onpointerlockchange=()=>{if(!document.pointerLockElement&&playing)stop('PAUSED',true)}
onblur=()=>{if(playing)stop('PAUSED',true)}
onmousemove=e=>{if(playing&&!turnTime){yaw+=e.movementX*(aim?(gun===3?.00052:.001): .0023);pitch=clamp(pitch-e.movementY*(aim?(gun===3?.00052:.001): .0023),-1.25,1.25)}}
cv.onmousedown=e=>{if(playing&&e.button===0)fire=true};onmouseup=()=>fire=aim=false;cv.addEventListener("mousedown",e=>{if(e.button===2)aim=true})
onkeydown=e=>{if(loss)return lossKey(e);if(!playing&&e.repeat&&e.code==='Enter'){e.preventDefault();return}if(pending){e.preventDefault();if(e.key==='Enter')submitName();else if(e.key==='Backspace')erase();else if(/^[A-Za-z0-9]$/.test(e.key))addLetter(e.key.toUpperCase());return}
 if(!board.hidden&&['Escape','KeyH'].includes(e.code)){e.preventDefault();ranks();return}
 if(!board.hidden){e.preventDefault();return}if(settings){if(e.code==='Escape')settingsView(false);return}if(panel){e.preventDefault();if(e.repeat)return
 if(panel==='rig'){
  if(e.code==='Escape')setupBack()
  if(e.code==='Enter')setupSelect(cursor,true)
  if(['KeyA','ArrowLeft'].includes(e.code))setupMove(-1,0)
  if(['KeyD','ArrowRight'].includes(e.code))setupMove(1,0)
  if(['KeyW','ArrowUp'].includes(e.code))setupMove(0,-1)
  if(['KeyS','ArrowDown'].includes(e.code))setupMove(0,1)
  return
 }
 if(e.code==='ArrowLeft'||e.code==='KeyA')cycle(-1)
 if(e.code==='ArrowRight'||e.code==='KeyD')cycle(1)
 if(e.code==='Enter')choose(cursor,true)
 
 return}
 
 if(!playing){if(e.code==='KeyC'&&checkpoint&&!paused&&board.hidden)resumeRun(true);if(e.code==='KeyH'||(!board.hidden&&e.code==='Escape'))ranks();return}keys[e.code]=1;if(e.code==='KeyG'&&!e.repeat)launchGrenade();if(e.code==='KeyQ'&&!e.repeat)quickTurn();if(e.code==='KeyE'&&!e.repeat)jump();if(e.code==='Space'&&!e.repeat)dashPress();if(e.code==='Escape')stop('PAUSED',true);if(/^Digit[12]$/.test(e.code))swap(kit()[Number(e.code[5])-1]);if(e.code==='KeyR'&&!e.repeat)loadGun()}
onkeyup=e=>keys[e.code]=0
function tower(a,b,p=0){return abs(a)>21.05-p&&abs(b)>21.05-p}
function bodyRadius(v){return v.kind==="hound"?.74:v.boss?2.29:v.scout?1.53:1.4}
// Walkable roofs and one-way catwalks. Deck heights are measured from the arena floor.

function districtLayout(roll){
 const flip=roll()<.5?1:-1
 decks=districts[arena].platforms.map(([a,b,w,d,h])=>[flip*a,b,w-.3*roll(),d-.3*roll(),h])
 function add(a,b){
  if(abs(a)>20||abs(b)>20||H(a,b+17.8)<6||abs(a)<2.6&&b<3)return
  if(decks.some(([u,v,w,d])=>abs(a-u)<w/2+1.94&&abs(b-v)<d/2+1.94))return
  if(!cover.some(([u,v])=>H(a-u,b-v)<6.6))cover.push([a,b])
 }
 for(let [a,b] of layouts[arena])add(a*flip+roll()-.5,b+roll()-.5)
 for(let i=0;i<800&&cover.length<11;i++)add(roll()*40-20,roll()*40-20)
}
function generateArena(){
 navRevision++
 cover.length=0
 if(!build.seed){cover.push(...layouts[arena]);routes();return}
 let state=(build.seed+wave*48271)%2147483646+1
 const roll=()=>{state=state*16807%2147483647;return state/2147483647}
 if(build.layoutVersion===3){districtLayout(roll);return}
 routes(roll)
 if(build.layoutVersion===2){
 // Keep pairs of low launch decks and upper landings connected.
 for(let n of [0,3]){
 let [lo,hi,branch]=decks.slice(n,n+3),sign=Math.sign(lo[1])
 if(roll()<.5){lo[1]*=-1;hi[1]*=-1;branch[1]*=-1;sign*=-1}
 let gap=1.1+roll()*1.65
 lo[3]=12+roll()*5;hi[3]=8+roll()*4
 let pivot=roll()*5-2.5
 lo[1]=pivot+sign*(lo[3]/2+gap/2);hi[1]=pivot-sign*(hi[3]/2+gap/2)
 branch[1]=hi[1]+(roll()-.5)*(hi[3]-3.5)
 branch[2]=8+roll()*5;branch[0]=Math.sign(lo[0])*(18.4-branch[2]/2)
 }
 for(let n of [6,7]){decks[n][2]=9+roll()*5;decks[n][0]=Math.sign(decks[n][0])*(7+roll()*3)}
 if(roll()<.5)decks=decks.map(([a,b,w,d,h])=>[b,-a,d,w,h])
 }
 let pool=layouts[Math.floor(roll()*layouts.length)],flip=roll()<.5?-1:1,turn=roll()<.5
 let wanted=10+Math.floor(roll()*4)
 for(let k=0;k<240&&cover.length<wanted;k++){
 let [u,v]=k<pool.length?pool[k]:[roll()*30-15,roll()*30-15]
 let a=Math.round(((turn?v:u)*flip+roll()*3-1.5)*2)/2,b=Math.round(((turn?u:v)+roll()*3-1.5)*2)/2
 if(decks.some(p=>abs(a-p[0])<p[2]/2+1.92&&abs(b-p[1])<p[3]/2+1.92))continue
 if(abs(a)>15||abs(b)>15||H(a,b+17.8)<6||abs(a)<2.6&&b<3)continue
 if(cover.some(([i,j])=>H(a-i,b-j)<6.6))continue
 cover.push([a,b])
 }
}
function routes(roll){
 decks=[]
 let side=roll?(roll()<.5?-1:1):arena%2?-1:1
 for(let sign of [-1,1]){
 let edge=sign*19.8,offset=sign*side*(roll?6.9+roll()*1.1:7)
 decks.push([edge,offset,3.7,16,3.05],[edge,-offset,3.7,10,5.65],
 [sign*14.1,-offset,roll?8+roll()*5:8,3.2,5.65])
 }
 decks.push([side*(roll?7+roll()*3:7),19.65,12,3.6,3.05],[-side*(roll?7+roll()*3:7),-19.65,11,3.6,3.05])
}
function insideDeck(a,b,p){return abs(a-p[0])<=p[2]/2&&abs(b-p[1])<=p[3]/2}
function support(a,b,top){
 let floor=top>=3.05&&cover.some(([u,w])=>abs(a-u)<1.92&&abs(b-w)<1.92)?3.05:0
 for(let p of decks)if(p[4]<=top&&p[4]>floor&&abs(a-p[0])<p[2]/2+.23&&abs(b-p[1])<p[3]/2+.23)floor=p[4]
 return floor
}
function deckBody(a,b,feet){
 return decks.some(p=>feet<p[4]&&feet+1.86>p[4]-.24&&abs(a-p[0])<p[2]/2+.23&&abs(b-p[1])<p[3]/2+.23)
}
function obstruction(a,y,b){return tower(a,b)||y<3.05&&blocked(a,b)||((y>=2.81&&y<=3.05||y>=5.41&&y<=5.65)&&decks.some(p=>y>=p[4]-.24&&y<=p[4]&&insideDeck(a,b,p)))}
function lowDeck(a,b,pad){return decks.some(p=>p[4]<4&&abs(a-p[0])<p[2]/2+pad&&abs(b-p[1])<p[3]/2+pad)}
function high(v){return v.scout&&v.y>=3.95}
function perch(v){
 let spots=[]
 for(let id=0;id<decks.length;id++){
 let [a,b,w,d,h]=decks[id]
 for(let t of [-.32,0,.32]){
 let X=a+(w>d?w*t:0),Z=b+(d>w?d*t:0)
 if(H(x-X,z-Z)<8||bots.some(u=>u!==v&&H(u.x-X,u.z-Z)<3.1))continue
 spots.push({x:X,z:Z,deck:id,base:h,y:h+1.4})
 }}
 if(!spots.length)return false
 Object.assign(v,spots[Math.floor(rand()*spots.length)])
 return true
}
function safeSpot(v,a,b){
 if(v.base){let p=decks[v.deck];return !!p&&abs(a-p[0])<p[2]/2-.64&&abs(b-p[1])<p[3]/2-.64}
 if(v.scout&&v.y<6.64&&nearPlatform(a,b,1.55))return false
 if(v.boss&&lowDeck(a,b,1.45))return false
 let radius=bodyRadius(v)
 return !tower(a,b,radius)&&abs(a)<=23-radius&&abs(b)<=23-radius&&(high(v)||!cover.some(([i,j])=>{
 let dx=max(0,abs(a-i)-1.74),dz=max(0,abs(b-j)-1.74)
 return dx*dx+dz*dz<radius*radius}))
}
function placeEnemy(v,fresh){
 let valid=(a,b)=>safeSpot(v,a,b)&&H(a-x,b-z)>=(fresh?7:3)&&bots.every(u=>u===v||H(a-u.x,b-u.z)>=bodyRadius(v)+bodyRadius(u))
 if(valid(v.x,v.z))return
 let best=Infinity,spot
 for(let a=-21.5;a<=21.5;a+=.5)for(let b=-21.5;b<=21.5;b+=.5){
 let score=(a-v.x)**2+(b-v.z)**2
 if(score<best&&valid(a,b)){best=score;spot=[a,b]}
 }
 if(!spot)for(let a=-12;a<=12;a++)for(let b=-12;b<=12;b++){if(safeSpot(v,a,b)&&H(a-x,b-z)>4){let score=bots.reduce((n,u)=>u===v?n:min(n,H(a-u.x,b-u.z)),100);if(score>(spot?spot[2]:0))spot=[a,b,score]}}
 if(spot){[v.x,v.z]=spot;v.cd=max(1.25,v.cd)}
}
// One shared distance field to the player's nearest reachable cell.
let grids=new Map(),navCover,navTarget=-1,walkable=new Uint8Array(93*93),distances=new Int16Array(93*93),queue=new Int16Array(93*93)
const cellX=k=>(k%93-46)*.5,cellZ=k=>(Math.floor(k/93)-46)*.5
function paths(v){
 if(navCover!==navRevision){grids.clear();navCover=navRevision}
 let radius=bodyRadius(v),field=grids.get(radius)
 if(!field){
 field={mask:new Uint8Array(93*93),distance:new Int16Array(93*93),target:-1}
 for(let k=0;k<field.mask.length;k++)field.mask[k]=safeSpot(v,cellX(k),cellZ(k))
 grids.set(radius,field)
 }
 walkable=field.mask;distances=field.distance
 let target=Math.round(2*x)+46+93*(Math.round(2*z)+46)
 if(target===field.target)return
 field.target=target
 if(!walkable[target]){
 let best=Infinity
 for(let k=0;k<walkable.length;k++)if(walkable[k]){
 let d=(cellX(k)-x)**2+(cellZ(k)-z)**2
 if(d<best){target=k;best=d}}
 }
 distances.fill(-1);distances[target]=0;queue[0]=target
 let end=1
 for(let n=0;n<end;n++){
 let k=queue[n]
 for(let j of [k-1,k+1,k-93,k+93])if(walkable[j]&&distances[j]<0){distances[j]=distances[k]+1;queue[end++]=j}
 }
}
function clearRun(v,a,b){
 let n=Math.ceil(H(a-v.x,b-v.z)*6)
 for(let j=1;j<=n;j++)if(!safeSpot(v,v.x+(a-v.x)*j/n,v.z+(b-v.z)*j/n))return false
 return true
}
function chase(v,step,speed=8.45){
 if(H(x-v.x,z-v.z)<1.27){
 if(v.kind!=='hound'){let t=tm+v.r;moveEnemy(v,v.x+step*speed*S(t),v.z+step*speed*C(t))}
 return}
 let a=x,b=z
 if(!clearRun(v,x,z)){
 paths(v)
 let k=Math.round(v.x*2)+46+93*(Math.round(v.z*2)+46),best=Infinity
 for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
 let p=k+i+j*93
 if(!(distances[p]>=0))continue
 let cost=distances[p]+1.65*H(v.x-cellX(p),v.z-cellZ(p))
 if(cost<best&&clearRun(v,cellX(p),cellZ(p))){best=cost;a=cellX(p);b=cellZ(p)}
 }}
 let t=min(1,speed*step/max(.01,H(a-v.x,b-v.z)))
 moveEnemy(v,v.x+(a-v.x)*t,v.z+(b-v.z)*t)
}
function hunt(v,step,hidden,D){
 let a=v.leap
 if(!a&&(!v.pounced||v.cd<=.48)&&!hidden&&D>2.35&&D<7.9&&altitude<2.3){
 let t=1-.48/D,tx=v.x+(x-v.x)*t,tz=v.z+(z-v.z)*t
 if(clearRun(v,tx,tz)){
 let lift=1.57
 for(let j=0;j<=8;j++)if(lowDeck(v.x+(tx-v.x)*j/8,v.z+(tz-v.z)*j/8,.76))lift=.77
 v.pounced=true;a=v.leap={startX:v.x,startZ:v.z,tx,tz,age:-.19,span:.36+D*.033,lift}
 v.cd=0;note(154,.2,.059,'sawtooth',58)
 }}
 if(!a){chase(v,step);return}
 a.age+=step
 if(a.age<0)return
 let f=min(1,a.age/a.span)
 v.x=a.startX+(a.tx-a.startX)*f;v.z=a.startZ+(a.tz-a.startZ)*f
 v.air=4*a.lift*f*(1-f);v.y=.8+v.air
 if(f===1){v.leap=null;v.air=0;noise(.09,430,.09);v.cd=max(.54,v.cd)}
}
function nearPlatform(a,b,pad){return decks.some(p=>abs(a-p[0])<p[2]/2+pad&&abs(b-p[1])<p[3]/2+pad)}
function fly(v,dt){
 let d=max(.1,H(x-v.x,z-v.z)),climb=false,over=false
 if(nearPlatform(v.x,v.z,1.55)&&!v.flying)v.y=max(v.y,6.74)
 v.flying=true
 for(let j=0;j<=min(d,7);j+=.55){
 let a=v.x+(x-v.x)*j/d,b=v.z+(z-v.z)*j/d
 if(nearPlatform(a,b,2.05)){over=true;break}
 if(cover.some(([u,w])=>abs(a-u)<3.47&&abs(b-w)<3.47))climb=true
 }
 let goal=over||altitude>3||v.stall>.44?7.55+.61*S(tm*1.8+v.r):climb?4.58+.45*S(tm*2+v.r):3.35+1.29*S(tm*2.3+v.r)
 v.y+=clamp(goal-v.y,-4.5*dt,7.8*dt)
 return climb||over
}
function moveEnemy(v,a,b){
 if(v.scout&&v.y<6.64&&nearPlatform(a,b,1.55))return
 let edge=23-bodyRadius(v)
 a=clamp(a,-edge,edge);b=clamp(b,-edge,edge)
 if(safeSpot(v,a,v.z))v.x=a
 if(safeSpot(v,v.x,b))v.z=b
}
function blocked(a,b,p=0){return tower(a,b,p)||cover.some(([i,j])=>abs(a-i)<1.6+p&&abs(b-j)<1.6+p)}
function move(a,b){let i=clamp(x+a,-22.5,22.5),j=clamp(z+b,-22.5,22.5);if(!deckBody(i,z,altitude)&&!tower(i,z,.32)&&(altitude>=3.05||!blocked(i,z,.32)))x=i;if(!deckBody(x,j,altitude)&&!tower(x,j,.32)&&(altitude>=3.05||!blocked(x,j,.32)))z=j}
function shoot(){if(activeClock-lastShotAt>.23){action();lastShotAt=activeClock}
 if(!ammo[gun]){
 burstLeft=0
 if(reserve[gun]){loadGun();return}
 if(!dry()){
 swap(otherGun())
 return}
 aside(1);let t=nearest(true)
 if(t){beam={...t,life:.21};harm(t,3);pulse(1);note(510,.18,.09,'sawtooth',61)}
 cd=t?.8:.13;return
 }
 if(countMod(11)&&build.coil<=0){build.coil=3;ring=.45;for(let v of [...bots])if(H(x-v.x,z-v.z)<6)harm(v,3*countMod(11))}
 if(countMod(12)&&build.turret<=0){let t=nearest(true);if(t){build.turret=1;beam={...t,life:.16};harm(t,2*countMod(12));note(920,.09,.04,'sine',220)}}

 const evoHits=new Set()
 const rivet=!gun&&build.rivet,tesla=gun===2&&build.tesla
 if(!gun)burstLeft=rivet?0:burstLeft?burstLeft-1:min(2,ammo[0]-1)
 let damage=[!burstLeft&&countMod(18)?3.36:1.92,1,slideLeft&&countMod(22)?1.68:.84,11][gun]*(gun!==1&&countMod(2)?.7:1)*(charge[gun]>0?2:1)*(1+.18*countMod(0))*(build.rig===3&&(aim||zoom)?1.4:1)*(rand()<.10*countMod(3)?2:1);charge[gun]=max(0,charge[gun]-1);kick=[.32,1,.16,1.22][gun];cd=[burstLeft?.064:countMod(19)?.255:.34,.78,.045,1.32][gun]/(1+.16*countMod(1));flash=.085;ammo[gun]--;fired=rivet?5:tesla?6:gun+1
 pulse(rivet?5:tesla?6:[1,2,7,8][gun])
 sample(rivet?240:tesla?241:[0,1,3,4][gun],1,.05,.985+rand()*.03)
 if(countMod(31)&&altitude>.5&&jumps)damage*=2
 if(rivet){damage*=2.35;cd*=1.32;kick=.73}
 if(tesla){damage*=1.34;cd*=2.1;kick=.1}
 for(let i=0;i<(gun===1?12+3*countMod(2)+4*countMod(20):1+countMod(2));i++){
 let spread=throughScope()?.0007:[.005,countMod(21)&&(zoom||aim)?.121:.22,zoom||aim?.055:.123,.085][gun],pierced=new Set()
 let a=yaw+(rand()-.5)*spread,b=pitch+(rand()-.5)*spread
 for(let j=.1;j<68;j+=.15){let X=x+j*S(a)*C(b),Z=z+j*C(a)*C(b),y=eyeHeight()+j*S(b);if(obstruction(X,y,Z)){ignite(X,y,Z);if(i<2)sparks(X,y,Z,6);break}
 let v=bots.find(v=>!pierced.has(v)&&H(v.x-X,v.z-Z,v.y-y)<(v.boss?1.52:v.kind==="hound"?.82:.92));if(v){sparks(X,y,Z,5)
 let core=coreHit(v,a,b)
 if(core){announceHit('CORE HIT  /  2×');sparks(X,y,Z,9)}
 harm(v,(countMod(28)&&v.h<v.full*.5?1.5:1)*(core?2:1)*damage*(gun===2?clamp(1.8-j*(countMod(23)?.05:.075),.29,1.35):1));pierced.add(v)
 if(tesla&&i===0){
  const target=bots.filter(u=>u!==v&&H(u.x-X,u.y-y,u.z-Z)<6).sort((a,b)=>H(a.x-X,a.z-Z)-H(b.x-X,b.z-Z))[0]
  if(target){
   beam={x:target.x,y:target.y,z:target.z,life:.12,origin:[X,y,Z]}
   sparks(target.x,target.y,target.z,7);harm(target,damage*.85)
  }
 }
 if(rivet&&pierced.size<3)continue
 if(core)aside(8)
 if(evolved(gun)&&(!burstLeft||gun!==0)&&!evoHits.has(v)){
 evoHits.add(v);evolveHit(v,gun)
 }
 if(gun===3){sparks(X,y,Z,19);for(let u of [...bots])if(!pierced.has(u)&&H(u.x-X,u.z-Z)<(countMod(24)?6:4.2))harm(u,damage*(countMod(25)?.6:.43))};if(gun!==3||pierced.size===3+2*countMod(25))break}}
 }pitch=min(1.23,pitch+[countMod(19)?.0015:.003,.043,.002,.098][gun]*(zoom||aim?.55:1));if(!ammo[gun]&&reserve[gun])loadGun()
}
function update(dt){
 hitGrace=max(0,hitGrace-dt)
 if(!muted&&ac?.state==="suspended"&&navigator.userActivation?.isActive)ac.resume();
 turnLock=max(0,turnLock-dt);stepTurn(dt)
 activeClock+=dt
 let moving=!!(keys.KeyA||keys.KeyD||keys.KeyW||keys.KeyS||H(mx,my)>.3)
 if((moving&&!moveInput)||((zoom||aim)&&!aimInput))action()
 moveInput=moving;aimInput=zoom||aim
 while(actions.length&&actions[0]<activeClock-10)actions.shift()
 let apm=actions.length*6
 combat=max(0,combat-dt*.44)
 let close=bots.filter(v=>H(v.x-x,v.z-z)<8).length
 let danger=shots.filter(q=>H(q.x-x,q.z-z)<9).length
 let pressure=bots.length?min(1,.055+.009*wave+.036*(stage-1)+.012*min(9,bots.length)+.109*min(close,5)+.073*min(danger,5)+.21*combat+.18*min(1,apm/190)+(bots.some(v=>v.boss)?.29:0)+(hp<30?.1:0)+(chain>0?.033*min(combo,4):0)):0
 intensity+=(pressure-intensity)*(1-Math.exp(-dt*(pressure>intensity?5:.87)))
 combatTime-=dt;chain-=dt;bonus-=dt;evade-=dt;indicator-=dt;tagTime-=dt;kick*=Math.exp(-dt*(gun?9:19));tm+=dt;particles=particles.filter(q=>{q.x+=q.a*dt;q.z+=q.d*dt;q.y+=q.b*dt;q.b-=18*dt;if(q.scrap&&q.y<.14){q.y=.14;q.b=abs(q.b)*.36;q.a*=.65;q.d*=.65}return (q.t-=dt)>0}) ;cd-=dt;dash-=dt*(dash>2.34?1:1+.2*countMod(10));flash-=dt;red-=dt;hit-=dt;notice-=dt
 if(reload>0&&(reload-=dt)<=0){refill();miss=false;reload=0;noise(.11,6500,.42);setTimeout(()=>noise(.13,3200,.35),110)}
 let a=mx+(keys.KeyD||0)-(keys.KeyA||0),b=my+(keys.KeyW||0)-(keys.KeyS||0)
 if(jumps){
 let previous=altitude,land=support(x,z,altitude);altitude+=rise*dt-13*dt*dt;rise-=26*dt
 if(altitude>previous)for(let p of decks){
 let ceiling=p[4]-.24-1.86
 if(previous<=ceiling+.0001&&altitude>ceiling&&abs(x-p[0])<p[2]/2+.23&&abs(z-p[1])<p[3]/2+.23){altitude=ceiling;rise=0}
 }
 if(rise<0&&altitude<=land){altitude=land;rise=jumps=0;noise(.09,380,.14)}
 }
 tapLeft=max(0,tapLeft-dt);slideLeft=max(0,slideLeft-dt)
 let ox=x,oz=z
 if(slideLeft||dash>2.34){
 let step=dt*(slideLeft?5+16*slideLeft:26);move(runX*step,runZ*step)
 }else{
 let speed=dt*((gun===2?7.7:gun===3?5.3:6)+.9*countMod(9))/max(1,H(a,b));move((a*C(yaw)+b*S(yaw))*speed,(b*C(yaw)-a*S(yaw))*speed)}
 if(!jumps&&altitude>support(x,z,altitude)){jumps=1;rise=0}
 stepGrenade(dt);walk+=H(x-ox,z-oz)*1.8;build.coil-=dt;build.turret-=dt;if(cd<=0&&!reload&&(fire||pfire||burstLeft))shoot()
 ring=max(0,ring-dt);if(beam&&(beam.life-=dt)<0)beam=null
 for(let v of bots){let oldX=v.x,oldZ=v.z;v.y=v.kind==="hound"?.8+(v.air||0):v.boss?1.65:v.scout?v.y:(v.base||0)+(v.kind==='sniper'?1.59:1.22);let climbing=v.scout&&fly(v,dt);v.hurt-=dt
 if(v.boss){
 districtAttack(v,dt)
 if(v.ram){
  const r=v.ram,travel=21*min(dt,r[2])
  r[2]-=dt
  if(safeSpot(v,v.x+r[0]*travel,v.z+r[1]*travel)){v.x+=r[0]*travel;v.z+=r[1]*travel}else r[2]=0
  if(H(x-v.x,z-v.z)<2.25&&altitude<2.5&&dash<=2.34){
   hp-=max(6,22-countMod(6));lastDamage='SCRAPJACK';red=.42;pulse(3);r[2]=0
  }
  if(r[2]<=0){v.ram=null;v.stunned=.72;sparks(v.x,.4,v.z,15)}
  continue
 }
}
 if(v.kind==='sniper'&&sniperBlink(v,dt))continue
 if(v.stunned>0){v.stunned-=dt;v.pace=0;continue}
 let A=x-v.x,B=z-v.z,D=max(.1,H(A,B)),f=clamp(D-(v.scout?3:v.boss?7:5),-3,v.scout?4.8:2.9),s=(v.r%2>1?1:-1)*(v.scout?3:1.8)+S(tm*2+v.r)
 let hidden=false
 for(let t=.01;t<1;t+=.2/max(D,abs(eyeHeight()-v.y)))if(obstruction(v.x+A*t,v.y+(eyeHeight()-v.y)*t,v.z+B*t)){hidden=true;break}
 if(hidden){s=(v.r%2>1?1:-1)*4.3;f=2.1;v.cd=max(v.cd,.34)}
 // With a partner in front, take a side lane instead of stacking behind it.
 if(!hidden&&v.kind==='trooper'&&!v.base&&D>5&&D<19){
 let lead=bots.find(u=>u!==v&&u.kind==='trooper'&&H(x-u.x,z-u.z)<D-1&&
 ((x-u.x)*A+(z-u.z)*B)>.82*D*H(x-u.x,z-u.z))
 if(lead){
 let side=(lead.x-v.x)*B-(lead.z-v.z)*A
 s=(side>0?-1:1)*3.6;f=min(f,1.85)
 }
 }
 if(!hidden&&v.kind==='hound'){f=D>1.32?(v.elite&&arena===0?7.4:6.1):0;s=D>3?S(tm*5+v.r):0}
 if(!hidden&&v.kind==='sniper'){f=v.cd<.68?0:clamp(D-12,-2.7,1.4);s=v.cd<.9?0:1.1*S(tm+v.r)}
 if(v.kind==='medic'){
 v.heal=(v.heal||0)-dt;v.link=null
 if(!hidden){f=clamp(D-8,-3,1);s=1.4*S(tm)}
 if(v.heal<0){let t=bots.find(u=>u!==v&&u.kind!=='medic'&&u.h<u.full&&H(u.x-v.x,u.z-v.z)<7)
 if(t){t.h=min(t.full,t.h+2);v.heal=3.6;v.target=[t.x,t.y,t.z]}}
 }
 if(!hidden&&v.kind==='drone'&&D>4&&v.cd<.62){f=7.7;s*=.35}
 if(!hidden&&v.boss&&v.h<22){s*=1.45;f+=1.3}
 for(let other of bots)if(other!==v&&!v.leap){let dx=v.x-other.x,dz=v.z-other.z,l=H(dx,dz);if(l<1.9&&l>.01){moveEnemy(v,v.x+dx/l*dt,v.z+dz/l*dt)}}
 v.ice=max(0,(v.ice||0)-dt);let step=dt*(v.elite?1.24:1)*(v.scout?1.42:1)/(1+(v.ice?.65*countMod(13):0)),i=v.x+step*(A*f+B*s)/D,j=v.z+step*(B*f-A*s)/D
 if(v.kind==='hound')hunt(v,step,hidden,D)
 else if(v.base){
 let p=decks[v.deck],along=p[2]>p[3],half=(along?p[2]:p[3])/2-.79
 if(!v.patrol)v.patrol=1
 let locationOnDeck=along?v.x-p[0]:v.z-p[1]
 if(locationOnDeck>half-.1)v.patrol=-1
 else if(locationOnDeck<.1-half)v.patrol=1
 if(v.kind!=='sniper'||v.cd>.68)moveEnemy(v,v.x+(along?step*v.patrol*2.15:0),v.z+(along?0:step*v.patrol*2.15))
 }else if(!v.scout&&(hidden||v.stall>.5||v.repath>0)){
 if(v.stall>.5)v.repath=.92
 chase(v,step,v.boss?2.55:3.7)
 v.repath=max(0,(v.repath||0)-dt)
 }
 else if(climbing&&D>3.1)moveEnemy(v,v.x+step*4.9*A/D,v.z+step*4.9*B/D)
 else moveEnemy(v,i,j)
 let travel=H(v.x-oldX,v.z-oldZ)
 v.stride=(v.stride||0)+travel*(v.boss?1.85:3.55)
 v.pace=(v.pace||0)+(min(1,travel/max(.001,dt*1.7))-(v.pace||0))*min(1,dt*10)
 v.stall=travel<dt*.48?(v.stall||0)+dt:0
 v.cd-=dt*(v.kind==='hound'||hidden||v.kind==='sniper'&&v.cd<.72?1:1+.48*(1-v.pace))
 if(v.kind==='hound'){
 if(abs(altitude-(v.air||0))<1.08&&H(x-v.x,z-v.z)<1.85&&!hidden&&v.cd<=0){if(dash<2.34){if(hp>0)lastDamage='HOUND';hp-=max(4,(v.leap?17:13)+(v.elite&&arena===3?5:0)-countMod(6));pulse(3);red=.35;indicator=.6;impactAngle=Math.atan2(-A,-B);sample(2)}v.cd=1.55}continue}
 if(v.kind==='sniper'){
 if(hidden){v.cd=max(.65,v.cd);v.lock=null}
 else if(v.cd<.68&&(!v.lock||v.cd>.18)){
 if(!v.lock){note(1030,.14,.04,'triangle',1540);aside(11)}
 let ahead=min(.25,D/47)*.67
 v.lock=[x+clamp((x-ox)/dt,-7,7)*ahead,z+clamp((z-oz)/dt,-7,7)*ahead,eyeHeight()]
 }}
 if(v.cd<=0&&!hidden){
 let velocity=(v.kind==="sniper"?56+min(wave,22)*.68:13.7+min(wave,22)*.57)*(.88**countMod(16)),lead=min(.52,D/velocity)*(v.scout?.66:.38)
 let angle=Math.atan2(A+clamp((x-ox)/dt||0,-6,6)*lead,B+clamp((z-oz)/dt||0,-6,6)*lead)
 let aimY=1.65+altitude,range=D
 if(v.lock){angle=Math.atan2(v.lock[0]-v.x,v.lock[1]-v.z);range=max(.8,H(v.lock[0]-v.x,v.lock[1]-v.z));aimY=v.lock[2]??aimY;v.lock=null}
 for(let offset of v.elite&&arena===1&&v.h<v.full*.5?[-.16,0,.16]:v.elite&&arena===5?[-.08,.08]:v.boss?(bossTier()===1?[-.09,.09]:bossTier()===2?[-.42,-.21,0,.21,.42]:v.h<22?[-.32,-.16,0,.16,.32]:[-.18,0,.18]):[0])shots.push({source:v.kind,power:v.boss?17:v.kind==="trooper"?14:0,heavy:v.kind==="sniper",x:v.x,z:v.z,y:v.y,a:S(angle+offset)*velocity,b:C(angle+offset)*velocity,h:(aimY-v.y)*velocity/range})
 if(v.kind==="sniper")v.cd=v.elite?1.87:2.65-.12*sector;else if(!v.boss&&!v.scout&&wave>=3&&!v.burst){v.cd=.27;v.burst=true}
 else{v.burst=false;v.cd=v.boss?(v.h<22?.9:1.12):2.6-min(wave,20)*.078+rand()*.68}
 sample(0,min(.58,3/D),(-A*C(yaw)+B*S(yaw))/D,v.boss?.52:1.36)
 }}
 shots=shots.filter(q=>{
 let n=max(1,Math.ceil(H(q.a,q.b,q.h)*dt/.16))
 for(let k=0;k<n;k++){q.x+=q.a*dt/n;q.z+=q.b*dt/n;q.y+=q.h*dt/n;if(obstruction(q.x,q.y,q.z)||max(abs(q.x),abs(q.z))>24)return false;if(H(q.x-x,q.z-z)<.64&&abs(q.y-eyeHeight())<(slideLeft?.51:1)){if(dash>2.34){if(evade<=0){points+=25;evade=.85}return false}
 if(hitGrace>0)return false
 hitGrace=.21
 indicator=.67;impactAngle=Math.atan2(-q.a,-q.b)
 if(hp>0)lastDamage=(q.source||'HOSTILE FIRE').toUpperCase();hp-=max(3,(q.heavy?23:q.power||10)+sector-countMod(6));red=.35;pulse(3);sample(2,1.15,S(impactAngle-yaw));return false}}return true})
 if(hp<=0)return loseSignal()
 if(queuedStreak&&queuedStreak.until<activeClock)queuedStreak=null
 if(queuedStreak&&activeClock>=radioUntil&&hp>maxhp()*.25)dispatchLine(queuedStreak.id)
 if(hp>maxhp()*.42)healthWarned=false
 if(hp<=maxhp()*.25&&!healthWarned&&activeClock>=radioUntil){
  healthWarned=true;lastLow=7-lastLow;dispatchLine(lastLow)
 }
 if(bots.length){
 let was=Math.ceil(clockLeft);clockLeft=max(0,clockLeft-dt)
 if(was!==Math.ceil(clockLeft)&&was<=4)note(was===1?1020:570,.09,.04,'triangle',was===1?810:430)
 if(!clockLeft&&stage<3){
  // A timed wave keeps its deadline. Limit the number of simultaneous reinforcements.
  stage++;sendWave();storeState()
 }
 }else{
 if(!delay){
 if(stage===3){
  career.rounds++
  if(build.endless)career.endless=max(career.endless,wave)
  else if(wave===12)career.won=1
  award()
 }
 if(stage===2)aside(4);points+=(stage===3?250:75)+Math.ceil(clockLeft)*20;shots=[]}
 if(stage===3&&wave===12&&!build.endless)return stop('SECURED')
 let left=Math.ceil(3-delay);delay+=dt
 if(left!==Math.ceil(3-delay))note(left===1?980:520,.13,.045,'triangle',430)
 if(delay>=3){delay=0
 if(stage<3){
  const repair=min(maxhp()-hp,clockLeft>0?12:6)
  stage++;hp+=repair;sendWave()
  if(repair>0)announceHit('REPAIRED   +'+repair+' HP')
 }
 else{build.shop=true;stock();showPanel('buy')}
 storeState()}}
}
const teal=0xffc343,dark=0x242925,steel=0x777456,gold=0xe69929
function throughScope(){return playing&&(gun===0||gun===3)&&!reload&&(zoom||aim)}
function optic(){
 let R=min(W*.46,Y*.425)
 c.save();c.translate(W*.5,Y*.5)
 c.beginPath();c.rect(-W,-Y,W*2,Y*2);c.arc(0,0,R,0,2*Math.PI);c.fillStyle='#03060afc';c.fill('evenodd')
 let glass=c.createRadialGradient(0,0,R*.3,0,0,R)
 glass.addColorStop(0,'#44dded05');glass.addColorStop(.78,'#09374326');glass.addColorStop(1,'#000813e8')
 function circle(radius,fill){c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.fillStyle=fill;c.fill()}
 circle(R,glass)
 for(let [size,width,col] of [[1.056,.088,'#20282c'],[1.028,.025,'#525c60'],[1.011,.026,'#050a0c'],[1.095,.008,'#444d56']]){
 c.beginPath();c.arc(0,0,R*size,0,2*Math.PI);c.strokeStyle=col;c.lineWidth=R*width;c.stroke()}
 c.fillStyle='#080e13'
 for(let j=0;j<4;j++){
 c.rotate(Math.PI/2);c.fillRect(5,-.75,R-5,1.5);c.fillRect(.68*R,-2.6,.32*R,5.2)
 for(let i=1;i<=8;i++){let len=i%2?4:8;c.fillRect(i*.074*R,-len,1.6,len*2)}
 }
 for(let k=1;k<=4;k++)c.fillRect(-k*.046*R,k*.148*R,k*.092*R,1.1)
 c.shadowBlur=6;c.shadowColor='#ff2d00';circle(2.4,'#ff451e');c.shadowBlur=0
 c.fillStyle='#04131bd9';c.fillRect(-45,-R*.79-13,90,18);c.fillStyle='#bdfaff';c.textAlign='center';c.font='bold 12px monospace';c.fillText(gun===3?'LANCE  5×':'ARC-9    3×',0,-R*.79)
 c.restore()
}
// Resolve the antialiased scene before the HUD, then blur highlights at quarter resolution.
function makeOptics(){
 const program=g.createProgram(),attribute=g.getAttribLocation(pg,'a')
 function compile(type,source){
  const shader=g.createShader(type)
  g.shaderSource(shader,source);g.compileShader(shader)
  if(!g.getShaderParameter(shader,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(shader))
  g.attachShader(program,shader)
 }
 compile(g.VERTEX_SHADER,`attribute vec2 p; varying vec2 uv;
 void main(){gl_Position=vec4(p,0.,1.);uv=p*.5+.5;}`)
 compile(g.FRAGMENT_SHADER,`precision mediump float;
 varying vec2 uv;
 uniform sampler2D frame,glow;
 uniform vec2 stepUV;
 uniform float pass;
 void main(){
 vec3 base=texture2D(frame,uv).rgb;
 vec3 crossMean=(texture2D(frame,uv+vec2(stepUV.x,0.)).rgb+texture2D(frame,uv-vec2(stepUV.x,0.)).rgb+
 texture2D(frame,uv+vec2(0.,stepUV.y)).rgb+texture2D(frame,uv-vec2(0.,stepUV.y)).rgb)*.25;
 if(pass<.5){
 vec3 l=mix(base,crossMean,.7);
 gl_FragColor=vec4(l*smoothstep(.66,.98,max(l.r,max(l.g,l.b))),1.);return;
 }
 vec3 halo=texture2D(glow,uv).rgb*.2;
 for(int i=0;i<8;i++){
 float a=float(i)*.785398;
 vec2 d=vec2(cos(a),sin(a))*stepUV;
 halo+=texture2D(glow,uv+d*5.).rgb*.061+texture2D(glow,uv+d*13.).rgb*.039;
 }
 vec2 q=uv-.5;
 vec3 col=base+clamp((base-crossMean)*.31,-.048,.048);
 col+=halo*.46*(1.-col*.72);
 gl_FragColor=vec4(col*(1.-.48*dot(q,q)),1.);
 }`)
 g.bindAttribLocation(program,attribute,'p');g.linkProgram(program)
 if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program))
 const quad=g.createBuffer(),target=g.createFramebuffer(),textures=[g.createTexture(),g.createTexture()]
 g.bindBuffer(g.ARRAY_BUFFER,quad);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW)
 g.bindBuffer(g.ARRAY_BUFFER,geometry)
 const loc=name=>g.getUniformLocation(program,name),pass=loc('pass'),step=loc('stepUV')
 g.useProgram(program);g.uniform1i(loc('frame'),6);g.uniform1i(loc('glow'),7);g.useProgram(pg)
 let width=0,height=0
 return function(){
  const w=cv.width,h=cv.height,u=Math.max(1,w>>2),v=Math.max(1,h>>2)
  if(width!==w||height!==h){
   width=w;height=h
   textures.forEach((t,i)=>{
    g.activeTexture(g.TEXTURE6+i);g.bindTexture(g.TEXTURE_2D,t)
    g.texImage2D(g.TEXTURE_2D,0,g.RGBA,i?u:w,i?v:h,0,g.RGBA,g.UNSIGNED_BYTE,null)
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR)
    for(let a of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,a,g.CLAMP_TO_EDGE)
   })
  }
  g.activeTexture(g.TEXTURE6);g.copyTexSubImage2D(g.TEXTURE_2D,0,0,0,0,0,w,h)
  g.disable(g.DEPTH_TEST);g.useProgram(program)
  g.bindBuffer(g.ARRAY_BUFFER,quad);g.vertexAttribPointer(attribute,2,g.FLOAT,false,0,0)
  g.activeTexture(g.TEXTURE7);g.bindTexture(g.TEXTURE_2D,textures[0])
  g.bindFramebuffer(g.FRAMEBUFFER,target);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,textures[1],0)
  g.viewport(0,0,u,v);g.uniform2f(step,1.3/w,1.3/h);g.uniform1f(pass,0);g.drawArrays(g.TRIANGLES,0,3)
  g.bindFramebuffer(g.FRAMEBUFFER,null);g.bindTexture(g.TEXTURE_2D,textures[1])
  g.viewport(0,0,w,h);g.uniform2f(step,1/w,1/h);g.uniform1f(pass,1);g.drawArrays(g.TRIANGLES,0,3)
  g.activeTexture(g.TEXTURE0);g.useProgram(pg);g.enable(g.DEPTH_TEST)
  g.bindBuffer(g.ARRAY_BUFFER,geometry);g.vertexAttribPointer(attribute,3,g.FLOAT,false,24,0)
 }
}
const optics=makeOptics()
function draw(){
 projectileLights()
 g.uniform1f(zoneLoc,sector);g.uniform1f(heldLoc,0);g.uniform1f(flareLoc,playing?max(0,flash)*9:0)
 g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,tex)
 g.bindFramebuffer(g.FRAMEBUFFER,shadowMap);g.viewport(0,0,size,size);g.clearColor(1,1,1,1);g.uniform1f(depthLoc,1)
 scene(true)
 g.bindFramebuffer(g.FRAMEBUFFER,null);g.bindTexture(g.TEXTURE_2D,sm);g.activeTexture(g.TEXTURE0);g.viewport(0,0,cv.width,cv.height);g.clearColor(0,0,0,0);g.uniform1f(depthLoc,0)
 scene(false)
 if(detail)optics()
}
function skyline(t){
 // Power cables between isolated pylons, using a shallow parabolic sag.
 for(let i=0;i<3;i++){
  const angle=(i*2+arena*.31),dx=C(angle),dz=S(angle)
  const anchor=(s,h)=>[dx*32-dz*s,h,dz*32+dx*s]
  const high=12+(arena+i)%3*2
  for(const s of [-10,10]){
   const [a,b,d]=anchor(s,high)
   box(a,b*.5,d,.46,b,.46,0x26313a,0,0,10)
   box(a,b,d,1.55,.31,1.55,0x383e4a)
   box(a,b+.35,d,.24,.42,.24,S(t*3+i)>0?0xff2915:0x8b2b17,0,1,10)
  }
  for(let j=-5;j<5;j++)bone(anchor(2*j,high-2.1+j*j*.084),anchor(2*j+2,high-2.1+(j+1)**2*.084),.07,.07,0x131928,0)
 }
 // Outside the playable boundary. Each district has its own silhouette.
 for(let side of [-1,1]){
  if(arena===0){
   const X=side*17
   bone([X,10,29],[X,19,29],.66,.66,0x232536,10)
   bone([X+side*3,17,29],[X-side*9,17,29],.56,.48,0x8e5633,8)
   for(let u of [-1,1])bone([X,19,29],[X+u*5,17,29],.08,.08,0x121621)
   let Q=X-side*(6+2*S(t*.42+side))
   bone([Q,17,29],[Q,13.1,29],.11,.1,0x121621)
   box(Q,13.2,29,1.7,.5,1.7,0xff8c29,0,1,10)
  }else if(arena===1){
   for(let j=0;j<6;j++){
    let X=side*(7.6+j*2.4),H=11+2*S(j+side)
    box(X,H*.5,23.86,.34,H,.1,0xfc4513,0,1)
    box(X,H*(.5+.46*S(t*2+j)),23.77,.18,1.2,.1,0xffd57a,0,1)
   }
  }else if(arena===2){
   for(let k=0;k<15;k++){
    let X=side*(4+k*1.3),h=1.6+4*(1+S(k*38))
    bone([X,12,24],[X+.4,12-h,24],.32,.43,0x96ddee,8)
    box(X,12,24,1.5,1,1.4,0xcceaff,0,0,7)
   }
  }else if(arena===3){
   for(let j=0;j<7;j++){
    let z=-17+j*6,h=11+4*C(j*.9)
    const rib=q=>[side*(25-7*q*q),h*q,z+.9*q]
    for(let k=0;k<5;k++)bone(rib(k/5),rib((k+1)/5),1.45-k*.22,1.62-k*.24,0xcab18a,8)
   }
  }else if(arena===4){
   for(let j=0;j<4;j++){
    const a=side*(8+j*3.3),h=15+6*S(j*4+side)
    box(a,h*.5,31,3,h,4,0x19192c)
    for(let k=0;k<6;k++)box(a,h-1-k*.8,28.9,2.8,.12,.15,k%2?0xff36a0:0x30eaff,0,1)
   }
  }else{
   for(let j=0;j<20;j++){
    const ring=q=>[side*18*C(q),5+18*S(q),31]
    bone(ring(j*Math.PI/40),ring((j+1)*Math.PI/40),.55,.85,0x5cfded,8,1)
    if(j%3===0)box(...ring(j*Math.PI/40),1.46,1.48,2,0x182330,0,0,8)
   }
  }
 }
}
function landmark(time){
 const ink=0x182333,steel=0x495365,hot=[0xff7b21,0xff3814,0x66ddff,0xffdc94,0xff2c96,0x75ffde][arena]
 for(let side of [-1,1]){
 let Z=side*29
 if(arena===0){
 // Rail gantries and travelling slag buckets.
 for(let i of [-16,16]){
 box(i,6,Z,.95,12,1.6,ink)
 bone([i,7,Z],[i*.73,11,Z],.43,.43,steel)
 }
 box(0,11,Z,38,1,1.3,steel);box(0,10.5,Z,38,.12,1.5,hot,0,1)
 let X=side*13*S(time*.22)
 for(let d of [-1,1])box(X+d,9,Z,.12,4,.12,ink)
 box(X,6.8,Z,3.5,2.4,3.2,ink,0,0,7);box(X,7.7,Z,3.66,.37,3.4,hot,0,1)
 }else if(arena===1){
 for(let i of [-14,0,14]){
 box(i,6,Z,6,14,6,ink,0,0,3)
 for(let k=0;k<4;k++)box(i,3+k*3,Z,6.3,.42,6.3,hot,0,1,3)
 for(let d of [-1,1])box(i+d,14,Z,1.4,3+2*S(i+time*4+d),1.6,0xff9a21,0,1,2)
 }
 }else if(arena===2){
 for(let i of [-14,0,14]){
 box(i,6,Z,12,16,3,0x819fae)
 box(i,8,Z-side*1.6,10,10,.65,ink)
 for(let k=0;k<8;k++){
 let a=time*1.8+k*Math.PI/4
 bone([i,8,Z-side*2],[i+4.6*S(a),8+4.6*C(a),Z-side*2],1.15,.25,steel,8)
 }
 box(i,8,Z-side*2.2,1,1,.5,hot,0,1,7)
 }
 }else if(arena===3){
 for(let k=-3;k<=3;k++){
 let X=k*6
 for(let d of [-1,1]){
 bone([X+2*d,0,Z],[X+3*d,8+S(k),Z],1.6,2,0x80664d,8)
 bone([X+3*d,8+S(k),Z],[X+d,11+S(k),Z],1.1,1.6,0xc7aa76,8)
 }}
 }else if(arena===4){
 for(let i=-2;i<=2;i++){
 let X=i*8,h=15+6*C(i+side)
 box(X,h*.5,Z,6,h,6,ink)
 for(let k=1;k<7;k++)box(X,h*k/7,Z,6.1,.18,6.12,i%2?hot:0x46daff,0,1)
 }
 for(let k=0;k<4;k++){
 let X=((time*11+k*13)%52-26)*side
 box(X,8+k*.83,side*24,3,.4,.75,steel)
 box(X-side*1.9,8+k*.83,side*24,2,.11,.2,hot,0,1)
 }
 }else{
 for(let k=0;k<32;k++){
 let a=k*Math.PI/16,b=a+Math.PI/16
 bone([13*S(a),8+13*C(a),Z],[13*S(b),8+13*C(b),Z],1.7,2,steel,8)
 let r=11.5+.3*S(time*4)
 bone([r*S(a),8+r*C(a),Z],[r*S(b),8+r*C(b),Z],.3,.4,k%4===Math.floor(time*3)%4?0xffffff:hot,0,1)
 }
 }
 }
}

function scene(depth){
 if(!depth)g.uniform4f(impactLoc,impact[0],impact[1],impact[2],1.55*impact[4]*max(0,1-(performance.now()-impact[3])/310)**2)
 let clock=performance.now()/1000
 g.uniform1f(u.fov,throughScope()?(gun===3?6.9:4.14):playing&&(aim||zoom)?2.35:1.38)
 let floor=[0x654839,0x493231,0x7292ac,0x77614c,0x282846,0x243945][arena]

 g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.uniform3f(u.eye,x,throughScope()?eyeHeight():eyeHeight()+.03*S(walk)+.045*kick,z);g.uniform4f(u.cam,C(yaw),S(yaw),C(pitch),S(pitch))
 if(!depth){g.uniform1f(region,arena);g.uniform1f(terrain,-1);g.depthMask(false)
 box(x,eyeHeight(),z,90,90,90,0);g.depthMask(true);g.uniform1f(terrain,0)}
 if(!depth){landmark(clock);skyline(clock)}
 box(0,-.3,0,47,.55,47,dark)
 g.uniform1f(finish,1)
 for(let i=-22;i<=22;i+=4)for(let j=-22;j<=22;j+=4)box(i,-.05,j,3.986,.1,3.986,floor)
 g.uniform1f(finish,0)
 for(let j of [-1,1]){
 for(let i=-2;i<=2;i++){
 let X=10*i,Z=j*24
 box(X,1.25,Z,.54,2.5,.62,0x252e38)
 box(X,2.46,Z,.61,.19,.68,sector===2?0x77ddff:gold,0,1)
 for(let h of [1.55,1.97])box(X,h,Z,6,.062,.08,0x242936)
 }
 for(let k=0;k<14;k++)box(j*3.32,.025,k*2-13,.32,.015,.83,0xffc252,.41*j)
}
if(!depth){g.uniform1f(terrain,sector===1?2:1)
 box(0,0,0,1,1,1,[0x83604a,0x556d7f,0x27243b][sector],0,0,5)
 g.uniform1f(terrain,0)
 for(let i=0;i<45;i++){
 let a=i*6.283/45,h=14+7*S(i*71)+3*C(i*13),X=45*S(a),Z=45*C(a)
 let rock=[0x975039,0x557193,0x302846][sector]
  if(sector===2){box(X*.91,h*.25,Z*.91,4,h*.65,4,0x192440,a)
 for(let j=0;j<4;j++)box(X*.91,h*.5-j*.65,Z*.91,4.05,.15,4.05,i%2?0xf35088:0x49dbff,a,1)}
 else {let t=3+1.4*S(i*43),u=X*.82,v=Z*.82
 box(u,1,v,.3,3,.3,0x48372b)
 for(let j=0;j<9;j++){let k=j*2.4+a,d=1-j/12
 box(u+.38*d*S(k),1+j*t*.108,v+.38*d*C(k),2*d,.72+1.9*d,2*d,sector?0x293e44:0x383d26,k,0,2)}}
 }
 }
 for(let i of [-1,1])for(let j of [-1,1]){
 let tx=22*i,tz=22*j
 box(tx,3,tz,1.9,6,1.9,0x424b54)
 for(let h of [.28,2.45,4.6,5.95])box(tx,h,tz,2.02,.23,2.02,0x161e29)
 for(let k of [-1,1]){
 box(tx+.76*k,2.8,tz,.12,5.6,1.97,0xa38b5a)
 box(tx,2.8,tz+.76*k,1.97,5.6,.12,0xa38b5a)}
 box(tx,5.31,tz,1.94,.45,1.94,0xffad45,0,1)
 box(tx,6.3,tz,2.56,.32,2.56,0x292f39)
 box(tx,6.9,tz,.18,1.4,.18,0x575b65)
 box(tx,7.62,tz,.24,.24,.24,0xff3412,0,1,1)
 for(let a of [0,Math.PI/2]){let l=S(a),m=C(a);box(23*i*l,.6,23*i*m,46,1.2,.4,steel,a);box(23*i*l,1.2,23*i*m,46,.08,.45,teal,a,1)}
 box(i*3.6,.01,j*8,.09,.02,13,gold,0,1)}
 for(let i of [-1,1])for(let j of [-1,1]){
 let X=i*26,Z=j*26
 for(let a of [-1,1])for(let b of [-1,1])box(X+a*1.8,4,Z+b*1.8,.32,8,.32,dark)
 box(X,7,Z,5,2,5,steel);box(X,8.1,Z,5.6,.25,5.6,dark);box(X,9.8,Z,.13,4,.13,dark);box(X,11.8,Z,.32,.32,.32,0xff3311,0,1)
 for(let a of [-1,1]){box(X,7.4,Z+a*2.52,4,.45,.07,teal,0,1);box(X+a*2.52,7.4,Z,.07,.45,4,teal,0,1)}
}
for(let q of particles)if(q.arc)box(q.x,q.y,q.z,.105,.105,.105,0x62faff,0,1)
else if(q.flame)box(q.x,q.y,q.z,q.t,.9*q.t,q.t,q.t>.46?0xffce42:0xff4211,q.t*9,1,7)
else if(q.scrap){
 let spin=q.t*12+q.a,k=q.size
 box(q.x,q.y,q.z,.28*k,.18*k,(q.scrap===1?.58:.25)*k,q.scrap===2?0xad3618:0x434952,spin,0,7)
 box(q.x+.14*k*S(spin),q.y+.08*k,q.z+.14*k*C(spin),.09,.09,.12,0xff9d23,spin,1)
}
else if(q.plate)box(q.x,q.y,q.z,.32,.29,.07,0xb39064,q.t*16)
else if(q.spark){if(!depth)box(q.x,q.y,q.z,.028,.028,.27,q.t>.21?0xffeb9b:0xff6b21,Math.atan2(q.a,q.d),1,3)}
else box(q.x,q.y,q.z,.14,.095,.17,q.t>.42?0xf88423:0x3f444a,q.t*12,q.t>.42?1:0,4)
for(let [a,b,w,d,h] of decks){
 if(!playing&&!paused&&b<0)continue
 let neon=h>4?0xff8d12:0x30f2de
 g.uniform1f(finish,2)
 box(a,h-.12,b,w,.24,d,0x797982)
 g.uniform1f(finish,0)
 for(let n of [-1,1]){
 box(a+n*w*.32,h-.21,b,.18,.1,d,0x1f1816)
 box(a,h-.21,b+n*d*.32,w,.1,.18,0x1f1816)}
 for(let side of [-1,1]){
 box(a+side*(w/2-.04),h-.036,b,.103,.12,d,neon,0,1)
 box(a,h-.036,b+side*(d/2-.04),w,.12,.103,neon,0,1)}
 // Light housings and recessed strips beneath the catwalk, inside its footprint.
 if(!depth&&H(a-x,b-z)<17&&eyeHeight()<h){
  for(let side of [-1,1]){
   const ax=a+(w>d?side*w*.33:0),az=b+(w>d?0:side*d*.33)
   box(ax,h-.26,az,w>d?.62:w*.78,.08,w>d?d*.78:.62,0x202d39,0,0,9)
   box(ax,h-.307,az,w>d?.13:w*.6,.025,w>d?d*.6:.13,neon,0,1)
  }
  for(let k=-1;k<=1;k++){
   const ax=a+(w>d?k*.43:0),az=b+(w>d?0:k*.43)
   box(ax,h-.28,az,w>d?.15:w*.9,.085,w>d?d*.9:.15,0x4b5762,0,0,10)
  }
 }
 let length=max(w,d)
 for(let k=1;k<length;k++)box(a+(w>d?k-w*.5:0),h+.008,b+(d>w?k-d*.5:0),w>d?.09:w-.3,.02,d>w?.09:d-.3,0x242326)
 if(abs(a)>19||abs(b)>19){
 let X=abs(a)>19?Math.sign(a)*22.96:a,Z=abs(b)>19?Math.sign(b)*22.96:b
 box(X,h*.5,Z,.34,h,.34,0x352c2a)
 box((X+a)/2,h-.21,(Z+b)/2,abs(X-a)+.23,.26,abs(Z-b)+.23,0x352c2a)}
}
// Perimeter blast doors and warning beacons
 for(let side of [-1,1]){
 if(side<0){
 for(let k=0;k<3;k++){
 let h=11+k*4+arena%2*3,X=k*4-9
 box(X,h/2,-29,2.8,h,2.8,0x49373a)
 for(let j=0;j<5;j++)box(X,h-.4-j*1.33,-29,2.96,.49,2.96,j%2?0xe46428:0x231f24)
 box(X,h+.23,-29,1.2,.52,1.2,0xff3d13,0,1)}
 g.uniform1f(finish,4+sector)
 box(8,4,-27,13,8,5,0x392f36,Math.PI)
 g.uniform1f(finish,0)
 box(8,10,-26,12,3.95,.49,0x281725)
 for(let u of [-1,1]){
 box(8,10+u*1.87,-25.7,11.8,.081,.09,0x55eaeb,0,1)
 box(8+u*4.6,8.5,-26,.21,3,.21,0x403838)}
 let marquees=[[30,17,17,30,20,18,17],[17,17,17,17,17,17,14],[15,16,16,14,1,1,30],[17,17,17,31,17,17,17]]
 if(!depth)for(let l=0;l<4;l++)for(let j=0;j<7;j++)for(let k=0;k<5;k++){
 if(marquees[l][j]&(16>>k))box(12.94-(l*7+k)*.38,11.29-j*.43,-25.67,.312,.357,.15,l===2?0xffb838:0xff2652,0,1)
 }

 continue}
 let gate=side*24.4,neon=[0xff4811,0x49faff,0xff2776][sector]
 // Foundry skull, split jaw and exhaust horns above the north airlock
 let iron=0x32262a,ivory=0xc4a478,crust=0x7b4936,tick=performance.now()*.001
 box(0,8.1,26.9,12,9,4.1,iron,0,0,8)
 box(0,9.65,24.4,6.1,5,2.66,ivory,0,0,7)
 box(0,7.72,24.12,3.64,2.3,2.22,crust,0,0,8)
 box(0,8.55,22.95,.82,1.12,.47,iron,0,0,2)
 for(let k=-3;k<=3;k++)box(k*.44,7.32,22.93,.35,k%3===0?1.26:.9,.56,ivory,0,0,8)
 for(let sign of [-1,1]){
 let a=sign
 box(a*1.37,9.59,23.15,2.13,1.47,.91,iron,0,0,7)
 box(a*1.32,9.51,22.74,1.29,.47+.085*S(tick*6),.32,neon,0,1,7)
 bone([a*.24,9.93,22.83],[a*2.93,10.93,23.1],.8,.89,ivory,8)
 bone([a*2.16,10.4,24.3],[a*4.1,11.6,24.4],1.6,1.4,crust,6)
 bone([a*4.1,11.45,24.4],[a*4.86,14.5,24.55],.89,.91,ivory,6)
 // Recessed facade bays, service pipes and buttresses.
 const bay=4+sector
 for(let k=0;k<3;k++){
  const X=a*(7.7+5.6*k),height=12.5+2.1*S(k*4+arena+a)
  const stack=k===1||sector===1
  g.uniform1f(finish,stack?0:bay)
  box(X,height/2,26.7,5.62,height,5,iron)
  g.uniform1f(finish,0)
  if(stack){
   for(let n of [-1,0,1]){
    const H=height+1.1+n*.69
    box(X+n*1.28,H/2,24.15,1.14,H,1.13,crust,0,0,10)
    for(let j of [.37,.79,.96])box(X+n*1.28,H*j,24.15,1.27,.21,1.27,iron,0,0,10)
    box(X+n*1.28,H,24.15,1.17,.13,1.17,neon,0,1,10)
   }
  }else{
   for(let level of [.29,.77]){
    box(X,height*level,24.06,5.5,.22,.79,iron)
    for(let h of [.32,.67])box(X,height*level+h,23.72,5.45,.058,.057,ivory)
    for(let b of [-2,0,2])box(X+b,height*level+.35,23.72,.078,.71,.078,iron)
   }
  }
  box(X,height,26.7,5.84,.31,5.42,0x29313b)
  box(X+a*2.65,height*.46,24.04,.51,height*.95,.65,0x3d434b,0,0,10)
  for(let h of [1.4,4.6,8.1])box(X+a*2.65,h,24.04,.65,.28,.78,0x171f28,0,0,10)
  bone([X+a*2.65,height*.8,24.04],[X+a*1.2,height,24.04],.34,.34,crust,10)
 }
 }
 g.uniform1f(finish,sector===0?3:4+sector)
 box(0,3.55,gate-.3,9.7,7.1,.88,0x484955)
 g.uniform1f(finish,0)
 for(let u of [-1,1]){
 box(4.25*u,3.8,gate-.57*side,1.2,7.6,1.2,0x302624)
 box(4.25*u,4.5,gate-1.2*side,.22,4,.13,neon,0,1)
 for(let k=0;k<4;k++)box(4.25*u,.42+k*.52,gate-1.2*side,1.16,.24,.09,0xe9a127)
 box(4.25*u,7.85,gate,.44,.43,.44,neon,0,1,1)}
 box(0,6.73,gate-.83*side,7.6,.21,.13,neon,0,1)
 for(let k=-3;k<=3;k++)box(k, .038,side*21.6,.52,.018,1.35,0xfbb32e,.51)
 }
 // Inset furnace grilles in the approach lanes
 for(let side of [-1,1])for(let k of [-1,1]){
 let X=side*4.65,Z=k*10
 box(X,.016,Z,1.46,.028,7.64,0x1b1215)
 box(X,.037,Z,1.08,.015,7.36,sector===1?0x2cfada:sector===2?0xf82965:0xfe460c,0,1)
 for(let i=-9;i<=9;i++)box(X,.064,Z+i*.39,1.42,.052,.205,0x27201d)
 }
 if(!depth)for(let v of bots)if(v.ripple){
 let q=v.ripple,rad=max(1.7,q.r)
 for(let i=0;i<72;i++){
 let a=i*Math.PI/36,X=q.x+rad*S(a),Z=q.z+rad*C(a)
 if(max(abs(X),abs(Z))<23)box(X,.22,Z,rad*.092,.38,.24,i%3?0x22eaff:0xecffff,a,1)
 }}
 for(let v of bots)if(v.strike){
 const p=v.strike
 for(let n=0;n<36;n++){
 let a=n*Math.PI/18
 box(p.x+3.6*S(a),p.y+.08,p.z+3.6*C(a),.57,.08,.135,n%2?0xff3821:0xffb322,a,1)
 }
 // A shrinking second ring shows exactly when the mortar lands.
 for(let n=0;n<18;n++){
  const a=n*Math.PI/9,r=3.6*clamp(p.t/1.55,0,1)
  box(p.x+r*S(a),p.y+.12,p.z+r*C(a),.29,.09,.16,0xffed89,a,1)
 }
 box(p.x,p.y+2,p.z,.08,4,.08,0xff1220,0,1)
 }
 for(let [idx,[i,j]] of cover.entries()){
 if(!playing&&!paused&&j<0)continue
 if(fueled(idx)){
 box(i,1.52,j,3.2,3.04,3.2,0x932315)
 for(let h of [.22,1.18,2.81])box(i,h,j,3.26,.19,3.26,0x25252a)
 for(let side of [-1,1]){
 for(let k=-2;k<=2;k++){
 box(i+k*.54,.71,j+side*1.615,.29,.54,.06,0xffad1b)
 box(i+side*1.615,.71,j+k*.54,.06,.54,.29,0xffad1b)
 }
 for(let [h,w,d] of [[2,1.2,.13],[2,.13,1.2]]){
 box(i,h,j+side*1.62,w,d,.06,0xff6333,0,1)
 box(i+side*1.62,h,j,.06,d,w,0xff6333,0,1)
 }}
 box(i,3.06,j,1.4,.05,1.4,0xff7022,0,1)
 continue
 }
 g.uniform1f(finish,2)
 box(i,1.51,j,3.28,3.02,3.28,[0xafa998,0x829eab,0xb68057][idx%3])
 g.uniform1f(finish,0)
 for(let a of [-1,1])for(let b of [-1,1]){
  const X=i+a*1.58,Z=j+b*1.58
  box(X,1.5,Z,.19,2.94,.19,0x343942,0,0,10)
  for(let y of [.19,2.84])box(X,y,Z,.26,.31,.26,steel,0,0,9)
  box(X,2.6,Z,.2,.065,.2,sector===1?0x73edff:gold,0,1,10)
 }
 }
 for(let side of [-1,1]){
 if(arena===0){
 for(let n=-2;n<=2;n++){
 let X=side*27,Z=n*9,h=3+2*C(n*9)
 box(X,h*.42,Z,6,h,6,0x734634,n,0,8)
 box(X+side*3,h,Z+2,7,h*1.3,6,0xb16a45,n,0,6)}
 }else if(arena===1){
 for(let n=-1;n<=1;n++){
 let X=side*27,Z=n*12
 box(X,5,Z,5,11,5,0x754637,0,0,6)
 for(let h of [2,5,8])box(X,h,Z,5.36,.19,5.36,0xe99436)
 box(X,10,Z,1.4,12,1.4,0x593b2e)
 box(X,16,Z,1.54,.6,1.54,0xff8d21,0,1)
 box(X,16.9+.21*S(clock*15),Z,1,2+.67*C(clock*17),1,0xffb342,n,1,2)}
 box(side*25,3,0,1,1,44,0xae7955,0,0,3)
 }else if(arena===2){
 for(let n=-4;n<=4;n++){
 let X=n*5,Z=27*side,h=5+4*C(n*22)
 box(X,h/2,Z,6,h,7,0xb9e0f5,n*.47,0,2)}
 box(0,6,side*30,16,13,15,0xb3cde1,0,0,1)
 }else if(arena===3){
 for(let n of [-1,1]){
 let X=side*26,Z=n*15
 box(X,8,Z,1.25,16,1.25,0xe6a524);box(X-side*5,15,Z,18,.92,1,0xffa019)
 box(X-side*11,10,Z,.096,10,.096,0x252c32);box(X-side*11,5,Z,1,.72,1,0xf28221)
 for(let j=0;j<3;j++)box(X,1.36+j*2.72,Z*.34,4,2.6,8,[0x294456,0xa54228,0x596569][j])}
 }else if(arena===4){
 for(let n=-3;n<=3;n++){
 let X=side*28,Z=n*7,h=15+9*S(n*31)
 box(X,h/2,Z,6,h,6,0x272546)
 for(let j=1;j<h;j+=2)box(X-side*3.01,j,Z,.12,.52,5.6,n%2?0x48dfff:0xf93692,0,1)}
 }else{
 for(let n=-2;n<=2;n++){let X=n*10,Z=28*side
 box(X,5,Z,1,10,1,0x344451)
 box(X,10,Z,10,.36,1.4,0x43e9c6,0,1)
 for(let j=0;j<3;j++){let t=clock*.88+j*2.094;bone([X,6,Z],[X+3.5*C(t),6+3.5*S(t),Z],.61,.26,0x9ebcc8,6)}
 box(X,6,Z,.86,.86,1,0xfc5c3b,0,1,3)}
 }}

 for(let sign of [-1,1])for(let k=-2;k<=2;k++){
 let a=k*9
 box(a,5.6,sign*25,.13,11.2,.13,0x252830)
 for(let j=0;j<5;j++)box(a,5.63+j*.29,sign*25,1.65,.19,.33,0x594135)
 for(let j=-2;j<=2;j++)box(a+j*.31,6.21,sign*24.81,.23,1.27,.045,sector===2?0x82dfff:0xffdc94,0,1)
 }

 const visibleBots=playing||paused?bots:[{x:3.83,z:-10.3,y:1,r:0,boss:true,cd:0}]
 if(!depth){
  g.enable(g.BLEND);g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ONE,g.ONE_MINUS_SRC_ALPHA);g.depthMask(false)
  for(const v of visibleBots){
   const d=v.boss?4.6:v.scout?2.1:v.kind==='hound'?1.95:1.63
   const ground=v.scout?support(v.x,v.z,v.y):v.base||0
   box(v.x,ground+.046,v.z,d,.003,d,0,0,-1)
  }
  g.depthMask(true);g.disable(g.BLEND)
 }
 g.uniform1f(armor,1);for(let v of visibleBots){let a=Math.atan2(x-v.x,z-v.z),X=v.x,Z=v.z,y=v.y
 if(!playing&&!paused)a+=.33*S(clock*.53)
 let base=(v.base||0)+(v.air||0),scale=v.boss?1.64:v.kind==="sniper"?1.07:1
 if(!depth&&playing&&v.cd<.36&&v.cd>0){
 let glow=.09+.085*(1+S(clock*32))
 box(X,v.scout?y+.65:base+2.46*scale,Z,glow,glow,glow,0xff5121,0,1,1)}
 if(!depth&&playing){let h=v.full||(v.boss?34+wave*3:v.scout?4+sector:5+sector*2)
 if(v.h<h){let width=1.25*scale,frac=v.h/h
 box(X,v.scout?y+.8:v.kind==="hound"?base+1.66:base+2.46*scale,Z,width,.085,.035,0x242535,a)
 box(X,v.scout?y+.8:v.kind==="hound"?base+1.66:base+2.46*scale,Z,width*frac,.062,.047,0xff6144,a,1)}
 }
 function part(i,h,j,w,b,d,col,l=0,mesh=4){box(X+scale*(i*C(a)+j*S(a)),base+h*scale,Z+scale*(j*C(a)-i*S(a)),w*scale,b*scale,d*scale,col,a,l,mesh)}
 function point(i,h,j){return [X+scale*(i*C(a)+j*S(a)),base+h*scale,Z+scale*(j*C(a)-i*S(a))]}
 function limb(p,q,w,d,col,m=6){bone(point(...p),point(...q),w*scale,d*scale,col,m)}
 let shell=v.ice?0x3399ee:v.hurt>0?0xffffff:v.boss?[0xca4717,0x23799e,0x802aa1][bossTier()]:sector===1?0x8f8a72:0x943721,metal=0x252e39,trim=0x839099,eye=v.cd<.5?0xffb122:0xff4100
 if(v.blink){
 let p=v.blink,t=clamp(p.t/.68,0,1),baseY=v.base||0
 for(let k=0;k<12;k++){
 let angle=k*.524+tm*7
 box(p.x+.8*S(angle),baseY+.08,p.z+.8*C(angle),.36,.055,.085,0xfe39fa,angle,1)
 box(X+.61*S(angle),baseY+2.6*((k/12+t)%1),Z+.61*C(angle),.32,.085,.09,0x9dfaff,angle,1)
 }
 box(X,baseY+2.5*t,Z,1.55,.09,1.55,0xdd45ff,0,1,7)
 scale*=.1+.9*abs(2*t-1)
 }
 let sniper=v.kind==='sniper',medic=v.kind==='medic'
 if(!v.hurt||v.hurt<0){if(sniper)shell=0x411c55;if(medic)shell=0x8dcfb3;else if(v.scout)shell=0x8f2112}
 if(v.elite&&!v.ice&&!(v.hurt>0)){
  shell=districts[arena].color
  part(0,v.scout?y+.41:v.kind==='hound'?1.21:2.29,0,.52,.08,.18,shell,1,8)
 }
 if(sniper)eye=0xf65aff
 if(medic)eye=0x54ff96

 if(v.kind==='hound'){
 let gait=tm*17+v.r,h=.79+(v.leap?(v.air?.07:-.19):.095*C(2*gait)),plate=v.hurt>0?0xffffff:0x9e4927
 limb([0,h,-.71],[0,h+.08,.52],.62,.62,metal)
 for(let j=-2;j<3;j++)part(0,h+.127,j*.194,.75-.08*abs(j),.43,.33,plate,0,8)
 limb([0,h+.1,.34],[0,h+.29,.77],.46,.51,trim)
 part(0,h+.29,.77,.47,.43,.62,metal,0,7)
 part(0,h+.25,.99,.32,.24,.37,plate,0,8)
 part(0,h+.37,.87,.5,.27,.54,plate,0,12)
 part(0,h+.42,.805,.53,.25,.68,plate,0,16)
 for(let side of [-1,1]){
  part(side*.29,h+.135,.39,.28,.36,.54,plate,0,17)
  limb([side*.26,h+.35,.8],[side*.45,h+.43,.37],.08,.12,trim,8)
  limb([side*.127,h+.23,1.106],[side*.163,h-.012,1.24],.052,.057,0xffcb8c,8)
 }
 let bite=v.leap?.13:.055+.028*S(clock*10)
 part(0,h+.155-bite,1.003,.297,.107,.48,metal,0,12)
 for(let side of [-1,1]){
 for(let k=0;k<4;k++){
 let t=.94+.073*k
 limb([side*.119,h+.235,t],[side*.098,h+.17-.021*(k%2),t+.027],.044,.044,0xc0b799)
 }
 part(side*.18,h+.346,1.09,.084,.057,.053,0xff4218,1,11)
 }
 for(let k=0;k<4;k++)limb([0,h+.23,k*.23-.51],[0,h+.64-k*.043,k*.23-.77],.145,.135,0xefa650,6)
 for(let side of [-1,1]){
 limb([side*.11,h+.2,.99],[side*.15,h+.035,1.14],.052,.075,0xffe7bc,6)
 limb([side*.22,h+.19,.57],[side*.32,h+.47,.24],.14,.18,plate,8)
 part(side*.214,h+.302,.834,.05,.073,.277,0xff570f,1,8)
 part(.151*side,h+.343,.979,.072,.069,.092,eye,1,1)
 limb([side*.144,h+.41,.72],[side*.237,h+.69,.54],.112,.14,plate,8)
 for(let p of [-1,1]){
 part(side*.34,h+.02,p*.405,.196,.266,.24,metal,0,11)
 part(side*.34,h+.02,p*.405+.14,.117,.117,.05,0xff4810,1,3)
 let phase=side*p,step=v.air?p*.36:.34*S(gait)*phase,lift=v.air?.2:max(0,C(gait)*phase)*.29
 let hip=[side*.263,h,p*.405],knee=[side*.348,h*.59+lift*.44,p*.25+step*.45],ankle=[side*.33,.11+lift,p*.437+step]
 limb(knee,hip,.29,.29,plate);limb(ankle,knee,.138,.15,trim)
 part(...knee,.182,.17,.18,metal,0,1);part(...ankle,.19,.154,.3,metal,0,7)
 }}
 continue}
 if(sniper&&v.lock&&!depth)bone(point(.25,1.49,.71),[v.lock[0],v.lock[2]??1.55,v.lock[1]],.034,.034,v.cd<.18?0xffec7c:0xff2166,1,1)
 if(medic&&v.target&&v.heal>3&&!depth)bone([X,y,Z],v.target,.08,.08,0x44ffaa,1,1)
 if(v.scout){
 let bank=.12*S(clock*3+v.r)
 for(let side of [-1,1]){
  const tip=side*(medic?1.52:1.4)
  limb([side*.39,y+.26,-.21],[tip,y+.5+bank,-.76],.18,.36,shell,8)
  part(tip,y+.49+bank,-.76,.09,.07,.22,eye,1,12)
  part(side*.47,y-.21,.3,.26,.29,.68,metal,0,18)
  part(side*.47,y-.21,.64,.154,.154,.06,eye,1,13)
  if(medic)part(side*.46,y+.27,.32,.1,.54,.1,0x66ffcd,1,10)
 }
 for(let side of [-1,1]){
 let center=[side*.91,y+.32,0]
 for(let blade=0;blade<4;blade++){
  let t=side*clock*21+blade*Math.PI/2
  limb(center,[center[0]+.528*S(t),center[1]+bank*C(t),.528*C(t)],.085,.027,trim,8)
 }
 for(let k=0;k<12;k++){
 let rim=t=>[center[0]+.57*S(t),center[1]+bank*C(t),.57*C(t)]
 limb(rim(k*Math.PI/6),rim((k+1)*Math.PI/6),.059,.068,metal,10)
 }}
 part(0,y,0,1.14,.69,1.19,shell,0,7)
 part(0,y-.07,.38,.78,.55,.57,metal,0,7)
 part(0,y-.04,.645,.392,.392,.114,trim,0,3)
 part(0,y-.04,.716,.283,.283,.085,eye,1,1)
 part(0,y-.04,.65,.47,.47,.17,metal,0,13)
 part(0,y-.04,.747,.305,.305,.056,eye,1,11)
 part(.052*S(clock*3),y-.04,.781,.14,.14,.043,0x181e28,0,7)
 for(let k=0;k<6;k++){
 let a=k*Math.PI/3+clock
 part(.19*C(a),y-.04+.19*S(a),.735,.034,.034,.039,trim,0,11)
 }
 for(let side of [-1,1]){
 let blade=clock*38*side
 part(side*.93,y+.1,.22,.44,.33,.36,0x34333d,0,8)
 for(let k=0;k<3;k++)part(side*.92,y+.035+k*.058,.413,.228,.023,.04,medic?eye:0xff5511,1,4)
 limb([side*.52,y+.18,0],[side*1.22,y+.35,-.24],.11,.14,0x787884,3)
 limb([side*.27,y-.19,.32],[side*.36,y-.65,.55],.17,.15,medic?0xabc9af:0xd58a49)
 limb([side*.36,y-.65,.55],[side*.22,y-.79,.73],.087,.09,0xffdaa2)
 if(!medic)limb([side*.29,y+.21,.31],[side*.55,y+.62,.07],.14,.16,0xca8e51)
 limb([side*.13,y+.15,.56],[side*.51,y+.25,.28],.135,.173,shell,8)
 part(side*.32,y-.16,.537,.13,.092,.12,eye,1,7)
 part(side*.91,y-.23,0,.58,.083,.59,metal,0,7)
 if(medic)limb([side*.98,y+.08,0],[side*1.41,y+.54,-.23],.132,.27,shell,8)
 else part(side*.47,y-.206,.676,.096,.096,.05,eye,1,3)
 limb([side*.29,y,.05],[side*.92,y+.13,0],.21,.24,metal)
 part(side*.91,y,.01,.53,.63,.63,shell,0,8)
 part(side*.91,y-.26,0,.42,.17,.48,medic?eye:0xff6521,1,1)
 let flare=.34+.095*C(tm*32+v.r)
 part(side*.91,y-.41,0,.25,flare,.25,medic?eye:0xff4f18,1,1)
 part(side*.91,y-.36,.072,.17,.26,.2,0xffefa6,1,1)
 for(let k=0;k<3;k++)box(X+side*.91*C(a),y+.332,Z-side*.91*S(a),1.14,.018,.066,metal,blade+1.047*k)
 if(medic){part(side*.91,y,.337,.27,.078,.035,eye,1,0);part(side*.91,y,.339,.079,.27,.036,eye,1,0)}
 else part(side*.47,y-.206,.34,.138,.138,.65,metal,0,3)}
 continue}
 let cycle=(v.stride||0)+v.r,pace=v.pace||0,stride=playing?S(cycle)*pace:0,bob=.021*S(clock*2+v.r)+abs(stride)*(v.boss?.084:.062)
 if(v.boss){
 // Separate chassis share the core's aim point and the walker collision envelope.
 const tier=bossTier(),hot=[0xff9a14,0x54f3ff,0xff44c9][tier],dark=0x121822,alloy=0x687680
 const districtID=bossArena()
 if(districtID===0){
  for(let side of [-1,1]){
   part(side*.69,.58,.7,.75,.81,.54,0xf07821,0,8)
   part(side*.665,.54,.944,.768,.41,.21,0x303b48,0,18)
   for(let i=0;i<4;i++){
    const tooth=side*(.38+i*.19)
    limb([tooth,.74,.994],[tooth,.178,1.18],.168,.154,0x9a5929,9)
    limb([tooth,.30,1.15],[tooth,.09,1.25],.151,.149,0x838f99,8)
    part(tooth,.59,1.1,.07,.07,.051,trim,0,11)
   }
  }
  if(v.mark&&!depth)bone([X,1,Z],[v.mark[0],.15,v.mark[1]],.07,.07,0xff3212,1,1)
 }else if(districtID===2){
  for(let j=-4;j<=4;j++)limb([j*.18,1.55,-.4],[j*.34,2.86-.14*abs(j),-.71],.27,.32,j%2?0x7efffa:0x489fb5,8)
 }else if(districtID===4){
  for(let side of [-1,1])for(let j=0;j<5;j++){
   const t=clock*1.8+j*1.257
   part(side*1.22+.28*C(t),1.38+.58*S(t),.14,.18,.42,.18,0xffaf18,1,8)
  }
 }
 const pulse=.5+.5*S(clock*6),ready=clamp(1-(v.cd||0)*2,0,1)
 const loading=v.strike?S(clamp(v.strike.t/1.55,0,1)*Math.PI):0
 const slam=v.ripple?Math.exp(-abs(v.ripple.r)*.54):0
 const hover=tier===2?.082*S(clock*2.6):0
 const lift=tier===1?-.24*slam:0,shoulder=1.38+lift+hover
 function rod(p,q,r,col,lit=0){bone(point(...p),point(...q),r,r,col,10,lit)}
 function actuator(p,q,r){
  rod(p,q,r*.54,0xb7c4c6)
  rod(p,p.map((n,i)=>n*.39+q[i]*.61),r,dark)
  part(...p,r*1.26,r*1.26,r*1.26,alloy,0,1)
 }
 function lens(i,h,j,d){
  part(i,h,j,d,d,d*.63,dark,0,11)
  part(i,h,j+d*.31,d*.72,d*.72,d*.16,alloy,0,11)
  part(i,h,j+d*.41,d*.58,d*.58,d*.18,hot,1,7)
  part(i,h,j+d*.49,d*.22,d*.22,d*.1,0xfffed9,1,1)
 }
 if(tier===0){
  // Foreman: articulated twin howitzers on independent caterpillar belts.
  let recoil=.21*clamp((v.cd-(v.h<22?.69:.91))/.21,0,1)
  part(0,.72,0,1.26,.64,1.34,dark,0,9)
  part(0,1.02,0,1.09,.22,1.08,alloy,0,10)
  for(let side of [-1,1]){
   let i=.63*side
   part(i,.39,0,.5,.7,1.66,dark,0,12)
   for(let k=0;k<18;k++){
    let t=k*Math.PI/9+(v.stride||0)*1.8
    let pad=[i,.38+.33*C(t),.77*S(t)]
   limb([i-.276,pad[1],pad[2]],[i+.276,pad[1],pad[2]],.146,.179,0x384143,9)
   part(i,pad[1]+.058*C(t),pad[2]+.065*S(t),.44,.05,.065,0x151a21,0,12)
   }
   for(let k=-1;k<=1;k++)rod([i,.38,k*.49],[i+side*.32,.38,k*.49],.38,alloy)
   part(i,.82,-.02,.61,.27,1.63,0xc07824,0,9)
   for(let k=-2;k<=2;k++)part(i+k*.097,.842,.803,.045,.118,.036,dark,0,9)
   let hinge=[i,1.67,-.18],muzzle=[side*.83,2.04+.65*loading,.93-.67*loading-recoil]
   part(i,1.54,-.19,.61,.92,.75,shell,0,9)
   rod(hinge,muzzle,.39,alloy)
   actuator([side*.87,1.25,.05],muzzle,.15)
   let along=t=>hinge.map((n,k)=>n+(muzzle[k]-n)*t)
   for(let k of [.16,.33,.76,.91])rod(along(k),along(k+.075),.46,dark)
   rod(muzzle,along(1.04),.32,0x07090b)
   rod(along(1.04),along(1.05),.21,loading>.3?hot:dark,loading>.3?1:0)
   rod([side*.38,1.18,-.57],[side*.38,2.44,-.58],.16,dark)
   part(side*.38,2.44,-.58,.166,.085,.166,hot,1,10)
  }
  lens(0,1.98,.16,.45)
  part(0,2.14,.13,.68,.18,.65,0xe89b24,0,9)
 }else if(tier===1){
  // Bone Press: diagonal pairs of legs brace for a ground strike.
  part(0,1.12+lift,-.23,1.54,.84,1.35,metal,0,7)
  for(let side of [-1,1])for(let fore of [-1,1]){
   let t=cycle+(side===fore?0:Math.PI)
   let step=max(0,S(t))*pace*(1-slam)
   let hip=[side*.46,1.18+lift,fore*.29]
   let joint=[side*(1+.18*slam),1.44+lift+.15*step,fore*.63]
   let toe=[side*(.92+.2*slam),.16+.29*step,fore*.72+.2*C(t)*pace]
   limb(hip,joint,.46,.44,shell,8);actuator(joint,toe,.31)
   part(...joint,.54,.52,.55,0xb7ad92,0,7)
   part(...toe,.45,.34,.54,dark,0,8)
   for(let k=0;k<3;k++)part(toe[0],toe[1]+.18+.067*k,toe[2],.32,.037,.32,hot,1,10)
   if(fore>0)lens(joint[0],joint[1],joint[2]+.18,.26)
  }
  for(let side of [-1,1]){
   let jaw=.32+.13*pulse+.15*slam
   limb([side*.46,1.75+lift,.16],[side*jaw,1.32,.68],.23,.24,0xd8c69a,8)
   limb([side*jaw,1.32,.68],[side*.24,.89+lift,.72],.145,.16,0xebdfb7,6)
   for(let k=0;k<3;k++)limb([side*.42,1.53,-k*.21],[side*(.7+.14*k),2.34-k*.12+lift,-.26-k*.24],.21,.24,0xc6bd9d,6)
   lens(side*.19,1.85+lift,.34,.3)
  }
 }else{
  // Director: suspended drive, gimballed halo and folding blade wings.
  part(0,.97+hover,0,.92,.82,.86,dark,0,6)
  for(let k=0;k<5;k++){
   let d=.61-.072*k+.036*S(clock*6+k)
   part(0,.69+hover-.095*k,0,d,.056,d,k%2?hot:alloy,k%2,10)
  }
  part(0,.29+hover,0,.18,.63+.11*pulse,.18,hot,1,7)
  for(let k=0;k<22;k++){
   let t=k*Math.PI/11+clock*.54
   let orbit=t=>[1.01*S(t),1.86+hover+.99*C(t),-.48+.27*S(t+clock)]
   rod(orbit(t),orbit(t+.25),k%3?.048:.092,k%3?hot:alloy,k%3?1:0)
  }
  for(let side of [-1,1]){
   for(let k=0;k<6;k++){
    let t=.29*k+.22*S(clock*2+k*.43)+.25*loading
    let root=[side*.42,shoulder+.12,-.17],tip=[side*(.62+1.05*S(t)),shoulder+.32+1.16*C(t),-.51+.37*ready]
    limb(root,tip,.175,.246,k%2?0x604872:0xd9cbbe,8)
    rod(tip,[tip[0],tip[1]-.18,tip[2]+.12],.054,hot,1)
   }
   let gunY=1.04+hover+.23*S(clock*2+side)
   actuator([side*.36,shoulder,0],[side*.74,gunY,.32],.14)
   lens(side*.74,gunY,.49,.42+.1*ready)
  }
  part(0,2.01+hover,.04,.53,.78,.55,0xd8ccae,0,6)
  lens(0,2.04+hover,.28,.37)
 }
 part(0,shoulder,0,1.12,.78,.78,shell,0,8)
 for(let side of [-1,1]){
  limb([side*.45,shoulder+.25,.15],[side*.26,1.27,.34],.23,.27,alloy,8)
  if(!v.broken)part(side*.126,1.45,.4,.24,.44,.17,0xbb8042,0,9)
 }
 if(v.broken){
  part(0,1.45,.39,.53,.53,.16,dark,0,11)
  part(0,1.45,.49,.39,.39,.11,0x12eeff,1,7)
  part(0,1.45,.56,.17,.17,.06,0xddffff,1,1)
 }else part(0,1.45,.495,.42,.046,.028,hot,1,9)
 continue
 }
 let bulk=v.boss?1.45:sniper?.83:1.17
 part(0,.962+bob,0,.55*bulk,.32,.37,metal,0,7)
 part(0,1.23+bob,0,.475*bulk,.54,.357,0x151921,0,6)
 for(let k=0;k<4;k++)part(0,1.015+bob+k*.078,.148,.423*bulk,.095,.115,trim,0,8)
 part(0,1.44+bob,0,.897*bulk,.59,.542,shell,0,8)
 part(0,1.49+bob,.198,.65*bulk,.398,.255,metal,0,6)
 if(armored(v)){
 if(v.broken){
 part(0,1.44+bob,.37,.44,.36,.11,0x091e27,0,7)
 part(0,1.44+bob,.44,.32,.29,.07,0x00eaff,1,7)
 part(0,1.44+bob,.49,.16,.15,.04,0xcfffff,1,7)
 }else{
 for(let side of [-1,1]){
 part(.16*side,1.44+bob,.37,.30,.39,.12,0xa67745,0,8)
 part(.16*side,1.44+bob,.44,.22,.05,.02,0xffbe47,1,0)
 }}
 }else{
 part(0,1.423+bob,.328,.158,.158,.076,trim,0,3)
 part(0,1.423+bob,.371,.102,.102,.027,eye,1,3)}
 part(0,1.69+bob,-.207,.453,.297,.278,metal,0,8)
 part(.21,1.97+bob,-.221,.027,.575,.028,trim,0,6)
 part(0,1.73+bob,.051,.276,.29,.268,metal,0,6)
 // Recessed visor with separate cheek plates and a jaw respirator.
 // Distinct helmet silhouettes remain visible outside the scope.
 if(sniper){
  for(let side of [-1,1]){
   limb([side*.196,2.03+bob,.04],[side*.33,2.42+bob,-.12],.084,.094,metal,8)
   limb([side*.32,2.39+bob,-.112],[side*.35,2.49+bob,-.15],.038,.04,eye,10)
  }
  part(-.104,1.959+bob,.398,.213,.213,.126,metal,0,11)
  part(-.104,1.959+bob,.466,.164,.164,.021,0xcf59ff,1,11)
  part(-.104+.038*S(clock*3),1.959+bob,.484,.053,.104,.013,0x231232,0,7)
 }else if(medic){
  part(0,2.17+bob,.15,.31,.21,.21,metal,0,8)
  part(0,2.2+bob,.262,.19,.05,.02,0x68ffb2,1)
  part(0,2.2+bob,.262,.05,.16,.02,0x68ffb2,1)
 }else if(v.kind==='trooper'){
  for(let k=0;k<5;k++){
   const h=2.34-.012*k*k+bob
   limb([0,2.11+bob,.23-k*.083],[0,h,.19-k*.09],.092,.078,metal,8)
   part(0,h,.19-k*.09,.094,.044,.061,eye,1,8)
  }
 }
 let nod=.025*S(clock*2+v.r)+.026*stride
 part(0,1.94+bob,.065,.506,.541,.528,metal,0,7)
 part(0,2.067+bob,.072,.61,.33,.59,shell,0,16)
 for(let side of [-1,1]){
  const plate=sniper?0x57315c:v.elite?0xc17829:0x414f60
  part(side*.55*bulk,1.646+bob,-.048,sniper?.32:.49,.43,.68,plate,0,17)
  part(side*.566*bulk,1.58+bob,.242,.206,.077,.053,metal,0,9)
  part(side*.566*bulk,1.58+bob,.277,.147,.027,.011,eye,1,9)
  if(!depth&&H(X-x,Z-z)<13){
   // Flexible cheek hoses and segmented breather.
   const p=[side*.16,1.79+bob,.36],q=[side*.245,1.71+bob,.323]
   limb(p,q,.046,.046,trim,10)
   limb(q,[side*.30,1.65+bob,.21],.052,.049,metal,10)
   part(side*.266,1.98+bob,.11,.115,.246,.214,trim,0,17)
   for(let k=0;k<3;k++)part(side*.54*bulk,1.692+bob+k*.043,.257-k*.022,.139,.018,.051,metal,0,9)
  }
 }
 part(0,1.796+bob,.359,.164,.17,.094,0x151e27,0,16)
 for(let k=0;k<3;k++)part(0,1.764+bob+k*.038,.411,.122-.012*k,.014,.025,trim,0,9)
 part(0,1.96+bob,.264,.457,.186,.213,0x0a1119,0,12)
 part(0,1.78+bob,.29,.241,.19,.158,0x313942,0,6)
 for(let side of [-1,1]){
 limb([side*.232,1.953+bob,.246],[side*.126,1.745+bob,.318],.124,.124,shell,8)
 limb([side*.24,2.047+bob,.245],[side*.024,1.987+bob,.38],.086,.08,trim,8)
 part(side*.091+nod,1.948+bob,.363,.129,.049,.043,eye,1,7)
 part(side*.089+nod,1.953+bob,.382,.05,.021,.012,0xffe6bb,1,7)
 part(side*.115,1.786+bob,.354,.11,.11,.12,metal,0,13)
 }
 for(let k=-2;k<=2;k++)part(k*.027,1.795+bob,.375,.014,.102,.022,trim,0,10)
 for(let side of [-1,1]){
 if(sniper){
 limb([side*.29,1.65+bob,-.14],[side*.62,.45+bob,-.32+stride*.14],.4,.19,0x55174b,8)
 part(side*.44,1.55+bob,.12,.27,.31,.29,0x7f3374,0,8)
 }else{
 for(let k=0;k<3;k++){
 let q=side*(.22+.062*k)
 limb([q,1.11+bob+.12*k,.21],[side*.076,1.08+bob+.12*k,.34],.087,.078,v.boss?0xffc87d:0xae774e,8)}
 limb([side*.42*bulk,1.63+bob,0],[side*.68*bulk,1.99+bob,-.06],.157,.178,0xf9c481)
 }
 if(v.boss||v.kind==='trooper'){
 let piston=side*.27*bulk
 limb([piston,.23+(.24*pace*max(0,side*C(cycle))),stride*side*.34],[piston,.81+bob,.05],.103,.13,0x8d9ba4,3)
 part(side*.46*bulk,1.66+bob,-.205,.29,.42,.42,0x232732,0,8)
 for(let k=0;k<3;k++)part(side*.46*bulk,1.58+bob+.066*k,.02,.24,.025,.034,0xff3b0e,1,4)
 part(side*.18,1.34+bob,.32,.116,.32,.05,0x22232a,0,8)
 for(let j=0;j<3;j++)part(side*.18,1.27+bob+j*.063,.356,.076,.023,.022,0xff8212,1,0)
 if(v.boss){
 limb([side*.54,1.3+bob,-.25],[side*.85,2.35+bob,-.47],.19,.19,0x252630,3)
 part(side*.85,2.36+bob,-.47,.2,.085,.19,0xff5312,1,8)
 }
 limb([side*.16,2.06+bob,.12],[side*.26,2.24+bob,-.14],.098,.11,metal,6)
 part(side*.238,2.1+bob,.109,.148,.101,.17,0x812e1a,0,8)}
 let visor=sniper?0x982dc1:v.boss?0xffae25:0xff4520
 limb([side*.04,2.035+bob,.301],[side*.25,2.075+bob,.16],.108,.132,shell,8)
 part(side*.163,1.82+bob,.323,.119,.134,.113,trim,0,3)
 part(side*.163,1.82+bob,.384,.082,.087,.021,metal,0,3)
 limb([side*.054,1.55+bob,.342],[side*.34*bulk,1.64+bob,.255],.048,.047,visor,1)
 part(side*.314*bulk,1.05+bob,.153,.139,.231,.201,0x373435,0,8)
 if(sniper){
 part(0,1.958+bob,-.02,.61,.62,.52,0x302640,0,7)
 limb([side*.22,1.68+bob,-.09],[side*.57,.49+bob,-.32],.47,.19,0x423756,8)
 part(side*.128,1.972+bob,.397,.125,.125,.11,metal,0,13);part(side*.128,1.972+bob,.459,.075,.075,.02,0xff58ff,1,11)}
 if(v.boss){
 limb([side*.49,1.61+bob,-.14],[side*.68,2.21+bob,-.29],.33,.29,0x621218,8)
 part(side*.73,1.15+bob,.49,.43,.38,.45,0xbb3517,0,8)
 part(side*.59,1.871+bob,-.07,.488,.436,.586,metal,0,8)
 for(let k of [-1,1])for(let n of [-1,1])part(side*.59+k*.094,1.871+bob+n*.084,.231,.121,.121,.11,visor,1,3)}
 let l=stride*side,lift=playing?.24*pace*max(0,side*C(cycle)):0
 let ankle=[side*.217,.142+lift,l*.346],knee=[side*(.22+.12*lift),.519+.38*lift,.134+l*.164+lift*.67],hip=[side*.178,.972+bob,.015]
 limb([hip[0]*1.34,hip[1],hip[2]],[knee[0]*1.37,knee[1],knee[2]],.064,.069,trim,10)
 limb([knee[0],knee[1],knee[2]-.082],[ankle[0],ankle[1],ankle[2]-.091],.103,.103,trim,10)
 limb(knee,hip,.311*bulk,.33,shell);limb(ankle,knee,.246*bulk,.282,metal)
 part(...knee,.276,.231,.294,trim,0,7)
 part(side*.219,knee[1],knee[2]+.094,.227,.255,.178,shell,0,8)
 part(side*.217,.126+lift,l*.346+.057,.274,.248,.48,metal,0,17)
 part(side*.217,.058+lift,l*.346+.091,.309,.098,.53,0x161c24,0,9)
 part(side*.217,.156+lift,l*.346+.239,.282,.15,.21,shell,0,16)
 part(side*.217,.323+lift*.7,l*.258+.19,.234,.304,.137,shell,0,17)
 part(side*.208,1.45+bob,.302,.15,.089,.029,metal,0,8)
 for(let n=0;n<3;n++)part(side*.2,1.428+bob+n*.021,.324,.101,.009,.021,trim,0,0)
 part(side*.206,1.922+bob,.078,.103,.224,.218,trim,0,7)
 part(side*.235*bulk,1.53+bob,.245,.348*bulk,.253,.155,shell,0,8)
 let sh=[side*.445*bulk,1.534+bob,0],el=[side*.54*bulk,1.127+bob-.06*l,.114-.17*l],hand=sniper?[.18,1.39+bob,side<0?.685:.326]:[side*.459*bulk,1.29+bob-.067*l,.58-.085*l]
 limb(el,sh,.248*bulk,.27,metal);limb(hand,el,.243*bulk,.262,shell)
 part(...sh,.435*bulk,.399,.467,shell,0,8)
 part(sh[0],sh[1]-.078,.032,.449*bulk,.071,.477,metal,0,7)
 part(sh[0],sh[1]+.049,.207,.27,.126,.052,metal,0,8)
 for(let t of [-1,1])part(sh[0]+t*.145,sh[1]-.03,.19,.035,.035,.06,trim,0,3)
 limb([side*.155,.27+lift,l*.346+.06],[side*.16,.5,.1+l*.164],.073,.07,trim,3)
 part(side*.239,.884+bob,.148,.173,.198,.161,metal,0,8)
 part(side*.239,.912+bob,.23,.126,.055,.031,trim,0,8)
 for(let n=0;n<3;n++)part(side*.218,.35+lift*.6+n*.038,l*.206+.13,.142,.025,.086,metal,0,8)
 part(...el,.243,.241,.25,trim,0,1)
 part(...hand,.219,.214,.237,metal,0,7)
 for(let j=-1;j<=1;j++)part(sh[0]+j*.065,sh[1]+.049,.22,.028,.076,.025,eye,1,1)
 if(v.boss){
 limb([side*.39,1.59,-.188],[side*.674,2.073,-.12],.45,.44,metal)
 for(let j=0;j<3;j++){part(side*(.443+j*.136),2.014,.012,.152,.152,.51,trim,0,3);part(side*(.443+j*.136),2.014,.278,.102,.102,.026,eye,1,3)}}
 if(!sniper){part(hand[0],hand[1]+.024,.653,.27*bulk,.271*bulk,.55,metal,0,3)
 for(let j=0;j<3;j++)part(hand[0],hand[1]+.024,.76+j*.07,.278*bulk,.278*bulk,.029,trim,0,3)
 part(hand[0],hand[1]+.024,.941,.17,.17,.039,0x12141b,0,3)
 for(let k=0;k<3;k++){let a=k*2.094+clock*(v.cd<.45?9:1)
 part(hand[0]+.074*S(a),hand[1]+.024+.074*C(a),.957,.071,.071,.134,0x343846,0,3)
 part(hand[0]+.074*S(a),hand[1]+.024+.074*C(a),1.026,.042,.042,.012,v.cd<.42?0xff7221:0x0a0d11,v.cd<.42?1:0,3)}}
 }
 if(sniper){
 part(.18,1.487+bob,.49,.183,.185,.791,metal,0,6)
 part(.18,1.481+bob,.868,.084,.084,1.07,trim,0,3)
 part(.18,1.63+bob,.395,.144,.144,.372,metal,0,3)
 part(.18,1.63+bob,.59,.118,.118,.045,eye,1,3)
 part(.18,1.481+bob,1.311,.143,.143,.277,metal,0,3)}
 }
 g.uniform1f(armor,0);if(ring>0)for(let i=0;i<40;i++)box(x+S(i*.157)*6*(1-ring/.45),.38,z+C(i*.157)*6*(1-ring/.45),.44,.14,.44,0x33eefa,0,1,1)
 if(beam?.origin&&!depth)bone(beam.origin,[beam.x,beam.y,beam.z],.055,.055,0x5afaff,1,1)
 else if(beam&&!beam.origin)for(let j=1;j<30;j++)box(x+(beam.x-x)*j/30,2.3+(beam.y-2.3)*j/30,z+(beam.z-z)*j/30,.06,.06,.06,0xffdf58,0,1)
 if(build.grenade){
 let q=build.grenade
 box(q.x,q.y,q.z,.22,.22,.4,0xffc124,Math.atan2(q.a,q.b),1,7)
 for(let k=1;k<7;k++)box(q.x-q.a*k*.006,q.y-q.rise*k*.006,q.z-q.b*k*.006,.08,.08,.08,0xff6324,0,1)
 }
 for(let q of shots){box(q.x,q.y,q.z,.32,.32,q.heavy?1.9:.94,q.heavy?0xff26b3:0xff5123,Math.atan2(q.a,q.b),1,1);box(q.x,q.y,q.z,.28,.28,.53,0xffff88,0,1)}
 if(depth)return;g.uniform1f(heldLoc,1)
 if(!playing){c.clearRect(0,0,W,Y)
 for(let i=1;i<94;i++){let X=(i*743+clock*(15+i%17))%W,A=Y-((i*173+clock*(10+i%34))%Y)
 c.fillStyle=sector===1?'#fff9':'#ffbd6088';c.fillRect(X,A,1+i%3,2+i%4)}
 return}
 if(!throughScope()){g.uniform1f(u.fov,1.38);g.clear(g.DEPTH_BUFFER_BIT);g.uniform3f(u.eye,0,0,0);g.uniform4f(u.cam,1,0,1,0)
 let scoped=(aim||zoom)&&!reload,progress=reload?clamp(1-reload/span,0,1):0
 let ease=(a,b)=>{let t=clamp((progress-a)/(b-a),0,1);return t*t*(3-2*t)}
 let anim=ease(0,.19)-ease(.78,1),out=ease(.15,.39)-ease(.48,.74),bolt=ease(.65,.77)-ease(.79,.91)
 let tilt=[-.88,.58,1.05,-.47][gun]*anim
 let rollC=C(tilt),rollS=S(tilt)
 let y=(gun===3?-.445:-.377)+.009*S(walk*2)+kick*.083+anim*[.214,.18,.206,.182][gun],r=scoped?0:-.185+anim*[.43,.26,-.32,.55][gun]
 const offsetX=scoped?0:[.271,.265,.261,.179][gun]
 const breech=(gun===3?.94:.86)+kick*.025+anim*.16
 function weapon(i,h,j,w,b,d,col,mesh=0,l=0){
 if(mesh===4)mesh=12
 else if(mesh===3)mesh=11
 else if(!mesh&&min(w,b,d)>.009)mesh=9
 let xx=i*rollC-h*rollS,yy=h*rollC+i*rollS
 if(anim){g.uniformMatrix3fv(basisLoc,false,[C(r)*rollC,rollS,-S(r)*rollC,-C(r)*rollS,rollC,S(r)*rollS,S(r),0,C(r)]);g.uniform1f(customLoc,1)}
 box(offsetX+xx*C(r)+j*S(r)+.011*C(walk)*(scoped?0:1)-anim*.21,y+yy+.055*j*kick,breech+j*C(r)-xx*S(r)-kick*.125,w,b,d,col,r,l,mesh)
 if(anim)g.uniform1f(customLoc,0)}
 let black=0x101921,gray=0x556271,accent=charge[gun]?0xffc319:gun?0xff5e26:0x42e6ff
 if((!gun&&build.rivet)||(gun===2&&build.tesla)){
  const hot=gun?0x66faff:0xff7518
  weapon(0,0,-.03,.235,.216,.69,black,18)
  weapon(0,0,-.342,.176,.175,.12,gray,3)
  for(let side of [-1,1]){
   weapon(side*.118,.052,.11,.064,.135,.87,gun?0x326284:0xa65220,4)
   for(let i=0;i<7;i++)weapon(side*.117,.074,-.23+i*.068,.085,.132,.032,i%2?gray:hot,gun?3:4,i%2?0:1)
   weapon(side*.092,.159,-.165,.034,.079,.042,hot,4,1)
  }
  if(gun){
   for(let side of [-1,1])weapon(side*.094,.093,.52,.066,.066,.44,hot,3,1)
  }else{
   weapon(0,.049,.46,.17,.17,.51,gray,3)
   weapon(0,.127,-.035,.05,.05,.54,hot,4,1)
  }
 }else if(!gun){
 weapon(0,0,.04,.205,.21,.81,black,4)
 weapon(0,.024,-.211,.219,.176,.53,0x30534c,18)
 weapon(0,.087,-.265,.201,.054,.35,black,4)
 for(let side of [-1,1]){
 weapon(side*.11,.023,-.17,.048,.121,.211,gray,4)
 for(let j=0;j<5;j++)weapon(side*.132,.032,-.22+j*.021,.017,.068,.009,black)
 weapon(side*.091,.192,-.025,.037,.105,.128,gray,4)}
 // Recessed aperture, concentric seals and elevation drum.
 weapon(0,.219,-.139,.218,.195,.128,black,14)
 weapon(0,.219,-.198,.213,.188,.029,0x586471,15)
 weapon(0,.219,-.207,.169,.151,.016,black,15)
 weapon(0,.219,-.081,.012,.012,.016,accent,1,1)
 weapon(-.116,.216,-.138,.056,.072,.067,black,13)
 weapon(-.116,.216,-.175,.039,.05,.008,gray,11)
 for(let k=0;k<3;k++)weapon(-.11,.21,-.12-k*.015,.074,.046,.007,gray,11)
 weapon(0,.108,-.315,.185,.058,.08,black,4)
 for(let k=-1;k<=1;k++)weapon(k*.048,.116,-.357,.034,.02,.007,burstLeft&&k>=burstLeft-1?gray:accent,4,1)
 weapon(0,.073,.04,.22,.082,.69,0x4a574a,4)
 weapon(0,.02,.58,.094,.094,.51,gray,3)
 weapon(0,.02,.8,.135,.135,.18,black,3)
 for(let i=0;i<14;i++)weapon(0,.129,.44-i*.046,.153,.023,.024,black,12)
 weapon(0,.069,.56,.159,.14,.54,0x27343b,13)
 for(let k=0;k<7;k++)weapon(0,.069,.386+k*.044,.175,.157,.026,black,15)
 for(let i of [-1,1])weapon(.065*i,.052,-.472,.037,.037,.014,gray,11)
 for(let i=0;i<6;i++)weapon(-.112,.071,.092+i*.049,.01,.026,.032,black)
 weapon(-.107,.01,-.134,.018,.037,.19,accent,0,1)
 weapon(0,-.127,.38,.24,.18,.27,0x594835,1)
 weapon(0,-.177-out*.32,.025,.136,.338,.222,gray,4)
 for(let k=0;k<3;k++)weapon(-.066,-.18-out*.32,k*.052-.039,.012,.23,.023,black)
 weapon(-.112,.057,-.031-bolt*.21,.08,.041,.063,gray)
 if(anim)weapon(-.065,-.268-out*.32,.025,.219,.169,.22,0x5b4832,1)
 }else if(gun===2){
 weapon(0,.027,-.02,.214,.172,.67,0x232832,4)
 weapon(0,.084,.016-.092*kick,.226,.088,.629,0x9a6928,4)
 weapon(0,.132,.012-.092*kick,.127,.019,.49,black,12)
 for(let k=0;k<8;k++)weapon(0,.14,.205-.031*k,.116,.021,.016,gray,12)
 for(let side of [-1,1]){
 weapon(side*.067,.149,-.216,.039,.065,.085,black,12)
 weapon(side*.067,.161,-.261,.018,.018,.006,0xfaffac,11,1)
 }
 weapon(0,.026,-.347,.215,.176,.086,0x886024,7)
 weapon(0,.025,-.39,.173,.129,.032,black,4)
 for(let k=0;k<5;k++)weapon(-.06+.03*k,.027,-.411,.016,.069,.01,ammo[gun]/cap[gun]>k*.2?0xbeff29:gray,0,1)
 for(let side of [-1,1]){
 weapon(side*.117,.057,-.21,.054,.106,.249,0xffa814,8)
 for(let k=0;k<3;k++)weapon(side*.137,.062,-.286+k*.041,.024,.094,.023,black,4)}
 weapon(0,.04,.403,.114,.108,.3,black,3)
 for(let j=0;j<6;j++)weapon(0,.04,.45+.024*j,.139,.139,.012,gray,3)
 for(let side of [-1,1]){
 weapon(side*.077,.18,-.046,.022,.126,.077,black)
 weapon(side*.109,.04,-.156,.023,.034,.16,0xfeca38,0,1)
 for(let i=0;i<7;i++)weapon(side*.115,.077,.06+i*.029,.009,.051,.014,black)}
 weapon(0,.127,.29,.042,.081,.041,0xbcff18,4,1)
 weapon(0,.178,-.057,.018,.018,.03,0x76ff45,3,1)
 weapon(0,-.065,.2,.184,.27,.116,black,4)
 weapon(.208+out*.44,.03,-.042,.401,.085,.152,gray,4)
 weapon(.379+out*.44,.03,-.042,.075,.1,.17,0xe7a321,4)
 if(anim)weapon(.41+out*.44,.032,-.045,.191,.18,.225,0x473d2a,1)
 weapon(-.09,-.085,.19,.17,.22,.24,0x473d2a,1)
 }else if(gun===3){
 weapon(0,0,.147,.28,.19,1.064,0xbcccd8,18)
 for(let side of [-1,1]){
 weapon(side*.149,.043,-.187,.093,.185,.489,0xe0e8f4,8)
 for(let k=0;k<4;k++)weapon(side*.149,.015+k*.027,-.429,.057,.013,.021,cd<k*.25?0x7cf7ff:0x403453,4,1)}
 weapon(0,.251,-.19,.288,.288,.14,0x333f4a,13)
 weapon(.131,.251,-.14,.127,.123,.122,black,1)
 weapon(0,.388,-.123,.109,.089,.11,black,4)
 let pull=ease(.16,.33)-ease(.65,.86)
 weapon(-.204,.019,-.06-pull*.29,.195,.045,.061,gray,3)
 weapon(-.234,.019,-.06-pull*.29,.098,.098,.098,black,1)
 weapon(-.152-out*.21,.061,.12,.085,.085,.315,0x79efff,3,1)
 if(anim)weapon(-.279,.03,-.06-pull*.29,.187,.191,.201,0x584739,1)
 weapon(0,.078,.49,.104,.104,1.16,0xb8ecff,3,1)
 for(let side of [-1,1]){
 weapon(side*.117,.074,.39,.078,.126,1.22,0x6d7884,4)
 weapon(side*.13,.128,.385,.025,.021,1.06,0x68dafa,0,1)
 for(let j=0;j<9;j++)weapon(side*.145,.04,-.18+.056*j,.048,.16,.026,black)}
 weapon(0,.18,.023,.12,.17,.29,black)
 weapon(0,.251,-.03,.216,.216,.52,gray,13)
 for(let j=0;j<5;j++)weapon(0,.251,-.288+.026*j,.25,.25,.022,black,15)
 weapon(0,.251,-.318,.259,.259,.063,0x18222e,14)
 weapon(0,.251,-.347,.246,.246,.018,gray,15)
 weapon(0,.251,-.339,.193,.193,.019,0x143651,11,1.6)
 weapon(0,.251,-.354,.188,.188,.012,black,15)
 for(let k=0;k<12;k++){
 let a=k*Math.PI/6
 weapon(.111*C(a),.251+.111*S(a),-.357,.006,.008,.006,k%3?0x667484:0xffdb85,1)
 }
 weapon(-.147,.251,-.186,.079,.104,.091,black,13)
 weapon(0,.383,-.16,.097,.07,.095,gray,10)
 }else{
 weapon(0,0,-.084,.325,.221,.42,0x563227,18)
 weapon(0,-.012,-.227,.29,.168,.32,0x503126,4)
 weapon(0,.038,-.156,.34,.09,.07,black,4)
 for(let j=0;j<5;j++)weapon(0,-.043,-.244-j*.026,.297,.117,.01,0x261e18,4)
 for(let side of [-1,1]){
 weapon(side*.081,.074,.302,.156,.156,.97,0x35434d,13)
 for(let k=0;k<5;k++)weapon(side*.081,.074,.24+k*.042,.161,.161,.016,0x192127,15)
 for(let j of [-.15,.13,.48,.51,.54,.65,.78])weapon(side*.081,.074,j,.17,.17,.046,black,3)
 let extraction=side<0?ease(.12,.26)-ease(.33,.54):ease(.29,.46)-ease(.57,.77)
 weapon(side*.081,.074,-.188-extraction*.199,.115,.115,.022,0xc79144,3)
 if(extraction>0)weapon(side*.081,.074,-.177-extraction*.099,.107,.107,.199*extraction,0xa33927,3)
 weapon(side*.081,.074,-.2-extraction*.199,.042,.042,.02,black,3)}
 for(let k=0;k<3;k++){
 weapon(-.177,.015,-.21+k*.083,.07,.172,.07,0x922d1a,10)
 weapon(-.177,.095,-.21+k*.083,.073,.047,.074,0xc5944a,10)
 weapon(-.177,.121,-.21+k*.083,.032,.008,.032,gray,10)}
 weapon(0,.156,.39,.032,.02,.67,black)
 weapon(0,.18,.69,.031,.047,.035,accent,0,1)
 let pump=.4-.19*bolt-.22*max(0,S((.78-cd)*7))*(cd>.31?1:0)
 weapon(0,-.086,pump,.37,.147,.39,0x894020,4)
 for(let j=0;j<7;j++)weapon(0,-.084,pump-.16+j*.05,.38,.157,.024,black)
 weapon(-.163,-.08,pump,.19,.18,.28,0x443d38,1)
 }
 // Instrument panel fixed to the breech, animated with the weapon during reloads.
 const rear=gun===3?-.25:-.306
 const meterX=gun===3?-.139:-.107,meterY=gun===3?.19:.174
 const gauge=(i,h,j,...args)=>weapon(i+meterX,h+meterY-.047,j,...args)
 gauge(.021,-.026,rear+.059,.129,.149,.152,black,18)
 const anodized=gun===1?0xb28140:gun===3?0xced7db:gun===2?0xb07b28:0x648989
 const signal=ammo[gun]<=cap[gun]*.2?0xff4423:charge[gun]?0xffbe27:gun===2?0xbaff6d:0x59ebff
 gauge(0,.047,rear,.176,.077,.038,anodized,18)
 gauge(0,.047,rear-.021,.157,.055,.014,0x070e16,9)
 for(let k=0;k<8;k++){
  const lit=k<Math.ceil(8*ammo[gun]/cap[gun])
  gauge((k-3.5)*.016,.047,rear-.03,.011,.029,.006,lit?signal:0x30414a,0,lit?1:0)
 }
 for(let side of [-1,1]){
  const ix=side*.071
  gauge(ix,.047,rear-.031,.012,.012,.006,0x9da2a6,11)
  gauge(ix,.047,rear-.035,.006,.006,.002,black,11)
 }
 // Support glove: curled finger joints, palm, knuckle guards and a wrist cuff.
 let grip=[-.13,-.184,-.123,-.162][gun],travel=gun===1?-.19*bolt-.21*max(0,S((.78-cd)*7))*(cd>.31?1:0):0
 let glove=0x292c2b
 for(let k=0;k<4;k++){
 let j=.24+.053*k+travel,h=-.056-.011*abs(k-1.6)
 weapon(grip,h,j,.066,.136,.055,glove,7)
 weapon(grip+.018,h+.061,j,.067,.067,.052,0x433e35,7)
 weapon(grip-.021,h-.012,j,.035,.059,.044,0x544d40,8)
 }
 weapon(grip+.018,-.15,.29+travel,.18,.21,.27,glove,7)
 weapon(grip+.044,-.228,.157+travel,.193,.315,.298,0x384039,6)
 weapon(grip+.036,-.199,.157+travel,.207,.073,.29,0x181f21,9)
 weapon(grip-.067,-.193,.15+travel,.026,.062,.09,gray,9)
 if(flash>0)for(let j of gun===1?[-.08,.08]:[0]){
 let muzzle=gun===2?.65:1,hot=[0x65efff,0xff5323,0xffbc18,0xb763ff][gun],size=[.16,.228,.125,.244][gun]*min(1,flash*19)
 for(let k=0;k<7;k++){
 let angle=k*.897+tm*43
 weapon(j+C(angle)*size*.52,.063+S(angle)*size*.52,muzzle+.06*(k%3),size*.53,size*.59,size*2.53,hot,1,1)}
 weapon(j,.063,muzzle-.045,size*1.16,size,gun===3?.91:.42,0xfff3ba,1,1)
 }
 }c.clearRect(0,0,W,Y);let mint='#ffcc58'
  if(flash>0){let glow=c.createRadialGradient(W*.60,Y*.64,1,W*.60,Y*.64,Y*.32);glow.addColorStop(0,'rgba(255,200,88,'+flash*8+')');glow.addColorStop(1,'transparent');c.fillStyle=glow;c.fillRect(0,0,W,Y)}
 function rect(a,b,w,h,col){c.fillStyle=col;c.fillRect(a,b,w,h)
 if(col==='#160f0efa'||col==='#1c1412ea'||col==='#35251ffc'){
 const fill=c.createLinearGradient(a,b,a+w,b+h)
 fill.addColorStop(0,'#152733');fill.addColorStop(1,'#09131c')
 c.fillStyle=fill;c.fillRect(a,b,w,h)
 c.fillStyle='#415667';c.fillRect(a,b,w,1)
 c.fillStyle=col==='#35251ffc'?'#61dcca':'#ffbc47';c.fillRect(a,b,4,h)
 c.fillStyle='#405369';for(let i=0;i<3;i++)c.fillRect(a+w-9-i*5,b+5,2,6)
 }}
 function txt(s,a,b,n=19,col='white'){c.fillStyle=col;c.font='800 '+n+'px Arial, sans-serif';c.shadowColor='#060b10';c.shadowOffsetY=1;c.fillText(s,a,b,a===W-242||a===W-252?205:W)}
 if(red>0){c.strokeStyle='rgba(255,40,20,'+red+')';c.lineWidth=80;c.strokeRect(0,0,W,Y)}
 for(let j=0;j<75;j++){
 let X=(j*439+clock*(sector===1?26:58))%W,A=(j*237+clock*(sector===1?96:17))%Y
 c.fillStyle=sector===1?'#f2fdff99':sector===2?'#8bcfff50':'#ffcc873b'
 c.fillRect(X,A,sector===2?1:2,sector===2?12:2)}
 c.save();c.globalCompositeOperation='lighter'
 function bloom(X,h,Z,radius,col){
 let A=X-x,B=Z-z,F=A*S(yaw)+B*C(yaw),U=h-eyeHeight(),D=F*C(pitch)+U*S(pitch)
 if(D<.65)return
 let L=H(A,B);for(let d=.35;d<L-.1;d+=.45)if(obstruction(x+A*d/L,eyeHeight()+U*d/L,z+B*d/L))return
 let focal=Y*.5*(throughScope()?(gun===3?6.9:4.14):aim||zoom?2.35:1.38)
 let u=W/2+(A*C(yaw)-B*S(yaw))*focal/D,v=Y/2-(U*C(pitch)-F*S(pitch))*focal/D
 let q=min(Y*.21,radius*focal/D)
 let gradient=c.createRadialGradient(u,v,0,u,v,q)
 gradient.addColorStop(0,col+'aa');gradient.addColorStop(.24,col+'48');gradient.addColorStop(1,col+'00')
 c.fillStyle=gradient;c.fillRect(u-q,v-q,q*2,q*2)
 }
 for(let v of bots)bloom(v.x,v.scout?v.y:v.boss?3.1:v.kind==="hound"?1.1+(v.air||0):(v.base||0)+1.93,v.z,v.cd<.4?.69:.34,v.ice?'#38aaff':v.kind==='medic'?'#23ff90':v.kind==='sniper'?'#ef48ff':'#ff4412')
 for(let q of shots)bloom(q.x,q.y,q.z,.66,'#ff6214')
 for(let q of particles)if(!q.spark&&q.t>.48)bloom(q.x,q.y,q.z,.41,'#ff8c22')
 c.restore()
 if(throughScope())optic();
 // Peripheral contrast and an injury pulse keep the center clear.
 if(!throughScope()){
  const low=clamp(1-hp/(maxhp()*.36),0,1)
  const shade=c.createRadialGradient(W*.5,Y*.47,Y*.3,W*.5,Y*.47,H(W,Y)*.55)
  shade.addColorStop(0,'transparent')
  shade.addColorStop(1,low>0?'rgba(160,18,5,'+(.24+low*(.25+.12*S(tm*6)))+')':'rgba(7,12,27,.32)')
  c.fillStyle=shade;c.fillRect(0,0,W,Y)
 }
 if(window.lowerActive){
  // Leave only the aiming reticle and physical scope on the upper display.
  if(!throughScope()){
   c.save();c.translate(W/2,Y/2);c.fillStyle=hit>0?'#ffad52':'#fff'
   c.shadowColor='#000';c.shadowBlur=3
   if(hit>0)c.rotate(.785)
   for(let i=0;i<4;i++){c.rotate(Math.PI/2);c.fillRect(6,-1,7,2)}
   c.restore()
  }
  return
 }
 if(reload||tagTime>0||charge[gun]){
 c.save();c.translate(W/2,Y*.72);c.textAlign='center'
 if(reload){
 rect(-162,-12,324,24,'#0b1424ed');let center=sweet[gun]
 if(!miss)rect(-150+300*(center-.078),-7,46.8,14,'#ffbf29')
 rect(-152+300*clamp(1-reload/span,0,1),-15,5,30,'white')
 rect(-162,17,324,33,'#09121fe8');txt(miss?'MISSED   /   RECOVERING':label('R1  /  R    •    TAP IN GOLD'),0,41,17,miss?'tomato':mint)
 }else txt(tagTime>0?tag:'2× DAMAGE   /   '+charge[gun]+' LEFT',0,12,18,mint)
 c.restore()}
 if(indicator>0){c.save();c.translate(W/2,Y/2);c.rotate(impactAngle-yaw);c.beginPath();c.arc(0,0,Y*.17,-1.91,-1.23);c.lineWidth=6;c.strokeStyle='rgba(255,75,32,'+min(1,indicator*3)+')';c.stroke();c.restore()}
 if(chain>0&&combo>1){txt(combo+'× CHAIN',30,181,19,mint);rect(32,208,120*chain/3.35,3,mint)}
 if(evade>0||bonus>0){c.save();c.textAlign='center';txt(evade>0?'EVADE   +25 PTS':'KILL CHAIN   +50 PTS',W/2,65,21,mint);c.restore()}
 txt(className(),30,149,15,classInfo(roleId())[6])
 txt(points+' PTS' ,30,125,18,mint)
 if(sent.startsWith('unavailable'))txt('Controller output unavailable',30,149,15,mint)
 if(bots.length){
 let t=Math.ceil(clockLeft)
 rect(260,24,152,53,'#1c1412ea');txt(stage<3?'NEXT WAVE':t?'TIME BONUS':'OVERTIME',270,44,14,mint)
 txt(stage===3?(t?'+'+t*20+' PTS':'CLEAR ALL'):t+' SEC',270,68,19,t<=5?'tomato':mint)
 rect(260,77,152*clockLeft/waveTime(),4,t<=5?'tomato':mint)}
 rect(24,24,227,70,'#1c1412ea');txt('ROUND '+wave+(build.endless?' / ∞':' / 12'),38,54,21,mint);txt('WAVE '+stage+'/3    •    '+bots.length+' LEFT',38,80,16)
 rect(25,Y-80,224,55,'#160f0efa')
 c.imageSmoothingEnabled=false;c.drawImage(faces[roleId()],26,Y-88,73,62)
 txt('HEALTH',108,Y-63,12,'#edb581');txt(hp,107,Y-34,29,hp>30?mint:'tomato')
 for(let k=0;k<9;k++)rect(171+7*k,Y-56,5,21,k<hp/maxhp()*9?(hp>30?'#ed4a21':'#ffad27'):'#4c372f')
 rect(W-259,Y-80,234,55,'#160f0efa');txt(dry()?'EMERGENCY': 'MAG + RESERVE',W-242,Y-64,12,'#edb581');txt(dry()?label('R2  /  ARC BACKUP'):reload?'RELOADING':gunName(gun)+'   '+ammo[gun]+' + '+reserve[gun],W-242,Y-35,21,mint)
 if(evolved(gun))txt(evolutions[gun][0],W-251,Y-149,17,'#70faff')
 const walker=bots.find(v=>v.boss)
 if(walker){
 let p=walker.strike,w=min(320,W*.32)
 c.save();c.textAlign='center'
 txt(p?'MORTAR   /   '+p.t.toFixed(1)+'s   /   '+(H(x-p.x,z-p.z)<3.6?'MOVE!':'CLEAR'):walker.ripple&&walker.ripple.r<H(walker.ripple.x-x,walker.ripple.z-z)+1?'SHOCKWAVE  /  JUMP':walker.mark||walker.ram||walker.broken?phaseNames[bossArena()]:districtBoss[bossArena()],W/2,103,18,p?'#ffb32c':'#fff0d5')
 rect(W/2-w/2,112,w,6,'#351c18');rect(W/2-w/2,112,w*walker.h/walker.full,6,'#ff4723');c.restore()
 }
 if(combatTime>0){c.save();c.textAlign='center';txt(combatMsg,W/2,Y*.41,18,'#79ffff');c.restore()}
 txt(!ammo[gun]&&!reserve[gun]?(dry()?'AIM AT TARGET':'EMPTY   /   FIRE TO SWITCH'):[build.rivet?'PIERCE  /  3 TARGETS':'3-ROUND BURST','BUCKSHOT',build.tesla?'CHAIN  /  6 M':'CLOSE RANGE  /  +SPEED','EXPLOSIVE  /  PIERCE'][gun],W-251,Y-124,15,mint)
 rect(W-259,Y-114,234,32,'#35251ffc');txt(label('△ / L1   ')+gunName(otherGun())+'   '+(ammo[otherGun()]+reserve[otherGun()]),W-252,Y-93,14,mint)
 if(altitude>0&&!jumps)txt(altitude>4?'HIGH CATWALK':'HIGH GROUND',28,Y-116,15,'#73eeff');if(jumps)txt(jumps===1?'AIR JUMP READY':'DOUBLE JUMP',28,Y-116,15,'#73eeff')
 txt(label('□')+' / G   GRENADE   '+(build.usedGL?'SPENT':'1 / ROUND'),28,Y-143,15,build.usedGL?'#c1ac9b':'#ffcb4e')
 txt(slideLeft?'SLIDING':tapLeft?'TAP AGAIN TO SLIDE':dash>0?'DASH   '+dash.toFixed(1):'DASH READY',28,Y-93,15,mint)
 c.save();c.translate(W-100,98);c.beginPath();c.arc(0,0,73,0,Math.PI*2);c.clip()
 rect(-74,-74,148,148,'#07151fe6')
 c.lineWidth=1.5;c.strokeStyle='#49737e'
 for(let r of [24,48,72]){c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke()}
 c.beginPath();c.moveTo(0,0);c.arc(0,0,72,-2.38,-.76);c.closePath();c.fillStyle='#68ecde23';c.fill()
 txt('▲',-7,5,15,mint)
 c.save();c.rotate(-yaw)
 for(let [a,b,w,d,h] of decks)rect((a-x-w/2)*1.06,(z-b-d/2)*1.06,w*1.06,d*1.06,h>4?'#ffab46bb':'#38efe099')
 c.restore()
 for(let v of bots){let A=v.x-x,B=v.z-z;c.fillStyle=v.boss?'#ffbb37':v.kind==='medic'?'#51f4ab':'#ff6049'
 c.beginPath();c.arc((A*C(yaw)-B*S(yaw))*1.06,-(A*S(yaw)+B*C(yaw))*1.06,v.boss?6:3.5,0,Math.PI*2);c.fill()}c.restore()
 c.save();c.translate(W/2,Y/2);if(hit>0)c.rotate(.785);if(!throughScope()||hit>0)for(let i=0;i<4;i++){c.rotate(Math.PI/2);rect(7,-1,10,2,hit>0?'tomato':'white')}
 c.textAlign='center'
 if(notice>0&&bots.length&&!bots.some(v=>v.boss))txt(districts[arena].route.toUpperCase()+'    •    '+districts[arena].name.toUpperCase(),0,-Y*.22,16,'#ffd884')
 if(bots.length&&clockLeft>0&&clockLeft<=3)txt((stage===3?'BONUS ENDS  ':'NEXT WAVE  ')+Math.ceil(clockLeft),0,-Y*.29,31,'#ffb236')
 else if((notice>0&&!bots.some(v=>v.boss))||!bots.length)txt(!bots.length?(stage<3?'WAVE CLEAR   /   NEXT IN '+max(0,Math.ceil(3-delay)):'UPGRADE IN '+max(0,Math.ceil(3-delay))):maps[arena]+'   /   WAVE '+stage+(wave%2||stage<3?'':'   '+districtBoss[arena]),0,-Y*.28,30);c.restore()
}
let prev=performance.now();audioStart()

function loop(now){if(leaving)return
 if(settings){
 let info=activeKey?('Press a button to check it   •   '+(lastDriver||'RUMBLE AVAILABLE')+(lastKey?'   /   '+lastKey:'')):'Press a button on the controller you want to use'
 if($('padInfo').textContent!==info)$('padInfo').textContent=info
 let label=!gyro?'GYRO OFF':now-motionAt<240?'GYRO READY':'GYRO • NO SIGNAL'
 if($('gyro').textContent!==label)$('gyro').textContent=label}
 let dt=min(.04,(now-prev)/1000);prev=now;controller(dt)
 if(playing)update(dt)
 if(loss)playTape(dt)
 else if(!panel){draw();if(playing)recordFrame()}
 requestAnimationFrame(loop)}
requestAnimationFrame(loop)
