const {randomBytes}=require('node:crypto')
const {targetUrl}=require('./bridge-security')
// Shared transport. Every server-side bridge call uses the exact HTTPS endpoint,
// no redirect, bounded timeout and only the shared credential.
function createForward({reference=randomBytes(16).toString('hex'),timeout=15000,client}={}){
 const secret=process.env.WEB_BOOKING_SECRET
 if(typeof secret!=='string'||secret.length<32)throw Error('WB_ENV')
 let url
 try{url=targetUrl(process.env.ADMIN_BOOKING_URL)}catch{throw Error('WB_URL')}
 return payload=>fetch(url,{method:'POST',headers:{'Content-Type':'application/json','x-booking-secret':secret,'x-booking-reference':reference,...(client?{'x-booking-client':client}:{})},body:JSON.stringify(payload),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(timeout)})
}
function decodeBody(raw){
 let body
 try{
  if(typeof raw==='string'&&Buffer.byteLength(raw)>8192)return {status:413}
  body=typeof raw==='string'?JSON.parse(raw):raw
  if(!body||typeof body!=='object'||Array.isArray(body))return {status:422}
  if(Buffer.byteLength(JSON.stringify(body))>8192)return {status:413}
 }catch{return {status:422}}
 return {body}
}
function isBrowserOrigin(req,origin){
 if(req.headers.origin!==origin)return false
 return !['cross-site','same-site'].includes(req.headers['sec-fetch-site'])
}
module.exports={createForward,decodeBody,isBrowserOrigin}
