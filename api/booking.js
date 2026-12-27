const {site,siteBookingReady}=require('../lib/site-booking')
module.exports=async function(req,res){
 res.setHeader('Cache-Control','no-store')
 if(req.method!=='POST')return res.status(405).json({error:'Método no permitido.'})
 try{
  const origin=process.env.PUBLIC_SITE_ORIGIN,base=process.env.ADMIN_BOOKING_URL,secret=process.env.WEB_BOOKING_SECRET
  if(!origin||!base||!secret||secret.length<32)return res.status(503).json({error:'La conexión de reservas aún no está configurada. Contacta con recepción.'})
  if(req.headers.origin!==origin)return res.status(403).json({error:'Abre el sitio desde su dirección oficial.'})
  const target=new URL(base)
  if(target.protocol!=='https:'||target.pathname!=='/api/web-booking'||target.username||target.password||target.search||target.hash)throw Error('config')
  const body=typeof req.body==='string'?JSON.parse(req.body):req.body
  if(!body||typeof body!=='object'||Array.isArray(body)||JSON.stringify(body).length>8192)return res.status(422).json({error:'Revisa los datos de la solicitud.'})
  const action=body.action
  if(!['config','availability','request','track'].includes(action))return res.status(422).json({error:'Acción no disponible.'})
  const forward=async payload=>fetch(target,{method:'POST',headers:{'Content-Type':'application/json','x-booking-secret':secret},body:JSON.stringify(payload),redirect:'error',signal:AbortSignal.timeout(15000)})
  if(action==='config'){
   const upstream=await forward({action:'booking-meta'})
   if(!upstream.ok)return res.status(503).json({error:'No pudimos conectar con la agenda de la clínica.'})
   const d=await upstream.json()
   if(!d.enabled)return res.json({enabled:false,reason:'paused',minDate:d.minDate,maxDate:d.maxDate,zone:d.zone})
   if(!siteBookingReady())return res.json({enabled:false,reason:'site',minDate:d.minDate,maxDate:d.maxDate,zone:d.zone})
   if(!Array.isArray(d.services)||!d.services.length)return res.status(503).json({error:'Estamos actualizando los servicios de reserva. Intenta más tarde.'})
   if(!process.env.TURNSTILE_SECRET||!process.env.TURNSTILE_SITE_KEY)return res.status(503).json({error:'Las reservas están temporalmente deshabilitadas. Contacta con recepción.'})
   return res.json({enabled:true,minDate:d.minDate,maxDate:d.maxDate,zone:d.zone,services:d.services.filter(s=>typeof s==='string'&&s.length>0&&s.length<=100),privacy:site.privacy,siteKey:process.env.TURNSTILE_SITE_KEY})
  }
  if((action==='request'||action==='availability')&&!siteBookingReady())return res.status(503).json({error:'Las solicitudes en línea aún no están disponibles. Contacta con recepción.'})
  if(action==='request'){
   if(!process.env.TURNSTILE_SECRET||!process.env.TURNSTILE_SITE_KEY)return res.status(503).json({error:'La verificación de seguridad aún no está disponible.'})
   if(typeof body.captcha!=='string'||!body.captcha||body.captcha.length>2048)return res.status(422).json({error:'Completa la verificación de seguridad.'})
   const verification=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret:process.env.TURNSTILE_SECRET,response:body.captcha}),signal:AbortSignal.timeout(8000)})
   const check=await verification.json()
   if(!check.success||check.hostname!==new URL(origin).hostname)return res.status(403).json({error:'Completa la verificación de seguridad nuevamente.'})
  }
  // Reconstruct allowed inputs; never forward arbitrary actions or secret-bearing fields.
  let payload
  if(action==='track')payload={action,code:body.code}
  else if(action==='availability')payload={action,day:body.day,service:body.service}
  else payload={action,day:body.day,doctorId:body.doctorId,box:body.box,startTime:body.startTime,endTime:body.endTime,service:body.service,name:body.name,phone:body.phone,email:body.email,consent:body.consent,code:body.code}
  const upstream=await forward(payload)
  if(upstream.status===403||upstream.status>=500)return res.status(503).json({error:'No pudimos conectar con la agenda. Intenta más tarde o contacta con recepción.'})
  return res.status(upstream.status).json(await upstream.json())
 }catch{return res.status(503).json({error:'Servicio temporalmente no disponible. Intenta más tarde.'})}
}
