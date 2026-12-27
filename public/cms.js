'use strict';
(() => {
 const by=id=>document.getElementById(id);
 const el=(tag,text)=>{const node=document.createElement(tag);if(text)node.textContent=text;return node};
 const put=(id,text)=>{by(id).textContent=text};
 const validPhoto=src=>typeof src==='string'&&(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(src)||/^\/images\/[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*\.(?:jpg|jpeg|png|webp)$/i.test(src));
 const photo=(src,alt)=>{if(!validPhoto(src))return null;const img=el('img');img.src=src;img.alt=alt;img.loading='lazy';img.decoding='async';img.className='cms-photo';return img};
 const networks=[
  ['instagram','Instagram',['instagram.com','www.instagram.com']],
  ['facebook','Facebook',['facebook.com','www.facebook.com','m.facebook.com']],
  ['tiktok','TikTok',['tiktok.com','www.tiktok.com']],
  ['youtube','YouTube',['youtube.com','www.youtube.com','youtu.be']]
 ];
 function safeProfile(value,hosts){
  try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&hosts.includes(u.hostname)&&u.pathname!=='/'?u.href:null}catch{return null}
 }
 function external(label,url,cls){
  const a=el('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.className=cls;return a
 }
 function apply(c){
  put('cms-eyebrow',c.hero.eyebrow);by('cms-title').replaceChildren(document.createTextNode(c.hero.title+' '),el('em',c.hero.accent));put('cms-description',c.hero.description);
  put('cms-about-title',c.about.title);by('cms-about').replaceChildren(el('p',c.about.description));by('cms-services-note').hidden=true;
  const heroImage=c.gallery?.find(g=>validPhoto(g.image));if(heroImage){by('hero-photo-img').src=heroImage.image;by('hero-photo-img').alt=heroImage.title||'Instalaciones de Carmo Dental';by('hero-photo').hidden=false;by('hero-photo').parentElement.classList.add('has-photo')}
  const team=by('cms-team');team.replaceChildren();
  for(const p of c.professionals){const card=el('article');const img=photo(p.photo,p.name);if(img)card.append(img);card.append(el('h3',p.name),el('p',p.specialty));if(p.bio)card.append(el('p',p.bio));team.append(card)}
  for(const g of c.gallery){const card=el('article');const img=photo(g.image,g.title);if(img)card.append(img);card.append(el('h3',g.title));team.append(card)}
  by('equipo').hidden=team.children.length===0;document.querySelector('nav a[href="#equipo"]').hidden=by('equipo').hidden;
  const articles=by('cms-articles');articles.replaceChildren();for(const a of c.articles){const card=el('article');card.append(el('h3',a.title),el('p',a.body));articles.append(card)}by('blog').hidden=!articles.children.length;document.querySelector('nav a[href="#blog"]').hidden=by('blog').hidden;
  const faq=by('cms-faq');faq.replaceChildren();for(const f of c.faq){const d=el('details');d.append(el('summary',f.question),el('p',f.answer));faq.append(d)}by('preguntas').hidden=!faq.children.length;document.querySelector('nav a[href="#preguntas"]').hidden=by('preguntas').hidden;
  document.title=c.seo.title;document.querySelector('meta[name="description"]').content=c.seo.description;
 }
 function applyContact(c){
  const contact=by('cms-contact');contact.replaceChildren();for(const [label,value] of [['Dirección',c.contact.address],['Teléfono',c.contact.phone],['Correo',c.contact.email],['Horarios',c.contact.hours]])if(value){const p=el('p');p.append(el('strong',label+': '));if(label==='Teléfono'&&/^[+0-9 ()-]+$/.test(value)){const a=el('a',value);a.href='tel:'+value.replace(/[ ()-]/g,'');p.append(a)}else if(label==='Correo'&&/^[^\s@]+@[^\s@]+$/.test(value)){const a=el('a',value);a.href='mailto:'+encodeURIComponent(value).replace(/%40/g,'@');p.append(a)}else p.append(document.createTextNode(value));contact.append(p)}
  if(c.contact.address)contact.append(external('Cómo llegar ↗','https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(c.contact.address),'outline cms-map'));
  if(c.contact.whatsapp&&/^\+?[0-9]{7,15}$/.test(c.contact.whatsapp)){const a=el('a','Contactar por WhatsApp ↗');a.href='https://wa.me/'+c.contact.whatsapp.replace(/^\+/,'');a.className='outline cms-wa';a.target='_blank';a.rel='noopener noreferrer';contact.append(a)}
  const social=by('cms-socials'),footer=by('footer-socials'),floating=by('floating-wa');
  if(social&&footer){
   social.replaceChildren();footer.replaceChildren();
   for(const [key,name,hosts] of networks){const url=safeProfile(c.socials?.[key],hosts);if(!url)continue;
    social.append(external(name+' ↗',url,'social-link'));footer.append(external(name,url,'footer-social-link'))
   }
   social.hidden=!social.children.length;footer.hidden=!footer.children.length
  }
  if(floating){const phone=c.contact.whatsapp||'';if(/^\+?[0-9]{7,15}$/.test(phone)){floating.href='https://wa.me/'+phone.replace(/^\+/,'');floating.hidden=false}else floating.hidden=true}
  if(!contact.children.length)contact.append(el('p','Los datos de contacto estarán disponibles próximamente.'));
  put('cms-privacy',c.privacyReviewed&&c.privacy?c.privacy:'El aviso oficial de privacidad estará disponible antes de solicitar una cita.');
 }
 window.carmoApplyPublicProfile=applyContact;
 fetch('/api/public-profile',{cache:'no-store',signal:AbortSignal.timeout(12000)}).then(async r=>{if(!r.ok)throw Error();const {profile}=await r.json();if(profile)applyContact(profile);else put('cms-contact','Los datos de contacto estarán disponibles próximamente.')}).catch(()=>{if(!by('cms-contact').querySelector('strong, a'))put('cms-contact','No pudimos cargar el contacto. Intenta recargar la página.')});
 window.carmoContentReady=fetch('/site-content.json?v=2.2.18',{cache:'no-cache',signal:AbortSignal.timeout(8000)}).then(async r=>{if(!r.ok)throw Error();const content=await r.json();apply(content);return content}).catch(()=>null);
})();
