'use strict';
let services=[['Consulta general','Evaluación inicial y orientación sobre tu salud oral.'],['Prevención y limpieza','Información sobre cuidados preventivos y mantenimiento.'],['Ortodoncia','Opciones de evaluación de la alineación dental.'],['Endodoncia','Orientación sobre el tratamiento del interior del diente.'],['Estética dental','Consulta sobre alternativas estéticas según evaluación.'],['Rehabilitación oral','Evaluación de opciones para recuperar función dental.'],['Cirugía oral','Consulta y valoración de las necesidades de cirugía oral por el profesional.']];
const $=id=>document.getElementById(id),element=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e};
let bookingServices=[];
const state={step:0,service:'',date:'',details:{name:'',phone:'',email:'',consent:false}};
let config=null,slots=[],slot=null,captcha='',widget=null,code='',busy=false,submitting=false,completed=false;
const error=$('booking-error');
const CODE_ALPHABET='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const legacyCode=/^[a-f0-9]{48}$/i;
const shortCode=/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{12}$/;
function normalizedCode(value){const raw=value.trim();return legacyCode.test(raw)?raw.toLowerCase():raw.replace(/[-\s]/g,'').toUpperCase()}
function displayCode(value){return shortCode.test(value)?value.match(/.{4}/g).join('-'):value}
function makeCode(){return Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>CODE_ALPHABET[b&31]).join('')}
function doctorLabel(s){return [s.doctorName||'Odontólogo',s.doctorSpecialty||'Odontólogo'].filter((v,i,a)=>a.indexOf(v)===i).join(' · ')}

