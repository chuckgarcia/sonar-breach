'use strict';
// El mar (WebGL2) y los efectos sobre tu flota (lienzo 2D encima). Medidas en casillas.
const Mar=(()=>{
const lienzo=document.getElementById('mar'),capa=document.getElementById('fxmar'),g2=capa.getContext('2d'),gl=lienzo.getContext('webgl2',{antialias:false});
const ORIGEN=-.07/.91*10,LADO=10/.91; // el lienzo incluye el margen de las coordenadas
const FS=`#version 300 es
precision highp float;out vec4 O;uniform vec2 R;uniform vec3 V;uniform float t;uniform sampler2D A,B;uniform vec4 I[8];uniform int K;uniform vec2 H[17];uniform int N;
float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
float fb(vec2 p){return no(p)*.55+no(p*2.1+7.)*.3+no(p*4.3+3.)*.15;}
float ondas(vec2 p){float h=0.;for(int i=0;i<K;i++){float a=I[i].z,d=distance(p,I[i].xy),r=a*1.9;h+=sin((d-r)*7.)*exp(-abs(d-r)*1.5)*exp(-a*.9)*.55;}return h;}
float olas(vec2 p){float s=0.,w=1.,f=1.05,a=.6,W=0.;p+=.5*vec2(no(p*.35+t*.06),no(p*.35+9.-t*.05));for(int i=0;i<8;i++){vec2 d=vec2(cos(a),sin(a));float x=dot(d,p)*f+t*(.75+float(i)*.13);float e=exp(sin(x)-1.);p-=d*e*cos(x)*w*.13;s+=e*w;W+=w;w*=.78;f*=1.28;a+=2.13;}return s/W;}
float ht(vec2 p){return olas(p)+ondas(p);}
vec4 tx(sampler2D s,vec2 p){return texture(s,(p+1.)/12.);}
void main(){vec2 q=gl_FragCoord.xy/R;q.y=1.-q.y;vec2 p=V.xy+q*V.z;
float e=.05,h=ht(p);vec2 g=vec2(ht(p+vec2(e,0))-h,ht(p+vec2(0,e))-h)/e;vec3 n=normalize(vec3(-g*.75,1.));vec2 rf=p+g*.10;
float dp=fb(p*.28+2.),ca=pow(1.-abs(sin(fb(rf*1.3+t*.12)*9.)),5.);
vec3 c=mix(vec3(.0,.20,.32),vec3(.03,.50,.56),smoothstep(.25,.8,dp)*.75+h*.45);c+=vec3(.10,.28,.24)*ca*.35*smoothstep(.35,.8,dp);
vec3 l=normalize(vec3(-.45,-.6,.72));c*=.72+.42*max(dot(n,l),0.);vec3 hv=normalize(l+vec3(0,0,1));c+=vec3(1.,.96,.82)*pow(max(dot(n,hv),0.),190.)*.9;c+=vec3(.35,.6,.68)*pow(1.-n.z,1.5)*.8;
float fm=smoothstep(.66,.88,h+fb(p*3.+t*.1)*.22-.05)*.55*smoothstep(.35,.7,fb(p*6.));
vec4 b=tx(B,rf);vec3 bc=b.a>0.?b.rgb/b.a:vec3(0);c=mix(c,mix(c,bc*vec3(.55,.95,.98),.72),b.a*.85);
vec2 bo=p+vec2(sin(t*.9+p.y*.3),cos(t*.7))*.018;
float sh=tx(A,bo+vec2(-.10,-.15)).a;c*=1.-sh*.5;float ed=0.;for(int i=0;i<6;i++){float a=float(i)*1.047;ed+=tx(A,bo+vec2(cos(a),sin(a))*.13).a;}fm+=(ed/6.)*smoothstep(.3,.62,fb(p*5.-t*.35))*.95;
for(int i=0;i<K;i++){float a=I[i].z,d=distance(p,I[i].xy);fm+=exp(-d*d*(I[i].w>.5?9.:3.)/(.3+a))*exp(-a*1.1)*1.7*smoothstep(.2,.6,fb(p*7.+a));fm+=smoothstep(.12,0.,abs(d-a*1.9))*exp(-a*1.6)*.7;}
c=mix(c,vec3(.95,1.,.99),clamp(fm,0.,1.));vec4 s=tx(A,bo);c=c*(1.-s.a)+s.rgb;
for(int i=0;i<N;i++){vec2 d=p-H[i];float r=dot(d,d);if(r>6.)continue;c+=(c*1.3+.05)*vec3(1.,.42,.1)*exp(-r*1.5)*(.75+.25*sin(t*11.+float(i)*2.)*sin(t*7.3+float(i)));}
O=vec4(c,1);}`;
const PX=1536;let u={},tex=[],ok=false,sucio=true,escala=1,lentos=0;
const pad=document.createElement('canvas');pad.width=pad.height=PX;const pg=pad.getContext('2d');
if(gl){
 const sh=(ty,s)=>{const o=gl.createShader(ty);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));return o};
 const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,`#version 300 es
void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0,1);}`));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);ok=gl.getProgramParameter(pr,gl.LINK_STATUS);
 if(ok){gl.useProgram(pr);for(const n of['R','V','t','A','B','I','K','H','N'])u[n]=gl.getUniformLocation(pr,n);gl.uniform1i(u.A,0);gl.uniform1i(u.B,1);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  tex=[0,1].map(()=>{const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);return x})}
}
if(!ok){pad.className='sinwebgl';lienzo.after(pad)} // sin WebGL2: fondo fijo, el juego sigue igual
const hundiendo={},impactos=[];let part=[],obuses=[],pasa=null,banda=null;
// e = {flota, tiros, arrastre, elegido, colocando}
function pintar(e,now){let sigue=false;const capaB=k=>{pg.setTransform(1,0,0,1,0,0);pg.clearRect(0,0,PX,PX);pg.setTransform(PX/12,0,0,PX/12,PX/12,PX/12);
  for(const s0 of e.flota){const d=Reglas.hundido(s0,e.tiros)?Math.max(0,Math.min(1,(now-(hundiendo[s0.i]??-9e9))/2400)):0,s=e.arrastre&&e.arrastre.i===s0.i?{...s0,...e.arrastre}:s0;
   if(!k&&(e.colocando&&e.elegido===s0.i||e.resalta===s0.i)){pg.fillStyle=e.malo?'#ff3b3b66':'#ffd16655';pg.strokeStyle=e.malo?'#ff3b3b':'#ffd166';pg.lineWidth=.05;pg.beginPath();pg.rect(s.x+.04,s.y+.04,(s.v?1:s.l)-.08,(s.v?s.l:1)-.08);pg.fill();pg.stroke()}
   pg.globalAlpha=k?d:1-d;if(pg.globalAlpha>0)dibujarBarco(pg,s);if(pg.globalAlpha>0&&!e.colocando)for(const q of Reglas.casillas(s0))if(e.tiros.includes(q))quemadura(q);pg.globalAlpha=1;if(d>0&&d<1)sigue=true;if(!d&&Reglas.hundido(s0,e.tiros)&&hundiendo[s0.i]>=now)sigue=true}};
 if(!ok){capaB(0)}else for(const k of[0,1]){capaB(k);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,tex[k]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,pad);gl.generateMipmap(gl.TEXTURE_2D)}
 sucio=sigue}
