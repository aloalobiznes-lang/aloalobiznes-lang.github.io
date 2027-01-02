const db=supabase.createClient(URL_DB,KEY), app=document.getElementById('app');
const COLORS={'Информация':'#0284c7','Важно':'#dc2626','Новое':'#0d9488','Открыто':'#4f46e5','На голосовании':'#a16207','Решено':'#059669','На рассмотрении':'#b7791f','Одобрено':'#15803d','Отклонено':'#b91c1c','Закрыто':'#475569'};
const PERMS=[['media','Загружать фото и видео'],['mod','Удалять сообщения младших по рангу'],['pin','Закреплять темы'],['status','Ставить статусы'],['sections','Создавать и настраивать отделы'],['news','Писать новости'],['assign','Выдавать роли и теги']];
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
const badge=(t,c)=>{const b=el('span',{className:'badge',textContent:t});b.style.background=`linear-gradient(135deg,${c},${c}99)`;b.style.setProperty('--g',`linear-gradient(135deg,${c},${c}99)`);return b};
const who=p=>p&&el('div',{className:'who',onclick:e=>{if(!p.id)return;e.preventDefault();e.stopPropagation();userCard(p.id)}},p.avatar&&el('img',{src:p.avatar,className:'av',alt:''}),p.name,ROLES[p.role]&&badge(ROLES[p.role].name,ROLES[p.role].color),p.tag&&badge(p.tag,p.tag_color));

// карточка и окна
function windowBox(title){
  const d=el('dialog');d.oncancel=()=>d.remove();
  d.append(el('div',{className:'bar'},title,btn('✕',()=>d.remove(),'ghost')));document.body.append(d);d.showModal();return d;
}
const BANNERS={plain:'Градиент',stripes:'Полосы',snow:'Снег',grid:'Сетка',waves:'Волны',flag:'Флаг'};
const banner=p=>{const c=el('div',{className:'cover b-'+p.banner});c.style.setProperty('--c',p.color);return c};
const FRAMES={none:'Без рамки',rainbow:'Переливающийся градиент',snow:'Снег',garland:'Гирлянда',ice:'Лёд',gold:'Золото'};
const face=p=>{const a=p.avatar?el('img',{src:p.avatar,className:'big',alt:''}):el('span',{className:'big letter',textContent:(p.name||'?')[0].toUpperCase()});
  return p.frame&&p.frame!=='none'?el('i',{className:'ava f-'+p.frame},a):a};
async function profileBox(id){
  const p=await run(db.from('profiles').select().eq('id',id).single());
  const i=await run(db.from('details').select().eq('id',id).maybeSingle());
  const topics=await run(db.from('topics').select('id,title,created_at').eq('author',id).order('created_at',{ascending:false}));
  const answers=await run(db.from('replies').select('id,body,topic_id,created_at').eq('author',id).order('created_at',{ascending:false}));
  const respects=(await db.from('respects').select().eq('target',id)).data||[];
  const day=v=>v?new Date(v).toLocaleDateString('ru'):'—';
  const t=topics.length, a=answers.length, r=respects.length, days=Math.max(0,Math.floor((Date.now()-new Date(p.joined||Date.now()))/864e5));
  const xp=t*10+a*3+r*15, level=Math.floor(Math.sqrt(xp/10))+1, from=10*(level-1)**2, to=10*level**2;
  const fill=el('i');fill.style.width=Math.round((xp-from)/(to-from)*100)+'%';
  const awards=[['Первый шаг','Создать тему',t>=1],['Собеседник','10 ответов',a>=10],['Активист','10 тем',t>=10],['Уважаемый','5 отметок уважения',r>=5],
    ['Старожил','30 дней на сайте',days>=30],['Легенда','10 уровень',level>=10]];
  const side=el('aside',{className:'pside'},el('div',{className:'level'},el('b',{textContent:'Уровень '+level}),el('small',{textContent:xp+' / '+to+' опыта'})),el('div',{className:'bar2'},fill),
    el('small',{textContent:'Тема +10, ответ +3, уважение +15'}),el('h4',{textContent:'Достижения: '+awards.filter(x=>x[2]).length+' из '+awards.length}),
    el('div',{className:'awards'},...awards.map(([n,how,ok])=>el('div',{className:ok?'got':''},el('b',{textContent:n}),el('small',{textContent:how})))));
  const given=respects.some(x=>x.giver===me?.id);
  const respect=me&&me.id!==id&&btn(given?'Убрать уважение':'Уважать',async e=>{e.target.disabled=true;
    await run(given?db.from('respects').delete().match({target:id,giver:me.id}):db.from('respects').insert({target:id}));
    e.target.closest('.profile').replaceWith(await profileBox(id))},given?'ghost':'');
  const share=btn('Ссылка',e=>navigator.clipboard.writeText(location.origin+location.pathname+'#user/'+id).then(()=>e.target.textContent='Скопировано'),'ghost');
  const stat=(n,t)=>el('div',{},el('b',{textContent:n}),el('small',{textContent:t}));
  const link=(tid,t,d)=>el('a',{className:'topic',href:'#topic/'+tid,onclick:e=>e.target.closest('dialog')?.remove()},el('b',{textContent:t}),el('small',{textContent:day(d)}));
  const info=(k,v)=>v&&el('div',{className:'info'},el('small',{textContent:k}),el('span',{textContent:v}));
  const pane=el('div',{className:'pane'});
  const tabs=[['Информация',()=>[info('О себе',i?.bio),info('Ник в Roblox',i?.roblox),info('Роль',ROLES[p.role]?.name),info('На сайте с',day(p.joined))]],
    ['Темы',()=>topics.length?topics.map(t=>link(t.id,t.title||'Без названия',t.created_at)):[text('Тем пока нет.')]],
    ['Ответы',()=>answers.length?answers.slice(0,20).map(r=>link(r.topic_id,r.body.slice(0,90)||'Вложение',r.created_at)):[text('Ответов пока нет.')]]];
  const bar=el('div',{className:'ptabs'},...tabs.map(([t,f],n)=>btn(t,e=>show(n),'tab')));
  const show=n=>{pane.replaceChildren(...tabs[n][1]().filter(Boolean));[...bar.children].forEach((b,k)=>b.classList.toggle('on',k===n))};show(0);
  return el('div',{className:'profile'},banner(p),el('div',{className:'phead'},face(p),
      el('div',{className:'pname'},el('h2',{textContent:p.name}),el('div',{},ROLES[p.role]&&badge(ROLES[p.role].name,ROLES[p.role].color),p.tag&&badge(p.tag,p.tag_color)),p.motto&&el('small',{textContent:p.motto})),
      el('div',{className:'pstats'},stat(topics.length,'тем'),stat(answers.length,'ответов'),stat(topics.length+answers.length,'сообщений'),stat(r,'уважение')),el('div',{className:'pact'},respect,share,
      me?.id===p.id&&btn('Редактировать',e=>{e.target.closest('dialog')?.remove();settings('look')},'ghost'))),el('div',{className:'pgrid'},side,el('div',{},bar,pane)));
}
async function userCard(id){if(!id)return;const box=await profileBox(id);const d=windowBox('Профиль');d.className='wide';d.append(box);d.onclick=e=>{if(e.target===d)d.remove()}}
function searchWindow(){
  const d=windowBox('Поиск'), out=el('div',{className:'results'}), q=el('input',{placeholder:'Название темы или @ник пользователя'});let n=0;
  q.oninput=async()=>{const k=++n, v=q.value.trim(), user=v.startsWith('@'), term=(user?v.slice(1):v).replace(/[%_]/g,'');
    if(!user&&term.length<2)return out.replaceChildren(text('Введите хотя бы 2 буквы или @ для поиска людей.'));
    const list=await run(user?db.from('profiles').select().ilike('name','%'+term+'%').limit(20):db.from('topics').select('id,title').ilike('title','%'+term+'%').limit(20));
    if(k!==n)return;
    const rows=user?list.filter(p=>!p.hidden||owner()).map(p=>el('button',{type:'button',className:'found',onclick:()=>{d.remove();userCard(p.id)}},face(p),el('span',{textContent:p.name}),badge(ROLES[p.role]?.name||'',ROLES[p.role]?.color||'#555')))
      :list.map(t=>el('a',{className:'topic',href:'#topic/'+t.id,textContent:t.title||'Без названия',onclick:()=>d.remove()}));
    out.replaceChildren(...(rows.length?rows:[text('Ничего не найдено.')]))};
  d.append(el('div',{className:'body'},q,out));q.oninput();q.focus();
}

