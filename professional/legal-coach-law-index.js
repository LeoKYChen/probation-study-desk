/* T04: current consolidated snapshot lookup, not historical applicability advice. */
(function(root){
 'use strict';
 const names=['中華民國刑法','刑事訴訟法','少年事件處理法','保安處分執行法'];
 const lawName=s=>s==='刑法'?'中華民國刑法':s;
 function number(s){
   const m=String(s).replace(/\s/g,'').match(/^(?:第)?(\d+)(?:條)?(?:(?:之|-)(\d+))?$/);
   return m?m[1]+(m[2]?'-'+m[2]:''):null;
 }
 function create(snapshot){
   if(snapshot?.schemaVersion!=='legal-coach-laws/v1'||snapshot.scope!=='current-consolidated-only'||
      snapshot.source!=='https://law.moj.gov.tw/api/Ch/Law/JSON'||!snapshot.officialUpdateDate||
      !Number.isFinite(Date.parse(snapshot.retrievedAt))||!Array.isArray(snapshot.laws))throw Error('法規快照無效');
   const index=new Map(),seen=new Set();
   for(const law of snapshot.laws){
     if(!names.includes(law.name)||seen.has(law.name)||!/^https:\/\/law\.moj\.gov\.tw\/LawClass\/LawAll\.aspx\?pcode=[a-z0-9]+$/i.test(law.url)||!Array.isArray(law.articles)||!law.articles.length)throw Error('法規來源無效');
     seen.add(law.name);
     for(const a of law.articles){
       const n=number(a.number),key=law.name+':'+n;
       if(!n||index.has(key)||typeof a.text!=='string'||!a.text.trim())throw Error('條文格式無效');
       index.set(key,Object.freeze({id:key,law:law.name,article:n,text:a.text,url:law.url,
         officialUpdateDate:snapshot.officialUpdateDate,retrievedAt:snapshot.retrievedAt,
         modifiedDate:law.modifiedDate||null,effectiveDate:law.effectiveDate||null,effectiveNote:law.effectiveNote||null,
         scope:'current-consolidated-only',applicability:'unverified'}));
     }
   }
   if(seen.size!==names.length)throw Error('法規快照不完整');
   function lookup(law,article){return index.get(lawName(law)+':'+number(article))||null;}
   function validateCitation(c){
     const a=c&&lookup(c.law,c.article);
     return !!a&&typeof c.quote==='string'&&!!c.quote.trim()&&a.text.includes(c.quote);
   }
   return Object.freeze({lookup,validateCitation,size:index.size});
 }
 const api={create,number};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 else root.Study30LegalLawIndex=api;
})(typeof window!=='undefined'?window:globalThis);
