document.currentScript.textContent='';let which=Number(location.hash.slice(1))||0
function check(ok,msg){if(!ok)throw Error(msg)}
function pad(bits=0){controller(.016,sony('DualSense HID',[0,0,0,0],bits))}
checkpoint=null;
check(weaponSprites.length===6&&new Set(weaponSprites).size===6,'unique gun sprites')
check(AUDIO[240]!==AUDIO[241]&&AUDIO[240]!==AUDIO[0]&&AUDIO[241]!==AUDIO[3],'unique shots')
for(let rig=0;rig<4;rig++){
 const recent=[]
 for(let j=0;j<60;j++){
  const k=chooseTaunt(rig,'trooper')
  check(k>=0&&!recent.includes(k)&&AUDIO[100+rig*20+k],'no quick repeats')
  recent.push(k);if(recent.length>7)recent.shift()
 }
 career.lines[rig]=[]
}
check(navRows().flat().includes($('infinite')),'endless menu')
careerView();check(!board.hidden&&document.querySelectorAll('.medals>div').length===10,'career screen');ranks()

check(AUDIO.length===calls.length+7+radioLines.length+asides.length+fatalLines.length+fieldLines.length+replies.flat().length+taunts.flat().length,'every call has audio')
check(radioPools[0].includes(59)&&fieldLines[19].includes('interns'),'interns restored')
for(let r=0;r<6;r++)for(let k=0;k<10;k++)check(replies[r][k]&&AUDIO[replySample(r,k)],'class response')
check(new Set(replies.flatMap((row,r)=>row.map((_,k)=>replySample(r,k)))).size===60,'unique reply samples')
;[28,29,30,31,54,56].forEach((clip,k)=>check(replyIndex(clip)===k+4,'event mapping'))
for(let [key,pool] of Object.entries(radioPools)){
 let previous=-1
 for(let pass=0;pass<20;pass++){
  let heardClips=new Set()
  for(let i=0;i<pool.length;i++){
   let {clip,text}=pickLine(Number(key))
   check(text&&AUDIO[clip]&&pool.includes(clip),'voiced subtitle '+key)
   check(pool.length===1||clip!==previous,'repeat at boundary '+key)
   heardClips.add(clip);previous=clip
  }
  check(heardClips.size===pool.length,'full quip rotation '+key)
 }
}
for(let k=0;k<12;k++){
 let previous=lastCall,cycle=calls.map(()=>nextCall())
 check(cycle[0]!==previous&&new Set(cycle).size===calls.length,'radio shuffle')
}
for(let [i,key] of ['HOUND','SNIPER','FUEL BLAST','WALKER MORTAR','DRONE','MEDIC','WALKER','TROOPER','SHOCKWAVE'].entries()){
 check(deathCall(key)[0]===19+i,'cause '+key)
 let fallback=deathCall(key)[0];check(fallback<11||fallback>=36,'repeat variety')
}
check(navRows().flat().includes($('fullscreen')),'screen option')

