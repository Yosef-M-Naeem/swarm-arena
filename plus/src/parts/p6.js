
// =====================================================================================
// Online play (optional). The host's browser runs the real game; guests share inputs and
// draw the host's snapshots. Everything travels as shared *state* (like presence), so it
// runs on two links: PeerJS/WebRTC (browser to browser over the internet) or
// BroadcastChannel (?net=local, tabs of one browser, for testing).
// =====================================================================================
const C0=[...C],N0=[...names],MK=Object.keys(newMods()),INV_KIND={b:'bomb',f:'freeze',w:'wide'};
const Net={role:null,code:'',seat:null,link:null,myId:null,mine:{},humans:{},assign:{},refuse:{},nicks:{},lastIn:{},offers:{},offerLv:{},
 epN:0,ep:0,recent:[],evSeq:0,acc:0,sendAcc:0,k:0,lastK:-1,lastSeq:-1,fireN:0,bombN:0,shownLv:0,hostSeen:false,joinT:0,hostGoneT:0,lastLob:'',lastM:null,modsLv:-1,via:''};
Net.q={ping:null,loss:0,rate:0,level:0}; // link quality for the HUD (guests): ms, 0..1 lost, snapshots a second, 0 none .. 4 very good
// both sides must play by the same tables; an old saved page next to a new app is told so instead of breaking
const NETV='11.'+[MK,CARDS.map(c=>c[0]),Object.keys(BALL_TYPES),Object.keys(PICKUPS)].join().split('').reduce((h,c)=>h*33+c.charCodeAt(0)|0,5381).toString(36),NETV_TXT='You and the host have different game versions. Both close the game and open it again, then retry.';
let onlineMode=false;
const PUBLIC_URL='yosef-m-naeem.github.io/swarm-arena';
const ALPH='ABCDEFGHJKMNPQRSTUVWXYZ23456789',mkCode=()=>Array.from({length:5},()=>ALPH[Math.floor(Math.random()*ALPH.length)]).join('');
const PEER_PREFIX='swarm-arena-plus3-',LOCAL=/[?&]net=local/.test(location.search),r1=v=>Math.round(v*10)/10||0,r3=v=>Math.round(v*1000)/1000||0;
// Connection helpers. STUN finds a direct route; TURN relays when a network blocks direct links. For the most reliable play put your own TURN
// server (Cloudflare, Metered, coturn ...) in ICE_EXTRA, e.g. {urls:'turn:host:3478',username:'u',credential:'p'}. It is public in the page.
const ICE_EXTRA=[],ICE=[...ICE_EXTRA,{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302','stun:stun.cloudflare.com:3478','stun:stun.nextcloud.com:443']},{urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478'],username:'peerjs',credential:'peerjsp'}];
const PEER_LOCAL=/[?&]peer=(\d+)/.exec(location.search)?.[1],PEER_OPT={debug:0,config:{iceServers:PEER_LOCAL?[]:ICE},...(PEER_LOCAL?{host:'localhost',port:+PEER_LOCAL,path:'/'}:{})}; // ?peer=9000: broker on this computer, for testing
function loadPeer(){
 if(window.Peer)return Promise.resolve();
 return new Promise((ok,no)=>{const urls=['peerjs.min.js','https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js','https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'];
  const tryN=i=>{if(i>=urls.length)return no(new Error('Could not load the networking library. Check your internet connection.'));const s=document.createElement('script');s.src=urls[i];s.onload=()=>ok();s.onerror=()=>{s.remove();tryN(i+1)};document.head.appendChild(s)};tryN(0)})
}
// Each link: set(patch) merges into MY shared state; onPeers(list of {id, me, st}) reports everyone's.
const Links={
 local(code,onPeers){
  const bc=new BroadcastChannel('swarm-'+code),id=Math.random().toString(36).slice(2,10),peers=new Map(),mine={};let dirty=false;
  const emit=()=>onPeers([{id,me:true,st:mine},...[...peers].map(([k,v])=>({id:k,me:false,st:v.st}))]);
  const post=()=>bc.postMessage({id,st:mine});
  bc.onmessage=({data:m})=>{if(m.bye){peers.delete(m.id);emit();return}const fresh=!peers.has(m.id);peers.set(m.id,{st:m.st,t:Date.now()});if(fresh)post();emit()};
  const hb=setInterval(()=>{post();const now=Date.now();let ch=false;for(const [k,v] of peers)if(now-v.t>4000){peers.delete(k);ch=true}if(ch)emit()},1000);
  Net.via='local';
  return {set(p){for(const k in p){if(p[k]===null)delete mine[k];else mine[k]=p[k]}if(!dirty){dirty=true;queueMicrotask(()=>{dirty=false;post();emit()})}},close(){clearInterval(hb);bc.postMessage({id,bye:1});bc.close()}}
 },
 async peer(code,asHost,onPeers){
  await loadPeer();
  // Two channels per player. Slow lane (reliable): only what changed (lobby, cards, upgrades). Fast lane (unordered, no resends): positions and inputs,
  // so one lost packet never holds up the newer ones behind it.
  const mine={},others=new Map(),conns=new Set(),FAST=asHost?{s:1,E:1}:{i:1};let qn=0,ql=0,me='me',patch=null,fq=null,fn=0,queued=false,closed=false;
  const emit=()=>onPeers([{id:me,me:true,st:mine},...[...others].map(([k,v])=>({id:k,me:false,st:v}))]);
  const take=(conn,d)=>{if(!d)return;conn.seen=Date.now();
   if(d.st){others.set(conn.peer,{...d.st});conn.fn=-1}
   else{const o=others.get(conn.peer);if(!o)return;
    if(d.p){for(const k in d.p)if(d.p[k]===null)delete o[k];else o[k]=d.p[k]}
    else if(d.q){if(!(d.n>conn.fn)||(d.e!=null&&d.e!==o.ep))return;if(!asHost&&conn.fn>=0){qn++;ql+=Math.min(30,d.n-conn.fn-1)}conn.fn=d.n;Object.assign(o,d.q)}
    else return}
   emit()};
  const wire=conn=>{conns.add(conn);conn.seen=Date.now();conn.fn=-1;conn.on('data',d=>take(conn,d));
   conn.bye=()=>{if(!conns.delete(conn))return;if(![...conns].some(c=>c.peer===conn.peer))others.delete(conn.peer);emit()};conn.on('close',conn.bye);conn.on('error',conn.bye);
   conn.on('open',()=>{conn.send({st:mine});try{const ch=conn.peerConnection.createDataChannel('fast',{negotiated:true,id:90,ordered:false,maxRetransmits:0});ch.onmessage=m=>{try{take(conn,JSON.parse(m.data))}catch(e){console.warn('net',e)}};conn.fast=ch}catch{}})};
  const flush=()=>{queued=false;const p=patch,q=fq;patch=fq=null;
   for(const c of conns)if(c.open&&p)c.send({p});
   if(q){const msg={n:++fn,q};if(asHost)msg.e=mine.ep;const txt=JSON.stringify(msg);
    for(const c of conns){if(!c.open)continue;const f=c.fast;if(f&&f.readyState==='open'){if(f.bufferedAmount<48000)try{f.send(txt)}catch{}}else if(!((c.dataChannel?.bufferedAmount||0)>48000))c.send(msg)}}
   if(p)emit()};
  const hb=setInterval(()=>{const now=Date.now();if(!asHost){const p=typeof SOC!=='undefined'?SOC.rtt:null,l=qn?ql/(qn+ql):0;Net.q={ping:p==null?null:Math.round(p),loss:l,rate:qn/2,level:p==null?0:Math.max(1,(p<60?4:p<120?3:p<220?2:1)-(l>.08?1:0))};qn=ql=0}for(const c of [...conns]){if(c.open)c.send({hb:1});if(now-c.seen>(c.open?9000:25000)){try{c.close()}catch{}c.bye()}}},2000);
  const peer=await new Promise((ok,no)=>{const p=asHost?new Peer(PEER_PREFIX+code,PEER_OPT):new Peer(PEER_OPT);
   p.on('disconnected',()=>setTimeout(()=>{if(!closed&&!p.destroyed)try{p.reconnect()}catch{}},1500)); // lobby service dropped us: running matches do not need it, new players do
   p.on('open',id=>{me=id;ok(p)});p.on('error',e=>no(new Error(e.type==='unavailable-id'?'That code is taken, try again.':'Network error ('+(e.type||e.message)+').')))});
  if(asHost)peer.on('connection',wire);
  else{const conn=peer.connect(PEER_PREFIX+code,{serialization:'json',reliable:true});wire(conn);
   await new Promise((ok,no)=>{const t=setTimeout(()=>no(new Error('Could not reach that lobby. Check the code; some strict networks block direct connections.')),15000);
    conn.on('open',()=>{clearTimeout(t);ok()});peer.on('error',e=>{clearTimeout(t);no(new Error(e.type==='peer-unavailable'?'No lobby found with that code.':'Connection failed ('+e.type+').'))})})}
  Net.via='peer';
  return {set(p){for(const k in p){if(p[k]===null)delete mine[k];else mine[k]=p[k]}for(const k in p)if(FAST[k]&&p[k]!==null)(fq??={})[k]=p[k];else(patch??={})[k]=p[k];if(!queued){queued=true;queueMicrotask(flush)}},close(){closed=true;clearInterval(hb);flush();peer.destroy()}}
 }};

