const {randomBytes}=require('node:crypto')
const {authorized,PROTOCOL,VERSION}=require('../lib/bridge-security')
const {createForward}=require('../lib/booking-transport')
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 if(req.method!=='POST')return res.status(405).json({error:'Método no permitido.'})
 const secret=process.env.WEB_BOOKING_SECRET
 if(!authorized(req.headers['x-booking-secret'],secret))return res.status(403).json({error:'No autorizado.'})
 const reference=randomBytes(16).toString('hex')
 const result={reference,protocol:PROTOCOL,version:VERSION,turnstileConfigured:!!process.env.TURNSTILE_SECRET&&!!process.env.TURNSTILE_SITE_KEY,cronConfigured:(process.env.CRON_SECRET||'').length>=32,originConfigured:false,bridge:'unavailable'}
 try{
  const origin=new URL(process.env.PUBLIC_SITE_ORIGIN)
  result.originConfigured=origin.protocol==='https:'&&origin.origin===process.env.PUBLIC_SITE_ORIGIN
 }catch{}
 try{
  const upstream=await createForward({reference,timeout:8000})({action:'health'})
  if(upstream.status===429)result.bridge='limited'
  else if(upstream.status===401||upstream.status===403)result.bridge='denied'
  else if(upstream.status===404||upstream.status===405||upstream.status===422)result.bridge='incompatible'
  else if(upstream.ok){const data=await upstream.json();result.bridge=data.protocol===PROTOCOL?'ok':'incompatible'}
 }catch{}
 return res.status(200).json(result)
}
