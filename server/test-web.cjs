'use strict';
// Local test-only server; never deployed. Production API does not import this module.
const https=require('node:https');
const {mkdtempSync,readFileSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {execFileSync}=require('node:child_process');
const {readFile}=require('node:fs/promises');
const path=require('node:path');
const {createHandler}=require('./owner.cjs');
const {origin,port}=require('../e2e/origin.cjs');
const handler=createHandler({getConfig:()=>({origin,host:new URL(origin).host,clientId:'test',clientSecret:'test',sessionSecret:'e'.repeat(64),dataSecret:'d'.repeat(64)})});
const types={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',svg:'image/svg+xml',woff:'font/woff'};
const tmp=mkdtempSync(path.join(tmpdir(),'kibo-test-'));
execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',path.join(tmp,'key.pem'),'-out',path.join(tmp,'cert.pem'),'-days','1','-subj','/CN=localhost','-addext','subjectAltName=IP:127.0.0.1'],{stdio:'ignore'});
const tls={key:readFileSync(path.join(tmp,'key.pem')),cert:readFileSync(path.join(tmp,'cert.pem'))};rmSync(tmp,{recursive:true,force:true});
https.createServer(tls,async(req,res)=>{
 const url=new URL(req.url,origin);
 if(url.pathname.startsWith('/dist/')){
  const name=url.pathname.slice(6)||'index.html';
  if(!/^[a-z0-9._-]+$/i.test(name))return res.writeHead(404).end();
  try{const data=await readFile(path.resolve(__dirname,'../dist',name));res.writeHead(200,{'Content-Type':types[name.split('.').at(-1)]||'application/octet-stream'});return res.end(data)}catch{return res.writeHead(404).end()}
 }
 return handler(req,res)
}).listen(port,'127.0.0.1');
