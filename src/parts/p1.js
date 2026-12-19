</script><script>
// Holding the magnet slows you; every captured ball slows you more, and 5 balls pin you in place.
const MAGMAX=5,magSlow=(p,n)=>p.mag&&!p.pulse?.55*Math.max(0,1-n/MAGMAX):1;
const $=id=>document.getElementById(id),panel=$('panel'),cfg={},defs={
angle:['Camera elevation',32,90,1,35,'°'],move:['Paddle speed',120,1100,10,460,''],boost:['Boost speed',300,1700,10,1040,''],speed:['Ball speed',.5,2,.05,.85,'×'],wave:['Wave pace',.3,2,.05,1,'×'],rate:['Launch rate',.2,3,.1,1,'×'],power:['Blast power',.25,2,.05,1.5,'×'],hold:['Full charge',.3,4,.1,1.5,' s'],cool:['Power cooldown',0,10,.5,2,' s'],pulseHold:['Pulse charge',.1,2,.05,.4,' s'],pulsePow:['Pulse power',.25,2.5,.05,1,'×'],pulseRad:['Pulse radius',.5,2,.05,1,'×'],pulseCool:['Pulse cooldown',0,6,.25,1,' s'],kick:['Wall bounce kick',1,1.6,.01,1.33,'×'],pix:['Pixel size',1,6,1,1,' px']};
let saved={};try{saved=JSON.parse(localStorage.swarmRetro2||'{}')}catch{}
function change(k,v){let a=defs[k];$(k).value=v;cfg[k]=+$(k).value;$(k+'Out').value=cfg[k]+a[5];try{localStorage.swarmRetro2=JSON.stringify(cfg)}catch{}}
for(let [k,[name,min,max,step,v]] of Object.entries(defs)){
$('sliders').insertAdjacentHTML('beforeend','<label><div class="row">'+name+'<output id="'+k+'Out"></output></div><input id="'+k+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'"></label>');
change(k,saved?.[k]??v);$(k).oninput=e=>change(k,e.target.value)}
$('reset').onclick=()=>Object.keys(cfg).forEach(k=>change(k,defs[k][4]));
$('copy').onclick=async()=>{let t=Object.keys(cfg).map(k=>defs[k][0]+' '+$(k+'Out').value).join(', ');try{await navigator.clipboard.writeText(t);$('copy').textContent='Copied ✓';setTimeout(()=>$('copy').textContent='Copy values',1300)}catch{prompt('Copy values',t)}};

// ---------- Rogue upgrade cards: offered once between rounds, 3 at a time, better tiers in later rounds ----------
let count=8,deep=false,offers=[];
const CAT=[['PADDLE','#5becff'],['PULSE','#ff904f'],['MAGNET','#ff6eb0'],['CHARGE','#ffda52'],['SPEED','#6bfed1'],['POWER','#aea0ff'],['SPECIAL','#ff725f'],['DEFENSE','#69bcff'],['RETURN','#e1ff65'],['HEALTH','#61ff9d']];
const TIERS=[['COMMON','#9fb2d6'],['RARE','#3fd6ff'],['EPIC','#c77dff'],['LEGENDARY','#ffc42e']];
const heal=(p,n)=>p.lives=Math.min(9,p.lives+n);
// [name, text, tier, category, apply]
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
 ['Hot Potato','F launches a 6 s bomb. Whoever touched it last loses a life. Reload 20 s',2,6,p=>p.m.bomb=1],
 ['Heat Seeker','Aimed shots curve onto the goal you aim at',2,3,p=>p.m.seek=1],
 ['Magnet Storm','Magnet reach +45 · charge −25%',2,2,p=>{p.m.reach+=45;p.m.charge+=.25}],
 ['Inferno','Full-charge shots deal +1 damage',2,1,p=>p.m.dmg+=1],
 ['Stasis Field','Balls near your goal slow down 35%',2,7,p=>p.m.slow=1],
 ['Overclock','Cooldown −40% · move +15%',2,5,p=>{p.m.cool+=.4;p.m.speed+=.15}],
 ['Phoenix','Once: come back with 2 lives when knocked out',3,9,p=>p.m.phoenix=1],
 ['Fortress','Block the next 4 goals · +1 life',3,7,p=>{p.guard+=4;heal(p,1)}],
 ['Black Hole','Magnet reach +90',3,2,p=>p.m.reach+=90],
 ['Railgun','Aimed shots +50% speed · charge −50%',3,1,p=>{p.m.shot+=.5;p.m.charge+=.5}],
 ['Titan','Paddle width +40% · returns +15%',3,0,p=>{p.m.width+=.4;p.m.rico+=.15}],
];
// Tier odds (common, rare, epic, legendary) by the round just cleared
const ODDS=[[72,25,3,0],[50,36,12,2],[30,40,24,6],[16,38,36,10],[6,30,44,20],[0,22,46,32],[0,10,42,48]];
const newMods=()=>({width:0,reach:0,charge:0,speed:0,cool:0,rico:0,pulseR:0,shot:0,bomb:0,seek:0,dmg:0,slow:0,phoenix:0});
const width=p=>room.c.PW*(1+p.m.width),reach=p=>width(p)+45+p.m.reach,pulseRange=p=>210*(1+p.m.pulseR)*(cfg.pulseRad||1),charge=p=>cfg.hold*Math.max(.25,1-p.m.charge),pulseCharge=p=>(cfg.pulseHold||.4)*Math.max(.25,1-p.m.charge);
function touch(b,s){if(b.last!==s){b.prev=b.last;b.last=s}}
function usable(p,i){return !p.taken.has(i)&&(CARDS[i][3]!==9||p.lives<9)}
function offerFor(p,lv){
 const odds=ODDS[Math.min(ODDS.length-1,lv-1)],out=[];
 for(let k=0;k<3;k++){
  let roll=Math.random()*100,t=0;while(t<3&&roll>=odds[t]){roll-=odds[t];t++}
  search:for(let d=0;d<4;d++)for(const tt of [t+d,t-d]){
   if(tt<0||tt>3)continue;
   const pool=CARDS.map((_,i)=>i).filter(i=>CARDS[i][2]===tt&&usable(p,i)&&!out.includes(i));
   if(pool.length){out.push(pool[Math.floor(Math.random()*pool.length)]);break search}
  }
 }
 return out
}
function grant(p,i){CARDS[i][4](p);p.taken.add(i);p.picks++;const lim=room.c.G-width(p);p.u=Math.max(-lim,Math.min(lim,p.u))}

function upgradeCard(i,j){
 const [n,txt,t,cat]=CARDS[i],[type,tone]=CAT[cat],[tn,tc]=TIERS[t];
