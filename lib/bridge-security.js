const {createHash,createHmac,timingSafeEqual}=require('node:crypto')
const {isIP}=require('node:net')
const PROTOCOL=1
const VERSION='2.3.9'
function authorized(given,secret){
 if(typeof given!=='string'||typeof secret!=='string'||secret.length<32)return false
 const hash=s=>createHash('sha256').update(s).digest()
 return timingSafeEqual(hash(given),hash(secret))
}
function targetUrl(raw){
 const url=new URL(raw)
 if(url.protocol!=='https:'||url.pathname!=='/api/web-booking'||url.username||url.password||url.search||url.hash||url.port)throw Error('WB_URL')
 return url
}
function visitorKey(req,secret){
 const ip=req.headers['x-vercel-forwarded-for']
 if(typeof ip!=='string'||!isIP(ip.trim()))return undefined
 return createHmac('sha256',secret).update('carmo:tracking:'+ip.trim()).digest('hex')
}
const safeText=(value,max)=>typeof value==='string'&&value.length<=max?value:undefined
const time=value=>typeof value==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(value)
const day=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)
function safeResult(action,d){
 if(!d||typeof d!=='object')return null
 if(action==='availability'){
  if(!Array.isArray(d.slots)||d.slots.length>3000)return null
  const slots=[]
  for(const slot of d.slots){
   if(!slot||!safeText(slot.doctorId,128)||!safeText(slot.box,100)||!time(slot.startTime)||!time(slot.endTime))return null
   slots.push({doctorId:slot.doctorId,box:slot.box,startTime:slot.startTime,endTime:slot.endTime,doctorName:safeText(slot.doctorName,200)||'Profesional',doctorSpecialty:safeText(slot.doctorSpecialty,200)||'Odontólogo'})
  }
  return {slots}
 }
 if(action==='track')return ['PENDING','CONFIRMED','REJECTED','EXPIRED'].includes(d.status)&&day(d.day)&&time(d.startTime)&&time(d.endTime)?{status:d.status,day:d.day,startTime:d.startTime,endTime:d.endTime}:null
 if(action==='request')return ['PENDING','RECEIVED'].includes(d.status)&&typeof d.code==='string'&&(/^[a-f0-9]{48}$/.test(d.code)||/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{12}$/.test(d.code))?{code:d.code,status:d.status}:null
 return null
}
module.exports={PROTOCOL,VERSION,authorized,targetUrl,visitorKey,safeResult}
