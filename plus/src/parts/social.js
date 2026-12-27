// =====================================================================================
// SOCIAL + input settings (INPUT+SOCIAL agent). Loaded after p6.js; wraps a few p6 functions
// (hostPeers, guestPeers, renderLobby, applyIdentity, applySnap, netClientTick, netLeave,
// startGuestMatch) instead of editing them. Host publishes `soc` in its shared state:
//  soc={sp:[spectator ids], rd:[ready seats], em:[[n,seat,emote]], ch:[[n,nick,phrase]], po:{id:pingStamp},
//       rt:{seat:ms}, op:{lock,spec,bots}, cd:countdown seconds, bye:1 when the host leaves}
// Guests add to their state: tok (seat token for reconnects), rdy, emo:[seq,id], chat:[seq,idx], pg, rtt.
// =====================================================================================
const SOC=(()=>{
 // ---------- pixel emotes (8x8, '1' = colour, '2' = dark detail) ----------
 const EMO=[
  ['LOVE','#e0614f',['.11..11.','11111111','11111111','11111111','.111111.','..1111..','...11...','........']],
  ['NICE','#f0b44c',['....11..','...11...','..111...','1111111.','1.11111.','1.11111.','1.1111..','........']],
  ['HAHA','#f3d36b',['..1111..','.111111.','11211211','11111111','12111121','11222211','.111111.','..1111..']],
  ['GRR','#e07b47',['..1111..','.111111.','12111121','11211211','11111111','11222211','.121121.','..1111..']],
  ['WOW','#8fc3d9',['...11...','...11...','...11...','...11...','...11...','........','...11...','...11...']],
  ['HUH','#b9a6ea',['..1111..','.11..11.','.....11.','....11..','...11...','........','...11...','...11...']],
  ['RIP','#d9d3c4',['.111111.','11111111','12211221','12211221','11111111','.11.111.','.111111.','.1.1.1..']],
  ['HOT','#ff7a3d',['...1....','..11..1.','..111.1.','.111111.','1112111.','1122211.','.122221.','..1111..']]];
 const PHRASES=['GL HF','GG','REMATCH?','READY!','ONE MORE','NICE SHOT','WAIT A SEC','BRB'];
 const iconSVG=i=>{const [n,c,rows]=EMO[i];let r='';rows.forEach((row,y)=>[...row].forEach((ch,x)=>{if(ch!=='.')r+='<rect x="'+x+'" y="'+y+'" width="1" height="1" fill="'+(ch==='1'?c:'#1a1420')+'"/>'}));
  return '<svg viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true" style="stroke:none">'+r+'</svg>'};
 const opt={lock:false,spec:true};
 let stepI=-1,stepT=0;let shown=[],toasts=[],lastEmo=0,lastChat=0,seq=0,hostN=0,emoLog=[],chatLog=[],seenEm=-1,seenCh=-1,lastSocKey='',lastSoc=null,specIds=new Set(),
  reserve={},kicked=new Set(),toks={},stale=new Set(),cd=null,forceArm=0,lastPg=0,pgT=0,rtt=null,lost=0,botEmoT=0,barOpen=false,barT=0,migrating=false;
 let tok='';try{tok=sessionStorage.swarmTok||(sessionStorage.swarmTok=Math.random().toString(36).slice(2,10))}catch{tok=Math.random().toString(36).slice(2,10)}
 const now=()=>performance.now(),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const R=s=>{if(Net.role!=='client'||Net.spec)return s;const N=room.N;return ((s-(Net.seat||0))%N+N)%N};
 // ---------- styles ----------
 const st=document.createElement('style');st.textContent=`
#socFx{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:1}
#emoBar{position:fixed;left:50%;bottom:150px;transform:translateX(-50%);display:flex;gap:4px;z-index:6;padding:4px;background:#0d0f18cc;border:1px solid var(--line2);border-radius:2px}
#emoBar button{width:44px;height:44px;display:flex;align-items:center;justify-content:center;border:1px solid transparent;border-radius:2px;position:relative}
#emoBar button:hover,#emoBar button:focus-visible{border-color:var(--ink);outline:0}#emoBar button.sel{border-color:var(--acc);background:#2a2316;transform:translateY(-4px)}#emoBar svg{width:26px;height:26px}
#emoBar kbd{position:absolute;left:1px;top:1px;min-width:0;padding:1px 2px;font-size:8px;border:0;background:none;color:var(--mute)}
#emoBar.touch{left:auto;right:12px;bottom:110px;transform:none;flex-direction:row;flex-wrap:wrap;width:200px}#emoBar.touch.lefty{right:auto;left:12px}
.socRow{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
#lobby .socBtn,#lobby #copyCode{min-width:0!important;min-height:36px;padding:0 9px!important;font-size:11px!important;letter-spacing:.08em!important}.socRow .socBtn{flex:1}
#lobby .socBtn.on{background:var(--ink);color:#0b0c14;border-color:var(--ink)}
#lobby .chips{display:grid;grid-template-columns:1fr;gap:4px}#lobby .chips:has(.chip:nth-child(6)){grid-template-columns:1fr 1fr}#lobby .chip{display:flex;align-items:center;gap:7px;min-width:0;min-height:36px;padding:0 6px 0 10px;font-size:12px;font-weight:600;letter-spacing:.06em;border:1px solid var(--line);border-radius:2px;background:#07080e;white-space:nowrap;overflow:hidden}#lobby .chip i{flex:none}#lobby .chip>i{width:14px;height:14px}#lobby .chip small b{font-weight:600}#lobby .chips:has(.chip:nth-child(6)) :is(small b,.bars){display:none}#lobby .chips:has(.chip:nth-child(6)) .chip button{margin-left:auto}#lobby .chip.bots{color:var(--mute)}#lobby .chip .bars{margin-left:auto}
#lobby .chip small{font-size:9px;letter-spacing:.14em;color:var(--mute)}#lobby .chip .ok{color:#9fd98a}
#lobby .chip button{min-width:32px!important;height:28px!important;padding:0 6px!important;color:var(--mute)!important;border-color:var(--line2)!important}
.bars{display:inline-flex;gap:1px;align-items:flex-end;height:10px}.bars i{width:3px;background:var(--line2)}.bars i.on{background:#9fd98a}.bars.mid i.on{background:#f0b44c}.bars.bad i.on{background:#e0614f}
#lobby .chat{display:flex;flex-direction:column;gap:2px;font-size:11px;letter-spacing:.08em;color:#cfcbc0;max-height:84px;overflow:hidden;border-left:2px solid var(--line2);padding-left:8px}
#lobby .chat b{color:var(--acc);font-weight:600}#lobby .phr{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}#lobby .phr button{min-height:36px;min-width:0!important;padding:0 2px!important;font-size:10px!important;letter-spacing:.02em!important;color:var(--softink)!important}
#lobby .phr button:hover{color:var(--ink)!important}#lobby .watch{font-size:11px;letter-spacing:.14em;color:var(--mute)}
#qrBox{display:flex;gap:10px;align-items:center;font-size:11px;color:var(--mute);letter-spacing:.06em}#qrBox canvas{image-rendering:pixelated;background:#fff;padding:6px;width:132px;height:132px;flex:none}
#inpBox{margin-top:16px;padding-top:12px;border-top:1px solid var(--line)}#inpBox h3{margin:0 0 8px;font:700 12px Space,monospace;letter-spacing:.2em;color:var(--ink)}
#inpBox .ir{display:grid;grid-template-columns:1fr auto;gap:8px;align-items:center;font-size:12px;color:#cfcbc0;padding:5px 0;border-bottom:1px solid var(--line)}
#inpBox .ir small{display:block;color:var(--mute);font-size:10px;letter-spacing:.04em}#inpBox .seg button{padding:6px 9px;font-size:11px}#inpBox input[type=range]{width:140px;accent-color:var(--acc)}
.socField .seg button{padding:6px 10px}
#go.rdy{background:#9fd98a;color:#0b0c14}
@media (prefers-reduced-motion:reduce){#emoBar,#lobby .chip{transition:none}}`;document.head.appendChild(st);
 const fx=document.createElement('canvas');fx.id='socFx';document.body.appendChild(fx);const fg=fx.getContext('2d');
 const bar=document.createElement('div');bar.id='emoBar';bar.hidden=true;bar.setAttribute('aria-label','Emotes');
 bar.innerHTML=EMO.map((e,i)=>'<button type="button" data-e="'+i+'" title="'+e[0]+' ('+(i+1)+')" aria-label="Emote '+e[0]+'"><kbd>'+(i+1)+'</kbd>'+iconSVG(i)+'</button>').join('');
 document.body.appendChild(bar);bar.onclick=e=>{const b=e.target.closest('button');if(b)emote(+b.dataset.e)};
 function syncBar(){const on=playing&&!Net.spec&&barOpen;if(barOpen&&(!playing||now()-barT>5000))barOpen=false;bar.hidden=!on;bar.classList.toggle('touch',isTouch());bar.classList.toggle('lefty',!INP.left)}
 // ---------- emotes ----------
 function show(seat,i){if(!EMO[i])return;shown=shown.filter(x=>x.seat!==seat);shown.push({seat,i,t:now()});
  if(!muted&&typeof sound==='function')sound(520+i*40,.06,700+i*55,'square',.018)}
 function emote(i){
  if(!playing||!EMO[i]||now()-lastEmo<800||Net.spec)return;lastEmo=now();barOpen=false;syncBar();show(0,i);
  if(Net.role==='client')netSet({emo:[++seq,i]});
  else if(Net.role==='host'){emoLog.push([hostN++,0,i]);emoLog=emoLog.slice(-6);pub()}
  else botReply(i)}
 function botReply(i){if(now()-botEmoT<2500||Math.random()<.45)return;const al=room.P.map((p,s)=>s).filter(s=>s&&!room.seats[s]&&room.P[s].lives>0&&!room.P[s].disabled);if(!al.length)return;
  botEmoT=now();const s=al[Math.floor(Math.random()*al.length)],r=[[0,1],[1,0],[2,3],[3,2],[4,5],[5,4],[6,2],[7,4]][i][Math.random()<.6?0:1];setTimeout(()=>{if(playing)show(s,r)},500+Math.random()*700)}
 function botEv(e){ // bots react to the match in solo games
  if(Net.role||INP.muteEmo)return;const [k,x,,s]=e,bot=i=>i>0&&!room.seats[i]&&room.P[i]&&!room.P[i].disabled;
  if(k==='out'&&bot(x))return show(x,6);
  if(now()-botEmoT<3000)return;
  if(k==='g'&&s===0&&bot(e[5])&&Math.random()<.35){botEmoT=now();show(e[5],2)}
  else if(k==='g'&&e[5]===0&&bot(s)&&Math.random()<.25){botEmoT=now();show(s,3)}}
 // ---------- quick chat ----------
 function say(i){if(!PHRASES[i]||now()-lastChat<1000||!Net.role)return;lastChat=now();
  if(Net.role==='client')netSet({chat:[++seq,i]});else{chatLog.push([hostN++,myNick(),i]);chatLog=chatLog.slice(-6);onChat(chatLog.at(-1));pub()}}
 function onChat(c){if(!muted&&typeof sound==='function')sound(660,.05,880,'triangle',.02);toasts.push({t:now(),txt:cleanNick(c[1])+': '+(PHRASES[c[2]]||'')});toasts=toasts.slice(-4);if(!playing)renderLobby()}
 // ---------- overlay (emotes above paddles, chat toasts, ping, spectator banner) ----------
 function drawIcon(i,x,y,s){const [,c,rows]=EMO[i];rows.forEach((row,yy)=>[...row].forEach((ch,xx)=>{if(ch==='.')return;fg.fillStyle=ch==='1'?c:'#1a1420';fg.fillRect(Math.round(x+xx*s),Math.round(y+yy*s),s,s)}))}
 let drew=false;
 function draw(){
  requestAnimationFrame(draw);
  const dpr=Math.min(2,devicePixelRatio||1),w=innerWidth,h=innerHeight;
  if(fx.width!==Math.round(w*dpr)||fx.height!==Math.round(h*dpr)){fx.width=Math.round(w*dpr);fx.height=Math.round(h*dpr)}
  if(drew){fg.setTransform(1,0,0,1,0,0);fg.clearRect(0,0,fx.width,fx.height);drew=false}
  if(!playing)return;
  fg.setTransform(dpr,0,0,dpr,0,0);const t=now();
  shown=shown.filter(e=>t-e.t<2400);
  for(const e of shown){const p=room.P[e.seat];if(!p||p.disabled)continue;
   const [x,y]=Engine.toW(room.c,e.seat,p.u,room.c.PY),[sx,sy]=fieldPoint(x,y,30),a=(t-e.t)/2400,pop=reduce?1:Math.min(1,(t-e.t)/140),s=Math.max(3,Math.round(4*(reduce?1:.6+.4*pop))),fl=reduce?0:a*18;
   fg.globalAlpha=Math.min(1,(1-a)*4);const bw=8*s+10;fg.fillStyle='#0d0f18e6';fg.fillRect(Math.round(sx-bw/2),Math.round(sy-bw-24-fl),bw,bw);
   fg.fillStyle=C[e.seat]||'#ece7da';fg.fillRect(Math.round(sx-bw/2),Math.round(sy-24-fl),bw,2);fg.fillRect(Math.round(sx-2),Math.round(sy-22-fl),4,4);
   drawIcon(e.i,sx-4*s,sy-bw-19-fl,s);drew=true}
  fg.globalAlpha=1;fg.font='600 11px Space,monospace';fg.textBaseline='middle';
  toasts=toasts.filter(x=>t-x.t<4500);
  toasts.forEach((x,k)=>{const a=Math.min(1,(4500-(t-x.t))/600),y=h*.42+k*26;fg.globalAlpha=a;const tw=fg.measureText(x.txt).width+18;
   fg.fillStyle='#0d0f18e0';fg.fillRect(14,y-11,tw,22);fg.fillStyle='#f0b44c';fg.fillRect(14,y-11,2,22);fg.fillStyle='#ece7da';fg.textAlign='left';fg.fillText(x.txt,24,y+1);drew=true});
  fg.globalAlpha=1;
  if(Net.role){const touch=isTouch(),px=touch?14:w-14,py=touch?h*.42-40:h-18;fg.textAlign=touch?'left':'right';
   let txt=Net.role==='host'?'HOST'+(specIds.size?' · '+specIds.size+' WATCHING':''):rtt!=null?'PING '+Math.round(rtt)+' MS':'PING …';if(!touch){const k=(CTL.binds().emote||[]).filter(Boolean)[0];if(k)txt='EMOTES '+CTL.label(k)+'  ·  '+txt}
   if(Net.role==='client'&&lost)txt='HOST LOST · RECONNECTING';
   fg.fillStyle='#8a8ea1';fg.fillText(txt,px-(touch?0:22),py);if(Net.role==='client'&&rtt!=null)pxBars(touch?px+fg.measureText(txt).width+8:px-16,py+5,rtt);drew=true}
  if(Net.spec){const txt='SPECTATING · '+(Net.humans[0]||'HOST')+"'S MATCH",y=Math.round(h*.16);fg.textAlign='center';const tw=fg.measureText(txt).width+28;
   fg.fillStyle='#0d0f18e0';fg.fillRect(w/2-tw/2,y-13,tw,26);fg.fillStyle='#ece7da';fg.fillText(txt,w/2,y+1);drew=true}
 }
 function pxBars(x,y,ms){const n=ms<60?4:ms<120?3:ms<220?2:1,col=n>=3?'#9fd98a':n===2?'#f0b44c':'#e0614f';for(let i=0;i<4;i++){fg.fillStyle=i<n?col:'#ffffff30';fg.fillRect(x+i*4,y-3-i*2,3,3+i*2)}}
 requestAnimationFrame(draw);
 const lvl=o=>Object.entries(o||{}).map(([k,v])=>k+':'+(v<60?4:v<120?3:v<220?2:1)).join();
 const barsHTML=ms=>{if(ms==null)return '';const n=ms<60?4:ms<120?3:ms<220?2:1;return '<span class="bars'+(n===2?' mid':n<2?' bad':'')+'" title="'+Math.round(ms)+' ms">'+[0,1,2,3].map(i=>'<i class="'+(i<n?'on':'')+'" style="height:'+(3+i*2)+'px"></i>').join('')+'</span>'};
 // ---------- host: shared social state ----------
 function socState(){const rd=[],rt={};for(const [id,s] of Object.entries(Net.assign)){if(Net.socRdy?.[id])rd.push(+s);if(Net.socRtt?.[id]!=null)rt[s]=Net.socRtt[id]}
  return {sp:[...specIds],rd,em:emoLog,ch:chatLog,po:Net.socPo||{},rt,op:{lock:opt.lock?1:0,spec:opt.spec?1:0},cd:cd?Math.max(0,Math.ceil((cd-now())/1000)):0,spn:[...specIds].map(id=>Net.nicks[id]||'')}}
 function pub(){if(Net.role!=='host')return;const s=socState(),k=JSON.stringify(s);if(k!==lastSocKey){lastSocKey=k;netSet({soc:s})}}
 const freeSeat=()=>seatOrder().find(i=>!takenSeats().includes(i));
 const _hostPeers=hostPeers;
 hostPeers=function(list){
  Net.socRdy??={};Net.socRtt??={};Net.socPo??={};Net.socEmo??={};Net.socChat??={};
  const guests=list.filter(p=>!p.me&&p.st&&p.st.g),ids=new Set(guests.map(g=>g.id));
  for(const id of [...specIds])if(!ids.has(id))specIds.delete(id);
  for(const id of [...stale])if(!ids.has(id))stale.delete(id);
  const byTok={};for(const [id,s] of Object.entries(Net.assign))if(toks[id])byTok[toks[id]]=id;
  for(const g of guests){const st=g.st,t=String(st.tok||'').slice(0,12);toks[g.id]=t;
   Net.socRdy[g.id]=!!st.rdy;if(isFinite(st.rtt))Net.socRtt[g.id]=+st.rtt;if(isFinite(st.pg))Net.socPo[g.id]=st.pg;
   const seat=Net.assign[g.id];
   const tk=t||g.id;if(Array.isArray(st.emo)&&Net.socEmo[tk]!==st.emo[0]){Net.socEmo[tk]=st.emo[0];if(seat!=null&&EMO[st.emo[1]]){emoLog.push([hostN++,+seat,+st.emo[1]]);emoLog=emoLog.slice(-6);if(!INP.muteEmo)show(+seat,+st.emo[1])}}
   if(Array.isArray(st.chat)&&Net.socChat[tk]!==st.chat[0]){Net.socChat[tk]=st.chat[0];if(PHRASES[st.chat[1]]){chatLog.push([hostN++,Net.nicks[g.id]||cleanNick(st.nick),+st.chat[1]]);chatLog=chatLog.slice(-6);onChat(chatLog.at(-1))}}
   if(seat!=null||Net.refuse[g.id]||stale.has(g.id))continue;
   // same token as a seated player on an old connection: move the seat to the new connection
   const old=t&&byTok[t];if(old&&old!==g.id){specIds.delete(g.id);Net.assign[g.id]=Net.assign[old];delete Net.assign[old];stale.add(old);note=(Net.nicks[old]||'PLAYER')+' RECONNECTED';until=clock+2;continue}
   if(t&&kicked.has(t)){Net.refuse[g.id]='The host removed you from this lobby.';continue}
   const rs=t&&reserve[t];
   if(rs&&Date.now()-rs.t<90000&&!takenSeats().includes(rs.s)&&rs.s<room.N){Net.assign[g.id]=rs.s;delete reserve[t];specIds.delete(g.id);
    if(playing){room.seats[rs.s]={remote:1};delete Net.lastIn[rs.s];note=cleanNick(st.nick)+' RECONNECTED';until=clock+2.5;sound(600,.15,900)}continue}
   if(opt.lock){Net.refuse[g.id]='This lobby is locked by the host.';continue}
   if(playing||(specIds.has(g.id)&&freeSeat()==null)){if(opt.spec){if(!specIds.has(g.id)){specIds.add(g.id);note=cleanNick(st.nick)+' IS WATCHING';until=clock+2}}continue}
   specIds.delete(g.id)}
  const before={...Net.assign};
  _hostPeers(list.filter(p=>!specIds.has(p.id)&&!stale.has(p.id)));
  for(const [id,s] of Object.entries(before))if(Net.assign[id]==null&&!Net.refuse[id]&&!stale.has(id)&&toks[id]){reserve[toks[id]]={s:+s,t:Date.now()};if(playing){note=(Net.nicks[id]||'PLAYER')+' DROPPED · BOT FILLS IN';until=clock+3}}
  const ak=JSON.stringify([Net.assign,Net.refuse,Net.nicks]);if(ak!==hostPeers.ak){hostPeers.ak=ak;netLobby()} // always republish the lobby when seats change
  pub();const vk=JSON.stringify([Net.socRdy,lvl(Net.socRtt),[...specIds]]);if(!playing&&vk!==hostPeers.vk){hostPeers.vk=vk;renderLobby()}};
 // ready check + countdown before the host starts (called from the PLAY button in p3)
 function hostGate(){
  if(cd){cd=null;pub();renderLobby();return true}
  const gs=Object.keys(Net.assign),rdy=gs.filter(id=>Net.socRdy?.[id]).length;
  if(gs.length&&rdy<gs.length)setStatus(rdy+' of '+gs.length+' ready · starting anyway (press again to cancel).');
  forceArm=0;if(!gs.length)return false;
  cd=now()+3000;pub();renderLobby();
  const tickCd=()=>{if(!cd||Net.role!=='host'||playing){cd=null;return}const left=cd-now();
   if(left<=0){cd=null;pub();startSolo();return}
   const n=Math.ceil(left/1000);$('go').firstElementChild.textContent='STARTING '+n+' · CANCEL';if(tickCd.n!==n){tickCd.n=n;sound(440,.08,440,'square',.03)}pub();setTimeout(tickCd,100)};
  tickCd.n=0;tickCd();return true}
 // ---------- guest ----------
 function derive(code){return [...code].map((ch,i)=>{const k=ALPH.indexOf(ch);return ALPH[((k<0?i:k)*7+3+i)%ALPH.length]}).join('')}
 async function relink(){
  if(Net.role!=='client')return;const code=Net.code;try{Net.link?.close()}catch{}Net.link=null;
  try{const l=LOCAL?Links.local(code,netPeers):await Links.peer(code,false,netPeers);if(Net.code!==code||Net.role!=='client'){l.close();return}Net.link=l;l.set({...Net.mine})}catch(e){}}
 async function migrate(){
  if(migrating)return;migrating=true;
  let lob={};try{lob=JSON.parse(Net.lastLob||'{}')}catch{}
  const as=(lob.as||[]).slice().sort((a,b)=>a[1]-b[1]),code2=derive(Net.code),me=Net.myId,first=as[0]?.[0],was=playing,nick=Net.humans[0]||'HOST';
  netLeave();if(was)mode(false);lost=0;
  if(!as.length){migrating=false;setStatus('The host left the lobby.');return}
  if(first===me){setStatus(nick+' left. You are the new host.');await netOpen(true,code2);migrating=false;if(Net.role==='host')setStatus(nick+' left. You are the new host · code '+code2);return}
  setStatus(nick+' left. Moving to the new host…');$('joinCode').value=code2;let tries=0;
  const go=async()=>{await netOpen(false,code2);if(!Net.role&&++tries<5)setTimeout(go,2500);else migrating=false};setTimeout(go,1200)}
 function hostLost(){lost=lost||Date.now();
  const step=()=>{Net.hostGoneT=0;if(Net.role!=='client')return;
   if(lastSoc?.bye||Date.now()-lost>7000)return migrate();
   relink();Net.hostGoneT=setTimeout(step,2500)};
  Net.hostGoneT=setTimeout(step,lastSoc?.bye?50:1500)}
 const _guestPeers=guestPeers;
 guestPeers=function(list){
  const host=list.find(p=>!p.me&&p.st&&p.st.h);
  if(!host){if(Net.hostSeen&&!Net.hostGoneT)hostLost();return _guestPeers(list)}
  lost=0;const soc=host.st.soc;
  if(soc&&typeof soc==='object'){lastSoc=soc;
   const wasSpec=!!Net.spec;Net.spec=Array.isArray(soc.sp)&&soc.sp.includes(Net.myId);
   if(Net.spec&&!wasSpec)setStatus('The match is running. You are watching; you get a seat next match.');
   const em=Array.isArray(soc.em)?soc.em:[];for(const x of em){if(!(x[0]>seenEm))continue;if(seenEm>=0&&!INP.muteEmo){const s=R(+x[1]);if(Net.spec||s!==0)show(s,+x[2])}}
   seenEm=Math.max(seenEm,...em.map(x=>+x[0]),0);if(!em.length&&seenEm<0)seenEm=0;
   const ch=Array.isArray(soc.ch)?soc.ch:[];for(const x of ch){if(!(x[0]>seenCh))continue;if(seenCh>=0||chatLog.length===0)onChat(x)}
   seenCh=Math.max(seenCh,...ch.map(x=>+x[0]),0);chatLog=ch.slice(-6);
   const po=soc.po?.[Net.myId];if(po&&po===lastPg&&pgT){rtt=rtt==null?now()-pgT:rtt*.6+(now()-pgT)*.4;pgT=0;netSet({rtt:Math.round(rtt)})}
   if(soc.cd&&!playing){setStatus('Match starts in '+soc.cd+'…');if(soc.cd!==guestPeers.cd){guestPeers.cd=soc.cd;sound(440,.08,440,'square',.03)}}else guestPeers.cd=0;
   if(soc.bye&&!migrating){Net.hostGoneT=0;lastSoc=soc;migrate();return}}
  const before=Net.socView;Net.socView=JSON.stringify([soc?.rd,lvl(soc?.rt),soc?.op,soc?.spn,soc?.cd,rtt!=null&&lvl({a:rtt})]);
  _guestPeers(list);
  if(Net.spec&&host.st.ep&&host.st.ep!==Net.ep&&!playing&&Net.role==='client'){Net.ep=host.st.ep;startGuestMatch(host.st)}
  if(before!==Net.socView&&!playing&&Net.role==='client')renderLobby()};
 const _startGuestMatch=startGuestMatch;startGuestMatch=function(st){_startGuestMatch(st);netSet({rdy:0});if(Net.spec){for(const p of room.P)p.lives=p.lives||1}};
 const _applySnap=applySnap;applySnap=function(m,E){_applySnap(m,E);if(Net.spec&&m.P[0]){const a=m.P[0],p=room.P[0];p.u=a[0];p.vu=a[1];p.aim=a[7];p.fast=!!a[11]}};
 const _tick=netClientTick;netClientTick=function(dt){if(!Net.spec)return _tick(dt);clock+=dt;room.P[0].fire=false;guestPaddles(dt);
  for(const b of room.balls){if(b.z>0){b.vz=(b.vz||0)-1500*dt;b.z=Math.max(0,b.z+b.vz*dt);b.x+=b.vx*dt;b.y+=b.vy*dt;continue}
   if(b.cap<0&&Math.hypot(b.x,b.y)<A){b.x+=b.vx*dt;b.y+=b.vy*dt}if(!b.trail.length||clock-b.trail.at(-1)[2]>=.01)b.trail.push([b.x,b.y,clock]);if(b.trail.length>16)b.trail.shift()}};
 const _applyIdentity=applyIdentity;applyIdentity=function(){_applyIdentity();if(Net.spec&&Net.humans[0]&&names[0]!==Net.humans[0]){names[0]=cleanNick(Net.humans[0]);sceneKey='';ensureView()}};
 const _netSet=netSet;netSet=function(p){if(p&&p.g&&Net.role==='client')p={...p,tok};return _netSet(p)};
 const _netLeave=netLeave;
 netLeave=function(){
  if(Net.role==='host'&&Net.link&&(Object.keys(Net.assign).length||specIds.size)){const l=Net.link;try{l.set({soc:{...socState(),bye:1}})}catch{}Net.link={close(){}};setTimeout(()=>{try{l.close()}catch{}},350)}
  cd=null;specIds.clear();stale.clear();reserve={};Net.spec=false;Net.socRdy={};Net.socRtt={};Net.socPo={};Net.socEmo={};Net.socChat={};lastSoc=null;lastSocKey='';rtt=null;lost=0;seenEm=seenCh=-1;emoLog=[];chatLog=[];
  _netLeave()};
 addEventListener('pagehide',()=>{if(Net.role)netLeave()});
 // ---------- lobby UI ----------
 const _render=renderLobby;
 renderLobby=function(){
  _render();syncMenu();$('go').classList.remove('rdy');$('go').removeAttribute('aria-pressed');
  const box=$('lobby');if(!onlineMode||!Net.role||!box.firstElementChild)return;
  const host=Net.role==='host',soc=host?socState():(lastSoc||{}),rd=new Set(soc.rd||[]),rt=soc.rt||{},N=room.N;
  const row=box.querySelector('.row');if(row){const l=document.createElement('button');l.id='copyLink';l.className='socBtn';l.textContent='LINK';l.title='Copy an invite link that fills in the code';
   const q=document.createElement('button');q.id='qrBtn';q.className='socBtn'+(renderLobby.qr?' on':'');q.textContent='QR';q.title='Show a QR code of the invite link';row.append(l,q)}
  const seats=Object.keys(Net.humans).map(Number).sort((a,b)=>a-b),idOf={};for(const [id,s] of Object.entries(Net.assign))idOf[s]=id;
  const chips=seats.map(s=>{const isMe=host?s===0:s===Net.seat,ok=s===0||rd.has(s),ms=s===0?null:host?rt[s]:rt[s]??(isMe?rtt:null);
   return '<span class="chip"><i style="background:'+C0[colPick.want[s]??colPick.col[s]??s]+'"></i>'+esc(Net.humans[s])+(s===0?' <small>HOST</small>':'')+(isMe?' <small>YOU</small>':'')+(s?' <small class="'+(ok?'ok':'')+'">'+(ok?'<b>'+(Net.ep?'REMATCH':'READY')+'</b> ✓':'<b>NOT READY</b>')+'</small>':'')+barsHTML(ms)+(host&&s?'<button data-kick="'+esc(idOf[s]||'')+'" title="Remove from lobby" aria-label="Remove '+esc(Net.humans[s])+'">✕</button>':'')+'</span>'}).join('')+(count>seats.length?'<span class="chip bots">+ '+(count-seats.length)+' BOTS</span>':'');
  if(box.children[1]){box.children[1].className='chips';box.children[1].innerHTML=chips}
  let h='';
  if(renderLobby.qr)h+='<div id="qrBox"><canvas id="qrCv" width="33" height="33" aria-label="QR code of the invite link"></canvas><span>Scan with a phone camera to join lobby <b>'+esc(Net.code)+'</b>.</span></div>';
  const spn=(soc.spn||[]).filter(Boolean);if(spn.length)h+='<div class="watch">WATCHING · '+spn.map(esc).join(', ')+'</div>';
  if(host)h+='<div class="socRow"><button class="socBtn'+(opt.lock?' on':'')+'" data-o="lock" aria-pressed="'+opt.lock+'">'+(opt.lock?'LOCKED':'LOCK LOBBY')+'</button><button class="socBtn'+(opt.spec?' on':'')+'" data-o="spec" aria-pressed="'+opt.spec+'">SPECTATORS '+(opt.spec?'ON':'OFF')+'</button></div>';
  else{const mine=!!Net.mine.rdy;h+='<div class="socRow">'+(Net.spec?'<span class="watch">YOU ARE WATCHING THIS MATCH</span>':'<span class="watch">'+(mine?'READY. THE HOST CAN START NOW.':'PRESS THE BIG READY BUTTON WHEN YOU ARE SET.')+'</span>')+
   (soc.op?.lock?'<span class="watch">LOCKED LOBBY</span>':'')+'</div>'}
  if(!renderLobby.qr)h+='<div class="chat" aria-live="polite">'+(chatLog.length?chatLog.slice(-4).map(c=>'<span><b>'+esc(cleanNick(c[1]))+'</b> '+esc(PHRASES[c[2]]||'')+'</span>').join(''):'<span style="color:var(--mute)">Quick chat · tap a phrase</span>')+'</div>';
  if(!renderLobby.qr)h+='<div class="phr">'+PHRASES.map((p,i)=>'<button data-say="'+i+'">'+p+'</button>').join('')+'</div>';
  const ex=document.createElement('div');ex.className='socX';ex.style.cssText='display:flex;flex-direction:column;gap:8px';ex.innerHTML=h;box.appendChild(ex);
  if(renderLobby.qr)drawQR($('qrCv'),inviteURL());
  if(host&&!cd&&$('go').firstElementChild.textContent.startsWith('START')){const gs=Object.keys(Net.assign),r=gs.filter(id=>Net.socRdy?.[id]).length;if(gs.length)$('go').firstElementChild.textContent=(Net.ep?'REMATCH':'START')+' · '+(r===gs.length?'ALL READY':r+'/'+gs.length+' READY')}
  if(!host){const g=$('go'),t=g.firstElementChild,mine=!!Net.mine.rdy,sit=!Net.spec&&Net.seat!=null;g.disabled=!sit;g.classList.toggle('rdy',sit&&mine);g.setAttribute('aria-pressed',String(mine));
   t.textContent=!sit?'WAITING FOR HOST':soc.cd?'STARTING '+soc.cd:mine?'READY ✓ · CANCEL':Net.ep?'READY FOR A REMATCH':'READY UP'}
  else{const gs=Object.keys(Net.assign);$('go').classList.toggle('rdy',gs.length>0&&gs.every(id=>Net.socRdy?.[id]))}
  if(host&&cd)$('go').firstElementChild.textContent='STARTING · CANCEL'};
 $('netPanel').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.id==='copyLink'){const u=inviteURL();navigator.clipboard?.writeText(u).then(()=>{b.textContent='COPIED'},()=>{prompt('Invite link',u)});return}
  if(b.id==='qrBtn'){renderLobby.qr=!renderLobby.qr;renderLobby();return}
  if(b.dataset.say!=null){say(+b.dataset.say);return}
  if(b.dataset.o){opt[b.dataset.o]=!opt[b.dataset.o];pub();renderLobby();return}
  if(b.dataset.kick){const id=b.dataset.kick;if(!id||Net.role!=='host')return;if(toks[id])kicked.add(toks[id]);Net.refuse[id]='The host removed you from this lobby.';delete Net.assign[id];netLobby();setStatus('Player removed.')}});
 // ---------- invite link + QR ----------
 function inviteURL(){const base=/github\.io$/.test(location.hostname)||location.protocol.startsWith('http')?location.origin+location.pathname:'https://'+PUBLIC_URL+'/plus/';return base+'?join='+Net.code+(LOCAL?'&net=local':'')}
 // Tiny QR encoder (byte mode, ECC level M, versions 1-10), after Nayuki's reference design.
 function qr(text){
  const data=[...new TextEncoder().encode(text)],ECC=[0,10,16,26,18,24,16,18,22,22,26],NB=[0,1,1,1,2,2,4,4,4,5,5];
  const raw=v=>{let r=(16*v+128)*v+64;if(v>=2){const n=Math.floor(v/7)+2;r-=(25*n-10)*n-55;if(v>=7)r-=36}return r};
  let ver=1;for(;ver<=10;ver++){const cap=Math.floor(raw(ver)/8)-ECC[ver]*NB[ver];if(4+(ver<10?8:16)+data.length*8<=cap*8)break}if(ver>10)return null;
  const cap=Math.floor(raw(ver)/8)-ECC[ver]*NB[ver],bits=[],put=(v,n)=>{for(let i=n-1;i>=0;i--)bits.push(v>>>i&1)};
  put(4,4);put(data.length,ver<10?8:16);data.forEach(b=>put(b,8));put(0,Math.min(4,cap*8-bits.length));while(bits.length%8)bits.push(0);
  const cw=[];for(let i=0;i<bits.length;i+=8)cw.push(parseInt(bits.slice(i,i+8).join(''),2));for(let p=0xEC;cw.length<cap;p^=0xEC^0x11)cw.push(p);
  const mul=(x,y)=>{let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11D);z^=((y>>>i)&1)*x}return z&255};
  const deg=ECC[ver],div=Array(deg).fill(0);div[deg-1]=1;let root=1;for(let i=0;i<deg;i++){for(let j=0;j<deg;j++){div[j]=mul(div[j],root);if(j+1<deg)div[j]^=div[j+1]}root=mul(root,2)}
  const rem=d=>{const r=Array(deg).fill(0);for(const b of d){const f=b^r.shift();r.push(0);div.forEach((c,i)=>r[i]^=mul(c,f))}return r};
  const nb=NB[ver],rc=Math.floor(raw(ver)/8),ns=nb-rc%nb,sl=Math.floor(rc/nb),blocks=[];
  for(let i=0,k=0;i<nb;i++){const d=cw.slice(k,k+sl-deg+(i<ns?0:1));k+=d.length;const e=rem(d);if(i<ns)d.push(0);blocks.push(d.concat(e))}
  const all=[];for(let i=0;i<blocks[0].length;i++)blocks.forEach((b,j)=>{if(i!==sl-deg||j>=ns)all.push(b[i])});
  const n=ver*4+17,M=Array.from({length:n},()=>Array(n).fill(false)),F=Array.from({length:n},()=>Array(n).fill(false)),set=(x,y,v)=>{M[y][x]=v;F[y][x]=true};
  for(let i=0;i<n;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
  const finder=(x,y)=>{for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const d=Math.max(Math.abs(dx),Math.abs(dy)),X=x+dx,Y=y+dy;if(X>=0&&X<n&&Y>=0&&Y<n)set(X,Y,d!==2&&d!==4)}};
  finder(3,3);finder(n-4,3);finder(3,n-4);
  if(ver>1){const na=Math.floor(ver/7)+2,step=Math.ceil((ver*4+4)/(na*2-2))*2,pos=[6];for(let p=n-7;pos.length<na;p-=step)pos.splice(1,0,p);
   for(let i=0;i<na;i++)for(let j=0;j<na;j++){if((!i&&!j)||(!i&&j===na-1)||(i===na-1&&!j))continue;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(pos[i]+dx,pos[j]+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1)}}
  const fmt=mask=>{const d=(0<<3)|mask;let r=d;for(let i=0;i<10;i++)r=(r<<1)^((r>>>9)*0x537);const b=((d<<10)|r)^0x5412,g=i=>(b>>>i&1)===1;
   for(let i=0;i<=5;i++)set(8,i,g(i));set(8,7,g(6));set(8,8,g(7));set(7,8,g(8));for(let i=9;i<15;i++)set(14-i,8,g(i));
   for(let i=0;i<8;i++)set(n-1-i,8,g(i));for(let i=8;i<15;i++)set(8,n-15+i,g(i));set(8,n-8,true)};
  fmt(0);
  if(ver>=7){let r=ver;for(let i=0;i<12;i++)r=(r<<1)^((r>>>11)*0x1F25);const b=ver<<12|r;for(let i=0;i<18;i++){const v=(b>>>i&1)===1,a=n-11+i%3,c=Math.floor(i/3);set(a,c,v);set(c,a,v)}}
  let i=0;for(let right=n-1;right>=1;right-=2){if(right===6)right=5;for(let vert=0;vert<n;vert++)for(let j=0;j<2;j++){const x=right-j,up=((right+1)&2)===0,y=up?n-1-vert:vert;
   if(!F[y][x]&&i<all.length*8){M[y][x]=(all[i>>>3]>>>(7-(i&7))&1)===1;i++}}}
  const MASK=[(x,y)=>(x+y)%2===0,(x,y)=>y%2===0,(x,y)=>x%3===0,(x,y)=>(x+y)%3===0,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2===0,(x,y)=>x*y%2+x*y%3===0,(x,y)=>(x*y%2+x*y%3)%2===0,(x,y)=>((x+y)%2+x*y%3)%2===0];
  const apply=k=>{for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(!F[y][x]&&MASK[k](x,y))M[y][x]=!M[y][x]};
  const score=()=>{let s=0,dark=0;for(let y=0;y<n;y++){let rx=1,ry=1;for(let x=0;x<n;x++){if(M[y][x])dark++;
     if(x){if(M[y][x]===M[y][x-1]){rx++;if(rx===5)s+=3;else if(rx>5)s++}else rx=1;if(M[x][y]===M[x-1][y]){ry++;if(ry===5)s+=3;else if(ry>5)s++}else ry=1}
     if(x&&y&&M[y][x]===M[y][x-1]&&M[y][x]===M[y-1][x]&&M[y][x]===M[y-1][x-1])s+=3}}
   return s+Math.floor(Math.abs(dark*20-n*n*10)/(n*n))*10};
  let best=0,bs=Infinity;for(let k=0;k<8;k++){apply(k);fmt(k);const s=score();if(s<bs){bs=s;best=k}apply(k)}
  apply(best);fmt(best);return M}
 function drawQR(cv,text){const M=qr(text);if(!cv||!M)return;const n=M.length,q=2;cv.width=cv.height=n+q*2;const c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,cv.width,cv.height);c.fillStyle='#000';
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(M[y][x])c.fillRect(x+q,y+q,1,1)}
 // ?join=CODE: switch to ONLINE and fill in the code
 const jm=/[?&]join=([A-Za-z0-9]{4,6})/.exec(location.search);
 if(jm)setTimeout(()=>{setOnline(true);$('joinCode').value=jm[1].toUpperCase();setStatus('Invite for lobby '+jm[1].toUpperCase()+'. Type your name and press JOIN.');($('nick').value?$('joinBtn'):$('nick')).focus()},0);
 // ---------- main menu: couch 2P (bot difficulty lives in RULES' #ruleDiff) ----------
 const couch=document.createElement('div');couch.className='field socField';
 couch.innerHTML='<span class="lab">Couch</span><div id="couchSeg" class="seg" role="group" aria-label="Local players"><button data-c="0">1P</button><button data-c="1">2P</button></div><span class="cap" id="couchTip" style="letter-spacing:.08em">P2 · arrows</span>';
 const anchor=$('seats')?.closest('.field');if(anchor)anchor.after(couch);else $('go').before(couch);
 couch.onclick=e=>{const b=e.target.closest('button');if(!b)return;INP.couch=b.dataset.c==='1';saveINP();syncMenu()};
 function syncMenu(){[...$('couchSeg').children].forEach(b=>b.classList.toggle('on',(b.dataset.c==='1')===!!INP.couch));couch.hidden=onlineMode;$('couchTip').hidden=!INP.couch}
 syncMenu();
 // ---------- settings: input feel (appended under Settings > Controls) ----------
 const seg=(k,vals,lab,sub)=>'<div class="ir"><span>'+lab+(sub?'<small>'+sub+'</small>':'')+'</span><div class="seg" data-k="'+k+'">'+vals.map(([v,t])=>'<button data-v="'+JSON.stringify(v).replace(/"/g,'&quot;')+'" class="'+(INP[k]===v?'on':'')+'">'+t+'</button>').join('')+'</div></div>';
 function inpHTML(){return '<h3>INPUT FEEL</h3>'+
  seg('assist',[[0,'OFF'],[1,'LOW'],[2,'MED'],[3,'HIGH']],'Aim assist','Gently pulls the aim toward the nearest goal')+
  seg('lock',[[false,'OFF'],[true,'ON']],'Mouse lock','Lock the cursor in matches, Esc releases')+
  '<div class="ir"><span>Mouse smoothing<small>0 = raw, higher = softer</small></span><span><input type="range" id="inpSm" data-k="smooth" data-m="100" min="0" max="95" step="5" value="'+Math.round(INP.smooth*100)+'" aria-label="Mouse smoothing"> <output>'+Math.round(INP.smooth*100)+'%</output></span></div>'+
  '<div class="ir"><span>Locked mouse speed<small>Paddle speed while the mouse is locked</small></span><span><input type="range" id="inpSe" data-k="sens" data-m="100" min="30" max="300" step="10" value="'+Math.round(INP.sens*100)+'" aria-label="Locked mouse speed"> <output>'+Math.round(INP.sens*100)+'%</output></span></div>'+
  seg('toggle',[[false,'HOLD'],[true,'TOGGLE']],'Magnet button','Toggle: press once to pull, again to let go')+
  seg('rumble',[[0,'OFF'],[1,'LOW'],[2,'FULL']],'Rumble / vibration','Controller rumble and phone vibration')+
  '<div class="ir"><span>Stick dead zone<small>Ignore small stick drift</small></span><span><input type="range" id="inpDz" min="5" max="40" step="1" value="'+Math.round(INP.dz*100)+'" aria-label="Stick dead zone"> <output id="inpDzO">'+Math.round(INP.dz*100)+'%</output></span></div>'+
  seg('dash',[[false,'OFF'],[true,'ON']],'Double-tap dash','Tap left or right twice for a short boost')+
  seg('buffer',[[false,'OFF'],[true,'ON']],'Fire buffer','A Fire pressed during cooldown fires when the magnet engages')+
  seg('touch',[['stick','STICK'],['follow','FOLLOW']],'Touch movement','Thumb stick, or the paddle follows your finger')+
  seg('left',[[false,'RIGHT'],[true,'LEFT']],'Touch buttons hand','Left-handed puts the buttons on the left')+
  seg('muteEmo',[[false,'SHOW'],[true,'MUTE']],'Emotes from others','')}
 const pane=$('ctlPane'),ensure=()=>{if(!pane.querySelector('#inpBox')){const d=document.createElement('div');d.id='inpBox';d.innerHTML=inpHTML();pane.appendChild(d)}};
 new MutationObserver(ensure).observe(pane,{childList:true});ensure();
 pane.addEventListener('click',e=>{const b=e.target.closest('#inpBox .seg button');if(!b)return;const k=b.parentNode.dataset.k;INP[k]=JSON.parse(b.dataset.v);saveINP();
  if(k==='toggle')magLatch=false;touchLayout();syncBar();$('inpBox').innerHTML=inpHTML()});
 pane.addEventListener('input',e=>{const t=e.target;if(t.dataset.k&&t.dataset.m){INP[t.dataset.k]=t.value/t.dataset.m;saveINP();t.nextElementSibling.value=t.value+'%';return}if(t.id!=='inpDz')return;INP.dz=e.target.value/100;saveINP();$('inpDzO').value=e.target.value+'%'});
 // ---------- per-frame (from input) ----------
 function tick(){
  syncBar();
  if(Net.role==='client'&&now()-(tick.pg||0)>2000){tick.pg=now();lastPg=Math.round(now()%1e6);pgT=now();netSet({pg:lastPg})}}
 setInterval(()=>{if(Net.role==='client'&&!playing&&now()-(tick.pg||0)>2000){tick.pg=now();lastPg=Math.round(now()%1e6);pgT=now();netSet({pg:lastPg,tok})}if(Net.role==='client'&&Net.mine.tok!==tok)netSet({tok});syncBar()},500);
 return {icon:iconSVG,emote,say,tick,hostGate,toggleBar(){barOpen=!barOpen;barT=now();syncBar()},
  // one button is enough: every press steps to the next emote, let it rest and it is sent (1-8 and clicks still work)
  stepEmote(){if(!playing||Net.spec)return;const n=bar.children.length;stepI=barOpen&&stepI>=0?(stepI+1)%n:0;barOpen=true;barT=now();syncBar();[...bar.children].forEach((b,i)=>b.classList.toggle('sel',i===stepI));clearTimeout(stepT);stepT=setTimeout(()=>{const i=stepI;stepI=-1;[...bar.children].forEach(b=>b.classList.remove('sel'));if(barOpen&&i>=0){barOpen=false;syncBar();emote(i)}},1100)},ev(e){botEv(e)},qr,relink,derive,get rtt(){return rtt},opt,PHRASES,EMO,specIds}
})();
