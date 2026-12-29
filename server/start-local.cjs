'use strict';
// Dedicated private owner server for an HTTPS reverse proxy on the same host.
// Never bind to the LAN, change Tailscale config, or reuse another service's secrets.
const http=require('node:http');
const {config,createHandler}=require('./owner.cjs');
const port=Number(process.env.KIBO_PORT||8766);
if(!config() || !Number.isInteger(port) || port<1 || port>65535) {
  console.error('Kibo : configure une origine HTTPS et les paramètres OAuth propriétaire avant le démarrage.');
  process.exitCode=1;
} else {
  const handler=createHandler();
  const server=http.createServer((req,res)=>handler(req,res).catch(()=>{
    if(!res.headersSent)res.writeHead(500,{'Cache-Control':'no-store'});
    res.end();
  }));
  server.requestTimeout=125000;
  server.headersTimeout=15000;
  server.on('error',()=>{console.error('Kibo : port local indisponible.');process.exitCode=1});
  server.listen(port,'127.0.0.1',()=>console.log('Kibo privé écoute sur 127.0.0.1:'+port+'.'));
}