const api=async body=>{const r=await fetch('/api/booking',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(25000)});let d;try{d=await r.json()}catch{throw Error('El servicio no está disponible. Intenta más tarde.')}if(!r.ok){const ref=typeof d.reference==='string'&&/^[a-f0-9]{32}$/.test(d.reference)?' Referencia: '+d.reference:'';throw Error((d.error||'No pudimos completar la solicitud.')+ref)}return d};
function drawServices(){$('services').replaceChildren();for(const [name,description] of services){const a=element('article'),h=element('h3',name),p=element('p',description),link=element('a','Consultar disponibilidad');link.href='#agendar';link.addEventListener('click',()=>{if(busy||submitting)return;capture();completed=false;state.service=bookingServices.includes(name)?name:bookingServices[0]||'';state.step=0;slots=[];slot=null;code='';render()});const badge=element('span',({ 'Consulta general':'＋','Prevención y limpieza':'✦','Ortodoncia':'⌁','Endodoncia':'◉','Estética dental':'✧','Rehabilitación oral':'◇','Cirugía oral':'✚'})[name]||'＋');badge.className='service-symbol';badge.setAttribute('aria-hidden','true');a.append(badge,h,p,link);$('services').append(a)}}
$('menu').addEventListener('click',()=>{const open=$('links').classList.toggle('open');$('menu').setAttribute('aria-expanded',String(open))});
$('links').addEventListener('click',()=>{$('links').classList.remove('open');$('menu').setAttribute('aria-expanded','false')});
function clearWidget(){if(widget!==null&&window.turnstile){try{window.turnstile.remove(widget)}catch{}}widget=null;captcha=''}
function capture(){if(state.step===2&&$('name'))state.details={name:$('name').value,phone:$('phone').value,email:$('email').value,consent:$('consent').checked}}
function field(label,id,type,value=''){const l=element('label',label);l.htmlFor=id;const e=element('input');e.id=id;e.type=type;e.value=value;e.required=true;$('stage').append(l,e);return e}
function select(label,id,options,value){const l=element('label',label);l.htmlFor=id;const e=element('select');e.id=id;for(const [v,t] of options){const o=element('option',t);o.value=v;e.append(o)}e.value=value;$('stage').append(l,e);return e}
function formatDay(day){const d=new Date(day+'T12:00:00Z');return Number.isNaN(d.valueOf())?day:new Intl.DateTimeFormat('es-EC',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(d)}
function resultField(label,value){const box=element('div');box.append(element('dt',label),element('dd',value));return box}
function showReceipt(token){
 token=displayCode(normalizedCode(token));const receiptPhone=state.details.phone.trim();
 const r=$('result');r.hidden=false;r.replaceChildren();r.className='booking-receipt';
 const heading=element('div');heading.className='receipt-heading';const mark=element('span','✓');mark.className='receipt-icon';mark.setAttribute('aria-hidden','true');
 const header=element('div');const h=element('h3','¡Solicitud recibida!');h.tabIndex=-1;header.append(h,element('span','Pendiente de confirmación'));header.lastChild.className='receipt-status';heading.append(mark,header);
 r.append(heading,element('p','Recepción revisará tu solicitud y confirmará el horario. Todavía no tienes una cita confirmada.'));
 const summary=element('dl');summary.className='receipt-summary';summary.append(resultField('Servicio',state.service),resultField('Fecha solicitada',formatDay(state.date)),resultField('Horario',slot.startTime+'–'+slot.endTime),resultField('Profesional',doctorLabel(slot)));r.append(summary);
 const panel=element('div');panel.className='receipt-code';const label=element('label','Código privado de seguimiento');label.htmlFor='receipt-token';const value=element('textarea');value.id='receipt-token';value.value=token;value.readOnly=true;value.rows=1;value.className='short-tracking-code';value.spellcheck=false;value.autocomplete='off';
 const info=element('p','Guarda el código. Para consultar tu solicitud, utiliza también el teléfono que registraste. No compartas el código.');info.className='receipt-note';
 const copy=element('button','Copiar código');copy.type='button';copy.className='outline';const feedback=element('span');feedback.className='receipt-feedback';feedback.setAttribute('role','status');
 copy.onclick=async()=>{try{if(!navigator.clipboard?.writeText)throw Error();await navigator.clipboard.writeText(token);feedback.textContent='Código copiado.'}catch{value.focus();value.select();feedback.textContent='Código seleccionado. Cópialo manualmente.'}};
 panel.append(label,value,copy,feedback,info);r.append(panel);
 const actions=element('div');actions.className='receipt-actions';const track=element('button','Consultar mi solicitud');track.type='button';track.className='btn';track.onclick=()=>{$('tracking').value=token;$('tracking-phone').value=receiptPhone;$('tracking-details').open=true;$('track').focus();$('track').click()};
 const fresh=element('button','Nueva solicitud');fresh.type='button';fresh.className='outline';fresh.onclick=()=>{const dialog=$('fresh-dialog');dialog.returnValue='cancel';dialog.showModal();dialog.onclose=()=>{if(dialog.returnValue!=='confirm')return;completed=false;code='';slot=null;slots=[];state.step=0;state.date=config.minDate;state.details={name:'',phone:'',email:'',consent:false};$('track-result').textContent='';render()}};
 actions.append(track,fresh);r.append(actions);
 $('tracking').value=token;$('tracking-phone').value=receiptPhone;h.focus({preventScroll:true});
}
function closed(message,retry=false){clearWidget();$('booking').hidden=true;$('progress').hidden=true;$('booking-closed').hidden=false;$('booking-closed').textContent=message;$('booking-retry').hidden=!retry}
function render(){
 if(completed)return;
 if(!config?.enabled){closed(config?.reason==='site'?'Las solicitudes en línea estarán disponibles cuando la clínica termine de actualizar su información. Puedes consultar una solicitud previa.':config?'Las reservas en línea están pausadas. Puedes consultar una solicitud previa.':'Consultando la disponibilidad de la clínica…',!!config);return}
 clearWidget();const stage=$('stage');stage.replaceChildren();$('booking').hidden=false;$('booking-closed').hidden=true;$('booking-retry').hidden=true;$('result').hidden=true;$('progress').hidden=false;$('progress').replaceChildren();
 ['Servicio','Horario','Datos'].forEach((name,i)=>{const step=element('span',String(i+1)+' · '+name);if(i<=state.step)step.className='active';if(i===state.step)step.setAttribute('aria-current','step');$('progress').append(step)});
 stage.append(element('h3',['¿Qué servicio necesitas?','Elige una fecha y horario','Completa tus datos'][state.step]));
 $('back').hidden=state.step===0;$('back').disabled=busy||submitting;$('next').disabled=busy||submitting||(state.step===1&&!slot);$('next').textContent=state.step===2?'Enviar solicitud':'Continuar';
 if(state.step===0){const s=select('Servicio','service',bookingServices.map(name=>[name,name]),state.service);s.onchange=e=>{state.service=e.target.value;slot=null;code=''}}
 else if(state.step===1){
  const d=field('Fecha','date','date',state.date);d.min=config.minDate;d.max=config.maxDate;d.disabled=busy;d.onchange=()=>{state.date=d.value;void loadSlots()};
  if(busy){stage.append(element('p','Consultando horarios…'));return}
  if(!slots.length){const empty=element('p',error.textContent?'No se pudo completar la consulta de horarios.':'No encontramos horarios para esta fecha. Prueba con otro día.');stage.append(empty);const retry=element('button','Consultar nuevamente');retry.type='button';retry.className='outline';retry.onclick=()=>void loadSlots();stage.append(retry);return}
  const grid=element('div');grid.className='time-grid';grid.setAttribute('aria-label','Horarios disponibles');
  slots.forEach((s,i)=>{const b=element('button',s.startTime+'–'+s.endTime);b.type='button';b.className='time-option';b.setAttribute('aria-pressed',String(s===slot));b.append(element('small',s.doctorName||'Profesional'),element('small',s.doctorSpecialty||'Odontólogo'));b.onclick=()=>{slot=s;code='';grid.querySelectorAll('button').forEach((btn,j)=>btn.setAttribute('aria-pressed',String(i===j)));$('next').disabled=false};grid.append(b)});stage.append(grid);
 }else{
  if(!slot){state.step=1;render();return}
  const summary=element('p',state.service+' · '+state.date+' · '+slot.startTime+' · '+doctorLabel(slot));summary.className='booking-summary';stage.append(summary);
  const name=field('Nombre completo','name','text',state.details.name);name.maxLength=100;name.minLength=3;name.autocomplete='name';
  const phone=field('Teléfono con código de país','phone','tel',state.details.phone);phone.pattern='\\+?[0-9]{7,15}';phone.autocomplete='tel';
  const email=field('Correo para avisos (opcional)','email','email',state.details.email);email.required=false;email.maxLength=254;email.autocomplete='email';
  const consent=element('label');consent.className='consent-row';const c=element('input');c.type='checkbox';c.id='consent';c.required=true;c.checked=state.details.consent;consent.append(c,document.createTextNode('Acepto el tratamiento de mis datos para gestionar esta solicitud. '));const privacy=element('a','Aviso de privacidad');privacy.href='#privacidad';consent.append(privacy);stage.append(consent);
  const target=element('div');target.id='turnstile-target';stage.append(target);
  if(window.turnstile){try{widget=window.turnstile.render(target,{sitekey:config.siteKey,callback:t=>captcha=t,'expired-callback':()=>captcha='','error-callback':()=>{captcha='';error.textContent='No se pudo verificar la seguridad. Intenta nuevamente.'}})}catch{error.textContent='La verificación de seguridad no está disponible.'}}
  else stage.append(element('p','Cargando verificación de seguridad…'));
 }
}
async function loadSlots(){if(busy||!config)return;const selectedDate=state.date;busy=true;slots=[];slot=null;error.textContent='';render();try{if(selectedDate<config.minDate||selectedDate>config.maxDate)throw Error('Selecciona una fecha dentro del periodo disponible.');const d=await api({action:'availability',day:selectedDate,service:state.service});slots=Array.isArray(d.slots)?d.slots:[];}catch(e){error.textContent=e.message}finally{busy=false;render()}}
$('back').onclick=()=>{if(busy||submitting)return;capture();state.step--;error.textContent='';render()};
$('booking').onsubmit=async e=>{
 e.preventDefault();if(busy||submitting||completed||!config?.enabled)return;error.textContent='';
 if(state.step===0){state.step=1;await loadSlots();return}
 if(state.step===1){if(!slot){error.textContent='Selecciona un horario.';return}state.step=2;code='';render();return}
 capture();if(!captcha){error.textContent='Completa la verificación de seguridad.';return}
 submitting=true;$('next').disabled=true;$('back').disabled=true;$('next').textContent='Enviando solicitud…';
 try{if(!code)code=makeCode();
 const d=await api({action:'request',day:state.date,doctorId:slot.doctorId,box:slot.box,startTime:slot.startTime,endTime:slot.endTime,service:state.service,name:state.details.name.trim(),phone:state.details.phone.trim(),email:state.details.email.trim()||undefined,consent:state.details.consent,captcha,code});
 if(typeof d.code!=='string'||!(shortCode.test(normalizedCode(d.code))||legacyCode.test(d.code)))throw Error('No pudimos obtener el código. Intenta nuevamente para recuperar la solicitud.');
 completed=true;clearWidget();$('booking').hidden=true;$('progress').hidden=true;$('stage').replaceChildren();showReceipt(d.code);state.details={name:'',phone:'',email:'',consent:false}
 }catch(e){error.textContent=e.message;captcha='';if(widget!==null&&window.turnstile)window.turnstile.reset(widget)}finally{submitting=false;$('next').disabled=false;$('back').disabled=false;$('next').textContent='Enviar solicitud'}
};
$('track').onclick=async()=>{
 const button=$('track');if(button.disabled)return;
 const key=normalizedCode($('tracking').value),phone=$('tracking-phone').value.trim();
 if(!shortCode.test(key)&&!legacyCode.test(key)){$('track-result').textContent='Introduce el código que recibiste. Ejemplo: K7M4-P9X2-R6T8.';return}
 if(shortCode.test(key)&&!/^\+?[0-9]{7,15}$/.test(phone)){$('track-result').textContent='Introduce el mismo teléfono con código de país que usaste al solicitar la cita.';return}
 button.disabled=true;$('track-result').textContent='Consultando…';
 try{const d=await api({action:'track',code:key,...(shortCode.test(key)?{phone}: {})});$('track-result').textContent=({PENDING:'Pendiente de confirmación',CONFIRMED:'Confirmada',REJECTED:'No pudimos confirmar tu solicitud. Contacta a recepción para elegir otro horario.',EXPIRED:'Vencida'})[d.status]||'Estado no disponible';$('track-result').textContent+=' · '+formatDay(d.day)+' · '+d.startTime}catch(e){$('track-result').textContent=e.message}finally{button.disabled=false}
};

drawServices();
window.carmoContentReady?.then(content=>{
 if(content?.services?.length){services=content.services.map(s=>[s.name,s.description]);drawServices()}
});
// Booking startup is independent of marketing content loading or rendering.
let loadingConfig=false;
async function initializeBookings(){
 if(loadingConfig||submitting||completed)return;
 loadingConfig=true;config=null;closed('Consultando la disponibilidad de la clínica…');
 try{
  config=await api({action:'config'});
  if(config.profile)window.carmoApplyPublicProfile?.(config.profile);
  if(!config.enabled){render();return}
  bookingServices=Array.isArray(config.services)?[...new Set(config.services.filter(s=>typeof s==='string'&&s.length))]:[];
  if(!bookingServices.length)throw Error('No hay servicios de reserva disponibles. Intenta más tarde.');
  if(typeof config.privacy==='string'&&config.privacy.trim())$('cms-privacy').textContent=config.privacy;
  else throw Error('Las solicitudes en línea aún no están disponibles. Contacta con recepción.');
  state.service=bookingServices.includes(state.service)?state.service:bookingServices[0];
  state.date=config.minDate;state.step=0;render();
  if(!document.getElementById('turnstile-script')){
   const script=element('script');script.id='turnstile-script';script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
   script.onload=()=>{if(state.step===2&&!submitting&&!completed){capture();render()}};
   script.onerror=()=>{script.remove();error.textContent='No pudimos cargar la verificación de seguridad. Vuelve a cargar la página.'};
   document.head.append(script)
  }
 }catch(e){config=null;closed(e.name==='TimeoutError'?'La agenda está tardando en responder. Intenta nuevamente.':e.message||'No pudimos conectar con la agenda.',true)}
 finally{loadingConfig=false}
}
$('booking-retry').onclick=()=>void initializeBookings();
void initializeBookings();
