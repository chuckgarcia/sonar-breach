'use strict';
// Introducción: al anochecer, el sonar revela el nombre y el submarino caza un barco.
const Intro=(()=>{
const $=i=>document.getElementById(i),caja=$('intro'),cm=$('in-mar'),cf=$('in-fx'),x=cf.getContext('2d'),calma=matchMedia('(prefers-reduced-motion:reduce)').matches;
const CICLO=14,PING=CICLO/3,LANZA=5.6,TOCA=8.2,INI=2.5; // segundos dentro del ciclo
let viva=false,t0=0,W=1,H=1,D=0,baja=0,alFin=null,gl=null,u={},pingN=-1,letras=[];
const nivel=.335; // altura de la superficie
const ola=(px,t)=>{const q=px/H;return nivel*H+H*(.0060*Math.sin(q*7+t*1.1)+.0042*Math.sin(q*15.3-t*1.7)+.0022*Math.sin(q*31+t*2.6))};
const FS=`#version 300 es
precision highp float;out vec4 O;uniform vec2 R,L;uniform float t,A;uniform vec3 F,C;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
void main(){vec2 q=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/R.y*C.z+C.xy;
float s=${nivel}+.0060*sin(q.x*7.+t*1.1)+.0042*sin(q.x*15.3-t*1.7)+.0022*sin(q.x*31.+t*2.6);vec3 c;
vec2 luna=L;float hor=${nivel}-.035;
if(q.y<s){
 float k=clamp(q.y/hor,0.,1.);c=mix(vec3(.020,.045,.085),vec3(.075,.17,.22),k);c+=vec3(.95,.42,.13)*pow(k,7.)*.62;
 float nb=fb(vec2(q.x*2.1+t*.012,q.y*7.-t*.004)),nb2=fb(vec2(q.x*2.1+t*.012+.05,q.y*7.+.13));float m=smoothstep(.42,.74,nb);
 float dl=distance(q,luna);c+=vec3(.75,.85,.9)*exp(-dl*9.)*.42;c=mix(c,vec3(.96,.97,.9)*(.86+.14*n(q*70.)),smoothstep(.034,.032,dl)*(1.-m*.8));
 vec3 nc=mix(vec3(.035,.065,.095),vec3(.62,.33,.17),pow(k,3.)*.7)+vec3(.45,.55,.6)*max(0.,nb-nb2)*(1.4*exp(-dl*3.)+.3);c=mix(c,nc,m*.82);
 vec2 sg=q*62.,si=floor(sg);float sr=h(si);c+=smoothstep(.10*sr,.0,length(fract(sg)-.3-.4*vec2(h(si+3.),h(si+8.))))*step(.88,sr)*vec3(.85,.9,1.)*(1.-k)*(1.-m)*(.65+.35*sin(t*(1.+sr*3.)+sr*90.));
 c+=vec3(1.,.5,.18)*F.z*exp(-distance(q,F.xy)*4.)*(.5+m);
 if(q.y>hor){float d=(q.y-hor)/(s-hor);float w=fb(vec2(q.x*(26.-16.*d),d*9.+t*.5));vec3 a=mix(vec3(.42,.23,.12),vec3(.03,.13,.17),pow(d,.5));a+=vec3(.75,.42,.2)*smoothstep(.56,.75,w)*(1.-d)*.7;a+=vec3(.8,.88,.9)*smoothstep(.5,.72,w)*exp(-pow((q.x-luna.x)*9.,2.))*.6;a+=vec3(1.,.45,.12)*F.z*exp(-abs(q.x-F.x)*6.)*smoothstep(.45,.7,w);c=a;}
}else{
 float d=q.y-s;c=mix(vec3(.030,.36,.41),vec3(.004,.055,.085),1.-exp(-d*3.3));c=mix(c,vec3(.002,.016,.028),smoothstep(.45,1.3,d));
 vec2 o=vec2(luna.x-.12,-.35);float an=atan(q.x-o.x,q.y-o.y);float r=fb(vec2(an*11.,t*.10))*fb(vec2(an*27.+4.,-t*.14));c+=vec3(.24,.62,.6)*r*exp(-d*3.4)*1.25;
 vec2 p=vec2(q.x*9.,d*24.)+vec2(t*.3,0.);float ca=pow(1.-abs(sin(fb(p+fb(p*.6+t*.2)*1.6)*7.5)),6.);c+=vec3(.45,.95,.88)*ca*exp(-d*24.)*.75;
 c+=vec3(.75,1.,.95)*exp(-d*170.)*.75;c+=vec3(1.,.42,.12)*F.z*exp(-distance(q,F.xy)*3.6)*.75;
 for(int i=0;i<3;i++){float e=float(i),z=26.+e*17.;vec2 g=q*z+vec2(t*(.25+e*.1),-t*.16*(e+1.));vec2 id=floor(g);vec2 f=fract(g)-.5-(vec2(h(id),h(id+9.))-.5)*.7;c+=vec3(.5,.85,.82)*smoothstep(.07,.0,length(f))*step(.72,h(id+3.))*.28;}
 for(int i=0;i<3;i++){float e=float(i),b=1.02-e*.045-fb(vec2(q.x*(1.5+e*.8)+e*9.,e))*.17;c=mix(c,mix(vec3(.004,.055,.075),vec3(.001,.008,.014),1.-e*.42),smoothstep(b,b+.004,q.y));}
}
vec2 v=vec2(gl_FragCoord.x/R.x-.5,gl_FragCoord.y/R.y-.5);c*=1.-dot(v,v)*.75;c+=(h(gl_FragCoord.xy+t)-.5)*.018;O=vec4(pow(max(c,0.),vec3(.92)),1);}`;
/* ---- siluetas de perfil ---- */
const hoja=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));return c};
const grad=(g,y0,y1,...p)=>{const f=g.createLinearGradient(0,y0,0,y1);p.forEach(([a,c])=>f.addColorStop(a,c));return f};
const sub=hoja(1000,300,g=>{
 g.fillStyle='#0c2329';g.beginPath();g.moveTo(66,118);g.lineTo(112,118);g.lineTo(136,176);g.lineTo(108,240);g.lineTo(72,240);g.lineTo(92,180);g.fill(); // timones
 const casco=()=>{g.beginPath();g.moveTo(58,180);g.bezierCurveTo(150,150,250,122,380,120);g.lineTo(800,120);g.bezierCurveTo(905,120,968,148,972,182);g.bezierCurveTo(966,222,900,244,790,244);g.lineTo(380,244);g.bezierCurveTo(250,240,150,212,58,184);g.closePath()};
 g.fillStyle=grad(g,14,125,[0,'#7fb3b2'],[.12,'#33595f'],[1,'#173840']);g.beginPath();g.moveTo(560,124);g.lineTo(572,44);g.quadraticCurveTo(574,34,588,34);g.lineTo(682,34);g.quadraticCurveTo(702,36,708,60);g.lineTo(722,124);g.fill();
 g.strokeStyle='#5f8f92';g.lineWidth=7;g.lineCap='round';for(const[a,b]of[[606,4],[630,12]]){g.beginPath();g.moveTo(a,36);g.lineTo(a,b);g.stroke()}g.lineWidth=5;g.beginPath();g.moveTo(606,5);g.lineTo(618,5);g.stroke();
 g.fillStyle='#0f2a31';g.beginPath();g.moveTo(610,72);g.lineTo(676,72);g.lineTo(690,82);g.lineTo(604,82);g.fill();
 casco();g.fillStyle=grad(g,118,246,[0,'#a5d3cf'],[.05,'#5b8b8f'],[.26,'#2f5a62'],[.6,'#12313a'],[1,'#04141a']);g.fill();g.save();g.clip();
 g.strokeStyle='#0004';g.lineWidth=2;for(let a=250;a<930;a+=62){g.beginPath();g.moveTo(a,110);g.quadraticCurveTo(a+9,180,a,250);g.stroke()}g.beginPath();g.moveTo(90,172);g.lineTo(960,172);g.strokeStyle='#0003';g.stroke();
 g.fillStyle='#03101599';for(let a=310;a<900;a+=31)g.fillRect(a,140,16,5);g.fillStyle='#020c10';for(const y of[166,186]){g.beginPath();g.ellipse(934,y,12,5,.1,0,7);g.fill()}
 for(let i=0;i<60;i++){g.fillStyle=`rgba(${i%2?'150,190,180':'0,10,14'},.07)`;g.fillRect(120+(i*137)%830,122+(i*53)%110,30+(i*17)%70,2+i%5)}g.restore();
 g.fillStyle=grad(g,190,206,[0,'#2c555c'],[1,'#061a20']);g.beginPath();g.moveTo(800,196);g.lineTo(872,196);g.lineTo(856,208);g.lineTo(790,208);g.fill()});
