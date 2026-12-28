'use strict';
// Sonido sintetizado con WebAudio: no usa archivos.
const Audio2=(()=>{
let ac,fx,amb,rev,nb,sonar;const vol={fx:.8,amb:.5};
function iniciar(){
 if(!ac){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
  try{ac=new C()}catch{return}
  const lim=ac.createDynamicsCompressor();lim.connect(ac.destination);fx=ac.createGain();amb=ac.createGain();fx.connect(lim);amb.connect(lim);
  nb=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const ir=ac.createBuffer(2,ac.sampleRate*2.2,ac.sampleRate);for(let k=0;k<2;k++){const q=ir.getChannelData(k);for(let i=0;i<q.length;i++)q[i]=(Math.random()*2-1)*Math.pow(1-i/q.length,3.2)}
  rev=ac.createConvolver();rev.buffer=ir;const rg=ac.createGain();rg.gain.value=.55;rev.connect(rg);rg.connect(fx);
  sonar=ac.createGain();sonar.connect(amb);const sr=ac.createConvolver();sr.buffer=ir;sonar.connect(sr);sr.connect(amb);
  ambiente();ajustar()}
 if(ac.state==='suspended')ac.resume().catch(()=>{});
}
function ajustar(v){Object.assign(vol,v);if(ac){fx.gain.value=vol.fx;amb.gain.value=vol.amb}}
function ambiente(){ // motor, agua contra el casco y crujidos
 for(const[f,g]of[[46,.10],[69.4,.045],[92.5,.02]]){const o=ac.createOscillator(),a=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain();o.type='triangle';o.frequency.value=f;a.gain.value=g;l.frequency.value=.13+f/900;lg.gain.value=g*.4;l.connect(lg);lg.connect(a.gain);o.connect(a);a.connect(amb);o.start();l.start()}
 const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain();s.buffer=nb;s.loop=true;f.type='lowpass';f.frequency.value=260;g.gain.value=.10;l.frequency.value=.09;lg.gain.value=110;l.connect(lg);lg.connect(f.frequency);s.connect(f);f.connect(g);g.connect(amb);s.start();l.start();
 setInterval(()=>{if(ac.state==='running'&&Math.random()<.4)crujido(amb,.05)},9000);
}
function tono(f,d,v,o={}){const t=ac.currentTime+(o.en||0),s=ac.createOscillator(),g=ac.createGain();s.type=o.tipo||'sine';s.frequency.setValueAtTime(f,t);if(o.a)s.frequency.exponentialRampToValueAtTime(o.a,t+d);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+(o.sube||.006));g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(g);g.connect(o.bus||fx);if(o.eco)g.connect(rev);s.start(t);s.stop(t+d+.05)}
function ruido(d,v,f1,o={}){const t=ac.currentTime+(o.en||0),s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nb;s.loop=true;f.type=o.tipo||'lowpass';f.Q.value=o.q||.7;f.frequency.setValueAtTime(f1,t);if(o.a)f.frequency.exponentialRampToValueAtTime(o.a,t+d);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+(o.sube||.008));g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f);f.connect(g);g.connect(o.bus||fx);if(o.eco)g.connect(rev);s.start(t,Math.random());s.stop(t+d+.05)}
const crujido=(bus,v)=>{const b=90+Math.random()*60;tono(b,1.3,v,{tipo:'sawtooth',a:b*.62,sube:.4,bus});tono(b*2.76,1,v*.35,{a:b*1.9,sube:.3,bus})};
const S={
 clic(){ruido(.03,.22,3200,{tipo:'bandpass'});tono(170,.05,.16,{a:90})},
 mueve(){tono(1250,.035,.05,{tipo:'square'})},
 fija(){tono(980,.07,.11,{tipo:'square'});tono(1470,.11,.11,{tipo:'square',en:.08})},
 error(){tono(190,.16,.13,{tipo:'square'});tono(150,.2,.13,{tipo:'square',en:.13})},
 coloca(){ruido(.14,.25,700);tono(120,.18,.3,{a:60})},
 torpedo(){ruido(.28,.7,1500,{a:260});tono(130,.35,.5,{a:42});ruido(1.15,.32,500,{tipo:'bandpass',a:1900,en:.08,sube:.15,eco:1});for(let i=0;i<9;i++)tono(300+Math.random()*500,.09,.05,{a:900+Math.random()*500,en:.1+i*.09})},
 silbido(){tono(1500,.85,.09,{a:330,sube:.2,eco:1});ruido(.85,.05,2600,{tipo:'bandpass',a:700,q:4,sube:.4})},
 agua(l=1){ruido(.55,.5*l,1100,{a:320,eco:1});ruido(.9,.24*l,3800,{tipo:'highpass',en:.05,sube:.07});tono(150,.3,.22*l,{a:52});for(let i=0;i<5;i++)tono(500+Math.random()*700,.06,.045*l,{en:.35+i*.09,a:1300})},
 explosion(l=1){ruido(1.3,.95*l,1300,{a:70,eco:1});tono(105,.8,.85*l,{a:27});ruido(.13,.5*l,5000,{tipo:'highpass'});for(let i=0;i<4;i++)ruido(.07,.13*l,2600,{tipo:'bandpass',q:5,en:.35+Math.random()*.6})},
 hundido(){S.explosion(1);setTimeout(()=>{if(!ac)return;ruido(1.6,.5,700,{a:60,eco:1});crujido(rev,.3)},420);setTimeout(()=>{if(!ac)return;crujido(rev,.24);for(let i=0;i<16;i++)tono(200+Math.random()*420,.11,.07,{a:800+Math.random()*400,en:i*.09})},1000)},
 alarma(){for(let i=0;i<3;i++)tono(330,.42,.15,{tipo:'sawtooth',a:590,sube:.04,en:i*.48})},
 sonar(){tono(1180,1.1,.10,{bus:sonar,a:1165,sube:.012})},
 inmersion(){S.sonar();tono(1180,1.4,.16,{a:1160,eco:1});ruido(1.5,.55,900,{a:140,sube:.25,eco:1});for(let i=0;i<22;i++)tono(220+Math.random()*500,.1,.05,{a:900+Math.random()*500,en:.15+i*.05});crujido(rev,.12)},
 crujido(){crujido(rev,.3);ruido(.25,.4,2600,{tipo:'bandpass',q:3})},
 vapor(){ruido(1.8,.22,4200,{tipo:'highpass',sube:.12})},
 avion(){tono(105,1.5,.2,{tipo:'sawtooth',a:150,sube:.5,eco:1});tono(158,1.5,.1,{tipo:'sawtooth',a:215,sube:.5});ruido(1.5,.12,900,{tipo:'bandpass',sube:.6})},
 pulso(){tono(760,1.3,.22,{a:740,eco:1});tono(1520,.7,.08,{eco:1})},
 escudo(){tono(260,.5,.16,{tipo:'triangle',a:780,eco:1});tono(390,.5,.1,{tipo:'triangle',a:1170,en:.08})},
 intercepta(){ruido(.16,.5,3000,{tipo:'bandpass'});ruido(.7,.35,1500,{a:200,en:.05,eco:1});tono(1400,.4,.12,{tipo:'square',a:300})},
 motor(){tono(58,1,.4,{tipo:'sawtooth',a:92,sube:.2});ruido(1,.2,420,{sube:.3})},
 tic(){tono(1000,.04,.09,{tipo:'square'})},
 victoria(){[392,523,659,784,1047].forEach((f,i)=>{tono(f,i===4?1.3:.3,.17,{tipo:'triangle',en:i*.17,eco:1});tono(f/2,i===4?1.3:.3,.09,{tipo:'sawtooth',en:i*.17})})},
 derrota(){[330,311,262,196].forEach((f,i)=>tono(f,i===3?1.7:.5,.17,{tipo:'triangle',en:i*.38,eco:1}));setTimeout(()=>ac&&crujido(rev,.25),1500)},
};
document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume().catch(()=>{})});
return{iniciar,ajustar,suena(n,...a){if(ac&&ac.state==='running'&&(vol.fx>0||n==='sonar'))try{S[n](...a)}catch(e){console.warn(e)}},nombres:Object.keys(S)};
})();