function selectDefault(m){
 choose(m,false)
 for(const id of pairs[m])choose(loadoutOptions().indexOf(id),false)
 choose(0,false)
}
for(let m=0;m<4;m++){
 showPanel('rig');selectDefault(m);check(gun===m&&hp===(m===1?135:100),'class '+m)
 {
  const timer=window.setTimeout,queue=[]
  try{
   window.setTimeout=fn=>queue.push(fn)
   rotations.set(0,{bag:[59],last:-1});radioUntil=0
   dispatchLine(0);queue.shift()()
   check($('comms').dataset.reply===rigs[m][0]&&$('comms').textContent===replies[m][0],'intern response '+m)
   dispatchLine(3);queue.shift()()
   check(chatter?.id===3&&!$('comms').dataset.reply,'urgent call interrupts reply')
   silenceRadio();queue.shift()()
   check(!chatter&&$('comms').hidden,'no stale speech')
  }finally{window.setTimeout=timer;radioUntil=0;rotations.clear()}
 }
 if(m===which){
  $('quality').click();check(!detail,'fast mode');draw()
  $('quality').click();check(detail,'high mode');draw()
  check(g.getError()===g.NO_ERROR,'quality switch rendering')
 }
 if(m===0){

 const target={x,y:1.65,z:z+2.5,h:26,full:26,kind:'trooper',r:1,cd:1}
 bots=[target];pad();pad(1)
 check(build.usedGL&&build.grenade,'square fires grenade');check(chatter?.id===11,'grenade quip');silenceRadio()
 stepGrenade(.03);draw();stepGrenade(.1)
 check(!build.grenade&&target.h<15,'grenade impact')
 pad();pad(1);pad();check(!build.grenade,'one per round')
 sendWave();check(build.usedGL,'no grenade between waves')
 bots=[];spawn();check(!build.usedGL,'new round grenade')
 let v={...target,x:0,z:-10,kind:'sniper',blinkIn:0,cd:2}
 bots=[v]
 check(sniperBlink(v,.03)&&v.blink,'telegraph')
 let start=[v.x,v.z]
 draw();sniperBlink(v,.34);draw()
 check(safeSpot(v,v.x,v.z)&&H(v.x-start[0],v.z-start[1])>3.9,'short teleport')
 sniperBlink(v,.4);check(!v.blink&&v.cd>=1.1,'blink recovery')
 wave=0;bots=[];spawn()
 }
 check(reserve.filter(Boolean).length===2&&ammo.filter(Boolean).length===2,'pair')
 swap(otherGun());check(gun===pairs[m][1],'secondary')
 for(let k=0;k<4;k++)if(!kit().includes(k)){swap(k);check(gun===pairs[m][1],'locked')}
 swap(otherGun());check(gun===m,'primary')
 for(let k=0;k<20;k++){stock();check(build.stock.every(i=>i<18||(i>=29&&i<=31&&rankLevel()>=[3,5,6][i-29])||kit().includes(Math.floor((i-18)/2))),'mods')}
 {
 const id=18+m*2
 build.mods[id]=1
 check(!evolved(m)&&upgradeHint(id+1).includes('UNLOCK'),'evolution preview')
 build.mods[id+1]=1
 check(evolved(m),'weapon pair')
 const v={x,y:1.22,z:z+3,kind:'trooper',h:10,full:10,cd:0}
 bots=[v]
 harm(v,4)
 check(v.broken&&coreHit(v,0,Math.atan2(1.45-eyeHeight(),2.6))&&!coreHit(v,.42,0),'exposed core')
 if(m===0){
 let u={...v,x:x+.1,h:10}
 bots.push(u);v.h=100
 let beforeAim=[yaw,pitch]
 yaw=0;pitch=Math.atan2(v.y-eyeHeight(),3)
 shoot();shoot();check(u.h===10,'no early arc')
 shoot();check(u.h===6,'chain lightning')
 ;[yaw,pitch]=beforeAim
 }else if(m===1){
 evolveHit(v,1);check(v.stunned===.65,'stun')
 let walker={...v,boss:true,stunned:0};evolveHit(walker,1);check(!walker.stunned,'walker resistance')
 }else if(m===2){
 ammo[m]=cap[m]-3;reserve[m]=4;v.h=0;evolveHit(v,2)
 check(ammo[m]===cap[m]&&reserve[m]===1,'conserve ammo')
 }else{
 shots=[{...v},{...v,x:x+9}];evolveHit(v,3)
 check(shots.length===1&&shots[0].x===x+9,'null radius');shots=[]
 }
 draw();check(g.getError()===0,'combat graphics')
 }
 ammo[m]=0;reserve[m]=2;loadGun();reload=span*(1-sweet[m]);loadGun()
 check(ammo[m]===2&&!reserve[m],'perfect')
 ammo.fill(0);reserve.fill(0);shoot();check(dry()&&ammo.every(n=>n===0),'dry')
 playing=false
}
{
 wave=4;stock();check(build.stock[2]>=26,'legendary')
 build.mods[build.stock[2]]=1
 wave=8;stock();check(build.stock[2]>=26&&!countMod(build.stock[2]),'no duplicate')
 let v={boss:true,salvo:0},oldHp=hp
 dash=0;mortar(v,.1);check(v.strike&&hp===oldHp,'warning')
 mortar(v,2);check(hp<oldHp&&!v.strike,'mortar hit')
 v.salvo=0;mortar(v,.1);v.strike.x+=5;oldHp=hp;mortar(v,2);check(hp===oldHp,'dodge')
 let i=cover.findIndex((_,i)=>fueled(i)),[a,b]=cover[i]
 bots=[{x:a+2,y:1,z:b,h:24,full:24,kind:'trooper'}]
 ignite(a,1,b);ignite(a,1,b)
 check(!fueled(i)&&bots[0].h===12,'single detonation')
 draw();check(g.getError()===0,'fuel rendering')
}
options();deploy(false);selectDefault(0);pad()
pad(4);update(.1);check(jumps===1&&altitude>0,'jump');pad();pad(4);update(.1);check(jumps===2,'double');pad();let speed=rise;pad(4);check(rise===speed,'no triple');pad()
for(let j=0;j<55;j++)update(.02)
check(!jumps&&!altitude,'land')
build.seed=0;let startYaw=yaw,p0=pitch;pad();pad(2048);for(let j=0;j<18;j++){pad(2048);stepTurn(.016);check(yaw>=startYaw&&yaw<=startYaw+Math.PI+.00001,'overshoot')}check(abs(yaw-startYaw-Math.PI)<.001&&pitch===p0,'turn')
pad();turnLock=0;smoothTurn=false;quickTurn();check(abs(yaw-startYaw-2*Math.PI)<.001,'snap');smoothTurn=true;yaw=startYaw+Math.PI;gx=180;gy=-180;motionAt=performance.now();pad(64);check(yaw>startYaw+Math.PI&&pitch>p0,'gyro');let still=yaw;pad();check(still===yaw,'gyro off');reset()
let runs=0
for(let m=0;m<6;m++){
 wave=m*2;bots=[];spawn()
 for(let [a,b] of cover)for(let [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]){
 let dog={kind:'hound',x:a+dx*4,z:b+dz*4}
 x=a-dx*4;z=b-dz*4
 if(!safeSpot(dog,x,z)||!safeSpot(dog,dog.x,dog.z))continue
 for(let j=0;j<150&&H(x-dog.x,z-dog.z)>1.65;j++)chase(dog,.025)
 check(H(x-dog.x,z-dog.z)<1.85,'hound '+m+' '+a+' '+b+' '+dx+' '+dz+' '+dog.x+' '+dog.z);runs++
 }}
