// ===== HOME: the one-screen home page. Sizes, arena pictures, value cards, match options dialog, ship preview, loadout and tutorial buttons. =====
const HOME=(()=>{
 let ang=0,free=null; // camera of the background: where it is, and the free space it aims at
 const main=document.querySelector('main'),pix=UIP.pix,A=UIP.A,ue=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),set=(el,h)=>{if(el&&el.h!==h)el.innerHTML=el.h=h};
 // ---------- size: zoom = window fit x text size; the class follows the room that is left ----------
 function fit(){const w=innerWidth,h=innerHeight,hp=w/h<.9;
  const base=hp?Math.min(1.5,Math.max(.9,w/400)):Math.min(1.9,Math.max(1,Math.min(w/1400,h/760)));
  let z=base*A.text;z=hp?Math.min(z,w/345,Math.max(.82,h/690)):Math.min(z,Math.max(.8,h/425),Math.max(.8,w/900)); // never so big that the page would have to scroll
  document.documentElement.style.setProperty('--hz',z.toFixed(3));const H=h/z,W=w/z;
  for(const [k,on] of Object.entries({hp,hs:!hp&&H<690,hxs:!hp&&H<520,hn:!hp&&W<1160}))for(const e of [main,$('fade')])e.classList.toggle(k,on)}
 addEventListener('resize',fit);addEventListener('plus-a11y',fit);
 // ---------- maps: a real picture of each one (made with the game itself, shots/*.webp), its event and one short line ----------
 const SAY={Space:['Black hole','It bends the path of every ball'],Jungle:['Spider nest','Webs and spiders catch your balls'],Desert:['Twin tornadoes','They throw the balls around','Tornadoes'],Glacier:['Deep freeze','Frozen balls freeze who misses'],Volcano:['Eruption','Knock its fireballs back'],Reef:['Hurricane','Big waves wash the balls away'],City:['Mafia','One player gets the guns. Shoot back!'],Moon:['Meteor shower','Rocks from space hit extra hard','Meteors']};
 const realm=$('realm'),maps=$('maps');
 maps.innerHTML=[...realm.options].map(o=>'<button type="button" data-m="'+o.value+'" title="'+ue(o.text)+'" aria-label="'+ue(o.text+', event: '+SAY[o.value][0])+'"><img alt="" src="'+SHOTS[o.value]+'"><span aria-hidden="true"><b>'+ue(o.text)+'</b><small>'+(SAY[o.value][2]||SAY[o.value][0])+'</small></span></button>').join('');
 maps.onclick=e=>{const b=e.target.closest('[data-m]');if(!b||realm.disabled)return;realm.value=b.dataset.m;realm.dispatchEvent(new Event('change',{bubbles:true}));sync()};
 // ---------- behind it all: the picture of the map, soft, until its 3D world is built (or for good where there is no 3D) ----------
 const shot=document.createElement('div');shot.id='shot';$('fade').before(shot);let backK='';
 function back(){const menu=!playing,on=menu&&!view?.ready(),k=on+realm.value+menu+!view;if(k===backK)return;backK=k;shot.classList.toggle('on',on);shot.hidden=!menu;if(on)shot.style.backgroundImage='url('+SHOTS[realm.value]+')';$('arena').style.visibility=menu&&!view?'hidden':''}
 // ---------- your ship: the one you really fly, turning slowly. A picture that takes too long to draw stands still ----------
 let shipKey='',shipT=0,shipSlow=0;
 function ship(t=0){const cv=$('shipCv');if(!cv)return;const col=C[0],id=SHIP.mine(),k=id+col;if(k===shipKey&&!t)return;const t0=performance.now();if(!SHIP.picture(cv,id,col,-.5+.5*Math.sin(t/2600),.5)){if(!cv.hidden){cv.hidden=true;cv.insertAdjacentHTML('afterend',pix('ship'))}return}if(k===shipKey)shipSlow+=performance.now()-t0>7?1:-shipSlow;shipKey=k}
 function shipTurn(t){requestAnimationFrame(shipTurn);back();if(playing||A.rm||shipSlow>3||t-shipT<32||document.hidden||!shipKey||onlineMode||document.querySelector('dialog[open]'))return;shipT=t;ship(t)}
 requestAnimationFrame(shipTurn);
 // ---------- loadout + tutorial: only there when those parts of the game are ----------
 const icon=i=>typeof i==='function'?icon(i()):typeof i!=='string'?i?.px?'<img alt="" src="'+i.url(32)+'">':'':i[0]==='<'?i:UIP.icons[i]?pix(i):ICONS[i]?'<img alt="" src="'+ICONS[i].url(32)+'">':/^(data:|blob:)/.test(i)?'<img alt="" src="'+i+'">':ue(i);
 function extras(){const L=typeof LOADOUT!=='undefined'&&LOADOUT?.openPicker?LOADOUT:null,T=typeof TUTOR!=='undefined'&&TUTOR?.open?TUTOR:null,lb=$('loadBtn'),tb=$('tutBtn');
  lb.hidden=!L;tb.hidden=!T||onlineMode;
  if(L){const g=L.get()||{},u=(L.ULTS||[]).find(x=>x.id===g.ult),t=(L.TACS||[]).find(x=>x.id===g.tac);
const c=L.cls(g.ship),n=c.name,row=(x,l)=>'<span class="ldr"><span class="ldi">'+icon(x?.icon)+'</span><span><small>'+l+'</small><b>'+ue(x?.name||'None')+'</b></span></span>';set(lb,'<span class="shC"><b>'+n+'</b><small>'+c.role+'</small><i>Change</i></span>'+row(u,'Ultimate')+row(t,'Tactical'));lb.setAttribute('aria-label','Ship class: '+n+', '+(u?.name||'ultimate')+' and '+(t?.name||'tactical')+'. Change');lb.title=c.desc}
  if(T){const S=UIP.profile.S,fresh=!S.tut&&!S.matches;set(tb,pix('question')+'<span>Tutorial</span>');tb.classList.toggle('new',fresh);tb.title=fresh?'New here? Start with this':'Learn how to play'}}
 $('loadBtn').onclick=()=>LOADOUT.openPicker();$('tutBtn').onclick=()=>{ac??=new AudioContext();ac.resume();TUTOR.open()};
 // ---------- the apps: Windows for people at a computer, Android for people on a phone. Not inside the apps themselves, not on iPhones.
 // The files on the site are locked (app/lock.mjs): without the password nobody can open them, so it is asked for here and never leaves this page ----------
 {const x=$('getExe'),ua=navigator.userAgent,inApp=!!window.chrome?.webview||/SwarmArenaApp/.test(ua),droid=/Android/i.test(ua),other=/iPhone|iPad|Mobile/i.test(ua)&&!droid||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
  const F=droid?{n:'Android app',f:'SwarmArena.apk',t:'application/vnd.android.package-archive',how:'Open the file. If your phone asks: allow this source, then Install.'}:{n:'Windows app',f:'SwarmArena.exe',t:'application/octet-stream',how:'Open the file. If Windows asks: More info, then Run anyway.'};
  x.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 20h16"/></svg><span>'+F.n+'</span>';x.title='Download the '+F.n;x.setAttribute('aria-label',x.title);x.hidden=inApp||other;
  const d=document.createElement('dialog');d.id='dlDlg';d.setAttribute('aria-labelledby','dlT');
  d.innerHTML='<form><h2 id="dlT">'+F.n.toUpperCase()+'</h2><p>'+F.f+' needs a password. Ask the person who sent you here.</p><label class="lab" for="dlP">Password</label><input id="dlP" type="password" autocomplete="off" autocapitalize="off" spellcheck="false"><p id="dlM" role="status"></p><div class="dlB"><button type="button" class="ghost" data-x>Cancel</button><button class="primary sm">DOWNLOAD</button></div></form>';document.body.append(d);
  const inp=d.querySelector('#dlP'),msg=d.querySelector('#dlM'),go=d.querySelector('.primary'),say=(t,bad)=>{msg.textContent=t;msg.className=bad?'bad':''};let file=null,busy=false;
  const load=()=>file??=fetch('https://yosef-m-naeem.github.io/swarm-arena/plus/'+F.f+'.enc').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).catch(()=>{file=null;return null});
  x.onclick=()=>{clearInput();say('');inp.value='';d.showModal();inp.focus();load()};d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-x]'))d.close()});
  d.querySelector('form').onsubmit=async e=>{e.preventDefault();if(busy||!inp.value)return;const S=window.crypto?.subtle;if(!S)return say('Open the game at its https address to download.',1);busy=go.disabled=true;say('One moment');
   try{const b=await load();if(!b)return say('No connection. Try again.',1);const u=new Uint8Array(b);let raw;
    try{const k=await S.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:u.slice(0,16),iterations:600000},await S.importKey('raw',new TextEncoder().encode(inp.value.trim()),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},false,['decrypt']);raw=await S.decrypt({name:'AES-GCM',iv:u.slice(16,28)},k,u.slice(28))}catch{inp.select();return say('Wrong password.',1)}
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([raw],{type:F.t}));a.download=F.f;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);say('Downloaded. '+F.how)}
   finally{busy=go.disabled=false}}}
 // the Android app asks these: its back button, and leaving the app in the middle of a match
 window.appBack=()=>{const o=[...document.querySelectorAll('dialog[open]')].pop();if(o){if(o.id!=='draft')o.close();return true}if(!playing)return false;pause();return true};
 window.appAway=()=>{if(playing&&!paused&&!Net.role)pause()};
 // ---------- value cards + match options dialog ----------
 const dlg=$('optDlg'),box=dlg.querySelector('.moBody');
 // rows that other parts add next to the players row belong in the dialog
 const core=new Set([...main.querySelectorAll('.field')].filter(f=>f.classList.contains('stack')));
 const gather=()=>{for(const f of main.querySelectorAll('.field'))if(!core.has(f))box.append(f)};
 new MutationObserver(gather).observe(main,{childList:true,subtree:true});gather();
 for(const id of ['rulesField','roundsField','runField','rulesOpts'])if($(id))box.append($(id));{const c=$('couchSeg')?.closest('.field');if(c)box.append(c)}
 $('modeGrid').innerHTML=GAME_MODES.map(m=>'<button type="button" data-mode="'+m.id+'">'+m.name+'</button>').join('');
 $('modeGrid').onclick=e=>{const b=e.target.closest('[data-mode]');if(b){setGameMode(b.dataset.mode);renderLobby()}};
 function options(id){sync();clearInput();dlg.showModal();const f=$(id);(f?.querySelector('.on:not(:disabled)')||f?.querySelector('select:not(:disabled),button:not(:disabled)')||$('optClose')).focus({preventScroll:true})}
 main.querySelector('.hCards').onclick=e=>{const b=e.target.closest('[data-opt]');if(b)options(b.dataset.opt)};
 $('optClose').onclick=()=>dlg.close();dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close();else setTimeout(sync,0)});dlg.addEventListener('change',()=>setTimeout(sync,0));
 const card=(id,lab,val,tip)=>{const b=$(id);set(b,'<small>'+lab+'</small><b>'+ue(val)+'</b>');b.title=tip;b.setAttribute('aria-label',lab+': '+val+'. '+tip)};
 function sync(){if(playing)return;const c=RULES.cur(),m=RULES.modeInfo(),guest=Net.role==='client';
  for(const b of maps.children){const on=b.dataset.m===realm.value;b.setAttribute('aria-pressed',on);b.disabled=guest;if(on){$('mapName').textContent=b.title;set($('mapSay'),'<b>'+SAY[b.dataset.m][0]+'</b> '+SAY[b.dataset.m][1]);main.style.setProperty('--ev',MAPEV[b.dataset.m].col)}}
  for(const b of $('seats').children){b.setAttribute('aria-pressed',b.classList.contains('active'));b.disabled=guest}for(const b of $('netBar').children)b.setAttribute('aria-pressed',b.classList.contains('on'));FPV.seg();
  for(const b of $('modeGrid').children){const on=b.dataset.mode===c.mode;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.disabled=guest}
  $('modeSay').textContent=rulesDesc();
  const run=$('runMod'),more=[run&&run.selectedIndex>0&&run.options[run.selectedIndex].text,INP.couch&&!onlineMode&&'2 players',c.assist&&'Assist',!c.types&&'Plain balls',!c.pickups&&'No items',!c.hazards&&'No hazards',!(c.brk??1)&&'No ship breaking',c.mix&&'Mix match'].filter(Boolean);
  card('modeBtn','Mode',m.name,m.desc);card('botBtn','Bots',c.mode==='practice'?'None':RULES.diffInfo(getDifficulty()).name,'How good the bots are');card('rndBtn','Rounds',cfg.rounds||5,'Rounds in a match');
  card('moreBtn','More',more.length>1?more.length+' changed':more[0]||'Standard',more.join(', ')||'Run modifier, two players on one screen, balls, items, hazards');
  main.classList.toggle('res',!/^\s*(SOLO|ONLINE)/.test($('mode').textContent));main.classList.toggle('lob',onlineMode&&!!Net.role);
  extras();ship();free=null}
 {const r=renderLobby;renderLobby=function(){const x=r.apply(this,arguments);sync();return x}}
 new MutationObserver(()=>setTimeout(sync,0)).observe($('mode'),{childList:true,characterData:true,subtree:true});
 $('sheet').addEventListener('close',()=>setTimeout(sync,0));realm.addEventListener('change',()=>setTimeout(sync,0));main.addEventListener('click',()=>setTimeout(sync,0));addEventListener('focus',()=>setTimeout(sync,0));document.addEventListener('close',()=>setTimeout(sync,0),true);
 new MutationObserver(()=>{if(!main.hidden){shipKey='';free=null}}).observe(main,{attributes:true,attributeFilter:['hidden']});
 fit();sync();setTimeout(sync,0);setTimeout(sync,600);
 // ---------- the arena of the chosen map as a living background: a slow, low flight round it. It sits in the free space between the columns ----------
 const YAW={Glacier:300,Volcano:60};
 function room3(){const w=innerWidth,h=innerHeight,q=s=>main.querySelector(s).getBoundingClientRect(),hp=main.classList.contains('hp'),L=q('.hCol'),M=q('#maps'),R=q(onlineMode?'#netPanel':'.hShip');
  free=hp?{x:w/2,y:Math.max(110,(70+Math.min(...[...main.querySelectorAll('h1,.hMap,#netBar')].map(e=>e.getBoundingClientRect()).filter(r=>r.height).map(r=>r.top)))/2),r:w*.5,w,h}:{x:(L.right+(R.width?R.left:w))/2,y:(q('.hTop').bottom+M.top)/2+h*.03,r:Math.max(((R.width?R.left:w)-L.right)*.55,h*.36),w,h}}
 function cam(c,look,dt,calm){if(!free||free.w!==innerWidth||free.h!==innerHeight)room3();if(!calm)ang+=dt*.022;
  const y=(YAW[realm.value]||0)*Math.PI/180+ang,e=.27+(calm?0:.05*Math.sin(ang*3)),D=1500,d=Math.cos(e)*D,f=free,p=2*f.r*D/(610*f.h),fov=Math.max(32,Math.min(82,2*Math.atan(1/p)*180/Math.PI)),P=c.projectionMatrix;
  c.position.set(Math.sin(y)*d,Math.sin(e)*D,Math.cos(y)*d);look.set(0,0,0);c.up.set(0,1,0);if(Math.abs(c.fov-fov)>.01){c.fov=fov;c.updateProjectionMatrix()}P.elements[8]=1-2*f.x/f.w;P.elements[9]=2*f.y/f.h-1;c.projectionMatrixInverse.copy(P).invert()}
 return {sync,fit,options,cam}
})();
