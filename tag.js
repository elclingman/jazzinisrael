// "Add a venue or artist": the visitor types a name, sees the real Instagram account (Instagram's own profile embed) and confirms it.
// The name is saved in Cloudflare (worker/index.js) and the scan reads it from there. Uses DATA, venueName etc. from app.js.
{
const $=id=>document.getElementById(id),box=$('tagDialog'),form=$('tagForm'),input=$('tagHandle'),msg=$('tagMsg'),found=$('tagFound'),known=$('tagKnown'),done=$('tagDone');
const ltr=s=>HE?`\u2066${s}\u2069`:s;
const say=(text,bad)=>{msg.textContent=text;msg.classList.toggle('bad',!!bad)};
let timer,wait,frame,handle='',tried=[],mounted;
// '@name', a pasted profile link, or plain words: "Holy Bar" can be @holybar, @holy.bar or @holy_bar
function spellings(s){
  s=s.trim().replace(/^.*instagram\.com\//i,'').replace(/^@/,'').split(/[/?#]/)[0].trim().toLowerCase();
  const words=s.replace(/['’"]/g,'').split(/\s+/).filter(Boolean),ok=h=>/^[a-z0-9._]{2,30}$/.test(h)&&!/^\.|\.$|\.\./.test(h)&&!/^(p|reel|reels|stories|explore)$/.test(h);
  return[...new Set(['','.','_'].map(j=>words.join(j)))].filter(ok);
}
// Shows we already have under that name, in either language
function onCalendar(q){
  q=q.trim().replace(/^@/,'').toLowerCase();
  const flat=x=>x.toLowerCase().replace(/[\s._'’׳-]/g,'');
  if(flat(q).length<3||/instagram\.com/.test(q))return[];
  const hits=new Map();
  for(const e of DATA.events){
    if(e.date<today())continue;
    for(const [k,n,label] of[['venue',venueName(e),vn],['musician',actName(e),nm]])
      if(n&&!hits.has(n)&&(flat(n).includes(flat(q))||flat(label(n)).includes(flat(q))))hits.set(n,{k,n,label:label(n),date:e.date});
  }
  return[...hits.values()].slice(0,3);
}
function showKnown(q){
  const hits=onCalendar(q);
  known.hidden=!hits.length;
  known.innerHTML=hits.length?`<p>${T('Already on the calendar','כבר בלוח')}</p>`+hits.map((h,i)=>`<button type="button" data-i="${i}"><b dir="auto">${esc(h.label)}</b><span>${T('Next show','ההופעה הבאה')}: ${esc(new Date(h.date+'T12:00:00').toLocaleDateString(L,{weekday:'short',day:'numeric',month:'short'}))}</span></button>`).join(''):'';
  known.querySelectorAll('button').forEach(b=>b.onclick=()=>{
    const h=hits[b.dataset.i];venue=h.k==='venue'?h.n:null;musician=h.k==='musician'?h.n:null;when=null;
    box.close();setLoc('all');app.scrollIntoView();
  });
}
function clear(){clearTimeout(timer);clearTimeout(wait);handle='';tried=[];frame=null;found.hidden=true;found.innerHTML='';known.hidden=true;say('')}
function show(h,all){
  if(h===handle)return;
  handle=h;mounted=false;tried.push(h);say('');clearTimeout(wait);
  found.innerHTML=`<div class="tag-card"><p class="tag-wait">${T('Looking on Instagram…','מחפשים באינסטגרם…')}</p></div>
    <button type="button" class="tag-yes">${T('Yes, add','כן, להוסיף את')} <bdi dir="ltr">@${h}</bdi></button>
    <p class="tag-else">${T('Not them?','לא הם?')} ${all.filter(x=>x!==h).map(x=>`<button type="button" class="tag-try" data-h="${x}"><bdi dir="ltr">@${x}</bdi></button>`).join(' ')}
    <a target="_blank" rel="noopener" href="https://www.google.com/search?q=${encodeURIComponent(input.value.trim().replace(/^@/,'')+' instagram')}">${T('Search for the name','חיפוש השם')}</a></p>`;
  frame=document.createElement('iframe');
  frame.scrolling='no';
  frame.title=T(`@${h} on Instagram`,`@${h} באינסטגרם`);
  frame.src=`https://www.instagram.com/${h}/embed/`;
  found.firstElementChild.append(frame);
  found.querySelector('.tag-yes').onclick=()=>add(h);
  found.querySelectorAll('.tag-try').forEach(b=>b.onclick=()=>show(b.dataset.h,all));
  // Instagram's card reports its size once it runs. Silence means the browser blocked it.
  wait=setTimeout(()=>note(T('The preview can’t be shown here.','אי אפשר להציג כאן את הפרופיל.'),T('Add','להוסיף את')),9000);
  frame.all=all;
  found.hidden=false;
}
// Replaces the card with a line of text and a link to check by hand
function note(text,verb){
  const h=handle;frame=null;clearTimeout(wait);
  found.querySelector('.tag-card').outerHTML=`<p class="tag-note">${text} <a target="_blank" rel="noopener" href="https://www.instagram.com/${h}/">${T('Check on Instagram','לבדיקה באינסטגרם')}</a></p>`;
  found.querySelector('.tag-yes').innerHTML=`${verb} <bdi dir="ltr">@${h}</bdi>`;
}
function look(now){
  const v=input.value,all=spellings(v);
  if(all.length)return all[0]===tried[0]?0:show(all[0],all);
  if(now)say(T('Type their Instagram name in English letters, or paste the link to their profile.','כתבו את השם באינסטגרם באותיות באנגלית, או הדביקו קישור לפרופיל.'),true);
}
addEventListener('message',e=>{
  if(!frame||e.source!==frame.contentWindow||e.origin!=='https://www.instagram.com')return;
  let m;try{m=JSON.parse(e.data)}catch{return}
  clearTimeout(wait);
  if(m.type==='MOUNTED')mounted=true;
  // An account that isn't there comes as a finished page, so it has a height before MOUNTED; a real one starts at 0.
  if(m.type==='MEASURE'&&!mounted&&m.details?.height>0){
    const all=frame.all,next=all.find(x=>!tried.includes(x));
    return next?show(next,all):note(T(`We can’t find an account called <bdi dir="ltr">@${handle}</bdi>. Check the spelling.`,`לא מצאנו חשבון בשם <bdi dir="ltr">@${handle}</bdi>. כדאי לבדוק את האיות.`),T('Add anyway:','להוסיף בכל זאת את'));
  }
  if(m.type==='MOUNTED'||(m.type==='MEASURE'&&m.details?.height>0))found.querySelector('.tag-card')?.classList.add('ready');
});
input.oninput=()=>{
  clearTimeout(timer);say('');showKnown(input.value);
  if(spellings(input.value)[0]!==tried[0]){handle='';tried=[];clearTimeout(wait);frame=null;found.hidden=true;found.innerHTML=''}
  if(known.hidden&&input.value.trim().length>2)timer=setTimeout(look,900); // once they stop typing; if we already have them, only when they press Find
};
form.onsubmit=e=>{e.preventDefault();clearTimeout(timer);input.blur();look(true)};
async function add(h){
  const b=found.querySelector('.tag-yes');b.disabled=true;say(T('Adding…','מוסיפים…'));
  try{
    const r=await fetch('/api/suggest',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({handle:h,website:form.elements.website.value})});
    if(!r.ok)throw 0;
    clear();form.hidden=$('tagIntro').hidden=true;done.hidden=false;
    $('tagDoneText').textContent=T(`@${h} is on our list. We’ll look for their shows.`,`${ltr('@'+h)} ברשימה שלנו. נחפש את ההופעות שלהם.`);
    done.focus();
  }catch{say(T('That didn’t go through. Please try again later.','ההוספה לא הצליחה. נסו שוב מאוחר יותר.'),true);b.disabled=false}
}
const start=()=>{clear();form.reset();form.hidden=$('tagIntro').hidden=false;done.hidden=true};
document.querySelectorAll('[data-tag]').forEach(b=>b.onclick=()=>{start();box.showModal();input.focus()});
$('tagAgain').onclick=()=>{start();input.focus()};
box.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>box.close());
box.onclick=e=>{if(e.target===box)box.close()}; // a tap outside closes it
box.onclose=clear;
}
