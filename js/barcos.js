'use strict';
// Barcos vistos desde arriba. Cada uno se pinta dos veces, en color y en altura, y de la altura
// salen la luz, el relieve y las sombras. Medidas en casillas; la proa apunta a la derecha.
const dibujarBarco=(()=>{
const E=128,ALTO=.62,hechos={}; // píxeles por casilla; altura (en casillas) del blanco puro
const lienzo=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function esculpir(i,l,v){
 const W=l*E,H=E,cc=lienzo(W,H),ch=lienzo(W,H),c=cc.getContext('2d',{willReadFrequently:true}),a=ch.getContext('2d',{willReadFrequently:true});
 for(const g of[c,a]){g.scale(E,E);g.lineJoin='round'}
 const tono=h=>{const q=Math.round(Math.min(1,h/ALTO)*255);return`rgb(${q},${q},${q})`};
 const pol=(p,col,h)=>{for(const[g,f]of[[c,col],[a,h==null?null:tono(h)]]){if(!f)continue;g.beginPath();p.forEach(([x,y],k)=>k?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=f;g.fill()}};
 const caja=(x,y,w,h,col,z)=>pol([[x,y-h/2],[x+w,y-h/2],[x+w,y+h/2],[x,y+h/2]],col,z);
 const bisel=(x,y,w,h,col,z,q=.04)=>pol([[x+q,y-h/2],[x+w-q,y-h/2],[x+w,y-h/2+q],[x+w,y+h/2-q],[x+w-q,y+h/2],[x+q,y+h/2],[x,y+h/2-q],[x,y-h/2+q]],col,z);
 const raya=(x1,y1,x2,y2,g,col,z,d=[])=>{for(const[q,f]of[[c,col],[a,z==null?null:tono(z)]]){if(!f)continue;q.strokeStyle=f;q.lineWidth=g;q.setLineDash(d);q.beginPath();q.moveTo(x1,y1);q.lineTo(x2,y2);q.stroke();q.setLineDash([])}};
 // casco a partir de su media manga en cada punto
 const casco=(x0,x1,w,popa,proa,col,z,k=1)=>{const s=[],n=70;for(let j=0;j<=n;j++){const u=j/n,t=u<popa?.7+.3*Math.sin(u/popa*1.571):u>proa?Math.max(0,1-Math.pow((u-proa)/(1-proa),2.1)):1;s.push([x0+(x1-x0)*u,w*t*k])}
  pol([...s.map(([x,m])=>[x,.5-m]),...s.reverse().map(([x,m])=>[x,.5+m])],col,z)};
 // torreta en cuña con cañones largos
 const torre=(x,d,s,n,z,col='#8d989d')=>{for(let k=0;k<n;k++){const y=.5+(k-(n-1)/2)*.062*s;raya(x+d*.1*s,y,x+d*.52*s,y,.026*s,'#59646a',z+.05)}
  const p=(px,py)=>[x+d*px*s,.5+py*s];pol([p(-.17,-.1),p(-.1,-.135),p(.06,-.13),p(.17,-.075),p(.17,.075),p(.06,.13),p(-.1,.135),p(-.17,.1)],col,z+.09);pol([p(-.12,-.08),p(.05,-.09),p(.05,.09),p(-.12,.08)],'#a3adb1',z+.105)};
 const chimenea=(x,z)=>{bisel(x,.5,.24,.15,'#76828a',z,.03);for(const q of[.045,.095,.145,.195])raya(x+q,.45,x+q,.55,.022,'#2b3236',z-.03)};
 const mastil=(x,z)=>{raya(x,.36,x,.64,.022,'#cfd6d8',z);raya(x-.06,.5,x+.1,.5,.03,'#cfd6d8',z)};
 const ventanas=(x,y1,y2)=>raya(x,y1,x,y2,.028,'#1c2b33');
 const jet=(x,y,g)=>{const r=(px,py)=>{const C=Math.cos(g),S=Math.sin(g);return[x+px*C-py*S,y+px*S+py*C]};
  pol([r(.05,0),r(-.05,-.095),r(-.085,-.095),r(-.06,0),r(-.085,.095),r(-.05,.095)],'#b9c2c5',.27);pol([r(.13,0),r(.05,-.018),r(-.1,-.022),r(-.135,-.055),r(-.14,.055),r(-.1,.022),r(.05,.018)],'#d3dadc',.3);raya(...r(.04,0),...r(.075,0),.018,'#26404d')};
 if(i===0){ // portaaviones: cubierta de vuelo en voladizo
  casco(.12,4.92,.33,.05,.8,'#5a666c',.12);
  pol([[.1,.2],[1.0,.13],[2.9,.1],[3.5,.2],[4.55,.27],[4.72,.36],[4.72,.66],[4.5,.75],[3.7,.86],[1.2,.87],[.35,.8],[.1,.76]],'#50585b',.22);
  c.globalCompositeOperation='source-atop';for(const x of[.7,1.3,1.9,2.5,3.1,3.7,4.3])raya(x,.05,x,.95,.008,'#444b4e');c.globalCompositeOperation='source-over';
  raya(.2,.62,3.35,.2,.022,'#e6e4d6');raya(.22,.36,2.95,.14,.012,'#d9d7c8');raya(.22,.5,3.3,.31,.012,'#d9d7c8',null,[.12,.08]);
  raya(3.0,.62,4.66,.6,.016,'#bfc3bd');raya(3.0,.44,4.66,.45,.016,'#bfc3bd');raya(.7,.5,.72,.62,.012,'#1f2426');raya(.95,.46,.97,.58,.012,'#1f2426');
  for(const x of[1.35,3.35]){c.strokeStyle='#8b9294';c.lineWidth=.012;c.strokeRect(x,.66,.36,.18)}
  bisel(2.25,.785,.78,.13,'#8a959a',.38);bisel(2.4,.785,.44,.11,'#9ba5a9',.48);ventanas(2.86,.74,.83);bisel(2.5,.785,.16,.07,'#5d686d',.55,.02);raya(2.72,.72,2.72,.85,.022,'#d5dbdc',.6);
  jet(3.95,.76,-1.2);jet(4.18,.72,-1.2);jet(3.62,.79,-1.2);jet(1.98,.77,-1.4);jet(1.05,.77,-1.3);jet(4.0,.5,0);jet(.55,.72,-.9)}
 if(i===1){ // acorazado: cubierta de teca y tres torres
  casco(.06,3.95,.345,.1,.5,'#59656b',.12);casco(.12,3.86,.345,.1,.5,'#a18c69',.16,.86);
  c.save();c.globalAlpha=.35;c.globalCompositeOperation='source-atop';for(let y=.2;y<.82;y+=.026)raya(.2,y,3.3,y,.006,'#6e5d42');c.restore();
  bisel(1.22,.5,1.22,.4,'#828d92',.26);for(const y of[.27,.73])for(const x of[1.3,1.62,1.94]){caja(x,y,.17,.085,'#929ca0',.3);raya(x+.12,y,x+.27,y,.018,'#59646a',.29)}
  bisel(1.36,.5,.92,.27,'#929da1',.36);chimenea(1.45,.5);bisel(1.86,.5,.36,.22,'#9ea8ac',.48);ventanas(2.17,.42,.58);bisel(1.93,.5,.17,.14,'#aab3b6',.56);mastil(1.76,.6);
  torre(.76,-1,1,3,.2);torre(3.12,1,.95,3,.18);torre(2.66,1,1,3,.27);raya(3.5,.5,3.78,.5,.014,'#4b4436',.18)}
 if(i===2){ // crucero: lanzadores verticales y plataforma de popa
  casco(.07,2.95,.28,.1,.5,'#56636a',.11);casco(.12,2.88,.28,.1,.5,'#6f7b80',.15,.88);
  c.strokeStyle='#d4d8d2';c.lineWidth=.014;c.strokeRect(.2,.34,.42,.32);raya(.2,.34,.62,.66,.01,'#d4d8d2');raya(.2,.66,.62,.34,.01,'#d4d8d2');
  bisel(.72,.5,1.15,.36,'#818c91',.25);bisel(.78,.5,.34,.28,'#8f999d',.33);chimenea(1.08,.42);bisel(1.32,.5,.48,.28,'#9aa4a8',.42);ventanas(1.77,.4,.6);bisel(1.4,.5,.2,.18,'#a8b1b4',.5);mastil(1.44,.58);
  caja(1.97,.5,.28,.24,'#4c565a',.17);for(let x=0;x<4;x++)for(let y=0;y<4;y++)caja(1.985+x*.066,.413+y*.058,.046,.042,'#30383b',.175);
  torre(2.42,1,.72,1,.17)}
 if(i===3){ // submarino: casco redondo a ras de agua
  pol([[.2,.27],[.36,.27],[.44,.5],[.36,.73],[.2,.73]],'#1d2427',.07);casco(.08,2.94,.2,.34,.8,'#2c363a',.1);
  raya(.6,.5,2.7,.5,.1,'#343f43',.13);for(const x of[.85,1.15,2.15,2.42])caja(x,.5,.13,.075,'#20282b',.14);
  pol([[1.66,.25],[1.8,.25],[1.82,.75],[1.68,.75]],'#262f33',.3);bisel(1.42,.5,.56,.14,'#39454a',.4,.06);caja(1.72,.5,.14,.07,'#1a2124',.38);raya(1.56,.5,1.66,.5,.03,'#75838a',.5);raya(.14,.5,.36,.5,.05,'#39454a',.26)}
 if(i===4){ // destructor
  casco(.07,1.95,.215,.12,.48,'#56636a',.11);casco(.11,1.89,.215,.12,.48,'#707c81',.15,.87);
  caja(.2,.5,.2,.22,'#59656a',.19);for(const y of[.45,.5,.55])raya(.2,y,.4,y,.02,'#3a4448',.21);
  bisel(.5,.5,.68,.27,'#828d92',.24);chimenea(.58,.4);bisel(.88,.5,.28,.23,'#9aa4a8',.38);ventanas(1.13,.42,.58);bisel(.93,.5,.12,.13,'#a8b1b4',.46);mastil(.84,.52);torre(1.36,1,.62,1,.17)}
 /* ---- luz ---- */
 const C=c.getImageData(0,0,W,H),A=a.getImageData(0,0,W,H).data,D=C.data,h=new Float32Array(W*H),s=new Float32Array(W*H);
 for(let x=0;x<W;x++){let y0=H,y1=0;for(let y=0;y<H;y++)if(D[(y*W+x)*4+3]>120){y0=Math.min(y0,y);y1=y}const m=(y0+y1)/2,r=(y1-y0)/2+.5,comba=i===3?.15:.025;
  for(let y=0;y<H;y++){const k=y*W+x;if(D[k*4+3]>8)h[k]=(A[k*4]/255*ALTO+(y0<H?comba*Math.sqrt(Math.max(0,1-((y-m)/r)**2)):0))*E}}
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let t=0,n=0;for(let b=-1;b<2;b++)for(let q=-1;q<2;q++){const X=x+q,Y=y+b;if(X<0||Y<0||X>=W||Y>=H)continue;const p=q||b?1:3;t+=h[Y*W+X]*p;n+=p}s[y*W+x]=t/n}
 const Lx=v?-.6:-.45,Ly=v?.45:-.6,Lz=.72,m2=Math.hypot(Lx,Ly),dx=Lx/m2,dy=Ly/m2,sube=Lz/m2,al=(x,y)=>x<0||y<0||x>=W||y>=H?0:s[(y|0)*W+(x|0)];
 let sem=i*97+5;const az=()=>(sem=(sem*16807)%2147483647)/2147483647,mancha=Array.from({length:16},()=>[az()*W,az()*H,12+az()*38,az()-.5]);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=y*W+x,o=k*4;if(!D[o+3])continue;const z=s[k];
  const gx=(al(x+1,y)-al(x-1,y))*.5,gy=(al(x,y+1)-al(x,y-1))*.5,n=1/Math.hypot(gx*.75,gy*.75,1),dif=Math.max(0,(-gx*.75*Lx-gy*.75*Ly+Lz)*n);
  let som=0;for(let t=2;t<52;t+=1.7){const q=al(x+dx*t,y+dy*t)-(z+t*sube);if(q>0){som=Math.max(som,Math.min(1,q/2.5));if(som===1)break}}
  let oc=0;for(const[q,b]of[[7,0],[-7,0],[0,7],[0,-7],[5,5],[-5,5],[5,-5],[-5,-5]])oc+=Math.max(0,Math.min(22,al(x+q,y+b)-z));
  let sucio=0;for(const[mx,my,r,f]of mancha){const d=Math.hypot((x-mx)*.45,y-my)/r;if(d<1)sucio+=f*(1-d)*.2}
  const br=Math.pow(Math.max(0,(-gx*.75*Lx-gy*.75*Ly+Lz+1)*n/Math.hypot(Lx,Ly,Lz+1)),i===3?26:46)*(i===3?.3:.13)*(1-som);
  const lz=(.36+.86*dif*(1-som*.78))*(1-Math.min(.45,oc/330))+(az()-.5)*.055+sucio;
  D[o]=Math.min(255,D[o]*lz*1.03+br*255);D[o+1]=Math.min(255,D[o+1]*lz+br*250);D[o+2]=Math.min(255,D[o+2]*(lz*.97+.03)+br*235)}
 c.putImageData(C,0,0);return cc}
return(g,s)=>{const k=s.i*2+(s.v?1:0),img=hechos[k]||(hechos[k]=esculpir(s.i,s.l,s.v));g.save();g.translate(s.x+(s.v?1:0),s.y);if(s.v)g.rotate(Math.PI/2);g.imageSmoothingQuality='high';g.drawImage(img,0,0,s.l,1);g.restore()};
})();
