'use strict';
// Dónde viven las salas. Cada sala tiene un dueño: el servidor que la cargó al último. Si en un despliegue
// conviven dos versiones, la nueva toma la sala y la anterior se entera (guarda → false, o vigila) y la suelta.
class Memoria{ // para jugar en tu computadora y para las pruebas
 constructor(mapa=new Map()){this.m=mapa;this.yo=Symbol('servidor')}
 async crea(d){if(this.m.has(d.codigo))return false;this.m.set(d.codigo,{s:JSON.stringify(d),dueno:this.yo,ven:new Set()});return true}
 async toma(c){const r=this.m.get(c);if(!r)return null;const d=JSON.parse(r.s);if(d.expira<Date.now()){this.m.delete(c);return null}r.dueno=this.yo;for(const f of r.ven)f();return d}
 async guarda(d){const r=this.m.get(d.codigo);if(!r||r.dueno!==this.yo)return false;r.s=JSON.stringify(d);return true}
 vigila(c,perdida){const r=this.m.get(c),f=()=>{if(r.dueno!==this.yo)perdida()};r?.ven.add(f);return()=>r?.ven.delete(f)}
 suelta(){}
}
class Firestore{
 constructor(){const{Firestore:F,Timestamp}=require('@google-cloud/firestore');this.T=Timestamp;this.col=new F({ignoreUndefinedProperties:true}).collection('salas');this.yo=require('crypto').randomUUID();this.vistas=new Map()}
 // la partida va como texto: Firestore no acepta listas dentro de listas
 fila(d){return{datos:JSON.stringify(d),dueno:this.yo,expira:this.T.fromMillis(d.expira)}}
 async crea(d){try{const r=await this.col.doc(d.codigo).create(this.fila(d));this.vistas.set(d.codigo,r.writeTime);return true}catch(e){if(e.code===6)return false;throw e}}
 async toma(c){for(let n=0;n<4;n++){const s=await this.col.doc(c).get();if(!s.exists)return null;const d=JSON.parse(s.get('datos'));if(d.expira<Date.now())return null;
   try{const r=await s.ref.update({dueno:this.yo},{lastUpdateTime:s.updateTime});this.vistas.set(c,r.writeTime);return d}catch(e){if(e.code!==9)throw e}}
  throw new Error('sala muy disputada')}
 async guarda(d){try{const r=await this.col.doc(d.codigo).update(this.fila(d),{lastUpdateTime:this.vistas.get(d.codigo)});this.vistas.set(d.codigo,r.writeTime);return true}catch(e){if(e.code===9||e.code===5)return false;throw e}}
 vigila(c,perdida){return this.col.doc(c).onSnapshot(s=>{if(!s.exists||s.get('dueno')!==this.yo)perdida()},e=>console.error('vigila',e.code))}
 suelta(c){this.vistas.delete(c)}
}
module.exports={Memoria,Firestore};
