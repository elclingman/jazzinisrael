// "Who are we missing?": visitors send an Instagram name; it is saved in Cloudflare (worker/index.js) and the scan reads it from there.
{
const he=document.documentElement.lang==='he',t=(en,h)=>he?h:en;
const box=document.getElementById('tagDialog'),form=document.getElementById('tagForm'),input=document.getElementById('tagHandle'),msg=document.getElementById('tagMsg');
const say=(text,bad)=>{msg.textContent=text;msg.classList.toggle('bad',!!bad)};
document.querySelectorAll('[data-tag]').forEach(b=>b.onclick=()=>{say('');box.showModal()});
box.querySelector('.tag-close').onclick=()=>box.close();
box.onclick=e=>{if(e.target===box)box.close()}; // a tap outside closes it
form.onsubmit=async e=>{
  e.preventDefault();
  // accepts a name, @name or a pasted Instagram link
  const name=input.value.trim().replace(/^.*instagram\.com\//i,'').replace(/^@/,'').split(/[/?#]/)[0];
  if(!/^[\w.]{2,30}$/.test(name)||/^(p|reel|reels|stories|explore)$/.test(name)){say(t('That doesn’t look like an Instagram name.','זה לא נראה כמו שם באינסטגרם.'),true);input.focus();return}
  const send=form.querySelector('.tag-send');send.disabled=true;say(t('Sending…','שולחים…'));
  try{
    const r=await fetch('/api/suggest',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({handle:name,website:form.elements.website.value})});
    if(r.status===400){say(t('That doesn’t look like an Instagram name.','זה לא נראה כמו שם באינסטגרם.'),true);send.disabled=false;return}
    if(!r.ok)throw 0;
    form.reset();say(t(`Thanks! We’ll look for @${name}’s shows.`,`תודה! נחפש הופעות של \u2066@${name}\u2069.`));
  }catch{say(t('That didn’t go through. Please try again later.','השליחה לא הצליחה. נסו שוב מאוחר יותר.'),true)}
  send.disabled=false;
};
}
