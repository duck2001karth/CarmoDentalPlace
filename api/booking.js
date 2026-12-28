const {randomBytes}=require('node:crypto')
const {visitorKey,safeResult}=require('../lib/bridge-security')
const {createForward,decodeBody,isBrowserOrigin}=require('../lib/booking-transport')
const {fetchProfile,profileReady}=require('../lib/public-profile')
module.exports=async function(req,res){
 const reference=randomBytes(16).toString('hex')
 const fail=(diagnostic,status=503,error='No pudimos consultar la agenda. Intenta de nuevo o contacta a recepción.')=>{console.warn('[Reservas web]',JSON.stringify({reference,diagnostic,status}));return res.status(status).json({error,diagnostic,reference})}
 const rateFail=()=>{res.setHeader('Retry-After','300');return fail('WB_LIMIT',429,'Has alcanzado un límite de solicitudes. Espera o contacta a recepción.')}
 const upstreamCode=(status,d)=>[401,403].includes(status)?'WB_AUTH':[404,405].includes(status)?'WB_ROUTE':['WB_SETTINGS','WB_DATA','WB_ADMIN'].includes(d?.diagnostic)?d.diagnostic:'WB_RESPONSE'
 res.setHeader('Cache-Control','no-store')
 if(req.method!=='POST')return res.status(405).json({error:'Método no permitido.'})
 try{
  const origin=process.env.PUBLIC_SITE_ORIGIN,base=process.env.ADMIN_BOOKING_URL,secret=process.env.WEB_BOOKING_SECRET
  if(!origin||!base||!secret||secret.length<32)return fail('WB_ENV')
  if(!isBrowserOrigin(req,origin))return fail('WB_ORIGIN',403,'Abre el sitio desde su dirección oficial.')
  const type=req.headers['content-type']
  if(type&&(!/^application\/json(?:\s*;|$)/i.test(type)))return res.status(415).json({error:'Formato de solicitud no admitido.'})
  const decoded=decodeBody(req.body)
  if(decoded.status)return res.status(decoded.status).json({error:'Revisa los datos de la solicitud.'})
  const body=decoded.body
  const action=body.action
  if(!['config','availability','request','track'].includes(action))return res.status(422).json({error:'Acción no disponible.'})
  const client=visitorKey(req,secret)
  let forward;try{forward=createForward({reference,client})}catch(e){return fail(e.message==='WB_ENV'?'WB_ENV':'WB_URL')}
  if(action==='config'){
   const upstream=await forward({action:'booking-meta'})
   const d=await upstream.json().catch(()=>null)
   if(upstream.status===429)return rateFail()
   if(!upstream.ok)return fail(upstreamCode(upstream.status,d))
   if(!d||typeof d.enabled!=='boolean'||typeof d.minDate!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d.minDate)||typeof d.maxDate!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d.maxDate)||typeof d.zone!=='string'||d.zone.length>100)return fail('WB_RESPONSE')
   if(!d.enabled)return res.json({enabled:false,reason:'paused',reference,minDate:d.minDate,maxDate:d.maxDate,zone:d.zone})
   const info=await fetchProfile(forward);if(info.error)return info.error==='WB_LIMIT'?rateFail():fail(info.error)
   if(!profileReady(info.profile))return res.json({enabled:false,reason:'site',reference,minDate:d.minDate,maxDate:d.maxDate,zone:d.zone})
   if(!Array.isArray(d.services)||!d.services.length||d.services.length>100||!d.services.every(s=>typeof s==='string'&&s.length>0&&s.length<=100))return fail('WB_RESPONSE')
   if(!process.env.TURNSTILE_SECRET||!process.env.TURNSTILE_SITE_KEY)return fail('WB_CAPTCHA')
   return res.json({enabled:true,reference,minDate:d.minDate,maxDate:d.maxDate,zone:d.zone,services:d.services.filter(s=>typeof s==='string'&&s.length>0&&s.length<=100),privacy:info.profile.privacy,profile:info.profile,siteKey:process.env.TURNSTILE_SITE_KEY})
  }
  if(action==='request'){const info=await fetchProfile(forward);if(info.error)return info.error==='WB_LIMIT'?rateFail():fail(info.error);if(!profileReady(info.profile))return fail('WB_PRIVACY',409,'Las solicitudes todavía no están disponibles. Contacta con recepción.')}
  if(action==='request'){
   if(!process.env.TURNSTILE_SECRET||!process.env.TURNSTILE_SITE_KEY)return fail('WB_CAPTCHA')
   if(typeof body.captcha!=='string'||!body.captcha||body.captcha.length>2048)return res.status(422).json({error:'Completa la verificación de seguridad.'})
   const verification=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret:process.env.TURNSTILE_SECRET,response:body.captcha}),signal:AbortSignal.timeout(8000)})
   const check=await verification.json()
   if(!verification.ok||check.success!==true||check.hostname!==new URL(origin).hostname)return res.status(403).json({error:'Completa la verificación de seguridad nuevamente.'})
  }
  // Reconstruct allowed inputs; never forward arbitrary actions or secret-bearing fields.
  let payload
  if(action==='track')payload={action,code:body.code,phone:body.phone}
  else if(action==='availability')payload={action,day:body.day,service:body.service}
  else payload={action,day:body.day,doctorId:body.doctorId,box:body.box,startTime:body.startTime,endTime:body.endTime,service:body.service,name:body.name,phone:body.phone,email:body.email,consent:body.consent,code:body.code}
  const upstream=await forward(payload)
  const d=await upstream.json().catch(()=>null)
  if(upstream.status===429)return rateFail()
  if(!d||upstream.status===401||upstream.status===403||upstream.status>=500||upstream.status===405)return fail(upstreamCode(upstream.status,d))
  if(!upstream.ok){
   const messages={404:'No encontramos la solicitud con esos datos.',409:'El horario o la solicitud cambió. Vuelve a consultar la disponibilidad.',422:'Revisa los datos de la solicitud.'}
   return res.status(messages[upstream.status]?upstream.status:503).json({error:messages[upstream.status]||'No pudimos completar la solicitud.',reference})
  }
  const result=safeResult(action,d)
  if(!result)return fail('WB_RESPONSE')
  return res.status(upstream.status).json({...result,reference})
 }catch{return fail('WB_NETWORK')}
}
