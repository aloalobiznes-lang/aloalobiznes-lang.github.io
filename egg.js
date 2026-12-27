// пасхалка: 10 быстрых нажатий по пустому фону
(()=>{
const css=`.egg{position:fixed;inset:0;z-index:50;pointer-events:none;overflow:hidden}
.egg .cat{position:absolute;left:50%;bottom:0;height:min(92vh,112vw);margin-left:calc(min(92vh,112vw)/-2.1);transform:translate(-90vw,100vh);filter:drop-shadow(0 12px 30px #000a);will-change:transform}
.egg .paw{position:absolute;left:50%;top:50%;width:min(24vh,34vw);margin:0 0 0 calc(min(24vh,34vw)/-2);transform:translateY(120vh);filter:drop-shadow(0 8px 14px #0009)}
.egg .mail{position:absolute;left:50%;top:50%;width:min(340px,82vw);aspect-ratio:7/5;transform:translate(-50%,-50%);border:0;padding:0;margin:0;cursor:pointer;pointer-events:auto;opacity:0;border-radius:14px;color:#fff;font:700 20px/1.4 system-ui;
 background:radial-gradient(#fff 2px,transparent 3px) 0 0/38px 38px,linear-gradient(140deg,#d62f3f,#8f1422);box-shadow:0 0 0 6px #fff,0 20px 60px #000b}
.egg .mail b{display:block;font-size:44px}
.egg .note{position:absolute;left:50%;top:50%;width:min(420px,90vw);max-height:86vh;overflow:auto;box-sizing:border-box;padding:28px 26px;border-radius:18px;background:#fffaf0;color:#3a2418;text-align:center;font:16px/1.6 Georgia,serif;pointer-events:auto;box-shadow:0 0 0 5px #d9a441,0 24px 70px #000c;animation:openCard .8s cubic-bezier(.2,.9,.3,1.2) both}
.egg .note h2{margin:0 0 12px;font-size:25px;color:#b3202a}
.egg .note button{margin-top:14px;padding:9px 22px;border:0;border-radius:99px;background:#b3202a!important;color:#fff!important;font:600 14px system-ui;cursor:pointer}
.egg.dim{background:#0008;pointer-events:auto}
@keyframes openCard{from{transform:translate(-50%,-50%) perspective(900px) rotateY(-100deg) scale(.6);opacity:0}to{transform:translate(-50%,-50%) perspective(900px) rotateY(0) scale(1);opacity:1}}`;
document.head.append(Object.assign(document.createElement('style'),{textContent:css}));
['kot.png','lapa.png'].forEach(u=>{new Image().src=u});
let taps=0,last=0,busy=false;
document.addEventListener('pointerdown',e=>{
  if(busy||e.target.closest('a,button,input,textarea,select,label,summary,dialog,nav,.card,.tile,.slide,.person,.player,header,footer,#userbox,#themes'))return;
  taps=e.timeStamp-last<450?taps+1:1;last=e.timeStamp;
  if(taps>=10){taps=0;show()}
});
const make=(tag,cls,props={})=>Object.assign(document.createElement(tag),{className:cls,...props});
const play=(el,frames,duration,easing='cubic-bezier(.45,0,.25,1)')=>el.animate(frames,{duration,easing,fill:'forwards'}).finished;
async function show(){
  busy=true;
  const root=make('div','egg'),cat=make('img','cat',{src:'kot.png',alt:''}),paw=make('img','paw',{src:'lapa.png',alt:''}),
    mail=make('button','mail',{type:'button',innerHTML:'<b>✉</b>Открытка для тебя<br><small>нажми</small>'});
  root.append(cat,mail,paw);document.body.append(root);
  const at=(x,y,r=0,s=1)=>({transform:`translate(${x},${y}) rotate(${r}deg) scale(${s})`});
  // ползёт из угла, переваливаясь
  await play(cat,[at('-90vw','90vh',30,.6),at('-60vw','48vh',16,.72),at('-44vw','40vh',23,.76),at('-24vw','18vh',6,.88),at('-12vw','14vh',13,.92),at('0px','4vh',-4,1.02),at('0px','6vh',0,1)],2600);
  await play(cat,[at('0px','6vh'),at('0px','9vh',-5),at('0px','4vh',3),at('0px','6vh')],900);
  // лапка лепит открытку
  await play(paw,[{transform:'translateY(80vh) scale(1) rotate(-20deg)'},{transform:'translateY(5vh) scale(1.9) rotate(-8deg)'}],500,'ease-out');
  await play(paw,[{transform:'translateY(5vh) scale(1.9) rotate(-8deg)'},{transform:'translateY(2vh) scale(1) rotate(4deg)'}],170,'cubic-bezier(.6,0,1,1)');
  mail.style.opacity=1;
  play(mail,[{transform:'translate(-50%,-50%) scale(1.18,.82) rotate(-3deg)'},{transform:'translate(-50%,-50%) scale(.95,1.06) rotate(-3deg)'},{transform:'translate(-50%,-50%) scale(1) rotate(-3deg)'}],420,'ease-out');
  play(root,[{transform:'translate(0,0)'},{transform:'translate(6px,9px)'},{transform:'translate(-5px,-4px)'},{transform:'translate(0,0)'}],280);
  await new Promise(r=>setTimeout(r,550));
  await play(paw,[{transform:'translateY(2vh) scale(1) rotate(4deg)'},{transform:'translateY(90vh) scale(1.2) rotate(18deg)'}],700);
  // уползает обратно
  await play(cat,[at('0px','6vh'),at('-10vw','12vh',-11,.94),at('-24vw','20vh',-3,.88),at('-42vw','38vh',-18,.78),at('-90vw','95vh',-30,.6)],2000);
  cat.remove();paw.remove();
  mail.onclick=()=>{
    mail.remove();root.classList.add('dim');
    const note=make('div','note',{innerHTML:'<h2>AytacOnan2, с твоим днём! 🎉</h2><p>Неважно, день рождения сегодня или самый обычный вторник: кот решил, что ты заслуживаешь праздника прямо сейчас.</p><p>Пусть этот день принесёт хорошее настроение, верных друзей рядом и что-нибудь приятное, чего не ждёшь. Пусть задуманное получается, а если не с первого раза, то со второго.</p><p>Оставайся собой. Мы рады, что ты есть!</p><p>С теплом, кот и команда Tiraspol RP 🐾</p>'});
    note.append(make('button','',{type:'button',textContent:'Закрыть',onclick:()=>{root.remove();busy=false}}));
    root.append(note);
  };
}
})();
