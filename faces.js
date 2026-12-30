// Header photos. Each entry: the act as written in events.json, the part of its picture with no lettering
// on it [left, top, width, height] as fractions, the point to keep in view inside that part,
// and the photographer's name when the picture carries one (English, Hebrew).
const FACES=[
  ['Maya Belsitzman & Matan Ephrat',[0,.27,1,.73],[.5,.35]],
  ['Itay Dalumi',[0,.33,1,.67],[.5,.4]],
  ['Rimon Jam with Anat Cohen',[0,0,.79,1],[.55,.3]],
  ['Itzhak Ventura',[.12,.03,.72,.94],[.5,.4],'Or Saadi','אור סעדי'],
  ['Yemen Blues',[0,.3,1,.7],[.5,.5]],
  ['Benito Gonzalez & Noam David Trio',[0,.25,1,.75],[.5,.4]],
  ['Ariel Lazarus Ensemble',[0,0,1,1],[.55,.7]],
  ['Yitzhaki Franco Quintet',[0,0,1,1],[.52,.4]],
  ['Force Minor',[0,0,1,1],[.55,.3]],
  ['Penta Drive',[.27,.2,.73,.8],[.4,.3]],
  ['Yonatan Voltzok',[0,.27,1,.73],[.55,.3]],
];
{
const box=document.getElementById('faces'),hero=box.closest('.hero'),now=document.getElementById('now'),show=now.querySelector('.now-show'),pause=now.querySelector('.now-pause');
let list=[],at=-1,timer=0,still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const look=new URLSearchParams(location.search).get('look');if(look)document.documentElement.dataset.look=look; // draft: ?look=fade
const wide=matchMedia('(min-width:761px)');
// Fill the box with the chosen part of the picture, never showing what is outside it
function fit(f){
  const [x,y,w,h]=f.part,W=box.clientWidth,H=box.clientHeight,nw=f.img.naturalWidth,nh=f.img.naturalHeight;
  if(!W||!nw)return;
  const s=Math.max(W/(w*nw),H/(h*nh)),clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)),c=wide.matches?look==='fade'?.64:.58:.5; // the middle of what shows
  f.img.style.width=nw*s+'px';
  f.img.style.left=clamp(W*(HE?1-c:c)-(x+w*f.keep[0])*nw*s,W-(x+w)*nw*s,-x*nw*s)+'px';
  f.img.style.top=clamp(H*.42-(y+h*f.keep[1])*nh*s,H-(y+h)*nh*s,-y*nh*s)+'px';
}
const load=f=>f.ready??=new Promise(ok=>{
  f.img=new Image();f.img.alt='';f.img.referrerPolicy='no-referrer';
  f.img.onload=()=>{f.el=document.createElement('div');f.el.className='face';f.el.append(f.img);box.append(f.el);fit(f);ok(true)};
  f.img.onerror=()=>ok(false);setTimeout(()=>{if(!f.el){f.img.onload=null;ok(false)}},6000); // one stuck picture must not hold up the rest
  f.img.src=f.e.image;
});
async function go(){
  clearTimeout(timer);
  while(list.length){
    const n=(at+1)%list.length,f=list[n];
    if(!await load(f)){list.splice(n,1);if(n<=at)at--;continue} // a picture that no longer loads is skipped
    at=n;f.el.offsetWidth;
    list.forEach(o=>o.el?.classList.toggle('on',o===f));
    hero.dataset.c=['rest','jerusalem','tel-aviv'][n%3]; // the three city colors take turns
    const en=f.name,d=new Date(f.e.date+'T12:00:00').toLocaleDateString(L,{weekday:'short',day:'numeric',month:'short'}),v=venueName(f.e);
    show.innerHTML=`<b dir="auto">${esc(nm(en))}</b> <span>${esc([d,v?vn(v):ct(f.e.city)].filter(Boolean).join(', ')+(f.by?T('. Photo: ','. צילום: ')+f.by:''))}</span>`;
    show.onclick=()=>open(f.e);
    now.hidden=false;
    if(list.length>1)load(list[(at+1)%list.length]);
    if(!still&&list.length>1)timer=setTimeout(go,5500);
    return;
  }
  now.hidden=true;delete hero.dataset.c; // no pictures at all: the headline on gold
}
function open(e){
  venue=musician=when=null;setLoc('all');
  const c=app.querySelectorAll('.card')[matching().indexOf(e)];
  if(!c)return;
  c.open=true;c.scrollIntoView({block:'center'});c.querySelector('summary').focus({preventScroll:true});
}
function setStill(v){still=v;pause.setAttribute('aria-pressed',v);pause.setAttribute('aria-label',v?T('Play pictures','הפעלת התמונות'):T('Pause pictures','עצירת התמונות'))}
pause.onclick=()=>{setStill(!still);still?clearTimeout(timer):go()};
setStill(still);
new ResizeObserver(()=>list.forEach(f=>f.el&&fit(f))).observe(box);
document.addEventListener('visibilitychange',()=>{clearTimeout(timer);if(!document.hidden&&!still&&at>=0)timer=setTimeout(go,3000)});
function start(){
  for(const [m,part,keep,by,byHe] of FACES){
    const e=DATA.events.find(e=>e.date>=today()&&e.musician===m&&/^https:/.test(e.image||''));
    if(e)list.push({e,part,keep,by:HE?byHe:by,name:actName(e)});
  }
  const p=new URLSearchParams(location.search).get('face');
  if(p!==null)setStill(true); // ?face=3 opens on one picture and stays there
  at=(p!==null?+p:Math.floor(Math.random()*list.length))-1; // a different one first on each visit
  go();
}
// The shows may already be in by the time this file loads
if(DATA.events.length)start();else document.addEventListener('shows',start,{once:true});
}
