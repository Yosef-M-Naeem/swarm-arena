// ===== HOME: the one-screen home page. Sizes, arena pictures, value cards, match options dialog, ship preview, loadout and tutorial buttons. =====
const HOME=(()=>{
 const main=document.querySelector('main'),pix=UIP.pix,A=UIP.A,ue=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),set=(el,h)=>{if(el&&el.h!==h)el.innerHTML=el.h=h};
 // ---------- size: zoom = window fit x text size; the class follows the room that is left ----------
 function fit(){const w=innerWidth,h=innerHeight,hp=w/h<.9;
  const base=hp?Math.min(1.5,Math.max(.9,w/400)):Math.min(1.75,Math.max(1,Math.min(w/1440,h/800)));
  let z=base*A.text;z=hp?Math.min(z,w/345):Math.min(z,Math.max(.88,h/425),Math.max(.88,w/840)); // never so big that the page would have to scroll
  document.documentElement.style.setProperty('--hz',z.toFixed(3));const H=h/z,W=w/z;
  for(const [k,on] of Object.entries({hp,hs:!hp&&H<790,hxs:!hp&&H<560,hn:!hp&&W<1130}))for(const e of [main,$('fade')])e.classList.toggle(k,on)}
 addEventListener('resize',fit);addEventListener('plus-a11y',fit);
 // ---------- arena pictures: 64 x 36 pixels each, painted from the palette of the arena ----------
 const hex=n=>'#'+n.toString(16).padStart(6,'0');
 function scene(k){const p=PALETTES[k],cv=document.createElement('canvas');cv.width=64;cv.height=36;const c=cv.getContext('2d'),R=(x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,y,w,h)};
  let s=k.length*7919+p.kind*131;const rnd=()=>(s=(s*16807+11)%2147483647)/2147483647;
  const mix=(a,b,t)=>'rgb('+[16,8,0].map(q=>Math.round((a>>q&255)*(1-t)+(b>>q&255)*t))+')';
  for(let y=0;y<24;y+=3)R(0,y,64,3,mix(p.top,p.hor,y/21));R(0,24,64,12,mix(p.hor,p.bot,.75));
  if(p.stars)for(let i=0;i<34*p.stars;i++)R(rnd()*64|0,rnd()*22|0,1,1,i%4?'#8a8ea1':'#fff');
  const disc=(x,y,r,f,g)=>{for(let j=-r;j<=r;j++){const w=Math.round(Math.sqrt(r*r-j*j));R(x-w,y+j,2*w,1,g&&j%4>1?g:f)}},hill=(x,y,w,f)=>{for(let j=0;j<w;j++)R(x-j,y+j,2*j+1,1,f)};
  if(p.kind===1){disc(17,11,8,'#b06a3c','#3a4a7a');R(4,11,27,1,'#d9a05a');R(52,5,4,4,'#c9c6d2')}
  else if(p.kind===0){for(let i=0;i<9;i++){const x=i*8,y=8+rnd()*6|0;R(x+2,y+6,2,18,'#3a2c1c');disc(x+3,y+4,4,i%2?'#2f6a34':'#3f8440')}}
  else if(p.kind===2){disc(48,8,5,'#fff0c0');R(6,14,14,12,'#a8643a');R(8,12,10,2,'#c07a48');hill(40,18,14,'#d8a262');hill(58,20,12,'#c48c50')}
  else if(p.kind===3){for(let i=0;i<4;i++)R(6+i*12,3+i%2*2,9,2,'#5fd8a8');hill(14,11,16,'#a9c8dc');R(13,11,3,3,'#fff');hill(44,8,18,'#cfe4f0');R(43,8,3,4,'#fff')}
  else if(p.kind===4){hill(32,7,22,'#3a2a28');R(29,7,7,3,'#ff9a3c');R(31,10,2,8,'#f0683a');R(34,10,1,5,'#ffb84c');for(let i=0;i<5;i++)R(28+rnd()*9|0,1+rnd()*5|0,2,1,'#ffb84c')}
  else if(p.kind===5){R(0,16,64,10,'#2f93a8');for(let i=0;i<6;i++)R(rnd()*56|0,17+i,8,1,'#7fd4dc');R(50,6,2,14,'#8a6238');R(45,5,6,2,'#3f9a58');R(51,4,7,2,'#3f9a58');R(9,18,2,6,'#f08a6a');R(6,20,2,4,'#e8b84c')}
  else if(p.kind===6){for(let i=0;i<9;i++){const h=8+rnd()*12|0;R(i*7+1,24-h,6,h,'#262338');for(let j=2;j<h;j+=3)R(i*7+2+(j%2)*2,24-h+j,1,1,'#f4c46a')}}
  else{disc(50,8,5,'#5b8fc0','#7fb0d8');for(let i=0;i<8;i++)R(rnd()*60|0,22+rnd()*3|0,4,1,'#77787c');hill(12,17,9,'#5a5c62');R(24,18,9,6,'#c9ccd8');R(26,16,5,2,'#8fc3d9')}
  for(let j=0;j<8;j++){const w=j<4?26-(3-j)*3:26-(j-4)*4;R(32-w,24+j,2*w,1,hex(p.floor));R(32-w,24+j,2,1,hex(p.a));R(30+w,24+j,2,1,hex(p.a))}R(23,23,18,1,hex(p.hull));R(18,32,28,1,hex(p.trim));R(18,33,28,2,hex(p.hull));R(30,26,4,2,hex(p.trim));
  return cv.toDataURL()}
 const realm=$('realm'),maps=$('maps');
 maps.innerHTML=[...realm.options].map(o=>'<button type="button" data-m="'+o.value+'" title="'+ue(o.text)+'" aria-label="'+ue(o.text)+'" style="background-image:url('+scene(o.value)+')"><span aria-hidden="true">'+ue(o.text)+'</span></button>').join('');
 maps.onclick=e=>{const b=e.target.closest('[data-m]');if(!b||realm.disabled)return;realm.value=b.dataset.m;realm.dispatchEvent(new Event('change',{bubbles:true}));sync()};
 // ---------- ship preview: the ship you really fly, same voxels as in the arena ----------
 let shipKey='';
 function ship(){const cv=$('shipCv');if(!cv||!SHIP.vox)return;const col=C[0],id=SHIP.mine(),k=id+col;if(k===shipKey)return;shipKey=k;if(HULL.show(cv,id,col,-.45,1,.62))return;
  const f=SHIP.vox(id),q=cv.getContext('2d'),dim=(h,m)=>'rgb('+[1,3,5].map(i=>Math.min(255,Math.round(parseInt(h.slice(i,i+2),16)*m)))+')',P={w:'#ecebe6',l:'#c8c8cc',k:'#2a2c38',c:'#35588a',g:'#7d818f',d:0,p:0,s:0,e:0};q.clearRect(0,0,156,80);
  for(let z=0;z<7;z++)for(let y=0;y<5;y++)for(let x=-11;x<=11;x++){const v=f(x,y,z);if(!v||v===' ')continue;const h=P[v]||col,m=v==='d'?.62:v==='e'||v==='s'?1.25:1,X=78+x*6-3,Y=40+z*4-y*7;q.fillStyle=dim(h,m);q.fillRect(X,Y,6,4);q.fillStyle=dim(h,m*.62);q.fillRect(X,Y+4,6,7)}}
 // ---------- loadout + tutorial: only there when those parts of the game are ----------
 const icon=i=>typeof i==='function'?icon(i()):typeof i!=='string'?i?.px?'<img alt="" src="'+i.url(32)+'">':'':i[0]==='<'?i:UIP.icons[i]?pix(i):ICONS[i]?'<img alt="" src="'+ICONS[i].url(32)+'">':/^(data:|blob:)/.test(i)?'<img alt="" src="'+i+'">':ue(i);
 function extras(){const L=typeof LOADOUT!=='undefined'&&LOADOUT?.openPicker?LOADOUT:null,T=typeof TUTOR!=='undefined'&&TUTOR?.open?TUTOR:null,lb=$('loadBtn'),tb=$('tutBtn');
  lb.hidden=!L;tb.hidden=!T||onlineMode;
  if(L){const g=L.get()||{},u=(L.ULTS||[]).find(x=>x.id===g.ult),t=(L.TACS||[]).find(x=>x.id===g.tac);
const n=L.cls(g.ship).name;set(lb,'<span class="ldi">'+icon(u?.icon)+'</span><span class="ldi">'+icon(t?.icon)+'</span><span class="shT"><small>Class</small><b>'+n+'</b></span>');lb.setAttribute('aria-label','Ship class: '+n+', '+(u?.name||'ultimate')+' and '+(t?.name||'tactical')+'. Change');lb.title=n+': '+(u?.name||'')+' + '+(t?.name||'')}
  if(T){const S=UIP.profile.S,fresh=!S.tut&&!S.matches;set(tb,pix('question')+'<span>TUTORIAL</span>');tb.classList.toggle('new',fresh);tb.title=fresh?'New here? Start with this':'Learn how to play'}}
 $('loadBtn').onclick=()=>LOADOUT.openPicker();$('tutBtn').onclick=()=>{ac??=new AudioContext();ac.resume();TUTOR.open()};
 // ---------- the Windows app, for people who play in a browser on a computer (not inside the app itself, not on phones) ----------
 {const x=$('getExe');x.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 20h16"/></svg><span>Download for Windows</span><small>.exe · 2 MB</small>';
  x.hidden=!!window.chrome?.webview||/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
  x.onclick=()=>UIP.toast('star','DOWNLOADING','Open SwarmArena.exe. If Windows asks: More info, then Run anyway')}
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
  for(const b of maps.children){const on=b.dataset.m===realm.value;b.setAttribute('aria-pressed',on);b.disabled=guest;if(on)$('mapName').textContent=b.title}
  for(const b of $('seats').children){b.setAttribute('aria-pressed',b.classList.contains('active'));b.disabled=guest}for(const b of $('netBar').children)b.setAttribute('aria-pressed',b.classList.contains('on'));FPV.seg();
  for(const b of $('modeGrid').children){const on=b.dataset.mode===c.mode;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.disabled=guest}
  $('modeSay').textContent=rulesDesc();
  const run=$('runMod'),more=[run&&run.selectedIndex>0&&run.options[run.selectedIndex].text,INP.couch&&!onlineMode&&'2 players',c.assist&&'Assist',!c.types&&'Plain balls',!c.pickups&&'No items',!c.hazards&&'No hazards',!(c.brk??1)&&'No ship breaking'].filter(Boolean);
  card('modeBtn','Mode',m.name,m.desc);card('botBtn','Bots',c.mode==='practice'?'None':RULES.diffInfo(getDifficulty()).name,'How good the bots are');card('rndBtn','Rounds',cfg.rounds||5,'Rounds in a match');
  card('moreBtn','More',more.length>1?more.length+' changed':more[0]||'Standard',more.join(', ')||'Run modifier, two players on one screen, balls, items, hazards');
  main.classList.toggle('res',!/^\s*(SOLO|ONLINE)/.test($('mode').textContent));main.classList.toggle('lob',onlineMode&&!!Net.role);
  extras();ship()}
 {const r=renderLobby;renderLobby=function(){const x=r.apply(this,arguments);sync();return x}}
 new MutationObserver(()=>setTimeout(sync,0)).observe($('mode'),{childList:true,characterData:true,subtree:true});
 $('sheet').addEventListener('close',()=>setTimeout(sync,0));realm.addEventListener('change',()=>setTimeout(sync,0));main.addEventListener('click',()=>setTimeout(sync,0));addEventListener('focus',()=>setTimeout(sync,0));document.addEventListener('close',()=>setTimeout(sync,0),true);
 fit();sync();setTimeout(sync,0);setTimeout(sync,600);
 return {sync,fit,options}
})();
