'use strict';
// Para probar en tu computadora: sirve el juego y las salas juntos. Abre http://localhost:8080 en dos ventanas.
const fs=require('fs'),path=require('path'),{crearServidor}=require('./index.js'),{Memoria}=require('./almacen.js');
const raiz=path.join(__dirname,'..'),puerto=+process.env.PORT||8080,TIPO={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.jpg':'image/jpeg'};
function estatico(q,r,u){const f=u==='/'?'index.html':u.slice(1);if(!/^(index\.html|og\.jpg|estilos\.css|fuentes\.css|js\/\w+\.js)$/.test(f)||!fs.existsSync(path.join(raiz,f))){r.writeHead(404);return r.end()}
 let b=fs.readFileSync(path.join(raiz,f));if(f==='index.html')b=b.toString().replace(/connect-src [^;]+;/,`connect-src 'self' ws://localhost:${puerto};`);r.writeHead(200,{'Content-Type':TIPO[path.extname(f)],'Cache-Control':'no-store'});r.end(b)}
const s=crearServidor({almacen:new Memoria(),origenes:[`http://localhost:${puerto}`],estatico});s.srv.listen(puerto,'127.0.0.1',()=>console.log(`Juega en http://localhost:${puerto} (abre dos ventanas)`));
