// пасхалка: 10 быстрых нажатий по пустому фону
(()=>{
const css=`.egg{position:fixed;inset:0;z-index:60;overflow:hidden;pointer-events:none}
.egg .man{position:absolute;bottom:-4vh;left:50%;height:min(88vh,120vw);aspect-ratio:292/375;margin-left:calc(min(88vh,120vw)*-.389);transform:translateY(115%);will-change:transform}
.egg .man img{position:absolute;inset:0;width:100%;height:100%;filter:drop-shadow(0 10px 18px #0009)}
.egg .l{transform-origin:22% 30%;z-index:2}.egg .r{transform-origin:77% 30%;z-index:2}
.egg .flag{position:absolute;width:64px;height:42px;border-radius:4px;background:linear-gradient(#fff 33.3%,#0039a6 33.3% 66.6%,#d52b1e 66.6%);box-shadow:0 4px 14px #0008;opacity:0}
.egg .flag:before{content:"";position:absolute;left:-4px;top:-2px;width:4px;height:70px;border-radius:4px;background:#b9925a}
.egg .say{position:absolute;left:50%;top:5vh;padding:14px 26px;border-radius:22px;background:#fff;color:#14161c;font:800 clamp(22px,5vw,38px) system-ui;white-space:nowrap;transform:translateX(-50%) scale(0);box-shadow:0 12px 40px #000a}
.egg .say:after{content:"";position:absolute;left:50%;top:100%;margin-left:-12px;border:12px solid transparent;border-top-color:#fff}
.egg .glob{position:absolute;left:50%;top:30vh;width:30px;height:26px;margin-left:-15px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#dcecf4cc 40%,#b9d2de88);opacity:0}
.spit{position:fixed;inset:0;z-index:59;pointer-events:none;width:100%;height:100%;transition:opacity 5s}`;
document.head.append(Object.assign(document.createElement('style'),{textContent:css}));
const files=['man_body.png','man_l.png','man_r.png'];
let taps=0,last=0,busy=false;
document.addEventListener('pointerdown',e=>{
  if(busy||e.target.closest('a,button,input,textarea,select,label,summary,dialog,nav,.card,.tile,.slide,.person,.player,header,footer,#userbox,#themes'))return;
  taps=e.timeStamp-last<450?taps+1:1;last=e.timeStamp;
  if(taps>=10){taps=0;show().catch(console.error)}
});
const make=(tag,cls,props={})=>Object.assign(document.createElement(tag),{className:cls,...props});
const play=(el,frames,duration,opts={})=>el.animate(frames,{duration,easing:'cubic-bezier(.45,0,.25,1)',fill:'forwards',...opts}).finished;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const Y=(y,r=0,s=1)=>({transform:`translateY(${y}) rotate(${r}deg) scale(${s})`}), R=a=>({transform:`rotate(${a}deg)`});

// слюна: капля-клякса и медленные потёки, остаются до обновления страницы
function splat(){
  const W=innerWidth,H=innerHeight,cx=W/2,cy=H*.38,u=Math.min(W,H)/100;
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('class','spit');svg.setAttribute('aria-hidden','true');
  const add=(tag,attrs)=>{const n=document.createElementNS(ns,tag);for(const k in attrs)n.setAttribute(k,attrs[k]);svg.append(n);return n};
  const look={fill:'#d9eef7','fill-opacity':.42,stroke:'#fff','stroke-opacity':.55,'stroke-width':1.2};
  let d='';for(let i=0;i<=28;i++){const a=i/28*Math.PI*2,r=u*(11+(i%2?Math.random()*9:Math.random()*2));d+=(i?' L':'M')+(cx+Math.cos(a)*r)+' '+(cy+Math.sin(a)*r*.82)}
  add('path',{d:d+'Z',...look,'stroke-linejoin':'round'});
  for(let i=0;i<22;i++){const a=Math.random()*6.28,r=u*(19+Math.random()*16);add('circle',{cx:cx+Math.cos(a)*r,cy:cy+Math.sin(a)*r,r:u*(.4+Math.random()*1.3),...look})}
  add('ellipse',{cx:cx-u*4,cy:cy-u*4,rx:u*4,ry:u*2,fill:'#fff','fill-opacity':.5});
  document.body.append(svg);
  [-7,-2,4,8].forEach((dx,i)=>{const x=cx+dx*u,y=cy+u*6,len=u*(18+i%3*12+Math.random()*10);
    const line=add('path',{d:`M${x} ${y}q${u} ${len/3} 0 ${len*.6}t${u*.4} ${len*.4}`,fill:'none',stroke:'#d9eef7','stroke-opacity':.4,'stroke-width':u*(1+i%2*.7),'stroke-linecap':'round'});
    const drop=add('circle',{r:u*(.9+i%2*.5),...look});const total=line.getTotalLength(),t0=performance.now(),T=7000+i*1800;
    line.style.strokeDasharray=total;
    const step=now=>{const k=1-(1-Math.min(1,(now-t0)/T))**2,p=line.getPointAtLength(total*k);line.style.strokeDashoffset=total*(1-k);drop.setAttribute('cx',p.x);drop.setAttribute('cy',p.y);if(k<1)requestAnimationFrame(step)};
    requestAnimationFrame(step)});
  return svg;
}

async function show(){
  busy=true;
  await Promise.all(files.map(src=>Object.assign(new Image(),{src}).decode().catch(()=>{})));
  const root=make('div','egg'),man=make('div','man'),say=make('div','say',{textContent:'Слава России!'}),glob=make('div','glob');
  const [body,l,r]=files.map((src,i)=>make('img',['b','l','r'][i],{src,alt:''}));man.append(body,l,r);root.append(man,say,glob);document.body.append(root);
  const arms=(a,b,ms,o)=>Promise.all([play(l,[R(a[0]),R(a[1])],ms,o),play(r,[R(b[0]),R(b[1])],ms,o)]);
  // 1. выкарабкивается снизу: рывок, соскальзывает, ещё рывок
  arms([0,165],[0,-165],500);
  await play(man,[Y('115%'),Y('82%',-3)],700);await wait(350);
  await play(man,[Y('82%',-3),Y('52%',5)],550);await play(man,[Y('52%',5),Y('66%',-2)],300);
  await play(man,[Y('66%',-2),Y('30%',-6),Y('20%',5),Y('0%')],1300);
  // 2. хватает сайт и трясёт
  await arms([165,112],[-165,-112],420,{easing:'cubic-bezier(.3,1.6,.5,1)'});
  const page=[...document.querySelectorAll('main,#topbar,#brand,#userbox,#garland')];
  const quake=[0,-26,24,-22,26,-18,20,0].map((x,i)=>({translate:`${x}px ${i%2*10}px`,rotate:`${x/20}deg`}));
  page.forEach(p=>p.animate(quake,{duration:520,iterations:7}));
  play(man,[Y('0%'),Y('1%',-5),Y('0%',5),Y('0%')],520,{iterations:7});
  const flags=Array.from({length:14},(_,i)=>{const f=make('div','flag');f.style.left=(3+i%7*14)+'%';f.style.top=(i<7?12:62)+i%3*7+'%';root.prepend(f);
    f.animate([{opacity:0,transform:'translateY(60px) scale(0)'},{opacity:1,transform:'translateY(-50px) scale(1.2) rotate(-14deg)'},{opacity:1,transform:'translateY(20px) scale(.95) rotate(12deg)'},{opacity:1,transform:'translateY(-30px) rotate(-8deg)'}],{duration:700,delay:600+i*140,iterations:Infinity,direction:'alternate',fill:'backwards'});return f});
  await wait(3700);
  // 3. говорит
  await arms([112,12],[-112,-12],450);
  await play(say,[{transform:'translateX(-50%) scale(0)'},{transform:'translateX(-50%) scale(1)'}],380,{easing:'cubic-bezier(.3,1.7,.5,1)'});
  if(window.speechSynthesis){const v=new SpeechSynthesisUtterance('Слава России!');v.lang='ru-RU';v.pitch=.8;speechSynthesis.speak(v)}
  play(man,[Y('0%'),Y('-2%'),Y('0%')],500,{iterations:2});await wait(1500);
  await play(say,[{transform:'translateX(-50%) scale(1)'},{transform:'translateX(-50%) scale(0)'}],250);
  // 4. замах и плевок
  await play(man,[Y('0%'),Y('-3%',0,.9)],550);
  await play(man,[Y('-3%',0,.9),Y('6%',0,1.22)],160,{easing:'ease-in'});
  await play(glob,[{opacity:1,transform:'translateY(0) scale(.4)'},{opacity:1,transform:'translateY(8vh) scale(7)'}],260,{easing:'ease-in'});
  glob.remove();const spit=splat();
  page.forEach(p=>p.animate([{translate:'0 0'},{translate:'0 14px'},{translate:'0 -6px'},{translate:'0 0'}],{duration:260}));
  await play(man,[Y('6%',0,1.22),Y('0%')],500);await wait(700);
  // 5. уходит, флаги исчезают, слюна остаётся еле заметной
  flags.forEach(f=>f.animate([{opacity:1},{opacity:0}],{duration:600,fill:'forwards',composite:'replace'}));
  await play(man,[Y('0%'),Y('-3%',-4),Y('120%',14)],1200);
  root.remove();setTimeout(()=>{spit.style.opacity=.28},3000);
}
})();
