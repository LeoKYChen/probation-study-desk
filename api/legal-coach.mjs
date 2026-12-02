import {createRuntime} from '../server/legal-coach/runtime.mjs';
const branch='experiment/study30-ai-legal-coach-t01-t02-20261201';
// Require the isolated preview branch even if somebody accidentally sets ENABLED on production.
export default {
 async fetch(request){
  if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!==branch){
   return new Response(JSON.stringify({ok:false,code:'coach_disabled'}),{status:503,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
  }
  return createRuntime()(request);
 }
};
