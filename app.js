const app=document.getElementById('app');
let DATA={events:[],musicians:[]},loc='all',browseTab='venue',active=null; // active={type:'venue'|'musician',value}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const musByName=()=>Object.fromEntries(DATA.musicians.map(m=>[m.name,m]));
// Scan notes meant for us, not visitors: reworded or dropped on screen, kept in events.json
const pub=s=>{s=String(s??'');return/aggregator/i.test(s)?'':s.replace(/\s*\[verify\]/gi,'').replace(/\s*— source:.*$/i,'').replace(/ in bio$/i,'').replace(/^venue TBC$/i,'Venue TBC').replace(/\bverify (weekly|time)\b/gi,'check before you go').trim()};
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Jerusalem'}); // YYYY-MM-DD, Israel time
const addDays=(d,n)=>{const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
let when=null; // date filter: {key,label,from,to}
function whenRange(key){
  const t=today(),dow=new Date(t+'T12:00:00Z').getUTCDay(); // 0 = Sunday
  if(key==='today')return{key,label:'Today',from:t,to:t};
  if(key==='week')return{key,label:'Next 7 days',from:t,to:addDays(t,6)};
  // weekend = Thursday to Saturday; once it has started, what is left of it
  return{key,label:'This weekend',from:dow>=4?t:addDays(t,4-dow),to:addDays(t,6-dow)};
}
function setWhen(w){
  when=w;
  document.querySelectorAll('[data-when]').forEach(b=>{const on=w?.key===b.dataset.when;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))});
  document.getElementById('datePick').value=w?.key==='date'?w.from:'';
  renderActive();renderCalendar();
}
function showResults(){toggleBrowse(false);document.querySelector('.browse').scrollIntoView()}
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
// Short name for the card. data/short-titles.json has the hand-written ones; new shows are trimmed by rule. The full title is inside the card.
let SHORT={};
function shortTitle(e){
  if(SHORT[e.title])return SHORT[e.title];
  const t=e.title.replace(/^(Jazz Kissa( Hang w\/)?|Jazz at [^:]+):?\s+(?=\S)/i,'').replace(/\s*\([^)]*\)?/g,'').split(/\s[—–]\s|;|,\s*(?=guest|feat|free|w\/|")|\s+"/)[0].replace(/\s+(album (launch|release)|acoustic|solo|live)$/i,'').trim();
  return t||e.title;
}
function card(e){
  const m=musByName()[e.musician],name=shortTitle(e);
  const cc=cityClass(e.city);
  const go=[e.ticketUrl?`<a class="btn" target="_blank" rel="noopener" href="${esc(e.ticketUrl)}">Tickets &amp; details</a>`:'',
    e.postUrl&&e.postUrl!==e.ticketUrl?`<a class="btn" target="_blank" rel="noopener" href="${esc(e.postUrl)}">See the post</a>`:''].join('');
  const venue=pub(e.venue)||'Venue TBC',price=pub(e.price),notes=pub(e.notes);
  const place=e.city&&!venue.toLowerCase().includes(e.city.toLowerCase())?`${venue}, ${e.city}`:venue;
  const info=[notes,e.category==='sacred'?'Sacred & Jewish music':''].filter(Boolean).map(t=>`<p dir="auto">${esc(t)}</p>`).join('');
  const row=(k,v)=>v?`<div><dt>${k}</dt><dd>${v}</dd></div>`:'';
  return`<details class="card card-${cc}"><summary><span class="time${e.time?'':' tbc'}">${esc(e.time||'TBC')}</span>
  <span class="what"><h3 dir="auto">${esc(name)}${cc==='rest'&&e.city&&!name.includes(e.city)?` <span class="place">${esc(e.city)}</span>`:''}</h3></span><span class="more"><span class="more-label">More info</span><span class="plus" aria-hidden="true"></span></span></summary>
  <dl class="info">${name!==e.title?row('Show',`<span dir="auto">${esc(e.title)}</span>`):''}${row('Venue',esc(place))}${row('Info',info)}${row('Cost',esc(price)||'Not listed')}${row('Listen',listenBtn(m))}${row('Links',go||'No link yet, check with the venue')}</dl></details>`;
}
function renderActive(){
  const el=document.getElementById('activeFilter');
  const chip=(type,text)=>`<span class="filter-chip">${esc(text)} <button type="button" data-clear="${type}" aria-label="Clear ${esc(text)}">✕ Clear</button></span>`;
  el.innerHTML=(when?chip('when',when.label):'')+(active?chip('active',(active.type==='venue'?'Venue: ':'Musician: ')+pub(active.value)):'');
  el.hidden=!when&&!active;
  el.querySelectorAll('[data-clear]').forEach(b=>b.onclick=()=>{
    if(b.dataset.clear==='when')setWhen(null);else{active=null;renderActive();renderCalendar()}
  });
}
function renderCalendar(){
  let ev=DATA.events.filter(e=>e.date>=today()&&(!when||(e.date>=when.from&&e.date<=when.to)))
    .filter(e=>loc==='all'||(loc==='rest'?!['Jerusalem','Tel Aviv'].includes(e.city):e.city===loc))
    .filter(e=>!active||(active.type==='venue'?e.venue===active.value:e.musician===active.value));
  if(!ev.length){app.innerHTML='<p class="empty">No shows match. Try another date, city or venue.</p>';return}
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
    renderActive();renderCalendar();showResults();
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
// tap a city to show only it; tap it again to show everything
document.querySelectorAll('#locRow [data-loc]').forEach(b=>b.onclick=()=>{
  loc=loc===b.dataset.loc?'all':b.dataset.loc;
  document.querySelectorAll('#locRow [data-loc]').forEach(x=>{const on=x.dataset.loc===loc;x.classList.toggle('active',on);x.setAttribute('aria-pressed',String(on))});
  renderCalendar();
});
document.getElementById('browseToggle').onclick=()=>toggleBrowse(document.getElementById('browsePanel').hidden);
document.querySelectorAll('[data-when]').forEach(b=>b.onclick=()=>{setWhen(when?.key===b.dataset.when?null:whenRange(b.dataset.when));showResults()});
document.getElementById('datePick').addEventListener('change',e=>{
  const d=e.target.value;
  setWhen(d?{key:'date',label:fmtDate(d),from:d,to:d}:null);
  if(d)showResults();
});
document.getElementById('tabVenue').onclick=()=>setTab('venue');
document.getElementById('tabMusician').onclick=()=>setTab('musician');
document.getElementById('browseFilter').addEventListener('input',renderBrowse);
Promise.all([fetch('data/events.json').then(r=>r.json()),fetch('data/short-titles.json').then(r=>r.json()).catch(()=>({}))]).then(([d,st])=>{DATA=d;SHORT=st;const dp=document.getElementById('datePick');dp.min=today();dp.max=d.events.at(-1)?.date||'';document.getElementById('updated').textContent=d.updated||'';renderCalendar()})
.catch(()=>{app.innerHTML='<p class="empty">Could not load shows. Please refresh.</p>'});
