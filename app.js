const app=document.getElementById('app');
let DATA={events:[],musicians:[]},loc='all',browseTab='venue',active=null; // active={type:'venue'|'musician',value}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const musByName=()=>Object.fromEntries(DATA.musicians.map(m=>[m.name,m]));
// Scan notes meant for us, not visitors: reworded or dropped on screen, kept in events.json
const pub=s=>{s=String(s??'');return/aggregator/i.test(s)?'':s.replace(/\s*\[verify\]/gi,'').replace(/\s*— source:.*$/i,'').replace(/ in bio$/i,'').replace(/^venue TBC$/i,'Venue TBC').replace(/\bverify (weekly|time)\b/gi,'check before you go').trim()};
const today=()=>new Date().toISOString().slice(0,10);
function fmtDate(d){return new Date(d+'T12:00:00').toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}
function listenBtn(m){
  if(!m)return'';
  if(m.spotify)return`<a class="btn spotify" target="_blank" rel="noopener" href="${esc(m.spotify)}">Spotify</a>`;
  if(m.youtube)return`<a class="btn youtube" target="_blank" rel="noopener" href="${esc(m.youtube)}">YouTube</a>`;
  return'';
}
function cityClass(city){
  if(city==='Jerusalem')return'jerusalem';
  if(city==='Tel Aviv')return'tel-aviv';
  return'rest';
}
function card(e){
  const m=musByName()[e.musician];
  const cc=cityClass(e.city);
  const go=[e.ticketUrl?`<a class="btn" target="_blank" rel="noopener" href="${esc(e.ticketUrl)}">Tickets &amp; details</a>`:'',
    e.postUrl&&e.postUrl!==e.ticketUrl?`<a class="btn" target="_blank" rel="noopener" href="${esc(e.postUrl)}">See the post</a>`:''].join('');
  const venue=pub(e.venue)||'Venue TBC',price=pub(e.price),notes=pub(e.notes);
  const place=e.city&&!venue.toLowerCase().includes(e.city.toLowerCase())?`${venue}, ${e.city}`:venue;
  const info=[notes,e.category==='sacred'?'Sacred & Jewish music':''].filter(Boolean).map(t=>`<p dir="auto">${esc(t)}</p>`).join('');
  const row=(k,v)=>v?`<div><dt>${k}</dt><dd>${v}</dd></div>`:'';
  return`<details class="card card-${cc}"><summary><span class="time${e.time?'':' tbc'}">${esc(e.time||'TBC')}</span>
  <span class="what"><h3 dir="auto">${esc(e.title)}${cc==='rest'&&e.city&&!e.title.includes(e.city)?` <span class="place">${esc(e.city)}</span>`:''}</h3></span><span class="more"><span class="more-label">More info</span><span class="plus" aria-hidden="true"></span></span></summary>
  <dl class="info">${row('Venue',esc(place))}${row('Info',info)}${row('Cost',esc(price)||'Not listed')}${row('Listen',listenBtn(m))}${row('Links',go||'No link yet, check with the venue')}</dl></details>`;
}
function renderActive(){
  const el=document.getElementById('activeFilter');
  if(!active){el.hidden=true;el.innerHTML='';return}
  el.hidden=false;
  el.innerHTML=`<span class="filter-chip">${active.type==='venue'?'Venue':'Musician'}: ${esc(pub(active.value))} <button id="clearFilter" type="button" aria-label="Clear filter">✕ Clear</button></span>`;
  document.getElementById('clearFilter').onclick=()=>{active=null;renderActive();renderCalendar()};
}
function renderCalendar(){
  let ev=DATA.events.filter(e=>e.date>=today())
    .filter(e=>loc==='all'||(loc==='rest'?!['Jerusalem','Tel Aviv'].includes(e.city):e.city===loc))
    .filter(e=>!active||(active.type==='venue'?e.venue===active.value:e.musician===active.value));
  if(!ev.length){app.innerHTML='<p class="empty">No shows match — try another filter.</p>';return}
  let html='',last='';
  for(const e of ev){if(e.date!==last){html+=`${last?'</div>':''}<h2 class="date">${fmtDate(e.date)}</h2><div class="day">`;last=e.date}html+=card(e)}
  html+='</div>';
  app.innerHTML=html;
}
function browseItems(){
  const counts=new Map();
  for(const e of DATA.events){if(e.date<today())continue;const k=browseTab==='venue'?e.venue:e.musician;if(k)counts.set(k,(counts.get(k)||0)+1)}
  return[...counts.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
}
function renderBrowse(){
  const q=document.getElementById('browseFilter').value.trim().toLowerCase();
  const items=browseItems().filter(([n])=>!q||n.toLowerCase().includes(q));
  document.getElementById('browseList').innerHTML=items.length
    ?items.map(([n,c])=>`<button type="button" class="browse-item${active&&active.type===browseTab&&active.value===n?' selected':''}" data-value="${esc(n)}"><span>${esc(pub(n))}</span><span class="count">${c} show${c===1?'':'s'}</span></button>`).join('')
    :'<p class="empty">Nothing matches.</p>';
  document.querySelectorAll('.browse-item').forEach(b=>b.onclick=()=>{
    active={type:browseTab,value:b.dataset.value};
    toggleBrowse(false);renderActive();renderCalendar();
    window.scrollTo({top:0,behavior:'smooth'});
  });
}
function setTab(tab){
  browseTab=tab;
  for(const [id,t] of[['tabVenue','venue'],['tabMusician','musician']]){
    const el=document.getElementById(id);el.classList.toggle('active',t===tab);el.setAttribute('aria-selected',String(t===tab));
  }
  const f=document.getElementById('browseFilter');f.placeholder=tab==='venue'?'Find a venue…':'Find a musician…';f.value='';
  renderBrowse();
}
function toggleBrowse(open){
  const panel=document.getElementById('browsePanel'),btn=document.getElementById('browseToggle');
  panel.hidden=!open;btn.setAttribute('aria-expanded',String(open));btn.classList.toggle('active',open);
  if(open)renderBrowse();
}
document.querySelectorAll('#locRow [data-loc]').forEach(b=>b.onclick=()=>{loc=b.dataset.loc;document.querySelectorAll('#locRow [data-loc]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b))});renderCalendar()});
document.getElementById('browseToggle').onclick=()=>toggleBrowse(document.getElementById('browsePanel').hidden);
document.getElementById('tabVenue').onclick=()=>setTab('venue');
document.getElementById('tabMusician').onclick=()=>setTab('musician');
document.getElementById('browseFilter').addEventListener('input',renderBrowse);
fetch('data/events.json').then(r=>r.json()).then(d=>{DATA=d;document.getElementById('updated').textContent=d.updated||'';renderCalendar()})
.catch(()=>{app.innerHTML='<p class="empty">Could not load shows. Please refresh.</p>'});
document.getElementById('signupForm').addEventListener('submit',e=>{
  e.preventDefault();
  const f=new FormData(e.target);
  const body=['Name: '+f.get('name'),'Type: '+f.get('type'),'Instagram/Facebook: '+f.get('social'),'City: '+f.get('city'),'Note: '+(f.get('note')||'')].join('\n');
  location.href='mailto:elclingman@gmail.com?subject='+encodeURIComponent('Add us to Jazz in Israel')+'&body='+encodeURIComponent(body);
});
