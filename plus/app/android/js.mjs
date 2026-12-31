// runs one line of JavaScript in the app's page (through adb forward tcp:9333) and prints the answer
const t=(await (await fetch('http://127.0.0.1:9333/json')).json()).find(x=>x.type==='page'),w=new WebSocket(t.webSocketDebuggerUrl);
w.onopen=()=>w.send(JSON.stringify({id:1,method:'Runtime.evaluate',params:{expression:process.argv[2],awaitPromise:true,returnByValue:true}}));
w.onmessage=e=>{const m=JSON.parse(e.data);if(m.id!==1)return;const x=m.result?.exceptionDetails;console.log(x?'JS ERROR '+(x.exception?.description||x.text):m.result.result.value);process.exit(x?1:0)};setTimeout(()=>{console.log('no answer');process.exit(1)},30000);
