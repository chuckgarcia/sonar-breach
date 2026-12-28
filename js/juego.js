'use strict';
// Une todo: fases (menu, colocar, jugar, fin), turnos, controles y pantallas.
{
const $=i=>document.getElementById(i),R=Reglas,sub=$('sub'),calma=matchMedia('(prefers-reduced-motion:reduce)').matches,suena=Audio2.suena;
const AJ={nivel:1,fx:.8,amb:.5,mudo:false,confirmar:true,turnoExtra:false,sinTocarse:false,reloj:false,tactico:false,camara:true};
// lo guardado se revisa: solo entran claves conocidas con valores válidos
try{const d=JSON.parse(localStorage.getItem('bn-ajustes'))||{};for(const k in AJ){const v=d[k];if(typeof v===typeof AJ[k]&&(typeof v==='boolean'||(k==='nivel'?[0,1,2].includes(v):v>=0&&v<=1)))AJ[k]=v}}catch{}
const guarda=()=>{try{localStorage.setItem('bn-ajustes',JSON.stringify(AJ))}catch{}};
let fase='menu',g=null,op={},flota=[],elegido=0,arr=null,malo=false,mira=-1,sobre=-1,ocupado=false,ficha=0,vence=0,ultSeg=0,menuTras=false,hab=null,giro=0,desliza=null;
const HAB=[['Explorar','Un avión revisa un área de 3×3 y cuenta las casillas ocupadas.','M2 13l8-2V5.5a2 2 0 0 1 4 0V11l8 2v2l-8-1v4l2.5 1.8V21L12 20l-4.5 1v-1.2L10 18v-4l-8 1z'],['Salva','Tres tiros en línea en lugar de tu disparo. Pulsa otra vez para cambiar el sentido.','M4 19V9l1.5-3L7 9v10zM10.5 19V7L12 4l1.5 3v12zM17 19V9l1.5-3L20 9v10z'],['Escudo','Detiene el siguiente disparo enemigo.','M12 3l8 3v6c0 4.5-3.3 7.7-8 9-4.7-1.3-8-4.5-8-9V6z'],['Sonar','Cuenta las casillas ocupadas de una fila o columna. Pulsa otra vez para cambiar.','M12 12h.01M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.5 5.5a9.2 9.2 0 0 0 0 13M18.5 5.5a9.2 9.2 0 0 1 0 13'],['Mover','El destructor avanza una casilla, si aún no lo tocan.','M12 3v18M3 12h18M12 3l-3 3m3-3l3 3M12 21l-3-3m3 3l3-3M3 12l3-3m-3 3l3 3M21 12l-3-3m3 3l-3 3']];
// En línea: L = {rival, sala, marcador, listoRival}; null contra la computadora
let L=null,cola=[],anima=false,procesando=false;
const rival=()=>L?L.rival:'El enemigo',vistaMia=()=>g.v||R.vista(g,0);
const espera=ms=>new Promise(r=>setTimeout(r,ms)),bajo=s=>R.FLOTA[s.i][0].toLowerCase(),di=t=>{$('msg').textContent=t};
const tiros=()=>g?g.tiros[0]:[],ver=k=>{if(sub.dataset.ver!==k){sub.dataset.ver=k;medir()}},abierta=()=>document.querySelector('.esc:not([hidden])');

/* ---- partes fijas ---- */
const marcas=Array.from({length:10},(_,i)=>`<span class="lb" style="left:${7+9.1*(i+.5)}%;top:3.6%">${i+1}</span><span class="lb" style="top:${7+9.1*(i+.5)}%;left:3.6%">${'ABCDEFGHIJ'[i]}</span>`).join('');
for(const b of document.querySelectorAll('.bd'))b.insertAdjacentHTML('beforeend',marcas);
$('niv').innerHTML=IA.NIVELES.map((n,i)=>`<label><input type="radio" name="nivel" id="n-${i}" value="${i}"${i===AJ.nivel?' checked':''}>${n}</label>`).join('');
const detalle=()=>{$('niv-d').textContent=IA.DETALLE[+document.querySelector('[name=nivel]:checked').value]};$('niv').onchange=detalle;detalle();
const caratula=t=>`<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="#f1ead6"/><path d="M21.7 78.3A40 40 0 0 1 11.4 39.6" fill="none" stroke="#d3271d" stroke-width="6"/>${Array.from({length:11},(_,i)=>{const a=(135+i*27)*Math.PI/180,r=i%5?36:32;return`<path d="M${50+Math.cos(a)*r} ${50+Math.sin(a)*r}L${50+Math.cos(a)*42} ${50+Math.sin(a)*42}" stroke="#17201e" stroke-width="${i%5?1.6:3}"/>`}).join('')}<text x="50" y="80" text-anchor="middle" font-size="17" font-weight="700" fill="#17201e"></text><g class="aguja"><path d="M48 58L50 14L52 58Z" fill="#17201e"/></g><circle cx="50" cy="50" r="6" fill="#b08d45" stroke="#4b3a16"/></svg>${t}`;
$('r-casco').innerHTML=caratula('Casco');$('r-punt').innerHTML=caratula('Puntería');
const reloj=(id,p)=>{const e=$(id);e.querySelector('.aguja').style.transform=`rotate(${-135+270*(p??0)}deg)`;e.querySelector('text').textContent=p==null?'–':Math.round(p*100)+'%'};

$('habs').innerHTML=HAB.map((h,i)=>`<button class="hab" data-h="${i}" title="${R.FLOTA[i][0]} · ${h[0]}: ${h[1]}"><svg viewBox="0 0 24 24"><path d="${h[2]}"/></svg><span>${h[0]}</span></button>`).join('');
$('ay-habs').innerHTML=HAB.map((h,i)=>`<li><b>${R.FLOTA[i][0]}, ${h[0].toLowerCase()}:</b> ${h[1]}</li>`).join('');
$('m-'+(AJ.tactico?1:0)).checked=true;const modoD=()=>{$('modo-d').textContent=$('m-1').checked?'Cada barco tiene una habilidad de un solo uso.':'Un disparo por turno, sin habilidades.'};$('modo').onchange=modoD;modoD();
/* ---- pintar la interfaz ---- */
function luces(){const enFila=matchMedia('(max-aspect-ratio:23/20),(max-height:540px)').matches,x=[i=>!!g&&R.hundido(g.flotas[0].find(s=>s.i===i),g.tiros[0]),i=>!!g&&vistaMia().hundidos.some(s=>s.i===i)];
 const f=(i,k)=>`<i class="${x[k](i)?'x':''}" style="--l:${R.FLOTA[i][1]}" role="img" aria-label="${R.FLOTA[i][0]} ${k?'enemigo':'tuyo'}, ${x[k](i)?'hundido':'a flote'}"></i>`;
 $('luces').innerHTML=enFila?['Tú','Rival'].map((n,k)=>`<div class="fila"><span>${n}</span>${R.FLOTA.map((_,i)=>f(i,k)).join('')}</div>`).join(''):`<span></span><b>Tú</b><b>Rival</b>`+R.FLOTA.map((b,i)=>`<span>${b[0]}</span>${f(i,0)}${f(i,1)}`).join('')}
function ui(){const col=fase==='colocar'||fase==='menu'||fase==='lista',mio=fase==='jugar'&&g.turno===0&&!ocupado;sub.classList.toggle('colocar',col);$('alt').hidden=!col||fase==='lista';
 const busca=hab===0||hab===3;$('fuego').textContent=fase==='lista'?'En espera':col?'Listo':busca?HAB[hab][0]:'Fuego';$('fuego').className=col?'listo'+(fase==='lista'?' busca':''):busca?'listo busca':'';$('fuego').disabled=fase==='lista'||!col&&(!mio||mira<0||hab===4);
 document.documentElement.classList.toggle('tactico',!!op.tactico);$('habs').hidden=!op.tactico||col;
 if(g&&op.tactico)[...$('habs').children].forEach((b,i)=>{const h=R.hundido(flota.find(s=>s.i===i),g.tiros[0]),us=g.usadas[0].includes(i),p=R.disponible(g,0,i);b.classList.toggle('x',!p);b.classList.toggle('lista',p&&mio&&!g.hab);b.setAttribute('aria-pressed',hab===i);b.setAttribute('aria-label',`${HAB[i][0]}, ${p?'disponible':h?'barco hundido':us?'ya usada':'destructor dañado'}`)});
 $('radar').classList.toggle('turno',mio);$('flota').classList.toggle('turno',fase==='jugar'&&g.turno===1);
 $('i-radar').textContent=mira>=0?'Objetivo '+R.nombre(mira):fase==='jugar'?(mio?'Tu turno':L?'Turno de '+L.rival:'En espera'):'';ultSeg=-1;
 const t=tiros(),toc=t.filter(c=>R.barcoEn(flota,c)).length;$('i-flota').textContent=fase==='lista'?'Flota lista':col?'Arrastra o toca para girar':`${flota.filter(s=>!R.hundido(s,t)).length} de 5 a flote`+(g?.escudo?.[0]?' · escudo activo':'');
 Averias.nivel(g?Math.min(3,Math.floor(toc/R.TOTAL*4)):0);
 $('pines').innerHTML=t.map(c=>`<i class="pin ${R.barcoEn(flota,c)?'h':''}" style="left:${7+9.1*(c%10+.5)}%;top:${7+9.1*((c/10|0)+.5)}%"></i>`).join('');
 const m=g?vistaMia().mis:[];reloj('r-casco',1-toc/R.TOTAL);reloj('r-punt',m.length?m.filter(x=>x.toco).length/m.length:null);luces();
 $('b-fra').hidden=!L||!L.rival;$('b-nueva').textContent=L?'Salir de la sala':'Nueva partida';$('reglas-local').hidden=!!L}
function medir(){Mar.medir();Radar.medir();Averias.medir()}

/* ---- fases ---- */
function abre(id){for(const e of document.querySelectorAll('.esc'))e.hidden=e.id!==id}
function menu(){if(L)dejaLinea();ficha++;fase='menu';g=null;op={};ui();abre('e-menu')}
function colocar(){ficha++;fase='colocar';g=null;if(!L)op={turnoExtra:AJ.turnoExtra,sinTocarse:AJ.sinTocarse,tactico:AJ.tactico};hab=desliza=null;if(!R.flotaValida(flota,op))flota=R.flotaAlAzar(op);mira=sobre=-1;ocupado=false;arr=null;malo=false;Mar.limpiar();Radar.limpiar();abre(null);ver('flota');di(L?`${L.rival} está a bordo. Acomoda tu flota y pulsa Listo.`:'Acomoda tu flota y pulsa Listo.');ui()}
function empezar(){const f=Math.random()<.5?0:1;g=R.nueva(flota,R.flotaAlAzar(op),op,f);flota=g.flotas[0];Contador.evento('partida-'+clave());fase='jugar';mira=-1;suena('fija');Mar.tocar();ui();if(f){di('El enemigo dispara primero.');turnoEnemigo(1100)}else turnoMio('Tú disparas primero. Elige una casilla del radar.')}
function turnoMio(t){ocupado=false;hab=null;ver('radar');di(t);if(!L)vence=performance.now()+45000;ultSeg=0;ui()}
async function disparar(){
 if(fase!=='jugar'||ocupado||g.turno!==0||mira<0)return;if(hab!=null)return usarHab();const c=mira,k=ficha;ocupado=true;mira=-1;ver('radar');di(`Torpedo al agua, rumbo a ${R.nombre(c)}.`);ui();
 const p=pide({t:'tiro',c});suena('torpedo');Radar.lanzar(c,1250);await espera(1250);if(k!==ficha)return;
 return resuelve(await cobra(p,()=>[R.disparar(g,0,c)],k),k)}
// en línea manda la jugada al servidor; contra la computadora la resuelven las reglas aquí mismo
const pide=m=>{if(!L)return null;anima=true;return Linea.pide(m)};
async function cobra(p,aqui,k){if(!p)return aqui();const e=await p;if(!e||k!==ficha)return null;aplica(e);return e.tiros||e}
const camara=async(s,t)=>{if(AJ.camara)await Intro.camara(s.i,t)};
async function resuelve(ts,k){if(!ts||k!==ficha)return;
 for(const r of ts){Radar.eco(r.c,r.res==='interceptado'?'no':r.res!=='agua')}
 const hu=ts.filter(r=>r.barco),to=ts.filter(r=>r.res==='tocado'),no=ts.filter(r=>r.res==='interceptado'),fin1=ts.some(r=>r.fin);suena(hu.length?'hundido':to.length?'explosion':no.length?'intercepta':'agua',.7);
 const t=(hu.length?`Hundiste su ${hu.map(r=>bajo(r.barco)).join(' y su ')}.`:no.length&&ts.length===1?`Interceptaron tu torpedo en ${R.nombre(ts[0].c)}. Esa casilla sigue sin revisar.`:to.length?`${to.map(r=>R.nombre(r.c)).join(' y ')}: tocado.`:ts.length>1?'La salva cayó al agua.':`${R.nombre(ts[0].c)}: agua.`)+(no.length&&ts.length>1?' Interceptaron un torpedo.':'');di(t);ui();
 if(hu.length&&AJ.camara){await espera(450);for(const r of hu){if(k!==ficha)return;await camara(r.barco,`Hundiste su ${bajo(r.barco)}`)}if(k!==ficha)return;await espera(250)}else await espera(hu.length?2300:no.length?1900:1350);
 if(k!==ficha)return;anima=false;if(fin1)return fin(true);if(g.turno===0)turnoMio(t+' Tiras otra vez.');else if(L)turnoRival(t);else turnoEnemigo(200)}
async function turnoEnemigo(antes){const k=ficha;ocupado=true;mira=-1;hab=null;ui();await espera(antes);if(k!==ficha)return;ver('flota');
 let cs=null,h=op.tactico?IA.habilidad(R.vista(g,1),AJ.nivel):null;
 if(h&&h.i!==1){if(h.i!==2)await animaHab(h.i,h.d);if(k!==ficha)return;R.habilidad(g,1,h.i,h.d);h=null}
 if(h){cs=R.zona(1,h.d).filter(c=>!g.tiros[0].includes(c));if(!cs.length)h=null}
 if(!h)cs=[IA.elegir(R.vista(g,1),AJ.nivel)];
 const t=await recibe(cs,()=>h?R.habilidad(g,1,1,h.d).tiros:[R.disparar(g,1,cs[0])],k);if(t==null)return;
 if(g.gana!==null)return fin(false);if(g.turno===1)turnoEnemigo(100);else turnoMio(t+' Tu turno.')}
async function animaHab(i,d){const q=L?L.rival:'';
 if(i===0){di(q?`Un avión de ${q} explora tu flota…`:'Un avión enemigo explora tu flota…');suena('avion');Mar.avion(d.c,1700);await espera(1700)}
 else if(i===3){di(`El sonar ${q?'de '+q:'enemigo'} escucha tu ${d.v?'columna '+(d.c%10+1):'fila '+'ABCDEFGHIJ'[d.c/10|0]}…`);suena('pulso');Mar.banda(d.c,d.v);await espera(1500)}
 else if(i===4){di(`El radar detectó movimiento${q?' de '+q:' enemigo'}. Un barco cambió de posición.`);suena('motor');await espera(1700)}}
// tiros que caen sobre tu flota; saca() los resuelve justo cuando llegan. Devuelve el mensaje, o null si la partida cambió
async function recibe(cs,saca,k){di(cs.length>1?'¡Salva enemiga en camino!':L?`${L.rival} disparó…`:'Disparo enemigo en camino…');await espera(500);if(k!==ficha)return null;
 suena('silbido');for(const c of cs)Mar.caer(c,900);await espera(900);if(k!==ficha)return null;
 const ts=saca(),hu=ts.filter(r=>r.barco),to=ts.filter(r=>r.res==='tocado'),no=ts.filter(r=>r.res==='interceptado');
 for(const r of ts){if(r.res==='interceptado')Mar.interceptar(r.c);else Mar.impacto(r.c,r.res!=='agua');if(r.barco)Mar.hundir(r.barco.i)}Mar.tocar();
 suena(hu.length?'hundido':to.length?'explosion':no.length?'intercepta':'agua');if(hu.length||to.length){golpe();suena('alarma')}
 const t=hu.length?`Hundieron tu ${hu.map(r=>bajo(r.barco)).join(' y tu ')}.`:to.length?`Te tocaron en ${to.map(r=>R.nombre(r.c)).join(' y ')}.`:no.length?'Tu escudo detuvo el disparo.':ts.length>1?'La salva enemiga cayó al agua.':`${rival()} falló en ${R.nombre(ts[0].c)}.`;di(t);ui();
 if(hu.length&&AJ.camara){await espera(900);for(const r of hu){if(k!==ficha)return null;await camara(r.barco,`Perdiste tu ${bajo(r.barco)}`)}await espera(700)}else await espera(hu.length?2700:to.length||no.length?1900:1400);
 return k===ficha?t:null}

/* ---- en línea ---- */
function aplica(m){const e=m.juego;g={op:e.op,flotas:[e.flota,e.rival||[]],tiros:[e.recibidos,e.mis.map(t=>t.c)],turno:e.turno,gana:e.gana,hab:e.hab,usadas:[e.usadas,[]],escudo:[e.escudo,false],pistas:[e.pistas,[]],v:{mis:e.mis,hundidos:e.hundidos,pistas:e.pistas}};
 flota=g.flotas[0];op=g.op;vence=performance.now()+m.resta;if(L){L.motivo=m.motivo;L.marcador=m.marcador}Mar.tocar()}
function turnoRival(t){ocupado=true;mira=-1;hab=null;ver('flota');di(`${t?t+' ':''}Turno de ${L.rival}.`);ui();procesa()}
const sigue=t=>{if(g.gana!==null)return fin(g.gana===0);g.turno===0?turnoMio((t?t+' ':'')+'Tu turno.'):turnoRival(t)};
// lo que hace el rival llega por mensajes y se muestra en orden, sin encimarse con tu propia animación
async function procesa(){if(procesando||anima)return;procesando=true;const k=ficha;while(cola.length&&L&&k===ficha&&!anima){const e=cola.shift();
  if(e.tipo==='fin'){aplica(e);fin(g.gana===0);break}
  if(e.tipo==='pasa'){aplica(e);if(e.quien===0)suena('error');sigue(e.quien===0?'Se acabó tu tiempo.':`A ${L.rival} se le acabó el tiempo.`);continue}
  ocupado=true;ver('flota');ui();
  if(e.tiros){const t=await recibe(e.tiros.map(r=>r.c),()=>{aplica(e);return e.tiros},k);if(t==null)break;sigue(t)}
  else{await animaHab(e.i,e);if(k!==ficha)break;aplica(e);ui()}}
 procesando=false;if(k!==ficha&&cola.length)procesa()}
const FRASES=['¡Buen tiro!','¡Uy, cerca!','Te tengo en la mira','¿Todo bien allá?','¡Buena partida!'];let avisoT=0,ausente=0;
function aviso(t,ms=2600){const a=$('aviso');clearTimeout(avisoT);a.textContent=t||'';a.hidden=!t;if(t&&ms)avisoT=setTimeout(()=>{a.hidden=true},ms)}
function dejaLinea(){Linea.salir();L=null;cola=[];anima=false;ausente=0;aviso('');limpiaHash()}
const limpiaHash=()=>{try{history.replaceState(null,'',location.pathname+location.search)}catch{}};
const enlace=()=>location.origin+location.pathname+'#'+L.sala;
function pantallaSala(){$('s-cod').textContent=L.sala.slice(0,4)+' '+L.sala.slice(4);$('s-url').value=enlace();$('s-modo').textContent=(op.tactico?'Modo Táctico':'Modo Clásico')+(op.turnoExtra?', se repite turno al acertar':'')+(op.sinTocarse?', barcos sin tocarse':'')+'.';$('s-share').hidden=!navigator.share;abre('e-sala')}
function mostrarRival(p){if(!L)return;const antes=L.rival;if(p){L.rival=p.nombre;L.ido=p.ido}ausente=p&&!p.conectado&&p.falta!=null?performance.now()+p.falta:0;
 if(p&&!p.conectado&&!p.ido&&fase!=='fin')aviso(`${p.nombre} perdió la conexión`,0);else if(p?.conectado&&!$('aviso').hidden)aviso(`${p.nombre} volvió`,1800);
 if(fase==='lista'||fase==='colocar'){if(p?.ido){aviso(`${p.nombre} salió de la sala`,0);di(`${p.nombre} salió. Abre el menú para crear otra sala.`)}else if(p?.listo&&fase==='colocar')di(`${p.nombre} ya está listo. Acomoda tu flota y pulsa Listo.`)}
 if(fase==='fin'){if(p?.ido){$('b-rev').disabled=true;$('b-rev').textContent=`${p.nombre} salió`}else if(p?.otra&&!$('b-rev').disabled)$('b-rev').textContent=`${p.nombre} quiere revancha`}
 if(antes!==L.rival)ui()}
Linea.oyente({
 estado(m){const nuevo=!L;L=L||{};Object.assign(L,{sala:m.sala,rival:m.rival?.nombre||'',motivo:m.motivo,marcador:m.marcador});op=m.op;cola=[];anima=false;$('in-err').textContent='';
  if(m.fase==='sala'){if(nuevo)Contador.evento('sala-creada');fase='menu';ui();return pantallaSala()}
  if(m.fase==='colocar'){if(m.yo.listo){ficha++;g=null;flota=m.yo.flota;fase='lista';hab=null;Mar.tocar();abre(null);ver('flota');di(`Flota lista. Esperando a ${L.rival}…`);ui()}else if(fase!=='colocar'){suena('fija');colocar()}return mostrarRival(m.rival)}
  const empieza=fase==='lista'&&m.fase==='jugar'&&!m.juego.mis.length&&!m.juego.recibidos.length;ficha++;procesando=false;if(!empieza)Mar.limpiar();Radar.limpiar();desliza=arr=null;aplica(m);$('camara').hidden=true;
  if(m.fase==='fin'){if(fase!=='fin')fin(g.gana===0)}
  else{fase='jugar';abre(null);if(empieza){Contador.evento('partida-linea-'+(op.tactico?'tactico':'clasico'));suena('fija')}g.turno===0?turnoMio(empieza?'Tú disparas primero. Elige una casilla del radar.':'De vuelta en la partida. Es tu turno.'):turnoRival(empieza?'':'De vuelta en la partida.')}
  mostrarRival(m.rival)},
 ev(m){cola.push(m);procesa()},presencia:mostrarRival,
 frase(i){if(FRASES[i]&&L){suena('fija');aviso(`${L.rival}: ${FRASES[i]}`,3200)}},
 error(e){suena('error');aviso(e+(/[.!?]$/.test(e)?'':'.'))},
 red(q){if(q==='ok')return aviso('Conexión recuperada',1500);aviso(q==='pausa'?'Sala en pausa por inactividad. Toca aquí para volver.':'Sin conexión. Reconectando…',0);$('aviso').dataset.pausa=q==='pausa'?1:''},
 fatal(e){const estaba=!!L;L=null;cola=[];anima=false;ausente=0;aviso('');ficha++;fase='menu';g=null;op={};ui();abre('e-linea');$('in-err').textContent=e;$('in-crear').disabled=$('in-unir').disabled=false;if(estaba)limpiaHash()}});
/* ---- habilidades ---- */
const MOTIVO=i=>g.hab?'Ya usaste una habilidad este turno. Ahora dispara.':R.hundido(flota.find(s=>s.i===i),g.tiros[0])?`Sin ${R.FLOTA[i][0].toLowerCase()} no hay ${HAB[i][0].toLowerCase()}.`:g.usadas[0].includes(i)?`${HAB[i][0]}: ya la usaste en esta partida.`:'El destructor está dañado y no puede moverse.';
function elegirHab(i){if(fase!=='jugar'||ocupado||g.turno!==0)return suena('error');
 if(hab===i){if((i===1||i===3)&&!giro){giro=1;ajustaMira()}else return cancelaHab()}
 else{if(g.hab||!R.disponible(g,0,i)){suena('error');return di(MOTIVO(i))}
  if(i===2)return ponEscudo();
  hab=i;giro=0;ajustaMira()}
 suena('fija');ver(i===4?'flota':'radar');di([`Elige el centro del área de 3×3 en el radar.`,`Elige dónde cae la salva, en ${giro?'vertical':'horizontal'}. Pulsa Salva otra vez para ${giro?'cancelar':'girarla'}.`,'',`Elige la ${giro?'columna':'fila'} que escuchará el sonar. Pulsa Sonar otra vez para ${giro?'cancelar':'usar columnas'}.`,'Toca junto al destructor o usa las flechas para moverlo una casilla.'][i]);ui()}
async function ponEscudo(){const k=ficha;hab=null;if(L){ocupado=true;ui()}const r=await cobra(pide({t:'hab',i:2}),()=>R.habilidad(g,0,2),k);if(!r||k!==ficha)return;anima=ocupado=false;if(r.error)return di(r.error);suena('escudo');di('Escudo activo: detendrá el siguiente disparo enemigo. Ahora dispara.');ui()}
function cancelaHab(){hab=null;mira=-1;suena('clic');ver('radar');di('Habilidad cancelada. Elige una casilla.');ui()}
function ajustaMira(){if(mira>=0&&hab===1){let x=mira%10,y=mira/10|0;if(giro)y=Math.max(1,Math.min(8,y));else x=Math.max(1,Math.min(8,x));mira=y*10+x}}
async function usarHab(){const i=hab,c=mira,v=giro,k=ficha;if(fase!=='jugar'||ocupado||g.turno!==0||c<0)return;
 if(i===1){const n=R.zona(1,{c,v}).filter(q=>!g.tiros[1].includes(q));if(!n.length){suena('error');return di('Ya disparaste a esas tres casillas.')}
  ocupado=true;hab=null;mira=-1;di('¡Salva! Tres torpedos al agua.');ui();for(let q=0;q<3;q++)setTimeout(()=>suena('torpedo'),q*140);const p=pide({t:'hab',i:1,c,v});Radar.lanzar(n,1350);await espera(1350);if(k!==ficha)return;
  return resuelve(await cobra(p,()=>R.habilidad(g,0,1,{c,v}).tiros,k),k)}
 ocupado=true;hab=null;mira=-1;ui();const p=pide({t:'hab',i,c,v});if(i===0){di('El avión va en camino…');suena('avion');Radar.avion(c,1500);await espera(1500)}else{di(`Escuchando la ${v?'columna '+(c%10+1):'fila '+'ABCDEFGHIJ'[c/10|0]}…`);suena('pulso');Radar.pulso(c,v);await espera(950)}
 if(k!==ficha)return;const r=await cobra(p,()=>R.habilidad(g,0,i,{c,v}),k);if(!r||k!==ficha)return;anima=false;const donde=i===0?`alrededor de ${R.nombre(c)}`:v?`en la columna ${c%10+1}`:`en la fila ${'ABCDEFGHIJ'[c/10|0]}`;suena(r.n?'fija':'error');ocupado=false;if(!L)vence=Math.max(vence,performance.now()+20000);
 di(`${r.n?`${r.n} ${r.n===1?'casilla ocupada':'casillas ocupadas'} sin tocar`:'Nada'} ${donde}. Ahora dispara.`);ui()}
async function moverDestructor(dx,dy){if(ocupado)return;const s=flota.find(b=>b.i===4),x=s.x,y=s.y,k=ficha,n={...s,x:x+dx,y:y+dy};
 if(!R.cabe(n,flota,op)||R.casillas(n).some(c=>g.tiros[0].includes(c))){suena('error');return di('Ahí no cabe o ya cayó un tiro.')}
 if(L)ocupado=true;const r=await cobra(pide({t:'hab',i:4,dx,dy}),()=>R.habilidad(g,0,4,{dx,dy}),k);if(!r||k!==ficha)return;anima=ocupado=false;if(r.error){suena('error');return di(r.error+'.')}
 hab=null;desliza={x,y,t:performance.now()};suena('motor');di('El destructor cambió de posición. Ahora dispara.');ui();setTimeout(()=>{if(k===ficha&&fase==='jugar'&&!ocupado)ver('radar')},1300)}
$('habs').onclick=e=>{const b=e.target.closest('button');if(b)elegirHab(+b.dataset.h)};
function golpe(){sub.classList.remove('alarma','sacude');void sub.offsetWidth;sub.classList.add('alarma','sacude')}
const clave=()=>L?'linea-'+(op.tactico?'tactico':'clasico'):(op.tactico?'tactico-':'clasico-')+['recluta','capitan','almirante'][AJ.nivel];
function fin(gane){fase='fin';Contador.evento((gane?'victoria-':'derrota-')+clave());ocupado=false;anima=false;suena(gane?'victoria':'derrota');const v=vistaMia(),a=v.mis.filter(x=>x.toco).length;
 $('f-t').textContent=gane?'Victoria':'Derrota';$('f-p').textContent=gane?'Hundiste toda la flota enemiga.':'Hundieron toda tu flota. Los barcos que faltaban ya se ven en el radar.';
 if(L){const m={salida:gane?`${L.rival} abandonó la partida.`:'Saliste de la partida.',desconexion:gane?`${L.rival} no volvió a conectarse.`:'Pasaste demasiado tiempo sin conexión.',inactividad:gane?`${L.rival} dejó pasar tres turnos.`:'Dejaste pasar tres turnos.'}[L.motivo];if(m)$('f-p').textContent=m;$('f-p').textContent+=` Marcador con ${L.rival}: ${L.marcador[0]} a ${L.marcador[1]}.`}
 $('b-rev').disabled=false;$('b-rev').textContent='Revancha';$('b-menu').textContent=L?'Salir de la sala':'Cambiar dificultad';
 $('f-c').innerHTML=[[v.mis.length,'disparos'],[(v.mis.length?Math.round(a/v.mis.length*100):0)+'%','puntería'],[flota.filter(s=>!R.hundido(s,g.tiros[0])).length,'barcos a salvo']].map(([n,t])=>`<div><b>${n}</b>${t}</div>`).join('');
 di(gane?'Victoria.':'Derrota.');ui();ver('radar');abre('e-fin')}

/* ---- colocar barcos ---- */
const deSel=()=>flota.find(s=>s.i===elegido);
function prueba(n){if(R.cabe(n,flota,op)){Object.assign(flota.find(s=>s.i===n.i),{x:n.x,y:n.y,v:n.v});suena('coloca');di(`${R.FLOTA[n.i][0]} en ${R.nombre(n.y*10+n.x)}.`);Mar.tocar();return true}
 suena('error');di('Ahí no cabe: se sale del mar o choca con otro barco.');malo=true;Mar.tocar();setTimeout(()=>{malo=false;Mar.tocar()},350);return false}
const mete=n=>({...n,x:Math.max(0,Math.min(n.x,10-(n.v?1:n.l))),y:Math.max(0,Math.min(n.y,10-(n.v?n.l:1)))});
function girar(){if(fase==='jugar'&&(hab===1||hab===3)){giro=giro?0:1;ajustaMira();suena('mueve');return ui()}if(fase==='colocar')prueba(mete({...deSel(),v:deSel().v?0:1}))}
const casa=(e,el)=>{const r=el.getBoundingClientRect();return[(e.clientX-r.left)/r.width*10,(e.clientY-r.top)/r.height*10]};
const gf=$('gr-flota');
gf.onpointerdown=e=>{if(hab===4){const[x,y]=casa(e,gf),s=flota.find(b=>b.i===4),dx=x-s.x-(s.v?.5:1),dy=y-s.y-(s.v?1:.5),px=Math.abs(dx)/(s.v?.5:1),py=Math.abs(dy)/(s.v?1:.5);return px>py?moverDestructor(Math.sign(dx),0):moverDestructor(0,Math.sign(dy))}if(fase!=='colocar')return;const[x,y]=casa(e,gf),s=R.barcoEn(flota,(y|0)*10+(x|0));if(!s)return;gf.setPointerCapture(e.pointerId);elegido=s.i;arr={i:s.i,x:s.x,y:s.y,dx:x-s.x,dy:y-s.y,m:false};Mar.tocar()};
gf.onpointermove=e=>{if(!arr)return;const[x,y]=casa(e,gf),s=deSel();arr.x=x-arr.dx;arr.y=y-arr.dy;if(Math.hypot(arr.x-s.x,arr.y-s.y)>.35)arr.m=true;malo=arr.m&&!R.cabe({...s,x:Math.round(arr.x),y:Math.round(arr.y)},flota,op);Mar.tocar()};
gf.onpointerup=()=>{if(!arr)return;const a=arr;arr=null;malo=false;if(a.m)prueba({...deSel(),x:Math.round(a.x),y:Math.round(a.y)});else girar();Mar.tocar()};
gf.onpointercancel=()=>{arr=null;malo=false;Mar.tocar()};

/* ---- apuntar ---- */
function apunta(c,desdeToque){if(fase!=='jugar'||ocupado||g.turno!==0)return;const ya=g.tiros[1].includes(c);
 if(hab===4)return;if(hab!=null){const m=mira;mira=c;ajustaMira();if(desdeToque&&m===mira)return usarHab();if(desdeToque){suena('fija');di(`Listo en ${R.nombre(mira)}. Pulsa ${hab===1?'Fuego':HAB[hab][0]} o tócala otra vez.`)}return ui()}
 if(desdeToque){if(ya){suena('error');return di(`Ya disparaste a ${R.nombre(c)}.`)}if(mira===c||!AJ.confirmar){mira=c;return disparar()}suena('fija');di(`${R.nombre(c)} en la mira. Pulsa Fuego o tócala otra vez.`)}
 mira=c;ui()}
function mover(d){if(abierta())return;
 if(fase==='colocar'){const s=deSel(),n=mete({...s,x:s.x+(Math.abs(d)===1?d:0),y:s.y+(Math.abs(d)===10?d/10:0)});if(n.x!==s.x||n.y!==s.y)prueba(n);return}
 if(fase!=='jugar'||ocupado||g.turno!==0)return;if(hab===4)return moverDestructor(Math.abs(d)===1?d:0,Math.abs(d)===10?d/10:0);ver('radar');if(mira<0)mira=vistaMia().mis.at(-1)?.c??44;
 let c=mira;do{const x=c%10+(Math.abs(d)===1?d:0),y=(c/10|0)+(Math.abs(d)===10?d/10:0);if(x<0||x>9||y<0||y>9){c=-1;break}c=y*10+x}while(hab==null&&g.tiros[1].includes(c));
 if(c>=0){suena('mueve');apunta(c)}else ui()}
const gr=$('gr-radar');
gr.onpointermove=e=>{if(e.pointerType==='touch')return;const[x,y]=casa(e,gr);sobre=x>=0&&x<10&&y>=0&&y<10?(y|0)*10+(x|0):-1};gr.onpointerleave=()=>sobre=-1;
gr.onclick=e=>{const[x,y]=casa(e,gr),l=v=>Math.max(0,Math.min(9,v|0));apunta(l(y)*10+l(x),true)};
for(const k of['flota','radar'])$(k).addEventListener('click',()=>{if(sub.dataset.ver!==k&&fase!=='colocar'&&getComputedStyle($('pad')).display!=='none'){suena('clic');ver(k)}});

/* ---- botones y teclado ---- */
function principal(){if(fase==='colocar'){if(!L)return empezar();if(!Linea.manda({t:'flota',flota}))return;fase='lista';suena('fija');di(`Flota lista. Esperando a ${L.rival}…`);return ui()}if(fase==='jugar'&&mira>=0)disparar()}
$('fuego').onclick=principal;$('b-girar').onclick=girar;$('b-azar').onclick=()=>{flota=R.flotaAlAzar(op);suena('coloca');Mar.tocar()};
let rep=null;const suelta=()=>{clearTimeout(rep);rep=null};
for(const b of $('pad').children){b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);const d=+b.dataset.d,paso=t=>{mover(d);rep=setTimeout(paso,t,140)};suelta();paso(380)};b.onpointerup=b.onpointercancel=suelta;b.onclick=e=>{if(e.detail===0)mover(+b.dataset.d)}}
sub.addEventListener('pointerdown',()=>Audio2.iniciar(),true);sub.addEventListener('pointerup',()=>Audio2.iniciar(),true);
sub.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.id!=='fuego'&&!b.dataset.h)suena('clic');if(e.detail)b.blur();
 if(!b.closest('#frases')&&b.id!=='b-fra')$('frases').hidden=true;if(b.dataset.abre){menuTras=true;abre(b.dataset.abre)}if('cierra'in b.dataset){abre(menuTras||fase==='menu'?'e-menu':null);menuTras=false;if(!L)vence=performance.now()+45000}});