function quemadura(q){const x=q%10+.5,y=(q/10|0)+.5;pg.save();pg.globalCompositeOperation='source-atop';for(let i=0;i<7;i++){const a=i*2.4+q,r=i?.2:0,X=x+Math.cos(a)*r,Y=y+Math.sin(a)*r*.7,R=i?.2+.05*(i%3):.36,f=pg.createRadialGradient(X,Y,0,X,Y,R);f.addColorStop(0,i?'rgba(12,10,9,.6)':'rgba(8,6,5,.95)');f.addColorStop(1,'rgba(12,10,9,0)');pg.fillStyle=f;pg.fillRect(x-.5,y-.5,1,1)}pg.restore()}
const pos=c=>[c%10+.5,(c/10|0)+.5];
function caer(c,dur){obuses.push({c,t:performance.now(),dur})}
function interceptar(c){obuses=obuses.filter(o=>o.c!==c);const[x,y]=pos(c),r=Math.random;for(let i=0;i<50;i++){const a=r()*6.28,v=.6+r()*3;part.push({x:x-.7,y:y-.6,z:.9,vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:r()*2,s:.03+r()*.05,c:i%3?'255,215,120':'160,255,215',v:1,k:1.2})}part.push({x:x-.7,y:y-1.1,z:0,vx:0,vy:0,vz:0,s:0,flash:1,v:1,k:2.2})}
function impacto(c,toco){const[x,y]=pos(c),r=Math.random;impactos.unshift({x,y,t:performance.now(),h:toco?1:0});impactos.length=Math.min(8,impactos.length);obuses=obuses.filter(o=>o.c!==c);
 for(let i=0;i<(toco?46:60);i++){const a=r()*6.28,v=(toco?2.6:1.1)*r();part.push({x,y,z:0,vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:toco?1+r()*3:2+r()*4.6,s:toco?.03+r()*.05:.04+r()*.08,c:toco?(r()<.5?'255,190,70':'255,90,30'):'235,252,252',v:1,k:toco?1.1:.75})}
 if(toco)part.push({x,y,z:0,vx:0,vy:0,vz:0,s:0,flash:1,v:1,k:2.6})}