// Every player sees their own goal at the bottom: guests rotate the world and their colour/name tables.
function applyIdentity(){
 const N=room.N,my=Net.role==='client'?(Net.seat||0):0,nm=[...N0],before=C.join()+names.join();
 if(Net.role)for(const [s,n] of Object.entries(Net.humans))nm[s]=n;
 nm[my]=N0[0];
 const sh=Array.from({length:N},(_,i)=>SHIP.of(i)).join(),shW=applyIdentity.sh!==sh;applyIdentity.sh=sh;
 fillColours();for(let i=0;i<8;i++){C[i]=i<N?C0[colPick.col[(i+my)%N]??(i+my)%N]:C0[i];names[i]=i<N?nm[(i+my)%N]:nm[i]}
 if(C.join()+names.join()!==before||shW){sceneKey='';ensureView()}
}
// Lobby colours, first come first served (seat -> index into C0). Bots get what is left.
const colPick={want:{},col:[],mine:null};try{const v=localStorage.swarmCol;if(v!=null&&v!=='')colPick.mine=+v;if(colPick.mine>=0)colPick.want[0]=colPick.mine}catch{}
function fillColours(){const N=room.N,used=new Set(),col=Array(N).fill(null);
 for(const [s,i] of Object.entries(colPick.want))if(+s<N&&i>=0&&i<8&&!used.has(i)){col[+s]=i;used.add(i)}
 for(let s=0;s<N;s++)if(col[s]==null){let i=s;if(used.has(i))i=[...Array(8).keys()].find(j=>!used.has(j));col[s]=i;used.add(i)}
 colPick.col=col;room.col=col;return col}
