'use strict';
// Prueba rápida del servidor publicado: dos jugadores entran a una sala, disparan y se van. Uso: node humo.js wss://…/ws
const WebSocket=require('ws'),R=require('../js/reglas.js'),url=process.argv[2],A=require('node:assert');
const une=()=>new Promise((ok,no)=>{const w=new WebSocket(url,{origin:'https://chuckgarcia.github.io',handshakeTimeout:30000}),b=[],q=[];w.on('message',d=>{const m=JSON.parse(d),i=q.findIndex(x=>x.f(m));i<0?b.push(m):q.splice(i,1)[0].ok(m)});w.on('error',no);w.on('open',()=>ok(w));
 w.lee=f=>new Promise(r=>{const i=b.findIndex(f);i<0?q.push({f,ok:r}):r(b.splice(i,1)[0])});w.m=o=>w.send(JSON.stringify({ver:R.PROTOCOLO,...o}))});
setTimeout(()=>{console.error('El servidor no respondió a tiempo');process.exit(1)},60000).unref();
(async()=>{const a=await une(),b=await une();a.m({t:'crear',nombre:'Prueba'});const s=await a.lee(m=>m.t==='sala'||m.t==='error');A.equal(s.t,'sala',s.e);b.m({t:'unir',sala:s.sala,nombre:'Prueba'});await b.lee(m=>m.t==='sala');for(const w of[a,b])w.m({t:'flota',flota:R.flotaAlAzar()});
 const e=await a.lee(m=>m.fase==='jugar');(e.juego.turno===0?a:b).m({t:'tiro',c:0});A.equal((await a.lee(m=>m.t==='ev')).tiros[0].c,0);
 a.terminate();const c=await une();c.m({t:'volver',sala:s.sala,clave:s.clave});const v=await c.lee(m=>m.t==='estado'||m.t==='error');A.equal(v.fase,'jugar');A.equal(v.juego.mis.length+v.juego.recibidos.length,1);c.m({t:'salir'});b.m({t:'salir'});console.log('Servidor en orden: sala, disparo y reconexión');setTimeout(()=>process.exit(0),500)})().catch(e=>{console.error(e.message);process.exit(1)});
