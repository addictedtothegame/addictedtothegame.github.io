(function(){
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],root=document.documentElement;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const es=()=>root.lang==='es';
const onLang=[];

$('#lang').addEventListener('click',()=>{
  root.lang=es()?'en':'es';
  try{localStorage.setItem('lang',root.lang)}catch(e){}
  onLang.forEach(f=>f());
});
if(!$('#pull'))return;   // privacy.html solo necesita el idioma

/* Portada */
const intro=$('#intro');
if(!calm&&getComputedStyle(intro).display!=='none')intro.play().catch(()=>{intro.poster='a/hero1.webp'});
const cinema=$('#cinema'),film=cinema.querySelector('video');
$$('[data-trailer]').forEach(b=>b.addEventListener('click',()=>{
  if(!film.src)film.src='a/trailer.mp4';
  cinema.showModal();film.currentTime=0;film.play().catch(()=>{});
}));
$('#cut').addEventListener('click',()=>cinema.close());
cinema.addEventListener('click',e=>{if(e.target===cinema)cinema.close()});
cinema.addEventListener('close',()=>film.pause());

/* Reloj: los siete minutos pasan con la página */
const clock=$('#clock'),steps=$$('.step');
let queued=false;
function tick(){
  queued=false;
  const h=innerHeight,line=h*(innerWidth<832?.72:.55);
  let now=steps[0];
  steps.forEach(s=>{if(s.getBoundingClientRect().top<line)now=s});
  steps.forEach(s=>s.classList.toggle('on',s===now));
  const day=steps[0].getBoundingClientRect(),from=$('#days').getBoundingClientRect();
  const k=Math.min(1,Math.max(0,-from.top/Math.max(1,(day.bottom-line)-from.top)));
  clock.style.setProperty('--turn',(k*360).toFixed(1)+'deg');
  clock.dataset.now=now.dataset.step;
}
addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(tick)}},{passive:true});
addEventListener('resize',tick);tick();

/* El ojo del vigilante */
const guard=$('#guard'),eye=$('.eye'),iris=$('#iris');
let gx=0,gy=0,tx=0,ty=0,seen=false,loop=0;
function stare(x,y){
  const r=eye.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
  const a=Math.atan2(y-cy,x-cx),d=Math.min(1,Math.hypot(x-cx,y-cy)/(innerWidth*.35));
  tx=Math.cos(a)*d*27;ty=Math.sin(a)*d*14;   // en % del iris
  if(seen&&!loop)loop=requestAnimationFrame(move);
}
function move(){
  gx+=(tx-gx)*.14;gy+=(ty-gy)*.14;
  iris.style.setProperty('--x',gx.toFixed(2)+'%');iris.style.setProperty('--y',gy.toFixed(2)+'%');
  loop=seen&&Math.abs(tx-gx)+Math.abs(ty-gy)>.05?requestAnimationFrame(move):0;
}
new IntersectionObserver(e=>{seen=e[0].isIntersecting}).observe(guard);
addEventListener('pointermove',e=>stare(e.clientX,e.clientY),{passive:true});
addEventListener('touchmove',e=>stare(e.touches[0].clientX,e.touches[0].clientY),{passive:true});

/* Capturas */
const screen_=$('#screen'),shot=$('#shot'),cams=$$('[data-shot]');
cams.forEach(b=>b.addEventListener('click',()=>{
  cams.forEach(c=>c.setAttribute('aria-pressed',c===b));
  const next=new Image();
  next.onload=()=>{shot.src=next.src;screen_.classList.remove('cut');void screen_.offsetWidth;screen_.classList.add('cut')};
  next.src='a/'+b.dataset.shot+'.webp';
}));

/* La tragaperras. Mismos dibujos, pesos y premios que en el juego. */
const WEIGHT=[15,8,7,6,5,4,3,2.5],TRIPLE=[20,30,40,50,80,120,200,500],BET=10,N=8;
const cv=$('#reels'),c=cv.getContext('2d'),strip=new Image(),pull=$('#pull'),say=$('#say'),lcd=$('#lcd'),machine=$('#machine'),lever=$('#lever');
const COLS=[[2,163],[233,395],[463,626]];          // dónde cae cada rodillo en el lienzo
let pos=[7,6,6],vel=[0,0,0],goal=[null,null,null],state='idle',turn=0,purse=100,debt=1000,result=[],anim=0,last=0;
const money=n=>n.toLocaleString(es()?'es-ES':'en-US',{useGrouping:'always'})+' $';
const snd={};
function play(n,v){try{(snd[n]=snd[n]||new Audio('a/'+n+'.mp3')).currentTime=0;snd[n].volume=v;snd[n].play().catch(()=>{})}catch(e){}}