function colourTaken(i,seat){return Object.entries(colPick.want).some(([s,j])=>j===i&&+s!==seat)}
function pickColour(seat,i){i=+i;if(!(i>=0&&i<8))return false;
 if(Net.role==='client'){colPick.mine=i;try{localStorage.swarmCol=i}catch{}netSet({cp:i});return true}
 if(colourTaken(i,seat))return false;colPick.want[seat]=i;if(seat===0){colPick.mine=i;try{localStorage.swarmCol=i}catch{}}fillColours();if(Net.role==='host')netLobby();else applyIdentity();return true}
const setStatus=t=>$('netStatus').textContent=t;
const cleanNick=t=>String(t||'').toUpperCase().replace(/[^A-Z0-9 _-]/g,'').slice(0,8)||'PLAYER';
const myNick=()=>cleanNick($('nick').value.trim());
const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
function renderLobby(){
 const go=$('go').firstElementChild,box=$('lobby');
 if(!playing&&room.ph!=='over')$('mode').textContent=(onlineMode?'ONLINE':'SOLO')+'  /  '+count+' SEATS  /  '+RULES.modeInfo().name.toUpperCase();
 if(!playing&&rulesResult&&clock-rulesResult.at<8){if(rulesResult.team!=null)$('mode').textContent=rulesResult.team?'TEAM VICTORY':'TEAM DEFEATED';else if(rulesResult.m==='king')$('mode').textContent=room.win===0?'CROWNED':'DETHRONED';else if(rulesResult.m==='survival')$('mode').textContent='SURVIVED '+mmss(rulesResult.time);$('desc').textContent=rulesResultText()}else if(!playing&&typeof rulesMenuSync==='function')rulesMenuSync();
 $('seats').classList.toggle('locked',Net.role==='client');$('realm').disabled=Net.role==='client';
 $('netForm').hidden=!!Net.role;$('netLeave').hidden=!Net.role;
 if(!onlineMode){box.innerHTML='';$('go').disabled=false;if(go.textContent!=='PLAY AGAIN')go.textContent='PLAY SWARM';return}
 if(!Net.role){box.innerHTML='';$('go').disabled=true;go.textContent='HOST OR JOIN';return}
 const seats=Object.keys(Net.humans).map(Number).sort((a,b)=>a-b);
 box.innerHTML='<div class="row">LOBBY&nbsp;<b class="code">'+esc(Net.code)+'</b>&nbsp;<button id="copyCode">COPY</button></div><div>'+seats.map(s=>'<span class="pl" style="color:'+C0[colPick.col[s]??s]+'">■ '+esc(Net.humans[s])+(s===0?' (HOST)':'')+'</span>').join('')+'</div>';
 $('copyCode').onclick=()=>{navigator.clipboard?.writeText(Net.code).then(()=>$('copyCode').textContent='COPIED',()=>{})};
 $('go').disabled=Net.role==='client';
 go.textContent=Net.role==='client'?'WAITING FOR HOST':'START · '+seats.length+' PLAYER'+(seats.length>1?'S':'');
}
function setOnline(on){
 if(playing)return;onlineMode=on;$('soloTab').classList.toggle('on',!on);$('onlineTab').classList.toggle('on',on);$('netPanel').hidden=!on;
 document.querySelector('main').classList.toggle('net',on);if(!on)netLeave();renderLobby()
}
function netSet(p){for(const k in p){if(p[k]===null)delete Net.mine[k];else Net.mine[k]=p[k]}Net.link?.set(p)}
function netLeave(){
 try{Net.link?.close()}catch{}
 RULES.remote=null;
 clearTimeout(Net.joinT);clearTimeout(Net.hostGoneT);
 Object.assign(Net,{role:null,link:null,code:'',seat:null,mine:{},humans:{},assign:{},refuse:{},nicks:{},hostSeen:false,lastLob:'',hostGoneT:0,cam:null});FPV.seg();
 colPick.want=colPick.mine!=null?{0:colPick.mine}:{};
 room.seats=room.seats.map(()=>null);applyIdentity();renderLobby()
}
async function netOpen(asHost,forced,again){ // forced: lobby code chosen by host migration (social.js); again: second try of a join that got no answer
 ac??=new AudioContext();
 const code=forced||(asHost?mkCode():$('joinCode').value.trim().toUpperCase().replace(/[^A-Z0-9]/g,''));
 if(!asHost&&code.length<4){setStatus('Type the lobby code first.');return}
 netLeave();setStatus(asHost?'Opening lobby…':'Connecting to '+code+'…');
 Object.assign(Net,{role:asHost?'host':'client',code,seat:asHost?0:null,humans:asHost?{0:myNick()}:{},ep:0,lastK:-1,lastSeq:-1,shownLv:0,lastM:null});
 renderLobby();
 let link=null;
 try{if(!LOCAL&&typeof RTCPeerConnection==='undefined')throw new Error('This page blocks direct connections. Play online at '+PUBLIC_URL);
  link=LOCAL?Links.local(code,netPeers):(await Links.peer(code,asHost,netPeers))}
 catch(e){if(!LOCAL&&location.hostname.indexOf('github.io')<0&&!/at /.test(e.message||''))e=new Error((e.message||e)+' If it keeps failing, play at '+PUBLIC_URL);if(Net.code===code){Net.role=null;Net.code='';Net.humans={};renderLobby()}setStatus(e.message||String(e));return}
 if(Net.code!==code){link.close();return}
 Net.link=link;
 if(asHost){netSet({h:1,v:NETV,nick:myNick()});netLobby();setStatus('Share the code. Friends pick ONLINE, type it and press JOIN.')}
 else{netSet({g:1,v:NETV,nick:myNick(),cp:colPick.mine,shp:SHIP.mine(),ld:LOADOUT.net()});Net.joinT=setTimeout(()=>{if(Net.role==='client'&&Net.seat==null){const seen=Net.hostSeen;if(!again&&!forced)return netOpen(false,code,1);netLeave();setStatus(seen?'The lobby did not answer. Press JOIN again.':'No lobby found with code '+code+'.')}},again||forced?10000:5000)}
 renderLobby()
}
function netPeers(list){
 if(!Net.role)return;
 const me=list.find(p=>p.me);if(me)Net.myId=me.id;
 if(Net.role==='host')hostPeers(list);else guestPeers(list);
}