const barco=hoja(900,320,g=>{
 const B=(a,b,w,h,c)=>{g.fillStyle=c;g.fillRect(a,b,w,h)},m='#172730',o='#0e1b22',L='#e39a56';
 g.strokeStyle=o;g.lineWidth=6;for(const[a,b,c]of[[420,22,130],[560,60,130]]){g.beginPath();g.moveTo(a,b);g.lineTo(a,c);g.stroke()}g.lineWidth=3;for(const y of[36,54,72]){g.beginPath();g.moveTo(392+y/6,y);g.lineTo(448-y/6,y);g.stroke()}g.beginPath();g.moveTo(420,24);g.lineTo(120,176);g.moveTo(420,24);g.lineTo(800,170);g.stroke();
 B(330,150,330,42,m);B(372,112,124,40,m);B(392,86,72,28,m);B(520,96,50,56,o);B(590,106,44,46,o);g.fillStyle=o;g.fillRect(515,88,60,12);g.fillRect(585,99,54,11);
 for(const[a,d]of[[236,-1],[292,-1],[704,1]]){const y=a===292?148:166;g.fillStyle=m;g.beginPath();g.moveTo(a-26,y+20);g.lineTo(a-20,y);g.lineTo(a+20,y);g.lineTo(a+26,y+20);g.fill();g.strokeStyle=o;g.lineWidth=6;g.beginPath();g.moveTo(a+d*18,y+8);g.lineTo(a+d*80,y-2);g.stroke()}
 g.fillStyle=grad(g,176,300,[0,'#2a4049'],[.2,'#192b34'],[.52,'#0f1f27'],[.53,'#35150f'],[1,'#180806']);g.beginPath();g.moveTo(42,164);g.quadraticCurveTo(260,190,420,190);g.lineTo(858,186);g.lineTo(840,290);g.lineTo(150,290);g.quadraticCurveTo(92,262,42,164);g.fill();
 g.strokeStyle=L+'aa';g.lineWidth=3;g.beginPath();g.moveTo(42,164);g.quadraticCurveTo(260,190,420,190);g.lineTo(858,186);g.stroke();g.strokeStyle=L+'77';g.beginPath();g.moveTo(372,112);g.lineTo(496,112);g.moveTo(392,86);g.lineTo(464,86);g.moveTo(515,88);g.lineTo(575,88);g.stroke();
 for(const[a,b]of[[380,124],[398,124],[416,124],[434,124],[452,124],[400,96],[418,96],[436,96],[350,166],[470,166],[540,166],[610,166]])B(a,b,8,6,'#ffd48a');for(let a=170;a<800;a+=46)B(a,212,5,5,'#ffcf7c99')});
