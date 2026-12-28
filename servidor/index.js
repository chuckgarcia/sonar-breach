'use strict';
// Sonar Breach: servidor de salas (Cloud Run). Es el árbitro: valida cada jugada y a cada quien le manda solo lo suyo.
// No guarda ni escribe en los registros nombres, claves ni direcciones IP.
const http=require('http'),crypto=require('crypto'),{WebSocketServer}=require('ws');
const R=require('../js/reglas.js'),{Sala,nuevoCodigo,esCodigo}=require('./sala.js'),{Memoria,Firestore}=require('./almacen.js');
const FRASES=5,LIMITES={conexiones:200,porIP:12,salas:100,salasPorHora:200,crearPorMin:6,entrarPorMin:15,mensaje:2048,rafaga:20,porSegundo:5,primero:8e3,quietoSala:15*60e3,quietoFin:5*60e3};

function crearServidor({almacen,origenes,activo=true,limites={},reloj=1000,estatico=null}={}){
 const L={...LIMITES,...limites},salas=new Map(),cuenta=new Map(),ips=new Map();let creadas=0,cerrando=false;
 const ahora=()=>Date.now();
 const permitido=(ip,que,max)=>{const k=que+ip,m=Math.floor(ahora()/60e3),h=cuenta.get(k);if(!h||h.m!==m){if(cuenta.size>5000)cuenta.clear();cuenta.set(k,{m,n:1});return true}return++h.n<=max};
 const hora=setInterval(()=>{creadas=0},3600e3);hora.unref();
 const srv=http.createServer((q,r)=>{const u=(q.url||'').split('?')[0];
  if(u==='/salud'){r.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});return r.end(JSON.stringify({ok:true,activo}))}
  if(estatico)return estatico(q,r,u);r.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});r.end('Sonar Breach')});
 const wss=new WebSocketServer({noServer:true,maxPayload:L.mensaje,perMessageDeflate:false});
 srv.on('upgrade',(q,s,cabeza)=>{s.on('error',()=>{});const no=(c,t)=>{s.end(`HTTP/1.1 ${c} ${t}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`)};
  if((q.url||'').split('?')[0]!=='/ws')return no(404,'Not Found');if(!origenes.some(o=>o===q.headers.origin))return no(403,'Forbidden');
  // Cloud Run agrega la IP real al final; lo que venga antes lo pudo escribir el cliente
  const ip=String(q.headers['x-forwarded-for']||s.remoteAddress||'').split(',').pop().trim();
  if(cerrando||wss.clients.size>=L.conexiones||(ips.get(ip)||0)>=L.porIP)return no(503,'Busy');
  wss.handleUpgrade(q,s,cabeza,ws=>{ips.set(ip,(ips.get(ip)||0)+1);ws.on('close',()=>{const n=ips.get(ip)-1;n>0?ips.set(ip,n):ips.delete(ip)});nueva(ws,ip)})});

 const manda=(ws,m)=>{if(ws&&ws.readyState===1&&ws.bufferedAmount<65536)ws.send(JSON.stringify(m))};
 const adios=(ws,cod,e)=>{if(e)manda(ws,{t:'error',e,fatal:true});ws.close(cod)};
 function nueva(ws,ip){ws.vivo=true;ws.fichas=L.rafaga;ws.t=ahora();ws.lugar=null;ws.cola=Promise.resolve();
  if(!activo)return adios(ws,4003,'El modo en línea está apagado por ahora.');
  const plazo=setTimeout(()=>{if(!ws.lugar)adios(ws,4002)},L.primero);
  ws.on('pong',()=>{ws.vivo=true});ws.on('error',()=>{});ws.on('close',()=>{clearTimeout(plazo);seFue(ws)});
  ws.on('message',(b,bin)=>{const t=ahora();ws.fichas=Math.min(L.rafaga,ws.fichas+(t-ws.t)/1000*L.porSegundo);ws.t=t;if(--ws.fichas<0||bin)return adios(ws,4004,'Demasiados mensajes.');
   let m;try{m=JSON.parse(b.toString())}catch{return adios(ws,4004)}if(!m||typeof m!=='object'||Array.isArray(m)||typeof m.t!=='string')return adios(ws,4004);
   ws.cola=ws.cola.then(()=>atiende(ws,m,ip)).catch(e=>{console.error('atiende',e.message);adios(ws,1011)})})}

 // carga la sala una sola vez aunque lleguen dos jugadores juntos
 function trae(codigo){let p=salas.get(codigo);if(p)return p;if(salas.size>=L.salas)return Promise.resolve(null);
  p=almacen.toma(codigo).then(d=>{if(!d){salas.delete(codigo);return null}return abre(new Sala(d,ahora()))},e=>{salas.delete(codigo);throw e});salas.set(codigo,p);return p}
 function abre(s){s.ws=[null,null];s.cola=Promise.resolve();s.uso=ahora();s.deja=almacen.vigila(s.d.codigo,()=>mudanza(s));return s}
 function olvida(s){if(s.muerta)return;s.muerta=true;s.deja();salas.delete(s.d.codigo);almacen.suelta(s.d.codigo)}
 function mudanza(s){if(s.muerta)return;olvida(s);for(const w of s.ws)if(w){w.lugar=null;w.close(1012)}} // otra versión del servidor tomó la sala: a reconectarse
 const enSala=(s,f)=>s.cola=s.cola.then(()=>s.muerta?null:f()).catch(e=>console.error('sala',e.message));
 async function guarda(s){let ok=true;try{ok=await almacen.guarda(s.d)}catch(e){console.error('guarda',e.code||e.message)}if(!ok)mudanza(s);return ok}
 const estados=(s,...qs)=>{for(const q of qs)manda(s.ws[q],s.estado(q,ahora()))},presencia=(s,q)=>{if(s.ws[q])manda(s.ws[q],{t:'presencia',rival:s.presencia(q,ahora())})};
 const reparte=(s,ev)=>ev.forEach((e,q)=>e&&manda(s.ws[q],e));
 function sienta(ws,s,q){const antes=s.ws[q];if(antes&&antes!==ws){antes.lugar=null;adios(antes,4001,'Abriste la partida en otra ventana.')}s.ws[q]=ws;ws.lugar={s,q};s.uso=ahora();s.conecta(q,ahora())}
 function seFue(ws){const l=ws.lugar;ws.lugar=null;if(!l)return;const{s,q}=l;enSala(s,()=>{if(s.ws[q]!==ws)return;s.ws[q]=null;s.desconecta(q,ahora());s.uso=ahora();presencia(s,1-q)})}

 async function atiende(ws,m,ip){
  if(m.t==='pulso')return;
  if(!ws.lugar){
   if(ws.readyState!==1)return;if(m.ver!==R.PROTOCOLO)return adios(ws,4005,'Hay una versión nueva del juego. Recarga la página para actualizar.');
   if(m.t==='crear'){if(!permitido(ip,'c',L.crearPorMin)||creadas>=L.salasPorHora||salas.size>=L.salas)return adios(ws,4004,'Hay demasiadas salas abiertas. Intenta en unos minutos.');creadas++;
    const clave=crypto.randomBytes(18).toString('base64url');for(let n=0;n<5;n++){const s=Sala.crear(nuevoCodigo(),m.nombre,m.op,clave,ahora());if(!await almacen.crea(s.d))continue;
     abre(s);salas.set(s.d.codigo,Promise.resolve(s));if(ws.readyState!==1)return;sienta(ws,s,0);manda(ws,{t:'sala',sala:s.d.codigo,clave});return estados(s,0)}
    return adios(ws,1011,'No se pudo crear la sala.')}
   if(m.t!=='unir'&&m.t!=='volver')return adios(ws,4004);
   if(!permitido(ip,'e',L.entrarPorMin))return adios(ws,4004,'Demasiados intentos. Espera un minuto.');
   const s=esCodigo(m.sala)?await trae(m.sala):null;if(!s)return adios(ws,4006,'Esa sala no existe o ya caducó. Pide un enlace nuevo.');
   return enSala(s,async()=>{if(ws.readyState!==1)return;
    if(m.t==='volver'){const q=typeof m.clave==='string'&&m.clave.length<64?s.quien(m.clave):-1;if(q<0||s.d.j[q].ido)return adios(ws,4006,'Ya no puedes volver a esa sala.');sienta(ws,s,q);estados(s,q);return presencia(s,1-q)}
    const clave=crypto.randomBytes(18).toString('base64url'),r=s.entra(m.nombre,clave);if(r.error)return adios(ws,4006,r.error);
    if(!await guarda(s))return ws.close(1012);sienta(ws,s,1);manda(ws,{t:'sala',sala:s.d.codigo,clave});estados(s,0,1)})}
  const{s,q}=ws.lugar;
  return enSala(s,async()=>{if(s.ws[q]!==ws)return;s.uso=ahora();let r;
   switch(m.t){
    case'tiro':case'hab':r=s.accion(q,m,ahora());if(r.error)break;if(await guarda(s))reparte(s,r.ev);return;
    case'flota':r=s.flota(q,m.flota);if(r.error)break;if(s.empieza(ahora())){if(await guarda(s))estados(s,0,1)}else if(await guarda(s)){estados(s,q);presencia(s,1-q)}return;
    case'revancha':r=s.revancha(q);if(r.error)break;if(await guarda(s)){if(s.d.fase==='colocar')estados(s,0,1);else presencia(s,1-q)}return;
    case'frase':if(Number.isInteger(m.i)&&m.i>=0&&m.i<FRASES&&ahora()-(ws.frase||0)>1500){ws.frase=ahora();manda(s.ws[1-q],{t:'frase',i:m.i})}return;
    case'salir':r=s.sale(q,ahora());s.ws[q]=null;ws.lugar=null;s.desconecta(q,ahora());if(await guarda(s)){reparte(s,r.ev);presencia(s,1-q)}return ws.close(1000);
    default:return adios(ws,4004)}
   manda(ws,{t:'error',e:r.error});estados(s,q)})}

 const pulso=setInterval(()=>{for(const w of wss.clients){if(!w.vivo){w.terminate();continue}w.vivo=false;w.ping()}},25e3);
 const tic=setInterval(()=>{for(const p of salas.values())p.then(s=>{if(!s||s.muerta)return;enSala(s,async()=>{const t=ahora(),r=s.tick(t);if(r){if(s.d.fase==='fin')s.uso=t;if(await guarda(s))reparte(s,r.ev);return}
   if(!s.ws[0]&&!s.ws[1]){if(t-s.uso>60e3)olvida(s);return} // nadie conectado: queda guardada y se suelta de la memoria
   if(s.d.fase!=='jugar'&&t-s.uso>(s.d.fase==='fin'?L.quietoFin:L.quietoSala))for(const w of s.ws)if(w)w.close(4000)})},()=>{})},reloj);
 async function cierra(){cerrando=true;clearInterval(pulso);clearInterval(tic);clearInterval(hora);for(const p of[...salas.values()]){const s=await p.catch(()=>null);if(s){await s.cola;olvida(s)}}for(const w of wss.clients){w.lugar=null;w.close(1012)}
  await new Promise(r=>{srv.close(r);setTimeout(()=>{for(const w of wss.clients)w.terminate();srv.closeAllConnections?.()},300)})}
 return{srv,cierra,salas,wss}}

if(require.main===module){
 const s=crearServidor({almacen:process.env.K_SERVICE?new Firestore():new Memoria(),origenes:(process.env.ORIGENES||'https://chuckgarcia.github.io').split(','),activo:process.env.ACTIVO!=='0'});
 s.srv.listen(+process.env.PORT||8080,()=>console.log('Sonar Breach escuchando'));process.on('SIGTERM',()=>s.cierra().then(()=>process.exit(0)))}
module.exports={crearServidor,LIMITES};