// вход и регистрация
const icon=d=>{const s=el('span',{className:'ic'});s.innerHTML=`<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`;return s};
function authWindow(){
  const d=el('dialog',{className:'auth'});d.oncancel=()=>d.remove();document.body.append(d);
  let sign=false,token,widget;
  const input=(type,ph,extra={})=>el('input',{type,placeholder:ph,required:true,...extra});
  const field=(label,ic,i,...k)=>el('label',{},label,el('span',{className:'field'},icon(ic),i,...k));
  const name=input('text','Как вас называть',{maxLength:32}), mail=input('email','Введите почту',{autocomplete:'email'}), pass=input('password','Введите пароль',{minLength:8});
  const eye=btn('Показать',()=>{const hide=pass.type==='text';pass.type=hide?'password':'text';eye.textContent=hide?'Показать':'Скрыть'},'eye');
  const nameRow=field('Имя на сайте','M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c1-9 15-9 16 0',name), ok=el('button',{className:'main'}), cap=el('div');
  const tabIn=btn('Вход',()=>mode(false),'tab'), tabUp=btn('Регистрация',()=>mode(true),'tab');
  function mode(v){sign=v;nameRow.hidden=!v;name.required=v;ok.textContent=v?'Создать аккаунт':'Войти';pass.autocomplete=v?'new-password':'current-password';
    tabIn.classList.toggle('on',!v);tabUp.classList.toggle('on',v)}
  const f=el('form',{},el('div',{className:'tabs'},tabIn,tabUp),nameRow,
    field('Почта','M3 6h18v12H3zM3 7l9 7 9-7',mail),field('Пароль','M6 11h12v9H6zM9 11V8a3 3 0 016 0v3',pass,eye),cap,ok,
    el('div',{className:'or'},'или'),
    btn('Продолжить через Discord',()=>db.auth.signInWithOAuth({provider:'discord',options:{redirectTo:location.origin+location.pathname}}),'discord'),
    el('p',{className:'legal'},'Продолжая, вы принимаете ',el('a',{href:'#terms',textContent:'условия',onclick:()=>d.remove()}),' и ',el('a',{href:'#privacy',textContent:'политику конфиденциальности',onclick:()=>d.remove()}),'.'),
    btn('Закрыть',()=>d.remove(),'close'));
  mode(false);
  const key=typeof TURNSTILE_KEY!=='undefined'&&TURNSTILE_KEY;
  if(key){const draw=()=>widget=turnstile.render(cap,{sitekey:key,theme:'dark',size:'flexible',callback:t=>token=t});
    window.turnstile?draw():document.head.append(el('script',{src:'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit',onload:draw}))}
  f.onsubmit=async e=>{e.preventDefault();ok.disabled=true;
    const base={email:mail.value,password:pass.value};
    const r=sign?await db.auth.signUp({...base,options:{captchaToken:token,data:{display_name:name.value}}}):await db.auth.signInWithPassword({...base,options:{captchaToken:token}});
    ok.disabled=false;
    if(r.error){if(window.turnstile&&key)turnstile.reset(widget);return alert(r.error.message)}
    if(!r.data.session)return alert('Проверьте почту и подтвердите регистрацию.');
    location.reload()};
  d.append(f);d.showModal();
}
// настройки из меню пользователя
async function settings(kind){
  const info=await run(db.from('details').select().eq('id',me.id).maybeSingle())||{visibility:'all'};
  const upd=v=>act(db.from('profiles').update(v).eq('id',me.id));
  if(kind==='main')return modal('Основное',[F('name','Имя на сайте',me.name,'text',1),F('motto','Статус под именем',me.motto),F('roblox','Ник в Roblox',info.roblox),F('bio','О себе',info.bio,'area')],
    async v=>{await run(db.from('details').upsert({id:me.id,roblox:v.roblox,bio:v.bio}));await upd({name:v.name,motto:v.motto.slice(0,80)})});
  if(kind==='look')return modal('Персонализация',[{name:'banner',label:'Шаблон плашки',type:'select',value:me.banner,options:Object.entries(BANNERS)},{name:'frame',label:'Анимация вокруг аватарки',type:'select',value:me.frame,options:Object.entries(FRAMES)},F('color','Цвет',me.color,'color')],upd);
  const user=(await db.auth.getUser()).data.user, byMail=user.identities?.some(i=>i.provider==='email');
  const day=v=>v?new Date(v).toLocaleString('ru'):'—';
  const d=windowBox(kind==='privacy'?'Конфиденциальность':'Безопасность');
  const item=(title,note,label,f,c='ghost')=>el('div',{className:'opt'},el('span',{},el('b',{textContent:title}),el('small',{textContent:note})),btn(label,f,c));
  const signOut=async(scope,q)=>{if(!confirm(q))return;await run(db.auth.signOut({scope}));if(scope==='others')alert('Готово: другие устройства отключены.');else location.reload()};
  const rows=kind==='privacy'?[
    item('Ник в Roblox и «О себе»',{all:'Видят все',users:'Видят вошедшие',me:'Видите только вы'}[info.visibility],'Изменить',()=>{d.remove();modal('Видимость',[{name:'visibility',label:'Кто видит',type:'select',value:info.visibility,options:[['all','Все'],['users','Только вошедшие'],['me','Только я']]}],v=>act(db.from('details').upsert({id:me.id,...v})))}),
    item('Список участников',me.hidden?'Вас нет в списке «Команда»':'Вы есть в списке «Команда»',me.hidden?'Показать':'Скрыть',async()=>{d.remove();await upd({hidden:!me.hidden})}),
    item('Мои данные','Профиль, темы и ответы одним файлом','Скачать',async()=>{
      const data={profile:me,details:info,topics:await run(db.from('topics').select().eq('author',me.id)),replies:await run(db.from('replies').select().eq('author',me.id))};
      const a=el('a',{href:URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),download:'my-data.json'});a.click()}),
    ...(owner()?[]:[item('Удалить аккаунт','Вместе с вашими темами и ответами, без возврата','Удалить',async()=>{if(!confirm('Удалить аккаунт навсегда? Ваши темы и ответы тоже исчезнут.'))return;await run(db.rpc('delete_account'));await db.auth.signOut({scope:'local'});location.reload()},'red')]),
    item('Очистить профиль','Удалит статус, ник Roblox и «О себе»','Очистить',async()=>{if(!confirm('Очистить эти поля?'))return;d.remove();await run(db.from('details').upsert({id:me.id,roblox:'',bio:''}));await upd({motto:''})},'red')
  ]:[
    item('Способ входа',byMail?'Почта и пароль':'Discord',byMail?'Сменить пароль':'Discord',()=>{if(!byMail)return alert('Пароль и двухфакторная защита настраиваются в самом Discord.');d.remove();modal('Смена пароля',[F('password','Новый пароль (от 8 символов)','','password',1),F('again','Повторите пароль','','password',1)],async v=>{if(v.password.length<8||v.password!==v.again)return alert('Пароли должны совпадать и быть не короче 8 символов');await run(db.auth.updateUser({password:v.password}));alert('Пароль изменён')})}),
    item('Последний вход',day(user.last_sign_in_at),'Обновить',()=>{d.remove();settings('security')}),
    item('Аккаунт создан',day(user.created_at),'Копировать ID',()=>navigator.clipboard.writeText(me.id).then(()=>alert('ID скопирован'))),
    item('Другие устройства','Выйти везде, кроме этого','Отключить',()=>signOut('others','Отключить другие устройства?')),
    item('Все устройства','Включая это','Выйти',()=>signOut('global','Выйти везде?'),'red')];
  d.append(el('div',{className:'body'},...rows));
}
function drawSide(){
  const box=document.getElementById('navuser');
  if(!me)return box.replaceChildren(btn('Войти в аккаунт',()=>{document.body.classList.remove('open');authWindow()}));
  const go=f=>()=>{document.body.classList.remove('open');f()};
  box.replaceChildren(el('button',{type:'button',className:'me',onclick:go(()=>userCard(me.id))},face(me),
      el('span',{},el('b',{textContent:me.name}),el('small',{textContent:ROLES[me.role]?.name||''}))),
    el('div',{},btn('Настройки',go(()=>settings('main')),'ghost'),btn('Выйти',async()=>{await db.auth.signOut();location.reload()},'red')));
}
function drawUser(){
  const box=document.getElementById('userbox');document.getElementById('auth').hidden=true;
  if(!me)return box.replaceChildren(btn('Войти',authWindow,'login'));
  const d=el('details',{className:'menu user'},el('summary',{},face(me),el('span',{textContent:me.name}),el('i',{className:'chev'})));
  const item=(t,f)=>btn(t,()=>{d.open=false;f()});
  d.append(el('div',{},item('Мой профиль',()=>userCard(me.id)),item('Основное',()=>settings('main')),item('Персонализация',()=>settings('look')),
    item('Конфиденциальность',()=>settings('privacy')),item('Безопасность',()=>settings('security')),el('hr'),item('Выйти',async()=>{await db.auth.signOut();location.reload()})));
  const bell=el('button',{type:'button',id:'bell',title:'Уведомления',onclick:notifyWindow});
  bell.innerHTML='<svg viewBox="0 0 24 24"><path d="M6 10a6 6 0 0112 0c0 6 2 7 2 7H4s2-1 2-7M10 20h4"/></svg>';
  box.replaceChildren(bell,d);bellCount();
}