// los otros barcos, para la cámara de hundimiento
const perfiles=[null,barco,null,null,null];
function perfil(i){return perfiles[i]||(perfiles[i]=hoja(900,320,g=>{
 const m='#172730',o='#0e1b22',L='#e39a56',B=(a,b,w,h,c=m)=>{g.fillStyle=c;g.fillRect(a,b,w,h)},P=(p,c=m)=>{g.fillStyle=c;g.beginPath();p.forEach(([a,b],k)=>k?g.lineTo(a,b):g.moveTo(a,b));g.closePath();g.fill()},R=(p,w=3,c=o)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();p.forEach(([a,b],k)=>k?g.lineTo(a,b):g.moveTo(a,b));g.stroke()},luz=(p,b)=>p.forEach(a=>B(a,b,7,5,'#ffd48a'));
 const casco=(a,z,y)=>{g.fillStyle=grad(g,y,300,[0,'#2a4049'],[.3,'#182a33'],[.5,'#0f1f27'],[.51,'#35150f'],[1,'#180806']);g.beginPath();g.moveTo(a,y-16);g.quadraticCurveTo(a+140,y+3,a+260,y+3);g.lineTo(z,y);g.lineTo(z-14,288);g.lineTo(a+95,288);g.quadraticCurveTo(a+46,264,a,y-16);g.fill();R([[a,y-16],[a+60,y-6],[a+140,y+1],[a+260,y+3],[z,y]],3,L+'aa')};
 if(i===3){g.save();g.translate(800,150);g.scale(-.7,.7);g.drawImage(sub,0,0);g.restore();return}
 if(i===0){P([[90,168],[840,168],[822,288],[190,288],[140,262]],grad(g,168,290,[0,'#22353e'],[.55,'#0f1f27'],[.56,'#35150f'],[1,'#180806']));B(24,146,852,20,'#22343d');P([[24,146],[60,166],[24,154]]);R([[24,146],[876,146]],3,L+'cc');B(545,84,120,62);B(560,62,70,24);B(580,46,34,18,o);R([[596,48],[596,8]],5);R([[570,22],[622,22]]);R([[578,34],[614,34]]);luz([554,572,590,608,626,644],100);luz([566,582,598,614],70);
  for(const a of[110,190,270,350,430,740,810])P([[a,143],[a+10,135],[a+34,132],[a+50,120],[a+58,121],[a+54,135],[a+62,143]],'#2b3f49');for(let a=170;a<800;a+=44)B(a,192,6,5,'#ffcf7c99');return}
 const c=i===2,a=c?90:190,z=c?820:700;R([[c?420:430,c?30:62],[c?420:430,130]],6);for(const y of c?[44,60,76]:[74,90])R([[(c?420:430)-26,y],[(c?420:430)+26,y]]);R([[c?420:430,c?32:64],[a+30,176]],2);R([[c?420:430,c?32:64],[z-30,184]],2);
 if(c){P([[300,186],[318,140],[600,140],[612,186]]);P([[338,140],[350,96],[470,96],[482,140]]);P([[362,96],[370,74],[440,74],[448,96]]);P([[510,140],[518,92],[574,92],[580,140]],o);R([[350,97],[470,97]],3,L+'88');luz([362,380,398,416,434,452],108);luz([376,392,408,424],82);luz([330,350,500,540,580],158);B(640,164,100,22);P([[186,184],[194,162],[240,162],[250,184]]);R([[196,170],[128,160]],6)}
 else{P([[350,186],[362,142],[560,142],[572,186]]);P([[380,142],[390,108],[466,108],[474,142]]);P([[500,142],[506,112],[546,112],[550,142]],o);R([[390,109],[466,109]],3,L+'88');luz([398,414,430,446],120);luz([376,396,500,530],160);P([[284,184],[290,166],[328,166],[336,184]]);R([[292,172],[238,164]],5);B(600,168,52,16)}
 casco(a,z,190);for(let q=a+130;q<z-40;q+=40)B(q,212,5,5,'#ffcf7c99')}))}
