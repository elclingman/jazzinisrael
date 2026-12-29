const $=id=>document.getElementById(id),app=$('app');
const PAGE=24;
let DATA={events:[],musicians:[]},MUS={},tab='city',limit=PAGE,active=null; // active={type:'city'|'venue'|'musician',value}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Scan notes meant for us, not visitors: reworded or dropped on screen, kept in events.json
const pub=s=>{s=String(s??'');return/aggregator/i.test(s)?'':s.replace(/\s*\[verify\]/gi,'').replace(/\s*— source:.*$/i,'').replace(/ in bio$/i,'').replace(/^venue TBC$/i,'Venue TBC').replace(/\bverify (weekly|time)\b/gi,'check before you go').trim()};
const today=()=>new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Jerusalem'});
const part=(d,o)=>new Date(d+'T12:00:00').toLocaleDateString('en-GB',o);
// Square details of the artwork used as thumbnails: [x, y, zoom]
const CROPS=[['22%','6%','330%'],['100%','0%','300%'],['34%','62%','300%'],['88%','40%','330%'],['100%','84%','320%'],['0%','20%','360%'],['58%','26%','340%'],['0%','100%','330%'],['74%','12%','380%'],['60%','92%','340%']];
let PICS={photos:{},venuePhotos:{},art:{}};
// A photo of the artist, then of the venue, then the artist's instrument; otherwise a detail of the artwork
function picture(e){
  const photo=PICS.photos[e.musician]||PICS.venuePhotos[e.venue];
  if(photo)return'assets/photos/'+photo;
  const art=PICS.art[e.musician];
  return art?`assets/shows/${art}.webp`:'';
}
const upcoming=()=>DATA.events.filter(e=>e.date>=today());

function listen(m){
  const [url,name]=m?.spotify?[m.spotify,'Spotify']:m?.youtube?[m.youtube,'YouTube']:[];
  return url?`<a class="btn" target="_blank" rel="noopener" href="${esc(url)}">Listen on ${name}</a>`:'';
}
function show(e){
  const venue=pub(e.venue)||'Venue TBC',price=pub(e.price),notes=pub(e.notes),[x,y,z]=e.crop,pic=picture(e);
  const row=(k,v)=>v?`<div><dt>${k}</dt><dd>${v}</dd></div>`:'';
  const links=[e.ticketUrl?`<a class="btn main" target="_blank" rel="noopener" href="${esc(e.ticketUrl)}">Tickets</a>`:'',
    e.postUrl&&e.postUrl!==e.ticketUrl?`<a class="btn" target="_blank" rel="noopener" href="${esc(e.postUrl)}">See the post</a>`:'',listen(MUS[e.musician])].join('');
  return`<details class="show"><summary>
  <span class="thumb" style="--x:${x};--y:${y};--z:${z}" aria-hidden="true">${pic?`<img src="${esc(pic)}" alt="" loading="lazy">`:''}</span>
  <span class="when">${part(e.date,{month:'short'}).slice(0,3)}<b>${+e.date.slice(8)}</b><small>${part(e.date,{weekday:'short'})}</small></span>
  <span class="what"><h3 dir="auto">${esc(e.title)}</h3>${e.city?`<span class="city">${esc(e.city)}</span>`:''}
  <span class="meta"><span>${esc(e.time||'Time TBC')}</span><i></i><span class="venue" dir="auto">${esc(venue)}</span><span class="plus" aria-hidden="true"></span></span></span></summary>
  <dl class="info">${row('Venue',esc(venue))}${row('Info',[notes,e.category==='sacred'?'Sacred and Jewish music':''].filter(Boolean).map(t=>`<p dir="auto">${esc(t)}</p>`).join(''))}${row('Cost',esc(price)||'Not listed')}
  <div class="links">${links||'No link yet, check with the venue'}</div></dl></details>`;
}
function render(){
  const all=upcoming().filter(e=>!active||e[active.type]===active.value);
  app.innerHTML=all.length?all.slice(0,limit).map(show).join(''):'<p class="empty">No upcoming shows here yet. Try another city.</p>';
  $('showMore').hidden=all.length<=limit;
  $('sub').textContent=`${all.length} show${all.length===1?'':'s'}${active?'':' across Israel'}`;
  const pills=[...document.querySelectorAll('[data-city]')];
  const on=pills.find(b=>active?active.type==='city'&&b.dataset.city===active.value:!b.dataset.city);
  pills.forEach(b=>{b.classList.toggle('active',b===on);b.setAttribute('aria-pressed',String(b===on))});
  const chip=$('activeFilter');chip.hidden=!!on;
  if(!on){chip.innerHTML=`<span dir="auto">${esc(pub(active.value))}</span><button type="button">Show all</button>`;chip.lastChild.onclick=()=>pick(null)}
}
function pick(a,scroll){
  active=a;limit=PAGE;toggleBrowse(false);render();
  if(scroll||$('shows').getBoundingClientRect().top<0)$('shows').scrollIntoView();
}
function renderBrowse(){
  const q=$('browseFilter').value.trim().toLowerCase(),counts=new Map();
  for(const e of upcoming())if(e[tab])counts.set(e[tab],(counts.get(e[tab])||0)+1);
  const items=[...counts].filter(([n])=>n.toLowerCase().includes(q)).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  $('browseList').innerHTML=items.map(([n,c])=>`<button type="button" data-value="${esc(n)}"><span dir="auto">${esc(pub(n)||n)}</span><small>${c} show${c===1?'':'s'}</small></button>`).join('')||'<p class="empty">Nothing matches.</p>';
}
function setTab(t){
  tab=t;document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===t)));
  $('browseFilter').value='';$('browseFilter').placeholder=`Find a ${t}`;renderBrowse();
}
function toggleBrowse(open){
  $('browsePanel').hidden=!open;$('browseToggle').setAttribute('aria-expanded',String(open));
  if(open)renderBrowse();
}
document.querySelectorAll('[data-city]').forEach(b=>b.onclick=()=>pick(b.dataset.city?{type:'city',value:b.dataset.city}:null));
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>setTab(b.dataset.tab));
$('browseList').onclick=e=>{const b=e.target.closest('button');if(b)pick({type:tab,value:b.dataset.value},true)};
$('browseToggle').onclick=()=>toggleBrowse($('browsePanel').hidden);
$('browseFilter').oninput=renderBrowse;
$('showMore').onclick=()=>{limit+=PAGE;render()};
Promise.all([fetch('../data/events.json').then(r=>r.json()),fetch('pictures.json').then(r=>r.json()).catch(()=>PICS)]).then(([d,p])=>{
  PICS=p;
  DATA=d;MUS=Object.fromEntries(d.musicians.map(m=>[m.name,m]));
  d.events.forEach((e,i)=>e.crop=/Kissa/i.test(e.venue)?CROPS[1]:CROPS[i%CROPS.length]);render();
}).catch(()=>{app.innerHTML='<p class="empty">Could not load shows. Please refresh.</p>'});
