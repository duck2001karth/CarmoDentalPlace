const {test}=require('node:test'),assert=require('node:assert/strict')
const {sanitizeProfile,profileReady,fetchProfile}=require('../lib/public-profile')
const booking=require('../api/booking'),contact=require('../api/public-profile')
const profile={contact:{phone:'022345678',whatsapp:'+593999999999',address:'Dirección de prueba',hours:'Lunes a viernes',private:'no'},socials:{instagram:'https://www.instagram.com/carmo_dental/',facebook:'https://facebook.com.evil.test/one'},privacy:'Aviso oficial de prueba',privacyReviewed:true,secret:'never'}
test('profile is whitelisted; malicious links and private fields are removed',()=>{
 const p=sanitizeProfile(profile);assert(profileReady(p));assert.equal(p.secret,undefined);assert.equal(p.contact.private,undefined);assert.equal(p.socials.facebook,'');assert.equal(p.socials.instagram,profile.socials.instagram)
 assert(!profileReady({...p,privacyReviewed:false}));assert(!profileReady({...p,privacy:'La clínica debe completar su aviso oficial'}))
})
test('booking readiness reflects changes from admin, even while static content remains unchanged',async()=>{
 const orig=global.fetch,keys=['PUBLIC_SITE_ORIGIN','ADMIN_BOOKING_URL','WEB_BOOKING_SECRET','TURNSTILE_SECRET','TURNSTILE_SITE_KEY'],old=Object.fromEntries(keys.map(k=>[k,process.env[k]]));Object.assign(process.env,{PUBLIC_SITE_ORIGIN:'https://public.example',ADMIN_BOOKING_URL:'https://admin.example/api/web-booking',WEB_BOOKING_SECRET:'s'.repeat(32),TURNSTILE_SECRET:'fake-private',TURNSTILE_SITE_KEY:'fake-public'})
 let current=null;const res=()=>({statusCode:200,setHeader(){},status(n){this.statusCode=n;return this},json(x){this.body=x;return this}})
 try{
 global.fetch=async(url,opts)=>{assert.equal(url.href,process.env.ADMIN_BOOKING_URL);assert.equal(opts.headers['x-booking-secret'],'s'.repeat(32));const b=JSON.parse(opts.body);return {ok:true,status:200,json:async()=>b.action==='booking-meta'?{enabled:true,minDate:'2027-01-01',maxDate:'2027-01-30',zone:'America/Guayaquil',services:['Cirugía oral']}:b.action==='public-profile'?{profile:current}:{status:'PENDING',day:'2027-01-01',startTime:'09:00',endTime:'10:00'}}}
 const cfg=()=>{const r=res();return booking({method:'POST',headers:{origin:process.env.PUBLIC_SITE_ORIGIN},body:{action:'config'}},r).then(()=>r)}
 assert.equal((await cfg()).body.reason,'site')
 current=profile;const enabled=await cfg();assert.equal(enabled.body.enabled,true);assert.equal(enabled.body.privacy,profile.privacy);assert.equal(enabled.body.profile.secret,undefined)
 const pub=res();await contact({method:'GET'},pub);assert.equal(pub.body.profile.contact.address,profile.contact.address);assert.equal(pub.body.profile.secret,undefined)
 current={...profile,privacyReviewed:false};assert.equal((await cfg()).body.enabled,false)
 const blocked=res();await booking({method:'POST',headers:{origin:process.env.PUBLIC_SITE_ORIGIN},body:{action:'request'}},blocked);assert.equal(blocked.body.diagnostic,'WB_PRIVACY')
 const tracking=res();await booking({method:'POST',headers:{origin:process.env.PUBLIC_SITE_ORIGIN},body:{action:'track',code:'a'.repeat(48)}},tracking);assert.equal(tracking.body.status,'PENDING')
 }finally{global.fetch=orig;for(const k of keys)old[k]===undefined?delete process.env[k]:process.env[k]=old[k]}
})
