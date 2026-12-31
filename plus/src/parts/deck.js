// ===== DECK: the match on a phone or tablet. The picture gets its own part of the screen; everything you read or touch sits on a panel of its own:
// below the picture when the phone is upright, beside it when it lies on its side (left-handed: on the left). Nothing covers the arena or your ship. =====
const DECK=(()=>{
 const el=document.createElement('div');el.id='deck';el.hidden=true;el.innerHTML='<canvas id="dkYou"></canvas><div id="dkMid"></div><div id="dkPad"></div>';document.body.append(el);
 const you=el.firstChild,home=new Map(),R=document.documentElement.style,D={on:false,x:0,up:false,w:0,h:0};
 const css=document.createElement('style');css.textContent=`
#deck{position:fixed;z-index:3;display:flex;flex-direction:column;gap:8px;background:#0a0d16;touch-action:none;user-select:none;-webkit-user-select:none}
#deck[hidden]{display:none}#deck.up{left:0;right:0;bottom:0;padding:8px 12px calc(10px + env(safe-area-inset-bottom));box-shadow:0 -1px 0 #ffffff1f}#deck.side{top:0;bottom:0;right:0;padding:58px 12px 12px;box-shadow:-1px 0 0 #ffffff1f}#deck.side.lefty{right:auto;left:0;box-shadow:1px 0 0 #ffffff1f}
#deck canvas{position:static;inset:auto;display:block;flex:none;width:100%;height:46px}#dkMid{flex:none;height:54px}#dkPad{flex:1;min-height:0;position:relative}
#deck #itemBar{position:static!important;transform:none!important;display:flex;gap:6px;justify-content:flex-end}#deck.lefty #itemBar{justify-content:flex-start}#deck #itemBar[hidden]{display:none}#deck #itemBar button{flex:1;max-width:84px;min-width:0;height:54px;touch-action:none}#deck.side #itemBar button{font-size:9px;letter-spacing:0;padding-inline:2px;overflow:hidden}#deck #itemTip{bottom:calc(100% + 8px);top:auto}
#deck #mobile{position:absolute;inset:0 0 0 auto;width:min(62%,300px);display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:1fr;gap:8px;align-items:stretch}#deck.side #mobile{width:auto;inset:auto 0 0 0;height:min(100%,220px)}#deck.lefty #mobile{direction:rtl}#deck.up.lefty #mobile{inset:0 auto 0 0}#deck #mobile[hidden]{display:none}
#deck #mobile button,#deck #mobile #mag,#deck #mobile #pulse{position:static!important;width:auto;min-width:0;height:auto;min-height:0;font-size:12px;border-radius:18px;background:#1a2032;border-color:#ffffff26;direction:ltr}#deck #mobile button.held{background:var(--ink)}#deck #mobile button svg,#deck #tacBtn img{width:28px;height:28px}
#deck #mobile #mag{order:4;background:#263050;border-color:#ffffff40}#deck #mobile #pulse{order:3;background:#3a2b18;border-color:#f0b44c66;color:#ffd894}#deck #mobile #mag.held,#deck #mobile #pulse.held{background:var(--ink);color:#11141f}#deck #tacBtn{order:1}#deck #boost2{order:2}#deck #mobile #emoT{display:none}
body.deck #tStick{border-radius:18px;z-index:4}body.deck.dkUp #tStick{top:auto;left:12px;bottom:calc(10px + env(safe-area-inset-bottom));width:calc(38% - 20px);height:var(--pad);background:#11172680;box-shadow:inset 0 0 0 1px #ffffff17}body.deck.dkUp #tStick.lefty{left:auto;right:12px}body.deck:not(.dkUp) #tStick{top:34%;left:var(--pl);width:calc(var(--pw)*.46)}body.deck:not(.dkUp) #tStick.lefty{left:auto;right:0}
body.deck #tStick:not(.on) i,body.deck #tStick:not(.on) b{display:block;opacity:.5}body.deck #tStick:not(.on) i{left:50%!important;top:50%!important;width:104px;height:104px;margin:-52px 0 0 -52px}body.deck #tStick:not(.on) b{left:50%!important;top:50%!important;transform:none!important}body.deck:not(.dkUp) #tStick:not(.on) i,body.deck:not(.dkUp) #tStick:not(.on) b{left:68px!important;top:calc(100% - 68px)!important;opacity:.32}body.deck:not(.dkUp) #tStick.lefty:not(.on) i,body.deck:not(.dkUp) #tStick.lefty:not(.on) b{left:calc(100% - 68px)!important}
body.deck #tStick .hint{display:none}
body.deck main[hidden]~nav{zoom:1;left:auto;right:8px;top:8px;transform:none;z-index:4}body.deck main[hidden]~nav button{height:40px;min-width:42px;padding:0 8px}body.deck.dkUp #audio,body.deck.dkUp #tune{display:none}body.deck:not(.dkUp) main[hidden]~nav{right:12px}body.deck.dkLeft main[hidden]~nav{right:auto;left:12px}
body.deck #arena,body.deck #stage{left:var(--pl);top:0;right:auto;bottom:auto;width:var(--pw);height:var(--ph)}body.deck #socFx{inset:0 auto auto var(--pl);width:var(--pw);height:var(--ph)}
body.deck #tutBar{left:calc(var(--pl) + var(--pw)/2);width:auto;max-width:calc(var(--pw) - 16px)!important}body.deck.dkUp #tutBar{top:54px;width:calc(100vw - 16px)}body.deck #feed{left:calc(var(--pl) + 10px);font-size:11px}body.deck #feed div:nth-last-child(n+4){display:none}body.deck #toasts{right:auto;left:calc(var(--pl) + var(--pw)/2);transform:translateX(-50%);width:auto;top:calc(var(--ph) - 52px)}body.deck .toast{padding:5px 12px;gap:8px}body.deck .toast small{display:none}body.deck .toast .px{width:16px;height:16px;padding:3px}body.deck .toast b{font-size:12px;white-space:nowrap}body.deck #tutKey{display:none}
body.deck #emoBar.touch,body.deck #emoBar.touch.lefty{left:calc(var(--pl) + var(--pw)/2);right:auto;transform:translateX(-50%);bottom:calc(100vh - var(--ph) + 10px);bottom:calc(100dvh - var(--ph) + 10px);width:auto;flex-wrap:nowrap}`;
 // it must come after the styles of the parts it moves
 setTimeout(()=>document.head.append(css),0);
 const put=(e,p)=>{if(!e||e.parentNode===p)return;if(!home.has(e))home.set(e,[e.parentNode,e.nextSibling]);p.append(e)},back1=()=>{for(const [e,[p,n]] of home)p.insertBefore(e,n?.parentNode===p?n:null);home.clear()};
 // how much of the window the panel takes
 function size(w,h){const up=w<h,b=up?Math.max(62,Math.min(88,h*.092)):0;return up?{up,h:Math.round(Math.min(h*.46,46+54+2*b+8+8*2+18)),w}:{up,w:Math.round(Math.max(208,Math.min(280,w*.29))),h}}
 // called by resize(): the picture's own size
 D.area=(w,h)=>{const on=playing&&isTouch();D.on=on;if(!on){D.x=0;return [w,h]}const s=size(w,h);D.up=s.up;D.w=s.w;D.h=s.h;D.x=!s.up&&INP.left?s.w:0;return s.up?[w,h-s.h]:[w-s.w,h]};
 D.sync=()=>{const was=D.on;resize();const on=D.on;if(!on&&!was)return;document.body.classList.toggle('deck',on);el.hidden=!on;
  if(!on){back1();document.body.classList.remove('dkUp','dkLeft');hud.nk='';return}
  const left=!!INP.left;document.body.classList.toggle('dkUp',D.up);document.body.classList.toggle('dkLeft',!D.up&&left);el.className=(D.up?'up':'side')+(left?' lefty':'');
  R.setProperty('--pl',D.x+'px');R.setProperty('--pw',W+'px');R.setProperty('--ph',H+'px');el.style.height=D.up?D.h+'px':'';el.style.width=D.up?'':D.w+'px';
  put($('itemBar'),el.children[1]);put($('mobile'),el.children[2]);R.setProperty('--pad',Math.round(el.children[2].clientHeight)+'px');hud.nk='';yk=''};
 let yk='';
 // your own numbers, drawn on the panel; fn(w,h) draws them with the normal HUD tools
 D.you=fn=>{const w=you.clientWidth,h=46,k=w+'x'+d;if(!w)return;if(yk!==k){yk=k;you.width=Math.round(w*d);you.height=Math.round(h*d)}const o=g;g=you.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,you.width,you.height);g.setTransform(d,0,0,d,0,0);try{fn(w,h)}finally{g=o}};
 addEventListener('orientationchange',()=>setTimeout(()=>D.on&&D.sync(),250));
 return D})();