// меню «три точки»
function menu(...items){
  items=items.filter(Boolean);if(!items.length)return null;
  const d=el('details',{className:'menu'},el('summary',{textContent:'⋯',title:'Действия'}));
  d.append(el('div',{},...items.map(([t,f])=>btn(t,()=>{d.open=false;f()}))));return d;
}
document.addEventListener('click',e=>document.querySelectorAll('.menu[open]').forEach(d=>{if(!d.contains(e.target))d.open=false}));
const remove=(table,col,id,go)=>['Удалить',async()=>{if(!confirm('Удалить безвозвратно?'))return;await run(db.from(table).delete().eq(col,id));if(go)location.hash=go;else{await loadMe();render()}}];

// вложения
const BASE=URL_DB+'/storage/v1/object/public/media/';
const TYPES='image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm';
async function upload(files){
  const urls=[];
  for(const f of files){
    if(f.size>50*1024*1024){alert('Файл больше 50 МБ: '+f.name);throw new Error('big')}
    const path=crypto.randomUUID()+'.'+f.name.split('.').pop().toLowerCase();
    await run(db.storage.from('media').upload(path,f));urls.push(BASE+path);
  }
  return urls;
}
const gallery=list=>list?.length?el('div',{className:'media'},...list.filter(u=>u.startsWith(BASE)).map(u=>/\.(mp4|webm)$/.test(u)
  ?player(u):el('a',{href:u,target:'_blank'},el('img',{src:u,loading:'lazy',alt:''})))):null;
