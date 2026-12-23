const db=supabase.createClient(URL_DB,KEY), app=document.getElementById('app');
const COLORS={'На рассмотрении':'#b7791f','Одобрено':'#15803d','Отклонено':'#b91c1c','Закрыто':'#475569'};
const PERMS=[['mod','Удалять сообщения младших по рангу'],['pin','Закреплять темы'],['status','Ставить статусы'],['sections','Создавать и настраивать отделы'],['news','Писать новости'],['assign','Выдавать роли и теги']];
let me=null, ROLES={};
const el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k.filter(x=>x||x===0));return e};
const card=(...k)=>el('div',{className:'card'},...k);
const btn=(t,f,c='')=>el('button',{type:'button',textContent:t,onclick:f,className:c});
const text=t=>el('div',{className:'text',textContent:t||''});
const run=async q=>{const r=await q;if(r.error){alert(r.error.message);throw r.error}return r.data};
const act=async q=>{await run(q);await loadMe();render()};
const owner=()=>me?.role==='owner';
const has=p=>owner()||!!ROLES[me?.role]?.perms.includes(p);
const rank=r=>ROLES[r]?.rank||0;
const canDel=(a,p)=>me&&(a===me.id||owner()||(has('mod')&&p&&rank(me.role)>rank(p.role)));
const badge=(t,c)=>{const b=el('span',{className:'badge',textContent:t});b.style.background=`linear-gradient(135deg,${c},${c}99)`;return b};
const who=p=>p&&el('div',{},p.avatar&&el('img',{src:p.avatar,className:'av',alt:''}),p.name,ROLES[p.role]&&badge(ROLES[p.role].name,ROLES[p.role].color),p.tag&&badge(p.tag,p.tag_color));

// меню «три точки»
function menu(...items){
  items=items.filter(Boolean);if(!items.length)return null;
  const d=el('details',{className:'menu'},el('summary',{textContent:'⋯',title:'Действия'}));
  d.append(el('div',{},...items.map(([t,f])=>btn(t,()=>{d.open=false;f()}))));return d;
}
document.addEventListener('click',e=>document.querySelectorAll('.menu[open]').forEach(d=>{if(!d.contains(e.target))d.open=false}));
const remove=(table,col,id,go)=>['Удалить',async()=>{if(!confirm('Удалить безвозвратно?'))return;await run(db.from(table).delete().eq(col,id));if(go)location.hash=go;else{await loadMe();render()}}];

// одно окно для всех форм
function modal(title,fields,save){
  const d=el('dialog'), f=el('form');
  for(const x of fields){
    if(x.type==='checks'){f.append(el('fieldset',{},el('legend',{textContent:x.label}),...x.options.map(([v,t])=>el('label',{className:'check'},el('input',{type:'checkbox',name:x.name,value:v,checked:!!x.value?.includes(v)}),t))));continue}
    const i=x.type==='area'?el('textarea',{rows:6}):x.type==='select'?el('select',{},...x.options.map(([v,t])=>el('option',{value:v,textContent:t}))):el('input',{type:x.type||'text'});
    i.name=x.name;if(x.value!=null)i.value=x.value;i.required=!!x.req;
    f.append(el('label',{},x.label,i));
  }
  f.append(el('button',{textContent:'Сохранить'}),btn('Отмена',()=>d.remove(),'ghost'));
  f.onsubmit=async e=>{e.preventDefault();const data=new FormData(f),v=Object.fromEntries(data);
    fields.filter(x=>x.type==='checks').forEach(x=>v[x.name]=data.getAll(x.name));
    await save(v);d.remove()};
  d.append(el('div',{className:'bar',textContent:title}),f);d.oncancel=()=>d.remove();document.body.append(d);d.showModal();
}
const F=(name,label,value,type,req)=>({name,label,value,type,req});
const head=(title,...k)=>el('div',{className:'head'},el('h2',{textContent:title}),...k);

