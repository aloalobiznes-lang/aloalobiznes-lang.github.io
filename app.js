const db=supabase.createClient(URL_DB,KEY), app=document.getElementById('app');
const ROLES={user:['Игрок',10],helper:['Хелпер',20],moder:['Модератор',40],admin:['Админ',60],lead:['Руководство',80],owner:['Владелец',100]};
let me=null, rank=0;
const el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k.filter(Boolean));return e};
const card=(...k)=>el('div',{className:'card'},...k);
const btn=(t,f,c='')=>el('button',{type:'button',textContent:t,onclick:f,className:c});
const run=async q=>{const r=await q;if(r.error){alert(r.error.message);throw r.error}return r.data};
const act=async q=>{await run(q);render()};
const del=(table,id,then)=>btn('Удалить',async()=>{if(confirm('Удалить?')){await run(db.from(table).delete().eq('id',id));then?location.hash=then:render()}},'red');
const canDel=(a,p)=>me&&(a===me.id||rank===100||(rank>=40&&p&&rank>ROLES[p.role][1]));
const who=p=>p?el('div',{},p.avatar&&el('img',{src:p.avatar,className:'av',alt:''}),p.name,el('span',{className:'badge r-'+p.role,textContent:ROLES[p.role][0]}),p.tag&&el('span',{className:'badge tag',textContent:p.tag})):null;
const text=t=>el('div',{className:'text',textContent:t||''});

function form(fields,label,save){
  const inputs=fields.map(([name,ph,val,long])=>el(long?'textarea':'input',{name,placeholder:ph,value:val||'',rows:5,required:name==='title'||name==='name'||name==='body'}));
  const f=el('form',{className:'card'},...inputs,el('button',{textContent:label}));
  f.onsubmit=e=>{e.preventDefault();save(Object.fromEntries(new FormData(f)))};
  return f;
}
const edit=(node,fields,save)=>btn('Изменить',()=>node.replaceWith(form(fields,'Сохранить',save)));

