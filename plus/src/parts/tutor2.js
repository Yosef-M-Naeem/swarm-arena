// ===== BALLINFO: one list of all balls and one of all map events, with pictures. The tutorial and How to play both show it, so the texts live in one place. =====
// does = what it does, act = what you do. Damage comes from BALL_TYPES. Keep every line short: people read it while a ball is on its way.
const BALLINFO=(()=>{
 const B={
  au:{does:'Score with it: you steal a coin',act:'CATCH AND SHOOT'},
  md:{tag:'+1 life',does:'Block it: you get a life back',act:'BLOCK'},
  su:{does:'3rd shot at the same rival. Twice as big',act:'SHOOT'},
  fb:{does:'Burns through two lives',act:'BLOCK'},
  fr:{does:'In your goal it freezes you for 2 seconds',act:'BLOCK'},
  pt:{does:'It ticks. The last one to touch it loses a life',act:'HIT IT AWAY'},
  hv:{does:'Slow, but it hits hard. Slips out of a magnet',act:'BLOCK'},
  gi:{does:'Takes all your lives but one',act:'BLOCK OR PULSE'},
  mr:{does:'From the meteor shower. Big and slow',act:'BLOCK'},
  gv:{does:'Pulls other balls out of their path',act:'WATCH THE OTHERS'},
  sm:{does:'Bursts into smoke when it hits a ship. The smoke hides balls',act:'CATCH OR PULSE'},
  co:{does:'Very fast',act:'BE THERE EARLY'},
  zz:{does:'Zigzags on the way',act:'WAIT, THEN BLOCK'},
  gh:{does:'Vanishes for a moment, again and again',act:'REMEMBER ITS PATH'},
  sl:{does:'A magnet cannot catch it',act:'BLOCK OR PULSE'},
  sp:{does:'Turns into 3 balls when a ship blocks it',act:'CATCH'},
  mi:{does:'Small and fast. 3 in your goal cost a life',act:'BLOCK'},
  bu:{does:'From the mafia. 3 in your goal cost a life',act:'KNOCK IT BACK'},
  hot:{name:'Hot ball',col:0xf2622c,dmg:2,does:'From a fully charged shot. Costs 1 life more for 3 seconds',act:'BLOCK'},
  brk:{name:'Breaker',col:0xf58a3a,dmg:2,does:'A fully charged shot. Only blocking it breaks both ends off your ship',act:'PULSE OR CATCH'},
  bomb:{name:'Bomb',col:0xd83a3a,dmg:3,does:'Blinks. Blows up after 5 seconds or in a goal. The last rival to touch it loses 3 lives',act:'HIT IT AWAY'}};
 const GROUPS=[['On every map',['md','su','brk','hot','gi']],['Only on one map',['fb','pt','bomb','fr','au','bu','sm','co','mr','gv','hv','gh','sp','zz','sl','mi']]];
 const map=k=>k==='bomb'?'Volcano':BIO.ballOf[k];
 const hex=c=>'#'+c.toString(16).padStart(6,'0'),get=k=>({...BALL_TYPES[k],...B[k]}),dm=k=>{const d=get(k).dmg??1;return B[k].tag||(d===0?'no damage':d<1?'⅓ life':d===1?'1 life':d+' lives')};
 // the ball as it looks in the arena: a sphere in its colour with a ring round it, the same badge above it, and a hint of how it flies
 function pic(k,cls=''){const d=get(k),c=hex(d.col),r=Math.max(8,Math.min(20,(d.r||10)*1.1)),y=d.ic||k==='bomb'||k==='pt'?39:33,R=r*1.55,id='bi'+cls+k,ring=f=>'<path d="M'+(32-R)+' '+y+'A'+R+' '+R*.42+' 0 0 '+f+' '+(32+R)+' '+y+'" fill="none" stroke="'+c+'" stroke-width="'+(r*.3).toFixed(1)+'"/>';
  const ball=(x,yy,q,o=1)=>'<circle cx="'+x+'" cy="'+yy+'" r="'+q+'" fill="url(#'+id+')" opacity="'+o+'"/>',line=p=>'<path d="'+p+'" fill="none" stroke="'+c+'" stroke-width="2.5" stroke-dasharray="1 5" stroke-linecap="round"/>';
  const how={co:'<path d="M4 '+(y-15)+'L32 '+(y-7)+'v14z" fill="'+c+'" opacity=".5"/>',fb:'<path d="M5 '+(y-13)+'L31 '+(y-12)+'v23z" fill="'+c+'" opacity=".55"/>',hot:'<path d="M5 '+(y-13)+'L31 '+(y-11)+'v22z" fill="'+c+'" opacity=".55"/>',bu:'<path d="M3 '+(y-4)+'L30 '+(y-6)+'v12z" fill="'+c+'" opacity=".6"/>',
   zz:line('M6 8L20 20 8 34 24 32'),sp:ball(10,48,6,.7)+ball(54,48,6,.7),mi:ball(12,22,7,.75)+ball(51,46,7,.75),
   brk:'<g fill="'+c+'">'+Array.from({length:9},(_,i)=>'<path d="M29 '+(y-r-1)+'h6l-3-'+(i%2?7:11)+'z" transform="rotate('+i*40+' 32 '+y+')"/>').join('')+'</g>'}[k]||'';
  const badge=ic=>'<circle cx="32" cy="12" r="11" fill="#0b0d15"/><svg x="24" y="4" width="16" height="16" viewBox="0 0 24 24" style="color:'+c+';fill:currentColor;stroke:none">'+VEC.inner(ic)+'</svg>';
  return '<svg class="bPic '+cls+'" viewBox="0 0 64 64" aria-hidden="true" style="stroke:none"><defs><radialGradient id="'+id+'" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="'+c+'"/><stop offset="1" stop-color="'+c+'" stop-opacity=".55"/></radialGradient></defs>'+(k==='brk'?'':ring(1))+how+'<circle cx="32" cy="'+y+'" r="'+r+'" fill="#0b0d15"/>'+'<circle cx="32" cy="'+y+'" r="'+r+'" fill="url(#'+id+')"'+(k==='gh'?' opacity=".45"':'')+'/>'+(k==='brk'?'':ring(0))+
   (k==='pt'||k==='bomb'?'<text x="32" y="16" text-anchor="middle" font-family="Space,sans-serif" font-weight="700" font-size="16" fill="#ffb4a6">'+(k==='pt'?9:5)+'</text>':d.ic?badge(d.ic):'')+(k==='sl'?'<svg x="42" y="6" width="18" height="18" viewBox="0 0 24 24" style="color:#cfcbc0;fill:currentColor;stroke:none">'+VEC.inner('mag')+'<path d="M1 22L23 1" stroke="#e0614f" stroke-width="4"/></svg>':'')+'</svg>'}
 // ---- the eight map events: [map, one line]. The pictures are small photos of the real thing (evpics.js) ----
 const EVENTS=[['Volcano','Knock its fireballs back into the volcano'],['Glacier','Ice pillars shoot up. Freeze balls fly'],['Space','A black hole bends and slings every ball'],['Desert','Two tornadoes grab balls and throw them'],
  ['Reef','Big waves and wind push the balls'],['Jungle','Webs and spiders take balls. Hit the big spider'],['Moon','Comets and big rocks rain down'],['City','One player is the mafia. Knock his bullets back']];
 const nice=k=>[...$('realm').options].find(o=>o.value===k)?.text||k,low=t=>t[0]+t.slice(1).toLowerCase();
 const events=()=>'<div class="evTour">'+EVENTS.map(([k,t])=>'<div style="--c:'+MAPEV[k].col+'"><img alt="" src="'+EVPICS[k]+'"><b>'+low(MAPEV[k].name)+'</b><small>'+nice(k)+'</small><span>'+t+'</span></div>').join('')+'</div>';
 const legend=()=>'<h3>Balls</h3><p class="hint">The ring shows the kind of ball. No ring is a normal ball: 1 life. The ball has the colour of the player who touched it last. Every map has its own balls, items and cards. Turn on MIX MATCH in the match options to mix them.</p>'+GROUPS.map(([t,l])=>'<h4 class="bGrp">'+t+'</h4><ul class="puLeg balls">'+l.map(k=>'<li>'+pic(k)+'<div><b>'+get(k).name+' <small>'+dm(k)+(map(k)?' · '+nice(map(k)):'')+'</small></b><span>'+B[k].does+'.</span><em>'+B[k].act+'</em></div></li>').join('')+'</ul>').join('');
 const css=document.createElement('style');css.textContent=`
.bPic{flex:none}.puLeg.balls .bPic{width:44px;height:44px}.puLeg.balls em{display:block;margin-top:2px;font-style:normal;font-weight:700;font-size:10.5px;letter-spacing:.05em;color:var(--acc)}.bGrp{margin:14px 0 6px;font-size:12px;letter-spacing:.042em;color:var(--mute)}
.evTour{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;text-align:left}.evTour>div{display:grid;grid-template-columns:1fr auto;gap:1px 6px;padding:0 0 8px;border:1px solid var(--line2);border-top:3px solid var(--c);border-radius:var(--r1);background:#11131e;overflow:hidden}.evTour img{grid-column:1/3;width:100%;aspect-ratio:16/9;object-fit:cover;display:block;margin-bottom:5px}
.evTour b{padding-left:9px;font-size:13px;color:var(--ink)}.evTour small{padding-right:9px;color:var(--mute);font-size:10.5px;line-height:18px}.evTour span{grid-column:1/3;padding:0 9px;color:#cfcbc0;font-size:12px;line-height:1.35}
@media(max-width:760px),(max-aspect-ratio:9/10){.evTour{grid-template-columns:repeat(2,1fr)}}`;document.head.append(css);
 return {B,map,nice,GROUPS,EVENTS,get,hex,dm,pic,events,legend}})();
