// "Who are we missing?": visitors send an Instagram name; FormSubmit emails it to the curator.
{
const he=document.documentElement.lang==='he',t=(en,h)=>he?h:en;
const box=document.getElementById('tagDialog'),form=document.getElementById('tagForm'),input=document.getElementById('tagHandle'),msg=document.getElementById('tagMsg');
const say=(text,bad)=>{msg.textContent=text;msg.classList.toggle('bad',!!bad)};
document.querySelectorAll('[data-tag]').forEach(b=>b.onclick=()=>{say('');box.showModal()});
box.querySelector('.tag-close').onclick=()=>box.close();
box.onclick=e=>{if(e.target===box)box.close()}; // a tap outside closes it
const card=document.getElementById('tagCard');let sel='';
input.oninput=()=>{const h=input.value.trim().replace(/^@/,'');sel='';card.style.opacity=.55;
 if(h.length<2){card.hidden=true;return}
 const img=document.getElementById('tagAvatar');
 img.onload=()=>{document.getElementById('tagName').textContent='@'+h;card.hidden=false};
 img.onerror=()=>card.hidden=true;
 img.src='https://unavatar.io/instagram/'+encodeURIComponent(h)};
card.onclick=()=>{sel=input.value.trim().replace(/^@/,'');card.style.opacity=1};
form.onsubmit=async e=>{
  e.preventDefault();
  // accepts a name, @name or a pasted Instagram link
  const name=input.value.trim().replace(/^.*instagram\.com\//i,'').replace(/^@/,'').split(/[/?#]/)[0];
  if(!/^[\w.]{2,30}$/.test(name)||/^(p|reel|reels|stories|explore)$/.test(name)){say(t('That doesn’t look like an Instagram name.','זה לא נראה כמו שם באינסטגרם.'),true);input.focus();return}
  const send=form.querySelector('.tag-send');send.disabled=true;say(t('Sending…','שולחים…'));
  try{
    const r=await fetch('https://formsubmit.co/ajax/elclingman@gmail.com',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},
      body:JSON.stringify({_subject:`jazzinisrael tag: @${name}`,handle:'@'+name,link:`https://www.instagram.com/${name}/`,_honey:form.elements._honey.value})});
    const d=await r.json();
    if(!r.ok||String(d.success)!=='true')throw 0; // FormSubmit answers 200 with success "false" until the address is confirmed
    form.reset();say(t(`Thanks! We’ll check out @${name}.`,`תודה! נבדוק את \u2066@${name}\u2069.`));
  }catch{say(t('That didn’t go through. Please try again later.','השליחה לא הצליחה. נסו שוב מאוחר יותר.'),true)}
  send.disabled=false;
};
}
