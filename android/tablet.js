const touchDeck=document.createElement('div')
touchDeck.id='touchDeck'
touchDeck.hidden=true
document.body.append(touchDeck)
touchDeck.innerHTML='<style>#touchDeck{position:fixed;inset:0;z-index:999;touch-action:none;user-select:none}#touchDeck b{position:absolute;display:grid;place-items:center;transform:translate(-50%,-50%);width:10vh;height:10vh;min-width:58px;min-height:58px;border-radius:50%;background:#101a25a8;border:2px solid #ffffff78;color:white;font:900 14px Arial}#touchDeck .lit{background:#bd5519cf;border-color:#ffc547}#touchDeck #stick{width:20vh;height:20vh;background:#121e3040}#stick i{width:8vh;height:8vh;border-radius:50%;background:#ffe7ba77}#touchDeck #shoot{width:15vh;height:15vh;border-color:#ffae41;color:#ffdb91;font-size:20px}body{user-select:none;touch-action:manipulation}button{touch-action:manipulation}</style><b id="stick" style="left:14%;top:57%"><i></i></b>'
const fingers=new Map(),stickKnob=touchDeck.querySelector('i')
let scoped=false
for(const [name,left,top,fn] of [
 ['FIRE',89,56],['AIM',7,30,()=>scoped=!scoped],['DASH',25,67,dashPress],
 ['JUMP',77,68,jump],['SWAP',82,33,()=>swap(otherGun())],
 ['RELOAD',94,33,loadGun],['BOMB',25,40,launchGrenade],
 ['180°',68,69,()=>quickTurn()],['II',50,12,()=>stop('PAUSED',true)]
]){
 const b=document.createElement('b')
 b.textContent=name;b.style.left=left+'%';b.style.top=top+'%'
 if(name==='FIRE')b.id='shoot'
 b.onPress=fn
 touchDeck.append(b)
}
touchDeck.onpointerdown=e=>{
 e.preventDefault()
 const b=e.target.closest('b'),x=e.clientX,y=e.clientY
 if(editingTouch){
  if(b){fingers.set(e.pointerId,{b,x:x-b.offsetLeft,y:y-b.offsetTop});if(e.isTrusted)touchDeck.setPointerCapture(e.pointerId)}
  return
 }
 const mode=b?.id==='stick'?'move':b?.onPress?'button':b?.id==='shoot'?'fire':x<W*.42?'move':'look'
 fingers.set(e.pointerId,{mode,x,y,b,dx:0,dy:0})
 if(e.isTrusted)touchDeck.setPointerCapture(e.pointerId)
 b?.onPress?.()
}
touchDeck.onpointermove=e=>{
 const p=fingers.get(e.pointerId)
 if(editingTouch&&p){
  place(p.b,e.clientX-p.x,e.clientY-p.y)
  return
 }
 if(!p||!playing)return
 const dx=e.clientX-p.x,dy=e.clientY-p.y
 if(p.mode==='move'){
  const r=Math.max(Y*.095,Math.hypot(dx,dy))
  p.dx=dx/r;p.dy=-dy/r
 }else if(p.mode!=='button'){
  p.x=e.clientX;p.y=e.clientY
  if(turnTime)return
  const speed=touchPrefs.speed*(scoped?1.55:4.8)/W
  yaw+=dx*speed;pitch=clamp(pitch-dy*speed,-1.25,1.25)
 }
}
touchDeck.onpointerup=touchDeck.onpointercancel=touchDeck.onlostpointercapture=e=>fingers.delete(e.pointerId)
let tabletSensor=null
window.tabletMotion=(x,y,pad)=>{
 motionAt=performance.now()
 tabletSensor={x,y,time:motionAt,pad}
}
function touchFrame(dt){
 updateMonitor()
 if(settings){
  const guideNode=$('controllerGuide')
  if(guideNode.innerHTML.includes('<br>'))guideNode.innerHTML=guideNode.innerHTML.split('<br>')[0]
  const source=tabletSensor&&performance.now()-tabletSensor.time<240?(tabletSensor.pad?'PAD':'TABLET'):'NO SIGNAL'
  $('gyro').textContent=gyro?'GYRO • '+source:'GYRO OFF'
  if(tuningOpen||window.rumbleRoute)$('padInfo').textContent='Vibration / '+(window.rumbleRoute||'Press Test Damage')+'   •   Lower screen / '+(window.lowerActive?'Active':tuning.lower?'Not detected':'Off')
 }
 if(playing&&tabletSensor){
  if(scoped&&(!connected||forceTouch))zoom=true
  applyMotion(dt,{motion:tabletSensor})
 }
 if(!connected&&!playing&&menu.style.display!=='none'){
  for(const id of ['resume','start','rank','done','fx','sound','test']){
   const el=$(id),clean=el.textContent.replace(/^(?:[✕○△□]|L1|R1) +/,'')
   if(clean!==el.textContent)el.textContent=clean
  }
  if($('title').querySelector('b')&&!$('desc').textContent.includes('Double-tap'))
   $('desc').innerHTML='Campaign / 12 rounds across 6 arenas<br>Endless / Survive as long as you can<br>Double-tap Jump for air jump or Dash to slide.'
 }
 if(window.mobileController){pressedAndroid=0;syncButtons()}
 if(impulse){
  const n=impulse;impulse=0
  if(feedback&&!document.hidden&&(n===3||performance.now()>webHit)){
   if(n===3)webHit=performance.now()+620
   if(window.AndroidFeedback)AndroidFeedback.pulse(n)
   else {webHit=0;motor(n)}
  }
 }
 if(editingTouch)return
 touchDeck.hidden=!playing||window.lowerActive||(connected&&!forceTouch)
 if(touchDeck.hidden){fingers.clear();scoped=false;return}
 zoom=zoom||scoped

 for(const p of fingers.values()){
  if(p.mode==='move'){mx=p.dx;my=p.dy}
  if(p.mode==='fire')pfire=true
 }
 stickKnob.style.transform='translate('+mx*6+'vh,'+(-my*6)+'vh)'
 for(const b of touchDeck.children)if(b.tagName==='B')
  b.classList.toggle('lit',b.textContent==='AIM'?scoped:[...fingers.values()].some(p=>p.b===b))
}
$('exitGame').onclick=()=>location.href='/exit'
window.tabletBack=()=>{
 if(editingTouch)return closeLayout(false)
 if(playing)stop('PAUSED',true)
 else dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape'}))
}
window.tabletPause=()=>{
 fingers.clear()
 if(playing)stop('PAUSED',true)
 ac?.suspend()
}
let tabletTrack=Math.floor(Math.random()*3)
if(tabletTrack===Number(localStorage.lastOpening))tabletTrack=(tabletTrack+1+Math.floor(Math.random()*2))%3
localStorage.lastOpening=tabletTrack
function tabletMusic(){
 if(!clips[AUDIO.length-3+tabletTrack])return setTimeout(tabletMusic,500)
 const song=ac.createBufferSource(),level=ac.createGain()
 song.buffer=clips[AUDIO.length-3+tabletTrack];level.gain.value=.21
 song.connect(level).connect(bus)
 tabletTrack=(tabletTrack+1)%3
 song.onended=tabletMusic
 song.start()
}
let startedMusic=false
function startTabletAudio(){
 unlock()
 if(!startedMusic){startedMusic=true;tabletMusic()}
}
startTabletAudio()
document.addEventListener('pointerdown',startTabletAudio,{once:true,capture:true})
document.addEventListener('pointerdown',unlock,true)

