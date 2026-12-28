const test=require('node:test'),A=require('node:assert'),R=require('../js/reglas.js'),IA=require('../js/ia.js');
const fila=()=>R.FLOTA.map((b,i)=>({i,l:b[1],x:0,y:i*2,v:0}));
test('las flotas al azar son válidas, con y sin tocarse',()=>{for(let i=0;i<400;i++)for(const s of[true,false]){const op={sinTocarse:s};A.ok(R.flotaValida(R.flotaAlAzar(op),op))}});
test('rechaza flotas encimadas, fuera del tablero o incompletas',()=>{const f=fila();f[1].y=0;A.ok(!R.flotaValida(f));const h=fila();h[0].x=6;A.ok(!R.flotaValida(h));A.ok(!R.flotaValida(fila().slice(1)))});
test('turnos, agua, tocado, hundido y tiros repetidos',()=>{const g=R.nueva(fila(),fila());
 A.equal(R.disparar(g,1,0).error,'No es tu turno');A.equal(R.disparar(g,0,80).res,'tocado');A.equal(g.turno,1);A.equal(R.disparar(g,1,99).res,'agua');
 A.ok(R.disparar(g,0,80).error);const r=R.disparar(g,0,81);A.equal(r.res,'hundido');A.equal(r.barco.i,4)});
test('turno extra al acertar',()=>{const g=R.nueva(fila(),fila(),{turnoExtra:true});R.disparar(g,0,0);A.equal(g.turno,0);R.disparar(g,0,99);A.equal(g.turno,1)});
test('la vista no revela barcos a flote',()=>{const g=R.nueva(fila(),fila());R.disparar(g,0,0);const v=R.vista(g,0);A.equal(v.hundidos.length,0);A.ok(!('flotas'in v))});
test('la computadora siempre termina y mejora con el nivel',()=>{const med=[0,1,2].map(n=>{let t=0;for(let k=0;k<150;k++){const op={sinTocarse:k%2===0},g=R.nueva(R.flotaAlAzar(op),R.flotaAlAzar(op),op);
  while(g.gana===null){const r=R.disparar(g,0,IA.elegir(R.vista(g,0),n));A.ok(!r.error);t++;R.pasar(g,1)}}return t/150});console.log('tiros promedio para ganar:',med.map(x=>x.toFixed(1)).join(' / '));A.ok(med[0]>med[1]&&med[1]>med[2])});

