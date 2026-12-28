// plays a few seconds in the running program (see try.ps1)
const ws = new WebSocket(process.argv[2]), P = {}; let id = 0;
ws.onmessage = e => { const m = JSON.parse(e.data); P[m.id]?.(m) }; await new Promise(r => ws.onopen = r);
const ev = x => new Promise(r => { P[++id] = m => r(m.result?.result?.value ?? m.result?.exceptionDetails?.exception?.description ?? m.error); ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: x, awaitPromise: true, returnByValue: true } })) }), wait = ms => new Promise(r => setTimeout(r, ms));
setTimeout(() => { console.log('TIMEOUT'); process.exit(1) }, 110e3);
const info = () => ev(`JSON.stringify({s:performance.now()/1000|0,view:typeof view==='undefined'?0:!!view,ready:typeof view==='undefined'?0:view?.ready(),playing:typeof playing!=='undefined'&&playing,gt:room?.gt|0,q:VFX.tier(),gpu:JSON.parse(localStorage.swarmAuto||'{}').n})`);
for (let i = 0; i < 25; i++) { const r = await info(); if (/"ready":true/.test(r)) break; await wait(1000) }
console.log('menu', await info()); await ev('startSolo();1'); await wait(9000); const r = await info(); console.log('match', r);
process.exit(/"playing":true/.test(r) ? 0 : 1);
