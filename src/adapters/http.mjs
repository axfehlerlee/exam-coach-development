import {createServer} from 'node:http';
import {RuleError,requireRole,ROLES} from '../domain/coach.mjs';
import {dashboard,dashboardScript} from './dashboard.mjs';
async function readJson(req) {
  if (!/^application\/json(?:;|$)/i.test(req.headers['content-type']||'')) throw new RuleError(415,'JSON_REQUIRED');
  const chunks=[];let bytes=0;for await(const chunk of req){bytes+=chunk.length;if(bytes>8192)throw new RuleError(413,'BODY_TOO_LARGE');chunks.push(chunk);}
  try{return JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw new RuleError(400,'INVALID_JSON')}
}
export function roleServer({role,auth,workspace}) {
  if(!ROLES.includes(role))throw new TypeError('Invalid role');
  return createServer(async(req,res)=>{
    const send=(status,data,type='application/json; charset=utf-8')=>{res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'"});res.end(type.startsWith('application/json')?JSON.stringify(data):data)};
    try{
      if(!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host||''))throw new RuleError(403,'HOST_FORBIDDEN');
      const path=new URL(req.url,'http://localhost').pathname;const method=req.method;
      if(req.headers.origin && req.headers.origin!==`http://${req.headers.host}`)throw new RuleError(403,'ORIGIN_FORBIDDEN');
      if(method==='GET'&&path==='/health')return send(200,{role,mode:'synthetic-development'});
      if(method==='GET'&&path==='/')return send(200,dashboard(role),'text/html; charset=utf-8');
      if(method==='GET'&&path==='/dashboard.js')return send(200,dashboardScript,'text/javascript; charset=utf-8');
      const actor=auth.authenticate(req.headers.authorization);requireRole(actor,role);
      if(method==='GET'&&path==='/api/workspace')return send(200,workspace.view(actor,role));
      if(role!=='learner')throw new RuleError(403,'FORBIDDEN');
      if(method==='POST'&&path==='/api/attempt')return send(200,workspace.submit(actor,await readJson(req)));
      if(method==='POST'&&path==='/api/chat')return send(200,workspace.chat(actor,await readJson(req)));
      if(method==='DELETE'&&path==='/api/memory')return send(200,workspace.clear(actor));
      throw new RuleError(404,'NOT_FOUND');
    }catch(e){if(!res.headersSent)send(e instanceof RuleError?e.status:500,{error:e instanceof RuleError?e.code:'INTERNAL_ERROR'});else res.end();}
  });
}