/* ---- escena ---- */
let cam=null; // {i, e}: toma cercana de un barco hundiéndose
const suave=(a,b,v)=>{v=Math.max(0,Math.min(1,(v-a)/(b-a)));return v*v*(3-2*v)},az=n=>{const v=Math.sin(n*127.1)*43758.5453;return v-Math.floor(v)};
const alto=()=>H>W,anS=()=>alto()?W*.62:Math.min(W*.36,H*.72),anB=()=>alto()?W*.5:Math.min(W*.3,H*.62);
const posSub=t=>({x:W*(alto()?.36:.27)-(1-suave(-.6,2.4,t))*W*.5+Math.sin(t*.35)*W*.012,y:H*.8+Math.sin(t*.6)*H*.008});
const posBarco=c=>({x:W*(alto()?.68:.76)+(1-suave(-1.5,5,c))*W*.55,y:nivel*H});
const burb=(X,Y,r,a)=>{x.strokeStyle=`rgba(200,245,240,${a})`;x.lineWidth=Math.max(.6,r*.22);x.beginPath();x.arc(X,Y,r,0,7);x.stroke();x.fillStyle=`rgba(190,240,235,${a*.25})`;x.fill()};
const mancha=(m,X,Y,r,a,g)=>{x.save();x.translate(X,Y);x.rotate(g);x.globalAlpha=Math.max(0,Math.min(1,a));x.drawImage(m,-r,-r,2*r,2*r);x.restore()};
function agua(t,encima){x.beginPath();x.moveTo(-9,encima?-H:H*3);for(let a=-9;a<=W+12;a+=12)x.lineTo(a,ola(a,t));x.lineTo(W+12,encima?-H:H*3);x.closePath();x.clip()}
function dibuja(t){
 const c=cam?TOCA+cam.e:(t+INI)%CICLO,b=cam?{x:W*.76,y:nivel*H}:posBarco(c),s=posSub(t),wB=anB(),wS=anS(),e=c-TOCA,esc=wB/900; const ez=cam?cf.height/(cam.z*H):cf.width/W;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cf.width,cf.height);if(cam)x.setTransform(ez,0,0,ez,-cam.x*H*ez,-cam.y*H*ez);else x.setTransform(ez,0,0,ez,0,-D*cf.height);const nave=cam?perfil(cam.i):barco;
 // barco: flota, arde y se hunde
 const hunde=e>0?suave(cam?.45:.6,cam?3.9:5.4,e):0,cab=Math.sin(t*.9)*.012-hunde*(cam&&cam.i%2===0?-.42:.5),by=b.y+Math.sin(t*1.1)*H*.003+hunde*H*.26;
 const pone=()=>{x.translate(b.x,by);x.rotate(cab);x.drawImage(nave,-wB/2,-wB*.27,wB,wB*320/900)};
 x.save();agua(t,true);pone();x.restore();x.save();agua(t,false);x.globalAlpha=.72*(1-suave(3.4,5.5,e));pone();x.restore();
 if(e>0){const f=1-suave(2.2,4,e),k=wB*.2;x.save();agua(t,true);
  for(let i=0;i<30;i++){const v=t/3.6+i/30,n=Math.floor(v),a=v-n;if(e<a*3.6||a*3.6>e)continue;const nace=e-a*3.6;if(nace>3.6)continue;const z=az(n*9+i);mancha(Mar.humo[(a<.4?0:4)+(i&3)],b.x+(z-.5)*k*1.6+a*a*wB*.42,b.y-wB*.06-a*wB*.62,k*(.5+a*1.7),Math.min(1,a*8)*Math.pow(1-a,1.2)*.95,z*6+a)}
  x.globalCompositeOperation='lighter';for(let i=0;i<26;i++){const v=t/.8+i/26,n=Math.floor(v),a=v-n,z=az(n*5+i);mancha(Mar.llama[i&3],b.x+(z-.5)*k*1.9,b.y-wB*.05-a*k*1.1+hunde*k*.7,k*(.55-.3*a),Math.min(1,a*6)*(1-a)*f,z-.5)}
  if(e<.5){const q=1-e/.5,g=x.createRadialGradient(b.x,b.y,0,b.x,b.y,wB*.8);g.addColorStop(0,`rgba(255,245,205,${q})`);g.addColorStop(.3,`rgba(255,160,60,${q*.7})`);g.addColorStop(1,'rgba(255,90,20,0)');x.fillStyle=g;x.fillRect(b.x-wB,b.y-wB,2*wB,2*wB)}
  x.globalCompositeOperation='source-over';
  for(let i=0;i<70;i++){const z=az(i),z2=az(i+99),vy=(.5+z2)*H*.62,X=b.x+(z-.5)*wB*.95*e*.75+(z2-.5)*wB*.1,Y=b.y-vy*e+H*.42*e*e;if(e<2.6)x.fillStyle=`rgba(220,245,245,${.75*(1-e/2.6)})`,x.beginPath(),x.arc(X,Y,H*(.0015+z*.0035),0,7),x.fill()}
  x.restore();x.save();agua(t,false);for(let i=0;i<46;i++){const a=(t*.42+az(i))%1,z=az(i*7);if(e>.5)burb(b.x+(z-.5)*wB*.8+Math.sin(t*3+i)*3,b.y+(1-a)*(hunde*H*.32+8),H*(.002+z*.005),(1-suave(4.6,5.8,e))*.55)}x.restore()}
 const F=[b.x/H,b.y/H,e>0?(e<.5?2.2-e*2.6:.75*(1-suave(2,4,e))*(.8+.2*Math.sin(t*13))):0];if(cam)return{F};
 // submarino con faro y burbujas de la hélice
 const px=s.x+wS*.46,py=s.y-wS*.0;x.save();x.globalCompositeOperation='lighter';const fg=x.createRadialGradient(px,py,0,px,py,wS*.95);fg.addColorStop(0,'rgba(190,255,235,.34)');fg.addColorStop(1,'rgba(120,230,220,0)');x.fillStyle=fg;x.beginPath();x.moveTo(px-wS*.01,py);x.lineTo(px+wS,py-wS*.17);x.lineTo(px+wS,py+wS*.2);x.fill();x.restore();
 for(let i=0;i<26;i++){const a=(t*.45+az(i+3))%1,z=az(i*3+1);burb(s.x-wS*.46-a*wS*.5,s.y+wS*.03+(z-.5)*wS*.1-a*a*wS*.14,H*(.0015+z*.003),(1-a)*.5)}
 x.save();x.translate(s.x,s.y);x.rotate(Math.sin(t*.6)*.012);x.fillStyle='#4d7f83';const pa=Math.abs(Math.sin(t*9));x.fillRect(-wS*.462,wS*.032-wS*.05*pa-wS*.004,wS*.012,wS*.1*pa+wS*.008);x.drawImage(sub,-wS/2,-wS*.15,wS,wS*.3);x.fillStyle='#ff4a3a';if(t%1.6<.18){x.shadowColor='#ff4a3a';x.shadowBlur=14;x.beginPath();x.arc(wS*.19,-wS*.115,wS*.006,0,7);x.fill()}x.restore();
 // torpedo
 if(c>LANZA&&c<TOCA){const sa=posSub(t-(c-LANZA)),A=[sa.x+wS*.47,sa.y],B=[W*(alto()?.86:.62),H*.84],M=[b.x,b.y+wB*.06],k=(c-LANZA)/(TOCA-LANZA),K=k*k*.55+k*.45,q=v=>[(1-v)**2*A[0]+2*v*(1-v)*B[0]+v*v*M[0],(1-v)**2*A[1]+2*v*(1-v)*B[1]+v*v*M[1]];
  for(let i=1;i<46;i++){const v=K-i*.0125;if(v<0)break;const[X,Y]=q(v),z=az(i+Math.floor(t*4));burb(X+(z-.5)*H*.012*(1+i*.05),Y-i*H*.0004,H*(.0016+z*.003),.75*(1-i/46))}
  const[X,Y]=q(K),[X2,Y2]=q(Math.min(1,K+.01)),l=wS*.09;x.save();x.translate(X,Y);x.rotate(Math.atan2(Y2-Y,X2-X));x.fillStyle=grad(x,-l*.09,l*.09,[0,'#d4ebe6'],[.4,'#5d7f82'],[1,'#12272d']);x.beginPath();x.roundRect(-l,-l*.09,l,l*.18,l*.09);x.fill();x.fillStyle='#c5362a';x.fillRect(-l*.22,-l*.09,l*.07,l*.18);x.restore()}
 // sonar
 x.save();x.globalCompositeOperation='lighter';const vel=Math.hypot(W,H)*.52;for(let n=0;n<=pingN;n++){const a=t-.9-n*PING;if(a<0||a>2.6)continue;const o=posSub(.9+n*PING);for(const[k,m]of[[0,1],[.045,.4],[.09,.2]]){const r=a*vel-k*H;if(r>0){x.strokeStyle=`rgba(90,255,165,${.6*m*Math.pow(1-a/2.6,1.3)})`;x.lineWidth=H*.0035;x.beginPath();x.arc(o.x+wS*.4,o.y,r,0,7);x.stroke()}}
  const lle=Math.hypot(b.x-o.x-wS*.4,b.y-o.y)/vel,j=a-lle;if(j>0&&j<1.3&&e<0){x.strokeStyle=`rgba(255,70,55,${1-j/1.3})`;x.lineWidth=H*.004;x.strokeRect(b.x-wB*(.54+j*.05),b.y-wB*(.3+j*.05),wB*(1.08+j*.1),wB*(.42+j*.1))}}x.restore();
 return{F}}