/* Cada fila del lienzo es un trozo de cilindro: se ve medio rodillo, más apretado hacia los bordes */
function draw(){
  const H=cv.height,R=230,mid=236,sh=strip.naturalHeight/N,sw=strip.naturalWidth;
  c.fillStyle='#090302';c.fillRect(0,0,cv.width,H);
  if(!sh)return;
  COLS.forEach(([x0,x1],i)=>{
    for(let y=0;y<H;y+=2){
      const s=(y-mid)/R;if(Math.abs(s)>=1)continue;
      const a=Math.asin(s)/(Math.PI/4);              // 45 grados por dibujo
      let v=(pos[i]+.5+a)%N;if(v<0)v+=N;
      const sy=Math.min(v*sh,strip.naturalHeight-2),dh=Math.max(1,2/Math.sqrt(1-s*s)/R/(Math.PI/4)*sh);
      c.drawImage(strip,0,sy,sw,Math.min(dh,strip.naturalHeight-sy),x0,y,x1-x0,2);
    }
  });
  const g=c.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'rgba(12,3,1,.93)');g.addColorStop(.3,'rgba(40,16,4,.25)');g.addColorStop(.62,'rgba(255,214,140,.07)');g.addColorStop(.85,'rgba(40,16,4,.3)');g.addColorStop(1,'rgba(12,3,1,.8)');
  c.fillStyle=g;c.fillRect(0,0,cv.width,H);
}
function frame(t){
  const dt=Math.min(.04,(t-last)/1000||.016);last=t;let busy=false;
  for(let i=0;i<3;i++){
    if(goal[i]!==null){
      const d=goal[i]-pos[i];
      if(d>-.004){pos[i]=goal[i];goal[i]=null;vel[i]=0;pos[i]=((pos[i]%N)+N)%N;play('slot_reel_stop',.5);stopped(i)}
      else{pos[i]-=Math.min(-d,Math.max(1.2,Math.min(11,-d*9))*dt);busy=true}
    }else if(vel[i]){pos[i]-=vel[i]*dt;busy=true}
  }
  draw();
  anim=busy?requestAnimationFrame(frame):0;
}
const go=()=>{if(!anim){last=performance.now();anim=requestAnimationFrame(frame)}};
function roll(){let r=Math.random()*WEIGHT.reduce((a,b)=>a+b);for(let i=0;i<N;i++){r-=WEIGHT[i];if(r<0)return i}return 0}
function prize(r){
  if(r[0]===r[1]&&r[1]===r[2])return TRIPLE[r[0]];
  if(r[0]===0&&r[1]===0)return 6;
  if(r[0]===0)return 2;
  return r[0]===r[1]?1:0;
}
function wait(ms){return new Promise(r=>setTimeout(r,ms))}
async function swing(){
  for(const f of [1,3,4,4,3,2,1,0]){lever.style.backgroundPosition=f*20+'% 0';await wait(calm?0:42)}
}
const T={
  pull:()=>es()?'Tirar por '+money(BET):'Pull for '+money(BET),
  stop:()=>es()?'Parar':'Stop',
  broke:()=>es()?'Pedir otros 100 $':'Borrow another 100 $',
  next:()=>es()?'Seguir jugando':'Keep playing'
};
let message=()=>'',screenText=()=>(es()?'APUESTA ':'BET ')+money(BET);
function paint(){
  $('#purse').textContent=money(purse);$('#debt').textContent=money(debt);
  say.textContent=message();lcd.textContent=screenText();
  pull.textContent=state==='spin'||state==='wait'?T.stop():state==='broke'?T.broke():state==='paid'?T.next():T.pull();
}
function stopped(i){
  if(i<2)return;
  setTimeout(()=>{
    const m=prize(result),win=m*BET;purse+=win;
    if(win>0){play(m>=40?'slot_bigwin':'slot_win',.5);machine.classList.remove('win');void machine.offsetWidth;if(m>1)machine.classList.add('win')}
    else play('slot_lose',.4);
    if(purse>=debt){const d=debt;state='paid';message=()=>es()?'Deuda pagada: '+money(d)+'. La casa os felicita… y la próxima será siete veces mayor.':'Debt paid: '+money(d)+'. The house congratulates you… and the next one will be seven times bigger.';screenText=()=>es()?'DEUDA PAGADA':'DEBT PAID'}
    else if(purse<BET){state='broke';message=()=>es()?'Sin blanca. Has perdido el dinero de todos.':'Broke. You lost everyone’s money.';screenText=()=>es()?'SIN BLANCA':'BROKE'}
    else{state='idle';
      message=win>0?()=>(m===1?(es()?'Recuperas la apuesta.':'You get your bet back.'):(es()?'Ganas ':'You win ')+money(win)+'.'):()=>es()?'Nada. Otra, seguro que a la siguiente.':'Nothing. One more, the next one’s yours.';
      screenText=win>0?()=>(es()?'PREMIO ':'WIN ')+money(win):()=>(es()?'APUESTA ':'BET ')+money(BET)}
    paint();
  },320);
}
pull.addEventListener('click',()=>{
  if(state==='spin'){
    const i=turn++,sym=result[i],step=3+Math.floor(Math.random()*3);
    // se para en el dibujo que toca, unos pocos más allá de donde pulsas
    let g=Math.floor(pos[i])-step;while(((g%N)+N)%N!==sym)g--;
    vel[i]=0;goal[i]=g;if(turn===3){state='wait'}go();return;
  }
  if(state==='wait')return;
  if(state==='broke'){purse+=100;debt+=100;play('juke_coin',.5);state='idle';message=()=>es()?'La casa te presta otros 100 $. Ahora debes más.':'The house lends you another 100 $. Now you owe more.';screenText=()=>(es()?'APUESTA ':'BET ')+money(BET);paint();return}
  if(state==='paid'){purse-=debt;debt*=7;purse+=100;state='idle';message=()=>es()?'Creías que salías.':'You thought you were leaving.';screenText=()=>(es()?'APUESTA ':'BET ')+money(BET);paint();return}
  purse-=BET;turn=0;state='spin';machine.classList.remove('win');
  result=[roll(),roll(),roll()];
  if(prize(result)>0&&Math.random()<.45)result=[1+Math.floor(Math.random()*7),0,roll()];   // la casa también juega
  play('slot_lever',.5);swing();
  pos=pos.map(p=>p+N*40);vel=[13,14.5,16];go();
  message=()=>es()?'Para cada rodillo cuando quieras.':'Stop each reel whenever you like.';screenText=()=>'· · ·';paint();
});
strip.onload=draw;strip.src='a/rodillo.webp';
onLang.push(paint);paint();
})();