function efectos(e,now,dt,calma){const w=capa.width,k=w/LADO;g2.setTransform(1,0,0,1,0,0);g2.clearRect(0,0,w,w);g2.setTransform(k,0,0,k,-ORIGEN*k,-ORIGEN*k);
 incendios(e,calma?9000:now);
 if(banda){const a=(now-banda.t)/1500;if(a<1){const k=ORIGEN+a*1.25*LADO,q=banda.v?banda.c%10:banda.c/10|0;g2.fillStyle=`rgba(120,255,190,${.16*(1-a)})`;banda.v?g2.fillRect(q,0,1,10):g2.fillRect(0,q,10,1);const f=banda.v?g2.createLinearGradient(0,k-3,0,k):g2.createLinearGradient(k-3,0,k,0);f.addColorStop(0,'rgba(120,255,190,0)');f.addColorStop(1,'rgba(120,255,190,.75)');g2.fillStyle=f;banda.v?g2.fillRect(q,k-3,1,3):g2.fillRect(k-3,q,3,1)}else banda=null}
 if(pasa){const a=(now-pasa.t)/pasa.dur;if(a<1){const[tx,ty]=pos(pasa.c),X=11.5-a*13.5,Y=ty+(tx-X)*.16;const jet=(x,y,z,c)=>{g2.fillStyle=c;g2.beginPath();[[-1,0],[-.25,.13],[.12,.8],[.36,.8],[.2,.14],[.75,.1],[.92,.36],[1.02,.36],[.95,0],[1.02,-.36],[.92,-.36],[.75,-.1],[.2,-.14],[.36,-.8],[.12,-.8],[-.25,-.13]].forEach(([p,q],i)=>i?g2.lineTo(x+p*z,y+q*z):g2.moveTo(x+p*z,y+q*z));g2.fill()};
  g2.strokeStyle=`rgba(255,193,77,${.9*Math.sin(a*3.14)})`;g2.lineWidth=.06;g2.setLineDash([.2,.14]);g2.strokeRect(tx-1.5,ty-1.5,3,3);g2.setLineDash([]);jet(X+.6,Y+.9,.72,'rgba(0,20,28,.38)');jet(X,Y,.85,'#c9d2d5');jet(X+.05,Y,.6,'#e4eaeb');g2.fillStyle='#26404d';g2.fillRect(X-.6,Y-.05,.25,.1)}else pasa=null}
 for(const obus of obuses){const a=Math.max(0,Math.min(1,(now-obus.t)/obus.dur)),[x,y]=pos(obus.c),q=1-a,sx=x+q*2.2,sy=y+q*1.6,ox=x-q*5,oy=y-q*7-Math.sin(a*3.14)*1.2;
  g2.fillStyle=`rgba(0,20,30,${.15+.4*a})`;g2.beginPath();g2.ellipse(sx,sy,.16+q*.2,.1+q*.12,.6,0,7);g2.fill();
  g2.strokeStyle='rgba(255,255,255,.35)';g2.lineWidth=.07;g2.beginPath();g2.moveTo(ox-.55,oy-.75);g2.lineTo(ox,oy);g2.stroke();g2.fillStyle='#23292c';g2.beginPath();g2.arc(ox,oy,.13+q*.1,0,7);g2.fill();
  g2.strokeStyle=`rgba(255,60,50,${.4+.6*a})`;g2.lineWidth=.06;g2.beginPath();g2.arc(x,y,.42+q*.9,0,7);g2.stroke()}
 part=part.filter(p=>(p.v-=dt*p.k)>0);for(const p of part){
  if(p.flash){const f=g2.createRadialGradient(p.x,p.y,0,p.x,p.y,2.2);f.addColorStop(0,`rgba(255,240,190,${p.v})`);f.addColorStop(.35,`rgba(255,150,50,${p.v*.6})`);f.addColorStop(1,'rgba(255,90,20,0)');g2.fillStyle=f;g2.fillRect(p.x-2.2,p.y-2.2,4.4,4.4);continue}
  p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vz-=7.5*dt;if(p.z<0){p.v=0;continue}g2.fillStyle=`rgba(${p.c},${Math.min(1,p.v*1.4)})`;g2.beginPath();g2.arc(p.x,p.y-p.z*.55,p.s*(1+p.z*.35),0,7);g2.fill()}}
