'use strict';

const {createEstimator, MAX_INPUT, readBounded, fail}=require('./dual-estimate.cjs');
const MAX_BODY=4096;
function json(res,status,body) {
  res.statusCode=status;
  res.setHeader('Content-Type','application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}
async function requestText(req) {
  if(!(req.headers['content-type']||'').match(/^application\/json(?:\s*;|$)/i)) throw fail(415,'json_required');
  if(Number(req.headers['content-length']||0)>MAX_BODY) throw fail(413,'too_large');
  let body=req.body;
  if(body===undefined) body=await readBounded(req,MAX_BODY);
  if(Buffer.isBuffer(body)) body=body.toString('utf8');
  if(typeof body==='string') {
    if(Buffer.byteLength(body)>MAX_BODY) throw fail(413,'too_large');
    try{body=JSON.parse(body)}catch{throw fail(400,'invalid_json')}
  }
  if(!body || typeof body!=='object' || Object.keys(body).length!==1 ||
    typeof body.text!=='string' || !body.text.trim() || body.text.length>MAX_INPUT) throw fail(400,'invalid_text');
  return body.text.trim();
}
function createRoute(estimate=createEstimator()) {
  return async function estimateRoute(req,res,{authorized,origin}) {
    if(!authorized) return json(res,401,{error:'auth_required'});
    if(req.method!=='POST') {res.setHeader('Allow','POST');return json(res,405,{error:'post_required'});}
    if(req.headers.origin!==origin) return json(res,403,{error:'wrong_origin'});
    const cancelled=new AbortController();
    const close=()=>cancelled.abort();
    res.once?.('close',close);
    try {
      const meal=await requestText(req);
      const result=await estimate(meal,{signal:cancelled.signal});
      return json(res,200,result);
    } catch(e) {
      // No raw model output, meal, prompt or internal paths in logs or responses.
      const status=[400,413,415,422,429,503].includes(e.status)?e.status:503;
      if(status===429) res.setHeader('Retry-After','5');
      return json(res,status,{error:e.code && /^[a-z_]{1,48}$/.test(e.code)?e.code:'estimate_unavailable'});
    } finally {res.off?.('close',close);}
  };
}
module.exports={createRoute};
