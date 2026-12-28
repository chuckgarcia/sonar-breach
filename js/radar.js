'use strict';
// Pantalla de radar: barrido, contactos, mira y torpedo en camino.
const Radar=(()=>{
const lz=document.getElementById('rad'),x2=lz.getContext('2d'),VUELTA=3600,c=a=>`rgba(74,255,150,${a})`;
let ondas=[],torps=[],avi=null,pul=null,vueltaAnt=0;
function lanzar(cas,dur){torps=[].concat(cas).map(c=>({c,t:performance.now(),dur}))}
function eco(cas,toco){torps=[];ondas.push({c:cas,t:performance.now(),toco})}
// e = {vista, mira, sobre, revelar, activo}
function cuadro(e,now,calma,alPasar){
 const w=lz.width,u=w*.091,o=w*.07,X=o+5*u,Y=o+5*u,fase=now/VUELTA,ang=calma?-.8:(fase%1)*2*Math.PI;
 if((fase|0)!==vueltaAnt){vueltaAnt=fase|0;alPasar()}
 x2.setTransform(1,0,0,1,0,0);x2.fillStyle='#03170f';x2.fillRect(0,0,w,w);
 const bg=x2.createRadialGradient(X,Y,0,X,Y,w*.7);bg.addColorStop(0,c(.17));bg.addColorStop(1,c(0));x2.fillStyle=bg;x2.fillRect(0,0,w,w);
 x2.save();x2.beginPath();x2.rect(o,o,10*u,10*u);x2.clip();
 const cg=x2.createConicGradient(ang,X,Y);cg.addColorStop(0,c(0));cg.addColorStop(.68,c(0));cg.addColorStop(.995,c(.5));cg.addColorStop(1,c(0));x2.fillStyle=cg;x2.fillRect(0,0,w,w);
 x2.lineWidth=Math.max(1,w/500);x2.strokeStyle=c(.4);x2.beginPath();for(const r of[1.25,2.5,3.75,5,6.4]){x2.moveTo(X+r*u,Y);x2.arc(X,Y,r*u,0,7)}
 for(let a=0;a<72;a++){const A=a*Math.PI/36,r=a%6?4.86:4.7;x2.moveTo(X+Math.cos(A)*r*u,Y+Math.sin(A)*r*u);x2.lineTo(X+Math.cos(A)*5*u,Y+Math.sin(A)*5*u)}x2.stroke();
 x2.strokeStyle=c(.95);x2.lineWidth=w/280;x2.beginPath();x2.moveTo(X,Y);x2.lineTo(X+Math.cos(ang)*8*u,Y+Math.sin(ang)*8*u);x2.stroke();
 const barco=(s,k)=>{x2.strokeStyle=k?'#ff3b3b':'#ffffffb0';x2.fillStyle=k?'#ff2b2b38':'#ffffff1c';x2.lineWidth=w/260;x2.beginPath();x2.rect(o+(s.x+.1)*u,o+(s.y+.1)*u,(s.v?.8:s.l-.2)*u,(s.v?s.l-.2:.8)*u);x2.fill();x2.stroke()};
 if(e.revelar)for(const s of e.revelar)barco(s,false);
 if(e.vista){for(const s of e.vista.hundidos)barco(s,true);
 for(const t of e.vista.mis){const x=o+(t.c%10+.5)*u,y=o+((t.c/10|0)+.5)*u;let d=(ang-Math.atan2(y-Y,x-X))%(2*Math.PI);if(d<0)d+=2*Math.PI;const f=calma?.4:Math.exp(-d*1.3),q=t.toco?'255,43,43':'255,255,255';
  const gr=x2.createRadialGradient(x,y,0,x,y,u*(.45+.5*f));gr.addColorStop(0,`rgba(${q},${.35+.5*f})`);gr.addColorStop(1,`rgba(${q},0)`);x2.fillStyle=gr;x2.fillRect(x-u,y-u,2*u,2*u);x2.fillStyle=`rgb(${q})`;x2.beginPath();x2.arc(x,y,u*(t.toco?.24:.17),0,7);x2.fill()}}
 // lo que dijeron el avión y el sonar
 if(e.vista)for(const p of e.vista.pistas){const n=Reglas.restan(p,e.vista.mis),px=p.c%10,py=p.c/10|0;x2.textAlign='center';x2.textBaseline='middle';
  if(p.i===0){const a=Math.max(0,px-1),b=Math.max(0,py-1),q=Math.min(9,px+1),r=Math.min(9,py+1);x2.fillStyle=n?'#ffc14d1f':'#ffffff0d';x2.fillRect(o+a*u,o+b*u,(q-a+1)*u,(r-b+1)*u);x2.setLineDash([u*.18,u*.12]);x2.strokeStyle='#ffc14d';x2.lineWidth=w/380;x2.strokeRect(o+a*u,o+b*u,(q-a+1)*u,(r-b+1)*u);x2.setLineDash([]);placa(o+(q+1)*u-u*.3,o+b*u+u*.3,n,u)}
  else{x2.fillStyle=n?'#ffc14d17':'#ffffff0a';p.v?x2.fillRect(o+px*u,o,u,10*u):x2.fillRect(o,o+py*u,10*u,u);p.v?placa(o+(px+.5)*u,o+9.68*u,n,u):placa(o+9.68*u,o+(py+.5)*u,n,u)}}
 if(e.zona){x2.fillStyle='#ffc14d40';x2.strokeStyle='#ffc14d';x2.lineWidth=w/330;for(const q of e.zona){x2.fillRect(o+(q%10)*u,o+(q/10|0)*u,u,u);x2.strokeRect(o+(q%10)*u,o+(q/10|0)*u,u,u)}}
 if(pul){const a=(now-pul.t)/900;if(a<1){const k=a*10*u,g=pul.v?x2.createLinearGradient(0,o+k-3*u,0,o+k):x2.createLinearGradient(o+k-3*u,0,o+k,0);g.addColorStop(0,c(0));g.addColorStop(1,c(.95));x2.fillStyle=g;pul.v?x2.fillRect(o+(pul.c%10)*u,o+k-3*u,u,3*u):x2.fillRect(o+k-3*u,o+(pul.c/10|0)*u,3*u,u)}else pul=null}
 if(avi){const a=(now-avi.t)/avi.dur;if(a<1){const x=o+(-1+(avi.c%10+2.5)*a*1.0+a*a*3)*u,y=o+((avi.c/10|0)+.5+(1-a)*1.2)*u,z=u*.62;x2.fillStyle='#ffe9a8';x2.shadowColor='#ffc14d';x2.shadowBlur=u*.5;x2.beginPath();for(const[i,[p,q]]of[[1,0],[.25,.16],[-.1,.9],[-.35,.9],[-.2,.16],[-.75,.12],[-.95,.42],[-1.05,.42],[-.95,0],[-1.05,-.42],[-.95,-.42],[-.75,-.12],[-.2,-.16],[-.35,-.9],[-.1,-.9],[.25,-.16]].entries())i?x2.lineTo(x+p*z,y+q*z):x2.moveTo(x+p*z,y+q*z);x2.fill();x2.shadowBlur=0}else avi=null}
 if(e.sobre>=0&&e.activo){x2.fillStyle='#ffffff1c';x2.fillRect(o+(e.sobre%10)*u,o+(e.sobre/10|0)*u,u,u)}
 for(const torp of torps){const a=Math.min(1,Math.max(0,now-torp.t)/torp.dur),tx=o+(torp.c%10+.5)*u,ty=o+((torp.c/10|0)+.5)*u,sx=X,sy=o+10*u,at=k=>{const z=k*k*(3-2*k);return[sx+(tx-sx)*z,sy+(ty-sy)*z]};
  for(let i=0;i<14;i++){const[x,y]=at(Math.max(0,a-i*.025));x2.fillStyle=`rgba(255,235,150,${.9-i*.063})`;x2.beginPath();x2.arc(x,y,u*(.16-i*.008),0,7);x2.fill()}}
 for(const onda of ondas){const a=Math.max(0,now-onda.t)/900,x=o+(onda.c%10+.5)*u,y=o+((onda.c/10|0)+.5)*u;if(a<1){x2.lineWidth=w/(onda.toco?110:190);x2.strokeStyle=onda.toco==='no'?`rgba(255,200,80,${1-a})`:onda.toco?`rgba(255,70,60,${1-a})`:`rgba(255,255,255,${1-a})`;x2.beginPath();for(const k of[1,.6,.3]){x2.moveTo(x+a*k*2.8*u,y);x2.arc(x,y,a*k*2.8*u,0,7)}x2.stroke()}}ondas=ondas.filter(q=>now-q.t<900);
 if(e.mira>=0&&!e.zona){const cx=e.mira%10,cy=e.mira/10|0,x=o+cx*u,y=o+cy*u,k=calma?0:Math.sin(now/160)*u*.05,m=u*.32;x2.strokeStyle=c(.85);x2.lineWidth=w/450;x2.setLineDash([u*.15,u*.15]);x2.beginPath();x2.moveTo(o,y+u/2);x2.lineTo(x,y+u/2);x2.moveTo(x+u/2,o);x2.lineTo(x+u/2,y);x2.stroke();x2.setLineDash([]);x2.strokeStyle='#fff';x2.lineWidth=w/170;x2.beginPath();
  for(const[a,b]of[[0,0],[1,0],[0,1],[1,1]]){const px=x+a*u+(a?k:-k),py=y+b*u+(b?k:-k);x2.moveTo(px+(a?-m:m),py);x2.lineTo(px,py);x2.lineTo(px,py+(b?-m:m))}x2.stroke()}
 x2.restore()}
const placa=(x,y,n,u)=>{x2.fillStyle=n?'#ffc14d':'#c9d6d0';x2.beginPath();x2.arc(x,y,u*.27,0,7);x2.fill();x2.fillStyle='#1c1303';x2.font=`700 ${u*.4}px "Saira Semi Condensed",sans-serif`;x2.fillText(n,x,y+u*.02)};
function medir(){const w=Math.round(Math.min(1000,lz.clientWidth*Math.min(devicePixelRatio||1,2)));if(w&&lz.width!==w)lz.width=lz.height=w}
return{cuadro,medir,lanzar,eco,avion(c,dur){avi={c,dur,t:performance.now()}},pulso(c,v){pul={c,v,t:performance.now()}},limpiar(){ondas=[];torps=[];avi=pul=null}};
})();
