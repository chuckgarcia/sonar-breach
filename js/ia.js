'use strict';
// La computadora. Solo recibe la vista de un jugador: no puede espiar tu flota.
(function(raiz){
const R=typeof module!=='undefined'&&module.exports?require('./reglas.js'):raiz.Reglas;
// Qué tan probable es que haya un barco en cada casilla, con lo que se sabe
function pesos(v,nivel){
 const usado=new Set(v.mis.map(t=>t.c)),hund=new Set(v.hundidos.flatMap(R.casillas)),abiertos=v.mis.filter(t=>t.toco&&!hund.has(t.c)).map(t=>t.c);
 const no=new Set(usado);for(const c of abiertos)no.delete(c);
 if(v.op.sinTocarse)for(const c of hund)for(const n of R.vecinas(c))no.add(n);
 const vivos=R.FLOTA.map((b,i)=>({l:b[1],i})).filter(b=>!v.hundidos.some(s=>s.i===b.i)),peso=Array(100).fill(0);
 for(const b of vivos)for(let o=0;o<2;o++)for(let y=0;y<10;y++)for(let x=0;x<10;x++){
  if(x+(o?1:b.l)>10||y+(o?b.l:1)>10)continue;
  const cs=R.casillas({x,y,v:o,l:b.l});if(cs.some(c=>no.has(c)))continue;
  const k=cs.filter(c=>abiertos.includes(c)).length;if(abiertos.length&&!k)continue;
  for(const c of cs)if(!usado.has(c))peso[c]+=nivel===2||k?Math.pow(12,k):1;
 }
 if(nivel)for(const p of v.pistas||[]){const n=R.restan(p,v.mis),z=R.zona(p.i,p).filter(c=>!usado.has(c));for(const c of z)peso[c]*=n?1+(p.i===0?3:1)*n/z.length*3:.04} // pistas del avión y del sonar
 return{peso,usado,abiertos}}
const alguno=(a,azar)=>a[azar()*a.length|0];
function elegir(v,nivel=1,azar=Math.random){
 const{peso,usado,abiertos}=pesos(v,nivel),libres=[...Array(100).keys()].filter(c=>!usado.has(c));
 if(nivel===0&&(!abiertos.length||azar()<.35))return alguno(libres,azar);        // Recluta: a veces olvida que te tocó
 const ops=libres.filter(c=>peso[c]>0);if(!ops.length)return alguno(libres,azar);
 const calido=nivel===1&&(v.pistas||[]).some(p=>p.i===0&&R.restan(p,v.mis)>0);
 if(!abiertos.length&&nivel<2&&!calido){const p=ops.filter(c=>(c%10+(c/10|0))%2===0&&peso[c]>=1);return alguno(p.length?p:ops,azar)} // Capitán: tablero de ajedrez
 const m=Math.max(...ops.map(c=>peso[c]));return alguno(ops.filter(c=>peso[c]>=m*(nivel===2?.97:.6)),azar)}  // Almirante: la casilla más probable
// Modo táctico: qué habilidad usar este turno, o null
function habilidad(v,nivel=1,azar=Math.random){
 const p=v.puede;if(!v.op.tactico||!p.some(Boolean))return null;
 if(nivel===0){if(azar()>.14)return null;const i=alguno([0,1,2,3].filter(i=>p[i]),azar);return i==null?null:{i,d:{c:azar()*100|0,v:azar()<.5?1:0}}}
 const{peso,abiertos,usado}=pesos(v,nivel),heridos=v.flota.filter(s=>!R.hundido(s,v.recibidos)&&R.casillas(s).some(c=>v.recibidos.includes(c)));
 const mejor=i=>{let m={s:-1};for(let c=0;c<100;c++)for(let o=0;o<(i?2:1);o++){const z=R.zona(i,{c,v:o}),s=z.reduce((a,q)=>a+peso[q],0)+azar()*.01;if(z.some(q=>!usado.has(q))&&s>m.s)m={s,d:{c,v:o}}}return m.d};
 if(p[2]&&heridos.length&&azar()<(nivel===2?.75:.4))return{i:2,d:{}};
 if(p[1]&&(abiertos.length||v.mis.length>14)&&azar()<(nivel===2?.6:.3))return{i:1,d:mejor(1)};
 if(!abiertos.length&&v.mis.length>5){if(p[0]&&azar()<(nivel===2?.6:.35))return{i:0,d:mejor(0)};if(p[3]&&azar()<(nivel===2?.6:.35))return{i:3,d:mejor(3)}}
 const d=v.flota.find(s=>s.i===4);if(p[4]&&v.recibidos.slice(-2).some(c=>R.casillas(d).some(q=>R.vecinas(q).includes(c)))){const o=[[1,0],[-1,0],[0,1],[0,-1]].filter(([a,b])=>{const n={...d,x:d.x+a,y:d.y+b};return R.cabe(n,v.flota,v.op)&&!R.casillas(n).some(c=>v.recibidos.includes(c))});if(o.length){const[a,b]=alguno(o,azar);return{i:4,d:{dx:a,dy:b}}}}
 return null}
const IA={elegir,habilidad,NIVELES:['Recluta','Capitán','Almirante'],
 DETALLE:['Dispara al azar y a veces se distrae.','Busca con método y remata lo que toca.','Calcula dónde es más probable que estés.']};
if(typeof module!=='undefined'&&module.exports)module.exports=IA;else raiz.IA=IA;
})(typeof self!=='undefined'?self:this);
