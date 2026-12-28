'use strict';
// Una sala: dos jugadores, sus flotas y la partida. No sabe de red ni de base de datos, y recibe la hora
// en cada llamada, así que se puede probar sola. Todo lo que decide el juego pasa por js/reglas.js.
const crypto=require('crypto'),R=require('../js/reglas.js');
const TURNO=45e3,ANIMA=6e3,HUNDE=4e3,AUSENCIA=120e3,FALTAS=3,VIDA=24*3600e3;
const LETRAS='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sin I, O, 0 ni 1, que se confunden
const nuevoCodigo=()=>Array.from({length:8},()=>LETRAS[crypto.randomInt(32)]).join('');
const esCodigo=c=>typeof c==='string'&&/^[A-HJ-NP-Z2-9]{8}$/.test(c);
const huella=c=>crypto.createHash('sha256').update(String(c)).digest('hex');
// nombres: solo letras, números y puntuación simple; sin caracteres invisibles ni de control
const limpiaNombre=n=>(typeof n==='string'?n.normalize('NFC').replace(/[^\p{L}\p{N} ._'-]/gu,'').replace(/\s+/g,' ').trim():'').slice(0,14).trim()||'Capitán';
const jugador=(nombre,clave)=>({nombre:limpiaNombre(nombre),huella:huella(clave),listo:false,flota:null,faltas:0,ausencia:0,otra:false,ido:false});

class Sala{
 constructor(d,ahora){this.d=d;this.presente=[false,false];this.desde=[ahora,ahora]}
 static crear(codigo,nombre,op,clave,ahora){
  return new Sala({codigo,op:{turnoExtra:op?.turnoExtra===true,sinTocarse:op?.sinTocarse===true,tactico:op?.tactico===true},creada:ahora,expira:ahora+VIDA,fase:'sala',j:[jugador(nombre,clave)],g:null,plazo:0,motivo:null,marcador:[0,0]},ahora)}
 quien(clave){const h=Buffer.from(huella(clave));return this.d.j.findIndex(j=>crypto.timingSafeEqual(Buffer.from(j.huella),h))}
 entra(nombre,clave){const d=this.d;if(d.j.length>1||d.fase!=='sala')return{error:'Esta sala ya tiene dos jugadores.'};if(d.j[0].ido)return{error:'Quien creó la sala ya se fue.'};d.j.push(jugador(nombre,clave));d.fase='colocar';return{q:1}}

 conecta(q,ahora){const d=this.d,o=1-q;if(d.fase==='jugar'&&!this.presente[q]){if(this.presente[o])d.j[q].ausencia+=Math.max(0,ahora-this.desde[q]);if(d.g.turno===q)d.plazo=Math.max(d.plazo,ahora+20e3)}
  this.presente[q]=true;if(!this.presente[o])this.desde[o]=ahora} // la ausencia del otro solo cuenta mientras alguien lo espera
 desconecta(q,ahora){this.presente[q]=false;this.desde[q]=ahora}

 flota(q,f){const d=this.d,j=d.j[q];if(d.fase!=='colocar')return{error:'Ahora no se puede acomodar la flota.'};if(j.listo)return{error:'Tu flota ya está lista.'};
  const c=R.limpiaFlota(f);if(!c||!R.flotaValida(c,d.op))return{error:'Esa flota no es válida.'};j.flota=c;j.listo=true;return{}}
 // cuando los dos están listos; empieza quien perdió la anterior, o al azar
 empieza(ahora){const d=this.d;if(d.fase!=='colocar'||d.j.length<2||!d.j.every(j=>j.listo))return false;
  d.g=R.nueva(d.j[0].flota,d.j[1].flota,d.op,d.pierde??crypto.randomInt(2));d.fase='jugar';d.motivo=null;for(const j of d.j){j.faltas=0;j.ausencia=0;j.otra=false}d.plazo=ahora+TURNO+ANIMA;return true}

 // Devuelve {error} o {ev:[para el jugador 0, para el 1]}; cada evento ya viene desde el punto de vista de quien lo recibe
 accion(q,m,ahora){const d=this.d,g=d.g;if(d.fase!=='jugar')return{error:'La partida no ha empezado.'};
  let mio,suyo,ts=null;
  if(m.t==='tiro'){const r=R.disparar(g,q,m.c);if(r.error)return r;ts=[r];mio=suyo={tipo:'tiro'}}
  else{const x={c:m.c,v:m.v===1||m.v===true?1:0,dx:m.dx,dy:m.dy},r=R.habilidad(g,q,m.i,x);if(r.error)return r;const i=m.i,z={tipo:'hab',i,c:x.c,v:x.v};
   if(i===1){ts=r.tiros;mio=suyo=z}
   else if(i===2){mio={tipo:'hab',i};suyo=null}      // el escudo es secreto
   else if(i===4){mio=suyo={tipo:'hab',i}}           // se avisa que algo se movió, no qué ni hacia dónde
   else{mio={...z,n:r.n};suyo=z}}
  d.j[q].faltas=0;
  if(ts){ts=ts.map(t=>({c:t.c,res:t.res,barco:t.barco?{...t.barco}:null}));d.plazo=ahora+TURNO+ANIMA+HUNDE*ts.filter(t=>t.barco).length}else d.plazo=Math.max(d.plazo,ahora+20e3);
  if(g.gana!==null)this.cierra(g.gana,'hundida');
  return{ev:this.eventos(q,mio&&{...mio,...(ts&&{tiros:ts})},suyo&&{...suyo,...(ts&&{tiros:ts})},ahora)}}
 eventos(q,mio,suyo,ahora){const e=[null,null];if(mio)e[q]={t:'ev',quien:0,...mio,...this.juego(q,ahora)};if(suyo)e[1-q]={t:'ev',quien:1,...suyo,...this.juego(1-q,ahora)};return e}
 cierra(gana,motivo){const d=this.d;d.g.gana=gana;d.fase='fin';d.motivo=motivo;d.pierde=1-gana;d.marcador[gana]++;for(const j of d.j)j.otra=false}

 sale(q,ahora){const d=this.d;d.j[q].ido=true;if(d.fase!=='jugar')return{ev:[null,null]};this.cierra(1-q,'salida');return{ev:this.eventos(q,null,{tipo:'fin'},ahora)}}
 revancha(q){const d=this.d;if(d.fase!=='fin')return{error:'La partida no ha terminado.'};if(d.j[1-q].ido)return{error:'Tu rival ya salió de la sala.'};d.j[q].otra=true;
  if(d.j.every(j=>j.otra)){d.fase='colocar';d.g=null;for(const j of d.j){j.listo=false;j.otra=false}}return{}}

 // Reloj: turnos vencidos y rivales que no volvieron
 tick(ahora){const d=this.d;if(d.fase!=='jugar')return null;
  for(const q of[0,1])if(!this.presente[q]&&this.presente[1-q]&&this.falta(q,ahora)<=0){this.cierra(1-q,'desconexion');return{ev:this.eventos(1-q,{tipo:'fin'},null,ahora)}}
  const q=d.g.turno;if(!this.presente[q]||ahora<d.plazo)return null;
  if(++d.j[q].faltas>=FALTAS){this.cierra(1-q,'inactividad');return{ev:this.eventos(q,{tipo:'fin'},{tipo:'fin'},ahora)}}
  R.pasar(d.g,q);d.plazo=ahora+TURNO+2e3;return{ev:this.eventos(q,{tipo:'pasa'},{tipo:'pasa'},ahora)}}
 falta(q,ahora){return AUSENCIA-this.d.j[q].ausencia-(ahora-this.desde[q])}

 juego(q,ahora){const d=this.d;return{juego:d.g?R.espejo(d.g,q):null,resta:d.fase==='jugar'?Math.max(0,d.plazo-ahora):0,motivo:d.motivo,marcador:[d.marcador[q],d.marcador[1-q]]}}
 presencia(q,ahora){const o=1-q,r=this.d.j[o];return r?{nombre:r.nombre,listo:r.listo,otra:r.otra,ido:r.ido,conectado:this.presente[o],falta:this.d.fase==='jugar'&&!this.presente[o]?Math.max(0,this.falta(o,ahora)):null}:null}
 estado(q,ahora){const d=this.d,j=d.j[q];return{t:'estado',sala:d.codigo,fase:d.fase,op:d.op,yo:{nombre:j.nombre,listo:j.listo,flota:j.flota,otra:j.otra},rival:this.presencia(q,ahora),...this.juego(q,ahora)}}
}
module.exports={Sala,nuevoCodigo,esCodigo,limpiaNombre,TURNO,ANIMA,AUSENCIA,FALTAS};
