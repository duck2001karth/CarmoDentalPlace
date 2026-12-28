const {test}=require('node:test')
const assert=require('node:assert/strict')
const profile={privacyReviewed:true,privacy:'Aviso de prueba',contact:{phone:'000000000',whatsapp:''},socials:{}}
const handler=require('../api/booking')
test('config confirms admin connection; tracking works with CAPTCHA unconfigured; private actions rejected',async()=>{
 const orig=global.fetch;const keys=['PUBLIC_SITE_ORIGIN','ADMIN_BOOKING_URL','WEB_BOOKING_SECRET','TURNSTILE_SECRET','TURNSTILE_SITE_KEY'];const old=Object.fromEntries(keys.map(k=>[k,process.env[k]]))
 Object.assign(process.env,{PUBLIC_SITE_ORIGIN:'https://public.example',ADMIN_BOOKING_URL:'https://admin.example/api/web-booking',WEB_BOOKING_SECRET:'s'.repeat(32),TURNSTILE_SECRET:'fake-private',TURNSTILE_SITE_KEY:'fake-public'})
 let result;let status;const res={setHeader(){},status(n){status=n;return this},json(x){result=x;return this}}
 const req=body=>({method:'POST',headers:{origin:process.env.PUBLIC_SITE_ORIGIN},body})
 try{
  let sent;global.fetch=async(url,opts)=>{sent=JSON.parse(opts.body);assert.equal(url.href,process.env.ADMIN_BOOKING_URL);return {ok:true,status:200,json:async()=>sent.action==='booking-meta'?{enabled:true,minDate:'2027-01-01',maxDate:'2027-01-30',zone:'America/Guayaquil',services:['Consulta general','Cirugía oral']}:sent.action==='public-profile'?{profile}:{status:'PENDING',day:'2027-01-01',startTime:'09:00',endTime:'10:00'}}}
  await handler(req({action:'config'}),res);assert.equal(sent.action,'public-profile');assert.equal(result.enabled,true);assert.equal(result.siteKey,'fake-public');assert(result.services.includes('Cirugía oral'));assert.equal(result.privacy,'Aviso de prueba');assert.equal(result.secret,undefined)
  delete process.env.TURNSTILE_SECRET;await handler(req({action:'track',code:'a'.repeat(48),secret:'not-forwarded'}),res);assert.equal(status,200);assert.deepEqual(sent,{action:'track',code:'a'.repeat(48)})
  await handler(req({action:'track',code:'K7M4-P9X2-R6T8',phone:'+593999999999'}),res);assert.deepEqual(sent,{action:'track',code:'K7M4-P9X2-R6T8',phone:'+593999999999'});
  await handler(req({action:'notify'}),res);assert.equal(status,422)
  await handler(req({action:'request',captcha:'fake'}),res);assert.equal(status,503)
  await handler({...req({action:'config'}),headers:{origin:'https://wrong.example'}},res);assert.equal(status,403)
 }finally{global.fetch=orig;for(const k of keys)old[k]===undefined?delete process.env[k]:process.env[k]=old[k]}
})