const attach=item=>has('media')?[{name:'media',label:'Фото и видео (до 50 МБ)',type:'files',value:item?.media}]:[];
const fileInput=()=>el('input',{type:'file',multiple:true,accept:TYPES});
const DEF=['👍','❤️','😂','🔥','😮','🎉'];
const used=()=>{try{return JSON.parse(localStorage.getItem('emoji'))||{}}catch(e){return {}}};
const favorites=()=>{const u=used();return [...new Set([...Object.keys(u).sort((a,b)=>u[b]-u[a]),...DEF])].slice(0,6)};
const CDN='https://cdn.jsdelivr.net/npm/';
async function allEmoji(pick){
  const d=el('dialog',{className:'emoji'});d.oncancel=()=>d.remove();d.onclick=e=>{if(e.target===d)d.remove()};
  d.append(el('div',{className:'bar'},'Выберите смайлик',btn('✕',()=>d.remove(),'ghost')),el('p',{textContent:'Загрузка…'}));
  document.body.append(d);d.showModal();
  try{
    await import(CDN+'emoji-picker-element@1.21.3/index.js');
    const ru=(await import(CDN+'emoji-picker-element@1.21.3/i18n/ru_RU.js')).default;
    const p=document.createElement('emoji-picker');
    p.locale='ru';p.i18n=ru;p.dataSource=CDN+'emoji-picker-element-data@1.6.0/ru/cldr/data.json';p.className='dark';
    p.addEventListener('emoji-click',e=>{if(e.detail.unicode){d.remove();pick(e.detail.unicode)}});
    d.lastChild.replaceWith(p);
  }catch(e){d.lastChild.textContent='Не удалось загрузить смайлики. Проверьте интернет.'}
}
function reactionBar(postId,list){
  const box=el('div',{className:'reactions'});
  const draw=()=>{const mine=list.filter(r=>r.user_id===me?.id).map(r=>r.emoji);
    const pick=el('details',{className:'menu pick'},el('summary',{textContent:'☺＋',title:'Добавить реакцию'}),el('div'));
    pick.ontoggle=()=>{if(pick.open)pick.lastChild.replaceChildren(...favorites().map(e=>btn(e,()=>{pick.open=false;toggle(e)})),btn('▾',()=>{pick.open=false;allEmoji(toggle)}))};
    box.replaceChildren(...[...new Set(list.map(r=>r.emoji))].map(e=>btn(e+' '+list.filter(r=>r.emoji===e).length,()=>toggle(e),mine.includes(e)?'chip on':'chip')),pick)};
  let busy=false;
  async function toggle(e){
    if(!me)return authWindow();if(busy)return;busy=true;
    const i=list.findIndex(r=>r.user_id===me.id&&r.emoji===e), old=[...list];
    if(i<0){list.push({post_id:postId,user_id:me.id,emoji:e});const u=used();u[e]=(u[e]||0)+1;try{localStorage.setItem('emoji',JSON.stringify(u))}catch(x){}}else list.splice(i,1);
    draw();
    const r=await(i<0?db.from('reactions').insert({post_id:postId,emoji:e}):db.from('reactions').delete().match({post_id:postId,emoji:e,user_id:me.id}));
    if(r.error){list.splice(0,list.length,...old);draw();alert(r.error.message)}
    busy=false;
  }
  draw();return box;
}
// видеоплеер
const seen=window.IntersectionObserver?new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)e.target.pause()})):null;
function player(src){
  const v=el('video',{src:src+'#t=0.1',preload:'metadata',playsInline:true});
  const time=s=>isFinite(s)?Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0'):'0:00';
  const play=()=>v.paused?v.play():v.pause();
  const big=btn('',play,'bigplay'), pp=btn('',play,'pp'), t=el('span'), seek=el('input',{type:'range',min:0,max:1000,value:0,ariaLabel:'Перемотка'});
  const vol=el('input',{type:'range',min:0,max:100,className:'vol',ariaLabel:'Громкость'});
  const sound=()=>{const k=v.muted?0:v.volume;vol.value=k*100;vol.style.setProperty('--p',k*100+'%');mute.classList.toggle('off',!k)};
  const mute=btn('Звук',()=>{v.muted=!v.muted;if(!v.muted&&!v.volume)v.volume=.6;sound()});
  try{const k=parseFloat(localStorage.getItem('volume'));if(k>=0&&k<=1)v.volume=k}catch(e){}
  vol.oninput=()=>{v.volume=vol.value/100;v.muted=false;sound();try{localStorage.setItem('volume',v.volume)}catch(e){}};
  sound();
  const box=el('div',{className:'player paused'},v,big,el('div',{className:'ctrl'},pp,seek,t,mute,vol,btn('⛶',()=>document.fullscreenElement?document.exitFullscreen():box.requestFullscreen?box.requestFullscreen():v.webkitEnterFullscreen())));
  const paint=()=>{const k=v.currentTime/v.duration||0;seek.value=k*1000;seek.style.setProperty('--p',k*100+'%');t.textContent=time(v.currentTime)+' / '+time(v.duration)};
  v.onclick=play;v.onplay=()=>{box.classList.remove('paused');document.querySelectorAll('video').forEach(o=>o!==v&&o.pause())};v.onpause=()=>box.classList.add('paused');
  v.onloadedmetadata=v.ontimeupdate=paint;
  seek.oninput=()=>{if(v.duration){v.currentTime=seek.value/1000*v.duration;paint()}};
  seen?.observe(v);return box;
}

// окно загрузки файлов
function dropZone(input){
  const list=el('div',{className:'files'});
  const set=files=>{const t=new DataTransfer();files.forEach(x=>t.items.add(x));input.files=t.files;draw()};
  const draw=()=>list.replaceChildren(...[...input.files].map((x,n)=>el('div',{},el('span',{textContent:x.name}),el('small',{textContent:(x.size/1048576).toFixed(1)+' МБ'}),
    btn('✕',()=>set([...input.files].filter((_,k)=>k!==n)),'ghost'))));
  const add=files=>set([...input.files,...[...files].filter(x=>{const ok=TYPES.split(',').includes(x.type)&&x.size<=50*1048576;if(!ok)alert('Не подходит: '+x.name);return ok})].slice(0,5));
  const zone=el('label',{className:'drop'},icon('M12 16V4M7 9l5-5 5 5M4 16v4h16v-4'),el('b',{textContent:'Загрузить файл'}),el('small',{textContent:'Нажмите или перетащите сюда'}),
    el('small',{textContent:'JPG, PNG, WEBP, GIF, MP4, WEBM · до 50 МБ · не больше 5 файлов'}),input);
  input.onchange=()=>{const picked=[...input.files];input.value='';add(picked)};
  let kept=[];input.addEventListener('click',()=>{kept=[...input.files]});
  input.onchange=()=>{const picked=[...input.files];set(kept);add(picked)};
  zone.ondragover=e=>{e.preventDefault();zone.classList.add('over')};zone.ondragleave=()=>zone.classList.remove('over');
  zone.ondrop=e=>{e.preventDefault();zone.classList.remove('over');add(e.dataTransfer.files)};
  return el('div',{},zone,list);
}

// значки разделов
const SICONS=[[/жалоб/i,'M12 3l10 18H2zM12 10v5M12 18v.1'],[/обжал/i,'M12 4v16M5 7h14M5 7l-3 7h6zM19 7l-3 7h6z'],[/правил/i,'M6 3h12v18H6zM9 8h6M9 12h6M9 16h4'],
  [/объявл|новост/i,'M4 10v4h3l9 5V5L7 10zM19 9v6'],[/милиц|полиц/i,'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z'],[/скор|мед/i,'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z'],
  [/админ|прав/i,'M3 10l9-6 9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18'],[/предлож/i,'M9 18h6M10 21h4M12 3a6 6 0 00-3 11v2h6v-2a6 6 0 00-3-11z'],[/.*/,'M4 5h16v11H9l-5 4z']];
const sIcon=s=>icon(SICONS.find(x=>x[0].test(s.name))[1]);

function dropdown(name,options,value){
  const cur=options.find(o=>o[0]===value)||options[0], input=el('input',{type:'hidden',name,value:cur[0]});
  const label=el('span',{textContent:cur[1]}), d=el('details',{className:'dd'},el('summary',{},label,el('i',{className:'chev'})));
  const list=el('div',{},...options.map(([v,t])=>el('button',{type:'button',textContent:t,className:v===cur[0]?'on':'',onclick:e=>{input.value=v;label.textContent=t;[...list.children].forEach(b=>b.classList.toggle('on',b===e.target));d.open=false}})));
  d.append(list);return el('div',{},d,input);
}

