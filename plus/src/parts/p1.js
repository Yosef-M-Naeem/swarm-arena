</script><script>
// browser storage blocked: play with settings that last until the page closes
try{localStorage.length}catch{const s={};Object.defineProperties(s,{getItem:{value:k=>s[k]??null},setItem:{value:(k,v)=>{s[k]=String(v)}},removeItem:{value:k=>{delete s[k]}}});try{Object.defineProperty(window,'localStorage',{value:s,configurable:true})}catch{}}
// Holding the magnet slows you; every captured ball slows you more, and 5 balls pin you in place.
const MAGMAX=5,magSlow=(p,n)=>(p.mag&&!p.pulse?.55*Math.max(0,1-n*cardHeavy(p)/MAGMAX):1)*cardSpd(p); // card effects: held-ball weight and move speed
const $=id=>document.getElementById(id),panel=$('panel'),cfg={},defs={
// key: [name, min, max, step, default, unit, what it does]
rounds:['Rounds',1,15,1,15,'','Rounds in a match'],
ballR:['Balls per round',.25,3,.05,1.5,'×','How many balls each round has in total'],
waveMax:['Longest time from wave to wave',0,60,1,20,' s','Counted from the start of one wave to the start of the next. The next wave comes at the latest after this time, even with balls still in play, so waves can overlap. If the floor is empty sooner, it comes sooner. 0 = always wait until all balls are gone'],
wave:['Wave pace',.3,3,.05,2,'×','How quickly a new wave follows once the floor is empty. Higher = sooner'],
rate:['Pour speed',.2,3,.1,1.5,'×','How fast the balls of one wave fall out of the bowl after each other'],
speed:['Ball speed',.5,2,.05,1,'×','Normal speed of every ball'],
kick:['Wall bounce',1,1.6,.01,1.5,'×','Speed a ball gains when it bounces off a wall'],
bowlH:['Bowl height',60,320,5,115,'','Higher = balls take longer to land'],
move:['Paddle speed',120,1100,10,460,'','Normal movement'],
boost:['Boost speed',300,1700,10,1190,'','Movement while boosting'],
magRad:['Magnet radius',.5,2.5,.05,1,'×','How far away your magnet grabs balls'],
magCool:['Magnet cooldown',0,5,.1,.3,' s','Wait after you let go of the magnet without shooting'],
hold:['Shot charge time',.3,4,.1,1.5,' s','How long to hold balls for a full-strength shot. A full charge also makes the ball hot: +1 damage'],
power:['Shot strength',.25,2,.05,2,'×','How fast a charged shot flies'],
cool:['Shot cooldown',0,10,.5,2,' s','Wait after a shot before the magnet and the next shot work again'],
pulseRad:['Pulse radius',.5,2,.05,1,'×','How far away the pulse reaches'],
pulsePow:['Pulse strength',.25,2.5,.05,2.5,'×','How hard it pushes balls away'],
pulseHold:['Pulse charge time',.1,2,.05,.4,' s','How long to hold for a full pulse'],
pulseCool:['Pulse cooldown',0,6,.25,1,' s','Wait before the next pulse'],
evRate:['Event bar speed (0 = no events)',0,5,.25,1,'×','How fast the shared event bar fills'],
evDur:['Event length',30,60,5,45,' s','How long an event lasts'],
evMax:['Most balls in play during an event',2,20,1,8,'','New balls wait while this many are on the floor'],
ultDur:['Ultimate shield time',2,15,.5,10,' s','How long the big shield stays up'],
draftT:['Shop + card timer (0 = off)',0,60,5,30,' s','Time for the shop and the cards together'],
angle:['Camera height',32,90,1,35,'°','Low = 3D view, 90 = straight from above'],
fpHigh:['First person: view height',0,100,5,35,' %','Low = right behind your ship. High = you look down on it from above. Looking up or down in a match moves you around this height'],
fpFov:['First person: field of view',55,100,1,74,'°','Higher = you see more around you'],
fpSens:['First person: look speed',.3,3,.05,1,'×','How fast your head turns with the mouse or stick'],
tpBack:['Distance',40,600,5,170,'','Back and forth: how far the camera sits behind your ship'],
tpHigh:['Height',15,450,5,105,'','Up and down'],
tpSide:['Left / right',-200,200,5,0,'','Moves the camera beside the ship'],
tpTilt:['Tilt',-25,25,1,0,'°','Look a bit further up or down'],
tpFov:['Field of view',45,110,1,68,'°','Higher = you see more around you'],
tpLag:['Follow softness',0,100,5,25,' %','0 = glued to the ship. Higher = the camera glides after it'],
pix:['Pixel size',1,6,1,1,' px','Bigger = more retro']};
const TUNE=[['Rounds and waves','How many balls come, and when',['rounds','ballR','waveMax','wave','rate']],['Balls','How balls move',['speed','kick','bowlH']],['Paddle','How your ship moves',['move','boost']],
['Magnet and shot','Hold the magnet to catch balls, then fire them where you aim',['magRad','magCool','hold','power','cool']],['Pulse','A push without the magnet: throws every ball near you away, no aiming',['pulseRad','pulsePow','pulseHold','pulseCool']],
['Map events','Volcano, hurricane, black hole and the others',['evRate','evDur','evMax']],['Ultimate and shop','',['ultDur','draftT']],['Third-person camera','Behind your ship. Easiest to set during a match: press C',['tpBack','tpHigh','tpSide','tpTilt','tpFov','tpLag']],['Picture','Only changes how it looks for you',['angle','fpHigh','fpFov','fpSens','pix']]];
let saved={};try{saved=JSON.parse(localStorage.swarmRetro2||'{}');if(localStorage.swarmTune!=='4'){saved={};localStorage.swarmTune='4'}}catch{} // new defaults replace the old saved values once
function change(k,v){let a=defs[k];$(k).value=v;cfg[k]=+$(k).value;$(k+'Out').value=cfg[k]+a[5];try{localStorage.swarmRetro2=JSON.stringify(cfg)}catch{}}
$('sliders').innerHTML=TUNE.map(([t,d,L],i)=>'<details class="tune"'+(i?'':' open')+'><summary>'+t+(d?'<small>'+d+'</small>':'')+'</summary>'+L.map(k=>{const [name,min,max,step,,,hint]=defs[k];return '<label><div class="row">'+name+'<output id="'+k+'Out"></output></div><small>'+hint+'</small><input id="'+k+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'"></label>'}).join('')+'</details>').join('');
for(const [,,L] of TUNE)for(const k of L){change(k,saved?.[k]??defs[k][4]);$(k).oninput=e=>change(k,e.target.value)}
$('reset').onclick=()=>Object.keys(cfg).forEach(k=>change(k,defs[k][4]));
$('copy').onclick=async()=>{let t=TUNE.map(([g,,L])=>g+': '+L.map(k=>defs[k][0]+' '+$(k+'Out').value).join(', ')).join('\n');try{await navigator.clipboard.writeText(t);$('copy').textContent='Copied ✓';setTimeout(()=>$('copy').textContent='Copy values',1300)}catch{prompt('Copy values',t)}};

