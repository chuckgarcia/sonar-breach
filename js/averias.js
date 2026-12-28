'use strict';
// Daños de la consola según el casco perdido: 1 parpadeo y vidrio estrellado, 2 vapor y goteras, 3 inundación.
const Averias=(()=>{
const sub=document.getElementById('sub'),lz=document.getElementById('dano'),x=lz.getContext('2d');let niv=0,agua=0,gotas=[],antes=0;
function grieta(cx,cy,sem){let s=sem;const r=()=>(s=(s*16807)%2147483647)/2147483647,rayos=[];
 for(let i=0;i<7;i++){let a=i/7*6.28+r()*.8,X=cx,Y=cy;const p=[[X,Y]],n=2+(r()*4|0);for(let k=0;k<n;k++){a+=(r()-.5)*.6;const l=1.5+r()*5.5;X+=Math.cos(a)*l;Y+=Math.sin(a)*l;p.push([X,Y])}rayos.push(p)}
 let d='';for(const p of rayos)d+='M'+p.map(q=>q.map(v=>v.toFixed(1)).join(' ')).join('L');
 for(let k=1;k<3;k++)for(let i=0;i<7;i++)if(r()<.3){const a=rayos[i][k],b=rayos[(i+1)%7][k];if(a&&b)d+=`M${a.map(v=>v.toFixed(1)).join(' ')}L${b.map(v=>v.toFixed(1)).join(' ')}`}
 return`<svg class="grieta" viewBox="0 0 100 100" aria-hidden="true"><path d="${d}" stroke="#001015" stroke-opacity=".55" stroke-width=".7" transform="translate(.35 .4)"/><path d="${d}" stroke="#eafffb" stroke-opacity=".7" stroke-width=".32"/><circle cx="${cx}" cy="${cy}" r="1.5" fill="#eafffb" fill-opacity=".5" stroke="none"/></svg>`}
document.querySelector('#flota .bd').insertAdjacentHTML('beforeend',grieta(95,5,7));document.querySelector('#radar .bd').insertAdjacentHTML('beforeend',grieta(5,95,23));
function nivel(n){if(n===niv)return;if(n>niv){Audio2.suena('crujido');if(n>1)Audio2.suena('vapor')}niv=n;if(!n){agua=0;gotas=[];x.clearRect(0,0,lz.width,lz.height)}sub.dataset.dano=n}
function cuadro(now,calma){const dt=Math.min(.05,(now-antes)/1000);antes=now;if(niv<2)return;const W=lz.width,H=lz.height,t=calma?0:now/1000;x.clearRect(0,0,W,H);
 const tubo=document.querySelector('.tubo').getBoundingClientRect(),o=tubo.width?[tubo.left+tubo.width*.68,tubo.top+tubo.height*.6]:[W*.06,H*.02];
 if(!calma)for(let i=0;i<12;i++){const v=t/1.3+i/12,a=v%1;x.save();x.globalAlpha=Math.min(1,a*9)*(1-a)*.42*(.7+.3*Math.sin(t*2));x.translate(o[0]+a*90+Math.sin(i*9)*8*a,o[1]+a*46+Math.cos(i*5)*14*a);x.rotate(i+a);const r=9+a*46;x.filter='none';x.globalCompositeOperation='screen';x.drawImage(Mar.humo[4+(i&3)],-r,-r,2*r,2*r);x.restore()}
 if(!calma&&Math.random()<dt*(niv>2?16:6))gotas.push({x:Math.random()*W,y:Math.random()<.6?0:o[1],v:0});
 const alto=H*(niv>2?.075:.028);agua+=(alto-agua)*Math.min(1,dt*.35+(calma?1:0));const sup=X=>H-agua+Math.sin(X*.021+t*1.7)*2.4+Math.sin(X*.047-t*2.3)*1.4;
 x.strokeStyle='rgba(205,245,240,.65)';x.lineWidth=1.6;gotas=gotas.filter(g=>{g.v+=900*dt;g.y+=g.v*dt;x.beginPath();x.moveTo(g.x,g.y);x.lineTo(g.x,g.y-Math.min(16,g.v*.022));x.stroke();return g.y<sup(g.x)});
 x.beginPath();x.moveTo(0,H);for(let X=0;X<=W+10;X+=10)x.lineTo(X,sup(X));x.lineTo(W+10,H);const f=x.createLinearGradient(0,H-agua,0,H);f.addColorStop(0,'rgba(60,170,175,.34)');f.addColorStop(1,'rgba(4,54,70,.62)');x.fillStyle=f;x.fill();x.strokeStyle='rgba(215,255,250,.6)';x.lineWidth=1.5;x.beginPath();for(let X=0;X<=W+10;X+=10)x.lineTo(X,sup(X));x.stroke()}
function medir(){const w=sub.clientWidth,h=sub.clientHeight;if(lz.width!==w||lz.height!==h){lz.width=w;lz.height=h}}
return{nivel,cuadro,medir};
})();