// ---------- host ----------
const takenSeats=()=>Object.values(Net.assign);
function seatOrder(){const N=room.N;return [...Array(N).keys()].filter(i=>i&&!(count===2&&i%2)).sort((a,b)=>Math.abs(a-N/2)-Math.abs(b-N/2))}
function netLobby(){
 Net.ships=Object.fromEntries(Object.entries(Net.assign).map(([id,s])=>[s,Net.shipBy?.[id]||'classic']));
 Net.humans={0:myNick()};for(const [id,s] of Object.entries(Net.assign))Net.humans[s]=Net.nicks[id]||'P'+(s+1);
 netSet({lob:{cam:FPV.want()?FPV.mode():'fixed',n:count,th:themeKey(),hu:Object.entries(Net.humans).map(([s,n])=>[+s,n]),co:Object.entries(colPick.want).map(([s,i])=>[+s,i]),sh:[[0,SHIP.mine()],...Object.entries(Net.assign).map(([id,s])=>[s,Net.shipBy?.[id]||'classic'])],ru:RULES.pack(),as:Object.entries(Net.assign),no:Object.entries(Net.refuse)}});
 applyIdentity();renderLobby()
}
function netReseat(){
 const free=seatOrder(),ids=Object.keys(Net.assign);Net.assign={};
 for(const id of ids){const s=free.shift();if(s==null)Net.refuse[id]='Not enough seats in this arena size.';else Net.assign[id]=s}
 netLobby()
}
function hostPeers(list){
 const guests=list.filter(p=>!p.me&&p.st&&p.st.g),ids=new Set(guests.map(p=>p.id));let changed=false;
 for(const [id,s] of Object.entries(Net.assign))if(!ids.has(id)){
  delete Net.assign[id];delete colPick.want[s];changed=true;
  if(playing&&room.seats[s]){room.seats[s]=null;room.gate.delete(s);note=(Net.nicks[id]||'PLAYER')+' LEFT';until=clock+2}}
 for(const id of Object.keys(Net.refuse))if(!ids.has(id)){delete Net.refuse[id];changed=true}
 for(const g of guests){
  const nick=cleanNick(g.st.nick);
  if(Net.nicks[g.id]!==nick){Net.nicks[g.id]=nick;changed=true}
  if(!playing&&SHIP.valid(g.st.shp)&&(Net.shipBy??={})[g.id]!==g.st.shp){Net.shipBy[g.id]=g.st.shp;changed=true}
  if(g.st.v!==NETV&&!Net.refuse[g.id]){Net.refuse[g.id]=NETV_TXT;delete Net.assign[g.id];changed=true}
  let s=Net.assign[g.id];
  if(s==null&&!Net.refuse[g.id]){
   changed=true;
   if(playing)Net.refuse[g.id]='That match has already started. Ask the host to start a new one.';
   else{const free=seatOrder().find(i=>!takenSeats().includes(i));if(free==null)Net.refuse[g.id]='That lobby is full.';else{Net.assign[g.id]=s=free;sound(600,.15,900);setStatus(nick+' joined.')}}}
  if(s!=null&&!playing&&g.st.cp!=null&&colPick.want[s]!==+g.st.cp&&!colourTaken(+g.st.cp,s)){colPick.want[s]=+g.st.cp;changed=true}
  if(s!=null)LOADOUT.guest(s,g.st.ld);
  if(s!=null&&playing&&room.seats[s])hostInput(s,g.st);
 }
 if(changed)netLobby();
}
function hostInput(s,st){
 const p=room.P[s],i=st.i;
 if(i&&typeof i==='object'){const L=Net.lastIn[s];
  const lim=padLim(p);p.tu=Math.max(-1,Math.min(1,(+i.u||0)/lim));p.pull=!!i.p;p.alt=!!i.a;p.aim=Math.max(-1,Math.min(1,+i.aim||0));p.fast=!!i.fa;
  if(!L)Net.lastIn[s]={f:i.f,b:i.b,U:i.U|0,I:i.I?.[0]|0,T:i.T?.[0]|0};else{if((i.T?.[0]|0)!==(L.T|0)){L.T=i.T?.[0]|0;if(L.T)p.tacQ=p.tack==='dash'?{u:+i.T[1]||0}:{}}if(i.f!==L.f){L.f=i.f;p.fire=true}if(i.b!==L.b){L.b=i.b;fireFor(s)}if((i.U|0)!==(L.U|0)){L.U=i.U|0;p.ultQ=true}if((i.I?.[0]|0)!==(L.I|0)){L.I=i.I?.[0]|0;if(L.I)Engine.useItem(room,s,String(i.I[1]))}}}
 const pk=st.pk,o=Net.offers[s];
 if(Array.isArray(pk)&&o&&pk[0]===room.lv&&room.gate.has(s)&&o[pk[1]]!=null){
  grant(p,o[pk[1]]);delete Net.offers[s];room.gate.delete(s);if(!room.gate.size)room.timer=1.3;netDrafts();netMods()}
}
function netDrafts(){netSet({dr:[room.lv,Object.entries(Net.offers).map(([s,o])=>[+s,o])]})}
function netMods(){const M=room.P.map(p=>[MK.map(k=>r3(+p.m[k]||0)),[...p.taken]]),k=JSON.stringify(M);if(Net.mine.M&&k===Net.modKey)return;Net.modKey=k;netSet({M})}
function netStart(){
 for(const s of takenSeats())room.seats[s]={remote:1};
 Net.lastIn={};Net.offers={};Net.offerLv={};Net.recent=[];Net.acc=1;Net.modsLv=-1;
 const cf={};for(const k of ['move','boost','speed','wave','rate','power','hold','cool','kick','pulseHold','pulsePow','pulseRad','pulseCool','rounds','bowlH','ultDur','evDur','evRate','evMax','waveMax','magRad','magCool','ballR','draftT'])cf[k]=cfg[k];
 cf.ru=RULES.pack();netSet({ep:++Net.epN,cf,dr:null,E:[],s:null,M:null});
}
function netEnd(){if(Net.role==='host')netSet({ep:0,s:null,E:[],dr:null})}
function netSnap(){
 return {k:Net.k++,lv:room.lv,ph:room.ph,tm:r1(room.timer),fu:r1(room.fuse),so:r1(room.solo),sp:room.spawned,to:room.total,wi:room.wi,wt:r1(room.spT),wn:room.waves.length,rn:room.rounds||0,bz:room.c.BOWLZ,wa:r3(room.aim?.ang||0),w:room.win??-1,dl:room.dl>0?r1(room.dl):0,
  P:room.P.map(p=>[r1(p.u),Math.round(p.vu)||0,p.lives,p.mag?1:0,p.pulse?1:0,r3(p.ch),r3(p.cd),r3(p.aim),p.guard||0,p.score,p.disabled?1:0,p.fast?1:0,r1(p.reload||0),r3(p.pc||0),r3(p.ult||0),(p.inv||[]).map(k=>k[0]).join('')]),
  B:room.balls.map(b=>[b.id,Math.round(b.x),Math.round(b.y),Math.round(b.z),Math.round(b.vx),Math.round(b.vy),b.last??-1,b.cap??-1,b.hot>0?r1(b.hot):0,b.bomb?r1(b.bomb):0,b.bolt>0?r3(b.bolt):0,b.t?BT_KEYS.indexOf(b.t)+1:0,b.cz>0?r1(b.cz):0,b.spn?r3(b.spn):0,b.brk||0]),Q:rulesSnap(room)};
}
function netPushSnap(){
 Net.recent=Net.recent.filter(x=>clock-x.t<.8).slice(-24);
 const st={s:netSnap(),E:Net.recent.map(x=>x.e)};
 while(st.E.length&&JSON.stringify(st).length>15000)st.E.shift(); // stay inside the 4 KB shared-state budget
 netSet(st);
}
function netEvent(e){Net.recent.push({t:clock,e:[Net.evSeq++,...e.map(v=>typeof v==='number'?r1(v):v)]})}
function netHostTick(dt){
 if(Net.role!=='host'||!playing)return;
 for(const s of [...room.gate])if(s&&!takenSeats().includes(s))room.gate.delete(s);
 if(room.ph==='inter'&&room.timer<=.2){let ch=false;
  for(const s of room.gate)if(s&&Net.offerLv[s]!==room.lv){Net.offerLv[s]=room.lv;const o=offerFor(room.P[s],room.lv);if(o.length)Net.offers[s]=o;else room.gate.delete(s);ch=true}
  if(ch){netDrafts();if(!room.gate.size)room.timer=1.3}}
 if(room.ph==='play'&&Net.mine.dr)netSet({dr:null});
 if(room.ph==='play'&&room.lv!==Net.modsLv){Net.modsLv=room.lv;netMods()}
 Net.modAcc=(Net.modAcc||0)+dt;if(Net.modAcc>=.5){Net.modAcc=0;netMods()} // temporary pick-up / last-stand mods
 Net.acc+=dt;if(Net.acc>=1/30){Net.acc=0;netPushSnap()}
}

