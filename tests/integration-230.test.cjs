const {test}=require('node:test')
const assert=require('node:assert/strict')
const {authorized,targetUrl,visitorKey,safeResult}=require('../lib/bridge-security')
const health=require('../api/booking-health'),booking=require('../api/booking')
const secret='s'.repeat(64)
const res=()=>({statusCode:200,headers:{},setHeader(k,v){this.headers[k]=v},status(n){this.statusCode=n;return this},json(x){this.body=x;return this}})
test('secrets are constant-length hashes for comparison, tracking client is pseudonymous and rows are whitelisted',()=>{
 assert(authorized(secret,secret));assert(!authorized('x',secret));assert(!authorized(secret,'short'))
 assert.throws(()=>targetUrl('http://example.com/api/web-booking'));assert.throws(()=>targetUrl('https://a.example/api/web-booking?secret=x'))
 const key=visitorKey({headers:{'x-vercel-forwarded-for':'192.0.2.1'}},secret)
 assert.match(key,/^[a-f0-9]{64}$/);assert.notEqual(key,visitorKey({headers:{'x-vercel-forwarded-for':'192.0.2.2'}},secret));assert.equal(visitorKey({headers:{'x-forwarded-for':'192.0.2.1'}},secret),undefined)
 assert.deepEqual(safeResult('track',{status:'CONFIRMED',day:'2027-01-01',startTime:'10:00',endTime:'11:00',phone:'private',patientId:'private'}),{status:'CONFIRMED',day:'2027-01-01',startTime:'10:00',endTime:'11:00'})
 assert.equal(safeResult('track',{status:'CONFIRMED'}),null)
 assert.equal(safeResult('availability',{slots:[{doctorId:'a',box:'1',startTime:'10:00',endTime:'11:00',patient:'private'}]}).slots[0].patient,undefined)
})
test('health is authenticated and a non-JSON 429 remains distinguishable',async()=>{
 const orig=global.fetch,keys=['WEB_BOOKING_SECRET','PUBLIC_SITE_ORIGIN','ADMIN_BOOKING_URL'],old=Object.fromEntries(keys.map(k=>[k,process.env[k]]))
 Object.assign(process.env,{WEB_BOOKING_SECRET:secret,PUBLIC_SITE_ORIGIN:'https://public.example',ADMIN_BOOKING_URL:'https://admin.example/api/web-booking'})
 try{
  let calls=0
  global.fetch=async()=>{calls++;return {ok:true,status:200,json:async()=>({protocol:1,secret:'never expose'})}}
  let r=res();await health({method:'POST',headers:{}},r);assert.equal(r.statusCode,403);assert.equal(calls,0)
  r=res();await health({method:'POST',headers:{'x-booking-secret':secret}},r);assert.equal(r.body.bridge,'ok');assert.equal(r.body.secret,undefined)
  global.fetch=async()=>({ok:false,status:429,json:async()=>{throw Error('html challenge')}})
  r=res();await booking({method:'POST',headers:{origin:process.env.PUBLIC_SITE_ORIGIN},body:{action:'config'}},r);assert.equal(r.statusCode,429);assert.equal(r.body.diagnostic,'WB_LIMIT');assert.equal(r.headers['Retry-After'],'300')
 }finally{global.fetch=orig;for(const k of keys)old[k]===undefined?delete process.env[k]:process.env[k]=old[k]}
})
