const app=document.getElementById('app');
let DATA={events:[],musicians:[]},cat='all',loc='all',place='';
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
  <h3>${esc(e.title)}</h3>
  <p class="meta">${esc(e.time||'Time TBC')} · ${esc(e.venue||'Venue TBC')}${e.city?', '+esc(e.city):''}${e.price?' · '+esc(e.price):''}</p>
  ${e.notes?`<p class="meta">${esc(e.notes)}</p>`:''}<div class="links">${links}</div></article>`;
}
function renderCalendar(){
  const today=new Date().toISOString().slice(0,10);
  let ev=DATA.events.filter(e=>e.date>=today)
    .filter(e=>cat==='all'||e.category===cat)
    .filter(e=>loc==='all'||(loc==='rest'?!['Jerusalem','Tel Aviv'].includes(e.city):e.city===loc))
    .filter(e=>!place||`${e.venue||''} ${e.city||''}`.toLowerCase().includes(place));
  if(!ev.length){app.innerHTML='<p class="empty">No shows match — try another filter.</p>';return}
  let html='',last='';
  for(const e of ev){if(e.date!==last){html+=`<h2 class="date">${fmtDate(e.date)}</h2>`;last=e.date}html+=card(e)}
  app.innerHTML=html;
}
document.querySelectorAll('#catRow [data-cat]').forEach(b=>b.onclick=()=>{cat=b.dataset.cat;document.querySelectorAll('#catRow [data-cat]').forEach(x=>x.classList.toggle('active',x===b));renderCalendar()});
document.querySelectorAll('#locRow [data-loc]').forEach(b=>b.onclick=()=>{loc=b.dataset.loc;document.querySelectorAll('#locRow [data-loc]').forEach(x=>x.classList.toggle('active',x===b));renderCalendar()});
document.getElementById('placeSearch').addEventListener('input',e=>{place=e.target.value.trim().toLowerCase();renderCalendar()});
fetch('data/events.json').then(r=>r.json()).then(d=>{DATA=d;document.getElementById('updated').textContent=d.updated||'';renderCalendar()})
.catch(()=>{app.innerHTML='<p class="empty">Could not load shows. Please refresh.</p>'});