$('quality').textContent='DETAIL • FAST'
let heldAndroid=0,pressedAndroid=0
function syncButtons(){
 const pad=window.mobileController
 pad.buttons=Array.from({length:16},(_,i)=>({pressed:!!((heldAndroid|pressedAndroid)&(1<<i))}))
}
window.androidPad=(index,id,held,edges,axes)=>{
 if(index==null){
  window.mobileController=null;heldAndroid=pressedAndroid=0
  return
 }
 heldAndroid=held
 if(editingTouch){
  if(window.mobileController)syncButtons()
  if(edges&2)closeLayout(false)
  else if(edges&1)closeLayout(true)
  return
 }
 if(!startedMusic||ac?.state==='suspended')startTabletAudio()
 pressedAndroid|=edges
 window.mobileController={id,index,mapping:'standard',axes}
 syncButtons()
}
const controls=[...touchDeck.querySelectorAll('b')]
const defaults={scale:1,alpha:1,speed:1,always:false,xy:controls.map(b=>[b.style.left,b.style.top])}
let editingTouch=false,touchPrefs=defaults
try{touchPrefs=JSON.parse(localStorage.srLayout)||defaults}catch{}
let forceTouch=touchPrefs.always
const bar=document.createElement('div')
bar.id='layoutBar';bar.hidden=true
bar.innerHTML=`<style>
#menu,#shop{overflow-y:auto;overscroll-behavior:contain}
#menu #mainlinks button,#menu #preferences button,#shop #actions button,#board button{min-height:48px!important;font-size:clamp(13px,1.31vw,17px)!important;padding:9px 7px!important}
#menu #mainlinks{gap:9px;flex-wrap:wrap}
#menu #pad{font-size:16px;max-width:63vw}
#menu #title{font-size:min(12vh,9vw)}
#menu #desc{font-size:18px;line-height:1.28}
#layoutBar:not([hidden]){position:fixed;z-index:1000;inset:auto 0 0;display:flex;align-items:center;justify-content:space-evenly;background:#111923fa;padding:12px 4px;border-top:2px solid orange;font:bold 16px Arial}
#layoutBar button{font:bold 16px Arial;min-height:48px;padding:10px;color:white;background:#374354;border:0;transform:none}
#layoutBar #saveLayout{background:#ffba43;color:#201512}
#layoutBar input{display:block;width:140px;height:32px;accent-color:orange}
#touchDeck.edit{background:#101722ed}
#touchDeck.edit:before{content:'DRAG BUTTONS TO MOVE';position:absolute;left:3%;top:4%;color:#ffc14e;font:bold 19px monospace;pointer-events:none}
</style>
<label>Size<input id="scale" type="range" min=".75" max="1.35" step=".05"></label>
<label>Opacity<input id="alpha" type="range" min=".3" max="1" step=".05"></label>
<label>Aim speed<input id="speed" type="range" min=".4" max="2" step=".05"></label>
<button id="always"></button><button id="resetLayout">Reset</button><button id="cancelLayout">Cancel</button><button id="saveLayout">Save</button>`
document.body.append(bar)
function place(b,x,y){
 const w=b.offsetWidth*Number($('scale').value)/2+2,h=b.offsetHeight*Number($('scale').value)/2+2
 b.style.left=clamp(x,w,W-w)/W*100+'%'
 b.style.top=clamp(y,h,Y-h-bar.offsetHeight)/Y*100+'%'
}
function previewTouch(){
 for(const b of controls){
  b.style.transform='translate(-50%,-50%) scale('+$('scale').value+')'
  b.style.opacity=$('alpha').value
  if(!touchDeck.hidden)place(b,b.offsetLeft,b.offsetTop)
 }
 $('always').textContent=forceTouch?'Touch always':'Touch auto'
}
function restoreLayout(data){
 for(const key of ['scale','alpha','speed'])$(key).value=data[key]
 forceTouch=data.always
 controls.forEach((b,i)=>[b.style.left,b.style.top]=data.xy[i])
 previewTouch()
}
function closeLayout(save){
 if(save){
  touchPrefs={scale:+$('scale').value,alpha:+$('alpha').value,speed:+$('speed').value,always:forceTouch,xy:controls.map(b=>[b.style.left,b.style.top])}
  localStorage.srLayout=JSON.stringify(touchPrefs)
 }
 editingTouch=false;fingers.clear();bar.hidden=touchDeck.hidden=true
 touchDeck.classList.remove('edit')
 restoreLayout(touchPrefs);guardPad()
}
restoreLayout(touchPrefs)
bar.oninput=previewTouch
$('always').onclick=()=>{forceTouch=!forceTouch;previewTouch()}
$('resetLayout').onclick=()=>restoreLayout(defaults)
$('saveLayout').onclick=()=>closeLayout(true)
$('cancelLayout').onclick=()=>closeLayout(false)
$('fullscreen').textContent='TOUCH LAYOUT'
$('fullscreen').onclick=()=>{
 editingTouch=true;bar.hidden=touchDeck.hidden=false
 touchDeck.classList.add('edit');restoreLayout(touchPrefs)
}
$('fx').addEventListener('click',()=>{if(!feedback)window.AndroidFeedback?.pulse(0)})
removeEventListener('resize',screenLabel)
document.removeEventListener('fullscreenchange',screenLabel)
function configureAndroid(){
 tabletSensor=null
 window.rumbleRoute=''
 window.AndroidFeedback?.configure(tuning.motion,tuning.motor,tuning.power,tuning.lower)
}
configureAndroid()
let monitorTime=0
const lowerStyle=document.createElement('style')
lowerStyle.textContent='body.dual #comms,body.dual #prize{visibility:hidden}'
document.head.append(lowerStyle)
function updateMonitor(){
 document.body.classList.toggle('dual',!!window.lowerActive&&playing)
 if(!window.lowerActive||performance.now()<monitorTime)return
 monitorTime=performance.now()+(playing?(reload?32:90):300)
 const blips=[]
 if(playing)for(const bot of bots){
  const a=bot.x-x,b=bot.z-z
  blips.push(Math.round(a*C(yaw)-b*S(yaw))|0,Math.round(-a*S(yaw)-b*C(yaw))|0)
 }
 const info={}
 if(playing){
  const boss=bots.find(b=>b.boss),strike=boss?.strike,next=otherGun()
  info.hp=hp/maxhp()
  info.score=points+' PTS'
  info.timer=!bots.length?(stage===3?'UPGRADE ':'NEXT ')+Math.ceil(3-delay):stage<3?'NEXT '+Math.ceil(clockLeft)+'s':clockLeft?'+'+Math.ceil(clockLeft)*20:'OVERTIME'
  info.zone=maps[arena]
  info.alt=gunName(next)+'  '+(ammo[next]+reserve[next])
  info.dash=slideLeft?'SLIDE':dash>0?'DASH '+dash.toFixed(1):'DASH READY'
  info.chain=chain>0&&combo>1?combo+'x CHAIN':jumps===1?'AIR JUMP':className()
  info.boss=boss?boss.h/boss.full:0
  info.label=boss?districtBoss[arena]:bots.length+' LEFT'
  info.warning=strike?(H(x-strike.x,z-strike.z)<3.6?'MOVE!  ':'CLEAR  ')+strike.t.toFixed(1)+'s':boss?.ripple?'JUMP!':boss?.mark?'DODGE!':''
  info.progress=reload?1-reload/span:-1
  info.sweet=miss?-1:sweet[gun]
  info.message=combatTime>0?combatMsg:tagTime>0?tag:charge[gun]?'DOUBLE DAMAGE  '+charge[gun]:!$('comms').hidden?$('comms').textContent:notice>0?districts[arena].route:''
  info.hit=indicator>0?impactAngle-yaw:99
 }
 AndroidFeedback.monitor(playing?'R'+wave+'   /   W'+stage:'SCRAP RUSH',
  playing?'HP '+Math.ceil(hp):paused?'PAUSED':'FIELD MONITOR',
  playing?(dry()?'BACKUP':gunName(gun)+'  '+ammo[gun]+' / '+reserve[gun]):'AWAITING DEPLOYMENT',
  playing,!!build.usedGL,blips.join(','),JSON.stringify(info))
}
window.lowerAction=i=>{
 if(!playing||hp<=0)return
 if(i===0)swap(otherGun())
 if(i===1)loadGun()
 if(i===2)launchGrenade()
}
