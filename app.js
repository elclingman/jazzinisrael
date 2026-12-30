// ---- Language. English by default; ?lang=he shows the Hebrew site and the choice is remembered. The first line of <body> has already set <html lang>.
const HE=document.documentElement.lang==='he',L=HE?'he-IL':'en-GB';
const T=(en,he)=>HE?he:en;
let HEB={names:{},venues:{},cities:{},notes:{},about:{}}; // data/he.json; anything missing stays in English
const nm=s=>HE&&HEB.names[s]||s,vn=s=>HE&&HEB.venues[s]||s,ct=s=>HE&&HEB.cities[s]||s;
if(HE){
  document.title='jazzinisrael. לוח הופעות הג׳אז של ישראל';
  document.querySelectorAll('[data-he]').forEach(e=>e.innerHTML=e.dataset.he);
  document.querySelectorAll('[data-he-label]').forEach(e=>e.setAttribute('aria-label',e.dataset.heLabel));
}
const app=document.getElementById('app');
let DATA={events:[],musicians:[]},loc='all',venue=null,musician=null,menu=null; // what is chosen; menu = the open pull-down
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const musByName=()=>Object.fromEntries(DATA.musicians.map(m=>[m.name,m]));
// Scan notes meant for us, not visitors: reworded or dropped on screen, kept in events.json
const pub=s=>{s=String(s??'');return/aggregator/i.test(s)?'':s.replace(/\s*\[verify\]/gi,'').replace(/\s*— source:.*$/i,'').replace(/ TBC in listing\)/i,' TBC)').replace(/ in bio$/i,'').replace(/^venue TBC$/i,'Venue TBC').replace(/\bverify (weekly|time)\b/gi,'check before you go').trim()};
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Jerusalem'}); // YYYY-MM-DD, Israel time
const addDays=(d,n)=>{const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
let when=null; // date filter: {key,label,from,to}
function whenRange(key){
  const t=today(),dow=new Date(t+'T12:00:00Z').getUTCDay(); // 0 = Sunday
  if(key==='today')return{key,label:T('Today','היום'),from:t,to:t};
  if(key==='week')return{key,label:T('Next 7 days','7 הימים הקרובים'),from:t,to:addDays(t,6)};
  // weekend = Thursday to Saturday; once it has started, what is left of it
  return{key,label:T('This weekend','סוף השבוע'),from:dow>=4?t:addDays(t,4-dow),to:addDays(t,6-dow)};
}
function fmtDate(d){return new Date(d+'T12:00:00').toLocaleDateString(L,{weekday:'long',day:'numeric',month:'long'})}
function listenBtn(m){
  if(!m)return'';
  if(m.spotify)return`<a class="btn spotify"${tab(m.spotify)} rel="noopener" href="${link(m.spotify)}">Spotify</a>`;
  if(m.youtube)return`<a class="btn youtube"${tab(m.youtube)} rel="noopener" href="${link(m.youtube)}">YouTube</a>`;
  return'';
}
function cityClass(city){
  if(city==='Jerusalem')return'jerusalem';
  if(city==='Tel Aviv')return'tel-aviv';
  return'rest';
}
// Notes from the scan mix useful info with where it was found; visitors only get the useful part
function publicNote(n){
  n=String(n??'');
  if(/check door time/i.test(n))return'Start time to be confirmed, check before you go';
  return n.split(/\s*;\s*/).filter(p=>!/makore|bandsintown|goshow|bonire|kartisim|bravo|\bogo\b|radar|aggregator|listing|facebook|venue site|venue post|\[verify\]|source:/i.test(p)).join('; ')
    .replace(/^Recurring (Sun|Mon|Tues|Wednes|Thurs|Fri|Satur)days?( jam)?\s*(— verify.*)?$/i,(m,d,j,v)=>`Every ${d}day`+(v?', check the time before you go':''));
}
// data/about.json: one line on the act or the night. "shows" (by full title) wins over "artists" (by musician).
let ABOUT={artists:{},shows:{}};
// Hand-written lines win; then the event's own "about" from the scan, unless it says nothing new. A line cut off with "…" loses its unfinished sentence.
function aboutOf(e){
  const own=ABOUT.shows?.[e.title]||ABOUT.artists?.[e.musician];
  if(own)return own;
  let t=String(e.about??'').trim();
  if(/plays a live jazz set\.?$/i.test(t))return'';
  if(/(…|\.\.\.)$/.test(t)){const i=Math.max(t.lastIndexOf('. '),t.lastIndexOf('! '));t=i>30?t.slice(0,i+1):t}
  return t;
}
// One short name per venue, however the scan spelled it
function venueName(e){
  const v=pub(e.venue).replace(/\s*—.*$/,'').replace(/\s*\(.*$/,'').replace(/^Tel Aviv (Museum|Music Center),\s*/,'').split(',')[0]
    .replace(/^Amama Jazz Room$/,'Amama').replace(/^HaOgen Jaffa Port$/,'HaOgen').replace(/^Hoodna Bar$/,'Hoodna').replace(/^HaYesod$/,'HaYesod 4').trim();
  return/^venue TBC/i.test(v)?'':v;
}
// Names for the musician menu: the act without the "sings", "tribute" or guest part. null = not a musician
const ACT={'Amama Jazz Room':null,'Jazz on the Edge Festival':null,'Red Sea Jazz Festival — winter edition':null,'Black Florentin Silvester street party':null,'Breslev Jazz jam session':null,'Rimon Jam with Anat Cohen':'Anat Cohen','JAMAMA jam led by Yuval Drabkin':'Yuval Drabkin','Speak No Evil: Wayne Shorter tribute, Eyal Hai quintet':'Eyal Hai','HaTeimaniot: Efrat Kal tribute to Yemenite divas':'Efrat Kal','Anna Spitz Streisand tribute':'Anna Spitz','Gil Shohat Beethoven recital':'Gil Shohat','HaPolanim McCartney tribute':'HaPolanim','Ordinary Men Pink Floyd tribute':'Ordinary Men'};
function actName(e){
  const m=String(e.musician??'');
  if(m in ACT)return ACT[m]||'';
  return m.replace(/\s*\[[^\]]*\]/g,'').replace(/\s*\(.*$/,'').split(/;|\s[—–]\s|,\s*(?=guest|free)|,[^,]*tribute$|,$|\s+"/)[0].replace(/\s+(sings\b.*|solo|acoustic|full|vinyl launch|third-album preview|first band show)$/i,'').trim();
}
// Venue line on the card: short venue name and city, each said once
function whereLine(e){
  const city=e.city||'';
  const v=venueName(e);
  if(!v)return ct(city)||T('Venue TBC','המקום יפורסם');
  return !city||v.toLowerCase().includes(city.toLowerCase())?(HEB.cities[v]?ct(v):vn(v)):`${vn(v)}, ${ct(city)}`;
}
// On phones, links to apps open without a new tab, which is what lets the app take over from the browser
const touch=matchMedia('(hover: none) and (pointer: coarse)').matches,android=/Android/i.test(navigator.userAgent);
const tab=u=>touch&&/^https:\/\/([\w-]+\.)?(instagram\.com|spotify\.com|youtube\.com|youtu\.be)\//.test(u)?'':' target="_blank"';
const link=u=>esc(String(u).replace(/^https:\/\/instagram\.com\//,'https://www.instagram.com/'));
// Android needs to be told which app; without Instagram installed it falls back to the website
document.addEventListener('click',ev=>{
  const a=android&&ev.target.closest('a[href*="instagram.com/"]');
  if(!a)return;
  ev.preventDefault();
  location.href=`intent://${a.href.replace(/^https:\/\//,'')}#Intent;scheme=https;package=com.instagram.android;S.browser_fallback_url=${encodeURIComponent(a.href)};end`;
});
// Short name for the card. data/short-titles.json has the hand-written ones; new shows are trimmed by rule. The full title is inside the card.
let SHORT={};
function shortTitle(e){
  if(SHORT[e.title])return SHORT[e.title];
  const t=e.title.replace(/^(Jazz Kissa( Hang w\/)?|Jazz at [^:]+):?\s+(?=\S)/i,'').replace(/\s*\([^)]*\)?/g,'').split(/\s[—–]\s|;|,\s*(?=guest|feat|free|w\/|")|\s+"/)[0].replace(/\s+(album (launch|release)|acoustic|solo|live)$/i,'').trim();
  return t||e.title;
}
const priceHe=p=>p.replace(/^free/i,'חינם').replace(/^from\s*/i,'החל מ-').replace(/^on sale soon$/i,'בקרוב במכירה').replace(/^sold out$/i,'אזלו הכרטיסים').replace(/\bNIS\b/,'₪').replace('door','בכניסה').replace('with drink','עם משקה').replace('Digitell','דיגיתל').replace(/₪\s*([\d–-]+)/,'$1 ₪').replace(/^~/,'בערך ');
function card(e){
  const m=musByName()[e.musician],en=shortTitle(e),name=HE&&e.titleHe||nm(en);
  const cc=cityClass(e.city);
  const go=[e.ticketUrl?`<a class="btn"${tab(e.ticketUrl)} rel="noopener" href="${link(e.ticketUrl)}">${T('Tickets &amp; details','כרטיסים ופרטים')}</a>`:'',
    e.postUrl&&e.postUrl!==e.ticketUrl?`<a class="btn"${tab(e.postUrl)} rel="noopener" href="${link(e.postUrl)}">${/instagram\.com/.test(e.postUrl)?T('See the post on Instagram','לפוסט באינסטגרם'):T('Event page','לעמוד האירוע')}</a>`:''].join('');
  const venue=pub(e.venue)||'Venue TBC',price=pub(e.price).replace(/\s*\([^)]*(known|verify)[^)]*\)/i,'').replace(/^free$/i,'Free'),note=publicNote(e.notes),notes=HE&&HEB.notes[note]||note,own=aboutOf(e),about=HE&&(HEB.about[own]||e.aboutHe)||own;
  const place=HE&&HEB.venues[venueName(e)]?whereLine(e):!pub(e.venue)?whereLine(e):e.city&&!venue.toLowerCase().includes(e.city.toLowerCase())?`${venue}, ${ct(e.city)}`:venue;
  const info=[notes,e.category==='sacred'?T('Sacred & Jewish music','מוזיקה יהודית ופיוט'):''].filter(Boolean).map(t=>`<p dir="auto">${esc(t)}</p>`).join('');
  const row=(k,v)=>v?`<div><dt>${k}</dt><dd>${v}</dd></div>`:'';
  return`<details class="card card-${cc}"><summary><span class="time${e.time?'':' tbc'}">${esc(e.time||T('TBC','יפורסם'))}</span>
  <span class="what"><h3 dir="auto">${esc(name)}</h3><span class="place" dir="auto">${esc(whereLine(e))}</span></span><span class="more"><span class="more-label">${T('More info','פרטים')}</span><span class="plus" aria-hidden="true"></span></span></summary>
  <dl class="info">${e.image&&/^https:/.test(e.image)&&!ABOUT.noPoster?.includes(e.title)?`<div class="poster"><img src="${esc(e.image)}" alt="${T('Poster for','כרזה של')} ${esc(name)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"></div>`:''}${about?`<div class="about"><dt>${T('About','תיאור')}</dt><dd dir="auto">${esc(about)}</dd></div>`:''}${!HE&&name!==e.title?row('Show',`<span dir="auto">${esc(e.title.replace(/;?[^;()]*per listings/i,''))}</span>`):''}${row(T('Venue','מקום'),esc(place))}${row(T('Info','מידע'),info)}${row(T('Cost','מחיר'),esc(HE?priceHe(price):price)||T('Not listed','לא פורסם'))}${row(T('Listen','האזנה'),listenBtn(m))}${row(T('Links','קישורים'),go||T('No link yet, check with the venue','עוד אין קישור, כדאי לבדוק מול המקום'))}</dl></details>`;
}
const inPlace=e=>loc==='all'||(loc==='rest'?!['Jerusalem','Tel Aviv'].includes(e.city):e.city===loc);
// Shows that match what is chosen; a menu leaves out its own choice, so it only offers names that have shows
function matching(skip){
  return DATA.events.filter(e=>e.date>=today()&&inPlace(e)
    &&(skip==='date'||!when||(e.date>=when.from&&e.date<=when.to))
    &&(skip==='venue'||!venue||venueName(e)===venue)
    &&(skip==='musician'||!musician||actName(e)===musician));
}
function renderCalendar(){
  const ev=matching();
  if(!ev.length){
    app.innerHTML=`<p class="empty">${T('No shows match.','לא נמצאו הופעות.')} <button type="button" class="pill">${T('Show all shows','לכל ההופעות')}</button></p>`;
    app.querySelector('button').onclick=()=>{venue=musician=when=null;setLoc('all')};
    return;
  }
  let html='',last='';
  for(const e of ev){if(e.date!==last){html+=`${last?'</div>':''}<h2 class="date">${fmtDate(e.date)}</h2><div class="day">`;last=e.date}html+=card(e)}
  app.innerHTML=html+'</div>';
}
// ---- Venue, Musician and Date menus
const menus=document.getElementById('menus'),panel=document.getElementById('menuPanel'),browse=document.getElementById('browseToggle');
const menuBtn=k=>menus.querySelector(`[data-menu=${k}]`);
const opt=(label,value,on)=>`<button type="button" class="opt" dir="auto" aria-pressed="${on}" data-value="${esc(value)}">${esc(label)}</button>`;
function refresh(){
  for(const [k,label,v] of[['venue',T('Venue','מקום'),venue&&vn(venue)],['musician',T('Musician','אמנים'),musician&&nm(musician)],['date',T('Date','תאריך'),when?.label]]){
    const b=menuBtn(k);b.firstElementChild.textContent=v||label;b.classList.toggle('chosen',!!v);b.setAttribute('aria-label',v?`${label}: ${v}`:label);
  }
  // folded away, the link still says what is chosen
  const on=[venue&&vn(venue),musician&&nm(musician),when?.label].filter(Boolean).join(', '),t=T('Browse by','חיפוש לפי');
  browse.firstElementChild.textContent=on?`${t}: ${on}`:t;
  renderCalendar();
}
browse.onclick=()=>{closeMenu();menus.hidden=!menus.hidden;browse.setAttribute('aria-expanded',String(!menus.hidden))};
function choose(k,v){
  if(k==='venue')venue=v||null;else if(k==='musician')musician=v||null;else when=v||null;
  const b=menuBtn(k);closeMenu();refresh();b.focus({preventScroll:true});
}
function closeMenu(){
  if(!menu)return;
  menuBtn(menu).setAttribute('aria-expanded','false');menu=null;panel.hidden=true;panel.innerHTML='';
}
function openMenu(k){
  closeMenu();menu=k;
  const b=menuBtn(k);b.setAttribute('aria-expanded','true');
  panel.style.setProperty('--at',(HE?menus.clientWidth-b.parentNode.offsetLeft-b.parentNode.offsetWidth:b.parentNode.offsetLeft)+'px');
  if(k==='date'){
    const picked=when?.key==='date';
    panel.innerHTML=opt(T('Any date','כל התאריכים'),'',!when)+['today','weekend','week'].map(x=>opt(whenRange(x).label,x,when?.key===x)).join('')
      +`<label class="opt" aria-pressed="${picked}">${picked?esc(when.label):T('Pick a date','בחירת תאריך')}<input type="date" aria-label="${T('Pick a date','בחירת תאריך')}" min="${today()}" max="${esc(DATA.events.at(-1)?.date||'')}" value="${picked?when.from:''}"></label>`;
    const d=panel.querySelector('input');
    d.onclick=()=>{try{d.showPicker()}catch{}};
    d.onchange=()=>{if(d.value)choose('date',{key:'date',label:new Date(d.value+'T12:00:00').toLocaleDateString(L,{weekday:'short',day:'numeric',month:'short'}),from:d.value,to:d.value})};
    panel.querySelectorAll('button').forEach(o=>o.onclick=()=>choose('date',o.dataset.value&&whenRange(o.dataset.value)));
  }else{
    const now=k==='venue'?venue:musician,name=k==='venue'?venueName:actName,say=k==='venue'?vn:nm,places=new Set(DATA.events.map(e=>e.city));
    const names=[...new Set(matching(k).map(name))].filter(n=>n&&!places.has(n)).sort((x,y)=>say(x).localeCompare(say(y),HE?'he':'en'));
    const list=q=>(q?'':opt(k==='venue'?T('All venues','כל המקומות'):T('All musicians','כל האמנים'),'',!now))+(names.filter(n=>(n+' '+say(n)).toLowerCase().includes(q)).map(n=>opt(say(n),n,n===now)).join('')||`<p class="opt">${T('No match','לא נמצא')}</p>`);
    panel.innerHTML=(k==='musician'?`<input class="menu-find" type="search" placeholder="${T('Type a name','חיפוש לפי שם')}" aria-label="${T('Type a name','חיפוש לפי שם')}" autocomplete="off">`:'')+'<div></div>';
    const box=panel.lastElementChild,fill=q=>{box.innerHTML=list(q);box.querySelectorAll('button').forEach(o=>o.onclick=()=>choose(k,o.dataset.value))};
    fill('');
    const f=panel.querySelector('.menu-find');if(f)f.oninput=()=>fill(f.value.trim().toLowerCase());
  }
  panel.hidden=false;panel.scrollTop=0;
  if(panel.getBoundingClientRect().bottom>innerHeight)menus.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
}
menus.querySelectorAll('.menu-btn').forEach(b=>b.onclick=()=>menu===b.dataset.menu?closeMenu():openMenu(b.dataset.menu));
document.addEventListener('pointerdown',e=>{if(menu&&!menus.contains(e.target))closeMenu()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu){const b=menuBtn(menu);closeMenu();b.focus()}});
// A place with none of the chosen venue's or musician's shows drops that choice
function setLoc(v){
  loc=v;closeMenu();
  if(venue&&!DATA.events.some(e=>inPlace(e)&&venueName(e)===venue))venue=null;
  if(musician&&!DATA.events.some(e=>inPlace(e)&&actName(e)===musician))musician=null;
  document.querySelectorAll('#locRow [data-loc]').forEach(x=>{const on=x.dataset.loc===loc;x.classList.toggle('active',on);x.setAttribute('aria-pressed',String(on))});
  refresh();
}
document.querySelectorAll('#locRow [data-loc]').forEach(b=>b.onclick=()=>setLoc(loc===b.dataset.loc?'all':b.dataset.loc));
// "Updated today, 18:55", in Israel time; without a time stamp, just the day
function updatedText(d){const at=d.updatedAt?new Date(d.updatedAt):null,tz={timeZone:'Asia/Jerusalem'},day=x=>x.toLocaleDateString('en-CA',tz);
  const on=at?day(at):d.updated;if(!on)return'';
  const ago=Math.round((new Date(day(new Date()))-new Date(on))/864e5);
  const name=ago===0?T('today','היום'):ago===1?T('yesterday','אתמול'):T('','ב-')+new Date(on+'T12:00Z').toLocaleDateString(L,{day:'numeric',month:'long'});
  return T('Updated ','עודכן ')+name+(at?', '+at.toLocaleTimeString('en-GB',{...tz,hour:'2-digit',minute:'2-digit'}):'')}
Promise.all([fetch('data/events.json').then(r=>r.json()),fetch('data/short-titles.json').then(r=>r.json()).catch(()=>({})),fetch('data/about.json').then(r=>r.json()).catch(()=>ABOUT),fetch('data/fixes.json').then(r=>r.json()).catch(()=>({})),HE?fetch('data/he.json').then(r=>r.json()).catch(()=>HEB):HEB]).then(([d,st,ab,fx,he])=>{HEB=he;
  // data/fixes.json: corrections by "date|title" that a new scan can't undo
  for(const e of d.events)Object.assign(e,fx[`${e.date}|${e.title}`]);
  d.events.sort((a,b)=>(a.date+(a.time||'99')).localeCompare(b.date+(b.time||'99')));
  DATA=d;SHORT=st;ABOUT=ab;document.getElementById('updated').textContent=updatedText(d);renderCalendar()})
.catch(()=>{app.innerHTML=`<p class="empty">${T('Could not load shows. Please refresh.','ההופעות לא נטענו. נסו לרענן.')}</p>`});

// ---- "Add artist/venue": a visitor tags an Instagram account; sent the way Muse set it up, plus whether it is an artist or a venue
{
  const box=document.getElementById('addBox'),form=document.getElementById('addForm'),input=document.getElementById('addHandle'),msg=document.getElementById('addMsg'),send=document.getElementById('addSend');
  const say=(text,kind='')=>{msg.textContent=text;msg.className=`add-msg ${kind}`};
  // Accepts name, @name or a pasted profile link; returns '' when it is not a possible Instagram name
  const handleOf=s=>{
    s=s.trim().replace(/^(https?:\/\/)?(www\.|m\.)?instagram\.com\//i,'').replace(/^@+/,'').replace(/[/?#].*$/,'').toLowerCase();
    return/^(?!.*\.\.)(?!\.)[a-z0-9._]{1,30}(?<!\.)$/.test(s)&&!['p','reel','reels','stories','explore'].includes(s)?s:'';
  };
  document.getElementById('addOpen').onclick=()=>{say('');box.showModal();input.focus()};
  document.getElementById('addClose').onclick=()=>box.close();
  box.addEventListener('mousedown',e=>{if(e.target===box)box.close()}); // a click outside the form
  input.oninput=()=>{input.removeAttribute('aria-invalid');say('')};
  form.onsubmit=async e=>{
    e.preventDefault();
    if(send.disabled)return;
    const handle=handleOf(input.value),kind=form.elements.kind.value;
    if(!handle){input.setAttribute('aria-invalid','true');say(T('Enter an Instagram handle, like @name.','צריך להזין שם משתמש באינסטגרם, למשל name@.'),'bad');input.focus();return}
    send.disabled=true;say(T('Sending…','שולח…'));
    try{
      const r=await fetch('https://formsubmit.co/ajax/elclingman@gmail.com',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},
        body:JSON.stringify({_subject:'jazzinisrael tag',handle:`@${handle}`,type:kind})});
      const answer=await r.json();
      if(!r.ok||String(answer.success)!=='true')throw new Error(answer.message); // the service answers 200 even when it refuses
      form.reset();say(T(`Thanks! We got @${handle}.`,`תודה! קיבלנו את \u2066@${handle}\u2069.`),'good');
    }catch{say(T('That didn’t send. Please try again.','השליחה נכשלה. נסו שוב.'),'bad')}
    send.disabled=false;
  };
}
