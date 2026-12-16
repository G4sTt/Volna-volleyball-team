import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Account, { PALETTES } from './Account';
import PlayerInfo from './PlayerInfo';

const emptyForm={number:'',full_name:'',position:'Доигровщик',height_cm:'',country:'Россия',description:''};
const names={Setter:'Связующий','Outside hitter':'Доигровщик',Opposite:'Диагональный','Middle blocker':'Центральный блокирующий',Libero:'Либеро'};

export default function App(){
 const [user,setUser]=useState(null);
 useEffect(()=>{const palette=PALETTES.find(t=>t.id===user?.team_id)||PALETTES.find(t=>t.id==='fukurodani');document.documentElement.dataset.club=palette.id},[user]);
 const [theme,setTheme]=useState(()=>{try{return localStorage.getItem('volna-theme')==='dark'?'dark':'light'}catch{return 'light'}});
 useEffect(()=>{document.documentElement.dataset.theme=theme;try{localStorage.setItem('volna-theme',theme)}catch{}},[theme]);
 const [team,setTeam]=useState(null),[players,setPlayers]=useState([]),[form,setForm]=useState(emptyForm),[message,setMessage]=useState(''),[loading,setLoading]=useState(true),[active,setActive]=useState(0),[selected,setSelected]=useState(null),[photo,setPhoto]=useState(null),[saving,setSaving]=useState(false);
 const wheelTime=useRef(0); const touchStart=useRef(null); const cards=useMemo(()=>Array.from({length:Math.max(12,players.length)},(_,i)=>players[i]||{id:`empty-${i}`,empty:true,number:i+1}),[players]);
 const avg=useMemo(()=>players.length?Math.round(players.reduce((s,p)=>s+p.height_cm,0)/players.length):0,[players]);
 const authSession = useRef({ userId: null });
 const [rosterError, setRosterError] = useState('');
 const rosterRequest = useRef(0);
 const onUserChange = useCallback(nextUser => {
  if (authSession.current.userId !== (nextUser?.id ?? null)) {
   authSession.current = { userId: nextUser?.id ?? null };
   rosterRequest.current += 1;
   setPlayers([]);
   setRosterError('');
   setSelected(null);
   setActive(0);
   setForm(emptyForm);
   setPhoto(null);
   setMessage('');
  }
  setUser(nextUser);
 }, []);
 const load = useCallback(async () => {
  const session = authSession.current;
  if (session.userId === null) { setLoading(false); return; }
  const request = ++rosterRequest.current;
  const isCurrent = () => authSession.current === session && rosterRequest.current === request;
  setLoading(true);
  setRosterError('');
  try {
   const response = await fetch('/api/players', { credentials: 'same-origin', cache: 'no-store' });
   if (!isCurrent()) return;
   if (response.status === 401) { onUserChange(null); return; }
   if (!response.ok) throw new Error();
   const roster = await response.json();
   if (isCurrent()) setPlayers(roster);
  } catch {
   if (isCurrent()) setRosterError('Не удалось загрузить состав. Попробуйте ещё раз.');
  } finally {
   if (isCurrent()) setLoading(false);
  }
 }, [onUserChange]);
 useEffect(() => {
  const controller = new AbortController();
  fetch('/api/team', { signal: controller.signal }).then(response => {
   if (!response.ok) throw new Error();
   return response.json();
  }).then(setTeam).catch(error => {
   if (error.name !== 'AbortError') setMessage('Не удалось загрузить сведения о команде.');
  });
  return () => controller.abort();
 }, []);
 useEffect(() => {
  load();
  return () => { rosterRequest.current += 1; };
 }, [user?.id, load]);
 useEffect(()=>{if(active>=cards.length)setActive(0)},[cards.length,active]);
 function shift(step){setSelected(null);setActive(v=>(v+step+cards.length)%cards.length)}
 function offset(index){let d=index-active;const half=cards.length/2;if(d>half)d-=cards.length;if(d<-half)d+=cards.length;return d}
 async function addPlayer(e){
  e.preventDefault(); const formElement=e.currentTarget; setMessage(''); setSaving(true);
  const body=new FormData();
  Object.entries(form).forEach(([key,value])=>body.append(key,value));
  if(photo)body.append('photo',photo);
  try{
   const r=await fetch('/api/players/with-photo',{method:'POST',headers:{'X-Requested-With':'VolnaApp'},body});
   const result=await r.json();
   if(!r.ok)throw Error(typeof result.detail==='string'?result.detail:'Проверьте данные игрока');
   setForm(emptyForm);setPhoto(null);formElement.reset();setMessage('Игрок добавлен');await load();
  }catch(error){setMessage(error.message||'Не удалось добавить игрока')}finally{setSaving(false)}
 }
 async function remove(id){if(!confirm('Удалить игрока из состава?'))return;const r=await fetch(`/api/players/${id}`,{method:'DELETE',headers:{'X-Requested-With':'VolnaApp'}});if(r.ok){setPlayers(v=>v.filter(p=>p.id!==id));setSelected(null);setMessage('Игрок удалён')}}
 return <main>
  <header className="site-header"><nav aria-label="Основная навигация"><a className="brand" href="#top"><span>V</span> VOLNA</a><div className="nav-actions"><div className="nav-links"><a href="#about">О команде</a><a href="#roster">Состав</a><a href="#manage">Добавить игрока</a></div><button type="button" className="theme-toggle" aria-label={theme==='dark'?'Включить светлую тему':'Включить тёмную тему'} aria-pressed={theme==='dark'} onClick={()=>setTheme(t=>t==='dark'?'light':'dark')}><span aria-hidden="true">{theme==='dark'?'☀':'☾'}</span><span>{theme==='dark'?'Светлая':'Тёмная'}</span></button><a className="header-profile" href="#account" aria-label={user?'Открыть профиль':'Войти или зарегистрироваться'} title={user?`Профиль: ${user.username}`:'Войти или зарегистрироваться'}><span className="header-avatar">{user?.avatar_url?<img src={user.avatar_url} alt=""/>:user?<span className="header-initial">{user.username[0].toUpperCase()}</span>:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M4.5 21v-2a7.5 7.5 0 0 1 15 0v2"/></svg>}</span><span className="header-profile-label">Профиль</span></a></div></nav></header>
  <section className="hero">
      <section className="hero-content" id="top"><div><p className="eyebrow">ВОЛЕЙБОЛ • МОСКВА</p><h1>Поднимаем игру<br/>на новую высоту</h1><p className="lead">Команда «Волна» — скорость, характер и доверие на каждой подаче.</p><a className="primary-button" href="#roster">Познакомиться с составом</a></div><div className="ball"><span>V</span></div></section>
    </section>
  <section className="facts"><article><strong>{team?.founded_year||'—'}</strong><span>год основания</span></article><article><strong>{user?players.length:'—'}</strong><span>игроков в составе</span></article><article><strong>{user&&avg?avg:'—'} см</strong><span>средний рост</span></article><article><strong>{team?.city||'—'}</strong><span>наш город</span></article></section>
  <section className="about-section shell" id="about"><div><p className="eyebrow dark">НАША ФИЛОСОФИЯ</p><h2>Одна команда.<br/>Один ритм.</h2></div><div className="about-copy"><p>{team?.description||'Загрузка…'}</p><dl><div><dt>Главный тренер</dt><dd>{team?.coach||'—'}</dd></div><div><dt>Домашняя арена</dt><dd>{team?.arena||'—'}</dd></div></dl></div></section>
  <section className="roster-section" id="roster"><div className="shell roster-shell"><p className="eyebrow">СОСТАВ</p><div className="section-heading"><h2>Игроки «Волны»</h2>{user&&<p>12 мест в составе. Нажмите на карточку, чтобы раскрыть подробности.</p>}</div>{!user?<div className="login-prompt"><p>Войдите в аккаунт, чтобы увидеть состав команды.</p><a className="primary-button" href="#account">Войти в аккаунт</a></div>:loading?<p>Загрузка…</p>:rosterError?<p role="alert">{rosterError}</p>:<><div className={`carousel-stage ${selected?'has-expanded':''}`} tabIndex={0} aria-label="Карусель игроков" onKeyDown={e=>{if(e.key==='ArrowRight'){e.preventDefault();shift(1)}if(e.key==='ArrowLeft'){e.preventDefault();shift(-1)}if(e.key==='Escape')setSelected(null)}} onTouchStart={e=>{touchStart.current=e.touches[0].clientX}} onTouchEnd={e=>{if(touchStart.current===null)return;const delta=touchStart.current-e.changedTouches[0].clientX;if(Math.abs(delta)>60)shift(delta>0?1:-1);touchStart.current=null}} onWheel={e=>{if(Math.abs(e.deltaY)<12||Date.now()-wheelTime.current<700)return;wheelTime.current=Date.now();shift(e.deltaY>0?1:-1)}}>{cards.map((p,i)=>{const d=offset(i),expanded=selected===p.id;return <article key={p.id} className={`drum-card ${d===0?'is-active':''} ${expanded?'is-expanded':''} ${p.empty?'is-empty':''}`} aria-hidden={Math.abs(d)>2} style={{'--offset':d,'--distance':Math.abs(d),zIndex:20-Math.abs(d),visibility:Math.abs(d)>2?'hidden':'visible'}}><button type="button" className="card-main" tabIndex={d===0?0:-1} aria-expanded={expanded} onClick={()=>{if(d!==0){setSelected(null);setActive(i)}else if(p.empty){document.getElementById('manage').scrollIntoView({behavior:'smooth'})}else setSelected(expanded?null:p.id)}}><span className="player-photo">{p.photo_url?<img src={p.photo_url} alt={p.full_name}/>:<span className="photo-placeholder">{p.empty?'Свободное место':'Фото не установлено'}</span>}</span><span className="card-copy"><small>{p.empty?'СОСТАВ КОМАНДЫ':(names[p.position]||p.position)}</small><strong>{p.empty?'Новый игрок':p.full_name}</strong><span className="meta">{p.empty?'Добавьте игрока в состав':`№ ${p.number} · ${p.height_cm} см`}</span><span className="open-hint">{p.empty?'Добавить игрока +':expanded?'Свернуть ↑':'Подробнее ↓'}</span></span></button><div className="inline-details" inert={!expanded}><div className="inline-details-content" onWheel={event=>event.stopPropagation()} onTouchStart={event=>event.stopPropagation()} onTouchEnd={event=>event.stopPropagation()}>{!p.empty&&<PlayerInfo player={p} canEdit={Boolean(user)} onSaved={updated=>setPlayers(current=>current.map(player=>player.id===updated.id?{...player,description:updated.description}:player))}/>}<dl><div><dt>Рост</dt><dd>{p.height_cm} см</dd></div><div><dt>Страна</dt><dd>{p.country}</dd></div><div><dt>Команда</dt><dd>Волна</dd></div></dl>{user&&<button type="button" className="danger-button" tabIndex={expanded?0:-1} onClick={()=>remove(p.id)}>Удалить игрока</button>}</div></div></article>})}</div><div className="carousel-controls"><button onClick={()=>shift(-1)} aria-label="Предыдущий">←</button><span>{active+1} / {cards.length}</span><button onClick={()=>shift(1)} aria-label="Следующий">→</button></div></>}</div></section>
  <Account user={user} onUserChange={onUserChange}/>
  <section className="manage-section shell" id="manage"><div><p className="eyebrow dark">РАБОТА С БАЗОЙ</p><h2>Добавить игрока</h2></div>{user?<form onSubmit={addPlayer}><label>Номер<input required type="number" min="1" max="99" value={form.number} onChange={e=>setForm({...form,number:e.target.value})}/></label><label>ФИО<input required value={form.full_name} onChange={e=>setForm({...form,full_name:e.target.value})}/></label><label>Амплуа<select value={form.position} onChange={e=>setForm({...form,position:e.target.value})}><option>Доигровщик</option><option>Связующий</option><option>Диагональный</option><option>Центральный блокирующий</option><option>Либеро</option></select></label><label>Рост, см<input required type="number" min="150" max="230" value={form.height_cm} onChange={e=>setForm({...form,height_cm:e.target.value})}/></label><label>Страна<input required value={form.country} onChange={e=>setForm({...form,country:e.target.value})}/></label><label className="player-info-field">Об игроке (необязательно)<textarea rows={4} maxLength={2000} value={form.description} placeholder="Опыт, достижения, сильные стороны игрока…" onChange={e=>setForm({...form,description:e.target.value})}/><span>{form.description.length} / 2000</span></label><label className="photo-field">Фото игрока (необязательно)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{const file=e.target.files?.[0]||null;if(file&&file.size>5*1024*1024){setMessage('Фото должно быть не больше 5 МБ');e.target.value='';setPhoto(null);return}setPhoto(file)}}/><span>JPG, PNG или WebP, до 5 МБ</span></label><button className="primary-button" disabled={saving}>{saving?'Сохранение…':'Добавить в состав'}</button>{message&&<p className="form-message">{message}</p>}</form>:<div className="login-prompt"><p>Войдите, чтобы добавлять игроков и фотографии.</p><a className="primary-button" href="#account">Войти в аккаунт</a></div>}</section>
  <footer><a className="brand" href="#top"><span>V</span> VOLNA</a></footer>
 </main>
}