function ping(t){const o=posSub(t),r=caja.getBoundingClientRect(),vel=Math.hypot(W,H)*.52;for(const l of letras){const b=l.getBoundingClientRect(),d=Math.hypot(b.left+b.width/2-r.left-o.x-anS()*.4,b.top+b.height/2-r.top-o.y)/vel*1000;setTimeout(()=>{l.classList.remove('eco');void l.offsetWidth;l.classList.add('ya','eco')},d)}
 if(!baja)Audio2.suena('sonar')}
function medir(){W=caja.clientWidth;H=caja.clientHeight;const d=Math.min(devicePixelRatio||1,1.6),k=Math.min(1,960/Math.max(W,H));cf.width=Math.round(W*d);cf.height=Math.round(H*d);cm.width=Math.round(W*k);cm.height=Math.round(H*k)}
let lentos=0,antes=0;
function cuadro(now){if(!viva)return;requestAnimationFrame(cuadro);if(now-antes>32)lentos++;antes=now;if(lentos===50&&cm.width>420){cm.width=cm.width*.6|0;cm.height=cm.height*.6|0;lentos=0}
 const t=calma?6.6:(now-t0)/1000;if(t<0)return;const n=Math.floor((t-.9)/PING);if(n>pingN){pingN=n;if(!calma)ping(t)}
 D=baja?Math.min(1,(now-baja)/900)**2*.75:0;const e=dibuja(t);
 fondo(t,e.F,[0,D,1],[W/H*.2,.1])}
