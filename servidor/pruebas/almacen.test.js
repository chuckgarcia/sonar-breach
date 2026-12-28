// Imita las respuestas de Firestore (códigos 5, 6 y 9, y la hora de última escritura) para probar el cambio de dueño
const test=require('node:test'),A=require('node:assert'),Module=require('module');
const docs=new Map(),oyen=new Map();let t=0;const falla=c=>{throw Object.assign(new Error('codigo '+c),{code:c})};
const doc=id=>({create:async d=>{if(docs.has(id))falla(6);docs.set(id,{d,t:++t});return{writeTime:t}},get:async()=>{const r=docs.get(id);return{exists:!!r,updateTime:r?.t,get:k=>r?.d[k],ref:doc(id)}},
 update:async(d,p)=>{const r=docs.get(id);if(!r)falla(5);if(p.lastUpdateTime!==r.t)falla(9);docs.set(id,{d:{...r.d,...d},t:++t});const n=docs.get(id);for(const f of oyen.get(id)||[])f({exists:true,get:k=>n.d[k]});return{writeTime:t}},
 onSnapshot:f=>{(oyen.get(id)||oyen.set(id,new Set()).get(id)).add(f);return()=>oyen.get(id).delete(f)}});
const carga=Module._load;Module._load=function(n,...a){return n==='@google-cloud/firestore'?{Firestore:class{collection(){return{doc}}},Timestamp:{fromMillis:m=>m}}:carga.call(this,n,...a)};
const{Firestore}=require('../almacen.js');
test('crear, guardar, tomar y perder una sala',async()=>{const a=new Firestore(),b=new Firestore(),d={codigo:'AAAABBBB',expira:Date.now()+1e6,x:1};A.equal(await a.crea(d),true);A.equal(await b.crea(d),false);d.x=2;A.equal(await a.guarda(d),true);
 let perdida=0;a.vigila(d.codigo,()=>perdida++);const e=await b.toma(d.codigo);A.equal(e.x,2);A.equal(perdida,1);d.x=3;A.equal(await a.guarda(d),false);e.x=4;A.equal(await b.guarda(e),true);A.equal((await a.toma(d.codigo)).x,4);A.equal(await a.toma('ZZZZZZZZ'),null);
 A.equal(await a.crea({codigo:'CCCCDDDD',expira:1}),true);A.equal(await b.toma('CCCCDDDD'),null)});
