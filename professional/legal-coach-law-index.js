/* T04: current consolidated snapshot lookup, not historical applicability advice. */
(function(root){
 'use strict';
 const names=['中華民國刑法','刑事訴訟法','少年事件處理法','保安處分執行法'];
 const lawName=s=>s==='刑法'?'中華民國刑法':s;
 function number(s){
   const m=String(s).replace(/\s/g,'').match(/^(?:第)?(\d+)(?:-(\d+)(?:條)?|條之(\d+)|之(\d+)|條)?$/);
   const suffix=m&&(m[2]||m[3]||m[4]);
   return m?m[1]+(suffix?'-'+suffix:''):null;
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
   // Explicit references only: do not infer relevance from a mere keyword hit.
   function references(text){
     const found=new Map(),unresolved=[];
     const pattern=/(中華民國刑法|刑事訴訟法|少年事件處理法|保安處分執行法|刑法)\s*第\s*(\d+)(?:\s*-\s*(\d+)\s*條|\s*條(?:\s*之\s*(\d+))?)/g;
     for(const m of String(text||'').slice(0,24000).matchAll(pattern)){
       const suffix=m[3]||m[4];
       const n=m[2]+(suffix?'-'+suffix:'');
       const a=lookup(m[1],n);
       if(a)found.set(a.id,a);
       else if(!unresolved.some(x=>x.law===lawName(m[1])&&x.article===n))
         unresolved.push({law:lawName(m[1]),article:n});
     }
     return {articles:[...found.values()].slice(0,12),unresolved:unresolved.slice(0,12)};
   }
   return Object.freeze({lookup,validateCitation,references,size:index.size});
 }
 const api={create,number};
 root.Study30LegalLawIndex=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