function fondo(t,F,C,L){if(!gl)return;gl.viewport(0,0,cm.width,cm.height);gl.uniform2f(u.R,cm.width,cm.height);gl.uniform1f(u.t,t);gl.uniform1f(u.A,W/H);gl.uniform3f(u.C,...C);gl.uniform2f(u.L,...L);gl.uniform3f(u.F,...F);gl.drawArrays(gl.TRIANGLES,0,3)}
function seguir(ev){if(!viva||baja)return;if(ev?.type==='keydown'&&(ev.metaKey||ev.ctrlKey||ev.altKey||ev.key==='Tab'))return;ev?.preventDefault();ev?.stopPropagation();Audio2.iniciar();setTimeout(()=>Audio2.suena('inmersion'),60);baja=performance.now();caja.classList.add('baja');
 setTimeout(()=>{caja.classList.add('va');$('sub').inert=false;activa=false;alFin()},calma?0:750);setTimeout(()=>{viva=false;caja.classList.remove('si');removeEventListener('keydown',seguir,true)},1400)}
let activa=false;
function iniciaGL(){if(gl)return;
 gl=cm.getContext('webgl2',{antialias:false});if(gl){const pr=gl.createProgram();for(const[ty,s]of[[gl.VERTEX_SHADER,`#version 300 es
void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0,1);}`],[gl.FRAGMENT_SHADER,FS]]){const o=gl.createShader(ty);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));gl.attachShader(pr,o)}gl.linkProgram(pr);if(gl.getProgramParameter(pr,gl.LINK_STATUS)){gl.useProgram(pr);for(const k of['R','L','t','A','F','C'])u[k]=gl.getUniformLocation(pr,k)}else gl=null}
}
function abrir(fin){alFin=fin;viva=activa=true;$('sub').inert=true;caja.classList.add('si');
 for(const[s,p]of[['.l1','SONAR'],['.l2','BREACH']])caja.querySelector(s).innerHTML=[...p].map(l=>`<span class="${calma?'ya':''}">${l}</span>`).join('');letras=[...caja.querySelectorAll('#logo span')];
 $('in-sig').textContent=matchMedia('(pointer:coarse)').matches?'Toca para continuar':'Presiona cualquier tecla';
 setTimeout(()=>caja.querySelector('.l3').classList.add('ya'),calma?0:2700);setTimeout(()=>$('in-sig').classList.add('ya'),calma?0:3000);
 iniciaGL();
 if(!gl)caja.style.background='linear-gradient(#0a1a28,#7a4326 33%,#0c5a66 34%,#021018)';
 medir();new ResizeObserver(()=>viva&&medir()).observe(caja);t0=performance.now()+150;addEventListener('keydown',seguir,true);caja.addEventListener('click',seguir);requestAnimationFrame(cuadro)}
