// Shared browser/server draft contract: normalize only after rejecting unexpected fields.
import '../../professional/structure-coach-model.js';
import '../../professional/legal-coach-model.js';
const S=globalThis.Study30StructureCoachModel,M=globalThis.Study30LegalCoachModel;
const exact=(x,keys)=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
export function validateDraft(d,c,q){
  if(!exact(d,['version','facts','coreQuestion','prerequisites','outline','paragraph','checks','weakness','nextGoal'])||d.version!==1||!S.valid(d))return false;
  if(!exact(d.paragraph,['issue','rule','application','conclusion','combined'])||!d.outline.every(o=>exact(o,['title','question','role'])))return false;
  return M.readyForHint({...c,active:true,finished:false,questionBody:q.body,coach:d});
}