const views={
async home(){
  const pages=await run(db.from('pages').select().order('id'));
  return [el('img',{src:'bg.jpg',className:'hero',alt:'Tiraspol RP'}),
    el('p',{},el('a',{className:'btn red',textContent:'▶ Играть в Roblox',href:'https://www.roblox.com/games/135039093293509/Tiraspol-RP'})),
    el('div',{className:'grid'},...[['Служи','Милиция, медики, администрация','15% 45%'],['Катайся','Улицы зимнего Тирасполя','55% 75%'],['Общайся','Отделы и темы на форуме','95% 40%']].map(([h,t,pos])=>{const i=el('i');i.style.backgroundPosition=pos;return el('div',{className:'card feat'},i,el('div',{},el('h3',{textContent:h}),text(t)))})),
    ...pages.map(p=>{const c=card(el('h2',{textContent:p.id==='about'?'Об игре':'Правила'}),text(p.body));
      if(rank===100)c.append(edit(c,[['body','Текст',p.body,1]],v=>act(db.from('pages').update(v).eq('id',p.id))));return c})];
},
async news(){
  const posts=await run(db.from('posts').select().order('created_at',{ascending:false}));
  const authors=await run(db.from('profiles').select());
  return [el('h2',{textContent:'Новости'}),rank>=80&&form([['title','Заголовок'],['body','Текст','',1]],'Опубликовать',v=>act(db.from('posts').insert(v))),
    ...posts.map(p=>{const a=authors.find(x=>x.id===p.author),c=card(el('h3',{textContent:p.title}),who(a),text(p.body));
      if(rank===100||(rank>=80&&p.author===me?.id))c.append(edit(c,[['title','Заголовок',p.title],['body','Текст',p.body,1]],v=>act(db.from('posts').update(v).eq('id',p.id))));
      if(canDel(p.author,a))c.append(del('posts',p.id));return c})];
},
async forum(id){
  const all=await run(db.from('sections').select().order('id'));
  const link=s=>el('a',{className:'row',href:'#forum/'+s.id,textContent:s.name+'  ›'});
  const add=parent=>rank>=80&&form([['name',parent?'Новый подотдел':'Новый отдел']],'Создать',v=>act(db.from('sections').insert({...v,parent_id:parent})));
  if(!id){
    const found=el('div'), q=el('input',{placeholder:'Поиск тем по названию…'});
    q.onchange=async()=>{if(!q.value.trim())return found.replaceChildren();
      const r=await run(db.from('topics').select('id,title').ilike('title','%'+q.value.trim()+'%').limit(20));
      found.replaceChildren(...(r.length?r.map(t=>el('a',{className:'row',href:'#topic/'+t.id,textContent:t.title})):[text('Ничего не найдено')]))};
    return [el('h2',{textContent:'Форум'}),q,found,el('div',{className:'grid'},...all.filter(s=>!s.parent_id).map(s=>{
      const subs=all.filter(x=>x.parent_id===s.id);
      return el('div',{className:'card win'},el('div',{className:'bar'},el('a',{href:'#forum/'+s.id,textContent:s.name}),el('span',{textContent:subs.length})),el('div',{className:'body'},...subs.map(link)))})),add(null)];
  }
  const s=all.find(x=>x.id==id);if(!s)return [text('Отдел не найден')];
  const topics=await run(db.from('topics').select('*,profiles(*)').eq('section_id',id).order('pinned',{ascending:false}).order('created_at',{ascending:false}));
  return [el('a',{href:'#forum'+(s.parent_id?'/'+s.parent_id:''),textContent:'← Назад'}),el('h2',{textContent:s.name}),
    ...all.filter(x=>x.parent_id===s.id).map(link),add(s.id),
    ...topics.map(t=>card(el('a',{href:'#topic/'+t.id,textContent:(t.pinned?'📌 ':'')+t.title}),who(t.profiles))),
    me?form([['title','Название темы'],['body','Сообщение','',1]],'Создать тему',v=>act(db.from('topics').insert({...v,section_id:s.id}))):text('Войдите, чтобы создать тему.'),
    rank===100&&del('sections',s.id,'forum')];
},
async topic(id){
  const t=await run(db.from('topics').select('*,profiles(*)').eq('id',id).single());
  const replies=await run(db.from('replies').select('*,profiles(*)').eq('topic_id',id).order('created_at'));
  const c=card(el('h2',{textContent:t.title}),who(t.profiles),text(t.body));
  if(me&&(t.author===me.id||rank===100))c.append(edit(c,[['title','Название',t.title],['body','Сообщение',t.body,1]],v=>act(db.from('topics').update(v).eq('id',t.id))));
  if(rank>=60)c.append(btn(t.pinned?'Открепить':'📌 Закрепить',()=>act(db.rpc('pin_topic',{t:t.id,p:!t.pinned}))));
  if(canDel(t.author,t.profiles))c.append(del('topics',t.id,'forum/'+t.section_id));
  return [el('a',{href:'#forum/'+t.section_id,textContent:'← Назад'}),c,
    ...replies.map(r=>card(who(r.profiles),text(r.body),canDel(r.author,r.profiles)&&del('replies',r.id))),
    me&&form([['body','Ваш ответ','',1]],'Ответить',v=>act(db.from('replies').insert({...v,topic_id:t.id})))];
},
async profile(){
  if(!me)return [card(text('Войдите через Discord, чтобы настроить профиль.'))];
  const mine=await run(db.from('topics').select('id,title').eq('author',me.id).order('created_at',{ascending:false}));
  const answers=await run(db.from('replies').select('id').eq('author',me.id));
  const stat=(n,t)=>el('div',{},el('b',{textContent:n}),t);
  return [el('div',{className:'card win'},el('div',{className:'cover'}),el('div',{className:'body'},
      me.avatar&&el('img',{src:me.avatar,className:'big',alt:''}),who({...me,avatar:null}),text(me.bio),me.roblox&&text('Roblox: '+me.roblox),
      el('div',{className:'stats'},stat(mine.length,'тем'),stat(answers.length,'ответов')))),
    el('div',{className:'grid'},
      el('div',{},el('h3',{textContent:'Настройки'}),form([['name','Имя на сайте',me.name],['roblox','Ник в Roblox',me.roblox],['bio','О себе',me.bio,1]],'Сохранить',async v=>{await run(db.from('profiles').update(v).eq('id',me.id));await loadMe();render()})),
      el('div',{},el('h3',{textContent:'Мои темы'}),...mine.map(t=>el('a',{className:'row',href:'#topic/'+t.id,textContent:t.title})),!mine.length&&text('Пока нет тем.')))];
},
async team(){
  const list=await run(db.from('profiles').select());
  return [el('h2',{textContent:'Участники'}),...list.sort((a,b)=>ROLES[b.role][1]-ROLES[a.role][1]).map(p=>{
    const c=card(who(p)), self=p.id===me?.id;
    if(rank>=80&&(self||ROLES[p.role][1]<rank)){
      const sel=el('select',{disabled:self},...Object.entries(ROLES).filter(([k,v])=>v[1]<rank||k===p.role).map(([k,v])=>el('option',{value:k,textContent:v[0]})));
      sel.value=p.role;
      const tag=el('input',{placeholder:'Тег',value:p.tag||'',maxLength:20});
      c.append(sel,tag,btn('Сохранить',async()=>{await run(db.rpc('set_role',{target:p.id,new_role:sel.value,new_tag:tag.value}));await loadMe();render()}));
    }
    return c})];
}};