check(runs>70,'routes');window.routeTotal=runs
reset()
bots=[1,2,3,4].map((n)=>({...bots[0],x:n,z:z+3,cd:20}))
combat=1;for(let j=0;j<32;j++)action()
for(let j=0;j<15;j++)update(.03)
check(intensity>.75,'music attack '+intensity)
bots=[];for(let j=0;j<46;j++)update(.03)
check(intensity<.32,'music release')
reset();let drone={kind:'drone',scout:true,x:-6,z:-11,y:2.2,cd:8,r:0,h:5};bots=[drone];x=-6;z=-.1
let peak=0
for(let j=0;j<100;j++){update(.025);peak=max(peak,drone.y);check(safeSpot(drone,drone.x,drone.z),'clip')}
check(peak>4&&drone.z>-3.9,'flight '+drone.z);drone.x=15;drone.z=4;x=15;z=5
for(let j=0;j<65;j++)fly(drone,.025)
check(drone.y<4.65,'dive')
drone.x=19.8;drone.z=-14;drone.y=3.3;drone.cd=35;x=19.8;z=0;let crossed=false
for(let j=0;j<110;j++){update(.025);if(drone.z>-10&&drone.z<-4){check(drone.y>6.6,'height');crossed=true}}
check(crossed,'did not cross high deck '+drone.z)
reset();bots=[];for(let j=0;j<100;j++)update(.02)
check(stage===1&&delay>1.9,'countdown');for(let j=0;j<55;j++)update(.02);check(stage===2,'timer ends')
reset();let soldier={kind:'trooper',x:-6,z:-11,r:.2,cd:9,h:10,full:10,hurt:0,y:1.22}
bots=[soldier];x=-6;z=-1
for(let j=0;j<175;j++){update(.02);check(safeSpot(soldier,soldier.x,soldier.z),'soldier crate')}
check(soldier.z>-6,'soldier routed '+soldier.z)

