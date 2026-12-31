// ===== Menu navigator: moves a clear focus over whatever is visible in the top-most open dialog (else the menu), for controller and keyboard. =====
// Works on plain HTML: real <button>, <input>, <select>, <summary>, [tabindex]. Hints other files can give in their markup (all optional):
//  data-start = first focus of the dialog · data-back = what B / Esc presses · data-tabs = a row LB / RB steps through (active child has class "on")
//  data-pad="2" = controller button 2 (X) presses it from anywhere in the dialog · data-confirm = a button shown DURING a match: A / Enter presses it
//  role="application" = has its own cursor (ship grid): A enters it, then it gets arrow keys, "Paint", "Wipe", PageUp/PageDown; B leaves it
//  aria-modal="true" on a <div> = counts as a dialog.
const NAV=(()=>{
 const SEL='button,a[href],input:not([type=hidden]),select,textarea,summary,[tabindex]',TABS='[data-tabs],[role=tablist],.ptabs,#shNav,#netBar';
 const now=()=>performance.now(),mem=new WeakMap(),stamp=new Map();
 let cur=null,curT=0,guard=0,app=null,lastRect=null,rep={d:'',t:0,n:0},wasPlaying=false,playEnd=-9e9,painted=null;
 const shown=e=>e.checkVisibility?e.checkVisibility({visibilityProperty:true,checkVisibilityCSS:true}):!!e.getClientRects().length;
 const css=document.createElement('style');css.textContent=`
.navF{outline:3px solid var(--acc)!important;outline-offset:2px!important;box-shadow:0 0 0 2px #07080e,0 0 0 7px #f0b44c33!important}
.primary.navF{outline-color:#fff!important;box-shadow:0 0 0 2px #07080e!important}input[type=range].navF{outline-offset:5px!important}main .navF{outline-offset:-3px!important;box-shadow:none!important}main .primary.navF{outline-offset:-5px!important}.navApp{outline-style:dashed!important}
body[data-dev=pad],body[data-dev=pad] *{cursor:none!important}
@supports not selector(:popover-open){#navBar,#navKey{display:none!important}}
#navBar{position:fixed;inset:auto;left:50%;bottom:4px;transform:translateX(-50%);margin:0;padding:3px 14px;border:0;background:#07080ef2;color:#cfcbc0;font:600 11px Space,system-ui,sans-serif;letter-spacing:.033em;white-space:nowrap;pointer-events:none;gap:16px;align-items:center;border-radius:var(--r1)}#navBar:popover-open{display:flex}#navBar>span{display:inline-flex;gap:6px;align-items:center}
@media(max-aspect-ratio:9/10){#navBar{display:none!important}}
#navSel,#navKb{width:min(380px,94vw);padding:18px}#navSel h2,#navKb h2{font-size:14px;margin-bottom:12px}#navSel>div{display:flex;flex-direction:column;gap:6px;max-height:60vh;overflow:auto;padding:4px}
#navSel button,#navKb button{min-height:44px;padding:0 12px;border:1px solid var(--line2);border-radius:var(--r1);background:#151826;font:600 13px Space,system-ui,sans-serif;letter-spacing:.038em;text-align:left}#navSel button:hover,#navKb button:hover{border-color:var(--ink)}#navSel button.on{border-color:var(--acc);color:var(--acc)}
#navKb{width:min(470px,96vw)}#navKb output{display:block;height:48px;margin-bottom:12px;padding:0 14px;border:1px solid var(--line2);background:#07080e;font:700 24px/46px Space,system-ui,sans-serif;letter-spacing:.086em;color:var(--acc)}#navKb output::after{content:'';display:inline-block;width:12px;height:3px;background:var(--acc)}
#navKb .k{display:grid;grid-template-columns:repeat(8,1fr);gap:6px}#navKb .k button{padding:0;text-align:center;font-size:16px;letter-spacing:0}#navKb .f{display:grid;grid-template-columns:1fr 1fr 2fr;gap:6px;margin-top:10px}#navKb .f button{display:flex;align-items:center;justify-content:center;gap:8px}#navKb .f .primary{background:var(--acc);margin:0;border:0}
#navKey{position:fixed;inset:auto;margin:0;padding:0;width:32px;height:30px;border:1px solid var(--line2);border-radius:var(--r1);background:#151826;color:var(--ink);display:none;place-items:center}#navKey:popover-open{display:grid}#navKey svg{width:18px;height:12px;stroke:none;fill:currentColor}
@media(prefers-reduced-motion:no-preference){.navF{transition:outline-offset .08s}}`;document.head.appendChild(css);
 const bar=document.createElement('div');bar.id='navBar';bar.popover='manual';bar.setAttribute('aria-hidden','true');document.body.append(bar);
 // ---------- where are we? newest modal dialog > modal div > (match running: nowhere) > the menu ----------
 // asked many times per frame: the list of dialogs is live and costs nothing, modal <div>s are looked up a few times per second
 const DLG=document.getElementsByTagName('dialog'),OP=[];let mdT=-1e9,MD=[];
 const opened=()=>{OP.length=0;const t=performance.now();if(t-mdT>120){mdT=t;MD=document.querySelectorAll('div[aria-modal=true]')}for(let i=0;i<DLG.length;i++)if(DLG[i].open)OP.push(DLG[i]);for(let i=0;i<MD.length;i++)OP.push(MD[i]);return OP};
 function ctx(){
  if(VFX.photoOn)return null;
  let top=null,best=-1;const l=opened();
  for(const e of stamp.keys())if(!e.isConnected||e.tagName==='DIALOG'&&!e.open||!shown(e))stamp.delete(e);
  for(const e of l){if(!shown(e))continue;if(!stamp.has(e))stamp.set(e,now());const v=stamp.get(e)+(e.tagName==='DIALOG'?1e9:0);if(v>=best){best=v;top=e}}
  return top||(playing?null:document.body)}
 const modal=()=>{const c=ctx();return !!c&&c!==document.body};
 const items=(root=cur)=>[...root.querySelectorAll(SEL)].filter(e=>!e.disabled&&e.tabIndex>=0&&e.id!=='navKey'&&shown(e)&&e.offsetWidth+e.getBoundingClientRect().width>0);
 // a name that survives a redraw of the dialog
 const keyOf=e=>e.id||JSON.stringify({...e.dataset})+(e.getAttribute('onclick')||'')+(e.dataset.x||e.dataset.a||e.dataset.k?'':e.textContent.trim().slice(0,24));
 const focused=()=>{const a=document.activeElement;return a&&a!==document.body&&cur&&cur.contains(a)&&a!==cur&&a.matches(SEL)&&shown(a)?a:null};
 const ringOn=()=>CTL.dev==='pad'||CTL.dev==='kb';
 function mark(e){for(const x of document.querySelectorAll('.navF'))if(x!==e||!ringOn())x.classList.remove('navF','navApp');if(e&&ringOn()){e.classList.add('navF');e.classList.toggle('navApp',e===app)}hints()}
 function focus(e,quiet){if(!e)return;app=null;e.focus({preventScroll:true});e.scrollIntoView({block:'nearest',inline:'nearest'});const S=scroller(e);if(S){const r=e.getBoundingClientRect(),s=S.getBoundingClientRect();if(r.top<s.top+14)S.scrollTop-=s.top+14-r.top;else if(r.bottom>s.bottom-14)S.scrollTop+=r.bottom-s.bottom+14}
  lastRect=e.getBoundingClientRect();mem.set(cur,keyOf(e));mark(e);if(!quiet)tick()}
 let tT=0;function tick(){if(muted||now()-tT<40||typeof ac==='undefined'||!ac)return;tT=now();try{SFX.ui('tick')}catch{}}
 document.addEventListener('focusin',e=>{if(!cur?.contains(e.target)||(e.target.closest?.('dialog,[aria-modal=true]')||document.body)!==cur)return;if(e.target!==app)app=null;if(e.target.matches?.(SEL)){mem.set(cur,keyOf(e.target));lastRect=e.target.getBoundingClientRect()}mark(e.target)});
 // first focus: remembered place > data-start > the usual suspects
 function start(){const l=items();if(!l.length)return null;const k=mem.get(cur),m=k&&cur.id!=='draft'&&l.find(e=>keyOf(e)===k);if(m)return m;
  const q=s=>l.find(e=>e.matches(s)),pad=CTL.dev==='pad';
  if(cur.id==='draft')return $('draft').classList.contains('shopStep')?(pad&&q('#cardShop button'))||q('#cbGo'):q('#cards button');
  return q('[data-start]')||(cur===document.body?q('#go'):null)||q('[data-l=go]')||q('.primary')||q('.on')||l[0]}
 // ---------- frame: called by the controller poll; true while a menu has the controls ----------
 function frame(gp,raw){
  const c=ctx();if(playing!==wasPlaying){wasPlaying=playing;if(!playing)playEnd=now()}
  if(c!==cur){const from=cur;cur=c;curT=now();app=null;rep.d='';CTL.muteAll();
   // a button hammered in the match must not choose a card or start the next match
   guard=now()+(now()-playEnd<2000&&(c===document.body||c?.id==='sheet')?900:from===null?450:160);
   if(c){if(ringOn()){const f=focused();const s=start();if(s&&(!f||f.matches('[aria-label=Close]')||c.id==='draft'||c.querySelector('[data-l=go]')))focus(s,1);else mark(f)}else mark(null)}else mark(null);hints(1)}
  if(!c){if(VFX.photoOn)photo(gp);return VFX.photoOn}
  if(ringOn()&&!focused()&&now()-curT>60&&lastRect){const l=items();if(l.length&&(CTL.dev==='pad'||mem.has(c))){const k=mem.get(c);focus(l.find(e=>keyOf(e)===k)||(/^(join|host)/.test(k)&&Net.role?$('go'):null)||(c.id==='draft'?start():near(l,lastRect)),1)}} // the thing you stood on is gone
  if(gp&&CTL.dev==='pad'&&!CTL.capturing){const ax=gp.axes[0]||0,ay=gp.axes[1]||0,on=rep.d?.35:.55;
   const d=raw[12]?'u':raw[13]?'d':raw[14]?'l':raw[15]?'r':Math.max(Math.abs(ax),Math.abs(ay))<on?'':Math.abs(ax)>Math.abs(ay)?ax<0?'l':'r':ay<0?'u':'d';
   if(d!==rep.d){rep={d,t:now()+380,n:0};if(d)move(d,0)}else if(d&&now()>rep.t){rep.t=now()+(app?90:115);move(d,++rep.n)}
   const ry=gp.axes[3]||0;if(Math.abs(ry)>.25){const S=main();if(S)S.scrollTop+=ry*Math.abs(ry)*26}
   if(app&&painted!=null){if(raw[0])send('Paint');else if(raw[2])send('Wipe');else painted=null}}
  return true}
 // ---------- geometry ----------
 const canScroll=(S,d)=>S&&(d==='u'?S.scrollTop>1:d==='d'?S.scrollTop+S.clientHeight<S.scrollHeight-1:false);
 function scroller(e){for(let p=e.parentElement;p&&p!==document.documentElement;p=p.parentElement){if(p.scrollHeight>p.clientHeight+2&&/auto|scroll/.test(getComputedStyle(p).overflowY))return p;if(p===cur)break}return null}
 function main(){const f=focused(),S=f&&scroller(f);if(S)return S;let b=null,a=0;for(const e of [cur,...cur.querySelectorAll('*')]){if(e===document.body||e.scrollHeight<=e.clientHeight+2||!e.clientHeight||!/auto|scroll/.test(getComputedStyle(e).overflowY)||!shown(e))continue;const s=e.clientWidth*e.clientHeight;if(s>a){a=s;b=e}}return b}
 const mid=r=>[(r.left+r.right)/2,(r.top+r.bottom)/2];
 const near=(l,r)=>{const [x,y]=mid(r);return l.map(e=>[e,...mid(e.getBoundingClientRect())]).sort((a,b)=>Math.hypot(a[1]-x,a[2]-y)-Math.hypot(b[1]-x,b[2]-y))[0]?.[0]};
 const inView=(e,S)=>{if(!S)return true;const r=e.getBoundingClientRect(),s=S.getBoundingClientRect();return r.bottom>s.top+4&&r.top<s.bottom-4};
 function best(l,r,d){let o=null,bs=1e9;const [x,y]=mid(r),V=d==='u'||d==='d';
  for(const e of l){const c=e.getBoundingClientRect(),[cx,cy]=mid(c);let p,s,q;
   if(V){p=d==='d'?c.top-r.bottom:r.top-c.bottom;if((d==='d'?cy-y:y-cy)<4||p<-Math.min(c.height,r.height)*.5)continue;s=Math.max(0,c.left-r.right,r.left-c.right);q=Math.abs(cx-x)}
   else{p=d==='r'?c.left-r.right:r.left-c.right;if((d==='r'?cx-x:x-cx)<4||p<-Math.min(c.width,r.width)*.5)continue;s=Math.max(0,c.top-r.bottom,r.top-c.bottom);if(s>30)continue;q=Math.abs(cy-y)*2}
   const v=Math.max(0,p)+s*(V?1.6:4)+q*.12;if(v<bs){bs=v;o=e}}
  return o}
 function move(d,n){
  if(CTL.capturing)return;let f=focused();if(!f){focus(start());return}
  if(app){send({u:'ArrowUp',d:'ArrowDown',l:'ArrowLeft',r:'ArrowRight'}[d]);if(painted)send(painted);return}
  const H=d==='l'||d==='r';
  if(H&&f.type==='range')return slide(f,d==='r'?1:-1,n);
  if(H&&f.tagName==='SELECT'){const l=[...f.options].map((o,i)=>o.disabled?-1:i).filter(i=>i>=0),i=l.indexOf(f.selectedIndex)+(d==='r'?1:-1);if(l[i]!=null){f.selectedIndex=l[i];fire(f);tick()}return}
  const S=scroller(f),M=main(),l=items().filter(e=>e!==f),same=l.filter(e=>{const s=scroller(e);return s===S||s&&(!S||S.contains(s))&&inView(e,s)}), // a list inside this area counts too, as far as it shows
   r=f.getBoundingClientRect(),step=()=>{const T=S||M;T.scrollTop+=(d==='d'?1:-1)*90};
  if(S&&!H&&!inView(f,S)){const v=same.filter(e=>inView(e,S));if(v.length)return focus(best(v,d==='d'?{...J(S),bottom:S.getBoundingClientRect().top}:{...J(S),top:S.getBoundingClientRect().bottom},d)||v[0]);if(canScroll(S,d))return step()} // scrolled away with the stick: go on from what you see
  let t=best(same,r,d);
  if(!H){ // long texts between two buttons are scrolled, not skipped
   if(t&&S){const a=t.getBoundingClientRect(),s=S.getBoundingClientRect();if((d==='d'?a.top-s.bottom:s.top-a.bottom)>s.height*.35)return step()}
   if(!t&&canScroll(S,d))return step();
   if(M&&M!==S&&canScroll(M,d)&&!l.some(e=>M.contains(e))&&(d==='d'?M.getBoundingClientRect().bottom>r.bottom:M.getBoundingClientRect().top<r.top))return step()}
  t??=best(l.filter(e=>scroller(e)!==S&&inView(e,scroller(e))),r,d);
  if(t)focus(t)}
 const J=e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:20}};
 // ---------- acting ----------
 const fire=e=>{e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))};
 function slide(e,s,n){const a=+e.min||0,b=e.max===''?100:+e.max,st=+e.step||1,k=n>6?Math.max(1,Math.round((b-a)/st/30)):1,v=Math.max(a,Math.min(b,+e.value+s*st*k));if(v===+e.value)return;e.value=v;fire(e);tick()}
 const isText=e=>e?.tagName==='INPUT'&&/^(text|search|)$/.test(e.getAttribute('type')||'')||e?.tagName==='TEXTAREA';
 function press(e){ // click, and stay on the same thing when the dialog redraws itself
  const c=cur,k=keyOf(e);e.click();
  if(cur===c&&ctx()===c){const f=focused();if(!e.isConnected){const t=items().find(i=>keyOf(i)===k);if(t)focus(t,1)}else mark(f)}}
 function activate(){
  if(now()<guard)return;const f=focused();if(!f){focus(start());return}
  if(f.tagName==='SELECT')return choose(f);if(isText(f)&&!f.readOnly)return keypad(f);
  if(f.getAttribute('role')==='application'){app=f;painted=null;mark(f);send('Enter');return}
  if(f.type==='range')return;press(f);if(CXB)toCard(0)}
 // after reroll / banish the choice is among the cards again
 const toCard=j=>{if(cur?.id==='draft'&&$('draft').open&&!$('draft').classList.contains('shopStep')){const c=$('cards').children;focus(c[Math.max(0,j)]||c[0],1)}};
 function back(){
  if(app){app=null;painted=null;mark(focused());return}
  if(!cur||cur===document.body)return;
  if(cur.id==='draft'){const b=$('cbBan'),s=$('cbShop');if(CXB&&b)return press(b);if(s&&shown(s)){s.click();focus(start(),1)}return}
  if(cur.closest('#pauseMenu'))return pause();
  const b=[...cur.querySelectorAll('[data-back]')].filter(shown).pop()||[...cur.querySelectorAll('#shClose,[aria-label=Close],[data-l=back]')].find(shown);
  if(b)return b.click();if(cur.close&&cur.dispatchEvent(new Event('cancel',{cancelable:true})))cur.close()}
 function tabs(s){const T=[...cur.querySelectorAll(TABS)].find(t=>shown(t)&&t.querySelector('.on,.active,[aria-selected=true],[aria-current]'));if(!T)return;const l=[...T.children].filter(e=>e.matches('button')&&!e.disabled&&shown(e)),i=l.findIndex(e=>e.matches('.on,.active,[aria-selected=true],[aria-current]')),b=l[(i+s+l.length)%l.length];if(!b)return;const k=keyOf(b);b.click();const t=items().find(e=>keyOf(e)===k);if(t)focus(t)}
 // a controller button inside a menu
 function btn(i){
  if(VFX.photoOn)return photoBtn(i);if(!cur)return;
  if(app){if(i===0){painted='Paint';send('Paint')}else if(i===2){painted='Wipe';send('Wipe')}else if(i===4)send('PageDown');else if(i===5)send('PageUp');else if(i===1)back();return}
  if(!focused()&&i===0){focus(start());return}
  const q=[...cur.querySelectorAll('[data-pad="'+i+'"]')].find(e=>shown(e)&&!e.disabled);if(q){if(now()>=guard){const f=focused(),j=f?[...$('cards').children].indexOf(f):-1;const k=f&&keyOf(f),c=cur;q.click();if(ctx()===c&&f&&!f.isConnected){const t=items().find(i=>keyOf(i)===k);if(t)focus(t,1)}toCard(j)}return}
  if(i===0)activate();else if(i===1){if(now()>=Math.min(guard,curT+200))back()}else if(i===4)tabs(-1);else if(i===5)tabs(1);
  else if(i===2&&focused()?.matches('.bind'))CTL.clearBind(focused());
  else if(CTL.all('pause').includes('g:'+i)){if(cur.closest('#pauseMenu'))back();else if(cur===document.body)$('tune').click()}}
 function send(k){app?.dispatchEvent(new KeyboardEvent('keydown',{key:k,code:k,bubbles:true}))}
 // ---------- keyboard ----------
 addEventListener('keydown',e=>{
  if(!e.isTrusted||CTL.capturing)return;if(VFX.photoOn)return;const c=frame0();if(!c){const b=!e.repeat&&e.code==='Enter'&&live();if(b){e.preventDefault();b.click()}return}
  const k=e.code,f=focused(),eat=()=>{e.preventDefault();e.stopImmediatePropagation()},dir={ArrowUp:'u',ArrowDown:'d',ArrowLeft:'l',ArrowRight:'r'}[k];
  if(c.id==='navKb'){if(kbType(e))return eat()}
  if(app){if(k==='Escape'||k==='Tab'){eat();back()}else if(k==='Space'||k==='Enter'){eat();send('Paint');}else if(k==='Backspace'||k==='Delete'){eat();send('Wipe')}return}
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if(dir){if(isText(f)&&(dir==='l'||dir==='r'))return;if(f?.type==='range'&&(dir==='l'||dir==='r')){eat();slide(f,dir==='r'?1:-1,e.repeat?7:0);return}eat();move(dir,0);return}
  if(k==='Enter'||k==='NumpadEnter'||k==='Space'){if(isText(f)){if(k==='Space')return;if(f.id==='joinCode'&&f.value)return;eat();return}eat();if(!e.repeat)activate();return}
  if(k==='Escape'){if(c===document.body)return;eat();if(!e.repeat)back();return}
  if(k==='Delete'&&f?.matches('.bind')){eat();CTL.clearBind(f);return}
  if(c.closest('#pauseMenu')&&!e.repeat&&CTL.all('pause').includes('k:'+k)){eat();back()}
 },true);
 // Space let go after a dialog opened under it must not press the focused button
 addEventListener('keyup',e=>{if(e.code==='Space'&&cur&&!isText(e.target))e.preventDefault()},true);
 const frame0=()=>{frame(null,[]);return cur};
 const live=()=>playing&&!cur&&[...document.querySelectorAll('[data-confirm]')].find(e=>shown(e)&&!e.disabled);
 // a click meant for the match must not take the card that appears under the pointer
 addEventListener('click',e=>{if(e.isTrusted&&e.detail&&cur?.id==='draft'&&now()<curT+450){e.preventDefault();e.stopImmediatePropagation()}},true);
 // ---------- pop-up list for <select>, on-screen pad for text ----------
 const mk=(id,h)=>{let d=$(id);if(!d){d=document.createElement('dialog');d.id=id;document.body.append(d)}d.innerHTML=h;return d};
 const title=e=>{const l=e.labels?.[0]?.querySelector('span')?.textContent||e.labels?.[0]?.textContent||e.getAttribute('aria-label')||e.placeholder||'';return CTL.esc(l.trim().slice(0,30).toUpperCase())};
 function choose(s){const d=mk('navSel','<h2>'+(title(s)||'CHOOSE')+'</h2><div>'+[...s.options].map((o,i)=>'<button type="button" data-o="'+i+'"'+(i===s.selectedIndex?' class="on" data-start':'')+(o.disabled?' disabled':'')+'>'+CTL.esc(o.text)+'</button>').join('')+'</div>');
  mem.delete(d);d.onclick=e=>{const b=e.target.closest('button');if(!b&&e.target!==d)return;d.close();if(b){s.selectedIndex=+b.dataset.o;fire(s)}s.focus({preventScroll:true})};d.showModal()}
 let kbIn=null;
 function keypad(inp){kbIn=inp;const code=inp.id==='joinCode',L=code?[...ALPH]:[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_'];
  const d=mk('navKb','<h2>'+(code?'ROOM CODE':title(inp))+'</h2><output></output><div class="k">'+L.map(c=>'<button type="button" data-c="'+c+'">'+c+'</button>').join('')+'</div><div class="f"><button type="button" data-c="del" data-pad="2">'+CTL.glyph('k:Backspace|g:2')+'Delete</button><button type="button" data-back>'+CTL.glyph('back')+'Back</button><button type="button" class="primary" data-c="ok" data-pad="9">'+CTL.glyph('k:Enter|g:9')+(code?'JOIN':'DONE')+'</button></div>');
  mem.delete(d);d.querySelector('[data-c]').dataset.start='';const out=d.querySelector('output');out.value=inp.value;
  d.onclick=e=>{const b=e.target.closest('button');if(!b)return;const c=b.dataset.c;if(b.dataset.back!=null){d.close();inp.focus({preventScroll:true});return}
   if(c==='ok'){d.close();if(code&&inp.value)$('joinBtn').click();else inp.focus({preventScroll:true});return}
   type(c)};
  d.showModal()}
 function type(c){const i=kbIn,m=i.maxLength>0?i.maxLength:99,v=c==='del'?i.value.slice(0,-1):(i.value+c).slice(0,m);i.value=v;fire(i);const d=$('navKb');d.querySelector('output').value=i.value;if(c!=='del'&&i.value.length>=m)focus(d.querySelector('[data-c=ok]'),1);else tick()}
 function kbType(e){if(e.ctrlKey||e.metaKey||e.altKey)return false;if(e.key==='Backspace'){type('del');return true}if(e.code==='Enter'&&typed){$('navKb').querySelector('[data-c=ok]').click();return true}if(e.key.length===1&&e.key!==' '){typed=true;type(e.key.toUpperCase());return true}typed=false;return false}
 let typed=false;
 // mouse: a click on a text field opens the pad in the Mouse only scheme; with a keyboard at hand a small key button does it
 const kbtn=document.createElement('button');kbtn.id='navKey';kbtn.type='button';kbtn.tabIndex=-1;kbtn.popover='manual';kbtn.title='On-screen keys';kbtn.setAttribute('aria-label','On-screen keys');kbtn.innerHTML='<svg viewBox="0 0 12 8"><path d="M1 0h10l1 1v6l-1 1H1L0 7V1zM1 1v6h10V1z" fill-rule="evenodd"/><path d="M2 2h1v1H2zM4 2h1v1H4zM6 2h1v1H6zM8 2h2v1H8zM3 5h6v1H3z"/></svg>';
 document.addEventListener('click',e=>{const t=e.target;if(e.isTrusted&&isText(t)&&!t.readOnly&&CTL.dev==='mouse'&&CTL.scheme==='mouse')keypad(t)});
 function keyBtn(t){if(!kbtn.showPopover)return;if(kbtn.matches(':popover-open'))kbtn.hidePopover();kbtn.remove();if(!t)return;(t.closest('dialog')||document.body).append(kbtn);kbtn.showPopover();const r=t.getBoundingClientRect();kbtn.style.left=r.right-36+'px';kbtn.style.top=r.top+(r.height-30)/2+'px'}
 document.addEventListener('focusin',e=>{const t=e.target;if(t===kbtn)return;keyBtn(isText(t)&&CTL.dev==='mouse'&&CTL.scheme!=='mouse'?t:null)});
 document.addEventListener('focusout',e=>{if(e.target!==kbtn&&e.relatedTarget!==kbtn)keyBtn(null)});
 kbtn.addEventListener('pointerdown',e=>e.preventDefault());kbtn.onclick=()=>{const t=document.activeElement;if(isText(t))keypad(t)};
 // ---------- hint strip under dialogs ----------
 let sig='';
 function hints(redo){
  const on=ringOn()&&(cur&&cur!==document.body),f=on&&focused();let h=[];
  if(on){const g=CTL.glyph,pad=CTL.dev==='pad';
   if(CTL.capturing)h=[];
   else if(app)h=[[g('dirs'),'Move'],[g('k:Space|g:0'),'Paint'],[g('k:Delete|g:2'),'Erase'],[pad?g('tabs'):g('k:PageUp|')+g('k:PageDown|'),'Layer'],[g('back'),'Leave grid']];
   else{const t=f&&(f.type==='range'||f.tagName==='SELECT');if(t)h.push([pad?CTL.badge('g:14')+CTL.badge('g:15'):g('k:ArrowLeft|')+g('k:ArrowRight|'),'Change']);if(!f||f.type!=='range')h.push([g('ok'),f?.getAttribute('role')==='application'?'Paint here':isText(f)?'Type':'Select']);
    if(cur.id!=='draft'||shownId('cbShop'))h.push([g('back'),cur.closest('#pauseMenu')?'Resume':'Back']);
    if(pad&&[...cur.querySelectorAll(TABS)].some(e=>shown(e)&&e.children.length>1))h.push([g('tabs'),'Tabs']);if(pad&&main())h.push([g('scroll'),'Scroll'])}}
  const s=h.map(x=>'<span>'+x[0]+x[1]+'</span>').join('');
  if(s!==sig){sig=s;bar.innerHTML=s}
  if(!bar.showPopover)return;/* old browsers */const open=bar.matches(':popover-open');if(!s){if(open)bar.hidePopover()}else if(!open||redo){if(open)bar.hidePopover();bar.showPopover()}}
 const shownId=id=>{const e=$(id);return !!e&&shown(e)};
 // ---------- photo mode ----------
 function photo(gp){if(!gp||CTL.dev!=='pad')return;const c=VFX.photoCam,z=v=>Math.abs(v)<.18?0:v,x=z(gp.axes[0]||0)+z(gp.axes[2]||0),y=z(gp.axes[1]||0)+z(gp.axes[3]||0),t=(gp.buttons[7]?.value||0)-(gp.buttons[6]?.value||0);
  c.yaw-=x*.035;c.pitch+=y*.025;if(Math.abs(t)>.1)c.zoom=Math.max(.25,Math.min(2.5,c.zoom*(1-t*.025)))}
 const photoKey=k=>dispatchEvent(new KeyboardEvent('keydown',{code:k,key:k,bubbles:true}));
 function photoBtn(i){const k={0:'KeyS',2:'KeyF',1:'Escape',9:'Escape'}[i];if(k)photoKey(k)}
 function photoHint(h){const g=CTL.glyph;h.onclick=e=>{const b=e.target.closest('[data-ph]');if(b){e.stopPropagation();photoKey(b.dataset.ph)}};
  h.innerHTML='<span>PHOTO MODE</span><button type="button" data-ph="KeyF">'+g('k:KeyF|g:2')+'Filter</button><button type="button" data-ph="KeyS">'+g('k:KeyS|g:0')+'Save</button><button type="button" data-ph="Escape">'+g('back')+'Exit</button>'}
 // ---------- the device changed ----------
 function dev(d,was){app=null;if(!cur){mark(null);return}if(ringOn()){const f=focused();if(!f&&(cur!==document.body||d==='pad')){focus(start(),1);guard=Math.max(guard,now()+90)} /* the first press only shows where you are */else mark(f)}else mark(null)}
 return {frame,btn,ctx:()=>ctx(),modal,busy:modal,dev,photoHint,live,keypad,move,back,focused,press:activate,get root(){return cur}}
})();