function sectionForm(s,parent){
  const opts=Object.values(ROLES).filter(r=>r.key!=='owner').map(r=>[r.key,r.name]);
  modal(s?'Настройки отдела':parent?'Новый подотдел':'Новый отдел',[F('name','Название',s?.name,'text',1),F('description','Описание',s?.description),
    {name:'view_roles',label:'Кто видит (ничего не отмечено = все)',type:'checks',options:opts,value:s?.view_roles},
    {name:'write_roles',label:'Кто пишет (ничего не отмечено = все вошедшие)',type:'checks',options:opts,value:s?.write_roles}],
  v=>{v.view_roles=v.view_roles.length?v.view_roles:null;v.write_roles=v.write_roles.length?v.write_roles:null;
    return act(s?db.from('sections').update(v).eq('id',s.id):db.from('sections').insert({...v,parent_id:parent?.id??null}))});
}
const sectionMenu=(s,go)=>menu(has('sections')&&['Настройки и права',()=>sectionForm(s)],has('sections')&&['Добавить подотдел',()=>sectionForm(null,s)],owner()&&remove('sections','id',s.id,go));
function roleForm(r){
  modal(r?'Роль: '+r.name:'Новая роль',[F('name','Название',r?.name,'text',1),F('color','Цвет',r?.color||'#3b82f6','color'),
    r?.key!=='owner'&&F('rank','Ранг от 1 до 99 (чем больше, тем старше)',r?.rank||30,'number',1),
    r?.key!=='owner'&&{name:'perms',label:'Права',type:'checks',options:PERMS,value:r?.perms}].filter(Boolean),
  v=>act(r?db.from('roles').update(v).eq('key',r.key):db.from('roles').insert({...v,key:'r'+Date.now()})));
}

