// ===== Tutorial: ten short lessons that teach by doing. TUTOR.open() shows the start card, TUTOR.on is true while a lesson runs. =====
// A lesson is a normal solo room with its waves switched off. Every ball is served by the script and flies to where the lesson needs it until you touch it.
// Rules, sliders, run, player count, map and view are only borrowed: the saved values are never written, and leaving in any way puts all of them back.
const TUTOR=(()=>{
 // saved: ok = {lesson id: 1}. done = the five levels of older versions: what they taught counts as learned
 let T={done:[],seen:0};try{Object.assign(T,JSON.parse(localStorage.swarmTutor||'{}'))}catch{}
 if(!Array.isArray(T.done))T.done=[];if(!T.ok||typeof T.ok!=='object'){T.ok={};['move','shoot','pulse','power','match'].forEach((k,i)=>{if(T.done[i])T.ok[k]=1})}
 const save=()=>{try{localStorage.swarmTutor=JSON.stringify(T)}catch{}};
 const A={on:false,open,skip,stop,get level(){return L?.i??-1},get step(){return L?.s?.id||''},get got(){return L?.got||0},get S(){return L},slow:1};
 let L=null,keep=null,vsel=null,tipT=0;
 const me=()=>room.P[0],held=()=>room.balls.filter(b=>b.cap===0).length,fp=()=>FPV.on(),rm=()=>!!window.PLUS_A11Y?.rm||VFX.reduced(),cl=(v,a,b)=>Math.max(a,Math.min(b,v));
 // ---------- the button you really have in your hand ----------
 const MOUSE='<svg class="tk" viewBox="0 0 12 14"><path d="M4 .5h4L11.500 4v6L8 13.500H4L.5 10V4zM5.300 2v3.500h1.400V2zM2 6.800v2.700L4.600 12h2.800L10 9.500V6.800z" fill="currentColor" stroke="none" fill-rule="evenodd"/></svg>',esc1=t=>String(t).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
 const pad=()=>CTL.scheme==='pad',touch=()=>isTouch(),kb=t=>'<kbd>'+t+'</kbd>',mouseMoves=()=>CTL.pointer()&&(!FPV.want()||FPV.mouseSteers());
 function key(a){
  if(touch()){const id={mag:'mag',fire:'pulse',boost:'boost'}[a];return id?kb((TICON[id]||'')+' '+{mag:'MAGNET',fire:'FIRE',boost:'BOOST'}[a]):kb('TAP IT')}
  const b=(CTL.binds()[a]||[]).filter(Boolean),c=b.find(x=>x[0]===(pad()?'g':CTL.pointer()?'m':'k')&&!(x[0]==='m'&&x[2]>2))||b.find(x=>(x[0]==='g')===pad())||b[0];return c?(CTL.glyph?.(a)||kb(esc1({LMB:'LEFT CLICK',RMB:'RIGHT CLICK',MMB:'MIDDLE CLICK'}[CTL.label(c)]||CTL.label(c)))):kb('—')}
 const move=()=>touch()?kb('THUMB')+' DRAG':CTL.glyph?CTL.glyph('move',mouseMoves()?1:0):pad()?kb('L-STICK'):mouseMoves()?kb(MOUSE+' MOUSE'):key('left')+key('right');
 const aim=()=>touch()?(FPV.want()?'DRAG TO AIM':'THUMB AIMS'):CTL.glyph?CTL.glyph('look')+' AIM':pad()?kb('R-STICK')+' AIM':CTL.pointer()?kb(MOUSE)+' AIM':key('aimL')+key('aimR')+' AIM';
 const HOLD=()=>INP.toggle||window.PLUS_A11Y?.toggleMag?'PRESS':'HOLD';
 // ---------- balls on demand ----------
 const LIM=()=>padLim(me());
 function serve(tg,v=230,o={}){const r=room,c=r.c,a=Math.atan2(c.PY,tg);
  const b={id:r.nid++,x:Math.cos(a)*25,y:Math.sin(a)*25,z:c.BOWLZ,vz:90,vx:Math.cos(a)*v,vy:Math.sin(a)*v,hot:0,last:-1,prev:-1,cap:-1,t:0,bk:0,tg,v,age:0,...o};
  r.balls.push(b);r.aim={seats:[0],ang:a};if(r.balls.length<2)r.ev.push(['wave',0,1,+a.toFixed(3)]);L.boost=0;return b}
 const gone=()=>{for(const b of room.balls)room.ev.push(['ld',Math.round(b.x),Math.round(b.y)]);room.balls=[]};
 // steers one ball: untouched balls (and the ones the rival sends back) come to their spot, whatever you hit is free, unless the step helps it along
 function guide(b,dt){
  const s=L.s,c=room.c,p=me();b.age+=dt;if(b.cap>=0){b.free=0;return}if(b.brk)b.hot=Math.max(b.hot,1);
  if(b.last===2&&!b.ret){b.ret=1;b.tg=s.back?s.back():p.u;b.v=s.v||230}if(b.last===0){b.ret=0;b.free=(b.free||0)+dt}
  let to=null,v=b.v;
  if(b.last===0){to=s.steer?.(b);v=Math.max(420,Math.hypot(b.vx,b.vy)*.98)}
  else{if(b.y>c.PY-24)return;const d=Math.hypot(b.x-p.u,b.y-c.PY);if(b.off!=null&&d>250)b.tg=cl(p.u+b.off,20-c.G,c.G-20);to=[b.tg,c.PY];if(s.calm&&d<s.calm)v*=.5;
   if(b.t==='zz'&&d>60){const f=Math.min(1,(d-60)/160)*150*Math.sign(Math.sin(b.age*4.6)||1);b.vx=0;to[0]=b.x+(to[0]-b.x)/d*150+f;to[1]=b.y+(to[1]-b.y)/d*150}}
  if(!to)return;const dx=to[0]-b.x,dy=to[1]-b.y,n=Math.hypot(dx,dy)||1;b.vx=dx/n*v;b.vy=dy/n*v;b.surge=b.bolt=0}
 // the friendly rival: keeps the ball in play, or stands aside and leaves half of its goal open
 function rival(){const q=room.P[2],c=room.c,s=L.s;if(count!==2||!q)return;q.pull=q.alt=q.fire=false;q.fast=false;const lim=c.G-width(q)-10;
  if(s.side){q.tu=-L.side*.8;return}if(s.duel){q.tu=Math.sin(L.t*.7)*.35;return}let u=null,bt=1e9;for(const b of room.balls){if(b.z>0||b.cap>=0||b.vy>=-20)continue;const h=Engine.predict(room,2,b,2);if(h&&h[1]<bt){bt=h[1];u=h[0]}}q.tu=u==null?0:cl(u/lim,-1,1)}
 // ---------- lessons ----------
 // id, n = correct actions needed, say = the one prompt, serve = called when the floor is empty, ev = engine events, cue = the button to press right now
 const alt=k=>[-.55,.6,-.2,.75,.1,-.8][L.nth++%6]*LIM()*(k||1),near=b=>Math.hypot(b.x-me().u,b.y-room.c.PY),coming=()=>room.balls.find(b=>b.last!==0&&b.cap<0);
 const mine=()=>room.P[2],foe=()=>Engine.toW(room.c,2,mine().u,room.c.PY-34),full=()=>cl(me().ch/charge(me()),0,1),caught=()=>held()>0,bar1=f=>'<i class="pg"><i style="width:'+Math.round(f*12)/12*100+'%"></i></i>';
 const grab=()=>HOLD()+' '+key('mag'),magCue=()=>caught()?me().ch>.35?'fire':'':coming()&&near(coming())<reach(me())+90?'mag':'';
 const nameOf=(l,id,d)=>{try{return esc1(LOADOUT[l].find(x=>x.id===id)?.name||d).toUpperCase()}catch{return d}};
 // ---- ball lessons: one step per ball. The big card shows it, then it comes to you ----
 const ACT={BLOCK:'shield','BLOCK OR PULSE':'pulse','CATCH AND SHOOT':'mag',CATCH:'mag',SHOOT:'target','HIT IT AWAY':'ship','BE THERE EARLY':'boost','WAIT, THEN BLOCK':'clock','REMEMBER ITS PATH':'eye','KNOCK IT BACK':'ship','WATCH THE OTHERS':'eye','CATCH OR PULSE':'mag','PULSE OR CATCH':'pulse'};
 const ball=(k,o={})=>{const d=BALLINFO.get(k);return {id:k,n:1,v:215,ball:k,land:1,card:()=>({pic:BALLINFO.pic(k,'t'),name:d.name,tag:BALLINFO.dm(k)+(BALLINFO.map(k)?' · '+BALLINFO.nice(BALLINFO.map(k))+' only':''),col:BALLINFO.hex(d.col),txt:d.does}),
  say:()=>'<b class="ac">'+VEC.svg(ACT[d.act]||'target')+d.act+'</b>',serve(){serve(alt(.6),this.v,{t:k})},ev(e){if(e[0]==='h'&&e[3]===0)got()},after:1.1,...o}};
 // a breaker from your rival, straight at your ship: only the moment counts
 const breaker=v=>{const q=mine(),[x,y]=foe(),b=mkBall({id:room.nid++,x,y,vx:0,vy:v,tg:me().u,v,age:0,ret:1});BREAKER.arm(room,b,2,30);room.balls.push(b);room.ev.push(['bl',Math.round(x),Math.round(y),2,1,0],['bks',Math.round(x),Math.round(y),2])};
 const inc=()=>room.balls.find(b=>b.brk===3&&b.cap<0),track=()=>{const b=inc();if(b)b.tg=me().u;return b?near(b):1e9};
 const chunk=(x,y,t)=>'<b class="ac">'+VEC.svg(x)+y+'</b>'+(t||'');
 const LEVELS=[
  {id:'move',name:'Move and block',txt:'Stand where the ball lands',ic:'shield',steps:()=>[
   ...(FPV.want()?[{id:'look',n:2,on(){L.lk=0},say:()=>touch()?'DRAG ON THE SCREEN · LOOK LEFT AND RIGHT':(FPV.mouseSteers()?HOLD()+' '+key('mag')+' '+(CTL.glyph?.('look')||kb(MOUSE)):CTL.glyph?CTL.glyph('look'):pad()?kb('R-STICK'):CTL.pointer()?kb(MOUSE+' MOUSE'):key('aimL')+key('aimR'))+' LOOK LEFT AND RIGHT',
    tick(){if(!FPV.want()){L.got=2;next();return}const d=FPV.yaw<-.38?1:FPV.yaw>.38?2:0;if(d&&!(L.lk&d)){L.lk|=d;got()}}}]:[]),
   {id:'move',n:2,on(){L.spot=me().u>0?-.62:.62},say:()=>move()+' MOVE TO THE MARK',tick(){if(Math.abs(me().u-L.spot*LIM())<34){L.spot*=-1;got()}},spot:1},
   {id:'block',n:2,v:250,say:()=>'BLOCK THE BALL · STAND ON THE MARK',serve(){serve(alt(),230)},back:()=>alt(),ev(e){if(e[0]==='h'&&e[3]===0)got()},land:1},
   {id:'boost',n:1,v:330,move:250,say:()=>'TOO FAR? '+HOLD()+' '+key('boost')+' TO BOOST',serve(){const s=me().u>0?-1:1;serve(s*LIM()*.92,L.ease?270:330)},
    tick(){const p=me();if(p.fast&&Math.abs(p.vu)>60)L.boost=1;for(const b of room.balls)if(b.last===0&&b.free>.8)gone()},ev(e){if(e[0]==='h'&&e[3]===0){if(L.boost||(L.nb=(L.nb||0)+1)>1)got();else miss('NICE · NOW TRY IT WITH BOOST')}},land:1,rush:1,cue:()=>{const b=coming();return b&&Math.abs(b.tg-me().u)>width(me())?'boost':''}}]},
  {id:'shoot',name:'Magnet and shoot',txt:'Catch, aim, fire',ic:'target',steps:()=>[
   {id:'catch',n:1,v:200,calm:260,say:()=>grab()+' TO CATCH THE BALL',serve(){serve(me().u,210)},tick(dt){L.h=held()?(L.h||0)+dt:0;if(L.h>.35)got()},cue:()=>caught()?'':magCue()},
   {id:'shoot',n:2,v:210,side:1,calm:240,goal:1,say:()=>caught()?aim()+' AT THE OPEN GOAL · '+key('fire')+' SHOOT':grab()+' CATCH, THEN SHOOT',serve(){serve(me().u,220)},ev(e){if(e[0]==='g'&&e[3]===2&&e[5]===0){L.side*=-1;got()}},steer:()=>L.t>25?openGoal():null,cue:magCue}]},
  {id:'pulse',name:'Pulse',txt:'Push everything away',ic:'bolt',steps:()=>[
   {id:'pulse',n:2,v:240,calm:300,say:()=>'TWO AT ONCE! '+key('fire')+' PULSE PUSHES THEM AWAY',serve(){const o=Math.min(width(me())+6,pulseRange(me())*.72);serve(me().u-o,240,{off:-o});serve(me().u+o,240,{off:o})},
    tick(){if(this.cue())slow(L.got?.6:.4);for(const b of room.balls)if(b.last===0&&b.free>1){gone();break}},ev(e){if(e[0]==='pulse'&&e[3]===0&&room.balls.some(b=>b.last===0))got()},ring:1,cue:()=>room.balls.some(b=>b.last!==0&&near(b)<pulseRange(me())-6)?'fire':''}]},
  {id:'break',name:'Break ships',txt:'Break his ship, defend yours',ic:'skull',steps:()=>[
   {id:'break',n:2,v:210,calm:260,duel:1,foe:1,card:()=>({pic:BALLINFO.pic('brk','t'),name:'Breaker shot',tag:'full charge',col:'#f58a3a',txt:'It breaks both ends off a ship that only blocks it'}),on(){mine().brk=0},
    say:()=>caught()?full()<.98?'KEEP HOLDING '+bar1(full())+' UNTIL IT IS FULL':'FULL! '+key('fire')+' SHOOT AT HIS SHIP':grab()+' CATCH THE BALL',serve(){serve(me().u,220)},steer:b=>b.brk?foe():null,
    tick(){for(const b of room.balls)if(b.last===0&&b.cap<0&&!b.brk&&b.free>.9){gone();break}const b=room.balls.find(b=>b.brk===1&&b.cap<0);if(b){const [x,y]=foe();if(Math.hypot(b.x-x,b.y-y)<150)slow(.35)}},
    ev(e){if(e[0]==='bkp'&&e[3]===2){hold(.7,.3);L.cheer='BROKEN · HIS SHIP IS SMALLER';got()}else if(e[0]==='bl'&&e[3]===0&&e[5]!=='r'&&e[4]<=.85)miss('TOO SOON · WAIT UNTIL THE BAR IS FULL')},cue:()=>caught()?full()>=.98?'fire':'mag':magCue(),after:1.7},
   {id:'feel',n:1,duel:1,card:()=>({pic:BALLINFO.pic('brk','t'),name:'Now he shoots',tag:'watch your ship',col:'#f58a3a',txt:'First just block it and see what happens'}),on(){me().brk=0},say:()=>chunk('shield','ONLY BLOCK IT'),serve(){breaker(330)},tick(){if(track()<120)slow(.4)},
    ev(e){if(e[0]==='bkp'&&e[3]===0){hold(.9,.3);L.cheer='BOTH ENDS BROKE OFF · YOUR SHIP IS SMALLER';got()}else if(e[0]==='bkd'&&e[3]===0){L.cheer='WOW · THAT IS HOW YOU DEFEND';got()}},after:3},
   {id:'defend',n:3,duel:1,on(){if(me().brk){me().brk=0;me().brt=0;room.ev.push(['bkr',Math.round(me().u),room.c.PY,0,0])}},card:()=>({pic:VEC.svg('pulse','bPic'),name:'Defend',tag:'pulse in time',col:'#8fd6a8',txt:'Pulse when the breaker is inside your ring'}),
    say:()=>track()<pulseRange(me())-4?chunk('pulse','NOW!',' '+key('fire')):'WAIT FOR IT · THEN TAP '+key('fire'),serve(){breaker([330,390,450][L.got]*(L.ease?.7:1))},
    tick(){const d=track(),R=pulseRange(me());if(d<R+60)slow(d<R?[.16,.24,.34][L.got]*(L.ease?.7:1):.5);if(d<R-24&&me().mag&&me().pulse)me().held=9; // a held button counts as a tap
     for(const b of room.balls)if(b.last===0&&b.cap<0&&b.free>.8){gone();break}if(held()){L.hc=(L.hc||0)+1;if(L.hc===1)miss('CAUGHT · THAT SAVES YOU TOO. NOW TRY THE PULSE');if(L.hc>40)gone()}else L.hc=0},
    ev(e){if(e[0]==='bkd'&&e[3]===0){hold(.5,.35);L.cheer=['DEFENDED!','DEFENDED! A BIT FASTER NOW','DEFENDED! YOU ARE SAFE'][L.got];L.msg=L.cheer;got();if(!L.ok){L.good=1.3;L.wait=1.3}}
     else if(e[0]==='bkp'&&e[3]===0){L.ease=1;me().brk=0;miss('TOO LATE · THE NEXT ONE IS SLOWER');L.wait=1.4}else if(e[0]==='pulse'&&e[3]===0&&track()<900)miss('TOO EARLY · WAIT FOR THE RING')},ring:1,cue:()=>track()<pulseRange(me())-4?'fire':'',after:1.9}]},
  {id:'good',name:'Good balls',txt:'Money, health, super ball',ic:'coin',steps:()=>[
   ball('au',{v:210,side:1,calm:260,land:0,goal:1,serve(){serve(me().u,210,{t:'au'})},say:()=>caught()?aim()+' AT THE OPEN GOAL · '+key('fire'):grab()+' CATCH IT',
    tick(){room.P[2].m.coin=9;for(const b of room.balls)if(b.last===0&&!b.t&&b.free>.7){gone();miss('CATCH IT, DON\'T BLOCK IT');break}},steer:()=>L.t>18?openGoal():null,ev(e){if(e[0]==='tr'&&e[3]===0&&e[4]===5){L.cheer='1 COIN STOLEN';got()}},cue:magCue}),
   ball('md',{on(){me().lives=3},ev(e){if(e[0]==='pg'&&e[3]===0){L.cheer='+1 LIFE';got()}},low:1}),
   ball('su',{v:210,calm:260,land:0,on(){me().sun=2;me().sut=2},serve(){me().sun=2;me().sut=2;serve(me().u,210)},say:()=>caught()?'THIS IS SHOT 3 · '+key('fire')+' AT HIM':'2 SHOTS DONE · '+grab()+' CATCH',steer:b=>b.t==='su'?[0,-room.c.A-40]:null,
    ev(e){if(e[0]==='su'&&e[3]===0&&e[4]===3){L.cheer='SUPER BALL';got()}else if(e[0]==='bl'&&e[3]===0&&!room.balls.some(b=>b.t==='su'))miss('AIM AT YOUR RIVAL')},cue:magCue,after:2.4})]},
  {id:'danger',name:'Dangerous balls',txt:'Fire, ice, potato, boss',ic:'fire',steps:()=>[
   ball('fb',{v:240}),ball('fr'),
   ball('pt',{v:200,serve(){serve(alt(.6),200,{t:'pt',bomb:9.9})},steer:()=>[Engine.toW(room.c,2,room.P[2].u,room.c.PY)[0],-room.c.PY],
    tick(){for(const b of room.balls)if(b.last===2)b.bomb=Math.min(b.bomb,.12);else b.bomb=Math.max(b.bomb,b.last===0&&b.cap<0?2:5)},ev(e){if(e[0]==='boom'&&e[3]===2){L.cheer='HE TOUCHED IT LAST';got()}}}),
   ball('hv',{v:185}),ball('gi',{v:170,ring:1,ev(e){if(e[3]===0&&(e[0]==='h'||e[0]==='pulse'&&room.balls.some(b=>b.last===0)))got()}}),ball('mr',{v:190})]},
  {id:'tricky',name:'Tricky balls',txt:'Gravity, smoke, mirage',ic:'ghost',steps:()=>[
   ball('co',{v:430,serve(){serve(alt(.75),L.ease?300:430,{t:'co'})}}),ball('zz',{v:230,land:0,hint:1}),
   ball('gv',{v:170,serve(){const u=alt(.55);serve(u,170,{t:'gv'});const b=serve(u*.35,150,{off:0});b.z=40}}),ball('sm',{v:210,after:2.2}),ball('gh',{v:200,land:0,hint:1}),
   ball('sl',{v:210,say:()=>me().mag&&!me().pulse?'SEE? YOUR MAGNET SLIPS · BLOCK IT':'<b class="ac">'+VEC.svg('pulse')+'BLOCK OR PULSE</b>',ev(e){if(e[3]===0&&(e[0]==='h'||e[0]==='pulse'&&room.balls.some(b=>b.last===0)))got()}}),
   ball('sp',{v:200,calm:260,land:0,serve(){serve(me().u,210,{t:'sp'})},say:()=>grab()+' CATCH IT',tick(dt){L.h=held()?(L.h||0)+dt:0;if(L.h>.35){L.cheer='CAUGHT: STILL 1 BALL';got()}if(room.balls.length>1&&room.balls.every(b=>b.free>1.1))gone()},ev(e){if(e[0]==='sp')miss('BLOCKED: NOW IT IS 3 · CATCH IT INSTEAD')},cue:()=>caught()?'':magCue()}),
   ball('mi',{n:3,serve(){const u=alt(.6);for(let i=0;i<3;i++){const b=serve(cl(u+(i-1)*24,-LIM(),LIM()),250-i*38,{t:'mi'});b.vz=90+i*40}},tick(){for(const b of room.balls)if(b.last===0&&b.free>1){room.balls=room.balls.filter(q=>q!==b);break}}}),
   ball('bu',{v:330,land:1,serve(){const [x,y]=foe(),tg=alt(.5),b=mkBall({id:room.nid++,x,y,vx:0,vy:200,t:'bu',last:2,tg,v:L.ease?240:330,age:0,ret:1});room.balls.push(b);room.ev.push(['mevg',Math.round(x),Math.round(y),2])},steer:()=>[0,-room.c.A-40]})]},
  {id:'power',name:'Your powers',txt:'Items, tactical, ultimate',ic:'star',steps:()=>[
   {id:'item',n:1,v:220,on(){me().inv=[];const s=me().u>0?-1:1;room.pu=[{id:room.nid++,k:'wd',x:s*150,y:120,t:99}]},say:()=>'HIT THE BALL INTO THE ITEM',serve(){if(!room.pu.length)this.on();serve(cl(me().u,-200,200),220)},steer:()=>room.pu[0]&&[room.pu[0].x,room.pu[0].y],
    tick(){for(const q of room.pu)q.t=99},ev(e){if(e[0]==='pg'&&e[3]===0)got()},land:1,box:1},
   {id:'use',n:1,on(){if(!me().inv.length)me().inv=['wide']},card:()=>({pic:ICONS.wd.svg('bPic'),name:'Wide',tag:'item',col:ICONS.wd.col,txt:'Items wait until you use them. You can keep 3'}),say:()=>key('item')+' USE YOUR ITEM',ev(e){if(e[0]==='use'&&e[1]===0)got()},cue:()=>'item',max:40,after:1.3},
   ...(me().tack?[{id:'tac',n:1,on(){me().tc=0;serve(me().u,150)},serve(){serve(me().u,150)},card:()=>power(LOADOUT.tac(me().tack),'your tactical'),say:()=>key('tac')+' USE IT · IT RECHARGES BY ITSELF',ev(e){if(e[0]==='tac'&&e[3]===0)got()},cue:()=>'tac',max:40,after:2.4}]:[]),
   ...(me().ultk!=='over'?[{id:'ult',n:1,v:210,on(){me().inv=[];me().ult=1},card:()=>power(LOADOUT.ult(me().ultk),'your ultimate'),say:()=>key('ult')+' USE IT · IT FILLS WHILE YOU PLAY',tick(){if(me().ult<.5)got()},cue:()=>'ult',max:40,after:3.6,
    done(){for(const k of [-110,60,150])setTimeout(()=>{if(A.on&&L.s.id==='ult')serve(cl(me().u+k,-400,400),330)},300+k+110)}}]:[]),
   {id:'over',n:3,v:230,calm:200,on(){const p=me();p.shd=p.twn=0;p.ultk='over';p.ult=1;p.cd=0;L.on=0},card:()=>power(LOADOUT.ult('over'),me().cls==='razor'?'your ultimate':'ultimate of Razor'),say:()=>L.on?grab()+' CATCH · '+key('fire')+' SHOOT AT ONCE':key('ult')+' START OVERDRIVE',
    serve(){if(L.on)for(let i=0;i<2;i++)serve(cl(me().u+(i?30:-30),-LIM(),LIM()),i?200:260)},tick(){const p=me();if(p.ovr>0){L.on=1;if(!L.ok)p.ovr=Math.max(p.ovr,2.5)}for(const b of room.balls)if(b.last===0&&b.cap<0&&b.free>1.1){gone();break}},
    ev(e){if(L.on&&e[3]===0&&(e[0]==='bl'&&e[5]!=='r'&&room.balls.some(b=>b.last===0&&b.bolt>0)))got()},cue:()=>L.on?magCue():'ult',max:45,after:1.4}]},
  {id:'events',name:'Map events',txt:'The map joins the fight',ic:'flag',steps:()=>[wild('ice','Glacier'),wild('wind','Desert'),
   {id:'tour',n:1,free:1,on(){tourEl.innerHTML='<h2>EIGHT MAPS, EIGHT EVENTS</h2>'+BALLINFO.events();tourEl.hidden=false},off(){tourEl.hidden=true},say:()=>key('fire')+' GO ON',tick(){if(L.t>.8&&me().alt)L.go=1;if(L.go)got()},max:90,after:.05}]},
  {id:'match',name:'Mini match',txt:'First to 3 goals',ic:'trophy',seats:4,steps:()=>[
   {id:'match',n:3,free:1,say:()=>L.shop?'NEXT ROUND · SCORE '+(3-L.got)+' MORE':L.got?'SCORE '+(3-L.got)+' MORE':'SHOOT 3 BALLS INTO ANY OTHER GOAL',on(){L.turn=0},
    tick(dt){const r=room;if(r.ph!=='play')return;L.mt=(L.mt||0)+dt;r.waves=[1];L.wait-=dt;if(r.balls.length<2&&L.wait<=0){L.wait=1.6;const s=L.turn++%r.N,[x,y]=Engine.toW(r.c,s,(Math.random()-.5)*(s?1.1:.7)*r.c.G,r.c.PY),a=Math.atan2(y,x),v=r.c.base(1)*.8;
      r.balls.push(mkBall({id:r.nid++,x:Math.cos(a)*25,y:Math.sin(a)*25,z:r.c.BOWLZ,vz:90,vx:Math.cos(a)*v,vy:Math.sin(a)*v,hot:0,last:-1,prev:-1,cap:-1,t:0,bk:0,age:0}));r.aim={seats:[s],ang:a};r.ev.push(['wave',0,1,+a.toFixed(3)])}
     for(const b of r.balls){b.age=(b.age||0)+dt;if(b.age>16){r.balls=r.balls.filter(q=>q!==b);break}
      if(L.mt>35&&b.last===0&&b.bolt>.2&&!b.seek){let g=null,bd=1e9;for(let i=1;i<r.N;i++){const [x,y]=Engine.toW(r.c,i,(r.P[i].u>0?-1:1)*r.c.G*.5,r.c.A),n=Math.abs(Math.atan2(b.vy,b.vx)-Math.atan2(y-b.y,x-b.x));if(n<bd){bd=n;g=[x,y]}}[b.tx,b.ty]=g;b.seek=1.5}}}, // it takes long: your shots find the goal
    ev(e){const r=room;if(e[0]==='g'&&e[3]!==0&&e[5]===0){got();if(L.got===1&&!L.shop)L.shop=.9}},goals:1}]}];
 const openGoal=()=>[-L.side*room.c.G*.5,-room.c.A-40];
 const power=(u,tag)=>({pic:ICONS[u.icon].svg('bPic'),name:u.name,tag,col:ICONS[u.icon].col,txt:u.desc});
 // a taste of a map event: the real one, with balls that come at you while it runs
 const wild=(id,map)=>({id,n:3,free:1,map,min:9,on(){world(map);L.sv=0;L.wt=.6},off(){MEV.reset(room)},card:()=>({pic:'<img alt="" class="evP" src="'+EVPICS[map]+'">',name:MAPEV[map].name[0]+MAPEV[map].name.slice(1).toLowerCase(),tag:'map event',col:MAPEV[map].col,txt:BALLINFO.EVENTS.find(e=>e[0]===map)[1]}),
  say:()=>room.me.st==='on'?chunk('shield','KEEP YOUR GOAL SAFE'):'HERE IT COMES',
  tick(dt){const r=room,m=r.me;if(view&&!view.ready())return;if(m.st==='idle'){if(L.sv)return next();L.sv=1;MEV.force(r);m.t=2;return}if(m.st!=='on')return;L.et=(L.et||0)+dt;
   if((L.wt-=dt)<=0&&r.balls.length<2){L.wt=1.6;const s=L.nth++%3===2?2:0,u=(Math.random()-.5)*.9*r.c.G,[x,y]=Engine.toW(r.c,s,u,r.c.PY),a=Math.atan2(y,x),v=r.c.base(1)*.72;r.balls.push(mkBall({id:r.nid++,x:Math.cos(a)*25,y:Math.sin(a)*25,z:r.c.BOWLZ,vz:90,vx:Math.cos(a)*v,vy:Math.sin(a)*v,age:0}));r.aim={seats:[s],ang:a};r.ev.push(['wave',0,1,+a.toFixed(3)])}
   for(const b of r.balls){b.age=(b.age||0)+dt;if(b.age>18){r.balls=r.balls.filter(q=>q!==b);break}}if(L.et>22){L.got=2;got()}},ev(e){if(e[0]==='h'&&e[3]===0&&(L.got<2||L.et>11))got()},after:1.4,max:60});
 function world(k){if($('realm').value===k)return;$('realm').value=k;ensureView();room.biome=k;MEV.reset(room);cache=''}
 // slow motion: slow(k) for this frame, hold(seconds,k) for a moment after a hit
 const slow=k=>{L.sl=Math.min(L.sl,k)},hold=(t,k)=>{L.hs=t;L.hk=k};
 // ---------- running a lesson ----------
 const MINE=()=>{const pic=new Set((TUNE.find(t=>t[0]==='Picture')||[,,[]])[2]),o={};for(const k in defs)if(!pic.has(k)&&!/^(fp|angle|pix)/.test(k))o[k]=defs[k][4];return Object.assign(o,{evRate:0,waveMax:0,draftT:0,ballR:1,speed:.62,kick:1,cool:.8,magCool:.2,pulseCool:.6,hold:1.1})};
 const rules=x=>{for(const k in keep.cfg)if(k in x)cfg[k]=x[k]};
 function begin(i,view){
  if(Net.role){UIP.toast('question','TUTORIAL','Leave the lobby first');return false}
  if(playing&&!A.on)return false;
  if(!A.on){keep={cfg:{...cfg},count,run:RUN.pick,cam:VFX.opt.cam,map:$('realm').value,opt:JSON.stringify(VFX.opt),vfx:localStorage.swarmVfx,arena:VFX.arenaCam,online:onlineMode};if(onlineMode)setOnline(false)}
  if(view&&view!==(FPV.want()?FPV.mode():'fixed')){const v=localStorage.swarmVfx;VFX.opt.cam=view!=='fixed'?view:/first|chase/.test(keep.cam)?VFX.arenaCam||'fixed':keep.cam;try{if(v==null)localStorage.removeItem('swarmVfx');else localStorage.swarmVfx=v}catch{}}
  A.on=true;offer(false);T.seen=1;save();document.body.classList.add('tutoring');ac??=new AudioContext();ac.resume();level(i);return true}
 function level(i){
  const V=LEVELS[i],n=V.seats||2,couch=INP.couch;L?.s?.off?.();L={i,V,k:-1,s:null,got:0,wait:0,nth:0,side:1,intro:V.id==='match'?1.5:.9,ok:0,miss:0,msg:'',msgT:0,sl:1,hs:0};A.slow=1;if(V.id!=='events')world(keep.map);
  rules(MINE());if(V.seats)Object.assign(cfg,{speed:.8,kick:1.12});RUN.pick='none';RULES.remote={mode:'classic',diff:'easy',types:0,pickups:0,hazards:0,assist:0};INP.couch=false;
  playing=false;if(count!==n)selectCount(n);room.seats=room.seats.map(()=>null);room.seats[0]={};if(n===2)room.seats[2]={tut:1};
  Engine.startGame(room);room.rounds=0;quiet();room.ev=[];beginMatch();INP.couch=couch;banner=null;note='';until=0;L.list=V.steps();step(0)}
 const quiet=()=>{const r=room;r.waves=[1];r.wk=[0];r.wi=0;r.spT=1e9;r.pour=null;r.stale=0;r.mt=90;r.puT=1e9;r.total=r.spawned=0;for(const p of r.P){p.cb=0;if(p.lives>0&&p.lives<(L.V.seats||L.s?.low?3:r.c.LIVES)){p.lives=r.c.LIVES;p.chip=0;p.ls=p.ls}}}; // nobody is knocked out here
 function step(k){L.s?.off?.();gone();room.pu=[];room.ev=[];Object.assign(L,{k,s:L.list[k],got:0,wait:.5,ok:0,t:0,miss:0,ease:0,msgT:0,h:0,hs:0,good:0,cheer:'',go:0,et:0});A.slow=1;rules(MINE());if(L.V.seats)Object.assign(cfg,{speed:.8,kick:1.12});if(L.s.move)cfg.move=L.s.move;if(L.s.card)L.wait=1.1;L.s.on?.();ui()}
 function got(){if(L.ok||L.got>=L.s.n)return;L.got++;L.flash=1;L.miss=0;L.msgT=0;const f=[523,587,659,784][Math.min(3,L.got+(L.got>=L.s.n?1:0))];sound(f,.14,f,'triangle',.05);
  if(L.got>=L.s.n){setTimeout(()=>sound(784,.22,784,'triangle',.045),110);L.ok=L.s.after||.9;L.s.done?.()}ui()}
 function miss(t){L.msg=t;L.msgT=2.2;ui()}
 function next(){if(L.k+1<L.list.length)return step(L.k+1);
  T.ok[L.V.id]=1;save();for(const [f,t] of [[523,0],[659,90],[784,180],[1046,270]])setTimeout(()=>sound(f,.2,f,'triangle',.045),t);
  if(L.i+1<LEVELS.length){L.over=1.5;gone();L.s.off?.();ui()}else finish()}
 function skip(){if(!A.on)return;if(paused)pause();if(L.i+1<LEVELS.length)level(L.i+1);else finish(true)}
 const all=()=>LEVELS.every(V=>T.ok[V.id]);
 function finish(skipped){const v=VFX.opt.cam;if(!skipped&&all()){T.fp|=v==='first'?1:0;save();try{UIP.graduate()}catch{}}stop();card('end',v)}
 // leaving: through the pause menu, a finished lesson or anything else that ends the match. mode(false) always comes by here.
 function stop(){if(!A.on)return;paused=true;$('exitRun').click()}
 function restore(){A.on=false;A.slow=1;L?.s?.off?.();L=null;tourEl.hidden=true;const k=keep;keep=null;if($('realm').value!==k.map){$('realm').value=k.map;setTimeout(ensureView,0)}for(const x in k.cfg)cfg[x]=k.cfg[x];count=k.count;RUN.pick=k.run;RUN.mod='none';RULES.remote=null;document.body.classList.remove('tutoring');bar.hidden=hint.hidden=true;glow();
  if(VFX.opt.cam!==k.cam)VFX.set('cam',k.cam);VFX.arenaCam=k.arena;if(JSON.stringify(VFX.opt)===k.opt)try{if(k.vfx==null)localStorage.removeItem('swarmVfx');else localStorage.swarmVfx=k.vfx}catch{}
  if($('draft').open){offers=[];$('draft').close()}if(k.online)setTimeout(()=>{if(!playing)setOnline(true)},0);rulesMenuSync()}
 const mode0=mode;mode=function(on){if(!on&&A.on)restore();return mode0(on)};
 // a slider moved during a lesson is your own setting: it is saved, and used from the next real match on
 const change0=change;change=function(k,v){if(!A.on)return change0(k,v);const was=cfg[k];change0(k,v);const mine=cfg[k];keep.cfg[k]=mine;if(k in MINE())cfg[k]=was;try{localStorage.swarmRetro2=JSON.stringify(keep.cfg)}catch{}};
 // no wave counter, map-event bar, first-person key card or round banner on top of the lesson
 const hop0=hopper;hopper=function(){if(!A.on)return hop0()};const ym0=youMeter;youMeter=function(){if(!(A.on&&touch()&&W>H&&H<520)||DECK.on)return ym0()}; // a phone on its side: the panel would sit on your ship
 const mev0=mevHud;mevHud=function(){if(!A.on)return mev0()};const tip0=FPV.tip;FPV.tip=()=>{if(T.fp)FPV.learned=true;if(!A.on)return tip0()};
 const ev0=events;events=function(){if(A.on&&L)try{room.ev=room.ev.filter(e=>e[0]!=='lv'&&!(e[0]==='su'&&L.s.id!=='su'&&!L.V.seats));if(L.s.id!=='su'&&!L.V.seats)me().sun=0;for(const e of [...room.ev]){if(!A.on||!L)break;react(e)}}catch(e){console.warn(e)}return ev0.apply(this,arguments)};
 function react(e){if(L.over||L.intro>0)return;const s=L.s;
  if(e[0]==='g'&&e[3]===0&&!s.free){L.miss++;if(L.miss>1)L.ease=1;miss(L.miss>1?'NO RUSH · THE NEXT ONE IS SLOWER':'ALMOST · TRY AGAIN');L.wait=.9}
  if(!L.ok)s.ev?.(e)}
 function tick(dt){
  if(!A.on){offerTick();return}if(!playing||!L)return;
  if(dt>0){quiet();L.sl=1;if(L.good>0)L.good-=dt;
   if(L.msgT>0&&(L.msgT-=dt)<=0)ui();if(L.flash)L.flash=Math.max(0,L.flash-dt*2.5);
   if(L.over){if((L.over-=dt)<=0)level(L.i+1);return}
   if(L.intro>0){if((L.intro-=dt)<=0)ui()}
   else{L.t+=dt;rival();for(const b of room.balls)if(!L.s.free)guide(b,dt);
    if(L.shop>0&&(L.shop-=dt)<=0){const r=room;r.balls=[];r.ph='inter';r.timer=.9;r.gate=new Set([0]);cxRoundEnd(r);me().m.coin=Math.max(me().m.coin,8);L.shop=-1;ui()}
    if(L.ok){if((L.ok-=dt)<=0){L.ok=0;next()}}
    else{L.s.tick?.(dt);if(!A.on||!L)return;
     if(!L.s.free){if(!room.balls.length){if(L.s.serve&&(L.wait-=dt)<=0){L.wait=.6;L.s.serve();if(L.ease)for(const b of room.balls)b.v*=.75}}
      else for(const b of room.balls)if(b.last===0&&b.cap<0&&b.free>(L.s.ball?2.6:4.5)||b.age>26){gone();break}} // a ball that wandered off: a fresh one comes
     if(L.t>(L.s.max||(L.s.free?1e9:75))){L.got=L.s.n;next()}}} // never stuck
   if((tipT-=dt)<=0){tipT=.2;ui()}}
  if(L&&dt>0){if(L.hs>0){L.hs-=dt;slow(L.hk)}A.slow+=(L.sl-A.slow)*Math.min(1,dt*(L.sl<A.slow?22:7));if(A.slow>.985)A.slow=1}
  bar.hidden=hint.hidden=paused||!A.on;tourEl.style.visibility=paused?'hidden':'';if(!A.on||paused)glow()}
 // ---------- prompt bar ----------
 const css=document.createElement('style');css.textContent=`
#tutBar{position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:5;max-width:min(680px,94vw);padding:7px 14px 8px;background:#0c0e17e8;border:1px solid var(--line2);border-radius:var(--r1);text-align:center;pointer-events:none;zoom:var(--tz)}
#tutBar .th{display:flex;align-items:center;justify-content:center;gap:10px;font-size:10px;letter-spacing:.064em;color:var(--mute);white-space:nowrap}
#tutBar .tp{display:flex;gap:3px}#tutBar .tp i{width:9px;height:9px;background:#ffffff1f}#tutBar .tp i.d{background:var(--acc)}#tutBar .tp i.l{width:14px;height:4px}#tutBar .tp i.l.d{background:var(--ink)}#tutBar .tp i.l.c{background:var(--acc)}
#tutBar .tt{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px 7px;min-height:28px;margin-top:5px;font-weight:600;font-size:16px;letter-spacing:.033em;color:var(--ink)}
#tutBar .tc{display:flex;align-items:center;gap:14px;margin:7px 4px 1px;text-align:left}#tutBar .tc .bPic{width:74px;height:74px;fill:currentColor;stroke:none;color:var(--k)}#tutBar .tc .evP{width:128px;aspect-ratio:16/9;object-fit:cover;border-radius:var(--r1)}
#tutBar .tc b{font-size:21px;letter-spacing:0;line-height:1.15;color:var(--ink)}#tutBar .tc em{display:inline-block;margin-left:9px;padding:2px 8px;border:1px solid var(--k);border-radius:20px;font-style:normal;font-weight:600;font-size:12px;vertical-align:3px;color:var(--k)}#tutBar .tc p{margin:3px 0 0;font-size:15px;line-height:1.3;color:#d8d4c8}
#tutBar .tc .tt{justify-content:flex-start;margin-top:4px;min-height:26px}#tutBar.card{border-color:var(--k);transform-origin:50% 0;transition:transform .35s cubic-bezier(.3,1.3,.5,1);transform:translateX(-50%) scale(.92)}#tutBar.card.new{transform:translateX(-50%) scale(1.06)}#tutBar .ac{display:inline-flex;align-items:center;gap:7px;color:var(--acc);font-size:16px}#tutBar .ac svg,#tutBar .ac .px{width:19px;height:19px;fill:currentColor;stroke:none}
#tutBar .pg{display:inline-block;width:110px;height:10px;border:1px solid var(--line2);border-radius:3px;overflow:hidden;background:#0006}#tutBar .pg i{display:block;height:100%;background:var(--acc)}
#tutTour{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:4;width:min(980px,94vw);padding:16px;background:#0c0e17f2;border:1px solid var(--line2);border-radius:var(--r2,10px);cursor:pointer;max-height:96vh;overflow:auto;zoom:var(--tz)}#tutTour h2{margin:0 0 12px;text-align:center;font-size:18px}
#tutBar .tt kbd{margin:0;padding:5px 7px;font-size:12px;white-space:nowrap}#tutBar .tt.ok{color:#8fd6a8}#tutBar .tt.no{color:var(--acc)}
.tutoring svg.tk{width:12px;height:14px;vertical-align:-3px}#tutBar kbd svg,#tutKey kbd svg{width:14px;height:14px;vertical-align:-3px}#tutBar .tr{width:18px;height:18px;border:3px solid var(--r);border-radius:50%;background:#f2efe6}#tutBar .tr.b{background:var(--r);border-color:#f2efe6}
#tutHint{position:fixed;right:22px;top:70px;z-index:4;padding:3px 7px;border-radius:var(--r1);background:#0c0e17c0;font-size:10px;letter-spacing:.051em;color:var(--mute);pointer-events:none}#tutHint kbd{font-size:10px;padding:3px 4px}
#tutKey .gl{zoom:1.5}.tutoring #itemBar.mid{bottom:138px}#tutKey{position:fixed;left:0;top:0;z-index:3;pointer-events:none;will-change:transform}#tutKey kbd{display:block;margin:0;padding:8px 10px;font-size:15px;border-color:var(--acc);border-bottom-width:4px;background:#1c1a14f0;color:var(--ink);white-space:nowrap;animation:tutP .7s steps(2,jump-none) infinite}@keyframes tutP{0%,45%{transform:none}55%,100%{transform:translateY(3px);border-bottom-width:1px}}
#mobile button.tutGlow,#itemBar button.tutGlow{border-color:var(--acc);box-shadow:0 0 0 3px #f0b44c66}
.tutoring #itemTip,.tutoring #loadout,.tutoring #pauseMenu [data-p=replay],.tutoring #pauseMenu [data-p=photo],.tutoring #pauseMenu [data-p=help],.tutoring #pauseMenu .puLeg,.tutoring #pauseMenu h3,body:not(.tutoring) #pauseMenu .tutP{display:none!important}
#tutNote{margin:0 0 10px;padding:9px 12px;border:1px solid var(--acc);color:var(--ink);font-size:13px;font-weight:600;letter-spacing:.04em}
#tutDlg{width:min(760px,95vw);padding:20px}#tutDlg h2{display:flex;justify-content:space-between;align-items:center;gap:12px}#tutDlg .tx{min-width:40px;min-height:40px;font-size:16px}#tutDlg p{margin:4px 0 14px;color:var(--mute);font-size:13px}
#tutDlg .tl{display:grid;grid-template-columns:1fr 1fr;grid-auto-flow:column;grid-template-rows:repeat(5,auto);gap:6px;margin:0 0 14px}#tutDlg .tl button{display:grid;grid-template-columns:20px 22px 1fr auto;align-items:center;gap:10px;min-height:46px;padding:4px 14px;text-align:left;border:1px solid var(--line2);border-radius:var(--r1);background:#11131e}
#tutDlg .tl button:hover,#tutDlg .tl button:focus-visible{border-color:var(--ink);background:#151826}#tutDlg .tl .now{border-color:var(--acc)}#tutDlg .tl b{font-size:13px;letter-spacing:.042em}#tutDlg .tl small{display:block;color:var(--mute);font-size:11px}#tutDlg .tl em{font-style:normal;color:var(--mute);font-weight:700}#tutDlg .tl .px{width:18px;height:18px;fill:currentColor;stroke:none}#tutDlg .tl u{text-decoration:none;color:#8fd6a8;font-size:16px}
#tutDlg .seg{display:flex}#tutDlg .seg button{flex:1;min-height:40px}#tutDlg .tv{display:flex;align-items:center;gap:12px;margin:0 0 14px}#tutDlg .tv .seg{flex:1}#tutDlg .tv span{font-size:11px;letter-spacing:.064em;color:var(--mute)}
#tutDlg .tb{display:flex;gap:8px}#tutDlg .tb .primary{flex:1;margin:0;min-height:48px;justify-content:center}#tutDlg .tb .g{min-height:48px;padding:0 16px;border:1px solid var(--line2);border-radius:var(--r1);font-size:12px;letter-spacing:.046em}#tutDlg .tb .g:hover{border-color:var(--ink)}
#tutDlg .tg{display:grid;grid-template-columns:repeat(10,1fr);gap:6px;margin:16px 0}#tutDlg .tg i{height:8px;background:var(--acc)}#tutDlg .tg i.o{background:#ffffff1f}
#tutOffer{position:fixed;right:22px;bottom:22px;z-index:6;width:min(330px,92vw);padding:14px 16px;background:#0c0e17f5;border:1px solid var(--line2);border-left:3px solid var(--acc);border-radius:var(--r1)}#tutOffer b{display:block;font-size:14px;letter-spacing:.038em}#tutOffer span{display:block;margin:3px 0 12px;color:var(--mute);font-size:12px}#tutOffer div{display:flex;gap:8px}#tutOffer button{min-height:40px;padding:0 14px;border:1px solid var(--line2);border-radius:var(--r1);font-size:12px;font-weight:600;letter-spacing:.042em}#tutOffer .y{flex:1;background:var(--acc);border-color:var(--acc);color:#16110a}
@media(max-aspect-ratio:9/10){#tutBar{top:52px;width:94vw}#tutHint{top:auto;right:auto;left:12px;bottom:96px;display:none}#tutDlg .tl{gap:5px}#tutDlg .tl small{display:none}#tutDlg .tl button{padding:4px 9px;gap:7px}#tutTour{top:53%;padding:10px}#tutTour h2{display:none}#tutBar .tc .evP{width:92px}#tutOffer{left:4vw;right:4vw;width:auto;bottom:auto;top:64px}}
@media(max-height:520px){#tutBar{top:6px;padding:4px 10px 5px;}#tutBar .tt{font-size:12px;margin-top:2px;min-height:22px}#tutHint{top:56px}#tutDlg{padding:12px}#tutDlg p{display:none}#tutDlg .tl{margin:8px 0;gap:4px}#tutBar .tc{gap:9px;margin-top:3px}#tutBar .tc .bPic{width:44px;height:44px}#tutBar .tc .evP{width:74px}#tutBar .tc b{font-size:15px}#tutBar .tc p{font-size:12px;margin:0}#tutTour{padding:8px;top:56%;width:min(760px,90vw)}#tutTour .evTour span,#tutTour h2{display:none}#tutTour .evTour{grid-template-columns:repeat(4,1fr)}#tutDlg .tl button{min-height:33px;padding:0 10px}#tutDlg .tl small{line-height:1.1}#tutDlg .tx{min-height:32px}#tutDlg .tl{margin:4px 0 6px;gap:3px}#tutDlg .tv{margin:0 0 6px}#tutDlg .tb .primary{min-height:44px}}
@media(pointer:coarse){#tutDlg .seg button,#tutOffer button{min-height:44px}}@media(prefers-reduced-motion:reduce){#tutKey kbd{animation:none}}`;document.head.append(css);
 const mk=(id,tag='div')=>{const e=document.createElement(tag);e.id=id;e.hidden=tag==='div';document.body.append(e);return e},bar=mk('tutBar'),hint=mk('tutHint'),keyEl=mk('tutKey'),tourEl=mk('tutTour');tourEl.onpointerdown=tourEl.onclick=()=>{if(L)L.go=1};tourEl.oncontextmenu=e=>e.preventDefault();bar.setAttribute('role','status');bar.setAttribute('aria-live','polite');
 const put=(e,h)=>{if(e._h!==h){e._h=h;e.innerHTML=h}};
 function ui(){if(!A.on||!L)return;const s=L.s,lv=LEVELS.map((_,i)=>'<i class="l '+(i<L.i?'d':i===L.i?'c':'')+'"></i>').join('');
  const big=L.over?['ok','✓ '+L.V.name.toUpperCase()+' · DONE']:L.intro>0?['',L.V.txt.toUpperCase()]:L.ok?['ok','✓ '+(L.cheer||(s.n>1?'WELL DONE':'YES!'))]:L.good>0?['ok','✓ '+L.cheer]:L.msgT>0?['no',L.msg]:L.shop>0?['ok','✓ GOAL! TIME FOR THE SHOP']:['',s.say()];
  const c=L.over||L.intro>0?null:s.card?.();bar.classList.toggle('card',!!c);bar.classList.toggle('new',!!c&&L.t<2.2);bar.style.setProperty('--k',c?'color-mix(in srgb,'+c.col+' 72%,#fff)':'');
  put(bar,'<div class="th"><span class="tp">'+lv+'</span><span>'+(L.i+1)+' · '+L.V.name.toUpperCase()+'</span>'+(s.n>1&&!(L.intro>0)&&!L.over?'<span class="tp">'+Array.from({length:s.n},(_,i)=>'<i class="'+(i<L.got?'d':'')+'"></i>').join('')+'</span>':'')+'</div>'+(c?'<div class="tc">'+c.pic+'<div><b>'+c.name+'</b><em>'+c.tag+'</em><p>'+c.txt+'</p>':'')+'<div class="tt '+big[0]+'">'+big[1].replace(/ · /g,' <span style="color:var(--mute)">·</span> ')+'</div>'+(c?'</div></div>':''));
  put(hint,touch()?'':key('pause')+' SKIP OR EXIT');bar.hidden=hint.hidden=paused;
  const nv=document.querySelector('nav')?.getBoundingClientRect(),wide=!DECK.on&&nv?.width&&W>H*.9;bar.style.maxWidth=wide?Math.max(260,2*(nv.left-10-W/2))+'px':'';if(wide)hint.style.top=nv.bottom+5+'px'} // clear of the buttons in the corner
 // the on-screen button to tap glows (touch, item bar)
 function glow(a){const id=a&&(touch()?{mag:'#mag',fire:'#pulse',boost:'#boost2'}[a]:'')||(a==='item'?'#itemBar [data-k]:not([data-k=ult])':a==='ult'?'#itemBar [data-k=ult]':''),e=id?document.querySelector(id):null;for(const x of document.querySelectorAll('.tutGlow'))if(x!==e)x.classList.remove('tutGlow');e?.classList.add('tutGlow');if(!a)keyEl.hidden=true;return e}
 // ---------- pictures in the arena: marks, arrows, the open goal ----------
 const OKC='#8fd6a8';
 function dots(x,y,r,col,n=20,h=3,al=.9,part=1){for(let i=0;i<n*part;i++){const a=part<1||h===5?i/n*tau-tau/4:i/n*tau+clock*.5,[px,py]=fieldPoint(x+Math.cos(a)*r,y+Math.sin(a)*r,h);if(px<-99)continue;const s=fp()?cl(FPV.px*4,2,7):3;g.globalAlpha=al;g.fillStyle='#05060b';g.fillRect(Math.round(px-s/2)-1,Math.round(py-s/2)-1,s+2,s+2);g.fillStyle=col;g.fillRect(Math.round(px-s/2),Math.round(py-s/2),s,s)}g.globalAlpha=1}
 // pixel chevron: dir 0 = down, -1 / 1 = left / right
 function chev(x,y,dir,col,u=3,al=1){for(const o of [1,0]){g.globalAlpha=al;g.fillStyle=o?'#05060b':col;for(let i=-3;i<=3;i++){const k=(3-Math.abs(i))*u,px=dir?x+dir*k:x+i*u,py=dir?y+i*u:y+k;g.fillRect(Math.round(px)-o,Math.round(py)-o,(dir?2*u:u)+2*o,(dir?u:2*u)+2*o)}}g.globalAlpha=1}
 const bob=()=>rm()?0:Math.round(Math.sin(clock*6)*4);
 // first person: just beyond the hood, where you can see the floor; covered = the green mark on your hood says it already
 function mark(u,ok){const F=fp(),y=room.c.PY-(F?78:6),[a,b]=fieldPoint(u,y,F?8:52);dots(u,y,F?22:30,ok?OKC:UI.acc,18,3);if(a>-99&&!(F&&ok))chev(a,b+bob()-(F?24:14),0,ok?OKC:UI.acc,3)}
 function draw(){
  if(!A.on||!L||!playing||paused||L.over||L.intro>0)return glow();const s=L.s,p=me(),c=room.c;g.save();
  if(!L.ok&&room.ph==='play'){
   if(s.spot)mark(L.spot*LIM(),Math.abs(p.u-L.spot*LIM())<60);
   if(s.land)for(const b of room.balls){if(b.last===0||b.cap>=0)continue;const ok=Math.abs(b.tg-p.u)<width(p);mark(b.tg,ok);
    for(let k=1;k<9;k++){const f=((k+clock*2)%9)/9,[x,y]=fieldPoint(b.x+(b.tg-b.x)*f,b.y+(c.PY-b.y)*f,8);if(x>-99){g.globalAlpha=.55*(1-f*.4);g.fillStyle=UI.ink;g.fillRect(Math.round(x)-1,Math.round(y)-1,3,3)}}g.globalAlpha=1;
    if(s.rush&&!ok){const d=Math.sign(b.tg-p.u),n=Math.max(2,Math.floor(Math.abs(b.tg-p.u)/110));for(let k=1;k<n;k++){const [x,y]=fieldPoint(p.u+(b.tg-p.u)*k/n,c.PY-4,10);if(x>-99)chev(x,y,d,UI.acc,2,.35+.65*(((k-clock*7)%3+3)%3<1))}}}
   if(s.hint)for(const b of room.balls)if(b.last!==0&&b.cap<0&&(L.ease||L.t>9))mark(b.tg,Math.abs(b.tg-p.u)<width(p));
   if(s.foe&&caught()){const [x,y]=foe(),q=fieldPoint(x,y,40);if(q[0]>-99){chev(q[0],q[1]-20+bob(),0,full()>=.98?OKC:UI.mute,3)}dots(p.u,c.PY,46,full()>=.98?OKC:UI.acc,28,5,.95,full())}
   if(s.goal&&(held()||s.goals)){const x0=L.side>0?-c.G+14:14,x1=L.side>0?-14:c.G-14,q=[[x0,0],[x1,0],[x1,46],[x0,46]].map(([x,h])=>fieldPoint(x,-c.A+4,h));
    if(q.every(z=>z[0]>-99)){const al=rm()?.8:.65+.35*Math.sin(clock*5);path(q,OKC+'26',OKC,2);g.globalAlpha=al;path([...q,q[0]],null,OKC,2);g.globalAlpha=1;const m=fieldPoint((x0+x1)/2,-c.A+4,46);chev(m[0],m[1]+(fp()?-26:-22)+bob(),0,OKC,3)}}
   if(s.goals)for(let i=1;i<room.N;i++){const [x,y]=Engine.toW(c,i,0,c.A-34),q=fieldPoint(x,y,12);if(q[0]>-99&&L.t<9)chev(q[0],q[1]-20+bob(),0,OKC,3,Math.min(1,9-L.t))}
   if(s.box)for(const q of room.pu){const [x,y]=fieldPoint(q.x,q.y,50);if(x>-99)chev(x,y-16+bob(),0,UI.acc,3)}
   if(s.ring){const hot=s.cue?!!s.cue():room.balls.some(b=>b.last!==0&&near(b)<pulseRange(p)-6);dots(p.u,c.PY,pulseRange(p),hot?OKC:UI.ink,34,4,hot?.95:.7);if(s.id==='defend'){const b=inc();if(b){const [x,y]=fieldPoint(b.x,b.y,10),[u,v]=fieldPoint(p.u,c.PY-30,10);if(x>-99&&u>-99)for(let k=1;k<9;k++){const f=((k+clock*3)%9)/9;g.globalAlpha=.7*(1-f*.5);g.fillStyle=hot?OKC:'#f58a3a';g.fillRect(Math.round(x+(u-x)*f)-2,Math.round(y+(v-y)*f)-2,4,4)}g.globalAlpha=1}}}
   if(L.s.id==='move'&&!fp()&&L.t<4){const [x,y]=view?view.ship(0):fieldPoint(p.u,c.PY);chev(x,y-42+bob(),0,C[0],3)}}
  g.restore();
  // the button to press right now, next to your ship (first person: right below the crosshair's side, never on it)
  const a=!L.ok&&room.ph==='play'?s.cue?.():'';if(!a){glow();return}if(glow(a)||touch()){keyEl.hidden=true;return}
  put(keyEl,key(a));keyEl.hidden=false;let x,y;if(fp()){x=W/2+Math.min(150,W*.16);y=H*.5+34}else{[x,y]=view?view.ship(0):fieldPoint(p.u,c.PY);x+=Math.max(54,scale*width(p)+18);y-=16;if(x>W-120)x-=2*Math.max(54,scale*width(p)+18)+keyEl.offsetWidth}
  keyEl.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px)'}
 // ---------- start card, end card, offer ----------
 const dlg=mk('tutDlg','dialog');dlg.setAttribute('aria-labelledby','tutH');
 function card(k,view){vsel=/first|chase/.test(view)?view:view?'fixed':FPV.want()?FPV.mode():'fixed';const nx=LEVELS.findIndex(V=>!T.ok[V.id]),now=nx<0?0:nx,end=k==='end',fin=nx<0;
  const seg='<div class="tv"><span>VIEW</span><div class="seg" role="group" aria-label="View"><button type="button" data-tv="fixed">ARENA</button><button type="button" data-tv="chase">3RD PERSON</button><button type="button" data-tv="first">1ST PERSON</button></div></div>';
  dlg.innerHTML='<h2 id="tutH">'+(end?fin?'YOU\'RE READY':'TUTORIAL':'TUTORIAL')+'<button type="button" class="tx" data-back aria-label="Close">✕</button></h2>'+(end
   ?'<p>'+(fin?'You know every move and every ball. Now win a match.':'You can do the other lessons any time.')+'</p><div class="tg">'+LEVELS.map(V=>'<i class="'+(T.ok[V.id]?'':'o')+'"></i>').join('')+'</div>'+seg+'<div class="tb"><button type="button" class="g" data-tl>LESSONS</button><button type="button" class="primary" data-tp>PLAY A MATCH</button></div>'
   :'<p>Short lessons, learn by doing. Pick any one.</p><div class="tl">'+LEVELS.map((V,i)=>'<button type="button" data-ti="'+i+'" class="'+(i===now?'now':'')+'"><em>'+(i+1)+'</em>'+UIP.pix(V.ic)+'<span><b>'+V.name+'</b><small>'+V.txt+'</small></span><u>'+(T.ok[V.id]?'✓':'')+'</u></button>').join('')+'</div>'+seg+'<div class="tb"><button type="button" class="primary" data-ti="'+now+'">'+(Object.keys(T.ok).length&&!fin?'CONTINUE':'START')+'</button></div>');
  seg1();if(!dlg.open)dlg.showModal();dlg.querySelector('.primary').focus({preventScroll:true})}
 function seg1(){for(const b of dlg.querySelectorAll('[data-tv]')){const on=b.dataset.tv===vsel;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)}}
 dlg.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const D=b.dataset;
  if(D.tv){vsel=D.tv;seg1()}else if(D.ti!=null){dlg.close();begin(+D.ti,vsel)}else if('tl' in D)card('');else if('tp' in D){dlg.close();if(vsel!==(FPV.want()?FPV.mode():'fixed'))VFX.set('cam',vsel!=='fixed'?vsel:VFX.arenaCam||'fixed');$('go').click()}else dlg.close()});
 function open(){if(A.on)return;if(playing){if(Net.role)return;UIP.toast('question','TUTORIAL','Finish or leave this match first');return}offer(false);card('')}
 // offered once to someone who never played; any answer (or simply playing a match) and it never comes back
 const off=mk('tutOffer');off.innerHTML='<b>NEW HERE?</b><span>Learn the game in 5 minutes.</span><div><button type="button" class="y">SHOW ME</button><button type="button" class="n">NO THANKS</button></div>';
 off.querySelector('.y').onclick=()=>{T.seen=1;save();open()};off.querySelector('.n').onclick=()=>{T.seen=1;save();offer(false)};
 function offer(on){if(off.hidden===on)off.hidden=!on}
 function offerTick(){if(T.seen)return offer(false);if(playing||UIP.profile.S?.matches>0){T.seen=1;save();return offer(false)}offer(performance.now()>1200&&!onlineMode&&!document.querySelector('dialog[open]')&&!document.querySelector('#lobbyDlg:not([hidden])'))}
 // pause menu: two more buttons during a lesson
 (()=>{const q=document.querySelector('#pauseMenu [data-p=quit]');if(!q)return;q.insertAdjacentHTML('beforebegin','<button class="tutP" data-tut="skip">Skip this lesson</button><button class="tutP" data-tut="list">All lessons</button>');
  $('pauseMenu').addEventListener('click',e=>{const b=e.target.closest('[data-tut]');if(!b)return;if(b.dataset.tut==='skip')skip();else{stop();open()}})})();
 // the shop and the cards, explained once inside their own window
 const note1=()=>{const d=$('draft');let n=$('tutNote');if(!A.on||!d.open){n?.remove();return}if(!n){n=document.createElement('p');n.id='tutNote';d.prepend(n)}
  put(n,d.classList.contains('shopStep')?'SHOP · Every round pays coins. Buy something if you like, then go on.':'CARDS · Pick 1 of 3. It makes your ship stronger until the match ends.')};
 new MutationObserver(note1).observe($('draft'),{attributes:true,attributeFilter:['class','open']});
 A.tick=tick;A.draw=draw;
 // until the home page has its own button
 setTimeout(()=>{let b=$('tutBtn');if(!b){b=document.createElement('button');b.id='tutBtn';b.type='button';b.innerHTML=UIP.pix('question')+' Tutorial';b.style.cssText='align-self:flex-start;display:flex;align-items:center;gap:8px;min-height:36px;font-size:12px;letter-spacing:.038em';b.firstChild.style.fill='currentColor';b.firstChild.style.stroke='none';b.onclick=open;($('ctlBtn')||$('go'))?.after(b)}},0);
 return A})();
