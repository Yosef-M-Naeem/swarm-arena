// Locks a file with a password, so the site can offer it to people who know the word: node lock.mjs <in> <out.enc>   (password in the environment: DLPASS)
// File: salt (16) + iv (12) + AES-256-GCM of the content; key = PBKDF2-SHA256, 600000 rounds. home.js opens it in the browser.
import {readFileSync,writeFileSync} from 'node:fs';
const [,,src,out]=process.argv,pass=process.env.DLPASS;if(!pass||!out){console.error('usage: DLPASS=... node lock.mjs <in> <out.enc>');process.exit(1)}
const S=crypto.subtle,salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
const base=await S.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']),key=await S.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},base,{name:'AES-GCM',length:256},false,['encrypt']);
writeFileSync(out,Buffer.concat([salt,iv,new Uint8Array(await S.encrypt({name:'AES-GCM',iv},key,readFileSync(src)))]));