// Fuego y humo: cada bocanada se calcula con la hora, sin guardar estado
const mota=(n,f)=>Array.from({length:n},(_,i)=>{const c=document.createElement('canvas');c.width=c.height=96;f(c.getContext('2d'),i);return c});
const azar=n=>{const v=Math.sin(n*127.1)*43758.5453;return v-Math.floor(v)};
const bola=(g,x,y,r,a,b)=>{const f=g.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,a);f.addColorStop(1,b);g.fillStyle=f;g.fillRect(0,0,96,96)};
const humo=mota(8,(g,i)=>{const o=i<4;for(let k=0;k<15;k++){const a=azar(i*31+k)*6.28,r=azar(i*17+k*3)*23,q=(o?18:70)+azar(k+i*7)*(o?26:50)|0;bola(g,48+Math.cos(a)*r,48+Math.sin(a)*r,13+azar(k*5+i)*12,`rgba(${q},${q},${q+3},.42)`,`rgba(${q},${q},${q+3},0)`)}});
const llama=mota(4,(g,i)=>{g.globalCompositeOperation='lighter';for(let k=0;k<7;k++){const a=azar(i*13+k)*6.28,r=azar(i*5+k)*15;bola(g,48+Math.cos(a)*r,52+Math.sin(a)*r,12+azar(k+i)*15,'rgba(255,120,26,.5)','rgba(200,30,0,0)')}bola(g,48,54,21,'rgba(255,226,130,.85)','rgba(255,140,30,0)')});
function incendios(e,now){const T=now/1000,focos=[];for(const s of e.flota){const d=Reglas.hundido(s,e.tiros)?Math.min(1,Math.max(0,(now-(hundiendo[s.i]??-9e9))/2400)):0;if(d<1)for(const c of Reglas.casillas(s))if(e.tiros.includes(c))focos.push([...pos(c),1-d,c])}
 const pon=(m,x,y,r,a,g)=>{g2.save();g2.translate(x,y);g2.rotate(g);g2.globalAlpha=Math.max(0,Math.min(1,a));g2.drawImage(m,-r,-r,2*r,2*r);g2.restore()};
 for(const[x,y,f,c]of focos)for(let i=0;i<18;i++){const v=T/4.4+i/18+azar(c),n=Math.floor(v),a=v-n,z=azar(n*13+i*7+c),viento=.25+.85*a;
  pon(humo[(a<.42?0:4)+(i&3)],x+a*viento*1.5+(z-.5)*.28*(1+a)+Math.sin(T*.8+i)*.05*a,y-.05-a*1.55+(azar(z*99)-.5)*.2,.27+a*.72,Math.min(1,a*9)*Math.pow(1-a,1.1)*.95*f,z*6+a*(z-.5)*2)}
 g2.globalCompositeOperation='lighter';
 for(const[x,y,f,c]of focos){for(let i=0;i<12;i++){const v=T/.72+i/12+azar(c+3),n=Math.floor(v),a=v-n,z=azar(n*11+i*5+c),q=azar(z*77);pon(llama[i&3],x+(z-.5)*.36*(1-a*.5)+a*.14,y+.1+(q-.5)*.2-a*.42,(.34-.17*a)*(.75+q*.5),Math.min(1,a*6)*(1-a)*.95*f,(z-.5)*1.2)}
  for(let i=0;i<5;i++){const v=T/1.5+i/5+azar(c+i),n=Math.floor(v),a=v-n,z=azar(n*7+i+c);g2.globalAlpha=(1-a)*f;g2.fillStyle='#ffb347';g2.beginPath();g2.arc(x+(z-.5)*.4+a*(.4+z*.5),y-a*(.8+z*.6),.018,0,7);g2.fill()}}
 g2.globalCompositeOperation='source-over';g2.globalAlpha=1}
