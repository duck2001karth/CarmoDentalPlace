const {randomBytes}=require('node:crypto')
const {fetchProfile,profileReady}=require('../lib/public-profile')
module.exports=async function(req,res){
 const reference=randomBytes(16).toString('hex')
 const fail=(diagnostic,status=503,error='No pudimos consultar la agenda. Intenta de nuevo o contacta a recepción.')=>{console.warn('[Reservas web]',JSON.stringify({reference,diagnostic,status}));return res.status(status).json({error,diagnostic,reference})}
 const upstreamCode=(status,d)=>[401,403].includes(status)?'WB_AUTH':[404,405].includes(status)?'WB_ROUTE':['WB_SETTINGS','WB_DATA','WB_ADMIN'].includes(d?.diagnostic)?d.diagnostic:'WB_RESPONSE'
 res.setHeader('Cache-Control','no-store')
 if(req.method!=='POST')return res.status(405).json({error:'Método no permitido.'})
 try{
  const origin=process.env.PUBLIC_SITE_ORIGIN,base=process.env.ADMIN_BOOKING_URL,secret=process.env.WEB_BOOKING_SECRET
  if(!origin||!base||!secret||secret.length<32)return fail('WB_ENV')
  if(req.headers.origin!==origin)return fail('WB_ORIGIN',403,'Abre el sitio desde su dirección oficial.')
  let target;try{target=new URL(base)}catch{return fail('WB_URL')}
  if(target.protocol!=='https:'||target.pathname!=='/api/web-booking'||target.username||target.password||target.search||target.hash)return fail('WB_URL')
  const body=typeof req.body==='string'?JSON.parse(req.body):req.body
  if(!body||typeof body!=='object'||Array.isArray(body)||JSON.stringify(body).length>8192)return res.status(422).json({error:'Revisa los datos de la solicitud.'})
  const action=body.action
  if(!['config','availability','request','track'].includes(action))return res.status(422).json({error:'Acción no disponible.'})
  const forward=async payload=>fetch(target,{method:'POST',headers:{'Content-Type':'application/json','x-booking-secret':secret,'x-booking-reference':reference},body:JSON.stringify(payload),redirect:'error',signal:AbortSignal.timeout(15000)})
  if(action==='config'){
   const upstream=await forward({action:'booking-meta'})
   const d=await upstream.json().catch(()=>null)
   if(!upstream.ok)return fail(upstreamCode(upstream.status,d))
   if(!d||typeof d.enabled!=='boolean')return fail('WB_RESPONSE')
   if(!d.enabled)return res.json({enabled:false,reason:'paused',reference,minDate:d.minDate,maxDate:d.maxDate,zone:d.zone})
   const info=await fetchProfile(forward);if(info.error)return fail(info.error)
   if(!profileReady(info.profile))return res.json({enabled:false,reason:'site',reference,minDate:d.minDate,maxDate:d.maxDate,zone:d.zone})
   if(!Array.isArray(d.services)||!d.services.length)return fail('WB_RESPONSE')
   if(!process.env.TURNSTILE_SECRET||!process.env.TURNSTILE_SITE_KEY)return fail('WB_CAPTCHA')
   return res.json({enabled:true,reference,minDate:d.minDate,maxDate:d.maxDate,zone:d.zone,services:d.services.filter(s=>typeof s==='string'&&s.length>0&&s.length<=100),privacy:info.profile.privacy,profile:info.profile,siteKey:process.env.TURNSTILE_SITE_KEY})
  }
  if(action==='request'){const info=await fetchProfile(forward);if(info.error)return fail(info.error);if(!profileReady(info.profile))return fail('WB_PRIVACY',409,'Las solicitudes todavía no están disponibles. Contacta con recepción.')}
  if(action==='request'){
   if(!process.env.TURNSTILE_SECRET||!process.env.TURNSTILE_SITE_KEY)return fail('WB_CAPTCHA')
   if(typeof body.captcha!=='string'||!body.captcha||body.captcha.length>2048)return res.status(422).json({error:'Completa la verificación de seguridad.'})
   const verification=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret:process.env.TURNSTILE_SECRET,response:body.captcha}),signal:AbortSignal.timeout(8000)})
   const check=await verification.json()
   if(!check.success||check.hostname!==new URL(origin).hostname)return res.status(403).json({error:'Completa la verificación de seguridad nuevamente.'})
  }
  // Reconstruct allowed inputs; never forward arbitrary actions or secret-bearing fields.
  let payload
  if(action==='track')payload={action,code:body.code,phone:body.phone}
  else if(action==='availability')payload={action,day:body.day,service:body.service}
  else payload={action,day:body.day,doctorId:body.doctorId,box:body.box,startTime:body.startTime,endTime:body.endTime,service:body.service,name:body.name,phone:body.phone,email:body.email,consent:body.consent,code:body.code}
  const upstream=await forward(payload)
  const d=await upstream.json().catch(()=>null)
  if(!d||upstream.status===401||upstream.status===403||upstream.status>=500||upstream.status===405)return fail(upstreamCode(upstream.status,d))
  if(action==='availability'&&upstream.ok&&!Array.isArray(d.slots))return fail('WB_RESPONSE')
  return res.status(upstream.status).json({...d,reference})
 }catch{return fail('WB_NETWORK')}
}