reset();reserve[0]=4;let n=bots.length;clockLeft=.01;update(.02);check(stage===2&&bots.length>n&&reserve[0]===4,'timer')
dashPress();check(dash===2.5&&!slideLeft,'dash');update(.1);dashPress();update(.1);check(slideLeft>0&&eyeHeight()<1,'slide')
gun=0;cd=0;shoot();check(burstLeft===2,'burst');update(.08);update(.08);check(!burstLeft&&ammo[0]===cap[0]-3,'3 rounds')
reset()
for(let gk=0;gk<4;gk++){
 delete build.slots;build.rig=gk;gun=gk;stock();check(Math.floor((build.stock[0]-18)/2)===gun,'stock')
 build.mods[18+2*gun]=1;stock();check(build.stock[0]===19+2*gun,'second')
}
build=fresh();reset()
let arenas=new Set(),bossMaps=new Set(),lastMap=-1,total=0
for(let k=1;k<=12;k++){
 for(let m=1;m<=3;m++){
 if(m===1){check(lastMap!==arena,'map rotation');lastMap=arena;if(k%2===0)bossMaps.add(arena)}
 check(stage===m&&wave===k,'wave '+k+' '+m);arenas.add(arena);total++
 check(!blocked(x,z,.32)&&bots.every(v=>safeSpot(v,v.x,v.z)),'collision '+k+' '+m)
 check(bots.filter(v=>v.boss).length===(m===3&&k%2===0?1:0),'boss')
 if(k===4){
  check(bots.filter(v=>v.elite).length===1,'one furnace guard per wave')
  if(m===1){
   dash=0;hp=80;hitGrace=0
   shots=Array.from({length:3},()=>({x,z,y:eyeHeight(),a:0,b:0,h:0,power:14}))
   update(.016)
   check(hp===66&&shots.length===0,'volley damage capped')
  }
  if(m===2)check(hp===78,'early clear repair')
  if(m===3)check(bots.find(v=>v.boss).full===40,'round four boss')
 }
 if(k===3&&m===2){reserve[2]=7;let geo=JSON.stringify([cover,decks]);storeState();playing=false;resumeRun(false);check(geo===JSON.stringify([cover,decks])&&reserve[2]===7&&stage===2&&wave===3,'restore')}
 if(k===12&&m===3)break
 bots=[];update(.02);delay=2.99;update(.02)
 }
 if(k<12){check(panel==='buy','upgrade')
 for(let j=0;j<55;j++)pad(2)
 check(panel==='buy','held combat X')
 for(let j=0;j<12;j++)pad()
 pad(2);pad();check(panel==='buy','brief tap')
 for(let j=0;j<32;j++)pad(2)
 check(!panel&&playing,'hold failed');pad()}
}
check(arenas.size===6&&bossMaps.size===6&&total===36,'maps')
for(let j=0;j<4;j++){build.rig=j;gun=j;ammo[j]=cap[j];reserve=supply();cd=0;impulse=0;shoot();check(fired===j+1,'sound');pulse(3);pulse(8);check(impulse===3,'damage');loadGun();reload=span*.63;draw();reload=0}

build=fresh();reset()
function hop(){jump();for(let j=0;j<18;j++)update(.02);jump();for(let j=0;j<17;j++)update(.02)}
function down(){for(let j=0;j<28;j++)update(.02)}

let platformSet=new Set(),signatures=new Set()
for(let seed=1;seed<=8;seed++){
 build.seed=seed*38731
 for(let m=1;m<=12;m++){
 wave=m-1;bots=[];spawn();signatures.add(JSON.stringify(cover));platformSet.add(JSON.stringify(decks))
 check(cover.length>=10&&!blocked(x,z,.32),'layout '+seed+' '+m)
 for(let n=1;n<=3;n++){
 if(n>1){stage=n;sendWave()}
 check(bots.every(v=>safeSpot(v,v.x,v.z)),'spawn '+seed+' '+m+' '+n)
 check(bots.some(v=>v.base),'none above')
 bots=[]
 }
 }}