$('e-menu').firstChild.onsubmit=e=>{e.preventDefault();Audio2.iniciar();AJ.nivel=+document.querySelector('[name=nivel]:checked').value;AJ.tactico=$('m-1').checked;guarda();colocar()};
// pantallas del modo en línea
$('b-linea').hidden=!Linea.hay;let invita='';
const nombre=()=>{const n=$('in-nom').value.trim();try{localStorage.setItem('sb-nombre',n)}catch{}return n};try{$('in-nom').value=(localStorage.getItem('sb-nombre')||'').slice(0,14)}catch{}
const conectando=()=>{Audio2.iniciar();$('in-err').textContent='Conectando…';$('in-crear').disabled=$('in-unir').disabled=true};
function pantallaLinea(cod=''){invita=cod;$('in-err').textContent='';$('in-crear').disabled=$('in-unir').disabled=false;$('in-t').textContent=cod?'Te invitaron a jugar':'Jugar en línea';$('in-d').textContent=cod?'Escribe tu nombre y entra a la sala.':'Crea una sala y comparte el enlace, o entra con el código que te pasaron.';$('in-crear').hidden=$('in-codl').hidden=!!cod;$('in-cod').value=cod;$('in-unir').textContent=cod?'Entrar a la sala '+cod.slice(0,4)+' '+cod.slice(4):'Entrar con código';$('in-unir').classList.toggle('pri',!!cod);abre('e-linea')}
$('b-linea').onclick=()=>{AJ.tactico=$('m-1').checked;guarda();pantallaLinea()};$('in-volver').onclick=()=>{Linea.termina();limpiaHash();abre('e-menu')};
$('in-crear').onclick=()=>{conectando();Linea.crear(nombre(),{tactico:AJ.tactico,turnoExtra:AJ.turnoExtra,sinTocarse:AJ.sinTocarse})};
$('in-unir').onclick=()=>{const c=$('in-cod').value.toUpperCase().replace(/[^A-Z0-9]/g,'');if(c.length!==8){$('in-err').textContent='El código tiene 8 letras y números.';return}conectando();Linea.unir(c,nombre())};
$('in-nom').onkeydown=$('in-cod').onkeydown=e=>{if(e.key==='Enter')(e.target.id==='in-cod'||invita?$('in-unir'):$('in-crear')).click()};
$('s-copy').onclick=async()=>{const b=$('s-copy');try{await navigator.clipboard.writeText(enlace());b.textContent='Copiado'}catch{$('s-url').select();b.textContent='Selecciónalo y copia'}setTimeout(()=>{b.textContent='Copiar enlace'},1800)};
$('s-share').onclick=()=>navigator.share({title:'Sonar Breach',text:'Te reto a una batalla naval en Sonar Breach. Entra a mi sala:',url:enlace()}).catch(()=>{});$('s-url').onfocus=e=>e.target.select();$('s-salir').onclick=menu;
$('frases').innerHTML=FRASES.map((f,i)=>`<button class="bot" data-f="${i}">${f}</button>`).join('');$('b-fra').onclick=()=>{$('frases').hidden=!$('frases').hidden};
$('frases').onclick=e=>{const b=e.target.closest('button');if(!b)return;$('frases').hidden=true;if(Linea.manda({t:'frase',i:+b.dataset.f}))aviso('Tú: '+FRASES[b.dataset.f],1600)};
$('aviso').onclick=()=>{if($('aviso').dataset.pausa){$('aviso').dataset.pausa='';aviso('Reconectando…',0);Linea.volver()}};
const codigoURL=()=>(location.hash.match(/^#([A-HJ-NP-Za-hj-np-z2-9]{8})$/)||[])[1]?.toUpperCase();addEventListener('hashchange',()=>{const c=codigoURL();if(c&&!L&&Linea.hay)pantallaLinea(c)});
$('b-ay').onclick=()=>abre('e-ayuda');$('b-aj').onclick=()=>abre('e-aj');$('b-nueva').onclick=()=>{menuTras=false;menu()};$('b-rev').onclick=()=>{if(!L)return colocar();if(Linea.manda({t:'revancha'})){$('b-rev').disabled=true;$('b-rev').textContent=`Esperando a ${L.rival}…`}};$('b-menu').onclick=menu;$('b-ver').onclick=()=>{abre(null);di('Partida terminada. Pulsa el menú para jugar otra.')};
const volumen=()=>{Audio2.ajustar(AJ.mudo?{fx:0,amb:0}:{fx:AJ.fx,amb:AJ.amb});$('b-son').setAttribute('aria-pressed',!AJ.mudo)};
const mudo=()=>{AJ.mudo=!AJ.mudo;volumen();guarda()};$('b-son').onclick=mudo;
for(const[i,k]of[['v-fx','fx'],['v-amb','amb']]){$(i).value=AJ[k];$(i).oninput=e=>{AJ[k]=+e.target.value;AJ.mudo=false;volumen();guarda()}}$('v-fx').onchange=()=>suena('fija');
for(const[i,k]of[['o-conf','confirmar'],['o-extra','turnoExtra'],['o-sin','sinTocarse'],['o-reloj','reloj'],['o-cam','camara']]){$(i).checked=AJ[k];$(i).onchange=e=>{AJ[k]=e.target.checked;if(!L)vence=performance.now()+45000;guarda();suena('clic')}}
addEventListener('keydown',e=>{if(e.target.matches?.('input[type=text]'))return;const d={ArrowUp:-10,ArrowDown:10,ArrowLeft:-1,ArrowRight:1}[e.key],a=abierta();Audio2.iniciar();
 if(a){if(e.key==='Escape')a.querySelector('[data-cierra]')?.click();return}
 if(d){e.preventDefault();mover(d)}else if((e.key==='Enter'||e.key===' ')&&!e.target.closest('button')&&!e.repeat){e.preventDefault();principal()}else if(/^[1-5]$/.test(e.key)&&op.tactico)elegirHab(e.key-1);else if(e.key==='Escape'&&hab!=null)cancelaHab();else if(/^r$/i.test(e.key))girar();else if(/^m$/i.test(e.key))mudo()});

/* ---- ciclo ---- */
const ro=new ResizeObserver(()=>{medir();luces()});ro.observe(sub);for(const b of document.querySelectorAll('.bd'))ro.observe(b); // también cuando una pantalla aparece o cambia de tamaño
let n=0;function cuadro(now){requestAnimationFrame(cuadro);if(Intro.activa())return;if(calma&&n++%10)return;
  if(L&&fase==='jugar'){const s=Math.min(45,Math.max(0,Math.ceil((vence-now)/1000)));if(ausente){const f=Math.max(0,Math.ceil((ausente-now)/1000)),t=`${L.rival} perdió la conexión · ${f/60|0}:${String(f%60).padStart(2,'0')}`;if($('aviso').textContent!==t&&!$('aviso').hidden)$('aviso').textContent=t}
  if(s!==ultSeg){ultSeg=s;const mio=g.turno===0&&!ocupado;$('i-radar').textContent=`${mio?(mira>=0?R.nombre(mira):'Tu turno'):L.rival} · ${s} s`;if(mio&&s<=5&&s>0)suena('tic')}}
 else if(fase==='jugar'&&AJ.reloj&&g.turno===0&&!ocupado&&!abierta()){const s=Math.ceil((vence-now)/1000);if(s!==ultSeg){ultSeg=s;$('i-radar').textContent=`${s} s`+(mira>=0?` · ${R.nombre(mira)}`:'');if(s<=5&&s>0)suena('tic');if(s<=0){suena('error');R.pasar(g,0);di('Se acabó tu tiempo.');turnoEnemigo(900)}}}
 if(!$('camara').hidden)return;Averias.cuadro(now,calma);
 let ar=arr?.m?{i:arr.i,x:arr.x,y:arr.y}:null;if(desliza){const p=Math.min(1,(now-desliza.t)/900),q=p*p*(3-2*p),s=flota.find(b=>b.i===4);ar={i:4,x:desliza.x+(s.x-desliza.x)*q,y:desliza.y+(s.y-desliza.y)*q};Mar.tocar();if(p===1)desliza=ar=null}
 if(hab===4)Mar.tocar();
 Mar.cuadro({flota,tiros:tiros(),arrastre:ar,resalta:hab===4?4:-1,elegido,malo,colocando:fase==='colocar'},now,calma);
 Radar.cuadro({vista:g&&vistaMia(),mira,sobre,revelar:fase==='fin'?g.flotas[1]:null,zona:hab!=null&&hab!==4&&mira>=0?R.zona(hab,{c:mira,v:giro}):null,activo:fase==='jugar'&&!ocupado&&g.turno===0},now,calma,()=>{if(fase==='jugar'&&!ocupado&&!abierta())suena('sonar')})}
function inicio(d){flota=d?.flota??R.flotaAlAzar({sinTocarse:true});volumen();
 if(d?.g){g=d.g;flota=g.flotas[0];op=g.op;fase='jugar';abre(null);ui();if(g.gana!==null)fin(g.gana===0);else if(g.turno)turnoEnemigo(800);else turnoMio('Partida recuperada. Es tu turno.')}else{di('Bienvenido a bordo.');ui();const s=Linea.hay&&Linea.guardada(),c=codigoURL();
  Intro.abrir(()=>{medir();if(s&&(!c||c===s.sala)){$('in-err').textContent='';Linea.volver(s)}else if(c&&Linea.hay)pantallaLinea(c);else $('b-ini').focus({preventScroll:true})})}
 medir();requestAnimationFrame(cuadro)}
const hot=window.claude?.hot;hot?.snapshot?.(()=>({g,flota}));hot?.ready?hot.ready(inicio):inicio(hot?.data);
}
