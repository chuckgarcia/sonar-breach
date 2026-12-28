'use strict';
// Conexión con el servidor de salas: mensajes, reconexión y la clave de tu lugar. No decide nada del juego.
const Linea=(()=>{
const SERVIDOR='wss://sonar-breach-384430914449.us-central1.run.app/ws'; // dirección wss del servidor; vacía = modo en línea oculto
const local=/^(localhost|127\.0\.0\.1)$/.test(location.hostname),dir=local?`ws://${location.host}/ws`:location.hostname==='chuckgarcia.github.io'?SERVIDOR:'';
let ws=null,ses=null,oye=null,pend=null,intentos=0,espera=0,oculta=0;
// la clave vive solo en esta pestaña: sobrevive a recargar, pero no a cerrarla
const guarda=()=>{try{ses?sessionStorage.setItem('sb-sala',JSON.stringify(ses)):sessionStorage.removeItem('sb-sala')}catch{}};
const guardada=()=>{try{const s=JSON.parse(sessionStorage.getItem('sb-sala'));return s&&typeof s.sala==='string'&&typeof s.clave==='string'?s:null}catch{return null}};
const suelta=r=>{const p=pend;pend=null;p?.(r)};
function cierra(){clearTimeout(espera);const w=ws;ws=null;if(w){w.onopen=w.onmessage=w.onclose=w.onerror=null;try{w.close()}catch{}}suelta(null)}
function abre(primero){cierra();const w=ws=new WebSocket(dir),tope=setTimeout(()=>w.readyState===0&&w.close(),12000);
 w.onopen=()=>{clearTimeout(tope);w.send(JSON.stringify({...primero,ver:Reglas.PROTOCOLO}))};
 w.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}
  if(m.t==='sala'){ses={sala:m.sala,clave:m.clave};guarda();return}
  if(m.t==='error'){suelta(null);if(m.fatal){termina();oye.fatal(m.e)}else oye.error(m.e);return}
  if(m.t==='estado'){if(intentos)oye.red('ok');intentos=0;suelta(null);return oye.estado(m)}
  if(m.t==='ev'){if(m.quien===0&&m.tipo!=='pasa'&&m.tipo!=='fin'&&pend)return suelta(m);return oye.ev(m)}
  if(m.t==='presencia')return oye.presencia(m.rival);if(m.t==='frase')return oye.frase(m.i)};
 w.onclose=e=>{clearTimeout(tope);if(ws!==w)return;ws=null;suelta(null);
  if(e.code===4000&&ses)return oye.red('pausa');
  if(!ses||primero.t!=='volver'&&!guardada()){termina();return oye.fatal('No se pudo conectar. Revisa tu internet e intenta otra vez.')}
  if(e.code>=4001&&e.code<=4006){termina();return oye.fatal('Se cerró la conexión con la sala.')}
  reintenta()}}
function reintenta(){intentos++;oye.red('reconectando');clearTimeout(espera);espera=setTimeout(()=>ses&&abre({t:'volver',...ses}),Math.min(8000,400*2**Math.min(5,intentos))*(.7+Math.random()*.6))}
function termina(){cierra();ses=null;intentos=0;guarda()}
const manda=m=>{if(ws?.readyState!==1)return false;ws.send(JSON.stringify(m));return true};
// al volver de otra app el teléfono puede dejar una conexión muerta que parece viva: se abre una nueva
document.addEventListener('visibilitychange',()=>{if(document.hidden){oculta=Date.now();return}if(ses&&(!ws||Date.now()-oculta>10000)){intentos=Math.max(1,intentos);abre({t:'volver',...ses})}});
return{hay:!!dir,guardada,oyente(o){oye=o},manda,termina,
 crear(nombre,op){ses=null;abre({t:'crear',nombre,op})},unir(sala,nombre){ses=null;abre({t:'unir',sala,nombre})},volver(s=ses){ses=s;intentos=1;abre({t:'volver',...s})},
 salir(){manda({t:'salir'});const w=ws;ws=null;if(w){w.onmessage=w.onclose=null;setTimeout(()=>w.close(),300)}termina()},
 pide(m){suelta(null);return new Promise(ok=>{pend=ok;if(!manda(m))suelta(null)})}};
})();