// одно окно для всех форм
function modal(title,fields,save){
  const d=el('dialog'), f=el('form');
  for(const x of fields){
    if(x.type==='checks'){f.append(el('fieldset',{},el('legend',{textContent:x.label}),...x.options.map(([v,t])=>el('label',{className:'check'},el('input',{type:'checkbox',name:x.name,value:v,checked:!!x.value?.includes(v)}),t))));continue}
    if(x.type==='files'){const i=fileInput();i.name=x.name;f.append(dropZone(i));
      if(x.value?.length)f.append(el('label',{className:'check'},el('input',{type:'checkbox',name:'drop'}),'Убрать старые вложения'));continue}
    if(x.type==='select'){f.append(el('div',{className:'fl'},el('span',{textContent:x.label}),dropdown(x.name,x.options,x.value)));continue}
    const i=x.type==='area'?el('textarea',{rows:6}):x.type==='select'?el('select',{},...x.options.map(([v,t])=>el('option',{value:v,textContent:t}))):el('input',{type:x.type||'text'});
    i.name=x.name;if(x.value!=null)i.value=x.value;i.required=!!x.req;
    f.append(el('label',{},x.label,i));
  }
  const ok=el('button',{textContent:'Сохранить'});
  f.append(ok,btn('Отмена',()=>d.remove(),'ghost'));
  f.onsubmit=async e=>{e.preventDefault();const data=new FormData(f),v=Object.fromEntries(data);
    fields.filter(x=>x.type==='checks').forEach(x=>v[x.name]=data.getAll(x.name));
    ok.disabled=true;ok.textContent='Загрузка…';
    try{
      for(const x of fields.filter(x=>x.type==='files'))v[x.name]=[...(v.drop?[]:x.value||[]),...await upload(f.elements[x.name].files)];
      delete v.drop;
      if('body' in v&&'title' in v&&!v.title.trim()&&!v.body.trim()&&!v.media?.length)return alert('Добавьте заголовок, текст или файл.');
      await save(v);d.remove();
    }finally{ok.disabled=false;ok.textContent='Сохранить'}};
  d.append(el('div',{className:'bar',textContent:title}),f);d.oncancel=()=>d.remove();document.body.append(d);d.showModal();
}
const F=(name,label,value,type,req)=>({name,label,value,type,req});
const head=(title,...k)=>el('div',{className:'head'},el('h2',{textContent:title}),...k);

function sectionForm(s,parent){
  const opts=Object.values(ROLES).filter(r=>r.key!=='owner').map(r=>[r.key,r.name]);
  modal(s?'Настройки отдела':parent?'Новый раздел':'Новая категория',[F('name','Название',s?.name,'text',1),F('description','Описание',s?.description),
    {name:'view_roles',label:'Кто видит (ничего не отмечено = все)',type:'checks',options:opts,value:s?.view_roles},
    {name:'write_roles',label:'Кто пишет (ничего не отмечено = все вошедшие)',type:'checks',options:opts,value:s?.write_roles}],
  v=>{v.view_roles=v.view_roles.length?v.view_roles:null;v.write_roles=v.write_roles.length?v.write_roles:null;
    return act(s?db.from('sections').update(v).eq('id',s.id):db.from('sections').insert({...v,parent_id:parent?.id??null}))});
}
const sectionMenu=(s,go)=>menu(has('sections')&&['Настройки и права',()=>sectionForm(s)],has('sections')&&!s.parent_id&&['Добавить раздел',()=>sectionForm(null,s)],owner()&&remove('sections','id',s.id,go));
function roleForm(r){
  modal(r?'Роль: '+r.name:'Новая роль',[F('name','Название',r?.name,'text',1),F('color','Цвет',r?.color||'#3b82f6','color'),
    r?.key!=='owner'&&F('rank','Ранг от 1 до 99 (чем больше, тем старше)',r?.rank||30,'number',1),
    r?.key!=='owner'&&{name:'perms',label:'Права',type:'checks',options:PERMS,value:r?.perms}].filter(Boolean),
  v=>act(r?db.from('roles').update(v).eq('key',r.key):db.from('roles').insert({...v,key:'r'+Date.now()})));
}