let antes=0;
function cuadro(e,now,calma){const dt=Math.min(.05,(now-antes)/1000);
 if(ok&&!document.hidden){if(now-antes>30&&now-antes<200)lentos++;else lentos=Math.max(0,lentos-.5);if(lentos>45&&escala>.45){escala*=.8;lentos=0;medir()}} // baja la resolución si el equipo no alcanza
 antes=now;if(sucio)pintar(e,now);
 if(ok){const w=lienzo.width;gl.viewport(0,0,w,w);gl.uniform2f(u.R,w,w);gl.uniform3f(u.V,ORIGEN,ORIGEN,LADO);gl.uniform1f(u.t,calma?12:now/1000%5000);
  const vivos=calma?[]:impactos.filter(q=>now>=q.t&&now-q.t<5000),I=new Float32Array(32);vivos.forEach((q,k)=>I.set([q.x,q.y,(now-q.t)/1000,q.h],k*4));gl.uniform4fv(u.I,I);gl.uniform1i(u.K,vivos.length);
  const fuego=e.tiros.filter(c=>{const s=Reglas.barcoEn(e.flota,c);return s&&!Reglas.hundido(s,e.tiros)}),H=new Float32Array(34);fuego.forEach((c,k)=>H.set(pos(c),k*2));gl.uniform2fv(u.H,H);gl.uniform1i(u.N,fuego.length);
  for(const k of[0,1]){gl.activeTexture(gl.TEXTURE0+k);gl.bindTexture(gl.TEXTURE_2D,tex[k])}gl.drawArrays(gl.TRIANGLES,0,3)}
 efectos(e,now,dt,calma)}
function medir(){const d=Math.min(devicePixelRatio||1,2),b=lienzo.clientWidth*d;if(!b)return;const w=Math.round(Math.min(950,b)*escala),f=Math.round(Math.min(950,b));if(lienzo.width!==w)lienzo.width=lienzo.height=w;if(capa.width!==f)capa.width=capa.height=f}
return{humo,llama,cuadro,medir,caer,impacto,interceptar,avion(c,dur){pasa={c,dur,t:performance.now()}},banda(c,v){banda={c,v,t:performance.now()}},tocar(){sucio=true},hundir(i){hundiendo[i]=performance.now();sucio=true},limpiar(){impactos.length=0;part=[];obuses=[];pasa=banda=null;for(const k in hundiendo)delete hundiendo[k];sucio=true}};
})();
