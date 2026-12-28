'use strict';
// Estadísticas sin cookies con GoatCounter, igual que Pixel Breach: sin scripts de terceros,
// solo una petición de imagen con el nombre de la página o del evento. Nunca nombres ni códigos de sala.
// Solo cuenta en el sitio publicado: en copias locales y en las pruebas no se manda nada.
const Contador=(()=>{
const URL_GC='https://sonarbreach.goatcounter.com/count',activo=location.hostname==='chuckgarcia.github.io';
function manda(p,evento){if(!activo)return;
 try{const q=new URLSearchParams({p,t:evento?p:'Sonar Breach',e:String(evento),rnd:Math.random().toString(36).slice(2)});
  if(!evento&&document.referrer)q.set('r',document.referrer);new Image().src=URL_GC+'?'+q}catch{}}
manda('/',false);
return{evento:n=>manda(n,true)};
})();