let turn=0;
async function render(){
  const n=++turn,[v,id]=(location.hash.slice(1)||'home').split('/');
  document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('on',a.hash==='#'+v));
  try{const nodes=await(views[v]||views.home)(id);if(n===turn)app.replaceChildren(...nodes.filter(Boolean))}
  catch(e){app.textContent='Ошибка: '+e.message}
}
async function loadMe(){
  const user=(await db.auth.getSession()).data.session?.user;
  if(!user)return;
  await run(db.rpc('ensure_profile'));
  me=await run(db.from('profiles').select().eq('id',user.id).single());
  rank=ROLES[me.role][1];
  document.getElementById('auth').textContent='Выйти';
}
document.getElementById('auth').onclick=async()=>{
  if(me){await db.auth.signOut();location.reload()}
  else db.auth.signInWithOAuth({provider:'discord',options:{redirectTo:location.origin+location.pathname}});
};
onhashchange=render;
loadMe().catch(console.error).finally(render);

// гирлянда
const g=document.getElementById('garland');
function garland(){
  let s='';const n=Math.ceil(innerWidth/100);
  for(let i=0;i<n;i++){const x=i*100;
    s+=`<path d="M${x} 2Q${x+50} 22 ${x+100} 2" fill="none" stroke="#1f4a35" stroke-width="3"/>`;
    [20,50,80].forEach((d,j)=>{const t=d/100,y=2+40*t*(1-t),c=['#ff4d5e','#ffd24a','#3ee08f','#4da8ff'][(i*3+j)%4];
      s+=`<rect x="${x+d-3}" y="${y}" width="6" height="4" rx="2" fill="#8b8f96"/><path class="bulb" style="--c:${c};animation-delay:${j*.6}s" d="M${x+d-3} ${y+4}q-4 6 3 11q7-5 3-11z"/><circle cx="${x+d-2}" cy="${y+8}" r="1" fill="#fff9"/>`})}
  g.innerHTML=s;
}
try{if(localStorage.getItem('garland')==='off')g.classList.add('off')}catch(e){}
const cord=document.getElementById('cord');
cord.onclick=()=>{cord.classList.remove('pull');void cord.offsetWidth;cord.classList.add('pull');
  const off=g.classList.toggle('off');try{localStorage.setItem('garland',off?'off':'on')}catch(e){}};
// снег
const cv=document.getElementById('snow'),x=cv.getContext('2d');
const size=()=>{cv.width=innerWidth;cv.height=innerHeight;garland()};size();onresize=size;
const flakes=Array.from({length:45},()=>[Math.random(),Math.random()*innerHeight,1+Math.random()*2]);
function snow(){x.clearRect(0,0,cv.width,cv.height);x.fillStyle='#fffc';
  for(const f of flakes){f[1]=(f[1]+f[2]*.18)%cv.height;x.beginPath();x.arc(f[0]*cv.width+Math.sin(f[1]/60)*10,f[1],f[2],0,7);x.fill()}
  requestAnimationFrame(snow)}
if(!matchMedia('(prefers-reduced-motion:reduce)').matches)snow();
