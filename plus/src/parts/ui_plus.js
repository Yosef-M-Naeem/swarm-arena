// ===== Swarm Arena PLUS — UI layer (UI agent): profile, XP, achievements, stats, results, tutorial, codex, jukebox,
// accessibility, pause menu, kill feed, combo counter, damage numbers, what's new. Reads room.ev before events() clears it.
window.PLUS_A11Y=window.PLUS_A11Y||{text:1,hc:0,cb:0,rm:matchMedia('(prefers-reduced-motion: reduce)').matches?1:0,shake:1,toggleMag:0};
const UIP=(()=>{
 const ue=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
 const ld=(k,d)=>{try{return Object.assign(d,JSON.parse(localStorage[k]||'{}'))}catch{return d}};
 const sv=(k,v)=>{try{localStorage[k]=JSON.stringify(v)}catch{}};
 const A=window.PLUS_A11Y;ld('swarmPlusA11y',A);
 const P=ld('swarmPlusProfile',{name:'',col:'#bcff32',av:'star',title:'',skin:'',xp:0,ach:{},codex:{},seen:{},hist:[],songs:{},winDay:'',S:{}});
 const S=Object.assign({matches:0,wins:0,quits:0,rounds:0,bestRound:0,bestScore:0,bestCombo:0,saves:0,shots:0,pulses:0,dealt:0,taken:0,kos:0,time:0,
  held5:0,flawless:0,comeback:0,sd:0,duel:0,octo:0,legend:0,biomes:{},online:0,hosted:0,tut:0,phoenix:0,night:0,ko3:0,score2k:0,sniper:0,dress:0},P.S);P.S=S;
 const save=()=>sv('swarmPlusProfile',P);
 // ---------- pixel icons (8x8) ----------
 const ICONS={
  star:'...##... ...##... ######## .######. ..####.. .##..##. ##....## ........',heart:'.##..##. ######## ######## ######## .######. ..####.. ...##... ........',
  bolt:'....###. ...###.. ..###... .######. ...###.. ..###... .##..... #.......',ghost:'..####.. .######. ##.##.## ######## ######## ######## #.#..#.# ........',
  cat:'#......# ##....## ######## #.####.# ######## .######. ..#..#.. ........',robot:'...##... .######. .#.##.#. .######. ..#..#.. ######## #.####.# ..#..#..',
  alien:'..#..#.. ...##... .######. ##.##.## ######## #.####.# #.#..#.# ...##...',rocket:'...##... ..####.. ..#..#.. ..####.. ..####.. .######. ##.##.## #..##..#',
  leaf:'.....### ...##### ..###### .######. .#####.. .####... #....... ........',cactus:'...##... .#.##... .#.##.#. .####.#. ...####. ...##... ...##... ..####..',
  snow:'...##... .#.##.#. ..####.. ######## ######## ..####.. .#.##.#. ...##...',crown:'........ #..##..# ##.##.## ######## ######## .######. .######. ........',
  ship:'........ ...##... ..####.. .######. ######## ##.##.## #......# ........',trophy:'######## ######## .######. ..####.. ...##... ...##... ..####.. .######.',chart:'.......# .....#.# ...#.#.# .#.#.#.# .#.#.#.# .#.#.#.# ######## ........',
  book:'######## #..##..# #..##..# #..##..# #..##..# #..##..# ######## ...##...',note:'...##### ...##### ...#...# ...#...# .###.### ####.### ####.### .##..##.',
  question:'.######. ##....## .....##. ....##.. ...##... ........ ...##... ........',plus:'...##... ...##... ...##... ######## ######## ...##... ...##... ...##...',
  user:'..####.. ..####.. ..####.. ........ .######. ######## ######## ########',eye:'........ ..####.. .#....#. #..##..# #..##..# .#....#. ..####.. ........',
  flag:'#....... #######. #######. #######. #....... #....... #....... #.......',target:'.######. #......# #.####.# #.#..#.# #.#..#.# #.####.# #......# .######.',
  shield:'######## ######## ######## ######## .######. .######. ..####.. ...##...',clock:'..####.. .#....#. #..#...# #..#...# #..###.# #......# .#....#. ..####..',
  lock:'..####.. .#....#. .#....#. ######## ###..### ###..### ######## ........',ball:'..####.. .######. ##..#### #.###### ######## ######## .######. ..####..',
  play:'.#...... .###.... .#####.. .######. .#####.. .###.... .#...... ........',pause:'........ .##..##. .##..##. .##..##. .##..##. .##..##. .##..##. ........',
  gear:'...##... .######. .##..##. ###..### ###..### .##..##. .######. ...##...',x:'##....## ###..### .######. ..####.. ..####.. .######. ###..### ##....##',
  fire:'...#.... ..##.... ..###.#. .######. .######. ######## .######. ..####..',skull:'.######. ######## #..##..# #..##..# ######## .##..##. .######. .#.##.#.'};
 for(const k in ICONS)ICONS[k]=ICONS[k].split(' ');
 function pix(name,cls=''){const r=ICONS[name]||ICONS.star;let s='';
  r.forEach((row,y)=>{for(let x=0;x<8;x++)if(row[x]==='#'){let e=x;while(e<8&&row[e]==='#')e++;s+='<rect x="'+x+'" y="'+y+'" width="'+(e-x)+'" height="1"/>';x=e-1}});
  return '<svg class="px '+cls+'" viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true">'+s+'</svg>'}
 // ---------- levels & unlocks ----------
 const need=l=>300+(l-1)*150; // XP to go from level l to l+1
 function lvInfo(xp=P.xp){let l=1,x=xp;while(x>=need(l)){x-=need(l);l++}return {lv:l,into:x,next:need(l)}}
 const AVATARS=[['star',1],['heart',1],['bolt',1],['ball',1],['ghost',2],['cat',3],['robot',4],['alien',5],['rocket',6],['leaf',8],['cactus',10],['snow',12],['crown',15],['skull',20]];
 const COLOURS=[['#bcff32',1,'Lime'],['#f4f1e8',1,'Chalk'],['#8dffc0',1,'Mint'],['#ffbfa0',3,'Peach'],['#dcc2ff',5,'Lilac'],['#e8d6a8',7,'Sand'],['#9fd8ff',9,'Sky'],['#ffd86a',12,'Gold']];
 const skins=()=>{try{if(typeof SKINS==='undefined')return [];const o=[];
  for(const [kind,first] of [['paddle',1],['ball',2]])(SKINS[kind]||[]).forEach((s,i)=>o.push({id:kind+':'+s.id,kind,sid:s.id,name:s.name,desc:s.desc||'',lv:s.lv||(i?first+i*2:1)}));return o}catch{return []}};
 const skinOn=s=>typeof VFX!=='undefined'?VFX.opt[s.kind]===s.sid:false;
 // ---------- achievements ----------
 const CNT=()=>(typeof CARDS!=='undefined'?CARDS.length:25);
 // card discovery: CARDS agent's CODEX (localStorage.swarmPlusCodex) merged with what this file saw
 const cdx=n=>{const e=(typeof CODEX!=='undefined'&&CODEX.d[n])||[0,0];return {seen:!!(e[0]||P.seen[n]||P.codex[n]),picked:Math.max(e[1]||0,P.codex[n]||0)}};
 const seenN=()=>typeof CARDS==='undefined'?0:CARDS.filter(c=>cdx(c[0]).seen).length;
 const ACH=[
  ['first_match','First Contact','Play a match','play',()=>[S.matches,1]],['first_win','Champion','Win a match','trophy',()=>[S.wins,1]],
  ['win10','Veteran','Win 10 matches','trophy',()=>[S.wins,10]],['win50','Legend of the Bowl','Win 50 matches','crown',()=>[S.wins,50]],
  ['round5','Wave Rider','Reach round 5','ball',()=>[S.bestRound,5]],['round10','Deep Swarm','Reach round 10','ball',()=>[S.bestRound,10]],
  ['round15','Abyss Walker','Reach round 15','skull',()=>[S.bestRound,15]],['save1','Safe Hands','Return your first ball','shield',()=>[S.saves,1]],
  ['save100','The Wall','Return 100 balls','shield',()=>[S.saves,100]],['save1000','Great Wall','Return 1000 balls','shield',()=>[S.saves,1000]],
  ['dealt50','Bruiser','Deal 50 damage','fire',()=>[S.dealt,50]],['dealt500','Wrecking Ball','Deal 500 damage','fire',()=>[S.dealt,500]],
  ['ko1','Knockout','Knock out a player','skull',()=>[S.kos,1]],['ko3m','Hat Trick','Knock out 3 players in one match','skull',()=>[S.ko3,1]],
  ['combo5','Chain','Reach a 5 combo','bolt',()=>[S.bestCombo,5]],['combo10','Chain Reaction','Reach a 10 combo','bolt',()=>[S.bestCombo,10]],
  ['combo20','Unstoppable','Reach a 20 combo','bolt',()=>[S.bestCombo,20]],['hold5','Full Hands','Hold 5 balls at once','ball',()=>[S.held5,1]],
  ['flawless','Untouchable','Clear a round without losing a life','shield',()=>[S.flawless,1]],['comeback','Last Breath','Win with 1 life left','heart',()=>[S.comeback,1]],
  ['sd','Fuse Master','Win in sudden death','clock',()=>[S.sd,1]],['duel','Duelist','Win a 2-player match','target',()=>[S.duel,1]],
  ['octo','Octagon King','Win an 8-player match','crown',()=>[S.octo,1]],['legend','Golden Draw','Pick a legendary card','star',()=>[S.legend,1]],
  ['cards15','Collector','Discover 15 cards','book',()=>[seenN(),15]],['cardsAll','Completionist','Discover every card','book',()=>[seenN(),CNT()]],
  ['biomes','Globetrotter','Play in all 4 biomes','leaf',()=>[Object.keys(S.biomes).length,4]],['online','Better Together','Play an online match','user',()=>[S.online,1]],
  ['host','Host With the Most','Host an online lobby','flag',()=>[S.hosted,1]],['tut','Graduate','Finish the tutorial','question',()=>[S.tut,1]],
  ['phoenix','Rise Again','Come back with Phoenix','fire',()=>[S.phoenix,1]],['shots100','Trigger Happy','Fire 100 aimed shots','target',()=>[S.shots,100]],
  ['pulse100','Shockwave Rider','Fire 100 pulses','bolt',()=>[S.pulses,100]],['time30','Regular','Play for 30 minutes','clock',()=>[Math.floor(S.time/60),30]],
  ['lv10','Seasoned','Reach player level 10','star',()=>[lvInfo().lv,10]],['night','Night Owl','Play a match between midnight and 5 am','eye',()=>[S.night,1]],
  ['dj','DJ','Play every song in the sound test','note',()=>[Object.keys(P.songs).length,Math.max(1,songs().length)]],['dress','Fresh Look','Change your avatar, colour or skin','user',()=>[S.dress,1]],
  ['score2k','High Roller','Score 2000 points in a match','trophy',()=>[S.score2k,1]],['sniper','Sharpshooter','60% accuracy with 10+ shots in a match','target',()=>[S.sniper,1]]];
 let fresh=[];
 function checkAll(){for(const [id,n,,ic,f] of ACH){if(P.ach[id])continue;const [c,m]=f();if(c>=m){P.ach[id]=Date.now();P.xp+=50;fresh.push(id);toast(ic,'ACHIEVEMENT',n+' · +50 XP');lvCheck()}}save()}
 let lastLv=lvInfo().lv;
 function lvCheck(){const l=lvInfo().lv;if(l>lastLv){for(let k=lastLv+1;k<=l;k++){const un=[...AVATARS.filter(a=>a[1]===k).map(a=>'avatar'),...COLOURS.filter(c=>c[1]===k).map(c=>c[2]+' colour'),...skins().filter(s=>s.lv===k).map(s=>s.name+' skin')];
  toast('star','LEVEL '+k,un.length?'Unlocked: '+un.join(', '):'Keep going')}lastLv=l;chip()}}
 // ---------- toasts (aria-live, never steal focus, 4 s) ----------
 const toastBox=$('toasts');
 function toast(icon,cap,txt){const el=document.createElement('div');el.className='toast';el.innerHTML=pix(icon)+'<div><small>'+ue(cap)+'</small><b>'+ue(txt)+'</b></div>';
  toastBox.append(el);try{if(toastBox.showPopover){if(toastBox.matches(':popover-open'))toastBox.hidePopover();toastBox.showPopover()}}catch{} // popover = top layer, above open dialogs
  while(toastBox.children.length>3)toastBox.firstChild.remove();setTimeout(()=>{el.classList.add('out');setTimeout(()=>el.remove(),300)},4200)}
 // ---------- per-match tracking ----------
 let M=null,wasPlaying=false,tPrev=performance.now(),tut=null,prevCount=null;
 const newMatch=()=>{const N=room.N;M={t:0,N,biome:themeKey(),dealt:Array(N).fill(0),saves:Array(N).fill(0),taken:Array(N).fill(0),kos:Array(N).fill(0),lastHit:Array(N).fill(-1),
  shots:0,pulses:0,combo:0,comboT:0,best:0,outs:[],series:[room.P.map(p=>p.score)],lives:[room.P[0].lives],st:0,roundLives:room.P[0].lives,online:!!Net.role,mine:0,
  nums:[],feed:[],hold5:false,phoenix:0,maxRound:1,ended:false};
  S.biomes[M.biome]=(S.biomes[M.biome]||0)+1;if(Net.role)S.online++;if(new Date().getHours()<5)S.night++;feedEl.innerHTML=''};
 const feedEl=$('feed');
 function feed(html){if(!M)return;M.feed.push({html,t:performance.now()});if(M.feed.length>5)M.feed.shift();drawFeed()}
 function drawFeed(){if(!M){feedEl.innerHTML='';return}const now=performance.now();M.feed=M.feed.filter(f=>now-f.t<5000);
  feedEl.innerHTML=M.feed.map(f=>'<div style="opacity:'+Math.min(1,(5000-(now-f.t))/600).toFixed(2)+'">'+f.html+'</div>').join('')}
 const who=i=>i>=0&&names[i]?'<b style="color:'+C[i]+'">'+ue(names[i])+'</b>':'<b>BOWL</b>';
 function bump(n){M.combo+=n;M.comboT=0;M.comboPop=clock;if(M.combo>M.best)M.best=M.combo;if(M.combo>S.bestCombo){S.bestCombo=M.combo}
  if(M.combo&&M.combo%5===0)feed(who(0)+' combo ×'+M.combo)}
 function ev(){
  if(!playing||!M)return;let ch=false;
  for(const e of room.ev){const [k,x,y,s]=e;
   if(k==='h'){M.saves[s]=(M.saves[s]||0)+1;if(s===0){S.saves++;bump(1);ch=true;M.nums.push({x,y,t:clock,txt:'SAVE',col:UI.ink,small:1});if(tut)tutHit('h')}}
   else if(k==='g'){const dmg=e[4]||0,part=+e[6]||0,last=e[5],shown=dmg+(part>.4?.5:0)||(part?'1/3':1);M.taken[s]+=dmg;if(last>=0&&last!==s){M.dealt[last]+=dmg;M.lastHit[s]=last}
    M.nums.push({x,y,t:clock,txt:'-'+shown,col:last===0&&s!==0?UI.acc:C[s]||UI.ink});
    if(s===0){S.taken+=dmg;M.combo=0}else if(last===0){S.dealt+=dmg;bump(2);ch=true}
    feed(last>=0&&last!==s?who(last)+' <i>hits</i> '+who(s)+' −'+shown:who(s)+' <i>takes</i> −'+shown)}
   else if(k==='boom'&&e[4]>0&&s>=0){const n=e[4];M.taken[s]+=n;M.nums.push({x,y,t:clock,txt:'-'+n,col:C[s]||UI.ink});if(s===0){S.taken+=n;M.combo=0}feed('<b>BOMB</b> <i>hits</i> '+who(s)+' −'+n)}
   else if(k==='out'){M.outs.push(x);const by=M.lastHit[x];if(by>=0&&by!==x){M.kos[by]++;if(by===0){S.kos++;ch=true}}feed(who(x)+' <i>'+(x?'is':'are')+' out</i>'+(by>=0&&by!==x?' · '+who(by):''))}
   else if(k==='phoenix'){feed(who(s)+' <i>rises again</i>');if(s===0){S.phoenix++;ch=true}}
   else if(k==='bl'&&s===0){M.shots++;S.shots++;ch=true;if(tut)tutHit('bl')}
   else if(k==='mp'&&s===0){M.pulses++;S.pulses++;ch=true;if(tut)tutHit('mp')}
   else if(k==='lv'){M.maxRound=x;M.roundLives=room.P[0].lives;if(x>1)feed('<b>ROUND '+x+'</b>')}
   else if(k==='rend'){if(room.P[0].lives>0&&room.P[0].lives>=M.roundLives&&!room.P[0].disabled){S.flawless++;ch=true}}
  }
  if(ch)checkAll()}
 // ---------- results ----------
 function rank(){const N=room.N,act=[...Array(N).keys()].filter(i=>!room.P[i].disabled),order=[];
  if(room.win>=0)order.push(room.win);
  act.filter(i=>room.P[i].lives>0&&!order.includes(i)).sort((a,b)=>(room.P[b].lives*1e4+room.P[b].score)-(room.P[a].lives*1e4+room.P[a].score)).forEach(i=>order.push(i));
  [...M.outs].reverse().forEach(i=>{if(!order.includes(i))order.push(i)});act.forEach(i=>{if(!order.includes(i))order.push(i)});return order}
 const fmtT=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
 function over(){
  if(!M||M.ended)return;M.ended=true;
  if(tut){finishTut(true);return}
  const me=room.P[0],win=room.win===0,order=rank(),place=order.indexOf(0)+1,N=order.length,acc=M.shots+M.pulses?Math.min(100,Math.round(100*M.dealt[0]/(M.shots+M.pulses))):0;
  M.series.push(room.P.map(p=>p.score));
  S.matches++;S.rounds+=room.lv;const pb=[];
  if(room.lv>S.bestRound){if(S.matches>1)pb.push('round');S.bestRound=room.lv}if(me.score>S.bestScore){if(S.matches>1)pb.push('score');S.bestScore=me.score}
  if(win){S.wins++;if(me.lives===1)S.comeback++;if(room.fuse>0)S.sd++;if(N===2)S.duel++;if(N===8)S.octo++}
  if(M.kos[0]>=3)S.ko3++;if(me.score>=2000)S.score2k++;if(M.shots>=10&&acc>=60)S.sniper++;
  const taken=[...(me.taken||[])];taken.forEach(i=>{const c=CARDS[i];if(!c)return;P.codex[c[0]]=(P.codex[c[0]]||0)+1;if(c[2]===3)S.legend++});
  // XP
  const today=new Date().toDateString(),xp=[['Match played',60],['Rounds reached',room.lv*30],['Points',Math.min(400,Math.round(me.score/5))],['Returns',Math.min(200,M.saves[0]*2)]];
  if(win)xp.push(['Victory',250]);if(win&&P.winDay!==today){xp.push(['First win of the day',200]);P.winDay=today}
  const before=lvInfo(),gain=xp.reduce((a,b)=>a+b[1],0);P.xp+=gain;
  // MVP + spotlight
  const rate=i=>room.P[i].score+M.dealt[i]*30+M.saves[i]*3+M.kos[i]*100+(i===room.win?200:0);
  const mvp=order.slice().sort((a,b)=>rate(b)-rate(a))[0];
  const spot=[];const top=(arr,lab,why)=>{let b=-1,v=0;order.forEach(i=>{if(arr[i]>v){v=arr[i];b=i}});if(b>=0)spot.push([b,lab,why+' '+v])};
  top(M.dealt,'SNIPER','damage');top(M.saves,'THE WALL','returns');top(M.kos,'BRAWLER','knockouts');
  const hist={d:Date.now(),win,place,N,round:room.lv,score:me.score,biome:M.biome,t:Math.round(M.t),online:M.online};P.hist.unshift(hist);P.hist=P.hist.slice(0,10);
  S.bestCombo=Math.max(S.bestCombo,M.best);
  fresh=[];checkAll();lvCheck();const after=lvInfo();save();chip();
  const R={win,place,N,order,acc,xp,gain,before,after,mvp,spot,pb,ach:fresh.slice(),M,round:room.lv,score:me.score,lives:me.lives};
  setTimeout(()=>results(R),650)}
 // end screen: every player's per-match stats from p.st (engine, synced to guests)
 function charName(i){const p=room.P[i];let c='';try{if(typeof PERSONAS!=='undefined'&&p.pers!=null&&PERSONAS[p.pers])c=PERSONAS[p.pers].name||PERSONAS[p.pers][0]||''}catch{}return c}
 function statTable(order){const st=i=>room.P[i].st||{},v=(o,...k)=>{for(const x of k)if(o[x]!=null)return o[x];return 0};
  const win=room.win??-1,ord=[...order].sort((a,b)=>room.P[b].score-room.P[a].score);
  return '<h3>Match stats</h3><div class="tblWrap"><table class="ptab stab"><thead><tr><th>Player</th><th title="Knockouts">Kills</th><th title="Goals scored on others">Goals</th><th title="Goals conceded">Conceded</th><th>Power-ups</th><th>Hits</th><th>Saves</th><th>Score</th></tr></thead><tbody>'+
   ord.map(i=>{const o=st(i),cn=charName(i);return '<tr'+(i===0?' class="me"':'')+'><td><i style="background:'+C[i]+'"></i>'+(i===win?pix('crown','win')+' ':'')+ue(names[i])+(cn?'<small> · '+ue(cn)+'</small>':'')+'</td><td>'+v(o,'ko')+'</td><td>'+v(o,'gf','g')+'</td><td>'+v(o,'ga')+'</td><td>'+v(o,'pu')+'</td><td>'+v(o,'hits','h')+'</td><td>'+v(o,'saves','sv')+'</td><td><b>'+room.P[i].score+'</b></td></tr>'}).join('')+'</tbody></table></div>'+
   (()=>{const A=[['ko','Slayer','Most kills'],['gf','Sniper','Most goals'],['saves','Wall','Most saves'],['pu','Collector','Most power-ups'],['hits','Busy hands','Most hits']];
    return '<div class="awards">'+A.map(([k,t,d])=>{let b=-1,bv=0;for(const i of order){const x=v(st(i),k);if(x>bv){bv=x;b=i}}return b<0?'':'<span class="aw" title="'+d+'" style="--pc:'+C[b]+'"><small>'+t+'</small><b>'+ue(names[b])+'</b> '+bv+'</span>'}).join('')+'</div>'})()+
   (win>=0?'<p class="pb">'+pix('trophy')+' Winner: <b style="color:'+C[win]+'">'+ue(names[win])+'</b> · '+room.P[win].score+' points'+((room.rounds||cfg.rounds)?' after '+Math.min(room.lv,room.rounds||cfg.rounds)+' rounds':'')+'</p>':'')}
 // power-up legend (help + pause): VISUALS' ICONS[kind] when present, else a coloured letter tile
 function puIcon(k,d){try{if(typeof iconDraw==='function'){const c=document.createElement('canvas');c.width=c.height=32;if(iconDraw(k,c.getContext('2d'),16,16,4,1)!==false)return '<img alt="" src="'+c.toDataURL()+'">'}}catch{}try{const I=window.ICONS||(typeof ICONS_PU!=='undefined'?ICONS_PU:null),ic=I&&I[k];
   if(ic){if(typeof ic.url==='function')return '<img alt="" src="'+ic.url(32)+'">';if(typeof ic==='string'&&ic.startsWith('<svg'))return ic;if(ic.toDataURL)return '<img alt="" src="'+ic.toDataURL()+'">';
    const rows=Array.isArray(ic)?ic:typeof ic==='string'?ic.split(/[ \n|]/):null;
    if(rows){let r='';rows.forEach((row,y)=>[...row].forEach((ch,x)=>{if(ch!=='.'&&ch!==' '&&ch!=='0')r+='<rect x="'+x+'" y="'+y+'" width="1" height="1"/>'}));return '<svg viewBox="0 0 '+rows[0].length+' '+rows.length+'" shape-rendering="crispEdges" style="fill:'+(d.col||'#ece7da')+'" aria-hidden="true">'+r+'</svg>'}}}catch{}
  return '<span class="puG" style="background:'+(d.col||'#8a8ea1')+'">'+ue(d.g||k[0])+'</span>'}
 const PU_TXT={sh:'Blocks the next goal against you',wd:'Wider paddle for a while',sl:'Slows every ball near you',mb:'Splits a ball into three',fz:'Freezes rivals for a moment',hp:'Gives back one life',mg:'Stronger, longer magnet',bn:'Bonus points for your next goal',bomb:'Hold it, then launch with the Bomb button',bm:'Hold it, then launch with the Bomb button'};
 function puLegend(){let L=[];try{if(typeof PICKUPS!=='undefined')L=Object.entries(PICKUPS)}catch{}if(!L.find(e=>e[0]==='bomb'||e[0]==='bm'||/bomb/i.test(e[1].name||'')))L.push(['bomb',{name:'Bomb',g:'B',col:'#e0614f'}]);
  return '<h3>Power-ups</h3><ul class="puLeg">'+L.map(([k,d])=>'<li>'+puIcon(k,d)+'<div><b>'+ue(d.name||k)+'</b><span>'+ue(d.desc||PU_TXT[k]||'')+'</span></div></li>').join('')+'</ul>'}
 function graph(series,order){
  const w=560,h=150,pad=[8,8,18,34],n=series.length,max=Math.max(10,...series.flat());const X=i=>pad[3]+(w-pad[1]-pad[3])*(n>1?i/(n-1):0),Y=v=>h-pad[2]-(h-pad[0]-pad[2])*v/max;
  let s='<svg class="graph" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Score over time for every player">';
  for(let k=0;k<=2;k++){const v=Math.round(max*k/2),y=Y(v);s+='<line x1="'+pad[3]+'" x2="'+(w-pad[1])+'" y1="'+y+'" y2="'+y+'" class="gl"/><text x="'+(pad[3]-6)+'" y="'+(y+3)+'" text-anchor="end">'+v+'</text>'}
  s+='<text x="'+pad[3]+'" y="'+(h-4)+'">0:00</text><text x="'+(w-pad[1])+'" y="'+(h-4)+'" text-anchor="end">'+fmtT(n-1)+'</text>';
  [...order].reverse().forEach(i=>{const pts=series.map((r,j)=>X(j).toFixed(1)+','+Y(r[i]||0).toFixed(1)).join(' ');
   s+='<polyline points="'+pts+'" stroke="'+C[i]+'" stroke-width="'+(i===0?3:1.5)+'" opacity="'+(i===0?1:.7)+'"><title>'+ue(names[i])+': '+(series.at(-1)[i]||0)+' points</title></polyline>'});
  const lx=X(n-1),ly=Y(series.at(-1)[0]||0);s+='<text x="'+(lx-4)+'" y="'+Math.max(12,ly-6)+'" text-anchor="end" class="me">'+ue(names[0])+'</text></svg>';
  s+='<div class="legend">'+order.map(i=>'<span><i style="background:'+C[i]+'"></i>'+ue(names[i])+'</span>').join('')+'</div>';return s}
 function results(R){
  const me=R.M,ord=n=>n+(['TH','ST','ND','RD'][(n%100>10&&n%100<14)?0:n%10<4?n%10:0]||'TH');
  const tiles=[['Place',ord(R.place)+' / '+R.N],['Score',R.score],['Round',R.round],['Returns',me.saves[0]],['Aimed shots',me.shots],['Pulses',me.pulses],['Accuracy',R.acc+'%'],
   ['Damage dealt',me.dealt[0]],['Damage taken',me.taken[0]],['Knockouts',me.kos[0]],['Best combo','×'+me.best],['Time',fmtT(me.t)]];
  const lvUp=R.after.lv>R.before.lv,pct=Math.round(100*R.after.into/R.after.next);
  let h='<div class="resHead '+(R.win?'win':'')+'"><div><small>'+ue(R.M.biome)+' · '+R.N+' players'+(R.M.online?' · online':'')+'</small><strong>'+(R.win?'VICTORY':'ELIMINATED')+'</strong></div><span class="place">'+ord(R.place)+'</span></div>';
  if(R.pb.length)h+='<p class="pb">'+pix('star')+' New personal best: '+R.pb.join(' and ')+'</p>';
  const mv=R.mvp,sp=R.spot.filter(s=>s[0]===mv).map(s=>s[1]).join(' · ');
  h+='<div class="mvp" style="--pc:'+C[mv]+'">'+pix(mv===0?P.av:'crown')+'<div><small>MVP</small><b>'+ue(names[mv])+(mv===0&&P.name?' ('+ue(P.name)+')':'')+'</b><span>'+(sp||'Best all-round match')+'</span></div></div>';
  h+='<div class="tiles">'+tiles.map(([a,b])=>'<div><small>'+a+'</small><b>'+ue(b)+'</b></div>').join('')+'</div>';
  h+=statTable(R.order);
  h+='<h3>Score over time</h3>'+graph(me.series,R.order);
  h+='<h3>Players</h3><table class="ptab"><thead><tr><th>#</th><th>Player</th><th>Score</th><th>Dealt</th><th>Returns</th><th>KO</th><th>Award</th></tr></thead><tbody>'+
   R.order.map((i,k)=>'<tr'+(i===0?' class="me"':'')+'><td>'+(k+1)+'</td><td><i style="background:'+C[i]+'"></i>'+ue(names[i])+'</td><td>'+room.P[i].score+'</td><td>'+me.dealt[i]+'</td><td>'+me.saves[i]+'</td><td>'+me.kos[i]+'</td><td>'+(R.spot.filter(s=>s[0]===i).map(s=>s[1]).join(', ')||'')+'</td></tr>').join('')+'</tbody></table>';
  h+='<h3>Experience</h3><div class="xpRes"><div class="xpl">'+R.xp.map(([a,b])=>'<span>'+a+'<b>+'+b+'</b></span>').join('')+'<span class="tot">Total<b>+'+R.gain+' XP</b></span></div>'+
   '<div class="lvRow"><b>LV '+R.after.lv+'</b><i class="xpb big"><i style="width:'+pct+'%"></i></i><small>'+R.after.into+' / '+R.after.next+'</small></div>'+(lvUp?'<p class="pb">'+pix('star')+' Level up! You reached level '+R.after.lv+'</p>':'')+'</div>';
  if(R.ach.length)h+='<h3>Unlocked this match</h3><div class="achNew">'+R.ach.map(id=>{const a=ACH.find(x=>x[0]===id);return '<span>'+pix(a[3])+a[1]+'</span>'}).join('')+'</div>';
  open('results',h,'<button class="ghost" data-x="menu">Menu</button><button class="primary sm" data-x="again">PLAY AGAIN</button>')}
 // ---------- sheet (one dialog for every screen) ----------
 const sheet=$('sheet'),body=$('shBody'),foot=$('shFoot');
 const SCREENS=[['profile','user','Profile'],['ship','ship','Ship'],['awards','trophy','Awards'],['stats','chart','Stats'],['codex','book','Codex'],['sound','note','Sound'],['help','question','How to play'],['new','plus','What\'s new']];
 let cur='',opener=null;
 function open(id,html,ft){cur=id;const t=SCREENS.find(s=>s[0]===id);
  $('shTitle').textContent=id==='ship'?'DESIGN YOUR SHIP':id==='results'?'MATCH RESULTS':id==='modes'?'GAME MODE':t?t[2].toUpperCase():'';
  $('shNav').innerHTML=id==='results'?'':SCREENS.map(([k,ic,n])=>'<button data-go="'+k+'" class="'+(k===id?'on':'')+'" '+(k===id?'aria-current="page"':'')+'>'+pix(ic)+'<span>'+n+'</span></button>').join('');
  $('shNav').hidden=id==='results';body.innerHTML=html;foot.innerHTML=ft||'';foot.hidden=!ft;body.scrollTop=0;
  if(!sheet.open){opener=document.activeElement;clearInput();sheet.showModal()}
  (sheet.querySelector('#shNav .on')||foot.querySelector('.primary')||$('shClose')).focus({preventScroll:true})}
 sheet.addEventListener('close',()=>{cur='';if(opener?.isConnected)opener.focus({preventScroll:true});if(juke.on)stopSong()});
 $('shClose').onclick=()=>sheet.close();
 sheet.addEventListener('click',e=>{const b=e.target.closest('button,[data-go]');if(!b)return;
  if(b.dataset.go)return show(b.dataset.go);
  const x=b.dataset.x;if(!x)return;
  if(x==='again'){sheet.close();$('go').click()}else if(x==='menu')sheet.close();
  else if(x==='tut'){sheet.close();startTut()}
  else if(x.startsWith('av:')){if(lock('av',x.slice(3)))return;P.av=x.slice(3);S.dress++;save();checkAll();show('profile');chip()}
  else if(x.startsWith('col:')){const c=COLOURS.find(c=>c[0]===x.slice(4));if(c[1]>lvInfo().lv)return;P.col=c[0];S.dress++;save();checkAll();applyColours();show('profile');chip()}
  else if(x.startsWith('skin:')){const sk=skins().find(s=>String(s.id)===x.slice(5));if(!sk||sk.lv>lvInfo().lv)return;try{VFX.set(sk.kind,sk.sid)}catch(e){console.warn(e)}S.dress++;save();checkAll();show('profile')}
  else if(x.startsWith('tier:')){codexTier=+x.slice(5);show('codex')}
  else if(x.startsWith('song:'))playSong(x.slice(5));else if(x==='stop')stopSong();
  else if(x.startsWith('sfx:'))sfx(x.slice(4));
  else if(x==='reset'){if(b.dataset.arm){localStorage.removeItem('swarmPlusProfile');location.reload()}else{b.dataset.arm=1;b.textContent='Press again to erase everything'}}
  else if(x.startsWith('mode:')){setMode(x.slice(5));show('modes')}else if(x.startsWith('diff:')){setDiff(x.slice(5));show('modes')}});
 const lock=(t,id)=>{const a=AVATARS.find(a=>a[0]===id);return !a||a[1]>lvInfo().lv};
 function show(id){const f={profile:profileHTML,awards:awardsHTML,stats:statsHTML,codex:codexHTML,sound:soundHTML,help:helpHTML,new:newHTML,modes:modesHTML,ship:SHIP.html}[id];if(f)open(id,f());if(id==='ship')SHIP.mount();
  if(id==='codex'){S.codexOpen=1}if(id==='new')S.newOpen=1}
 // ---------- screens ----------
 function profileHTML(){const L=lvInfo(),un=Object.keys(P.ach).map(id=>ACH.find(a=>a[0]===id)?.[1]).filter(Boolean);
  let h='<div class="profTop" style="--pc:'+P.col+'">'+pix(P.av,'big')+'<div><label class="cap" for="pName">Name</label><input id="pName" maxlength="8" value="'+ue(P.name)+'" placeholder="PLAYER" autocomplete="off">'+
   '<div class="lvRow"><b>LV '+L.lv+'</b><i class="xpb big"><i style="width:'+Math.round(100*L.into/L.next)+'%"></i></i><small>'+L.into+' / '+L.next+' XP</small></div></div></div>';
  h+='<h3>Title</h3><select id="pTitle"><option value="">Rookie</option>'+un.map(t=>'<option'+(t===P.title?' selected':'')+'>'+ue(t)+'</option>').join('')+'</select><p class="hint">Unlock more titles with achievements.</p>';
  h+='<h3>Avatar</h3><div class="pick">'+AVATARS.map(([id,l])=>{const lk=l>L.lv;return '<button data-x="av:'+id+'" class="'+(P.av===id?'on':'')+(lk?' locked':'')+'" aria-pressed="'+(P.av===id)+'" aria-label="'+id+(lk?' — unlocks at level '+l:'')+'" '+(lk?'aria-disabled="true"':'')+'>'+pix(lk?'lock':id)+(lk?'<small>LV '+l+'</small>':'')+'</button>'}).join('')+'</div>';
  h+='<h3>Colour</h3><div class="pick">'+COLOURS.map(([c,l,n])=>{const lk=l>L.lv;return '<button data-x="col:'+c+'" class="sw'+(P.col===c?' on':'')+(lk?' locked':'')+'" style="--sw:'+c+'" aria-pressed="'+(P.col===c)+'" aria-label="'+n+(lk?' — unlocks at level '+l:'')+'">'+(lk?pix('lock')+'<small>LV '+l+'</small>':'<i></i>')+'</button>'}).join('')+'</div><p class="hint">Your colour is used for your paddle in solo matches (colour-blind mode overrides it).</p>';
  const sk=skins();for(const [kind,lab] of [['paddle','Ship skin'],['ball','Ball skin']]){const l=sk.filter(s=>s.kind===kind);if(!l.length)continue;
   h+='<h3>'+lab+'</h3><div class="pick wide">'+l.map(s=>{const lk=s.lv>L.lv,on=skinOn(s);return '<button data-x="skin:'+ue(s.id)+'" class="'+(on?'on':'')+(lk?' locked':'')+'" aria-pressed="'+on+'" title="'+ue(s.desc)+'">'+(lk?pix('lock'):'')+'<span>'+ue(s.name)+'</span>'+(lk?'<small>LV '+s.lv+'</small>':'<small>'+ue(s.desc)+'</small>')+'</button>'}).join('')+'</div>'}
  h+='<button class="ghost" data-go="ship">Design your own ship</button>';
  h+='<h3>Data</h3><button class="ghost" data-x="reset">Reset profile</button>';return h}
 sheet.addEventListener('change',e=>{if(e.target.id==='pTitle'){P.title=e.target.value;save();chip()}});
 sheet.addEventListener('input',e=>{if(e.target.id==='pName'){const v=String(e.target.value).toUpperCase().replace(/[^A-Z0-9 _-]/g,'').slice(0,8);if(v!==e.target.value)e.target.value=v;P.name=v.trim();save();chip();if($('nick')&&P.name)$('nick').value=P.name}});
 function awardsHTML(){const n=Object.keys(P.ach).length;
  return '<p class="hint">'+n+' of '+ACH.length+' unlocked · each one gives +50 XP and a title.</p><div class="achs">'+ACH.map(([id,nm,ds,ic,f])=>{const got=P.ach[id],[c,m]=f(),p=Math.min(1,c/m);
   return '<div class="ach'+(got?' got':'')+'">'+pix(got?ic:'lock')+'<div><b>'+nm+'</b><span>'+ds+'</span>'+(got?'<small>Unlocked '+new Date(got).toLocaleDateString()+'</small>':'<i class="xpb"><i style="width:'+Math.round(p*100)+'%"></i></i><small>'+Math.min(c,m)+' / '+m+'</small>')+'</div></div>'}).join('')+'</div>'}
 function statsHTML(){const fav=Object.entries(S.biomes).sort((a,b)=>b[1]-a[1])[0]?.[0]||'—',card=Object.entries(P.codex).sort((a,b)=>b[1]-a[1])[0]?.[0]||'—';
  const t=[['Matches',S.matches],['Wins',S.wins],['Win rate',S.matches?Math.round(100*S.wins/S.matches)+'%':'—'],['Best round',S.bestRound],['Best score',S.bestScore],['Best combo','×'+S.bestCombo],
   ['Returns',S.saves],['Aimed shots',S.shots],['Pulses',S.pulses],['Damage dealt',S.dealt],['Damage taken',S.taken],['Knockouts',S.kos],['Rounds played',S.rounds],['Flawless rounds',S.flawless],
   ['Time played',fmtT(S.time)],['Favourite biome',fav],['Favourite card',card],['Cards found',seenN()+' / '+CNT()]];
  let h='<div class="tiles">'+t.map(([a,b])=>'<div><small>'+a+'</small><b>'+ue(b)+'</b></div>').join('')+'</div><h3>Last matches</h3>';
  h+=P.hist.length?'<table class="ptab"><thead><tr><th>Result</th><th>Place</th><th>Round</th><th>Score</th><th>Biome</th><th>Time</th></tr></thead><tbody>'+P.hist.map(m=>'<tr><td class="'+(m.win?'w':'')+'">'+(m.win?'WIN':'LOSS')+'</td><td>'+m.place+' / '+m.N+'</td><td>'+m.round+'</td><td>'+m.score+'</td><td>'+ue(m.biome)+'</td><td>'+fmtT(m.t)+'</td></tr>').join('')+'</tbody></table>':'<p class="hint">No matches yet.</p>';
  return h}
 let codexTier=-1;
 function codexHTML(){if(typeof CARDS==='undefined')return '<p class="hint">No cards loaded.</p>';
  const tiers=typeof TIERS!=='undefined'?TIERS:[['COMMON','#9fb2d6'],['RARE','#3fd6ff'],['EPIC','#c77dff'],['LEGENDARY','#ffc42e']],cats=typeof CAT!=='undefined'?CAT:[];
  const found=seenN();
  let h='<p class="hint">'+found+' of '+CARDS.length+' discovered. Cards you have picked show how often.</p><div class="seg tierSeg"><button data-x="tier:-1" class="'+(codexTier<0?'on':'')+'">ALL</button>'+tiers.map((t,i)=>'<button data-x="tier:'+i+'" class="'+(codexTier===i?'on':'')+'">'+t[0]+'</button>').join('')+'</div><div class="codex">';
  CARDS.forEach((c,i)=>{if(codexTier>=0&&c[2]!==codexTier)return;const {picked:n,seen}=cdx(c[0]),kind=typeof kindOf==='function'?kindOf(i):'',t=tiers[c[2]]||tiers[0],cat=cats[c[3]]||['',''];
   h+='<div class="cc'+(seen?'':' unseen')+'" style="--rar:'+t[1]+'"><small>'+ue(cat[0])+(kind&&kind!=='card'?' · '+ue(kind):'')+'<em>'+t[0]+'</em></small><b>'+ue(c[0])+'</b><span>'+ue(c[1])+'</span><i>'+(n?'Picked ×'+n:seen?'Seen':'Not found yet')+'</i></div>'});
  return h+'</div>'}
 // ---------- jukebox / sound test ----------
 const juke={on:false};
 function songs(){try{if(typeof AUDIO_JUKEBOX!=='undefined')return AUDIO_JUKEBOX.map(s=>[s.id,s.name+(s.biome?' · '+s.biome:'')]);
  if(typeof SONGS!=='undefined')return Object.keys(SONGS).map(k=>[k,SONGS[k].name||({A:'Menu theme A',B:'Menu theme B',SD:'Sudden death'})[k]||('Track '+k)])}catch{}return []}
 const SFXL=[['h','Paddle return'],['wall','Wall clunk'],['clack','Ball clack'],['ld','Ball lands'],['g','Goal hit'],['bl','Aimed shot'],['mp','Pulse'],['boom','Bomb'],['phoenix','Phoenix'],['wave','Bowl wave'],['out','Player out'],['lv','Round start'],['rend','Round clear']];
 function sfxList(){try{if(typeof AUDIO_SFX_TEST!=='undefined')return AUDIO_SFX_TEST.map(s=>[s[0],s[0]])}catch{}return SFXL}
 const wake=()=>{ac??=new AudioContext();ac.resume()};
 function playSong(k){wake();P.songs[k]=1;save();checkAll();juke.on=k;
  try{if(typeof auJukebox==='function'){auJukebox(k);if(k==='win'||k==='lose')juke.on=false}else if(typeof auSwitch==='function'){auSwitch(k);if(typeof AUD!=='undefined'&&!AUD.musicOn)musicVolume?.(1)}}catch(e){console.warn(e)}
  if(cur==='sound')show('sound')}
 function stopSong(){juke.on=false;try{if(typeof auJukebox==='function')auJukebox(null)}catch{}if(cur==='sound')show('sound')}
 function sfx(k){wake();try{if(typeof auSoundTest==='function'&&typeof AUDIO_SFX_TEST!=='undefined')return auSoundTest(k);
  if(k==='out'||k==='lv'||k==='rend'){if(k==='rend')[523,659,784,1046].forEach((f,i)=>setTimeout(()=>sound(f,.18,f*1.01,'square',.03),i*90));else if(k==='lv')sound(400,.4,880);else sound(120,.4,35);return}
  arcadeImpact(k,0,0,[k,0,0,0,1,0])}catch(e){console.warn(e)}}
 function soundHTML(){const sg=songs();
  return '<h3>Music</h3>'+(sg.length?'<div class="jl">'+sg.map(([k,n],i)=>'<button data-x="song:'+ue(k)+'" class="'+(juke.on===k?'on':'')+'" aria-pressed="'+(juke.on===k)+'"><em>'+String(i+1).padStart(2,'0')+'</em>'+pix(juke.on===k?'pause':'play')+'<span>'+ue(n)+'</span>'+(P.songs[k]?'':'<small>NEW</small>')+'</button>').join('')+'</div>'+(juke.on?'<button class="ghost" data-x="stop">Back to the normal soundtrack</button>':''):'<p class="hint">No tracks found.</p>')+
   '<h3>Sound effects</h3><div class="sfxg">'+sfxList().map(([k,n])=>'<button data-x="sfx:'+ue(k)+'">'+pix('play')+'<span>'+ue(n)+'</span></button>').join('')+'</div><p class="hint">Volumes live in Settings → Game &amp; Audio. '+CTL.glyph('sound')+' mutes everything.</p>'}
 // ---------- how to play ----------
 function helpHTML(){const k=a=>CTL.glyph(a);
  return '<button class="primary sm" data-x="tut">'+pix('play')+' START INTERACTIVE TUTORIAL</button><p class="hint">A calm 1-vs-1 practice match. A coach walks you through every move and waits until you do it.</p>'+
  '<ol class="howto">'+
  '<li>'+pix('ball')+'<div><b>Defend your goal</b><span>The bowl in the middle pours balls in waves, aimed at a different player each wave. Every ball that crosses your goal line costs a life.</span></div></li>'+
  '<li>'+pix('bolt')+'<div><b>Move</b><span>'+k('move')+' moves. '+k('boost')+' boosts.</span></div></li>'+
  '<li>'+pix('target')+'<div><b>Magnet, then shot</b><span>Hold '+k('mag')+' to catch balls in front of you, aim with '+k('look')+', then press '+k('fire')+' to shoot them there. The longer you hold, the faster the shot. Each held ball slows you; 5 stops you.</span></div></li>'+
  '<li>'+pix('eye')+'<div><b>First person</b><span>Choose <b style="display:inline">View: First person</b> in the menu, or press '+k('camMode')+' during a match. You sit inside your ship: '+k('look')+' turns your head, '+k('move')+' moves the ship. Shots and bombs fly where the crosshair points. The small scale above the hood shows where the next ball lands: bring the red arrow into the brackets, a double arrow means you need to boost. A green mark on your ship means you already cover it.</span></div></li>'+
  '<li>'+pix('fire')+'<div><b>Pulse</b><span>Press '+k('fire')+' without the magnet. It pushes every ball near you away. You cannot aim it, but it is quick and good for saving yourself.</span></div></li>'+
  '<li>'+pix('book')+'<div><b>Upgrade between rounds</b><span>Clear a round, visit the shop, then pick 1 of 3 cards. Rarer cards show up in later rounds.</span></div></li>'+
  '<li>'+pix('clock')+'<div><b>Sudden death</b><span>When one ball is left a fuse starts. Whoever touched it last when it blows loses a life.</span></div></li>'+
  '<li>'+pix('star')+'<div><b>Combos</b><span>Chain returns and hits without being scored on to build your combo. A goal against you resets it.</span></div></li>'+'<li>'+pix('star')+'<div><b>Map events</b><span>Every hit, save and goal by anyone fills the shared event bar. When it is full the map strikes back: volcano, black hole, sandstorm, deep freeze, hurricane, spider nest, meteor shower or the mafia roulette.</span></div></li><li>'+pix('bolt')+'<div><b>Ultimate</b><span>Hits, saves and goals fill the bar over your meter. When it glows press '+k('ult')+' to raise a shield 2.5 times the size of your paddle. For '+(cfg.ultDur||10)+' seconds every ball that touches it bounces back. The charge is kept between rounds.</span></div></li>'+'<li>'+pix('fire')+'<div><b>Items</b><span>Bomb, Freeze and Wide are kept until you use them (3 at most). Launch a bomb with '+k('bomb')+', use the others with '+k('item')+', or click the item buttons next to your meter. A bomb explodes after 5 seconds, or when it goes into a goal: the last rival who touched it loses 3 lives. If nobody touched it, you lose 1.</span></div></li></ol>'+ballLegend()+puLegend()}
 // balls: the ring colour tells the type, the ball itself has the colour of its last player
 const BALL_TXT={hot:'From a fully charged shot. One extra life of damage for 3 seconds',bomb:'Blinks red and white. Costs the last rival who touched it 3 lives',au:'Does no damage. Score with it and you steal 1 coin from that player, plus 200 points. Return it with your paddle for 100 points',hv:'Bigger and slower, hard to hold with the magnet',gi:'The boss ball. Takes almost all your lives in one hit',mi:'Small and fast. Three of them cost one life',sp:'Splits into three when a paddle returns it',gh:'Disappears for a moment, again and again',sl:'The magnet does not work on it',zz:'Changes direction by itself',md:'Return it with your paddle to get 1 life back',fb:'From the volcano',fr:'Freezes your paddle for 2 seconds if it scores',co:'Very fast',bu:'From the mafia',mr:'Big rock that bounces in low gravity'};
 function ballLegend(){const T=[['au'],['hot',{name:'Hot ball',col:0xf2622c,dmg:2}],['bomb',{name:'Bomb',col:0xd83a3a,dmg:3}],['gi'],['hv'],['mr'],['mi'],['md'],['sp'],['gh'],['sl'],['zz'],['fb'],['fr'],['co'],['bu']];
  const dm=d=>d===0?'no damage':d<1?'⅓ life':d===1?'1 life':d+' lives';
  return '<h3>What the ring around a ball means</h3><p class="hint">Balls with no ring are normal: 1 life. The ball itself has the colour of the player who touched it last.</p><ul class="puLeg balls">'+T.map(([k,x])=>{const d=x||BALL_TYPES[k],r=Math.max(6,Math.min(15,(d.r||10)*.8));return '<li><i class="bRing"><i style="width:'+2*r+'px;height:'+2*r+'px;border-color:#'+d.col.toString(16).padStart(6,'0')+'"></i></i><div><b>'+ue(d.name)+' <small>'+dm(d.dmg??1)+'</small></b><span>'+BALL_TXT[k]+'</span></div></li>'}).join('')+'</ul>'}
 // ---------- what's new (built from plus/features/*.md at build time) ----------
 function newHTML(){const log=typeof PLUS_LOG!=='undefined'?PLUS_LOG:{};let tot=0;const parts=Object.entries(log).map(([a,l])=>{tot+=l.length;return [a,l]});
  return '<p class="hint">Swarm Arena PLUS · '+tot+' new features</p>'+parts.map(([a,l])=>'<details open><summary>'+ue(a)+' <small>'+l.length+'</small></summary><ul class="log">'+l.map(t=>'<li>'+ue(t)+'</li>').join('')+'</ul></details>').join('')}
 // ---------- game modes (RULES agent's GAME_MODES, optional) ----------
 const modeList=()=>{try{if(typeof GAME_MODES==='undefined')return [];return Array.isArray(GAME_MODES)?GAME_MODES.map((m,i)=>({id:m.id??i,name:m.name||m[0],desc:m.desc||m.text||m[1]||''})):
  Object.entries(GAME_MODES).map(([id,m])=>({id,name:m.name||id,desc:m.desc||m.text||''}))}catch{return []}};
 const diffList=()=>{try{if(typeof DIFFICULTIES!=='undefined')return (Array.isArray(DIFFICULTIES)?DIFFICULTIES.map((d,i)=>({id:d.id??i,name:d.name||d[0],desc:d.desc||d[1]||''})):Object.entries(DIFFICULTIES).map(([id,d])=>({id,name:d.name||id,desc:d.desc||''})))}catch{}return []};
 const curMode=()=>{try{return String(typeof getGameMode==='function'?getGameMode():room.mode??localStorage.swarmPlusMode??'')}catch{return ''}};
 const curDiff=()=>{try{return String(typeof getDifficulty==='function'?getDifficulty():room.diff??localStorage.swarmPlusDiff??'')}catch{return ''}};
 function setMode(id){if(Net.role==='client')return;try{if(typeof setGameMode==='function')setGameMode(id);else{room.mode=id}localStorage.swarmPlusMode=id}catch(e){console.warn(e)}chip();gather()}
 function setDiff(id){if(Net.role==='client')return;try{if(typeof setDifficulty==='function')setDifficulty(id);else{room.diff=id}localStorage.swarmPlusDiff=id}catch(e){console.warn(e)}chip();gather()}
 function modesHTML(){const ml=modeList(),dl=diffList(),cm=curMode(),cd=curDiff();
  return '<div class="modes">'+ml.map(m=>'<button data-x="mode:'+ue(m.id)+'" class="'+(String(m.id)===cm?'on':'')+'" aria-pressed="'+(String(m.id)===cm)+'"><b>'+ue(m.name)+'</b><span>'+ue(m.desc)+'</span></button>').join('')+'</div>'+
   (dl.length?'<h3>Bot difficulty</h3><div class="seg diffSeg">'+dl.map(d=>'<button data-x="diff:'+ue(d.id)+'" class="'+(String(d.id)===cd?'on':'')+'" title="'+ue(d.desc)+'">'+ue(d.name)+'</button>').join('')+'</div>':'')}
 // ---------- profile chip + hub on the menu ----------
 function chip(){const L=lvInfo(),ml=modeList(),m=ml.find(x=>String(x.id)===curMode());
  $('profChip').innerHTML='<span class="av" style="--pc:'+P.col+'">'+pix(P.av)+'</span><span class="pn"><b>'+ue(P.name||'PLAYER')+'</b><small>LV '+L.lv+'<span class="tt"> · '+ue(P.title||'Rookie')+'</span></small><i class="xpb"><i style="width:'+Math.round(100*L.into/L.next)+'%"></i></i></span>';
  $('profChip').setAttribute('aria-label','Profile: '+(P.name||'Player')+', level '+L.lv);
  $('shipBtn').innerHTML=pix('ship')+'<span>Design ship</span>';
  const hb=[['ship','ship','Ship','Design your ship'],['controls','gear','Keys','Controls'],['awards','trophy','Awards','Achievements'],['stats','chart','Stats','Lifetime stats'],['codex','book','Cards','Card codex'],['sound','note','Sound','Sound test'],['help','question','Help','How to play'],['access','eye','Access','Accessibility'],['new','plus','New','What\'s new']];
  if($('modeBtn'))$('modeBtn').innerHTML=pix('flag')+'<span>'+ue(m?m.name:'Classic')+'</span><small>change</small>';
  $('hub').innerHTML=hb.map(([k,ic,n,t])=>'<button data-hub="'+k+'" title="'+ue(t)+'" aria-label="'+ue(t)+'">'+pix(ic)+'<span aria-hidden="true">'+ue(n)+'</span></button>').join('')}
 $('profChip').onclick=()=>show('profile');$('shipBtn').onclick=()=>show('ship');
 $('hub').onclick=e=>{const b=e.target.closest('[data-hub]');if(!b)return;const k=b.dataset.hub;if(k==='access'){openA11y()}else if(k==='controls')CTL.open('ctl');else show(k)};
 // ---------- accessibility ----------
 const ORIG=[...C0],CB=['#f0e442','#56b4e9','#e69f00','#cc79a7','#009e73','#f2f2f2','#d55e00','#4f8fe0'];
 const UI0={...UI};
 function applyColours(){
  if(typeof VFX!=='undefined'){if(VFX.opt.palette!==(A.cb?'cb':'normal'))VFX.set('palette',A.cb?'cb':'normal');if(!Net.role)for(let i=0;i<8;i++)C0[i]=C[i]}
  else{const base=A.cb?CB:ORIG;for(let i=0;i<8;i++)C0[i]=base[i]}
  if(!A.cb&&P.col)C0[0]=P.col;
  if(Net.role)applyIdentity();else{for(let i=0;i<8;i++)C[i]=C0[i];sceneKey='';ensureView()}cache=''}
 
 const mq=matchMedia('(prefers-reduced-motion: reduce)');
 if(A.rmSet==null)A.rmSet=-1;if(typeof VFX!=='undefined'){A.cb=VFX.opt.palette==='cb'?1:0;A.shake=+VFX.opt.shake?1:0;A.rmSet=VFX.opt.motion==='on'?1:VFX.opt.motion==='off'?0:-1}
 function applyA11y(){A.rm=A.rmSet<0?(mq.matches?1:0):A.rmSet;
  try{if(typeof VFX!=='undefined'){const m=A.rmSet<0?'auto':A.rmSet?'on':'off';if(VFX.opt.motion!==m)VFX.set('motion',m);if(+VFX.opt.shake!==A.shake)VFX.set('shake',A.shake)}}catch(e){console.warn(e)}
  const b=document.body.classList;b.toggle('hc',!!A.hc);b.toggle('rm',!!A.rm);document.documentElement.style.setProperty('--tz',A.text);
  if(typeof HUDZ!=='undefined')HUDZ=A.text;pxCache.clear?.();
  Object.assign(UI,UI0,A.hc?{mute:'#c9ccd8',dim:'#5d6070',plate:'#000000f5',edge:'#ffffff90'}:{});
  sv('swarmPlusA11y',A);dispatchEvent(new CustomEvent('plus-a11y',{detail:A}))}
 const OPTS=[['text','Text size',[[1,'100%'],[1.25,'125%'],[1.5,'150%']],'Menus, dialogs and the in-game HUD.'],['hc','High contrast',[[0,'Off'],[1,'On']],'Solid black panels, brighter labels and borders.'],
  ['cb','Colour-blind palette',[[0,'Off'],[1,'On']],'Okabe–Ito player colours that stay apart with red-green and blue-yellow colour blindness.'],
  ['rmSet','Reduced motion',[[-1,'Auto'],[1,'On'],[0,'Off']],'No sliding toasts, pops, floating numbers, hit-stop or camera sway. Auto follows your system setting.'],
  ['shake','Screen shake',[[1,'On'],[0,'Off']],'Camera shake on big hits.'],['toggleMag','Magnet input',[[0,'Hold'],[1,'Toggle']],'Toggle: press once to switch the magnet on, again to switch it off.']];
 function a11yRender(){if(typeof VFX!=='undefined'){A.cb=VFX.opt.palette==='cb'?1:0;A.shake=+VFX.opt.shake?1:0;A.rmSet=VFX.opt.motion==='on'?1:VFX.opt.motion==='off'?0:-1}$('a11yPane').innerHTML=OPTS.map(([k,n,vs,d])=>'<div class="aRow"><div><b id="al_'+k+'">'+n+'</b><span>'+d+'</span></div><div class="seg" role="group" aria-labelledby="al_'+k+'">'+vs.map(([v,l])=>'<button data-a="'+k+'" data-v="'+v+'" class="'+(A[k]==v?'on':'')+'" aria-pressed="'+(A[k]==v)+'">'+l+'</button>').join('')+'</div></div>').join('')}
 $('a11yPane').onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;const k=b.dataset.a;A[k]=+b.dataset.v;applyA11y();if(k==='cb')applyColours();a11yRender();if(typeof VFX!=='undefined')try{VFX.sync?.()}catch{}b.parentNode.querySelector('[data-v="'+b.dataset.v+'"]')?.focus()};
 function openA11y(){CTL.open('a11y');a11yRender()}
 $('tabA11y').addEventListener('click',a11yRender);
 // ---------- pause menu ----------
 const pm=$('pauseMenu');
 pm.onclick=e=>{const b=e.target.closest('button');if(!b)return;const x=b.dataset.p;
  if(b.dataset.em!=null){pause();SOC.emote(+b.dataset.em)}else if(x==='view'){pause();VFX.nextCam()}else if(x==='resume')pause();else if(x==='settings'){clearInput();panel.showModal()}else if(x==='help')show('help');else if(x==='quit'){$('exitRun').click()}else if(x==='photo'){pause();try{VFX.photo()}catch{}}else if(x==='replay'){pause();try{VFX.replay()}catch{}}};
 pm.querySelector('[data-p=settings]').insertAdjacentHTML('beforebegin','<button data-p="view">Change view</button>');pm.querySelector('small').insertAdjacentHTML('beforebegin','<div id="pmEmo" hidden>'+SOC.EMO.map((e,i)=>'<button data-em="'+i+'" aria-label="Emote '+e[0]+'">'+SOC.icon(i)+'</button>').join('')+'</div>');
 // ---------- tutorial ----------
 const STEPS=[['Move','Move left and right',(b,k)=>k('move')],['Boost','Hold boost while moving',(b,k)=>k('boost')+(INP.dash&&(b.left||[]).some(Boolean)?' or tap '+k('left')+' / '+k('right')+' twice':'')],
  ['Magnet','Hold the magnet',(b,k)=>k('mag')],['Catch','Pull a ball in with the magnet',(b,k)=>'hold '+k('mag')+' near a ball'],
  ['Aimed shot','Aim, then fire the held ball',(b,k)=>'hold '+k('mag')+', aim, press '+k('fire')],['Pulse','Fire without the magnet to pulse',(b,k)=>k('fire')+' with nothing held'],
  ['Defend','Return 3 balls with your paddle',()=>'block them before your goal'],['Done','You are ready',()=>'press the button to finish']];
 function startTut(){if(playing)return;try{if(onlineMode)setOnline(false)}catch{}prevCount=count;selectCount(2);tut={step:0,t:0,u0:null,acc:0,h:0};$('go').click();tutDraw()}
 function tutHit(k){if(!tut)return;const s=tut.step;if((s===4&&k==='bl')||(s===5&&k==='mp')||(s===6&&k==='h'&&++tut.h>=3)){tut.step++;tut.acc=0;tutDraw()}}
 function tutTick(dt){if(!tut||!playing)return;const p=room.P[0],s=tut.step;tut.u0??=p.u;let ok=false;
  if(s===0)ok=Math.abs(p.u-tut.u0)>80;else if(s===1){if(p.fast&&Math.abs(p.vu||1)>0)tut.acc+=dt;ok=tut.acc>.4}else if(s===2){if(p.mag||p.pull)tut.acc+=dt;ok=tut.acc>.35}
  else if(s===3)ok=room.balls.some(b=>b.cap===0);if(p.lives<2&&!p.disabled)p.lives=Math.max(p.lives,3); // practice: you can't be knocked out
  if(ok){tut.step++;tut.acc=0;tutDraw()}}
 function tutDraw(){const el=$('coach');if(!tut){el.hidden=true;return}el.hidden=false;const b=CTL.binds(),k=a=>CTL.glyph(a);
  const s=Math.min(tut.step,STEPS.length-1),[n,t,how]=STEPS[s];
  el.innerHTML='<div class="cbar">'+STEPS.map((_,i)=>'<i class="'+(i<s?'d':i===s?'c':'')+'"></i>').join('')+'</div><small>STEP '+(s+1)+' / '+STEPS.length+' · '+n+'</small><b>'+t+'</b><span>'+how(b,k)+'</span>'+
   (s===STEPS.length-1?'<button class="primary sm" data-t="done" data-confirm>FINISH TUTORIAL</button>':'<button class="ghost" data-t="skip">Skip tutorial</button>');
  if(s===STEPS.length-1){S.tut=1;save();checkAll()}}
 $('coach').onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;finishTut(false)};
 function finishTut(fromOver){const done=tut&&tut.step>=STEPS.length-1;tut=null;$('coach').hidden=true;if(playing&&!fromOver){paused=true;$('exitRun').click()}
  if(prevCount!=null&&!playing){selectCount(prevCount);prevCount=null}if(done)toast('question','TUTORIAL','Complete. Have fun!')}
 // ---------- per-frame ----------
 function tick(){
  const now=performance.now(),dt=Math.min(.1,(now-tPrev)/1000);tPrev=now;
  if(Net.role==='client'&&M&&!M.ended&&room.ph==='over')over();
  if(playing&&!wasPlaying){newMatch();if(typeof CTL!=='undefined')CTL.resetToggle?.()}
  if(!playing&&wasPlaying){if(M&&!M.ended){S.quits++;if(tut)finishTut(true)}else if(prevCount!=null&&!tut){selectCount(prevCount);prevCount=null}M=null;drawFeed();checkAll();pm.hidden=true}
  if(!playing&&prevCount!=null&&!tut&&!sheet.open){try{selectCount(prevCount)}catch{}prevCount=null}
  wasPlaying=playing;
  const showPm=playing&&(netMenu||paused&&!Net.role);if(pm.hidden===showPm){pm.hidden=!showPm;$('pmT').textContent=netMenu?'MENU':'PAUSED';for(const k of ['replay','photo'])pm.querySelector('[data-p='+k+']').hidden=netMenu;$('pmEmo').hidden=!netMenu;if(showPm)pm.querySelector('button').focus({preventScroll:true})}
  if(!M)return;
  const run=!paused&&!panel.open&&!$('draft').open;
  if(run){M.t+=dt;S.time+=dt;M.st+=dt;M.comboT+=dt;if(M.comboT>5&&M.combo){M.combo=0}
   if(M.st>=1){M.st=0;M.series.push(room.P.map(p=>p.score));if(M.series.length>600)M.series=M.series.filter((_,i)=>i%2===0)}
   if(!M.hold5&&room.balls.filter(b=>b.cap===0).length>=MAGMAX){M.hold5=true;S.held5++;checkAll()}
   tutTick(dt)}
  if(M.feed.length)drawFeed()}
 // canvas overlay: damage numbers, combo counter, match clock lives in hud.js
 function draw(){if(!M||!playing)return;const rm=A.rm,s=W<520?1.5:2;
  try{if(typeof cardHud==='function'&&!COCKPIT.on()){const c=cardHud();if(c.coin||c.relics?.length){const t='COINS '+c.coin+(c.ban?'  BANS '+c.ban:'')+(c.relics?.length?'  RELICS '+c.relics.length:''),touch=!$('mobile').hidden,y=(touch?H-84:H-14)-Math.round((W<520?40:46)*HUDZ)-12;hcap(t,W/2,y,UI.acc,'center',10)}}}catch{}
  M.nums=M.nums.filter(n=>clock-n.t<(rm?.8:1));
  for(const n of M.nums){const t=clock-n.t,[x0,y0]=fieldPoint(n.x,n.y,30+(rm?0:t*60)),own=FPV.was&&n.y>room.c.PY-60&&Math.abs(n.x-room.P[0].u)<room.c.G,x=own?W/2:x0,y=own?H*(FPV.teach?.25:W>H?.3:.36):y0;g.globalAlpha=Math.min(1,(1-t)*3);ptext(n.txt,x,y-(rm?0:t*26),n.small?s*.75:s*1.25,n.col,'center',true)}
  g.globalAlpha=1;
  if(M.combo>=3){const k=rm?1:1+Math.max(0,.35-(clock-(M.comboPop||0)))*1.4,x=W-(W<520?16:28),y=H*(W<=H?.62:.5),u=Math.round((W<520?2:3)*k);
   hcap('COMBO',x,y-u*6,UI.mute,'right',10);ptext('×'+M.combo,x,y+4,u,M.combo>=10?UI.acc:UI.ink,'right');
   g.fillStyle=UI.dim;g.fillRect(Math.round(x-60),Math.round(y+u*5+4),60,3);g.fillStyle=UI.acc;g.fillRect(Math.round(x-60),Math.round(y+u*5+4),Math.round(60*Math.max(0,1-M.comboT/5)),3)}}
 // ---------- menu: extra match options (other agents' rows) folded into one disclosure ----------
 const mainEl=document.querySelector('main'),core=[$('netBar')?.closest('.field'),$('viewField'),$('matchSetup')?.closest('.field')];
 const more=document.createElement('details');more.id='moreOpts';more.innerHTML='<summary><span>Match options</span><small id="moSum"></small></summary><div class="moBody"></div>';
 more.open=localStorage.swarmPlusMoreOpen==='1';more.addEventListener('toggle',()=>{try{localStorage.swarmPlusMoreOpen=more.open?'1':'0'}catch{}});
 $('desc').before(more);const moBody=more.querySelector('.moBody');
 if(modeList().length){moBody.insertAdjacentHTML('afterbegin','<div class="field" id="modeField"><span class="lab">Mode</span><button id="modeBtn" type="button"></button></div>');$('modeBtn').onclick=()=>show('modes')}
 function gather(){for(const el of [...mainEl.children])if(el.classList.contains('field')&&!core.includes(el))moBody.append(el);
  const parts=[];try{if(typeof RULES!=='undefined'){parts.push(RULES.modeInfo().name);const d=RULES.diffInfo?.(getDifficulty());if(d)parts.push(d.name)}}catch{}
  const rm=$('runMod');if(rm&&rm.selectedIndex>0)parts.push(rm.options[rm.selectedIndex].text);
  $('moSum').textContent=parts.join(' · ');more.hidden=!moBody.children.length||[...moBody.children].every(c=>c.hidden)}
 new MutationObserver(gather).observe(mainEl,{childList:true});new MutationObserver(()=>{clearTimeout(gather.t);gather.t=setTimeout(gather,30)}).observe(moBody,{subtree:true,attributes:true,attributeFilter:['class','hidden'],childList:true});
 mainEl.addEventListener('change',()=>setTimeout(gather,0));gather();
 // ---------- wiring ----------
 if($('nick')&&!$('nick').value&&P.name)$('nick').value=P.name;
 $('hostBtn')?.addEventListener('click',()=>{S.hosted=1;save();setTimeout(checkAll,50)});
 new MutationObserver(()=>{if(typeof offers==='undefined')return;let ch=0;for(const i of offers){const c=CARDS[i];if(c&&!P.seen[c[0]]){P.seen[c[0]]=1;ch=1}}if(ch)save()}).observe($('cards'),{childList:true});
 addEventListener('beforeunload',save);setInterval(save,15000);
 chip();a11yRender();applyA11y();if(A.cb||P.col!==ORIG[0])applyColours();checkAll();
 return {get M(){return M},ev,over,tick,draw,show,puLegend,time:()=>M&&playing?M.t:null,toast,get tut(){return tut},get A(){return A},pix,profile:P}
})();
// ===== UI fix round: rounds selector, bowl-height slider placement, pre-game lobby (solo + online colours), pause legend =====
const LOBBY=(()=>{
 const ue=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
 const CN=new Proxy({},{get:(_,i)=>cName((typeof C0!=='undefined'?C0:C)[+i])});
 function cName(h){if(!h)return '';const n=parseInt(h.slice(1),16),r=(n>>16&255)/255,g=(n>>8&255)/255,b=(n&255)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;if(d<.15)return mx>.7?'White':'Grey';
  let H=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;H=(H*60+360)%360;return H<15?'Red':H<40?'Orange':H<65?'Yellow':H<95?'Lime':H<150?'Green':H<185?'Cyan':H<215?'Sky':H<250?'Blue':H<290?'Violet':H<335?'Pink':'Red'}
 const st=document.createElement('style');st.textContent=`
#lobbyDlg{position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:#05060bd9;padding:12px}#lobbyDlg[hidden]{display:none}
#lobbyDlg>div{background:#0d0e16;border:1px solid #ffffff2e;padding:18px;width:min(520px,96vw);max-height:94vh;overflow:auto;color:#ece7da}
#lobbyDlg h2{margin:0 0 4px;font-size:18px;letter-spacing:.2em}#lobbyDlg p{margin:0 0 12px;color:#a9acba;font-size:13px}
.lSlots{display:grid;gap:6px;margin-bottom:14px}.lSlot{display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid #ffffff1c;font-size:13px;letter-spacing:.1em}
.lSlot i{width:18px;height:18px;flex:none;border:1px solid #0008}.lSlot small{margin-left:auto;color:#a9acba}.lSlot.me{border-color:#f0b44c}
.swatches{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 14px}.swatches button{width:48px;height:48px;min-width:44px;padding:0;border:2px solid #ffffff2e;position:relative}
.swatches button.on{outline:3px solid #ece7da;outline-offset:2px}.swatches button:disabled{opacity:.28;cursor:not-allowed}
.swatches button:disabled::after{content:'';position:absolute;left:6px;right:6px;top:50%;height:3px;background:#05060b;transform:rotate(-45deg)}
.swatches button:focus-visible{outline:3px solid #f0b44c;outline-offset:2px}
.lBtns{display:flex;gap:8px;justify-content:flex-end}.lBtns button{min-height:44px;padding:0 18px}
#lobby .swatches{display:flex;flex-wrap:wrap;gap:8px}#lobby .swatches button{flex:0 0 44px!important;width:44px!important;height:44px!important;min-height:44px;padding:0!important}#lobby .lobPick .lab{display:block;width:auto}
#roundsField .seg button{min-width:44px;min-height:40px}
.stab td small{color:#a9acba;font-size:10px}.stab svg.win{width:12px;height:12px;fill:#f0b44c;vertical-align:-1px}.tblWrap{overflow-x:auto}
.puLeg{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px}.puLeg li{display:flex;gap:10px;align-items:center}
.puLeg svg,.puLeg img,.puG{width:28px;height:28px;flex:none;image-rendering:pixelated}.puG{display:grid;place-items:center;color:#05060b;font-weight:700;font-size:14px}
.puLeg b{display:block;font-size:12px;letter-spacing:.1em}.puLeg span{font-size:12px;color:#a9acba}
#pauseMenu .puLeg{grid-template-columns:1fr 1fr;margin:8px 0;text-align:left}#pauseMenu .puLeg span{display:none}#pauseMenu h3{font-size:11px;letter-spacing:.18em;color:#a9acba;margin:10px 0 4px}
@media (prefers-reduced-motion: reduce){#lobbyDlg *{transition:none!important}}`;document.head.append(st);
 const pal=()=>typeof C0!=='undefined'?C0:C;
 // ---------- rounds selector (match options) ----------
 const RV=[1,3,5,7,10,15];
 const getR=()=>+(cfg.rounds||5);
 function setR(v){v=Math.max(1,Math.min(15,+v));if(typeof defs!=='undefined'&&defs.rounds&&$('rounds'))change('rounds',v);else{cfg.rounds=v;try{const o=JSON.parse(localStorage.swarmRetro2||'{}');o.rounds=v;localStorage.swarmRetro2=JSON.stringify(o)}catch{}}rRender()}
 if(cfg.rounds==null){try{cfg.rounds=+JSON.parse(localStorage.swarmRetro2||'{}').rounds||5}catch{cfg.rounds=5}}
 const rf=document.createElement('div');rf.className='field';rf.id='roundsField';
 rf.innerHTML='<span class="lab" id="rLab">Rounds</span><div class="seg" role="group" aria-labelledby="rLab">'+RV.map(v=>'<button type="button" data-r="'+v+'">'+v+'</button>').join('')+'</div>';
 function rRender(){const r=getR(),dis=Net.role==='client';rf.querySelectorAll('button').forEach(b=>{const on=+b.dataset.r===r;b.classList.toggle('on',on);b.classList.toggle('active',on);b.setAttribute('aria-pressed',on);b.disabled=dis})}
 rf.addEventListener('click',e=>{const b=e.target.closest('[data-r]');if(b)setR(b.dataset.r)});
 (document.querySelector('#moreOpts .moBody')||$('desc'))[document.querySelector('#moreOpts .moBody')?'prepend':'before'](rf);rRender();
 $('rounds')?.addEventListener('input',rRender);
 // ---------- bowl height slider: first in the tuning list with a hint ----------
 function evBtn(){const el=$('evRate');if(!el||$('evNow'))return;const b=document.createElement('button');b.id='evNow';b.type='button';b.textContent='START THE MAP EVENT NOW';b.style.cssText='display:block;width:100%;min-height:44px;margin:8px 0 14px;border:1px solid var(--line2);color:var(--ink);letter-spacing:.12em';
  b.onclick=()=>{const ok=playing&&Net.role!=='client'&&MEV.force(room);b.textContent=ok?'STARTING…':Net.role==='client'?'ONLY THE HOST CAN DO THIS':playing?'WAIT FOR THE ROUND OR EVENT':'START A MATCH FIRST';setTimeout(()=>b.textContent='START THE MAP EVENT NOW',1600);if(ok){panel.close();if(paused)pause()}};el.closest('label').after(b)}
 setTimeout(evBtn,0);
 function placeBowl(){const el=$('bowlH');if(!el)return false;const lab=el.closest('label');if(lab&&!lab.dataset.ui){lab.dataset.ui=1;}return true}
 if(!placeBowl())setTimeout(placeBowl,500);
 // ---------- solo lobby overlay ----------
 const dlg=document.createElement('div');dlg.id='lobbyDlg';dlg.hidden=true;document.body.append(dlg);
 let pass=false,my=(typeof colPick!=='undefined'&&colPick.mine!=null)?colPick.mine:0,opener=null;
 function botCols(N,taken){const free=[...Array(8).keys()].filter(c=>!taken.includes(c));return free}
 function soloCols(){const N=count,f=botCols(N,[my]),c=[my];for(let i=1;i<N;i++)c.push(f[i-1]);return c}
 function soloRender(){const P=pal(),cols=soloCols();
  dlg.innerHTML='<div role="dialog" aria-modal="true" aria-labelledby="lbT"><h2 id="lbT">LOBBY</h2><p>'+count+' seats · '+ue($('realm').value)+(cfg.rounds?' · '+cfg.rounds+' rounds':'')+'. Pick your colour; bots take the rest.</p>'+
   '<div class="swatches" role="radiogroup" aria-label="Your colour">'+P.slice(0,8).map((c,i)=>'<button type="button" role="radio" aria-checked="'+(i===my)+'" aria-label="'+CN[i]+'" data-c="'+i+'" class="'+(i===my?'on':'')+'" style="background:'+c+'"></button>').join('')+'</div>'+
   '<div class="lSlots">'+cols.map((c,i)=>'<div class="lSlot'+(i?'':' me')+'"><i style="background:'+P[c]+'"></i>'+(i?ue(N0?.[i]||names[i])+' <small>BOT · '+CN[c]+'</small>':'YOU <small>'+CN[c]+' · READY</small>')+'</div>').join('')+'</div>'+
   '<div class="lBtns"><button type="button" data-l="back">Back</button><button type="button" class="primary" data-l="go">START MATCH</button></div></div>';
  dlg.querySelector('.on')?.focus({preventScroll:true})}
 dlg.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.c!=null){my=+b.dataset.c;soloRender();return}
  if(b.dataset.l==='back')close();
  if(b.dataset.l==='go'){close();if(typeof pickColour==='function'){colPick.want={0:my};pickColour(0,my)}else room.col=soloCols();pass=true;try{$('go').click()}finally{pass=false}}});
 dlg.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close()}
  if(/^Arrow/.test(e.key)&&e.target.dataset?.c!=null){e.preventDefault();const d=/Right|Down/.test(e.key)?1:7;my=(my+d)%8;soloRender()}
  if(e.key==='Tab'){const f=[...dlg.querySelectorAll('button:not(:disabled)')],i=f.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();f.at(-1).focus()}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus()}}});
 function close(){dlg.hidden=true;opener?.focus?.({preventScroll:true})}
 $('go').addEventListener('click',e=>{
  if(pass||playing||Net.role||onlineMode)return;if(UIP.tut)return;
  e.stopImmediatePropagation();opener=$('go');ac??=new AudioContext();ac.resume();dlg.hidden=false;soloRender()},true);
 // ---------- online lobby: first-come colour picks (engine API: pickColour / colourTaken / colPick in p6) ----------
 const curMap=()=>{const m={};try{for(const [s,c] of Object.entries(colPick.want))m[s]=c}catch{}return m};
 if(typeof renderLobby==='function'){const _r=renderLobby;renderLobby=function(){const r=_r.apply(this,arguments);try{onlineUI()}catch(e){console.warn(e)}return r}}
 function onlineUI(){const box=$('lobby');if(!box||!onlineMode||!Net.role||playing)return;const P=pal(),map=curMap(),mySeat=Net.role==='client'?Net.seat:0,mine=Net.role==='client'?(map[mySeat]??colPick.mine):map[0];
  const taken=i=>typeof colourTaken==='function'?colourTaken(i,mySeat):Object.entries(map).some(([s,c])=>c===i&&+s!==mySeat);
  const seats=Object.keys(Net.humans||{}).map(Number).sort((a,b)=>a-b);
  let h='<div class="lSlots" style="margin-top:8px">'+seats.map(s=>{const c=map[s];return '<div class="lSlot'+(s===mySeat?' me':'')+'"><i style="background:'+(c!=null?P[c]:'#ffffff1c')+'"></i>'+ue(Net.humans[s])+'<small>'+(c!=null?CN[c]:'picking…')+(s===0?' · HOST':'')+'</small></div>'}).join('')+
   (count>seats.length?'<div class="lSlot"><i style="background:#ffffff1c"></i>'+(count-seats.length)+' BOTS<small>remaining colours</small></div>':'')+'</div>'+
   '<div class="lab" style="font-size:11px;letter-spacing:.16em;color:#a9acba">YOUR COLOUR · FIRST COME</div><div class="swatches" role="radiogroup" aria-label="Your colour">'+P.slice(0,8).map((c,i)=>{const t=taken(i);return '<button type="button" role="radio" data-oc="'+i+'" aria-checked="'+(i===mine)+'" aria-label="'+CN[i]+(t?' (taken)':'')+'" class="'+(i===mine?'on':'')+'" style="background:'+c+'" '+(t?'disabled':'')+'></button>'}).join('')+'</div>';
  box.querySelector('.lobPick')?.remove();const d=document.createElement('div');d.className='lobPick';d.innerHTML=h;box.append(d);
  box.querySelectorAll('.pl').forEach(el=>el.hidden=true)}
 document.addEventListener('click',e=>{const b=e.target.closest?.('[data-oc]');if(!b||b.disabled)return;const c=+b.dataset.oc,seat=Net.role==='client'?Net.seat:0;
  if(typeof pickColour==='function')pickColour(seat,c);my=c;renderLobby()});
 // ---------- pause menu: compact power-up legend ----------
 const pm=$('pauseMenu');if(pm){const box=document.createElement('div');box.className='pmLeg';pm.querySelector('small')?.before(box);
  new MutationObserver(()=>{if(!pm.hidden)box.innerHTML=UIP.puLegend()}).observe(pm,{attributes:true,attributeFilter:['hidden']})}
 return {open:()=>{dlg.hidden=false;soloRender()},get col(){return curMap()},rounds:setR}
})();

(()=>{const st=document.createElement('style');st.textContent='.awards{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.awards .aw{border:2px solid var(--pc);padding:4px 8px;font-size:12px}.awards .aw small{display:block;opacity:.7;font-size:10px;letter-spacing:.08em;text-transform:uppercase}#lobby .swatches{display:flex!important;grid-template-columns:none!important}#lobby .swatches>button{max-width:44px!important;max-height:44px!important;aspect-ratio:1}';document.head.appendChild(st)})();
