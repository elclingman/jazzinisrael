const app=document.getElementById('app');
let DATA={events:[],musicians:[]},cat='all',loc='all',view='calendar',musician=null;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const musByName=()=>Object.fromEntries(DATA.musicians.map(m=>[m.name,m]));
function fmtDate(d){return new Date(d+'T12:00:00').toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}
function listenBtn(m){
  if(!m)return'';
  if(m.spotify)return`<a class="btn spotify" target="_blank" rel="noopener" href="${esc(m.spotify)}">▶ Spotify</a>`;
  if(m.youtube)return`<a class="btn youtube" target="_blank" rel="noopener" href="${esc(m.youtube)}">▶ YouTube</a>`;
  return'';
}
function card(e){
  const m=musByName()[e.musician];
  const links=[listenBtn(m),
    e.postUrl?`<a class="btn" target="_blank" rel="noopener" href="${esc(e.postUrl)}">See the post</a>`:'',
    e.ticketUrl?`<a class="btn" target="_blank" rel="noopener" href="${esc(e.ticketUrl)}">Tickets &amp; details</a>`:''].join('');
  return`<article class="card"><span class="tag">${e.category==='sacred'?'Sacred & Jewish':'Jazz'}</span>
  <h3><a class="musician-link" data-musician="${esc(e.musician)}">${esc(e.title)}</a></h3>
  <p class="meta">${esc(e.time||'Time TBC')} · ${esc(e.venue||'Venue TBC')}${e.city?', '+esc(e.city):''}${e.price?' · '+esc(e.price):''}</p>
  ${e.notes?`<p class="meta">${esc(e.notes)}</p>`:''}<div class="links">${links}</div></article>`;
}
function renderCalendar(){
  const today=new Date().toISOString().slice(0,10);
  let ev=DATA.events.filter(e=>e.date>=today)
    .filter(e=>cat==='all'||e.category===cat)
    .filter(e=>loc==='all'||(loc==='rest'?!['Jerusalem','Tel Aviv'].includes(e.city):e.city===loc));
  if(!ev.length){app.innerHTML='<p class="empty">No shows match — try another filter.</p>';return}
  let html='',last='';
  for(const e of ev){if(e.date!==last){html+=`<h2 class="date">${fmtDate(e.date)}</h2>`;last=e.date}html+=card(e)}
  app.innerHTML=html;bindMusicians();
}
function renderMusicians(){
  const counts={};DATA.events.forEach(e=>counts[e.musician]=(counts[e.musician]||0)+1);
  app.innerHTML=`<h2 class="date">Musicians</h2><div class="grid">${DATA.musicians.map(m=>`
    <div class="mcard" data-musician="${esc(m.name)}"><div class="avatar">${esc(m.name[0]||'♪')}</div>
    <h3>${esc(m.name)}</h3><p class="meta">${m.category==='sacred'?'Sacred & Jewish':'Jazz'} · ${counts[m.name]||0} upcoming show${counts[m.name]===1?'':'s'}</p>
    <div class="links">${listenBtn(m)}</div></div>`).join('')}</div>`;
  bindMusicians();
}
function renderMusician(name){
  const m=musByName()[name]||{name,category:'jazz'};
  const today=new Date().toISOString().slice(0,10);
  const ev=DATA.events.filter(e=>e.musician===name&&e.date>=today);
  app.innerHTML=`<button class="pill back" id="backBtn">← All shows</button>
  <h2 class="date">${esc(name)}</h2><div class="links">${listenBtn(m)}
  ${m.spotify&&m.youtube?`<a class="btn youtube" target="_blank" rel="noopener" href="${esc(m.youtube)}">▶ YouTube</a>`:''}</div>
  ${ev.length?ev.map(e=>`<p class="meta" style="margin-top:18px">${fmtDate(e.date)}</p>${card(e)}`).join(''):'<p class="empty">No upcoming shows listed right now — check back after the next scan.</p>'}`;
  document.getElementById('backBtn').onclick=()=>{view='calendar';renderCalendar()};
  bindMusicians();
}
function bindMusicians(){document.querySelectorAll('[data-musician]').forEach(el=>el.onclick=ev=>{if(ev.target.closest('a.btn'))return;musician=el.dataset.musician;view='musician';renderMusician(musician);window.scrollTo(0,0)})}
document.querySelectorAll('#catRow [data-cat]').forEach(b=>b.onclick=()=>{cat=b.dataset.cat;document.querySelectorAll('#catRow [data-cat]').forEach(x=>x.classList.toggle('active',x===b));view='calendar';renderCalendar()});
document.querySelectorAll('#locRow [data-loc]').forEach(b=>b.onclick=()=>{loc=b.dataset.loc;document.querySelectorAll('#locRow [data-loc]').forEach(x=>x.classList.toggle('active',x===b));view='calendar';renderCalendar()});
document.getElementById('musiciansBtn').onclick=()=>{view='musicians';renderMusicians();window.scrollTo(0,0)};
fetch('data/events.json').then(r=>r.json()).then(d=>{DATA=d;document.getElementById('updated').textContent=d.updated||'';renderCalendar()})
.catch(()=>{app.innerHTML='<p class="empty">Could not load shows. Please refresh.</p>'});