// ---------- guest ----------
function guestPeers(list){
 const host=list.find(p=>!p.me&&p.st&&p.st.h);
 if(!host){
  if(Net.hostSeen&&!Net.hostGoneT)Net.hostGoneT=setTimeout(()=>{Net.hostGoneT=0;if(Net.role!=='client')return;const was=playing;netLeave();if(was)mode(false);setStatus('The host left the lobby.')},4000);
  return}
 clearTimeout(Net.hostGoneT);Net.hostGoneT=0;Net.hostSeen=true;if(Net.seat!=null)clearTimeout(Net.joinT);
 const st=host.st,lob=st.lob;if(!lob||typeof lob!=='object')return;
 const no=(lob.no||[]).find(x=>x[0]===Net.myId);if(no){netLeave();setStatus(String(no[1]).slice(0,120));return}
 if(host.st.v!==NETV){netLeave();setStatus(NETV_TXT);return}
 const key=JSON.stringify(lob);
 if(key!==Net.lastLob){Net.lastLob=key;{const m=FPV.mode();Net.cam=['first','chase'].includes(lob.cam)?lob.cam:'fixed';if(FPV.mode()!==m)FPV.fresh();FPV.seg()}RULES.remote=RULES.unpack(lob.ru);rulesMenuSync();
  const as=(lob.as||[]).find(x=>x[0]===Net.myId),seat=as?+as[1]:null;
  if(!playing){if(lob.th!==themeKey()&&PALETTES[lob.th]){$('realm').value=lob.th;sceneKey=''}if(lob.n!==count&&[2,4,6,8].includes(lob.n))selectCount(lob.n,true)}
  Net.humans=Object.fromEntries((lob.hu||[]).map(([s,n])=>[s,cleanNick(n)]));colPick.want=Object.fromEntries((lob.co||[]).filter(x=>Array.isArray(x)).map(([s,i])=>[+s,+i]));
  Net.ships=Object.fromEntries((lob.sh||[]).filter(x=>Array.isArray(x)&&SHIP.valid(x[1])).map(([s,v])=>[+s,v]));
  if(seat!==Net.seat&&seat!=null)setStatus('Joined! Waiting for the host to start…');
  if(!playing)Net.seat=seat;
  applyIdentity();ensureView();renderLobby()}
 if(st.ep&&st.ep!==Net.ep&&Net.seat!=null&&!playing){Net.ep=st.ep;startGuestMatch(st)}
 if(playing&&st.ep!==Net.ep){mode(false);$('mode').textContent='MATCH ENDED';$('desc').textContent='The host ended the match';renderLobby();return}
 if(!playing)return;
 if(Array.isArray(st.M)&&st.M!==Net.lastM){Net.lastM=st.M;const N=room.N,R=i=>(i-Net.seat+N)%N;st.M.forEach((a,i)=>{const p=room.P[R(i)];if(!p||!Array.isArray(a))return;MK.forEach((k,j)=>p.m[k]=+a[0][j]||0);p.taken=new Set(a[1])})}
 if(st.s&&st.s.k!==Net.lastK){Net.lastK=st.s.k;try{applySnap(st.s,Array.isArray(st.E)?st.E:[])}catch(e){console.warn('snapshot',e)}}
 const dr=st.dr,mineO=Array.isArray(dr)&&(dr[1]||[]).find(x=>x[0]===Net.seat);
 if(mineO&&Net.shownLv!==dr[0]&&room.ph==='inter'&&!$('draft').open){Net.shownLv=dr[0];offers=(mineO[1]||[]).filter(i=>CARDS[i]);if(offers.length)showDraft(dr[0])}
}
function startGuestMatch(st){
 const cf=st.cf||{};for(const k in cf)if(k in cfg&&isFinite(cf[k]))cfg[k]=+cf[k];
 applyIdentity();ensureView();Engine.startGame(room);rulesGuestStart(cf);room.balls=[];room.ev=[];offers=[];
 Net.lastK=-1;Net.lastSeq=Math.max(-1,...(st.E||[]).map(e=>+e[0]||0));Net.shownLv=0;Net.lastM=null;netSet({pk:null});beginMatch()
}
function applySnap(m,E){
 const N=room.N,c=room.c,my=Net.seat,R=i=>i==null||i<0?-1:(i-my+N)%N;
 if(m.bz)room.c.BOWLZ=m.bz;Object.assign(room,{rounds:m.rn||0,lv:m.lv,ph:m.ph,timer:m.tm,fuse:m.fu,solo:m.so,spawned:m.sp,total:m.to,wi:m.wi,spT:m.wt,waves:Array(m.wn).fill(0),aim:{seats:[],ang:(m.wa||0)-my*2*Math.PI/N},win:m.w<0?null:R(m.w)});if(Math.abs((m.dl||0)-(room.dl||0))>.4||!m.dl)room.dl=m.dl||0;room.dlm=cfg.draftT;
 m.P.forEach((a,i)=>{const p=room.P[R(i)],me=R(i)===0;if(!p)return;
  if(!me){if(p.nu==null||Math.abs(a[0]-p.u)>160)p.u=a[0];p.nu=a[0];p.vu=a[1];p.aim=a[7];p.fast=!!a[11]}
  p.lives=a[2];p.mag=!!a[3];p.pulse=!!a[4];p.ch=a[5];p.cd=a[6];p.guard=a[8];p.score=a[9];p.disabled=!!a[10];p.reload=a[12];p.pc=a[13]||0;p.ult=a[14]||0;p.inv=[...String(a[15]||'')].map(ch=>INV_KIND[ch]||ch)});
 const old=new Map(room.balls.map(b=>[b.id,b]));
 // The snapshot is a little old and my move needs time to reach the host: run the balls ahead by the ping, then glide to the new spot instead of jumping.
 const lead=Math.min(.14,((typeof SOC!=='undefined'&&SOC.rtt)||0)/1000);
 room.balls=m.B.map(a=>{const [x,y]=Engine.toL(c,my,a[1],a[2]),[vx,vy]=Engine.toL(c,my,a[4],a[5]),o=old.get(a[0]);
  const b={id:a[0],x,y,z:a[3],vx,vy,last:R(a[6]),cap:R(a[7]),hot:a[8],bomb:a[9],bolt:a[10],t:BT_KEYS[a[11]-1]||0,cz:a[12]||0,spn:a[13]||0,brk:a[14]?R(a[14]-1)+1:0,trail:o?.trail||[],ox:0,oy:0};
  if(!b.z&&b.cap<0)guestBall(b,lead);
  if(o&&!b.z&&!o.z){const ox=o.x-b.x,oy=o.y-b.y;if(Math.hypot(ox,oy)<150){b.ox=ox;b.oy=oy;b.x=o.x;b.y=o.y}}
  return b});
 if(m.Q)rulesApply(m.Q,my,R);
 for(const raw of E){if(!(raw[0]>Net.lastSeq))continue;Net.lastSeq=raw[0];const e=raw.slice(1),k=e[0];
  if(k==='out'||k==='use')e[1]=R(e[1]);
  if(k==='ko')e[4]=R(e[4]);
  else if(k==='wave'){if(e[3]!=null)e[3]-=my*2*Math.PI/N}
  else if(k!=='lv'&&k!=='rend'&&k!=='use'&&k!=='out'){[e[1],e[2]]=Engine.toL(c,my,e[1],e[2]);if(e[3]!=null&&k!=='clack'&&k!=='ld')e[3]=R(e[3]);if(k==='g'||k==='su'||(k==='boom'||k==='bkp'||k==='bkd')&&e[5]!=null)e[5]=R(e[5])}
  room.ev.push(e)}
 if(m.ph==='over'){$('mode').textContent=room.win===0?'VICTORY':'ELIMINATED';$('desc').textContent='Round '+room.lv+'   /   '+room.P[0].score+' points';mode(false);renderLobby()}
}
// Guest-side ball motion between snapshots; my own returns and solid walls show at once
function guestBall(b,dt){const c=room.c;for(let left=dt;left>1e-4;left-=.008){const h=Math.min(.008,left);if(Math.hypot(b.x,b.y)>=A+8)return;if(STORM.guestBall(b,h))continue;if(b.spn)Engine.curve(b,h);b.x+=b.vx*h;b.y+=b.vy*h;Engine.clear(room,b,true);WILD.bounce(room,b);
  for(let s=0;s<room.N;s++){if(room.P[s].lives>0)continue;const ly=-b.x*c.sn[s]+b.y*c.cs[s],vn=-b.vx*c.sn[s]+b.vy*c.cs[s];if(ly>c.A-10&&vn>0){b.vx+=2*vn*c.sn[s];b.vy-=2*vn*c.cs[s]}}}}
