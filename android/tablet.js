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
 const mode=b?.onPress?'button':b?.id==='shoot'?'fire':x<W*.42?'move':'look'
 fingers.set(e.pointerId,{mode,x,y,b,dx:0,dy:0})
 if(e.isTrusted)touchDeck.setPointerCapture(e.pointerId)
 b?.onPress?.()
}
touchDeck.onpointermove=e=>{
 const p=fingers.get(e.pointerId)
 if(!p||!playing)return
 const dx=e.clientX-p.x,dy=e.clientY-p.y
 if(p.mode==='move'){
  const r=Math.max(Y*.095,Math.hypot(dx,dy))
  p.dx=dx/r;p.dy=-dy/r
 }else if(p.mode!=='button'){
  p.x=e.clientX;p.y=e.clientY
  if(turnTime)return
  const speed=(scoped?1.55:4.8)/W
  yaw+=dx*speed;pitch=clamp(pitch-dy*speed,-1.25,1.25)
 }
}
touchDeck.onpointerup=touchDeck.onpointercancel=touchDeck.onlostpointercapture=e=>fingers.delete(e.pointerId)
function touchFrame(){
 touchDeck.hidden=!playing||(connected&&!forceTouch)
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
 if(playing)stop('PAUSED',true)
 else dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape'}))
}
window.tabletPause=()=>{
 fingers.clear()
 if(playing)stop('PAUSED',true)
 ac?.suspend()
}
let tabletTrack=0
function tabletMusic(){
 if(!clips[AUDIO.length-3+tabletTrack])return setTimeout(tabletMusic,500)
 const song=ac.createBufferSource(),level=ac.createGain()
 song.buffer=clips[AUDIO.length-3+tabletTrack];level.gain.value=.21
 song.connect(level).connect(bus)
 tabletTrack=(tabletTrack+1)%3
 song.onended=tabletMusic
 song.start()
}
document.addEventListener('pointerdown',()=>{unlock();tabletMusic()},{once:true,capture:true})
document.addEventListener('pointerdown',unlock,true)

$('quality').textContent='DETAIL • FAST'
let forceTouch=false
$('fullscreen').textContent='TOUCH • AUTO'
$('fullscreen').onclick=()=>{
 forceTouch=!forceTouch
 $('fullscreen').textContent=forceTouch?'TOUCH • ON':'TOUCH • AUTO'
}

