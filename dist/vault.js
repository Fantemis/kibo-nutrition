'use strict';
// Authenticated browser-only storage, encrypted at rest. The server serves
// the key only to the allowed owner with a valid session. No health data leaves the browser.
const vault=(()=>{
 const keyMeta=document.querySelector('meta[name="kibo-owner-key"]');
 const owner=Boolean(keyMeta&&keyMeta.content&&globalThis.crypto?.subtle);
 const name='kibo-owner-v1-encrypted';
 const enc=new TextEncoder(),dec=new TextDecoder();
 const from64=x=>Uint8Array.from(atob(x.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
 const to64=x=>btoa(Array.from(x,n=>String.fromCharCode(n)).join(''));
 let keyPromise=null,queue=Promise.resolve();
 const key=()=>keyPromise??=crypto.subtle.importKey('raw',from64(keyMeta.content),'AES-GCM',false,['encrypt','decrypt']);
 async function read(){if(!owner)return null;const raw=localStorage.getItem(name);if(!raw)return null;const record=JSON.parse(raw);if(record.v!==1)throw Error('Version');const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:from64(record.iv)},await key(),from64(record.cipher));return JSON.parse(dec.decode(plain))}
 function write(value){if(!owner)return queue;const raw=JSON.stringify(value);queue=queue.catch(()=>{}).then(async()=>{const iv=crypto.getRandomValues(new Uint8Array(12));const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(),enc.encode(raw));localStorage.setItem(name,JSON.stringify({v:1,iv:to64(iv),cipher:to64(new Uint8Array(cipher))}))});return queue}
 async function erase(){if(!owner)return;await queue.catch(()=>{});localStorage.removeItem(name)}
 return {owner,read,write,erase,flush:()=>queue}
})();
