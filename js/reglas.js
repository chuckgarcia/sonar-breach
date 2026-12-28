'use strict';
// Reglas del juego. No toca la pantalla: el mismo archivo servirá en el servidor.
(function(raiz){
const FLOTA=[['Portaaviones',5],['Acorazado',4],['Crucero',3],['Submarino',3],['Destructor',2]];
const TOTAL=FLOTA.reduce((n,b)=>n+b[1],0);
const OPCIONES={turnoExtra:false,sinTocarse:false,tactico:false};
// Modo táctico: una habilidad por barco (mismo orden que FLOTA), de un solo uso
const HABILIDADES=['Explorar','Salva','Escudo','Sonar','Mover'];
// barco = {i: tipo, x, y, v: 1 si es vertical, l: largo}; casilla = fila*10 + columna
const casillas=s=>Array.from({length:s.l},(_,k)=>(s.y+(s.v?k:0))*10+s.x+(s.v?0:k));
const nombre=c=>'ABCDEFGHIJ'[c/10|0]+(c%10+1);
function vecinas(c){const x=c%10,y=c/10|0,r=[];for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if((a||b)&&x+a>=0&&x+a<10&&y+b>=0&&y+b<10)r.push((y+b)*10+x+a);return r}
function cabe(s,flota,op=OPCIONES){
 if(s.x<0||s.y<0||s.x+(s.v?1:s.l)>10||s.y+(s.v?s.l:1)>10)return false;
 const m=new Set(casillas(s));if(op.sinTocarse)for(const c of [...m])for(const v of vecinas(c))m.add(v);
 return !flota.some(o=>o.i!==s.i&&casillas(o).some(c=>m.has(c)));
}
function flotaAlAzar(op=OPCIONES,azar=Math.random){
 for(;;){const f=[];let ok=true;
  for(let i=0;i<5&&ok;i++){let s,n=0;do s={x:azar()*10|0,y:azar()*10|0,v:azar()<.5?1:0,l:FLOTA[i][1],i};while(!cabe(s,f,op)&&++n<300);ok=n<300;f.push(s)}
  if(ok)return f}
}
// Copia solo los campos conocidos: nada más de lo que mande un jugador entra a la partida ni llega al rival
function limpiaFlota(f){if(!Array.isArray(f)||f.length!==5)return null;
 const r=f.map(s=>s&&typeof s==='object'&&[s.i,s.x,s.y].every(Number.isInteger)&&FLOTA[s.i]?{i:s.i,l:FLOTA[s.i][1],x:s.x,y:s.y,v:s.v===1||s.v===true?1:0}:null);return r.includes(null)?null:r}
const flotaValida=(f,op=OPCIONES)=>Array.isArray(f)&&f.length===5&&f.every(s=>s&&typeof s==='object')&&FLOTA.every((b,i)=>f.filter(s=>s.i===i&&s.l===b[1]&&Number.isInteger(s.x)&&Number.isInteger(s.y)).length===1)&&f.every(s=>cabe(s,f,op));
const hundido=(s,tiros)=>casillas(s).every(c=>tiros.includes(c));
const barcoEn=(f,c)=>f.find(s=>casillas(s).includes(c));
// partida: flotas[j] es la flota del jugador j; tiros[j] son los tiros que RECIBIÓ el jugador j
function nueva(f0,f1,op={},empieza=0){op=Object.fromEntries(Object.keys(OPCIONES).map(k=>[k,op?.[k]===true]));empieza=empieza===1?1:0;f0=limpiaFlota(f0);f1=limpiaFlota(f1);if(!flotaValida(f0,op)||!flotaValida(f1,op))throw new Error('flota no válida');return{op,flotas:[f0,f1],tiros:[[],[]],turno:empieza,gana:null,hab:false,usadas:[[],[]],escudo:[false,false],pistas:[[],[]]}}
const turnoDe=(g,q)=>{g.turno=q;g.hab=false};
function disparar(g,quien,c){
 if(g.gana!==null)return{error:'La partida ya terminó'};
 if(g.turno!==quien)return{error:'No es tu turno'};
 if(!Number.isInteger(c)||c<0||c>99)return{error:'Casilla fuera del tablero'};
 const r=1-quien;if(g.tiros[r].includes(c))return{error:'Ya disparaste a '+nombre(c)};
 const t=tiro(g,quien,c);if(!t.fin&&!(t.barcoTocado&&g.op.turnoExtra))turnoDe(g,r);return t;
}
function tiro(g,quien,c){const r=1-quien;
 if(g.escudo[r]){g.escudo[r]=false;return{c,res:'interceptado',barco:null,fin:false}} // la casilla sigue sin revisar
 g.tiros[r].push(c);const s=barcoEn(g.flotas[r],c),h=!!s&&hundido(s,g.tiros[r]);
 if(h&&g.flotas[r].every(b=>hundido(b,g.tiros[r])))g.gana=quien;
 return{c,res:h?'hundido':s?'tocado':'agua',barco:h?s:null,barcoTocado:!!s,fin:g.gana!==null}}
function pasar(g,quien){if(g.gana===null&&g.turno===quien)turnoDe(g,1-quien)}
// Casillas que abarca una habilidad. d = {c, v}: centro y orientación
function zona(i,d){const x=d.c%10,y=d.c/10|0,r=[];
 if(i===0)for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){if(x+a>=0&&x+a<10&&y+b>=0&&y+b<10)r.push((y+b)*10+x+a)}
 if(i===1){const m=Math.max(1,Math.min(8,d.v?y:x));for(let k=-1;k<2;k++)r.push(d.v?(m+k)*10+x:y*10+m+k)}
 if(i===3)for(let k=0;k<10;k++)r.push(d.v?k*10+x:y*10+k);
 return r}
const disponible=(g,q,i)=>{const s=g.flotas[q].find(b=>b.i===i);return!!g.op.tactico&&!g.usadas[q].includes(i)&&!hundido(s,g.tiros[q])&&(i!==4||!casillas(s).some(c=>g.tiros[q].includes(c)))};
// Una por turno y después se dispara normal; la salva sustituye al disparo
function habilidad(g,q,i,d){d=d&&typeof d==='object'?d:{};
 if(g.gana!==null||g.turno!==q)return{error:'No es tu turno'};
 if(!g.op.tactico||!Number.isInteger(i)||i<0||i>4)return{error:'Habilidad no válida'};
 if(g.hab)return{error:'Solo puedes usar una habilidad por turno'};
 if(!disponible(g,q,i))return{error:'Esa habilidad ya no está disponible'};
 const r=1-q,ok=()=>{g.usadas[q].push(i);g.hab=true};
 if(i===2){ok();g.escudo[q]=true;return{i}}
 if(i===4){const s=g.flotas[q].find(b=>b.i===4),{dx,dy}=d;if(!Number.isInteger(dx)||!Number.isInteger(dy)||Math.abs(dx)+Math.abs(dy)!==1)return{error:'Movimiento no válido'};
  const n={...s,x:s.x+dx,y:s.y+dy};if(!cabe(n,g.flotas[q],g.op)||casillas(n).some(c=>g.tiros[q].includes(c)))return{error:'Ahí no cabe o ya cayó un tiro'};
  s.x=n.x;s.y=n.y;ok();return{i}}
 if(!Number.isInteger(d.c)||d.c<0||d.c>99)return{error:'Casilla fuera del tablero'};
 const z=zona(i,d);
 if(i===1){const n=z.filter(c=>!g.tiros[r].includes(c));if(!n.length)return{error:'Ya disparaste a esas tres casillas'};
  ok();const ts=[];for(const c of n){ts.push(tiro(g,q,c));if(g.gana!==null)break}
  if(g.gana===null&&!(g.op.turnoExtra&&ts.some(t=>t.barcoTocado)))turnoDe(g,r);return{i,tiros:ts,fin:g.gana!==null}}
 const n=z.filter(c=>barcoEn(g.flotas[r],c)&&!g.tiros[r].includes(c)).length;ok();g.pistas[q].push({i,c:d.c,v:d.v?1:0,n,desde:g.tiros[r].length});return{i,n}
}
// Cuántas casillas ocupadas quedan en una pista después de los aciertos posteriores
const restan=(p,mis)=>{const z=zona(p.i,p);return Math.max(0,p.n-mis.slice(p.desde).filter(t=>t.toco&&z.includes(t.c)).length)};
// Lo único que un jugador puede saber del otro
function vista(g,quien){const r=1-quien,t=g.tiros[r];return{op:g.op,turno:g.turno,gana:g.gana,
 mis:t.map(c=>({c,toco:!!barcoEn(g.flotas[r],c)})),hundidos:g.flotas[r].filter(s=>hundido(s,t)).map(s=>({...s})),recibidos:[...g.tiros[quien]],flota:g.flotas[quien],
 pistas:g.pistas[quien],escudo:g.escudo[quien],puede:HABILIDADES.map((_,i)=>!g.hab&&disponible(g,quien,i))}}
// Lo que el servidor le manda a un jugador, siempre desde su punto de vista (0 = yo, 1 = rival).
// La flota rival solo aparece cuando la partida terminó.
function espejo(g,q){const v=vista(g,q),mio=g.turno===q,fin=g.gana!==null;return{op:g.op,flota:v.flota,recibidos:v.recibidos,mis:v.mis,hundidos:v.hundidos,pistas:v.pistas,
 turno:mio?0:1,gana:fin?(g.gana===q?0:1):null,hab:mio&&g.hab,usadas:g.usadas[q],escudo:g.escudo[q],rival:fin?g.flotas[1-q]:null}}
const PROTOCOLO=1; // sube cuando cambian los mensajes del modo en línea
const R={PROTOCOLO,espejo,FLOTA,TOTAL,OPCIONES,casillas,nombre,vecinas,cabe,flotaAlAzar,limpiaFlota,flotaValida,hundido,barcoEn,nueva,disparar,pasar,vista,HABILIDADES,habilidad,disponible,zona,restan};
if(typeof module!=='undefined'&&module.exports)module.exports=R;else raiz.Reglas=R;
})(typeof self!=='undefined'?self:this);
