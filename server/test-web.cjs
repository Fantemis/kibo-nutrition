'use strict';
// Local test-only server; never deployed. Production API does not import this module.
const http=require('node:http');
const {readFile}=require('node:fs/promises');
const path=require('node:path');
const {createHandler}=require('./owner.cjs');
const origin='http://127.0.0.1:4173';
const handler=createHandler({getConfig:()=>({origin,host:'127.0.0.1:4173',clientId:'test',clientSecret:'test',sessionSecret:'e'.repeat(64),dataSecret:'d'.repeat(64)})});
const types={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',svg:'image/svg+xml',woff:'font/woff'};
http.createServer(async(req,res)=>{
 const url=new URL(req.url,origin);
 if(url.pathname.startsWith('/dist/')){
  const name=url.pathname.slice(6)||'index.html';
  if(!/^[a-z0-9._-]+$/i.test(name))return res.writeHead(404).end();
  try{const data=await readFile(path.resolve(__dirname,'../dist',name));res.writeHead(200,{'Content-Type':types[name.split('.').at(-1)]||'application/octet-stream'});return res.end(data)}catch{return res.writeHead(404).end()}
 }
 return handler(req,res)
}).listen(4173,'127.0.0.1');