function newTopic(s){
  const send=(title,body,media)=>act(db.from('topics').insert({section_id:s.id,title,body,...(media?{media}:{})}));
  if(/жалоб/i.test(s.name))return modal('Новая жалоба',[F('mine','Ваш ник в Roblox','','text',1),F('bad','Ник нарушителя','','text',1),F('reason','Причина (какое правило нарушено)','','text',1),
    F('story','Суть жалобы: что произошло и когда','','area',1),F('proof','Ссылка на доказательства (если есть)',''),...attach()],
    v=>send(`Жалоба на ${v.bad.trim()} | ${v.reason.trim()}`.slice(0,120),`Ваш ник в Roblox: ${v.mine}\nНик нарушителя: ${v.bad}\nПричина: ${v.reason}\n\nСуть жалобы:\n${v.story}${v.proof?'\n\nДоказательства: '+v.proof:''}`,v.media));
  modal('Новая тема',[F('title','Название','','text',1),F('body','Сообщение','','area',1),...attach()],v=>send(v.title,v.body,v.media));
}
const views={
async user(id){return [el('div',{className:'card win'},await profileBox(id))]},
async home(){
  const found=(await db.rpc('credits')).data||[];
  const person=([id,nick,role])=>{const p=found.find(x=>x.discord_id===id), name=p?.name||nick;
    return el('a',{className:'person',href:p?'#home':'https://discord.com/users/'+id,target:p?'':'_blank',rel:'noopener',onclick:p?e=>{e.preventDefault();userCard(p.id)}:null},
      face({name,avatar:nick==='Riy'?'av_riy.jpg':'av_mirzobek.jpg'}),el('span',{},el('b',{textContent:name}),el('small',{textContent:role})))};
  const team=el('section',{className:'credits'},el('h4',{textContent:'Команда проекта'}),el('div',{},...[['623491583089705000','Riy','Создатель Tiraspol RP'],['1383969207196192851','Mirzobek','Создатель сайта Tiraspol RP, помощник в разработке']].map(person)));
  const slide=([img,title,sub])=>el('a',{className:'slide',href:'#forum'},el('img',{src:img,alt:''}),el('div',{},el('h3',{textContent:title}),el('span',{textContent:sub})));
  const track=el('div',{className:'track'},...[['t1b.jpg','Служи','Милиция и ДПС'],['t2.jpg','Живи','Город, общение, работа'],['t3b.jpg','Администрация Президента','Государственная служба и кортеж']].map(slide));
  const go=d=>{const w=track.clientWidth,n=(Math.round(track.scrollLeft/w)+d+3)%3;track.scrollTo({left:n*w,behavior:'smooth'})};
  const logo=el('div',{className:'wordmark'});
  logo.innerHTML=`<svg viewBox="0 0 300 70" role="img" aria-label="Tiraspol RP"><defs><linearGradient id="wg" x1="0" x2="1"><stop stop-color="#fff"/><stop offset="1" style="stop-color:var(--acc)"/></linearGradient></defs>
    <path d="M6 8h44v34q0 14-22 22Q6 56 6 42z" fill="none" stroke="url(#wg)" stroke-width="3"/><path d="M17 23h22M28 23v25" stroke="url(#wg)" stroke-width="5" stroke-linecap="round"/>
    <text x="64" y="42" font-size="34" font-weight="800" letter-spacing="-1" fill="url(#wg)">Tiraspol RP</text><text x="66" y="60" font-size="10" letter-spacing="4.5" fill="#8d93a3">ГОРОД НА ДНЕСТРЕ</text></svg>`;
  const about=el('section',{className:'about'},logo,el('p',{textContent:'Сайт сообщества игры Tiraspol RP в Roblox: новости, форум и профили игроков. Не является официальным сайтом Roblox или государственных органов.'}),
    el('div',{},el('a',{href:'#terms',textContent:'Условия использования'}),el('a',{href:'#privacy',textContent:'Политика конфиденциальности'})));
  return [el('div',{className:'title'},el('h1',{textContent:'Тирасполь ждёт тебя'}),el('p',{textContent:'Симулятор жизни в столице Приднестровья'}),
      el('a',{className:'play',href:'https://www.roblox.com/games/135039093293509/Tiraspol-RP',target:'_blank',rel:'noopener',textContent:'Играть'})),
    el('div',{className:'slider'},track,btn('‹',()=>go(-1),'prev'),btn('›',()=>go(1),'next')),team,about];
},
async news(){
  const posts=await run(db.from('posts').select().order('created_at',{ascending:false}));
  const authors=await run(db.from('profiles').select());
  const reacts=await run(db.from('reactions').select());
  const talk=(await db.from('comments').select('*,profiles(*)').order('created_at')).data||[];
  const form=p=>modal(p?'Изменить новость':'Новая новость',[F('title','Заголовок (необязательно)',p?.title),F('body','Текст (необязательно)',p?.body,'area'),...attach(p)],v=>act(p?db.from('posts').update(v).eq('id',p.id):db.from('posts').insert(v)));
  return [el('div',{className:'feed'},head('Новости',has('news')&&btn('+ Написать',()=>form())),
    ...posts.map(p=>{const a=authors.find(x=>x.id===p.author);
      return card(head(p.title,menu((owner()||(has('news')&&p.author===me?.id))&&['Изменить',()=>form(p)],canDel(p.author,a)&&remove('posts','id',p.id))),who(a),text(p.body),gallery(p.media),reactionBar(p.id,reacts.filter(r=>r.post_id===p.id)),comments(p.id,talk.filter(c=>c.post_id===p.id)))}))];
},
async forum(id){
  const all=await run(db.from('sections').select().order('id'));
  const topics=await run(db.from('topics').select('id,section_id,title,status,pinned,created_at,closed_at,profiles(*),replies(id,created_at)').order('created_at',{ascending:false}));
  topics.splice(0,topics.length,...topics.filter(t=>!t.closed_at));
  const day=v=>new Date(v).toLocaleDateString('ru'), name=t=>t.title||'Без названия';
  const row=s=>{const t=topics.filter(t=>t.section_id===s.id),last=t[0];
    const num=(n,l)=>el('div',{className:'num'},el('b',{textContent:n}),el('small',{textContent:l}));
    return el('a',{className:'row',href:'#forum/'+s.id},el('span',{className:'ico'},sIcon(s)),
      el('div',{},el('b',{textContent:s.name}),el('small',{textContent:s.description||''})),num(t.length,'Темы'),num(t.reduce((n,x)=>n+1+x.replies.length,0),'Сообщения'),
      el('div',{className:'last'},el('b',{textContent:last?name(last):'Пока пусто'}),el('small',{textContent:last?last.profiles.name+' · '+day(last.created_at):''})))};
  if(!id){
    const top=all.filter(s=>!s.parent_id), order=['Информация','Жалобы и обращения','Государственные организации','Общение'];
    const pos=s=>(order.indexOf(s.name)+1)||99;
    const found=el('div'),q=el('input',{placeholder:'Поиск по темам…'});
    q.oninput=()=>{const v=q.value.trim().toLowerCase();found.replaceChildren(...(v?topics.filter(t=>t.title.toLowerCase().includes(v)).slice(0,10).map(t=>el('a',{className:'topic',href:'#topic/'+t.id,textContent:name(t)})):[]))};
    return [head('Форум',me&&btn('Закрытые жалобы',closedWindow,'ghost'),has('sections')&&btn('+ Категория',()=>sectionForm())),q,found,
      ...top.sort((a,b)=>pos(a)-pos(b)).map(c=>{const sub=all.filter(x=>x.parent_id===c.id);
        return el('div',{className:'card win'},el('div',{className:'bar'},el('span',{textContent:c.name}),sectionMenu(c)),...(sub.length?sub.map(row):[el('div',{className:'topic',textContent:'Разделов пока нет.'})]))})];
  }
  const s=all.find(x=>x.id==id);if(!s)return [text('Раздел не найден или закрыт для вас')];
  if(!s.parent_id){location.hash='forum';return []}
  const list=topics.filter(t=>t.section_id===s.id).sort((a,b)=>b.pinned-a.pinned);
  const write=me&&(owner()||!s.write_roles||s.write_roles.includes(me.role));
  return [el('a',{href:'#forum',textContent:'Форум'}),head(s.name,write&&btn('+ Создать тему',()=>newTopic(s)),sectionMenu(s,'forum')),
    el('div',{className:'card win'},...list.map(t=>el('a',{className:'thread',href:'#topic/'+t.id},face(t.profiles),
      el('div',{},el('div',{},t.pinned&&badge('Закреплено','#475569'),t.status&&badge(t.status,COLORS[t.status]),el('b',{textContent:name(t)})),el('small',{textContent:t.profiles.name+' · '+day(t.created_at)})),
      el('small',{textContent:'Ответов: '+t.replies.length}))),!list.length&&el('div',{className:'topic',textContent:'Тем пока нет.'}))];
},
async topic(id){
  const t=await run(db.from('topics').select('*,profiles(*),sections(*)').eq('id',id).single());
  const replies=await run(db.from('replies').select('*,profiles(*)').eq('topic_id',id).order('created_at'));
  const write=me&&t.status!=='Закрыто'&&(owner()||!t.sections.write_roles||t.sections.write_roles.includes(me.role));
  const post=(m,tools,n)=>el('article',{className:'post'},el('aside',{},face(m.profiles),who({...m.profiles,avatar:null})),
    el('div',{},el('div',{className:'head'},el('small',{textContent:new Date(m.created_at).toLocaleString('ru')+' · #'+n}),tools),text(m.body),gallery(m.media),write&&btn('Ответить',()=>{area.value+=`> ${m.profiles.name}: ${m.body.slice(0,80)}\n`;area.focus();area.scrollIntoView({block:'center'})},'ghost reply')));
  const tools=menu(
    me&&(t.author===me.id||owner())&&['Изменить',()=>modal('Изменить тему',[F('title','Название',t.title,'text',1),F('body','Сообщение',t.body,'area',1),...attach(t)],v=>act(db.from('topics').update(v).eq('id',t.id)))],
    has('pin')&&[t.pinned?'Открепить':'Закрепить',()=>act(db.rpc('pin_topic',{t:t.id,p:!t.pinned}))],
    has('status')&&['Статус темы',()=>modal('Статус темы',[{name:'s',label:'Статус',type:'select',value:t.status||'',options:[['','Без статуса'],...Object.keys(COLORS).map(k=>[k,k])]}],v=>act(db.rpc('set_status',{t:t.id,s:v.s})))],
    canDel(t.author,t.profiles)&&remove('topics','id',t.id,'forum/'+t.section_id));
  const area=el('textarea',{rows:4,placeholder:'Ваш ответ…'}), files=fileInput(), zone=has('media')&&dropZone(files);
  const send=async()=>{if(!area.value.trim()&&!files.files.length)return;
    const r={body:area.value,topic_id:t.id};if(files.files.length)r.media=await upload(files.files);
    await act(db.from('replies').insert(r))};
  return [el('div',{},el('a',{href:'#forum',textContent:'Форум'}),' / ',el('a',{href:'#forum/'+t.section_id,textContent:t.sections.name})),
    head(t.title||'Без названия',t.status&&badge(t.status,COLORS[t.status]),me&&rank(me.role)>=60&&!t.closed_at&&/жалоб/i.test(t.sections.name)&&btn('Закрыть жалобу',async()=>{if(!confirm('Жалоба решена? Тема исчезнет с форума и через 5 часов удалится.'))return;await run(db.rpc('close_complaint',{t:t.id}));location.hash='forum/'+t.section_id})),
    t.closed_at&&card(text('Жалоба закрыта '+when(t.closed_at)+'. Тема будет удалена через 5 часов после закрытия.')),post(t,tools,1),
    ...replies.map((r,n)=>post(r,menu(canDel(r.author,r.profiles)&&remove('replies','id',r.id)),n+2)),
    write&&card(area,zone,btn('Ответить',e=>{const b=e.target;b.disabled=true;send().finally(()=>b.disabled=false)}))];
},
async profile(){
  if(!me)return [card(text('Войдите, чтобы открыть профиль.'),btn('Войти',authWindow))];
  const mine=await run(db.from('topics').select('id,title').eq('author',me.id).order('created_at',{ascending:false}));
  return [el('div',{className:'card win'},await profileBox(me.id)),head('Мои темы'),
    ...mine.map(t=>card(el('a',{href:'#topic/'+t.id,textContent:t.title||'Без названия'}))),!mine.length&&text('Пока нет тем.')];
},
async team(){
  const list=await run(db.from('profiles').select());
  return [head('Участники'),...list.filter(p=>!p.hidden||p.id===me?.id||owner()).sort((a,b)=>rank(b.role)-rank(a.role)).map(p=>{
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

views.users=async()=>{
  if(!owner())return [text('Только для владельца.')];
  const list=await run(db.rpc('owner_users')), day=d=>d?new Date(d).toLocaleString('ru'):'—';
  return [head('Пользователи: '+list.length),...list.map(u=>card(who(u),el('small',{textContent:`Discord ID: ${u.discord_id||'—'} · регистрация: ${day(u.joined)} · последний вход: ${day(u.last_seen)}`})))];
};
function comments(postId,list){
  const box=el('details',{className:'comments'}), sum=el('summary'), body=el('div');
  const draw=()=>{sum.textContent='Комментарии · '+list.length;
    const q=el('input',{placeholder:'Написать ответ…',maxLength:1000});
    const form=el('form',{},q,el('button',{textContent:'Отправить'}));
    form.onsubmit=async e=>{e.preventDefault();if(!q.value.trim())return;e.submitter.disabled=true;
      const r=await db.from('comments').insert({post_id:postId,body:q.value.trim()}).select('*,profiles(*)').single();
      if(r.error){e.submitter.disabled=false;return alert(r.error.message)}list.push(r.data);draw()};
    body.replaceChildren(...list.map(c=>el('div',{className:'comment'},face(c.profiles),el('div',{},who({...c.profiles,avatar:null}),text(c.body)),
      canDel(c.author,c.profiles)&&btn('✕',async()=>{if(!confirm('Удалить?'))return;await run(db.from('comments').delete().eq('id',c.id));list.splice(list.indexOf(c),1);draw()},'ghost'))),
      me?form:btn('Войдите, чтобы ответить',authWindow,'ghost'))};
  draw();box.append(sum,body);return box;
}
// уведомления и закрытые жалобы
const KINDS={own:'ответил(а) в вашей теме',joined:'ответил(а) в теме, где вы участвуете',closed:'закрыл(а) вашу жалобу'};
const when=v=>new Date(v).toLocaleString('ru');
async function bellCount(){
  const b=document.getElementById('bell');if(!b||!me)return;
  const r=await db.from('notifications').select('id').eq('user_id',me.id).eq('read',false).limit(100);
  b.dataset.n=r.data?.length||'';
}
async function notifyWindow(){
  const list=await run(db.from('notifications').select().eq('user_id',me.id).order('created_at',{ascending:false}).limit(50));
  const topics=await run(db.from('topics').select('id,title')), people=await run(db.from('profiles').select());
  const d=windowBox('Уведомления');
  const again=()=>{d.remove();notifyWindow()};
  const rows=list.map(n=>{const t=topics.find(x=>x.id===n.topic_id), who=people.find(p=>p.id===n.actor);
    return el('a',{className:'topic note-row'+(n.read?'':' new'),href:t?'#topic/'+t.id:'#forum',onclick:()=>{d.remove();db.from('notifications').update({read:true}).eq('id',n.id).then(bellCount)}},
      el('b',{textContent:(who?.name||'Кто-то')+' '+KINDS[n.kind]}),el('small',{textContent:(t?t.title||'Без названия':'Тема недоступна')+' · '+when(n.created_at)}))});
  d.append(el('div',{className:'body'},
    btn('Прочитать все',async()=>{await run(db.from('notifications').update({read:true}).eq('user_id',me.id));bellCount();again()},'ghost'),
    btn('Очистить',async()=>{if(!confirm('Удалить все уведомления?'))return;await run(db.from('notifications').delete().eq('user_id',me.id));bellCount();again()},'ghost'),
    btn('Настройки',async()=>{const p=(await run(db.from('notify_prefs').select().eq('user_id',me.id).maybeSingle()))||{own:true,joined:true,closed:true};d.remove();
      const names=[['own','Ответы в моих темах'],['joined','Ответы в темах, где я участвую'],['closed','Закрытие моей жалобы']];
      modal('Настройки уведомлений',[{name:'on',label:'Присылать',type:'checks',options:names,value:names.map(x=>x[0]).filter(k=>p[k])}],
        v=>run(db.from('notify_prefs').upsert({user_id:me.id,...Object.fromEntries(names.map(([k])=>[k,v.on.includes(k)]))})))},'ghost'),
    ...(rows.length?rows:[text('Новых уведомлений нет.')])));
}
async function closedWindow(){
  const list=(await run(db.from('topics').select('id,title,closed_at').eq('author',me.id).order('created_at',{ascending:false}))).filter(t=>t.closed_at);
  const d=windowBox('Мои закрытые жалобы');
  d.append(el('div',{className:'body'},text('Закрытая жалоба хранится 5 часов, затем удаляется.'),...list.map(t=>{const m=Math.max(0,Math.ceil((new Date(t.closed_at).getTime()+18e6-Date.now())/6e4));
    return el('a',{className:'topic',href:'#topic/'+t.id,onclick:()=>d.remove()},el('b',{textContent:t.title||'Без названия'}),el('small',{textContent:'Удалится через '+Math.floor(m/60)+' ч '+m%60+' мин'}))}),!list.length&&text('Закрытых жалоб нет.')));
}
// документы
const CONTACT='https://discord.com/users/1383969207196192851';
const doc=(title,parts)=>async()=>[card(el('h2',{textContent:title}),el('small',{textContent:'Действует с 24 декабря 2026 года'}),
  ...parts.flatMap(([h,t])=>[el('h3',{textContent:h}),text(t)]),el('p',{},el('a',{href:CONTACT,target:'_blank',rel:'noopener',textContent:'Связаться с администратором сайта (Mirzobek) в Discord'})))];
views.terms=doc('Условия использования',[
  ['О сайте','Это сайт сообщества игры Tiraspol RP в Roblox. Он не является официальным сайтом Roblox, Discord или государственных органов. Все роли, отделы и должности относятся только к игре.'],
  ['Аккаунт','Пользоваться сайтом можно с 13 лет. Если вам нет 16, нужно разрешение родителей. Не передавайте свой аккаунт другим.'],
  ['Что запрещено','Оскорбления, травля, угрозы и разжигание ненависти; материалы 18+ и жестокие сцены; чужие личные данные; спам, боты, вредоносные ссылки; выдача себя за другого; попытки взлома; чужие материалы без разрешения.'],
  ['Ваши публикации','Вы отвечаете за то, что публикуете, и разрешаете показывать это на сайте.'],
  ['Модерация','Администрация может изменить статус темы, удалить публикацию или ограничить доступ за нарушение этих условий. Если не согласны с решением, напишите администратору.'],
  ['Без гарантий','Сайт бесплатный и может временно не работать, а данные могут потеряться. Мы можем менять эти условия и сообщим об этом в новостях.']]);
views.privacy=doc('Политика конфиденциальности',[
  ['Кто отвечает за данные','Администрация сайта Tiraspol RP. Контакт указан внизу страницы.'],
  ['Какие данные мы храним','При входе через Discord: ID, имя, аватар и почту аккаунта. При регистрации: почту, имя и пароль в зашифрованном (хешированном) виде. Также то, что вы добавляете сами: профиль, темы, ответы, реакции и файлы. Даты регистрации и входа, технические записи серверов, включая IP-адрес.'],
  ['Зачем и на каком основании','Чтобы дать вам аккаунт и работу форума (это нужно для оказания услуги) и защищать сайт от спама и взлома (законный интерес).'],
  ['Кто видит данные','Имя, аватар, роль и публикации видны посетителям, в закрытых ветках только тем, у кого есть доступ. Видимость ника Roblox и «О себе» вы выбираете сами. Discord ID и даты входа видит владелец, а администраторы базы могут видеть и почту. Загруженный файл доступен любому, у кого есть прямая ссылка.'],
  ['Сторонние сервисы','Supabase (база, вход, файлы), GitHub Pages (размещение сайта), Discord (вход), jsDelivr (библиотеки), Cloudflare Turnstile (проверка от ботов, если включена). Они могут обрабатывать данные за пределами вашей страны по своим правилам.'],
  ['Хранение в браузере','Сессия входа, цвет сайта, состояние гирлянды и часто используемые смайлики. Рекламы и отслеживания мы не добавляли.'],
  ['Сколько храним','Пока существует аккаунт. Удалить его можно в меню: Конфиденциальность → Удалить аккаунт. Загруженные файлы и резервные копии могут сохраняться дольше, попросите администратора удалить файлы.'],
  ['Ваши права','Вы можете получить копию своих данных, исправить их, удалить, ограничить обработку или возразить против неё. Напишите администратору. Также можно пожаловаться в орган по защите данных своей страны.']]);
let turn=0;
async function render(){
  drawUser();drawSide();
  const n=++turn,[v,id]=(location.hash.slice(1)||'home').split('/');
  document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('on',a.hash==='#'+v));
  try{const nodes=await(views[v]||views.home)(id);if(n===turn){app.replaceChildren(...nodes.filter(Boolean));if(!matchMedia('(prefers-reduced-motion:reduce)').matches)app.animate?.([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:320,easing:'cubic-bezier(.22,1,.36,1)'})}}
  catch(e){app.textContent='Ошибка: '+e.message}
}
async function loadMe(){
  const user=(await db.auth.getSession()).data.session?.user;
  if(user&&!me)await run(db.rpc('ensure_profile'));
  ROLES=Object.fromEntries((await run(db.from('roles').select())).map(r=>[r.key,r]));
  if(!user)return;
  me=await run(db.from('profiles').select().eq('id',user.id).single());
  document.getElementById('auth').textContent='Выйти';
  document.getElementById('rolesTab').hidden=document.getElementById('usersTab').hidden=!owner();
}
document.getElementById('auth').onclick=async()=>{
  if(me){await db.auth.signOut();location.reload()}
  else authWindow();
};
onhashchange=render;
loadMe().catch(console.error).finally(render);
// гирлянда: лампочки создаются один раз, мигает только прозрачность
const g=document.getElementById('garland'),cord=document.getElementById('cord');
const cols=['#ff4d5e','#ffc93c','#35d98a','#4aa8ff','#c86bff'], half=[el('div'),el('div')];g.append(...half);
for(let i=0;i<Math.ceil(screen.width/120);i++)for(let k=0;k<3;k++){const b=el('i'),t=(k+.5)/3;
  b.style.cssText=`--c:${cols[(i*3+k)%5]};left:${i*120+t*120-4}px;top:${44*t*(1-t)+3}px`;half[(i*3+k)%2].append(b)}
try{if(localStorage.getItem('garland')==='off')g.classList.add('off')}catch(e){}
cord.onclick=()=>{cord.classList.remove('pull');void cord.offsetWidth;cord.classList.add('pull');
  const off=g.classList.toggle('off');try{localStorage.setItem('garland',off?'off':'on')}catch(e){}};

document.getElementById('find').onclick=searchWindow;

db.rpc('purge_closed')?.then?.(()=>{},()=>{});
setInterval(()=>{if(!document.hidden)bellCount()},60000);