check(signatures.size===96&&platformSet.size===96,'repeat')
build.seed=0;reset();bots=[];clockLeft=40
// Keep the projectile speed fixture stationary during platform checks.
let dummy={kind:'sniper',blinkIn:Infinity,cd:20,r:0,x:15,z:14,y:1.59,h:10}
bots=[dummy];x=19.8;z=7;jump();for(let k=0;k<24;k++){update(.02);check(altitude<=.951,'head collision '+altitude)}
down();x=17;z=7;altitude=2;move(1,0);check(x===17,'side')
altitude=0;x=16;z=7;hop();for(let k=0;k<15;k++)move(.25,0);down();check(altitude===3.05&&!jumps,'low '+altitude)
x=19.8;z=-.5;altitude=3.05;hop();for(let k=0;k<14;k++)move(0,-.25);down();check(altitude===5.65&&!jumps,'high '+altitude)
x=19.8;z=7;altitude=0;shots=[{x,y:4,z,a:0,b:0,h:-60,heavy:true}];let before=hp;update(.04);check(hp===before&&!shots.length,'deck bullet')
cover.length=0;x=0;z=0;dummy.x=0;dummy.z=12;dummy.cd=.01;update(.02);check(shots.length&&abs(shots[0].b)>44,'speed')
for(let k=0;k<9;k++)update(.04)
check(hp<before,'shot')
build=fresh();build.seed=98314;wave=4;bots=[];spawn();stage=2;sendWave()
let prior=JSON.stringify([cover,decks,bots.map(v=>[v.base,v.x,v.z])])
storeState();playing=false;resumeRun(false)
check(JSON.stringify([cover,decks,bots.map(v=>[v.base,v.x,v.z])])===prior,'save and heights')

