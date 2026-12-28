// ===== Controls: control schemes, rebindable actions, glyphs, capture UI, gamepad polling, key bar =====
// Binding codes: 'k:<KeyboardEvent.code>', 'm:<mouse button>', 'w:u' / 'w:d' = wheel, 'c:0+2' = two mouse buttons pressed together, 'g:<gamepad button>'.
// The PC scheme you chose and the controller are always live at the same time; the device used last decides which buttons the prompts show.
const CTL=(()=>{
 const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
 const GROUPS=[['Move',[['left','Left'],['right','Right'],['boost','Boost (hold)']]],
  ['Magnet and shot',[['mag','Magnet (hold)'],['fire','Fire / Pulse'],['aimL','Aim left'],['aimR','Aim right']]],
  ['Powers',[['tac','Tactical'],['ult','Ultimate'],['bomb','Bomb'],['item','Use item']]],
  ['View',[['camMode','Arena / third / first person'],['cam','Camera height or sliders'],['lookU','Look up'],['lookD','Look down'],['photo','Photo mode'],['replay','Replay']]],
  ['Game',[['pause','Pause / Menu'],['emote','Emote'],['sound','Sound'],['music','Music']]]];
 const ACTIONS=GROUPS.flatMap(g=>g[1]),NAME=Object.fromEntries(ACTIONS),HOLD=['left','right','boost','mag','aimL','aimR','lookU','lookD'];
 const none=['',''],HIDE={pad:['aimL','aimR','lookU','lookD'],mouse:['left','right','aimL','aimR','lookU','lookD'],kbm:['lookU','lookD'],kb:[]}; // the stick or the mouse already does these
 const SCHEMES={
  kbm:{name:'Mouse + Keys',ptr:true,tip:'Hold the magnet, aim with the mouse, fire.',fixed:'Mouse moves and aims',
   b:{left:['k:KeyA','k:ArrowLeft'],right:['k:KeyD','k:ArrowRight'],boost:['m:1',''],mag:['k:Space','m:0'],fire:['k:KeyE','m:2'],aimL:['k:KeyZ',''],aimR:['k:KeyX',''],tac:['k:ShiftLeft',''],ult:['k:KeyQ',''],bomb:['k:KeyF','m:3'],item:['k:KeyG','m:4'],
    camMode:['k:KeyV',''],cam:['k:KeyC',''],lookU:none,lookD:none,photo:['k:KeyO',''],replay:['k:KeyR',''],pause:['k:KeyP','k:Escape'],emote:['k:KeyT',''],sound:['k:KeyM',''],music:['k:KeyN','']}},
  mouse:{name:'Mouse only',ptr:true,tip:'A normal 3-button mouse does it all. "Left + Right" means: press both at the same moment.',fixed:'Mouse moves and aims',
   b:{left:none,right:none,boost:['m:1',''],mag:['m:0',''],fire:['m:2',''],aimL:none,aimR:none,tac:['w:u',''],ult:['c:0+2','m:4'],bomb:['m:3','k:KeyF'],item:['w:d','k:KeyG'],
    camMode:['c:0+1','k:KeyV'],cam:['k:KeyC',''],lookU:none,lookD:none,photo:['k:KeyO',''],replay:['k:KeyR',''],pause:['c:1+2','k:Escape'],emote:['k:KeyT',''],sound:['k:KeyM',''],music:['k:KeyN','']}},
  kb:{name:'Keys only',ptr:false,tip:'The mouse is ignored during a match.',fixed:'',
   b:{left:['k:KeyA','k:ArrowLeft'],right:['k:KeyD','k:ArrowRight'],boost:['k:ShiftLeft','k:ShiftRight'],mag:['k:Space','k:KeyJ'],fire:['k:KeyE','k:KeyK'],aimL:['k:KeyZ','k:ArrowUp'],aimR:['k:KeyX','k:ArrowDown'],tac:['k:KeyW','k:KeyH'],ult:['k:KeyQ','k:KeyI'],bomb:['k:KeyF','k:KeyL'],item:['k:KeyG','k:KeyU'],
    camMode:['k:KeyV',''],cam:['k:KeyC',''],lookU:['k:PageUp',''],lookD:['k:PageDown',''],photo:['k:KeyO',''],replay:['k:KeyR',''],pause:['k:KeyP','k:Escape'],emote:['k:KeyT',''],sound:['k:KeyM',''],music:['k:KeyN','']}},
  pad:{name:'Controller',ptr:false,tip:'Works as soon as you press a button on it.',fixed:'Left stick moves · Right stick aims and looks',
   b:{left:['g:14',''],right:['g:15',''],boost:['g:5','g:10'],mag:['g:6','g:0'],fire:['g:7','g:1'],aimL:none,aimR:none,tac:['g:4',''],ult:['g:3',''],bomb:['g:2',''],item:['g:13',''],
    camMode:['g:8',''],cam:['g:11',''],lookU:none,lookD:none,photo:none,replay:none,pause:['g:9',''],emote:['g:12',''],sound:none,music:none}}};
 const PADN=['A','B','X','Y','LB','RB','LT','RT','View','Menu','L3','R3','D-pad ↑','D-pad ↓','D-pad ←','D-pad →','Guide'],PSN=['✕','○','□','△','L1','R1','L2','R2','Create','Options'];
 const KEYN={Space:'Space',Escape:'Esc',ShiftLeft:'L-Shift',ShiftRight:'R-Shift',ControlLeft:'L-Ctrl',ControlRight:'R-Ctrl',AltLeft:'L-Alt',AltRight:'R-Alt',PageUp:'PgUp',PageDown:'PgDn',Backspace:'Bksp',Delete:'Del',
  ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',Enter:'Enter',Tab:'Tab',Backquote:'`',Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']',
  Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',Backslash:'\\',CapsLock:'Caps',MetaLeft:'Meta',MetaRight:'Meta'};
 const MB=['Left click','Middle click','Right click'],MS=['Left','Middle','Right'];
 const ps=()=>/054c|dualse|dualsh|playstation|sony/i.test((gp||pad())?.id||'');
 const label=c=>{if(!c)return '';const t=c[0],v=c.slice(2);if(t==='m')return MB[+v]||'Mouse '+(+v+1);if(t==='w')return v==='u'?'Wheel up':'Wheel down';if(t==='c')return v.split('+').map(x=>MS[+x]||x).join(' + ');
  if(t==='g')return ps()&&PSN[+v]||PADN[+v]||'Btn '+v;return KEYN[v]||v.replace(/^Key/,'').replace(/^Digit/,'').replace(/^Numpad/,'Num ')};
 const EDGE=['fire','bomb','tac','ult','item','emote','camMode','photo','replay','cam','pause','sound','music'];
 // ----- saved state. v4: tactical, wheel and chords, new controller layout. Your own binds from v3 stay when they are still valid.
 const CTL_V=4;let st={pc:'kbm',chosen:false,b:{},v:CTL_V};
 const valid=(s,c)=>c===''||typeof c==='string'&&(s==='pad'?/^g:\d+$/:/^(k:\w+|m:\d+|w:[ud]|c:\d\+\d)$/).test(c);
 try{const o=JSON.parse(localStorage.swarmControls||'{}');if(o.v>=3){
   for(const s in SCHEMES)for(const [a,v] of Object.entries(o.b?.[s]||{}))if(NAME[a]&&Array.isArray(v)){const w=[0,1].map(i=>valid(s,v[i]??'')?v[i]??'':'');if(v.some(Boolean)?w.some(Boolean):o.v===CTL_V||a!=='pause')(st.b[s]??={})[a]=w}
   st.chosen=!!o.chosen}
  const pc=o.pc||o.scheme;if(SCHEMES[pc]&&pc!=='pad')st.pc=pc}catch{}
 const SPARE=[['k:KeyW','k:KeyH','k:KeyB','k:KeyJ','k:KeyU','k:KeyY','k:KeyL'],['g:10','g:11','g:13','g:12','g:1','g:0','g:4']];
 // your own binds win: a default that uses the same button steps aside
 const bindsOf=s=>{const d=SCHEMES[s].b,o=st.b[s]||{},own=new Set(Object.values(o).flat().filter(Boolean)),r={};for(const [a] of ACTIONS)r[a]=o[a]?o[a].slice(0,2):d[a].map(c=>own.has(c)?'':c);
  for(const [a] of ACTIONS)if(!o[a]&&d[a].some(Boolean)&&!r[a].some(Boolean)){const used=new Set(Object.values(r).flat()),c=SPARE[s==='pad'?1:0].find(c=>!used.has(c));if(c)r[a]=[c,'']} // never leave an action without a button
  return r};

 let dev=matchMedia?.('(pointer:coarse)').matches&&!matchMedia('(any-pointer:fine)').matches?'touch':'mouse',PC=bindsOf(st.pc),GP=bindsOf('pad'),edit=st.pc,msg='';
 const scheme=()=>dev==='pad'?'pad':st.pc;let B=PC;
 const save=()=>{try{localStorage.swarmControls=JSON.stringify(st)}catch{};PC=bindsOf(st.pc);GP=bindsOf('pad');B=dev==='pad'?GP:PC;render();help()};
 const padNow=[],mute=[];let padPrev=[],gp=null,padIx=-1,capturing=null,armT=0;
 const pads=()=>[...(navigator.getGamepads?.()||[])].filter(g=>g&&g.connected!==false);
 // several controllers (or odd devices that call themselves one): the one used last counts; in couch 2P the first stays player 1
 const pad=()=>{const l=pads();return l.find(g=>g.index===padIx)||l.find(g=>g.mapping==='standard')||l[0]||null};
 const isDown=c=>!!c&&(c[0]==='g'?!!padNow[+c.slice(2)]:!!keys[c]);
 let magT=false; // hold-to-toggle magnet (accessibility option, PLUS_A11Y.toggleMag)
 const tog=()=>!!window.PLUS_A11Y?.toggleMag,all=a=>[...PC[a],...GP[a]];
 const act=a=>a==='mag'&&tog()?magT:all(a).some(isDown);
 const bound=c=>Object.values(c[0]==='g'?GP:PC).some(v=>v.includes(c));
 // ----- which device is in use -----
 let mvN=0,mvT=0;
 function setDev(d){if(d===dev)return;const was=dev;dev=d;document.body.dataset.dev=d;B=d==='pad'?GP:PC;if(was==='pad'||d==='pad')help();refresh();if(typeof NAV!=='undefined')NAV.dev(d,was)}
 document.body.dataset.dev=dev;
 addEventListener('pointermove',e=>{if(!e.isTrusted||e.pointerType!=='mouse'||dev==='mouse')return;const n=performance.now();if(n-mvT>400)mvN=0;mvT=n;mvN+=Math.abs(e.movementX)+Math.abs(e.movementY);if(mvN>14){mvN=0;setDev('mouse')}},true); // a nudged desk is not a new device
 addEventListener('pointerdown',e=>{if(e.isTrusted)setDev(e.pointerType==='mouse'?'mouse':'touch')},true);
 addEventListener('wheel',e=>{if(e.isTrusted)setDev('mouse')},{capture:true,passive:true});
 addEventListener('keydown',e=>{if(e.isTrusted)setDev('kb')},true);
 // ----- actions -----
 function musicToggle(){if(typeof musicVolume==='function'){const v=musicVolume();musicVolume(v>0?0:(typeof AUD!=='undefined'&&AUD.musicVol)||1)}}
 function edge(a){
  if(a==='cam')return FPV.chase&&playing?CAMT.open():$('cam').click();if(a==='sound')return $('audio').click();if(a==='music')return musicToggle();if(a==='pause'){if(typeof LOCK!=='undefined'&&LOCK.byEsc&&performance.now()-LOCK.lost<350){LOCK.byEsc=false;return}return pause()}
  if(typeof VFX!=='undefined'){if(a==='camMode'){VFX.nextCam();return}
   if(a==='photo')return VFX.photo(true);if(a==='replay')return VFX.replay()}
  if(!playing||paused)return;if(a==='fire')keys.fireTap=true;if(a==='bomb')useBomb();if(a==='tac'&&typeof useTac==='function')useTac();if(a==='ult')useUlt();if(a==='item')ITEMS.next();if(a==='emote'&&typeof SOC!=='undefined')SOC.stepEmote()}
 function press(c,e){
  const M=c[0]==='g'?GP:PC;if(c[0]!=='w')keys[c]=true;let used=false;
  if(tog()&&playing&&!paused&&M.mag.includes(c)){magT=!magT;used=true}
  for(const a of EDGE)if(M[a].includes(c)){edge(a);used=true}
  if(!used&&playing&&(c==='k:Escape'||c==='g:9')&&!bound(c)){edge('pause');used=true} // there is always a way out
  if(used||(playing&&bound(c)))e?.preventDefault?.()}
 // two buttons within 110 ms = a chord. An ultimate that is not charged yet leaves both buttons their normal job.
 const mT={};
 const chordOf=b=>{const n=performance.now();for(const k in mT)if(+k!==b&&n-mT[k]<110)return 'c:'+[+k,b].sort().join('+');return ''};
 function mouse(b,e){const c=chordOf(b);mT[b]=performance.now();
  if(c&&bound(c)&&!(PC.ult.includes(c)&&!(room.P[0].ult>=1))){for(const x of c.slice(2).split('+'))keys['m:'+x]=false;keys.fireTap=false;press(c,e)}else press('m:'+b,e)}
 function mouseUp(b){delete mT[b];keys['m:'+b]=false;for(const k in keys)if(k[0]==='c'&&k.includes(b))keys[k]=false}
 // one action per flick: a free-spinning wheel or a trackpad sends a stream of events
 const wT={};function wheel(dy,e){const c=dy<0?'w:u':'w:d',n=performance.now(),go=n-(wT[c]||0)>180;wT[c]=n;if(go&&dy&&bound(c))press(c,e)}
 // ----- capture -----
 const okFor=(a,c)=>!c||(edit==='pad'?c[0]==='g':c[0]!=='g')&&!(c[0]==='w'&&HOLD.includes(a));
 function finish(c){const {a,i}=capturing;if(!okFor(a,c)){msg=c[0]==='w'?'The wheel cannot be held. Pick a button.':edit==='pad'?'Press a button on the controller.':'Open the Controller tab to change controller buttons.';render();return}
  capturing=null;const cur=bindsOf(edit),v=cur[a].slice(),old=v[i],own={...(st.b[edit]||{})};msg='';
  if(c&&v[1-i]===c)v[1-i]=old;else if(c)for(const [o] of ACTIONS)if(o!==a&&cur[o].includes(c)){own[o]=cur[o].map(x=>x===c?okFor(o,old)?old:'':x);msg=label(c)+': '+NAME[o]+' → '+NAME[a]+(old&&okFor(o,old)?'. '+NAME[o]+' is now '+label(old):own[o].some(Boolean)?'':'. '+NAME[o]+' has no button now')+'.'}
  v[i]=c;own[a]=v;st.b[edit]=own;clearInput();muteAll();save()}
 const cancelCap=()=>{if(capturing){capturing=null;muteAll();render()}};
 addEventListener('keydown',e=>{if(!capturing)return;e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;
  if(e.code==='Escape')return cancelCap();if(e.code==='Backspace'||e.code==='Delete')return finish('');finish('k:'+e.code)},true);
 let capB=null;
 addEventListener('mousedown',e=>{if(!capturing||performance.now()<armT)return;e.preventDefault();e.stopImmediatePropagation();
  if(capB){clearTimeout(capB.t);const c='c:'+[capB.b,e.button].sort().join('+');capB=null;capMuteT=performance.now()+500;return finish(c)}
  const b=e.button;capB={b,t:setTimeout(()=>{capB=null;capMuteT=performance.now()+400;if(capturing)finish('m:'+b)},130)}},true);
 let capMuteT=0;addEventListener('click',e=>{if((capturing&&performance.now()>armT||performance.now()<capMuteT)&&e.isTrusted&&e.detail){e.preventDefault();e.stopImmediatePropagation()}},true); // the captured click is not also a click on the page
 addEventListener('wheel',e=>{if(!capturing)return;e.preventDefault();e.stopImmediatePropagation();if(performance.now()>=armT)finish(e.deltaY<0?'w:u':'w:d')},{capture:true,passive:false});
 addEventListener('contextmenu',e=>{const p=$('panel').open&&e.target.closest?.('#ctlPane');if(!capturing&&!p)return;e.preventDefault();const b=e.target.closest?.('.bind');if(b&&!capturing&&performance.now()>capMuteT){capturing={a:b.dataset.a,i:+b.dataset.i};finish('')}},true);
 addEventListener('auxclick',e=>{if(capturing)e.preventDefault()},true);
 $('panel').addEventListener('cancel',e=>{if(capturing)e.preventDefault()});
 // ----- gamepad polling: runs always, menus go to NAV, the match gets the binds -----
 const muteAll=()=>{for(let i=0;i<20;i++)if(padPrev[i])mute[i]=true};
 const downOf=b=>!!b&&(b.pressed||b.value>.5);
 let had=false;
 function plug(on){
  if(on===had)return;had=on;render();
  const t=(a,b)=>{if(typeof UIP!=='undefined')UIP.toast('gear',a,b)};
  if(on)t(ps()?'PLAYSTATION CONTROLLER':'CONTROLLER','Connected. Just play.');
  else{t('CONTROLLER','Disconnected');if(dev==='pad'){setDev('mouse');if(playing&&!paused&&!Net.role&&!NAV.ctx())pause()}}}
 function poll(){
  requestAnimationFrame(poll);
  if(couchSeat==null)for(const g of pads())if(g.index!==padIx&&(g.buttons.some(downOf)||g.axes.slice(0,4).some(v=>Math.abs(v)>.6&&Math.abs(v)<=1))){padIx=g.index;break}
  gp=pad();plug(!!gp);const bs=gp?.buttons||[],raw=[];
  if(gp&&dev!=='pad'&&gp.axes.slice(0,4).some(v=>Math.abs(v)>.5&&Math.abs(v)<=1))setDev('pad');
  for(let i=0;i<bs.length;i++)raw[i]=downOf(bs[i]);
  const busy=typeof NAV!=='undefined'&&NAV.frame(gp,raw);
  if(capturing&&performance.now()>capturing.end)cancelCap();
  for(let i=0;i<Math.max(raw.length,padPrev.length);i++){const on=!!raw[i],hit=on&&!padPrev[i];
   if(!on)mute[i]=false;else if(busy)mute[i]=true; // held in a menu: not a match button until it is let go
   padNow[i]=on&&!mute[i];
   if(hit){setDev('pad');
    if(capturing){if(performance.now()>=armT){mute[i]=true;padPrev[i]=true;finish('g:'+i)}}
    else if(busy)NAV.btn(i);else if(!mute[i]){const b=i===0&&NAV.live();if(b){mute[i]=true;padNow[i]=false;b.click()}else press('g:'+i)}}}
  padPrev=raw}
 requestAnimationFrame(poll);
 // ----- glyphs: small pictures of keys and buttons. They follow the device in use by themselves. -----
 const css=document.createElement('style');css.textContent=`
.gl{display:inline-flex;align-items:center;gap:3px;vertical-align:middle;white-space:nowrap}.gl kbd{margin:0}
.gl1 svg,.gl svg{width:auto;height:18px;stroke:none;fill:currentColor;flex:none;color:#cfcbc0}.gl1 svg .h,.gl svg .h{fill:var(--acc)}
.gl1 b{display:inline-grid!important;margin:0!important;place-items:center;min-width:20px;height:20px;font:700 11px/1 Space,system-ui,sans-serif!important;letter-spacing:0!important;color:var(--k,#ece7da)!important;background:#0b0e18;box-shadow:inset 0 0 0 1.6px var(--k,#9aa0b5);border-radius:50%}
.pb0{--k:#93bf84}.pb1{--k:#d98478}.pb2{--k:#86abd1}.pb3{--k:#d9bb6c}.gl1 .pbS{border-radius:5px;padding:0 6px;color:#f3efe6!important}.gl1 .pbT{border-radius:9px 9px 4px 4px}
.ps .pb0{--k:#86abd1}.ps .pb1{--k:#d98478}.ps .pb2{--k:#c79bc0}.ps .pb3{--k:#83bda6}
footer .gl,button>.gl,b>.gl,.hint .gl{margin-right:7px}.gl1 b svg{height:8px!important;width:auto!important}body[data-dev=pad] #pauseMenu small,body[data-dev=kb] #pauseMenu small{display:none}.gl:empty{display:none}`;document.head.appendChild(css);
 const S=(w,h,p)=>'<svg viewBox="0 0 '+w+' '+h+'" aria-hidden="true">'+p+'</svg>',P=(d,c)=>'<path'+(c?' class="h"':'')+' fill-rule="evenodd" d="'+d+'"/>';
 const BODY='M3.500 0h4L11 3.500v6L7.500 13h-4L0 9.500v-6zM3.900 1.100L1.100 3.900v5.200l2.800 2.800h3.200l2.800-2.800V3.900L7.100 1.100zM1 5.700h9v1H1z',MP=['M3.900 1.100L1.100 3.900v2H5V1.100z','M4.300 1.500h2.400v3.900H4.300z','M7.100 1.100l2.800 2.800v2H6V1.100z'];
 const mouseSvg=(on,x='',w=11)=>S(w,13,P(BODY)+(on.includes(1)?'':P('M5 2h1v2.800H5z'))+on.map(b=>P(MP[b],1)).join('')+x);
 const UPA='M15.500 2l2.700 3.200h-1.900V10h-1.600V5.200h-1.900z',DNA='M15.500 10.500l2.700-3.200h-1.900V2.500h-1.600v4.800h-1.900z';
 const DP='M4.200.5h3.600v3.700h3.700v3.600H7.800v3.700H4.200V7.800H.5V4.200h3.700z',DA=['M4.200.5h3.600v3.700L6 6 4.200 4.200z','M4.200 11.500h3.600V7.800L6 6 4.200 7.800z','M.5 4.200v3.600h3.700L6 6 4.200 4.200z','M11.500 4.200v3.600H7.800L6 6l1.800-1.800z'];
 const RING='M6.500 0a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM6.500 1.300a5.200 5.200 0 1 1 0 10.400 5.200 5.200 0 0 1 0-10.400z',LT='M5 3.500h1.300v4.700H9v1.300H5z',RT='M4.500 3.500h3a1.700 1.700 0 0 1 .7 3.300l1 2.700H7.800L6.900 7H5.800v2.500H4.500zM5.800 4.600v1.300h1.500a.65.65 0 0 0 0-1.300z';
 function badge(c){if(!c)return '';const t=c[0],v=c.slice(2),L=label(c),w=(h,x='')=>'<span class="'+(ps()?'ps ':'')+'gl1" title="'+esc(L)+'" style="display:inline-flex">'+h+'</span>';
  if(t==='m'&&+v<3)return w(mouseSvg([+v]));if(t==='m')return '<kbd title="'+L+'">M'+(+v+1)+'</kbd>';if(t==='w')return w(mouseSvg([1],P(v==='u'?UPA:DNA,1),18));if(t==='c')return w(mouseSvg(v.split('+').map(Number)));
  if(t==='g'){const i=+v;if(i<4)return w('<b class="pb'+i+'">'+L+'</b>');if(i<8)return w('<b class="pbS'+(i>5?' pbT':'')+'">'+L+'</b>');
   if(i===8)return w('<b class="pbS">'+S(9,8,P('M0 0h6v1H1v4H0zM3 3h6v5H3zM4 4v3h4V4z'))+'</b>');if(i===9)return w('<b class="pbS">'+S(8,7,P('M0 0h8v1H0zM0 3h8v1H0zM0 6h8v1H0z'))+'</b>');
   if(i<12)return w(S(13,13,P(RING)+P(i===10?LT:RT,1)));if(i<16)return w(S(12,12,'<g opacity=".6">'+P(DP)+'</g>'+P(DA[i-12],1)))}
  return '<kbd>'+esc(L)+'</kbd>'}
 const STICK=r=>S(19,13,P('M2.600 4.200v4.600L.2 6.500zM16.400 4.200v4.600l2.400-2.300z',1)+'<g transform="translate(3)">'+P(RING)+P(r?RT:LT)+'</g>'),MMOVE=S(19,13,P('M2.800 4.200v4.600L.4 6.500zM16.200 4.200v4.600l2.400-2.300z',1)+'<g transform="translate(4)">'+P(BODY)+P('M5 2h1v2.800H5z')+'</g>');
 const UIK={ok:['g:0','k:Enter','m:0'],back:['g:1','k:Escape',''],clear:['g:2','k:Delete','m:2']};
 const pref=l=>{l=l.filter(Boolean);const pc=st.pc;return dev==='kb'?l.find(c=>c[0]==='k')||l[0]:dev==='mouse'&&pc==='mouse'?l.find(c=>c[0]!=='k')||l[0]:l[0]};
 // what: an action id, 'move', 'look', 'ok', 'back', 'dirs', 'tabs', 'scroll' or a fixed pair 'k:KeyR|g:2'. '*' behind it = every bound button.
 function inner(w){const many=w.endsWith('*');if(many)w=w.slice(0,-1);
  if(w.includes('|')){const [k,g]=w.split('|');return dev==='pad'?badge(g):dev==='touch'||dev==='mouse'&&st.pc==='mouse'?'':badge(k)}
  if(UIK[w])return badge(UIK[w][dev==='pad'?0:dev==='kb'?1:2]);
  const p=dev==='pad';
  if(w==='dirs')return p?S(12,12,P(DP)):'<kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd>';if(w==='tabs')return p?badge('g:4')+badge('g:5'):'';if(w==='scroll')return p?STICK(1):'';
  if(w==='move')return p?STICK(0):st.pc==='mouse'?MMOVE:pref(B.left)||pref(B.right)?badge(pref(B.left))+badge(pref(B.right))+(many&&SCHEMES[st.pc].ptr?MMOVE:''):MMOVE;
  if(w==='look')return p?STICK(1):SCHEMES[st.pc].ptr?MMOVE:badge(pref(B.aimL))+badge(pref(B.aimR));
  if(dev==='touch')return '<kbd>'+({mag:'Magnet',fire:'Fire',boost:'Boost',emote:'Emote'}[w]||'Tap')+'</kbd>';
  const l=(B[w]||[]).filter(Boolean);return many?l.map(badge).join(''):badge(pref(l))}
 const glyph=(w,many)=>'<span class="gl" data-gl="'+esc(w)+(many?'*':'')+'">'+inner(w+(many?'*':''))+'</span>';
 function refresh(){for(const e of document.querySelectorAll('[data-gl]'))e.innerHTML=inner(e.dataset.gl)}
 // ----- settings > controls -----
 const pane=$('ctlPane'),PCS=['kbm','mouse','kb'];
 const c2=document.createElement('style');c2.textContent=`
.ctlScheme button{position:relative;min-height:44px}.ctlScheme .use::after{content:'';position:absolute;right:6px;top:6px;width:6px;height:6px;background:#93bf84}
.ctlTip{min-height:2.9em;display:flex;flex-direction:column;justify-content:center}.ctlTip b{color:var(--ink);font-weight:600}.ctlTip.msg{color:var(--acc)}
.ctlGrid h4{margin:12px 0 2px;font:700 11px Space,system-ui,sans-serif;letter-spacing:.064em;text-transform:uppercase;color:var(--mute)}.ctlGrid h4:first-child{margin-top:0}
.ctlRow{grid-template-columns:1fr 118px 118px}.bind{height:36px;display:flex;align-items:center;justify-content:center;gap:6px}.bind .pbS,.bind [class^=pb]{pointer-events:none}.bind kbd{border:0;background:none;padding:0;margin:0;font-size:12px}
.bind small{font-size:10px;color:var(--mute);letter-spacing:0}.bind.own{border-color:#ffffff66}@media(max-width:520px){.ctlRow{grid-template-columns:1fr 92px 92px}.bind small{display:none}}`;document.head.appendChild(c2);
 function render(){
  const act=document.activeElement,key=pane.contains(act)?act.dataset.a?'[data-a="'+act.dataset.a+'"][data-i="'+act.dataset.i+'"]':act.dataset.s?'[data-s="'+act.dataset.s+'"]':act.id?'#'+act.id:'':'',top=pane.scrollTop;
  const V=bindsOf(edit),s=SCHEMES[edit],on=!!gp||pads().length>0;
  let h='<div class="seg ctlScheme" role="group" aria-label="Control scheme">'+[...PCS,'pad'].map(k=>'<button data-s="'+k+'" aria-pressed="'+(k===edit)+'" class="'+(k===edit?'on ':'')+(k==='pad'?on?'use':'':k===st.pc?'use':'')+'"'+(k==='pad'?on?' title="Connected"':'':k===st.pc?' title="In use"':'')+'>'+SCHEMES[k].name+'</button>').join('')+'</div>';
  h+='<p class="ctlTip'+(msg?' msg':'')+'" role="status">'+(msg?esc(msg):(s.fixed?'<b>'+s.fixed+'.</b>':'')+'<span>'+(edit==='pad'&&!on?'Not found yet. Connect it and press any button.':s.tip)+'</span>')+'</p><div class="ctlGrid">';
  for(const [g,L] of GROUPS){h+='<h4>'+g+'</h4>';for(const [a,n] of L){if(HIDE[edit].includes(a)&&!V[a].some(Boolean))continue;h+='<div class="ctlRow"><span>'+n+'</span>';
   for(let i=0;i<2;i++){const c=V[a][i],cap=capturing&&capturing.a===a&&capturing.i===i,wide=c&&(c[0]==='w'||c[0]==='c'||c[0]==='m');
    h+='<button class="bind'+(cap?' cap':'')+(c?'':' empty')+(st.b[edit]?.[a]?' own':'')+'" data-a="'+a+'" data-i="'+i+'" aria-label="'+esc(n)+', '+(i?'second':'first')+' button: '+(c?esc(label(c)):'none')+'">'+(cap?'press…':c?badge(c)+(wide?'<small>'+label(c)+'</small>':''):'+')+'</button>'}
   h+='</div>'}}
  h+='</div><div class="ctlFoot"><span>Pick a slot, then press the new button. '+glyph('clear')+' clears it.</span><button id="ctlReset"'+(st.b[edit]?'':' disabled')+'>Reset '+esc(s.name)+'</button></div>';
  const box=pane.querySelector('#inpBox');pane.innerHTML=h;if(box)pane.appendChild(box);pane.scrollTop=top;if(key)pane.querySelector(key)?.focus({preventScroll:true})}
 pane.addEventListener('click',e=>{const t=e.target.closest('button');if(!t||t.closest('#inpBox'))return;
  if(t.dataset.s){edit=t.dataset.s;msg='';if(edit!=='pad'){st.pc=edit;st.chosen=true}capturing=null;clearInput();save();return}
  if(t.id==='ctlReset'){delete st.b[edit];capturing=null;msg='Back to the default buttons.';save();pane.querySelector('[data-s="'+edit+'"]')?.focus({preventScroll:true});return}
  if(t.dataset.a){msg='';capturing={a:t.dataset.a,i:+t.dataset.i,end:performance.now()+7000};armT=performance.now()+180;render()}});
 function clearBind(el){capturing={a:el.dataset.a,i:+el.dataset.i};finish('')}
 // tabs inside the settings panel (a11yPane is filled by ui_plus.js)
 function tab(c){if(c===true)c='ctl';else if(c===false)c='tune';const t={ctl:'tabCtl',tune:'tabTune',gfx:'tabGfx',av:'tabAv',a11y:'tabA11y'};
  for(const k in t){$(t[k]).classList.toggle('on',k===c);$(t[k]).setAttribute('aria-pressed',k===c)}
  pane.hidden=c!=='ctl';$('tunePane').hidden=c!=='tune';$('avPane').hidden=c!=='av';$('gfxPane').hidden=c!=='gfx';$('panel').classList.toggle('gfx',c==='gfx');if(c==='gfx')GFX.sync(VFX.opt);$('a11yPane').hidden=c!=='a11y';$('tuneBtns').hidden=c!=='tune';msg='';if(c!=='ctl')capturing=null;else edit=scheme();render()}
 $('tabCtl').onclick=()=>tab('ctl');$('tabTune').onclick=()=>tab('tune');$('tabGfx').onclick=()=>tab('gfx');$('tabAv').onclick=()=>tab('av');$('tabA11y').onclick=()=>tab('a11y');
 $('panel').addEventListener('close',()=>{capturing=null;msg=''});
 // ----- key bar on the menu + static hints, from the live bindings -----
 function help(){
  const items=[['move','Move',1],['boost','Boost'],['mag','Hold magnet'],['look','Aim'],['fire','Fire / Pulse'],['tac','Tactical'],['ult','Ultimate'],['item','Item'],['camMode','View'],['pause','Pause']];
  const f=document.querySelector('footer');if(f)f.innerHTML=items.filter(([a])=>!B[a]||B[a].some(Boolean)).map(([a,n,m])=>'<div>'+glyph(a,m)+n+'</div>').join('');
  const dh=document.querySelector('#draft .hint span');if(dh)dh.innerHTML=glyph('dirs')+' choose &nbsp;'+glyph('ok')+' take';
  const ps=document.querySelector('#pauseMenu small');if(ps)ps.innerHTML=glyph('pause')+' resumes';
  const mk=document.querySelector('#musicRow .k');if(mk)mk.innerHTML=B.music.some(Boolean)?glyph('music'):'';
  const cb=$('ctlBtn');if(cb)cb.lastChild.textContent=SCHEMES[scheme()].name}
 $('mag')?.addEventListener('pointerdown',()=>{if(tog())magT=!magT});
 render();help();
 return {esc,act,all,press,bound,mouse,mouseUp,wheel,setDev,muteAll,clearBind,cancelCap,held:i=>!!padNow[i],pad:()=>gp||pad(),pointer:()=>SCHEMES[scheme()].ptr,label,badge,glyph,binds:()=>B,get capturing(){return !!capturing},get scheme(){return scheme()},get dev(){return dev},SCHEMES,
  resetToggle(){magT=false},setScheme(s){if(s==='pad')return setDev('pad');if(SCHEMES[s]){st.pc=edit=s;st.chosen=true;if(dev==='pad')setDev('mouse');save()}},open(t){tab(t||'ctl');clearInput();if(!$('panel').open)$('panel').showModal()}}
})();
