// Header photos: a few well-known names. Each entry: the act as written in events.json, the Instagram post of
// its show (loaded at full size, 1080 wide), the part of the picture with no lettering on it [left, top, width,
// height] as fractions, and the point to keep in view inside that part. A photo can show while the act has a coming show.
// One photo a day, in this order; the next one takes over at midnight.
const FACES=[
  ['Daniel Zamir','DhiB302SHgy',[0,.115,.73,.5],[.66,.3]],
  ['Avishai Cohen','DhcWANOCkNA',[.07,.275,.86,.395],[.5,.38]],
  ['Maya Belsitzman & Matan Ephrat','DhiN7LYoiW_',[0,.125,1,.42],[.53,.42]],
  ['Yemen Blues','Dhc5Om0ABeW',[0,.1,1,.56],[.45,.42]],
];
{
const box=document.getElementById('faces'),hero=box.closest('.hero'),now=document.getElementById('now'),show=now.querySelector('.now-show');
let list=[],at=-1;
const look=new URLSearchParams(location.search).get('look')==='fade'?'fade':'diagonal';document.documentElement.dataset.look=look; // on wide screens; ?look=fade shows the other edge
const wide=matchMedia('(min-width:761px)');
// Fill the box with the chosen part of the picture, never showing what is outside it
function fit(f){
  const [x,y,w,h]=f.part,W=box.clientWidth,H=box.clientHeight,nw=f.img.naturalWidth,nh=f.img.naturalHeight;
  if(!W||!nw)return;
  const s=Math.max(W/(w*nw),H/(h*nh)),clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)),c=wide.matches?.56:.5; // the middle of what shows
  f.img.style.width=nw*s+'px';
  f.img.style.left=clamp(W*(HE?1-c:c)-(x+w*f.keep[0])*nw*s,W-(x+w)*nw*s,-x*nw*s)+'px';
  f.img.style.top=clamp(H*.42-(y+h*f.keep[1])*nh*s,H-(y+h)*nh*s,-y*nh*s)+'px';
}
const load=f=>f.ready??=new Promise(ok=>{
  f.img=new Image();f.img.alt='';f.img.referrerPolicy='no-referrer';
  f.img.onload=()=>{f.el=document.createElement('div');f.el.className='face';f.el.append(f.img);box.append(f.el);fit(f);ok(true)};
  let again=true;const src=`https://www.instagram.com/p/${f.post}/media/?size=l`;
  f.img.onerror=()=>{if(again){again=false;setTimeout(()=>f.img.src=src+'&again=1',700)}else ok(false)}; // Instagram sometimes refuses the first time
  setTimeout(()=>{if(!f.el){f.img.onload=null;ok(false)}},6000); // one stuck picture must not hold up the rest
  f.img.src=src;
});
async function go(){
  while(list.length){
    const n=(at+1)%list.length,f=list[n];
    if(!await load(f)){list.splice(n,1);if(n<=at)at--;continue} // a picture that no longer loads is skipped
    at=n;f.el.offsetWidth;
    list.forEach(o=>o.el?.classList.toggle('on',o===f));
    hero.dataset.c=['rest','jerusalem','tel-aviv'][n%3]; // each photo gets one of the three city colors
    show.innerHTML=`<b dir="auto">${esc(nm(f.name))}</b>`; // just the name; tapping it opens the show
    show.onclick=box.onclick=()=>open(f.e);
    now.hidden=false;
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
new ResizeObserver(()=>list.forEach(f=>f.el&&fit(f))).observe(box);
function start(){
  for(const [m,post,part,keep] of FACES){
    const e=DATA.events.find(e=>e.date>=today()&&e.musician===m);
    if(e)list.push({e,post,part,keep,name:actName(e)});
  }
  const p=new URLSearchParams(location.search).get('face');
  const day=Math.round((Date.parse(today())-Date.parse('2026-12-31'))/864e5); // the first name had 31 December 2026
  at=(p!==null?+p:day%list.length)-1; // ?face=3 shows that picture
  go();
}
// The shows may already be in by the time this file loads
if(DATA.events.length)start();else document.addEventListener('shows',start,{once:true});
}
