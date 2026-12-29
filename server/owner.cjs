'use strict';
const {createHmac,randomBytes,createHash,timingSafeEqual}=require('node:crypto');
const {readFile}=require('node:fs/promises');
const path=require('node:path');
const {createRoute}=require('./estimate-route.cjs');
const OWNER_ID=26353209;
const SESSION='__Host-kibo_session',FLOW='__Host-kibo_flow';
const ASSETS={'app.js':'text/javascript; charset=utf-8','game.js':'text/javascript; charset=utf-8','nutrition.js':'text/javascript; charset=utf-8','icons.js':'text/javascript; charset=utf-8','vault.js':'text/javascript; charset=utf-8','style.css':'text/css; charset=utf-8','ciqual.json':'application/json; charset=utf-8','logo.svg':'image/svg+xml','summit.svg':'image/svg+xml','dm.woff':'font/woff'};
const rand=()=>randomBytes(32).toString('base64url');
function same(a,b){if(typeof a!=='string'||typeof b!=='string')return false;const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y)}
function sign(payload,secret){const body=Buffer.from(JSON.stringify(payload)).toString('base64url');return body+'.'+createHmac('sha256',secret).update(body).digest('base64url')}
function verify(token,secret,kind,now=Date.now()){try{const [body,signature,extra]=String(token).split('.');if(extra||!body||!signature||!same(signature,createHmac('sha256',secret).update(body).digest('base64url')))return null;const p=JSON.parse(Buffer.from(body,'base64url'));return p.kind===kind&&Number.isFinite(p.exp)&&p.exp>now?p:null}catch{return null}}
function cookie(name,value,age){return `${name}=${value}; Path=/; Max-Age=${age}; Secure; HttpOnly; SameSite=Lax`}
function cookies(raw=''){const result={};for(const part of raw.split(';')){const i=part.indexOf('=');if(i>0){const key=part.slice(0,i).trim();if(key===SESSION||key===FLOW){if(Object.hasOwn(result,key))result[key]='';else result[key]=part.slice(i+1).trim()}}}return result}
function config(env=process.env){
 try{const origin=new URL(env.KIBO_OWNER_ORIGIN);if(origin.protocol!=='https:'||origin.origin!==env.KIBO_OWNER_ORIGIN||origin.username||origin.password||!env.KIBO_GITHUB_CLIENT_ID||!env.KIBO_GITHUB_CLIENT_SECRET||!/^[a-f\d]{64}$/i.test(env.KIBO_SESSION_SECRET||'')||!/^[a-f\d]{64}$/i.test(env.KIBO_DATA_SECRET||''))return null;
 return {origin:origin.origin,host:origin.host,clientId:env.KIBO_GITHUB_CLIENT_ID,clientSecret:env.KIBO_GITHUB_CLIENT_SECRET,sessionSecret:env.KIBO_SESSION_SECRET,dataSecret:env.KIBO_DATA_SECRET}
 }catch{return null}
}
function baseHeaders(res){res.setHeader('Cache-Control','private, no-store');res.setHeader('CDN-Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');res.setHeader('Referrer-Policy','same-origin');res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; font-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'")}
function respond(res,status,type,body){res.statusCode=status;res.setHeader('Content-Type',type);res.end(body)}
function redirect(res,url){res.statusCode=303;res.setHeader('Location',url);res.end()}
function loginPage(res,status,message){respond(res,status,'text/html; charset=utf-8',`<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Kibo · Accès privé</title><style>body{margin:0;background:#f8f6f1;color:#26272b;font:16px system-ui;display:grid;min-height:100vh;place-items:center}main{background:white;border:1px solid #e6ddd1;padding:2rem;max-width:400px;border-radius:22px;margin:1rem}a{display:block;color:#a93e17;margin-top:1rem}.login{background:#a93e17;color:white;text-align:center;padding:1rem;border-radius:12px;text-decoration:none;font-weight:bold}p{line-height:1.55}</style><main><p>🦊 KIBO · ESPACE PRIVÉ</p><h1>Accès propriétaire</h1><p>${message}</p>${status===503?'':'<a class="login" href="/auth/login">Se connecter avec GitHub</a>'}<a href="https://fantemis.github.io/kibo-nutrition/">Voir la démo publique (données fictives)</a></main></html>`)}
const validOwner=p=>p&&p.sub===OWNER_ID;
function createHandler({getConfig=()=>config(),fetcher=globalThis.fetch,now=()=>Date.now(),distDir=path.resolve(__dirname,'../dist'),estimate}={}){
 const estimateRoute=createRoute(estimate);
 return async function handler(req,res){
  baseHeaders(res);const c=getConfig();if(!c)return loginPage(res,503,'Authentification non configurée. L’accès réel est fermé.');
  if(req.headers.host!==c.host)return respond(res,403,'text/plain','Origine non autorisée');
  const url=new URL(req.url,c.origin);
  const rawRoute=url.pathname==='/api/owner'||url.pathname==='/api/owner.js'?url.searchParams.get('route')||'':url.pathname.slice(1);
  const route=rawRoute.replace(/^\//,'');const jar=cookies(req.headers.cookie);
  const session=verify(jar[SESSION],c.sessionSecret,'session',now()),authorized=validOwner(session);
  if(route==='api/meals/estimate')return estimateRoute(req,res,{authorized,origin:c.origin});
  if(route==='auth/login'&&req.method==='GET'){
   const state=rand(),verifier=rand(),challenge=createHash('sha256').update(verifier).digest('base64url');
   res.setHeader('Set-Cookie',cookie(FLOW,sign({kind:'oauth',state,verifier,exp:now()+600000},c.sessionSecret),600));
   const target=new URL('https://github.com/login/oauth/authorize');target.search=new URLSearchParams({client_id:c.clientId,redirect_uri:c.origin+'/auth/callback',scope:'read:user',state,code_challenge:challenge,code_challenge_method:'S256',allow_signup:'false',prompt:'select_account'}).toString();return redirect(res,target.href)
  }
  if(route==='auth/callback'&&req.method==='GET'){
   res.setHeader('Set-Cookie',[cookie(FLOW,'',0),cookie(SESSION,'',0)]);
   const flow=verify(jar[FLOW],c.sessionSecret,'oauth',now());
   const state=url.searchParams.getAll('state'),codes=url.searchParams.getAll('code');
   if(!flow||state.length!==1||codes.length!==1||!same(state[0],flow.state)||!codes[0]||codes[0].length>256)return loginPage(res,400,'Connexion expirée ou invalide. Réessaie.');
   try{
    const tokenRes=await fetcher('https://github.com/login/oauth/access_token',{method:'POST',headers:{Accept:'application/json','Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:c.clientId,client_secret:c.clientSecret,code:codes[0],redirect_uri:c.origin+'/auth/callback',code_verifier:flow.verifier}),signal:AbortSignal.timeout(10000)});
    const token=await tokenRes.json();if(!tokenRes.ok||typeof token.access_token!=='string'||token.error)return loginPage(res,403,'Authentification GitHub refusée.');
    const userRes=await fetcher('https://api.github.com/user',{headers:{Accept:'application/vnd.github+json','User-Agent':'Kibo-owner',Authorization:'Bearer '+token.access_token,'X-GitHub-Api-Version':'2022-11-28'},signal:AbortSignal.timeout(10000)});
    if(!userRes.ok)return loginPage(res,403,'Identité GitHub non vérifiable.');
    const user=await userRes.json();if(user.id!==OWNER_ID)return loginPage(res,403,'Ce compte n’est pas autorisé.');
    res.setHeader('Set-Cookie',[cookie(FLOW,'',0),cookie(SESSION,sign({kind:'session',sub:OWNER_ID,exp:now()+14400000,nonce:rand()},c.sessionSecret),14400)]);return redirect(res,'/')
   }catch{return loginPage(res,502,'Connexion GitHub indisponible. Réessaie.')}
  }
  if(route==='auth/logout'){
   if(req.method!=='POST'||req.headers.origin!==c.origin)return respond(res,403,'text/plain','Requête non autorisée');
   res.setHeader('Set-Cookie',[cookie(SESSION,'',0),cookie(FLOW,'',0)]);return redirect(res,'/')
  }
  if(req.method!=='GET')return respond(res,405,'text/plain','Méthode non autorisée');
  if(!authorized)return route===''?loginPage(res,401,'Cet espace est réservé au propriétaire.'):respond(res,401,'text/plain','Authentification requise');
  if(route==='auth/session')return respond(res,204,'text/plain','');
  if(route===''||route==='index.html'){
   try{const html=await readFile(path.join(distDir,'index.html'),'utf8');const key=createHmac('sha256',c.dataSecret).update('kibo-vault:'+OWNER_ID).digest('base64url');return respond(res,200,'text/html; charset=utf-8',html.replace('</head>',`<meta name="kibo-owner-key" content="${key}"></head>`))}catch{return respond(res,500,'text/plain','Application indisponible')}
  }
  if(!Object.hasOwn(ASSETS,route))return respond(res,404,'text/plain','Introuvable');
  try{return respond(res,200,ASSETS[route],await readFile(path.join(distDir,route)))}catch{return respond(res,404,'text/plain','Introuvable')}
 }
}
module.exports={OWNER_ID,SESSION,FLOW,sign,verify,cookie,config,createHandler};
