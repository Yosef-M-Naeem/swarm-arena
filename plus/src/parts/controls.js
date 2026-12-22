
// ===== Controls (UI agent): control schemes, rebindable actions, capture UI, gamepad polling, help text =====
// Binding codes: 'k:<KeyboardEvent.code>', 'm:<mouse button>', 'g:<gamepad button index>'.
const CTL=(()=>{
 const ACTIONS=[['left','Move left'],['right','Move right'],['boost','Boost'],['mag','Magnet (hold)'],['fire','Fire / Pulse'],['bomb','Bomb'],['ult','Ultimate'],['item','Use item'],['emote','Emotes'],
  ['aimL','Aim left'],['aimR','Aim right'],['cam','Camera angle'],['camMode','Camera mode'],['photo','Photo mode'],['replay','Replay'],['pause','Pause'],['sound','Sound'],['music','Music']];
 const SCHEMES={
  kbm:{name:'Keyboard + Mouse',ptr:true,tip:'Mouse or A/D moves, middle button boosts. Hold Space or left button for the magnet and aim with the mouse. E or right button fires or pulses.',
   b:{left:['k:KeyA','k:ArrowLeft'],right:['k:KeyD','k:ArrowRight'],boost:['m:1',''],mag:['k:Space','m:0'],fire:['k:KeyE','m:2'],bomb:['k:KeyF','m:3'],ult:['k:KeyQ',''],item:['k:KeyG','m:4'],emote:['k:KeyT',''],aimL:['k:KeyZ',''],aimR:['k:KeyX',''],cam:['k:KeyC',''],camMode:['k:KeyV',''],photo:['k:KeyO',''],replay:['k:KeyR',''],pause:['k:KeyP','k:Escape'],sound:['k:KeyM',''],music:['k:KeyN','']}},
  mouse:{name:'Mouse only',ptr:true,tip:'The paddle follows the pointer. Hold left button for the magnet and aim with the pointer; the wheel fine-tunes the aim. Right button fires or pulses, middle button boosts, the side buttons drop a bomb and fire the ultimate.',
   b:{left:['',''],right:['',''],boost:['m:1',''],mag:['m:0',''],fire:['m:2',''],bomb:['m:3','k:KeyF'],ult:['m:4','k:KeyQ'],item:['k:KeyG',''],emote:['k:KeyT',''],aimL:['',''],aimR:['',''],cam:['k:KeyC',''],camMode:['k:KeyV',''],photo:['k:KeyO',''],replay:['k:KeyR',''],pause:['k:Escape','k:KeyP'],sound:['k:KeyM',''],music:['k:KeyN','']}},
  kb:{name:'Keyboard only',ptr:false,tip:'The mouse is ignored. A/D or arrows move, Space or J holds the magnet, Z/X aim, E or K fires.',
   b:{left:['k:KeyA','k:ArrowLeft'],right:['k:KeyD','k:ArrowRight'],boost:['k:ShiftLeft','k:ShiftRight'],mag:['k:Space','k:KeyJ'],fire:['k:KeyE','k:KeyK'],bomb:['k:KeyF','k:KeyL'],ult:['k:KeyQ','k:KeyI'],item:['k:KeyG','k:KeyU'],emote:['k:KeyT',''],aimL:['k:KeyZ','k:ArrowUp'],aimR:['k:KeyX','k:ArrowDown'],cam:['k:KeyC',''],camMode:['k:KeyV',''],photo:['k:KeyO',''],replay:['k:KeyR',''],pause:['k:KeyP','k:Escape'],sound:['k:KeyM',''],music:['k:KeyN','']}},
  pad:{name:'Controller',ptr:false,tip:'Left stick or d-pad moves, right stick aims while the magnet is held. In the upgrade draft, d-pad left / up / right picks card 1 / 2 / 3.',
   b:{left:['g:14',''],right:['g:15',''],boost:['g:6','g:7'],mag:['g:0','g:4'],fire:['g:1',''],bomb:['g:3',''],ult:['g:5','g:11'],item:['g:10',''],emote:['',''],aimL:['',''],aimR:['',''],cam:['g:2','k:KeyC'],camMode:['',''],photo:['',''],replay:['',''],pause:['g:9','k:Escape'],sound:['k:KeyM',''],music:['g:8','k:KeyN']}}};
 const PADN=['A','B','X','Y','LB','RB','LT','RT','View','Menu','LS','RS','D-pad ↑','D-pad ↓','D-pad ←','D-pad →','Guide'];
 const KEYN={Space:'Space',Escape:'Esc',ShiftLeft:'L-Shift',ShiftRight:'R-Shift',ControlLeft:'L-Ctrl',ControlRight:'R-Ctrl',AltLeft:'L-Alt',AltRight:'R-Alt',
  ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',Enter:'Enter',Tab:'Tab',Backquote:'`',Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']',
  Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',Backslash:'\\',CapsLock:'Caps',MetaLeft:'Meta',MetaRight:'Meta'};
 const label=c=>{if(!c)return '';const [t,v]=[c[0],c.slice(2)];if(t==='m')return ['LMB','MMB','RMB','Mouse 4','Mouse 5'][+v]||'Mouse '+(+v+1);
  if(t==='g')return PADN[+v]||'Btn '+v;return KEYN[v]||v.replace(/^Key/,'').replace(/^Digit/,'').replace(/^Numpad/,'Num ')};
 const EDGE=['fire','bomb','ult','item','emote','camMode','photo','replay','cam','pause','sound','music'];
 // v:3 (PLUS fix round): Bomb on F/Mouse 4/Y, Ultimate Q/RB, V/O/R rebindable. Older saves keep the scheme but get the new default binds.
 const CTL_V=3;let st={scheme:'kbm',chosen:false,b:{},v:CTL_V};try{Object.assign(st,JSON.parse(localStorage.swarmControls||'{}'))}catch{}
 if(st.v!==CTL_V){st.b={};st.v=CTL_V}
 if(!SCHEMES[st.scheme])st.scheme='kbm';
 const binds=()=>{const d=SCHEMES[st.scheme].b,o=st.b[st.scheme]||{},r={};for(const [a] of ACTIONS)r[a]=(o[a]||d[a]).slice(0,2);return r};
 let B=binds();
 const save=()=>{try{localStorage.swarmControls=JSON.stringify(st)}catch{};B=binds();render();help()};
 const padNow=[];let padPrev=[],gp=null,capturing=null,armT=0;
 const pad=()=>{const l=navigator.getGamepads?.()||[];for(const g of l)if(g&&g.connected!==false)return g;return null};
 const isDown=c=>!!c&&(c[0]==='g'?!!padNow[+c.slice(2)]:!!keys[c]);
 let magT=false; // hold-to-toggle magnet (accessibility option, PLUS_A11Y.toggleMag)
 const tog=()=>!!window.PLUS_A11Y?.toggleMag;
 const act=a=>a==='mag'&&tog()?magT:B[a].some(isDown);
 const bound=c=>Object.values(B).some(v=>v.includes(c));
 function musicToggle(){if(typeof musicVolume==='function'){const v=musicVolume();musicVolume(v>0?0:(typeof AUD!=='undefined'&&AUD.musicVol)||1)}}
 function edge(a){
  if(a==='cam')return $('cam').click();if(a==='sound')return $('audio').click();if(a==='music')return musicToggle();if(a==='pause'){if(typeof LOCK!=='undefined'&&LOCK.byEsc&&performance.now()-LOCK.lost<350){LOCK.byEsc=false;return}return pause()}
  if(typeof VFX!=='undefined'){if(a==='camMode'){const m=['fixed','follow','orbit'],n=m[(m.indexOf(VFX.opt.cam)+1)%3];VFX.set('cam',n);VFX.toast?.('Camera: '+{fixed:'Fixed',follow:'Follow action',orbit:'Cinematic'}[n]);return}
   if(a==='photo')return VFX.photo(true);if(a==='replay')return VFX.replay()}
  if(!playing||paused)return;if(a==='fire')keys.fireTap=true;if(a==='bomb')useBomb();if(a==='ult')useUlt();if(a==='item')ITEMS.next();if(a==='emote'&&typeof SOC!=='undefined')SOC.toggleBar()}
 function press(c,e){
  keys[c]=true;let used=false;
  if(tog()&&playing&&!paused&&B.mag.includes(c)){magT=!magT;used=true}
  for(const a of EDGE)if(B[a].includes(c)){edge(a);used=true}
  if(used||(playing&&bound(c)))e?.preventDefault?.()}
 // ----- capture -----
 function finish(c){const {a,i}=capturing;capturing=null;const cur=binds();const v=cur[a].slice();v[i]=c;if(c&&v[1-i]===c)v[1-i]='';
  st.b[st.scheme]={...(st.b[st.scheme]||{}),[a]:v};st.chosen=true;clearInput();save()}
 addEventListener('keydown',e=>{if(!capturing)return;e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;
  if(e.code==='Escape'){capturing=null;render();return}if(e.code==='Backspace'||e.code==='Delete')return finish('');finish('k:'+e.code)},true);
 addEventListener('mousedown',e=>{if(!capturing||performance.now()<armT)return;e.preventDefault();e.stopImmediatePropagation();finish('m:'+e.button)},true);
 addEventListener('contextmenu',e=>{if(capturing||$('panel').open&&e.target.closest?.('#ctlPane'))e.preventDefault()},true);
 addEventListener('auxclick',e=>{if(capturing)e.preventDefault()},true);
 $('panel').addEventListener('cancel',e=>{if(capturing)e.preventDefault()});
 // ----- gamepad polling (runs always, so Start can unpause and the draft can be picked) -----
 function poll(){
  gp=pad();const bs=gp?.buttons||[];
  for(let i=0;i<Math.max(bs.length,padPrev.length);i++){const on=!!(bs[i]&&(bs[i].pressed||bs[i].value>.5));padNow[i]=on;
   if(on&&!padPrev[i]){
    if(capturing){if(performance.now()>=armT)finish('g:'+i)}
    else if($('draft').open){const k={14:0,12:1,15:2}[i];if(k!=null)pick(k)}
    else if(!$('panel').open)press('g:'+i)}}
  padPrev=padNow.slice(0,bs.length);
  requestAnimationFrame(poll)}
 requestAnimationFrame(poll);
 addEventListener('gamepadconnected',()=>{if(!st.chosen&&st.scheme!=='pad'){st.scheme='pad';save()}else render();
  if(playing&&st.scheme!=='pad'){note='CONTROLLER FOUND · SETTINGS';until=clock+3}});
 addEventListener('gamepaddisconnected',()=>render());
 // ----- settings UI -----
 const pane=$('ctlPane');
 function render(){
  const pads=!!pad(),dup={};for(const [a] of ACTIONS)for(const c of B[a])if(c)(dup[c]=dup[c]||[]).push(a);
  const nm=Object.fromEntries(ACTIONS);
  let h='<div class="seg ctlScheme">'+Object.entries(SCHEMES).map(([k,s])=>'<button data-s="'+k+'" class="'+(k===st.scheme?'on':'')+'">'+s.name+'</button>').join('')+'</div>';
  h+='<p class="ctlTip">'+SCHEMES[st.scheme].tip+'</p>';
  if(pads&&st.scheme!=='pad')h+='<div class="ctlSuggest">Controller connected <button data-s="pad">Use controller</button></div>';
  if(st.scheme==='pad'&&!pads)h+='<div class="ctlSuggest">No controller detected yet. Connect one and press any button.</div>';
  h+='<div class="ctlGrid">';
  for(const [a,n] of ACTIONS){h+='<div class="ctlRow"><span>'+n+'</span>';
   for(let i=0;i<2;i++){const c=B[a][i],cap=capturing&&capturing.a===a&&capturing.i===i,clash=c&&dup[c].length>1;
    h+='<button class="bind'+(cap?' cap':'')+(c?'':' empty')+(clash?' clash':'')+'" data-a="'+a+'" data-i="'+i+'" title="'+(clash?'Also bound to '+dup[c].filter(x=>x!==a).map(x=>nm[x]).join(', '):'Click, then press a key, mouse button or controller button')+'">'+(cap?'press…':c?label(c):'—')+'</button>'}
   h+='</div>'}
  h+='</div><div class="ctlFoot"><span>Click a slot, then press a key, mouse button or controller button. Esc cancels, Backspace clears.</span><button id="ctlReset">Reset to defaults</button></div>';
  pane.innerHTML=h}
 pane.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;
  if(t.dataset.s){st.scheme=t.dataset.s;st.chosen=true;capturing=null;clearInput();save();return}
  if(t.id==='ctlReset'){delete st.b[st.scheme];capturing=null;save();return}
  if(t.dataset.a){capturing={a:t.dataset.a,i:+t.dataset.i};armT=performance.now()+150;render()}});
 // tabs inside the settings panel
 // three tabs: controls / game & audio / accessibility (a11yPane is filled by ui_plus.js)
 function tab(c){if(c===true)c='ctl';else if(c===false)c='tune';const t={ctl:'tabCtl',tune:'tabTune',av:'tabAv',a11y:'tabA11y'};
  for(const k in t){$(t[k]).classList.toggle('on',k===c);$(t[k]).setAttribute('aria-pressed',k===c)}
  pane.hidden=c!=='ctl';$('tunePane').hidden=c!=='tune';$('avPane').hidden=c!=='av';$('a11yPane').hidden=c!=='a11y';$('tuneBtns').hidden=c!=='tune';if(c!=='ctl')capturing=null;render()}
 $('tabCtl').onclick=()=>tab('ctl');$('tabTune').onclick=()=>tab('tune');$('tabAv').onclick=()=>tab('av');$('tabA11y').onclick=()=>tab('a11y');
 $('panel').addEventListener('close',()=>{capturing=null});
 // footer / help text from the live bindings
 function help(){
  const k=a=>B[a].filter(Boolean).map(c=>'<kbd>'+label(c)+'</kbd>').join(''),s=SCHEMES[st.scheme],ptr=s.ptr,padS=st.scheme==='pad';
  const items=[];
  const mv=[0,1].map(i=>[B.left[i],B.right[i]].filter(Boolean).map(c=>'<kbd>'+label(c)+'</kbd>').join('')).join(' ').trim();items.push((mv||'')+(ptr?(mv?' / ':'')+'<kbd>Mouse</kbd>':'')+(padS?' <kbd>L-stick</kbd>':'')+' move');
  if(k('boost'))items.push(k('boost')+' boost');
  items.push(k('mag')+' hold magnet <em>· '+(ptr?'aim with mouse':padS?'aim with R-stick':'aim '+(k('aimL')+k('aimR')))+'</em>');
  if(k('fire'))items.push(k('fire')+' fire / pulse');if(k('bomb'))items.push(k('bomb')+' bomb');
  items.push('more balls held = slower <em>· 5 stops you</em>');
  if(k('cam'))items.push(k('cam')+' camera');items.push((k('sound')?k('sound')+' sound ':'')+(k('music')?k('music')+' music':''));if(k('pause'))items.push(k('pause')+' pause');if(k('ult'))items.splice(4,0,k('ult')+' ultimate');items.push([k('camMode')&&k('camMode')+' view',k('photo')&&k('photo')+' photo',k('replay')&&k('replay')+' replay'].filter(Boolean).join(' '));
  const f=document.querySelector('footer');if(f)f.innerHTML=items.filter(x=>x.trim()).map(x=>'<div>'+x+'</div>').join('');
  const dh=document.querySelector('#draft .hint span');if(dh)dh.innerHTML=padS?'<kbd>D-pad ←</kbd><kbd>↑</kbd><kbd>→</kbd> or <kbd>1</kbd><kbd>2</kbd><kbd>3</kbd>':'<kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> or tap a card';
  const cb=$('ctlBtn');if(cb)cb.lastChild.textContent=s.name}
 $('mag')?.addEventListener('pointerdown',()=>{if(tog())magT=!magT});
 render();help();
 return {act,press,bound,pad:()=>gp||pad(),pointer:()=>SCHEMES[st.scheme].ptr,label,binds:()=>B,get capturing(){return !!capturing},get scheme(){return st.scheme},
  resetToggle(){magT=false},setScheme(s){if(SCHEMES[s]){st.scheme=s;st.chosen=true;save()}},open(t){tab(t||'ctl');clearInput();if(!$('panel').open)$('panel').showModal()}}
})();