build=fresh();reset();x=0;z=0;cover.length=0;decks=[];notice=0
let dog={x:0,z:6,kind:'hound',r:0,h:6,full:6,cd:1,y:.8,hurt:0}
bots=[dog];let leapPeak=0
for(let n=0;n<48;n++){update(.02);leapPeak=max(leapPeak,dog.y)}
check(leapPeak>2&&hp<100&&dog.air===0,'leap '+dog.y+' ' +leapPeak+' '+hp)
let types=['trooper','sniper','walker','hound','drone','medic']
bots=types.slice(which===0?0:3,which===0?3:6).map((kind,j)=>({x:(j-1)*2.52,z:kind==='walker'?5.45:4,kind,scout:kind==='drone'||kind==='medic',boss:kind==='walker',r:0,h:10,full:10,cd:1,hurt:0,y:kind==='hound'?.8:1.8}))
red=0;hp=100;pitch=0;yaw=0;wave=2;notice=0
historyRows=Array.from({length:10},(_,i)=>[(10-i)*100,1,5,20251220,'USER'+i])
points=100;qualify();check(!pending,'tie')
points=10325;playing=false;qualify();check(pending,'qualify')
for(let j=0;j<55;j++)pad(2)
check(!tagName&&pending,'score held X')
for(let j=0;j<12;j++)pad()
pad(2);pad();check(tagName==='A','pad name');pad(4);pad();check(tagName==='','erase')
for(let key of 'RIPPER')onkeydown({key,preventDefault(){}})
check(tagName==='RIPPER','type')
if(which!==2){localStorage.siegeRanks=JSON.stringify(historyRows);pad(512);pad();check(!pending&&historyRows.length===10&&historyRows[0][4]==='RIPPER','post');for(let j=0;j<25;j++)pad();pad(2);pad();check(!board.hidden,'X closed board');pad(4);pad();check(board.hidden,'circle')}
board.hidden=true;pending=null;$('entry').hidden=true
if(which<2){playing=true;menu.style.display='none';turnLock=0;smoothTurn=true;quickTurn();stepTurn(which===0?.12:.24);check(turnTime<.13,'turn frame')}
if(which===2){build.shop=true;stock();showPanel('buy');for(let j=0;j<24;j++)pad();for(let j=0;j<16;j++)pad(2)}
if(which===3){stop('PAUSED',true);settingsView(true)}
board.hidden=true;pending=null;panel='';$('shop').hidden=true;settingsView(false);menu.style.display='none';playing=true
profilePrefs={};motionAt=0;lastSample=performance.now();nativePad=null;deviceList=[[7,1,0,0,0,0,0,0,1],[9,2,0,0,0,0,0,0,1]]
let pp=pickPad();check(padTarget===7&&label('✕ ○ R1 L2')==='A B RB LT','xbox')
deviceList[1][2]=32;pp=pickPad()
check(pp.buttons[5].pressed&&padTarget===9&&label('✕ ○ R1 L2')==='B A R ZL','switch')
deviceList[1][2]=0;pickPad()
nativePad=sony('DualSense HID 1',[0,0,0,0],2);pp=pickPad();check(pp.buttons[0].pressed&&padTarget===0&&label('✕')==='✕','sony')
nativePad=null;deviceList=[[4,3,0,0,0,0,0,0,0]];pp=pickPad()
check(style===3&&padTarget===4,'pro2')
for(let i=0;i<16;i++){deviceList[0][2]=1<<i;pp=pickPad();check(pp.buttons[i].pressed,'index '+i)}
for(let mode=0;mode<4;mode++){
 family=mode;profilePrefs[mode]=[0,false];updateLabels()
 check(document.querySelectorAll('#diagram [data-key]').length===11,'diagram')
 check($('diagram').textContent.includes(['✕','A','B','B'][mode]+'   DASH'),'dash prompt')
 profilePrefs[mode][1]=true;updateLabels()
 check(label('✕')===glyphs[mode][1],'swap prompt')
 profilePrefs[mode][1]=false
}
family=deviceList[0][1];updateLabels()
changePref(1);deviceList[0][2]=1;check(pickPad().buttons[1].pressed,'swap');changePref(1)
deviceList[0][2]=0;deviceList[0][8]=which===0?0:1;deviceList[0][1]=which===1?1:which===2?2:3;activeKey='';controller(.016,pickPad())
if(which===0||which===1){stop('PAUSED',true);settingsView(true)}
if(which===2){build.shop=true;stock();showPanel('buy')}
if(which===3){
 playing=true;paused=false;menu.style.display='none';settingsView(false)
 build=fresh();gun=0;hp=100
 for(let n=1;n<=6;n++){
  bots=[];wave=n*2-1;spawn()
  let target={boss:true,x:0,y:1.65,z:-10,h:50,full:50,cd:2,r:0,kind:'walker'}
  bots=[target]
  if(n>=4){target.quake=0;seismic(target,.02)}
  draw();check(g.getError()===0,'arena '+n)
 }
 let testBoss=bots[0],baseHp=hp
 testBoss.ripple={x,z:z+5,r:4.9};altitude=2;seismic(testBoss,.01);check(hp===baseHp,'jump shockwave')
 altitude=0;seismic(testBoss,.01);check(hp<baseHp,'shockwave hit')
 combo=2;chain=2
 let grunt={x,y:1,z:z+2,h:1,kind:'trooper'}
 bots.push(grunt);harm(grunt,2);check(chatter?.id===0,'streak')
 harm(testBoss,100);check(chatter?.id===7,'boss priority')
 silenceRadio();radioUntil=0;hp=12;bots=[];delay=0;wave=1;stage=1;update(.01)
 check(chatter?.id===3||chatter?.id===4,'low health')
 silenceRadio()
 playing=true;paused=false;menu.style.display='none';board.hidden=true;settingsView(false)
 build=fresh();build.rig=2;build.mods[26]=1;gun=2;wave=3;points=7230;kills=51;hp=62;bots=[];spawn()
 points=4999;check(!canRetry(),'low score')
 points=5000;check(canRetry(),'threshold')
 points=7230
 let startHp=hp
 draw();recordFrame();activeClock+=.6
 points+=450;kills+=3;hp=0;lastDamage='WALKER MORTAR';loseSignal()
 check(!playing&&!pending&&tape.length>=2,'replay freezes')
 for(let i=0;i<40;i++)pad(2)
 check(!loss.choice,'hold skip')
 playTape(6);check(loss.choice,'replay ends')
 loss.ready=0
 for(let i=0;i<40;i++)pad(2)
 check(loss&&loss.choice,'hold retry')
 for(let i=0;i<32;i++)pad()
 pad(2)
 check(!loss&&playing&&wave===4&&stage===1&&hp===startHp&&kills===51&&points===7230&&countMod(26),'round rollback')
 check(checkpoint.build.continued&&!canRetry(),'retry use saved');draw();recordFrame();activeClock+=1;points=34567;loseSignal();showLoss();loss.ready=0
 check(checkpoint===null&&loss.selected===1&&$('retryRound').hidden,'second death locked')
 finishLoss(0,false);check(loss&&!playing,'retry denied')
 finishLoss(1,false);check(pending&&pending[0]===34567&&!checkpoint,'cash out')
 pending=null;$('entry').hidden=true;menu.style.display='none';playing=true
 hp=0;lastDamage='WALKER MORTAR';loseSignal();showLoss()
}
if(which===3){
 pending=null;loss=null;paused=false;build=fresh();build.rig=0;reset();storeState()
 const saved=checkpoint
 build=fresh();build.endless=true;wave=11;spawn();playing=true;bots=[];stage=3;delay=0;update(.01)
 check(playing&&career.endless>=12,'endless continues')
 spawn();storeState();check(arena===0&&wave===13&&endlessSave.wave===13&&checkpoint===saved,'separate saves')
 build.mods=limits.slice();stock();check(build.stock.every(Number.isInteger),'upgrade fallback')
 for(let n of [16,20,24]){wave=n;shots=[];bossPhase({x:1,z:2,broken:true,phaseTimer:0},.01);check(shots.length===[14,0,3][bossTier()],'boss phase')}
}
if(which===3){
 // Exercise the actual controller path, including a held button at confirmation.
 pending=null;loss=null;settings=false;board.hidden=true;career.kills=1000
 showPanel('rig');guardPad()
 const release=()=>{for(let i=0;i<28;i++)pad()}
 release()
 controller(.016,sony('DualSense HID',[0,.95,0,0],0));pad()
 check(cursor===3,'stick moves down one row')
 pad(32768);pad();check(cursor===4,'D-pad right')
 pad(2);pad();check(setupStep===1&&rolePick===4,'pick vanguard')
 pad(2);pad();pad(2)
 for(let i=0;i<32;i++)pad(2)
 check(setupStep===2&&!playing,'held confirm cannot deploy')
 release();pad(4);pad();check(setupStep===1&&picks.length===1,'back to primary')
 pad(2);release();pad(2);pad()
 check(playing&&build.role===4&&kit().join(',')==='0,1','controller launch')
 storeState();playing=false;resumeRun(false)
 check(kit().join(',')==='0,1'&&gun===0,'custom loadout resume')
 for(let r=4;r<=5;r++)for(let i=0;i<20;i++)check(taunts[r][i]&&AUDIO[190+(r-4)*30+i],'specialist taunt')
 check(new Set(faces.map(f=>f.toDataURL())).size===6,'unique portraits')
 career.kills=0;career.rounds=career.perfect=career.bosses=0
 showPanel('rig');choose(4,false);check(setupStep===0,'class locked')
 choose(0,false);choose(loadoutOptions().indexOf(4),false);check(!picks.length,'gun locked');setupBack()
 career.kills=160;choose(4,false);choose(loadoutOptions().indexOf(4),false);choose(loadoutOptions().indexOf(1),false)
 check(setupStep===2&&!playing,'review before launch')
 setupBack();check(setupStep===1&&picks[0]===4,'preserve primary')
 choose(loadoutOptions().indexOf(3),false);choose(0,false)
 check(build.role===4&&maxhp()===120&&countMod(26)&&otherGun()===3,'vanguard perks')
 impulse=0;feedback=true;shoot();check(fired===5&&impulse===5&&triggerProfile()===7,'rivet feedback')
 check(!burstLeft&&gunName(0)==='RIVET','rivet fire')
 career.kills=1000;showPanel('rig');choose(5,false)
 check(document.querySelectorAll('#cards img.gunSprite').length===loadoutOptions().length,'weapon previews')
 choose(loadoutOptions().indexOf(5),false);choose(loadoutOptions().indexOf(1),false);choose(0,false)
 check(build.role===5&&gunName(2)==='TESLA'&&countMod(13)&&countMod(11),'saboteur')
 impulse=0;shoot();check(fired===6&&impulse===6&&triggerProfile()===8,'tesla feedback')
 feedback=false;check(triggerProfile()===0,'feedback disabled');feedback=true
 wave=1;stock();check(build.stock.some(i=>i>=29),'career upgrade')
 for(let j=0;j<6;j++){
  wave=2*j+1;bots=[];spawn();bots=[];stage=3;sendWave()
  check(bossArena()===[2,1,4,3,0,5][j]&&bots[0].boss&&bots.some(v=>v.elite),'district encounter '+j)
  let v=bots[0];v.special=.01;districtAttack(v,.02);draw()
  check(g.getError()===0,'district render '+j)
 }
}
function snap(){if(!loss)draw();check(g.getError()===0,'gl');document.title='PASS '+signatures.size;requestAnimationFrame(snap)}
requestAnimationFrame(snap)