// ---------- Rogue upgrade cards: offered once between rounds, 3 at a time, better tiers in later rounds ----------
// PLUS (CARDS agent): coins, relics, curses, evolutions, set bonuses, foil editions, run modifiers and seeds.
// Run-time hooks (draft bar, shop, engine/net wrappers) live in meta_cards.js.
let count=8,deep=false,offers=[];
const CAT=[['PADDLE','#5becff'],['PULSE','#ff904f'],['MAGNET','#ff6eb0'],['CHARGE','#ffda52'],['SPEED','#6bfed1'],['POWER','#aea0ff'],['SPECIAL','#ff725f'],['DEFENSE','#69bcff'],['RETURN','#e1ff65'],['HEALTH','#61ff9d'],
 ['COIN','#f0c35a'],['CURSE','#c49ae0'],['EVOLVED','#f4efe3'],['RELIC','#e0a862'],['SET BONUS','#a9dc8f'],['RUN','#8fc3d9']];
const TIERS=[['COMMON','#9fb2d6'],['RARE','#3fd6ff'],['EPIC','#c77dff'],['LEGENDARY','#ffc42e'],['EVOLVED','#f4efe3'],['CURSED','#c49ae0'],['RELIC','#e0a862'],['RUN','#8fc3d9'],['SET','#a9dc8f']];
const heal=(p,n)=>p.lives=Math.min(9,p.lives+n),bleed=(p,n)=>p.lives=Math.max(1,p.lives-n);
// [name, text, tier, category, apply, meta?]  meta.k: curse | evo (meta.need) | relic (meta.cost) | set (meta.cat) | mod (meta.id)
const CARDS=[
 ['Stretch','Paddle width +15%',0,0,p=>p.m.width+=.15],
 ['Flux Coil','Magnet reach +25',0,2,p=>p.m.reach+=25],
 ['Quick Draw','Shot charge time −20%',0,3,p=>p.m.charge+=.2],
 ['Afterburner','Move speed +15%',0,4,p=>p.m.speed+=.15],
 ['Capacitor','Fire cooldown −25%',0,5,p=>p.m.cool+=.25],
 ['Patch Kit','Restore 1 life',0,9,p=>heal(p,1)],
 ['Spring Rail','Paddle returns +10% speed',0,8,p=>p.m.rico+=.1],
 ['Shockwave','Pulse radius +25% · all blasts +10%',1,1,p=>{p.m.pulseR+=.25;p.m.shot+=.1}],
 ['Aegis','Block the next 2 goals',1,7,p=>p.guard+=2],
 ['Ricochet','Paddle returns +18% speed',1,8,p=>p.m.rico+=.18],
 ['Long Rail','Paddle width +25%',1,0,p=>p.m.width+=.25],
 ['Twin Coil','Aimed shots fly 25% faster',1,2,p=>p.m.shot+=.25],
 ['Nitro','Move speed +25%',1,4,p=>p.m.speed+=.25],
 ['Field Medic','Restore 2 lives',1,9,p=>heal(p,2)],
 ['Hot Potato','You launch a 6 s bomb. Whoever touched it last loses 2 lives. Reload 20 s',2,6,p=>p.m.bomb=1],
 ['Heat Seeker','Aimed shots curve onto the goal you aim at',2,3,p=>p.m.seek=1],
 ['Magnet Storm','Magnet reach +45 · charge −25%',2,2,p=>{p.m.reach+=45;p.m.charge+=.25}],
 ['Inferno','Full-charge shots deal +1 damage',2,1,p=>p.m.dmg+=1],
 ['Stasis Field','Cold air slows balls near your goal by 35%',2,7,p=>p.m.slow=1],
 ['Overclock','Cooldown −40% · move +15%',2,5,p=>{p.m.cool+=.4;p.m.speed+=.15}],
 ['Phoenix','Once: knocked out? Come back with 2 lives and 3 seconds of shield',3,9,p=>p.m.phoenix++],
 ['Fortress','Block the next 4 goals · +1 life',3,7,p=>{p.guard+=4;heal(p,1)}],
 ['Black Hole','Magnet reach +90',3,2,p=>p.m.reach+=90],
 ['Railgun','Aimed shots +50% speed · charge −50%',3,1,p=>{p.m.shot+=.5;p.m.charge+=.5}],
 ['Titan','Paddle width +40% · returns +15%',3,0,p=>{p.m.width+=.4;p.m.rico+=.15}],
 // --- PLUS: new upgrade cards ---
 ['Tip Jar','Every 4th return pays 1 coin',0,10,p=>{}],
 ['Featherweight','Balls you hold slow you half as much',0,2,p=>{}],
 ['Bank Shot','Balls you last touched gain +12% speed off walls',0,8,p=>{}],
 ['Piggy Bank','+4 coins now · interest cap +2',0,10,p=>{p.m.coin+=4;p.m.icap+=2}],
 ['Spite','Losing a life gives you 1 shield (up to 3)',0,7,p=>{}],
 ['Warm Up','Every round starts with at least 1 shield',0,7,p=>p.guard=Math.max(p.guard,1)],
 ['Metronome','Every 6th return becomes a hot 2-damage ball',1,3,p=>{}],
 ['Leech','Each life you knock off: 1 in 3 chance to heal 1',1,9,p=>{}],
 ['Cornered','At 1 life: paddle +35% and move +30%',1,6,p=>{}],
 ['Echo Chamber','Shots that carry 3+ balls refund half the cooldown',1,5,p=>{}],
 ['Bounty Hunter','+2 coins for every life you knock off',1,10,p=>{}],
 ['Momentum','Move speed +4% for every round cleared (max +40%)',1,4,p=>{}],
 ['Mitosis','Every 10th return splits the ball in two',2,6,p=>{}],
 ['Snowball','Paddle width +1% per 5 returns this run (max +40%)',2,0,p=>{}],
 ['Crit Lens','1 in 5 returns becomes a hot 2-damage ball',2,3,p=>{}],
 ['Midas','Interest doubled · +1 coin per relic each round',2,10,p=>{}],
 ['Gravity Well','Balls flying at your goal bend toward your paddle',2,7,p=>{}],
 ['Juggernaut','Balls you hold never slow you · shots +25%',3,2,p=>p.m.shot+=.25],
 ['Jackpot','Every 2nd return pays 1 coin · shop 25% off',3,10,p=>{}],
 ['Time Dilation','Balls in your half move 30% slower',3,7,p=>{}],
 // --- one for each map: its power ball ---
 ['Ember','Every 8th return becomes a fireball',1,6,p=>{}],
 ['Cold Snap','Every 8th return becomes a freeze ball',1,6,p=>{}],
 ['Paycheck','Every 8th return becomes a money ball',1,6,p=>{}],
 ['Smoke Signal','Every 8th return becomes a smoke ball',1,6,p=>{}],
 ['Singularity','Every 8th return becomes a gravity ball',1,6,p=>{}],
 ['Mirage','Every 8th return becomes a mirage ball',1,6,p=>{}],
 ['Seedling','Every 8th return becomes a seed ball',1,6,p=>{}],
 ['Sea Spray','Every 8th return becomes a slippery ball',1,6,p=>{}],
 ['Moon Boots','Move speed +20% · pulse radius +20%',2,4,p=>{p.m.speed+=.2;p.m.pulseR+=.2}],
 // --- cursed cards: strong upside, real downside (offered from round 3) ---
 ['Glass Rail','Paddle width +45% · lose 2 lives now',5,11,p=>{p.m.width+=.45;bleed(p,2)},{k:'curse'}],
 ['Blood Pact','Hot shots deal +2 damage · lose 1 life now',5,11,p=>{p.m.dmg+=2;bleed(p,1)},{k:'curse'}],
 ['Heavy Core','Aimed shots +40% speed · move −15%',5,11,p=>p.m.shot+=.4,{k:'curse'}],
 ['Greed','+10 coins now · shop prices +2',5,11,p=>{p.m.coin+=10;p.m.px+=2},{k:'curse'}],
 ['Short Fuse','Cooldowns −50% · paddle width −15%',5,11,p=>{p.m.cool+=.5;p.m.width-=.15},{k:'curse'}],
 ['Hex Magnet','Magnet reach +60 · held balls slow you twice as much',5,11,p=>p.m.reach+=60,{k:'curse'}],
 ['Gambler','Rerolls are free · lose 1 life now',5,11,p=>{bleed(p,1);p.m.fr=99},{k:'curse'}],
 // --- evolutions: own both cards and this can show up ---
 ['Smart Missile','Every shot you fire is hot · aimed shots seek',4,12,p=>p.m.seek=1,{k:'evo',need:['Heat Seeker','Railgun']}],
 ['Event Horizon','Balls in your half crawl · magnet reach +40',4,12,p=>p.m.reach+=40,{k:'evo',need:['Black Hole','Gravity Well']}],
 ['Bastion','Every round starts with at least 3 shields',4,12,p=>p.guard=Math.max(p.guard,3),{k:'evo',need:['Aegis','Fortress']}],
 ['Firebird','Phoenix recharges every 3 rounds · +1 life',4,12,p=>{p.m.phoenix=Math.max(1,p.m.phoenix);heal(p,1)},{k:'evo',need:['Phoenix','Field Medic']}],
 ['Napalm','Bomb reload 20 s → 8 s · +1 hot damage',4,12,p=>p.m.dmg+=1,{k:'evo',need:['Hot Potato','Inferno']}],
 ['Perpetual Motion','Returns +20% · wall boosts doubled',4,12,p=>p.m.rico+=.2,{k:'evo',need:['Ricochet','Bank Shot']}],
 ['Hivemind','Held balls never slow you · reach +30',4,12,p=>p.m.reach+=30,{k:'evo',need:['Magnet Storm','Twin Coil']}],
 ['Compound Interest','Interest cap 10 · +5 coins now',4,12,p=>{p.m.icap+=7;p.m.coin+=5},{k:'evo',need:['Piggy Bank','Midas']}],
 // --- relics: bought in the shop between rounds ---
 ['Lucky Die','1 free reroll every round',6,13,p=>p.m.fr+=1,{k:'relic',cost:5}],
 ['Fourth Card','Every draft offers 4 cards',6,13,p=>{},{k:'relic',cost:8}],
 ['Loaded Dice','Rarer cards show up sooner',6,13,p=>{},{k:'relic',cost:7}],
 ['Coupon','Shop prices −1',6,13,p=>p.m.px-=1,{k:'relic',cost:4}],
 ['Iron Heart','+1 life now and every 4th round',6,13,p=>heal(p,1),{k:'relic',cost:6}],
 ['Magnetic Boots','Move +10% · held balls slow you 25% less',6,13,p=>{},{k:'relic',cost:5}],
 ['Spare Battery','Cooldowns −15%',6,13,p=>p.m.cool+=.15,{k:'relic',cost:6}],
 ['Prism','Foil cards three times as likely',6,13,p=>{},{k:'relic',cost:5}],
 ['Abacus','+1 coin per round for each life above 3',6,13,p=>{},{k:'relic',cost:5}],
 ['Eraser','+2 banishes',6,13,p=>p.m.ban+=2,{k:'relic',cost:3}],
 ['Mirror Shard','The next card you pick counts twice',6,13,p=>{cc(p).dup=1},{k:'relic',cost:9}],
 ['Thorn Crown','Lose a life: +2 coins and the attacker loses 20 points',6,13,p=>{},{k:'relic',cost:6}],
 // --- set bonuses: granted automatically for 3 cards of one category ---
 ['Steel Wall','Set bonus · 3 PADDLE cards: width +15%',8,14,p=>p.m.width+=.15,{k:'set',cat:0}],
 ['Thunderclap','Set bonus · 3 PULSE cards: pulse radius +25%',8,14,p=>{p.m.pulseR+=.25;p.m.shot+=.1},{k:'set',cat:1}],
 ['Lodestone','Set bonus · 3 MAGNET cards: reach +35',8,14,p=>p.m.reach+=35,{k:'set',cat:2}],
 ['Hair Trigger','Set bonus · 3 CHARGE cards: charge −20%',8,14,p=>p.m.charge+=.2,{k:'set',cat:3}],
 ['Slipstream','Set bonus · 3 SPEED cards: move +15%',8,14,p=>p.m.speed+=.15,{k:'set',cat:4}],
 ['Dynamo','Set bonus · 3 POWER cards: cooldown −20%',8,14,p=>p.m.cool+=.2,{k:'set',cat:5}],
 ['Wildcard','Set bonus · 3 SPECIAL cards: +1 hot damage, +5 coins',8,14,p=>{p.m.dmg+=1;p.m.coin+=5},{k:'set',cat:6}],
 ['Bulwark','Set bonus · 3 DEFENSE cards: +3 shields',8,14,p=>p.guard+=3,{k:'set',cat:7}],
 ['Rebound','Set bonus · 3 RETURN cards: returns +15%',8,14,p=>p.m.rico+=.15,{k:'set',cat:8}],
 ['Vital','Set bonus · 3 HEALTH cards: +2 lives',8,14,p=>heal(p,2),{k:'set',cat:9}],
 ['Treasury','Set bonus · 3 COIN cards: +8 coins, interest cap +2',8,14,p=>{p.m.coin+=8;p.m.icap+=2},{k:'set',cat:10}],
 // --- run modifiers: picked on the menu, applied to human players at the start ---
 ['Glass Cannon','Run: start with 3 lives · hot shots +1 damage · shots +20%',7,15,p=>{p.lives=3;p.m.dmg+=1;p.m.shot+=.2},{k:'mod',id:'glass'}],
 ['High Roller','Run: start with 12 coins · shop prices +1',7,15,p=>{p.m.coin+=12;p.m.px+=1},{k:'mod',id:'roller'}],
 ['Legend Rush','Run: rare cards come two rounds early · start with 4 lives',7,15,p=>p.lives=4,{k:'mod',id:'legend'}],
 ['Cursed Run','Run: every draft holds a curse · +2 coins a round',7,15,p=>{},{k:'mod',id:'cursed'}],
 ['Wide Draft','Run: 4 cards every draft · no shop',7,15,p=>{},{k:'mod',id:'wide'}],
 ['Iron Wall','Run: start with 3 shields · paddle −15%',7,15,p=>{p.guard+=3;p.m.width-=.15},{k:'mod',id:'iron'}],
 ['Pauper','Run: no coins · 1 free reroll a round · 6 banishes',7,15,p=>{p.m.fr+=1;p.m.ban+=3},{k:'mod',id:'pauper'}],
];
const CI={};CARDS.forEach((c,i)=>CI[c[0]]=i);
const kindOf=i=>CARDS[i]?.[5]?.k||'card',has=(p,n)=>p.taken.has(CI[n]);
// Run state: modifier id ('none' or a mod id), seed for offers/shop. 'daily' = date seed + modifier of the day.
const RUN={mod:'none',pick:'none',seed:1};
const RUN_MODS=[['none','Standard','No modifier'],...CARDS.filter(c=>c[5]?.k==='mod').map(c=>[c[5].id,c[0],c[1].replace('Run: ','')]),['daily','Daily Challenge','Same seed for everyone today, with a modifier of the day']];
// Tier odds (common, rare, epic, legendary) by the round just cleared
const ODDS=[[72,25,3,0],[50,36,12,2],[30,40,24,6],[16,38,36,10],[6,30,44,20],[0,22,46,32],[0,10,42,48]];
const newMods=()=>({width:0,reach:0,charge:0,speed:0,cool:0,rico:0,pulseR:0,shot:0,bomb:0,seek:0,dmg:0,slow:0,phoenix:0,coin:0,rr:0,fr:0,ban:3,stk:0,px:0,icap:0});
const shieldR=p=>width(p)*2.5; // ultimate shield radius: 2.5 paddle half-widths
const padLim=p=>Math.max(1,room.c.G-width(p)-10); // paddle never clips into the corner posts / goal wall
const width=p=>room.c.PW*Math.max(.4,(1+p.m.width+cardWid(p))*(1-BREAKER.STEP*(p.brk||0))),reach=p=>(width(p)+45+p.m.reach)*(cfg.magRad||1),pulseRange=p=>140*(1+p.m.pulseR)*(cfg.pulseRad||1),charge=p=>cfg.hold*Math.max(.25,1-p.m.charge),pulseCharge=p=>(cfg.pulseHold||.4)*Math.max(.25,1-p.m.charge);
// Dynamic card effects that both host and guests compute from synced state (lives, taken, m, room.lv)
function cardWid(p){let w=0;if(!p.taken?.size)return 0;if(p.lives===1&&has(p,'Cornered'))w+=.35;if(has(p,'Snowball'))w+=Math.min(.4,(p.m.stk||0)*.01);return w}
function cardSpd(p){let s=1;if(!p.taken?.size)return 1;if(has(p,'Momentum'))s*=1+Math.min(.4,.04*((room?.lv||1)-1));if(p.lives===1&&has(p,'Cornered'))s*=1.3;if(has(p,'Heavy Core'))s*=.85;if(has(p,'Magnetic Boots'))s*=1.1;return s}
function cardHeavy(p){if(!p.taken?.size)return 1;if(has(p,'Juggernaut')||has(p,'Hivemind'))return 0;let h=1;if(has(p,'Featherweight'))h*=.5;if(has(p,'Magnetic Boots'))h*=.75;if(has(p,'Hex Magnet'))h*=2;return h}
function touch(b,s){if(b.last!==s){b.prev=b.last;b.last=s}}
function usable(p,i){return !p.taken.has(i)&&BIO.card(i)&&(CARDS[i][3]!==9||p.lives<9)}
// Seeded randomness: same seed + seat + round + reroll count = same offers
function rng(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function cardRng(...k){let h=RUN.seed|0;for(const v of k)h=Math.imul(h^(v|0),2654435761)+0x9e3779b9|0;return rng(h)}
const cc=p=>p.cc||(p.cc={banned:new Set(),foil:new Set(),shop:[],bought:[],shopLv:-1,dry:0,dryLv:-1,hits:0,dup:0,cash:null,n:0});
const seatOf=p=>room.P.indexOf(p),isHuman=p=>{const s=seatOf(p);return s>=0&&!!room.seats[s]};
const setCount=(p,cat)=>{let n=0;for(const i of p.taken)if(CARDS[i][3]===cat&&CARDS[i][2]<4)n++;return n};
const nOffers=p=>isHuman(p)&&(RUN.mod==='wide'||has(p,'Fourth Card'))?4:3;
function rollTier(R,odds){let roll=R()*100,t=0;while(t<3&&roll>=odds[t]){roll-=odds[t];t++}return t}
function drawCard(p,R,t,out){
 for(let d=0;d<4;d++)for(const tt of [t+d,t-d]){
  if(tt<0||tt>3)continue;
  const pool=CARDS.map((_,i)=>i).filter(i=>CARDS[i][2]===tt&&kindOf(i)==='card'&&usable(p,i)&&!out.includes(i)&&!cc(p).banned.has(i));
  pool.push(...pool.filter(i=>BIO.own[CARDS[i][0]])); // the map's own cards come up more often
  if(pool.length)return pool[Math.floor(R()*pool.length)]}
 return -1}
function offerFor(p,lv){
 const x=cc(p),s=seatOf(p),hu=isHuman(p),R=cardRng(s,lv,p.m.rr|0,x.n++);
 const odds=ODDS[Math.max(0,Math.min(ODDS.length-1,lv-1+(has(p,'Loaded Dice')?1:0)+(hu&&RUN.mod==='legend'?2:0)))],out=[];
 for(let k=0,n=nOffers(p);k<n;k++){const i=drawCard(p,R,rollTier(R,odds),out);if(i>=0)out.push(i)}
 // pity: three drafts in a row without a rare guarantees one
 if(x.dryLv!==lv){x.dryLv=lv;if(x.dry>=3&&out.length&&!out.some(i=>CARDS[i][2]>0)){const i=drawCard(p,R,1+Math.floor(R()*2),out);if(i>=0)out[0]=i}x.dry=out.some(i=>CARDS[i][2]>0)?0:x.dry+1}
 // evolutions: own both parts and it can take the last slot
 const evo=CARDS.map((_,i)=>i).filter(i=>kindOf(i)==='evo'&&BIO.card(i)&&!p.taken.has(i)&&!x.banned.has(i)&&CARDS[i][5].need.every(n=>has(p,n)));
 let ev=0;if(evo.length&&out.length&&R()<.65){out[out.length-1]=evo[Math.floor(R()*evo.length)];ev=1}
 // curses: from round 3, sometimes (always on a Cursed Run)
 const cur=CARDS.map((_,i)=>i).filter(i=>kindOf(i)==='curse'&&BIO.card(i)&&!p.taken.has(i)&&!x.banned.has(i));
 if(lv>=3&&out.length>=2&&cur.length&&(hu&&RUN.mod==='cursed'||R()<.22))out[out.length-1-ev]=cur[Math.floor(R()*cur.length)];
 x.foil=new Set(out.filter(i=>CARDS[i][2]<4&&R()<(has(p,'Prism')?.18:.06)));
 if(x.shopLv!==lv){x.shopLv=lv;x.bought=[];x.shop=[];
  if(!(hu&&(RUN.mod==='wide'||RUN.mod==='pauper'))){const RS=cardRng(s,lv,777),pool=CARDS.map((_,i)=>i).filter(i=>kindOf(i)==='relic'&&!p.taken.has(i));
   for(let k=0;k<2&&pool.length;k++)x.shop.push(pool.splice(Math.floor(RS()*pool.length),1)[0]);x.shop.push(-1)}}
 if(s>=0&&!hu&&out.length)return [botPick(p,out)];
 return out
}
// Bots draft with a plan: evolutions first, then their sets, avoid curses when low, heal when hurt
function botPick(p,out){let best=out[0],bs=-1e9;for(const i of out){const c=CARDS[i];let v=c[2]*2+setCount(p,c[3])*1.5+Math.random()*2;
 if(kindOf(i)==='evo')v+=9;if(kindOf(i)==='curse')v=p.lives>4?v-2:-9;if(c[3]===9)v+=6-p.lives;if(v>bs){bs=v;best=i}}return best}
function grant(p,i){
 const x=cc(p),c=CARDS[i];let n=1;
 if(c[2]<4){if(x.foil.has(i))n++;if(x.dup&&kindOf(i)==='card'){n++;x.dup=0}}
 for(let k=0;k<n;k++)c[4](p);p.taken.add(i);p.picks++;
 if(c[2]<4){const sb=CARDS.findIndex(q=>q[5]?.k==='set'&&q[5].cat===c[3]);if(sb>=0&&!p.taken.has(sb)&&setCount(p,c[3])>=3){CARDS[sb][4](p);p.taken.add(sb);x.lastSet=sb;room.ev.push(['cfx',...cardSpot(p),seatOf(p),'set'])}}
 if(kindOf(i)==='evo')room.ev.push(['cfx',...cardSpot(p),seatOf(p),'evo']);
 const lim=room.c.G-width(p);p.u=Math.max(-lim,Math.min(lim,p.u))}
const cardSpot=p=>{const s=Math.max(0,seatOf(p)),c=room.c;return [Math.round(p.u*c.cs[s]-c.PY*c.sn[s]),Math.round(p.u*c.sn[s]+c.PY*c.cs[s])]};

function upgradeCard(i,j){
 const [n,txt,t,cat]=CARDS[i],[type,tone]=CAT[cat],[tn,tc]=TIERS[t];