const tac=()=>R.nueva(fila(),fila(),{tactico:true});
test('habilidades: una por turno, un solo uso y solo en modo táctico',()=>{A.ok(R.habilidad(R.nueva(fila(),fila()),0,2).error);const g=tac();A.equal(R.habilidad(g,0,0,{c:0}).n,2);A.ok(R.habilidad(g,0,3,{c:0}).error);A.equal(g.turno,0);R.disparar(g,0,99);R.disparar(g,1,99);A.ok(R.habilidad(g,0,0,{c:0}).error);A.equal(R.habilidad(g,0,3,{c:5,v:0}).n,5)});
test('la pista descuenta aciertos posteriores',()=>{const g=tac();R.habilidad(g,0,3,{c:0,v:0});R.disparar(g,0,0);const v=R.vista(g,0);A.equal(R.restan(v.pistas[0],v.mis),4)});
test('el escudo detiene un tiro y la casilla sigue libre',()=>{const g=tac();R.habilidad(g,0,2);R.disparar(g,0,99);A.equal(R.disparar(g,1,0).res,'interceptado');A.equal(g.tiros[0].length,0);R.disparar(g,0,98);A.equal(R.disparar(g,1,0).res,'tocado')});
test('la salva hace tres tiros y pasa el turno',()=>{const g=tac(),r=R.habilidad(g,0,1,{c:80,v:0});A.deepEqual(r.tiros.map(t=>t.res),['tocado','hundido','agua']);A.equal(g.turno,1)});
test('mover: solo sin daño, una casilla y nunca sobre un tiro',()=>{const g=tac();g.tiros[0].push(90);A.ok(R.habilidad(g,0,4,{dx:0,dy:1}).error);A.ok(R.habilidad(g,0,4,{dx:2,dy:0}).error);A.ok(!R.habilidad(g,0,4,{dx:1,dy:0}).error);A.equal(g.flotas[0][4].x,1);const h=tac();h.tiros[0].push(80);A.ok(R.habilidad(h,0,4,{dx:1,dy:0}).error)});
test('hundir el barco quita su habilidad',()=>{const g=tac();g.tiros[0].push(60,61,62);A.ok(!R.disponible(g,0,3))});
test('computadora contra computadora en modo táctico',()=>{const n=300,gana=[[0,1],[1,2],[1,1]].map(([a,b])=>{let w=0,t=0,u=0;for(let k=0;k<n;k++){const op={tactico:true,sinTocarse:k%2===0,turnoExtra:k%3===0},g=R.nueva(R.flotaAlAzar(op),R.flotaAlAzar(op),op,k%2),nv=[a,b];
 while(g.gana===null){const q=g.turno,h=IA.habilidad(R.vista(g,q),nv[q]);if(h){const r=R.habilidad(g,q,h.i,h.d);A.ok(!r.error||nv[q]===0,JSON.stringify([h,r]));u++}if(g.gana===null&&g.turno===q)A.ok(!R.disparar(g,q,IA.elegir(R.vista(g,q),nv[q])).error);A.ok(++t<n*400)}
 for(const q of[0,1])A.ok(R.flotaValida(g.flotas[q],op));w+=g.gana===1}return[Math.round(w/n*100),(u/n).toFixed(1)]});console.log('gana el segundo % / habilidades por partida:',JSON.stringify(gana));A.ok(gana[0][0]>60&&gana[1][0]>50)});

test('seguridad: datos maliciosos nunca truenan ni cambian la partida',()=>{
 const malos=[null,undefined,NaN,-1,1.5,1e9,'0','length','__proto__','constructor',{},[],true,()=>1,{c:'5'},{c:null},{c:5,v:{}},{dx:'1',dy:0},{dx:1e9,dy:0}];
 for(const a of malos)for(const b of malos){const g=R.nueva(fila(),fila(),{tactico:true}),antes=JSON.stringify(g);
  A.ok(R.disparar(g,0,a).error);A.equal(JSON.stringify(g),antes);
  const r=R.habilidad(g,0,a,b);A.ok(r.error);A.equal(JSON.stringify(g),antes);
  for(const i of[0,1,3,4]){const h=R.nueva(fila(),fila(),{tactico:true}),x=R.habilidad(h,0,i,b);A.ok(x.error||(b&&b.c===5))}}
 for(const m of malos){A.equal(R.flotaValida(m),false);A.throws(()=>R.nueva(m,fila()));const f=fila();f[2]=m;A.throws(()=>R.nueva(f,fila()))}});
test('seguridad: nada extra de un jugador llega al rival',()=>{const x=fila();x[4].html='<img onerror=1>';x[4].v='<b>';const g=R.nueva(fila(),x,{tactico:'sí',otro:'<b>'});g.tiros[1]=[80,81];
 A.deepEqual(R.vista(g,0).hundidos,[{i:4,l:2,x:0,y:8,v:0}]);A.deepEqual(g.op,{turnoExtra:false,sinTocarse:false,tactico:false});
 R.vista(g,0).hundidos[0].x=5;A.equal(g.flotas[1][4].x,0)});
test('seguridad: la vista es idéntica sin importar dónde esté la flota enemiga',()=>{const b=fila();b.forEach(s=>s.x=3);const v=f=>{const g=R.nueva(fila(),f,{tactico:true});g.escudo[1]=true;R.pasar(g,0);R.habilidad(g,1,4,{dx:1,dy:0});R.pasar(g,1);return JSON.stringify(R.vista(g,0))};A.equal(v(fila()),v(b))});