// Toma de perfil del barco que se hunde. Se puede saltar tocando o con cualquier tecla.
function camara(i,texto){return new Promise(fin=>{const m=$('camara'),v=$('cam-v');viva=false;iniciaGL();v.prepend(cm,cf);$('cam-t').textContent=texto;m.hidden=false;W=1600;H=900;baja=0;
 const bw=v.clientWidth,bh=v.clientHeight,d=Math.min(devicePixelRatio||1,2);cf.width=Math.round(bw*d);cf.height=Math.round(bh*d);cm.width=Math.min(800,Math.round(bw*d));cm.height=Math.round(cm.width*bh/bw);
 const z=.5,ax=bw/bh*z,ox=W*.76/H-ax/2,ini=performance.now();let ya=false;const acaba=ev=>{if(ya||performance.now()-ini<350&&ev)return;ev?.preventDefault?.();ev?.stopPropagation?.();ya=true;m.classList.add('va');removeEventListener('keydown',acaba,true);m.onclick=null;setTimeout(()=>{m.hidden=true;m.classList.remove('va');cam=null;fin()},220)};
 m.onclick=acaba;addEventListener('keydown',acaba,true);
 const paso=now=>{if(ya&&!cam)return;const s=(now-ini)/1000;cam={i,e:calma?1.1:-.3+s*1.3,x:ox+(calma?0:Math.sin(s*23)*.006*Math.max(0,1-Math.abs(s-.45)*1.4)),y:.105,z};const T=20+s,r=dibuja(T);fondo(T,r.F,[cam.x,cam.y,z],[ox+ax*.16,.15]);if(s>3.1)acaba();requestAnimationFrame(paso)};requestAnimationFrame(paso)})}
return{abrir,camara,activa:()=>activa,seguir};
})();