function guestPaddles(dt){for(let i=1;i<room.N;i++){const p=room.P[i];if(p.nu==null)continue;p.nu+=(p.vu||0)*dt*.6;p.u+=(p.nu-p.u)*(1-Math.exp(-dt*22))}}
function netClientTick(dt){
 const p=room.P[0],c=room.c;clock+=dt;
 const lim=padLim(p),tg=Math.max(-1,Math.min(1,p.tu))*lim,mx=(p.fast?cfg.boost:cfg.move)*c.SP*(1+p.m.speed)*magSlow(p,room.balls.filter(b=>b.cap===0).length)*(p.fx?.fz>0?.45:1),mv=LOADOUT.move(room,0,MEV.move(room,0,Engine.glide(p,tg,mx,dt),dt),dt);
 if(p.lives>0){const u0=p.u;p.u=Math.max(-lim,Math.min(lim,p.u+mv));p.vu=(p.u-u0)/Math.max(dt,1e-3);if(!mv||Math.abs(p.u)>=lim)p.v0=p.vu}
 if(p.fire){Net.fireN++;p.fire=false}
 guestPaddles(dt);STORM.guest(dt);WILD.run(room,dt);const k=1-Math.exp(-dt*13);
 for(const b of room.balls){
  if(b.z>0){b.vz=(b.vz||0)-(b.t==='mr'?520:1500)*dt;b.z=Math.max(0,b.z+b.vz*dt);b.x+=b.vx*dt;b.y+=b.vy*dt;continue}
  if(b.ox||b.oy){b.x-=b.ox*k;b.y-=b.oy*k;b.ox*=1-k;b.oy*=1-k}if(b.cz>0)b.cz-=dt;
  if(b.cap<0)guestBall(b,dt);Engine.clear(room,b);
  if(!b.trail.length||clock-b.trail.at(-1)[2]>=.01)b.trail.push([b.x,b.y,clock]);if(b.trail.length>MEV.trail(b))b.trail.shift()}
 Net.sendAcc+=dt;
 if(Net.sendAcc>=1/60){Net.sendAcc=0;netSet({i:{u:r1(p.u),p:p.pull?1:0,a:p.alt?1:0,aim:r3(p.aim),fa:p.fast?1:0,f:Net.fireN,b:Net.bombN,U:Net.ultN||0,I:Net.itemQ||0,T:Net.tacQ||0}})}
}
$('soloTab').onclick=()=>setOnline(false);$('onlineTab').onclick=()=>setOnline(true);
$('hostBtn').onclick=()=>netOpen(true);$('joinBtn').onclick=()=>netOpen(false);$('netLeave').onclick=()=>{netLeave();setStatus('Left the lobby.')};
$('joinCode').onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')netOpen(false)};$('nick').onkeydown=e=>e.stopPropagation();
$('realm').addEventListener('change',()=>{if(Net.role==='host')netLobby()});
try{$('nick').value=localStorage.swarmNick||''}catch{}$('nick').oninput=()=>{try{localStorage.swarmNick=$('nick').value}catch{}};
rulesInstall(); // RULES: overlay, events, menu (p2)
