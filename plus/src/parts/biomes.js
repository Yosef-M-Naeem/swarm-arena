// ===== BIO: what belongs to which map. Every map has its own power ball, side ball, floor item and cards; nothing of it shows up on another map
// unless MIX MATCH is on (RULES.mix, Match options > Extras). Practice always mixes: there you try everything. =====
// sig = the power ball, side = second ball, pu = floor item, cards = names in CARDS (p1.js), say = one line for the start screen
const BIO=(()=>{
 const M={
  Volcano:{sig:'fb',side:'pt',pu:'bm',cards:['Ember','Inferno','Hot Potato','Metronome','Napalm']},
  Glacier:{sig:'fr',pu:'fz',cards:['Cold Snap','Snowball','Stasis Field']},
  City:{sig:'au',pu:'bn',cards:['Paycheck','Tip Jar','Piggy Bank','Bounty Hunter','Midas','Jackpot','Greed','Compound Interest']},
  Moon:{sig:'sm',side:'co',cards:['Smoke Signal','Featherweight','Moon Boots']},
  Space:{sig:'gv',side:'hv',pu:'mg',cards:['Singularity','Gravity Well','Black Hole','Event Horizon','Heavy Core']},
  Desert:{sig:'gh',pu:'sl',cards:['Mirage','Crit Lens','Time Dilation']},
  Jungle:{sig:'sp',side:'zz',pu:'mb',cards:['Seedling','Mitosis','Leech']},
  Reef:{sig:'sl',side:'mi',cards:['Sea Spray','Bank Shot','Echo Chamber','Perpetual Motion']}};
 const KEYS=Object.keys(M),any=l=>l[Math.floor(Math.random()*l.length)],of=r=>M[r?.biome]||M.Space,mixed=r=>!!r?.opt?.mix||r?.mode==='practice';
 const own={},ballOf={},puOf={};for(const k of KEYS){for(const n of M[k].cards)own[n]=k;for(const b of [M[k].sig,M[k].side])if(b)ballOf[b]=k;if(M[k].pu)puOf[M[k].pu]=k}
 ballOf.bu='City';ballOf.mr='Moon';
 const RET={Ember:'fb','Cold Snap':'fr',Paycheck:'au','Smoke Signal':'sm',Singularity:'gv',Mirage:'gh',Seedling:'sp','Sea Spray':'sl'}; // cards that turn every 8th return into the power ball
 const sig=r=>mixed(r)?M[any(KEYS)].sig:of(r).sig;
 // the balls that waves pick from
 function balls(r){const o=['md','md'];for(const k of mixed(r)?KEYS:[KEYS.includes(r.biome)?r.biome:'Space']){const m=M[k];for(let i=0;i<6;i++)o.push(m.sig);if(m.side)o.push(m.side,m.side)}return o}
 function items(r){const o=['sh','wd','hp','sg','sg'];for(const k of mixed(r)?KEYS:[r.biome])if(M[k]?.pu)o.push(M[k].pu,...(mixed(r)?[]:[M[k].pu]));return o}
 const card=(i,r=room)=>{const k=own[CARDS[i][0]];return !k||mixed(r)||k===r.biome};
 const name=k=>[...$('realm').options].find(o=>o.value===k)?.text||k;
 // ---------- gravity ball: bends the path of every other ball that comes near ----------
 const GR=190;
 function tick(r,dt){for(const q of r.balls){if(q.t!=='gv'||q.z>0||q.web||q.mn||q.dead)continue;
  for(const b of r.balls){if(b===q||b.z>0||b.cap>=0||b.web||b.mn||b.t==='gv'||b.t==='gi')continue;const dx=q.x-b.x,dy=q.y-b.y,d=Math.hypot(dx,dy);if(d>GR||d<26)continue;const f=Math.min(620,7e6/(d*d))*(1-d/GR*.5)*dt/d;b.vx+=dx*f;b.vy+=dy*f}}}
 // the item "power ball": the ball that rolls over it turns into the one of this map. It wears that ball's picture.
 const pic=()=>{const t=BALL_TYPES[M[themeKey()]?.sig||'gv'];return [t.ic||'ball','#'+t.col.toString(16).padStart(6,'0'),t.name]};
 Object.defineProperty(ICONS,'sg',{enumerable:true,value:{get col(){return pic()[1]},px:1,vec:'ball',draw(q,cx,cy,s,a=1){const p=pic();VEC.draw(q,p[0],cx,cy,Math.max(1,s)*8.4,p[1],a)},svg(c){const p=pic();return VEC.svg(p[0],c,p[1])},url:()=>ICONS.bn.url()}});
 PICKUPS.sg={get name(){return pic()[2]},g:'P',get col(){return pic()[1]}};PU_KEYS.push('sg');
 return {M,KEYS,own,ballOf,puOf,RET,sig,balls,items,card,name,tick,mixed,of}})();