const views={
async home(){
  const pages=await run(db.from('pages').select().order('id'));
  return [el('img',{src:'bg.jpg',className:'hero',alt:'Tiraspol RP'}),
    el('p',{},el('a',{className:'btn red',textContent:'▶ Играть в Roblox',href:'https://www.roblox.com/games/135039093293509/Tiraspol-RP'})),
    el('div',{className:'grid'},...[['Служи','Милиция, медики, администрация','15% 45%'],['Катайся','Улицы зимнего Тирасполя','55% 75%'],['Общайся','Отделы и темы на форуме','95% 40%']].map(([h,t,pos])=>{const i=el('i');i.style.backgroundPosition=pos;return el('div',{className:'card feat'},i,el('div',{},el('h3',{textContent:h}),text(t)))})),
    ...pages.map(p=>{const title=p.id==='about'?'Об игре':'Правила';
      return card(head(title,menu(owner()&&['Изменить',()=>modal(title,[F('body','Текст',p.body,'area')],v=>act(db.from('pages').update(v).eq('id',p.id)))])),text(p.body))})];
},
async news(){
  const posts=await run(db.from('posts').select().order('created_at',{ascending:false}));
  const authors=await run(db.from('profiles').select());
  const form=p=>modal(p?'Изменить новость':'Новая новость',[F('title','Заголовок',p?.title,'text',1),F('body','Текст',p?.body,'area',1)],v=>act(p?db.from('posts').update(v).eq('id',p.id):db.from('posts').insert(v)));
  return [head('Новости',has('news')&&btn('+ Написать',()=>form())),
    ...posts.map(p=>{const a=authors.find(x=>x.id===p.author);
      return card(head(p.title,menu((owner()||(has('news')&&p.author===me?.id))&&['Изменить',()=>form(p)],canDel(p.author,a)&&remove('posts','id',p.id))),who(a),text(p.body))})];
},
async forum(id){
  const all=await run(db.from('sections').select().order('id'));
  const topics=await run(db.from('topics').select('id,section_id,title,status,pinned,created_at,profiles(*),replies(id)').order('created_at',{ascending:false}));
  const icon=s=>s.view_roles?'🔒':'❄';
  const row=s=>{const t=topics.filter(t=>t.section_id===s.id),last=t[0];
    const num=(n,l)=>el('div',{className:'num'},el('b',{textContent:n}),el('small',{textContent:l}));
    return el('a',{className:'row',href:'#forum/'+s.id},el('span',{className:'ico',textContent:icon(s)}),
      el('div',{},el('b',{textContent:s.name}),el('small',{textContent:s.description||''})),num(t.length,'Темы'),num(t.reduce((n,x)=>n+1+x.replies.length,0),'Сообщения'),
      el('div',{className:'last'},el('b',{textContent:last?last.title:'Пока пусто'}),el('small',{textContent:last?.profiles.name||''})))};
  const win=(title,s,rows)=>el('div',{className:'card win'},el('div',{className:'bar'},el('a',{href:'#forum/'+s.id,textContent:title}),sectionMenu(s)),...rows);
  if(!id)return [head('Форум',has('sections')&&btn('+ Отдел',()=>sectionForm())),
    ...all.filter(s=>!s.parent_id).map(s=>{const sub=all.filter(x=>x.parent_id===s.id);return win(s.name,s,(sub.length?sub:[s]).map(row))})];
  const s=all.find(x=>x.id==id);if(!s)return [text('Отдел не найден или закрыт для вас')];
  const sub=all.filter(x=>x.parent_id===s.id), list=topics.filter(t=>t.section_id===s.id).sort((a,b)=>b.pinned-a.pinned);
  const write=me&&(owner()||!s.write_roles||s.write_roles.includes(me.role));
  return [el('a',{href:'#forum'+(s.parent_id?'/'+s.parent_id:''),textContent:'← Назад'}),
    head(s.name,write&&btn('+ Новая тема',()=>modal('Новая тема',[F('title','Название','', 'text',1),F('body','Сообщение','','area',1)],v=>act(db.from('topics').insert({...v,section_id:s.id})))),sectionMenu(s,'forum')),
    sub.length&&win('Подотделы',s,sub.map(row)),
    el('div',{className:'card win'},...list.map(t=>el('a',{className:'topic',href:'#topic/'+t.id},el('b',{textContent:(t.pinned?'📌 ':'')+t.title}),t.status&&badge(t.status,COLORS[t.status]),el('small',{textContent:t.profiles.name+' · ответов: '+t.replies.length}))),!list.length&&el('div',{className:'topic',textContent:'Тем пока нет.'}))];
},
async topic(id){
  const t=await run(db.from('topics').select('*,profiles(*),sections(*)').eq('id',id).single());
  const replies=await run(db.from('replies').select('*,profiles(*)').eq('topic_id',id).order('created_at'));
  const write=me&&t.status!=='Закрыто'&&(owner()||!t.sections.write_roles||t.sections.write_roles.includes(me.role));
  const main=card(head(t.title,t.status&&badge(t.status,COLORS[t.status]),menu(
    me&&(t.author===me.id||owner())&&['Изменить',()=>modal('Изменить тему',[F('title','Название',t.title,'text',1),F('body','Сообщение',t.body,'area',1)],v=>act(db.from('topics').update(v).eq('id',t.id)))],
    has('pin')&&[t.pinned?'Открепить':'Закрепить',()=>act(db.rpc('pin_topic',{t:t.id,p:!t.pinned}))],
    has('status')&&['Статус темы',()=>modal('Статус темы',[{name:'s',label:'Статус',type:'select',value:t.status||'',options:[['','Без статуса'],...Object.keys(COLORS).map(k=>[k,k])]}],v=>act(db.rpc('set_status',{t:t.id,s:v.s})))],
    canDel(t.author,t.profiles)&&remove('topics','id',t.id,'forum/'+t.section_id))),who(t.profiles),text(t.body));
  const area=el('textarea',{rows:4,placeholder:'Ваш ответ…'});
  return [el('a',{href:'#forum/'+t.section_id,textContent:'← '+t.sections.name}),main,
    ...replies.map(r=>card(el('div',{className:'head'},who(r.profiles),menu(canDel(r.author,r.profiles)&&remove('replies','id',r.id))),text(r.body))),
    write&&card(area,btn('Ответить',()=>area.value.trim()&&act(db.from('replies').insert({body:area.value,topic_id:t.id}))))];
},
async profile(){
  if(!me)return [card(text('Войдите через Discord, чтобы настроить профиль.'))];
  const mine=await run(db.from('topics').select('id,title').eq('author',me.id).order('created_at',{ascending:false}));
  const cover=el('div',{className:'cover'});cover.style.background=`linear-gradient(120deg,${me.color},#141b2b)`;
  return [el('div',{className:'card win'},cover,el('div',{className:'body'},me.avatar&&el('img',{src:me.avatar,className:'big',alt:''}),who({...me,avatar:null}),text(me.bio),me.roblox&&text('Roblox: '+me.roblox),
      btn('Настроить профиль',()=>modal('Настройки профиля',[F('name','Имя на сайте',me.name,'text',1),F('roblox','Ник в Roblox',me.roblox),F('bio','О себе',me.bio,'area'),F('color','Цвет обложки',me.color,'color')],v=>act(db.from('profiles').update(v).eq('id',me.id)))))),
    head('Мои темы'),...mine.map(t=>card(el('a',{href:'#topic/'+t.id,textContent:t.title}))),!mine.length&&text('Пока нет тем.')];
},
async team(){
  const list=await run(db.from('profiles').select());
  return [head('Участники'),...list.sort((a,b)=>rank(b.role)-rank(a.role)).map(p=>{
    const self=p.id===me?.id, can=has('assign')&&(self||rank(p.role)<rank(me.role));
    return card(el('div',{className:'head'},who(p),menu(can&&['Роль и тег',()=>modal(p.name,[
      !self&&{name:'role',label:'Роль',type:'select',value:p.role,options:Object.values(ROLES).filter(r=>r.rank<rank(me.role)).map(r=>[r.key,r.name])},
      F('tag','Тег',p.tag),F('color','Цвет тега',p.tag_color,'color')].filter(Boolean),
      async v=>{await run(db.rpc('set_role',{target:p.id,new_role:v.role||p.role,new_tag:v.tag}));await act(db.rpc('set_tag_color',{target:p.id,c:v.color}))})])))})];
},
async roles(){
  if(!owner())return [text('Только для владельца.')];
  return [head('Роли',btn('+ Роль',()=>roleForm())),...Object.values(ROLES).sort((a,b)=>b.rank-a.rank).map(r=>card(
    el('div',{className:'head'},el('div',{},badge(r.name,r.color),el('small',{textContent:'  ранг '+r.rank})),menu(['Изменить',()=>roleForm(r)],!['owner','user'].includes(r.key)&&remove('roles','key',r.key))),
    el('small',{textContent:r.key==='owner'?'Все права':PERMS.filter(p=>r.perms.includes(p[0])).map(p=>p[1]).join(', ')||'Только свои темы и ответы'})))];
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
  if(user&&!me)await run(db.rpc('ensure_profile'));
  ROLES=Object.fromEntries((await run(db.from('roles').select())).map(r=>[r.key,r]));
  if(!user)return;
  me=await run(db.from('profiles').select().eq('id',user.id).single());
  document.getElementById('auth').textContent='Выйти';
  document.getElementById('rolesTab').hidden=!owner();
}
document.getElementById('auth').onclick=async()=>{
  if(me){await db.auth.signOut();location.reload()}
  else db.auth.signInWithOAuth({provider:'discord',options:{redirectTo:location.origin+location.pathname}});
};
onhashchange=render;
loadMe().catch(console.error).finally(render);
// гирлянда и снег
const g=document.getElementById('garland');
function garland(){
  let s='';const cols=['#ff5a67','#ffd35a','#46d991','#59a8ff'];
  for(let i=0;i*90<innerWidth;i++){const x=i*90;
    s+=`<path d="M${x} 1Q${x+45} 13 ${x+90} 1" fill="none" stroke="#35604c" stroke-width="1.5"/>`;
    [22,45,68].forEach((d,k)=>{const t=d/90,y=1+24*t*(1-t);
      s+=`<rect x="${x+d-2}" y="${y}" width="4" height="3" fill="#8b8f96"/><ellipse class="bulb" style="--c:${cols[(i*3+k)%4]};animation-delay:${k*.6}s" cx="${x+d}" cy="${y+7}" rx="3" ry="4.5"/>`})}
  g.innerHTML=s;
}
try{if(localStorage.getItem('garland')==='off')g.classList.add('off')}catch(e){}
const cord=document.getElementById('cord');
cord.onclick=()=>{cord.classList.remove('pull');void cord.offsetWidth;cord.classList.add('pull');
  const off=g.classList.toggle('off');try{localStorage.setItem('garland',off?'off':'on')}catch(e){}};
const cv=document.getElementById('snow'),x=cv.getContext('2d');
const size=()=>{cv.width=innerWidth;cv.height=innerHeight;garland()};size();onresize=size;
const flakes=Array.from({length:45},()=>[Math.random(),Math.random()*innerHeight,1+Math.random()*2]);
function snow(){x.clearRect(0,0,cv.width,cv.height);x.fillStyle='#fffc';
  for(const f of flakes){f[1]=(f[1]+f[2]*.18)%cv.height;x.beginPath();x.arc(f[0]*cv.width+Math.sin(f[1]/60)*10,f[1],f[2],0,7);x.fill()}
  requestAnimationFrame(snow)}
if(!matchMedia('(prefers-reduced-motion:reduce)').matches)snow();
