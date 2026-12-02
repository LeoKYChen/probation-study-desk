import {createRuntime} from '../server/legal-coach/runtime.mjs';
// Preview branch only. Production remains off unless every server-side setting is present.
export default {
 async fetch(request){
  return createRuntime()(request);
 }
};
