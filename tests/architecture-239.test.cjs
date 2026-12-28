const {test}=require('node:test'),assert=require('node:assert/strict')
const {decodeBody,isBrowserOrigin,createForward}=require('../lib/booking-transport')
const booking=require('../api/booking'),cron=require('../api/booking-cron')
test('malformed or overlong content cannot reach the bridge and origins are exact',()=>{
 assert.equal(decodeBody('abc').status,422)
 assert.equal(decodeBody({x:'a'.repeat(9000)}).status,413)
 assert.equal(decodeBody([]).status,422)
 assert.deepEqual(decodeBody('{"action":"config"}').body,{action:'config'})
 assert(!isBrowserOrigin({headers:{origin:'https://public.example','sec-fetch-site':'cross-site'}},'https://public.example'))
 assert(!isBrowserOrigin({headers:{origin:'https://public.example.evil'}},'https://public.example'))
 assert(isBrowserOrigin({headers:{origin:'https://public.example'}},'https://public.example'))
})
test('shared transport and cron do not expose upstream private fields',async()=>{
 const orig=global.fetch,keys=['WEB_BOOKING_SECRET','CRON_SECRET','ADMIN_BOOKING_URL','PUBLIC_SITE_ORIGIN'],old=Object.fromEntries(keys.map(k=>[k,process.env[k]]))
 Object.assign(process.env,{WEB_BOOKING_SECRET:'s'.repeat(64),CRON_SECRET:'c'.repeat(64),ADMIN_BOOKING_URL:'https://admin.example/api/web-booking',PUBLIC_SITE_ORIGIN:'https://public.example'})
 const res=()=>({statusCode:200,setHeader(){},status(n){this.statusCode=n;return this},json(x){this.body=x;return this}})
 let calls=0
 try{
  global.fetch=async(url,opts)=>{calls++;assert.equal(String(url),process.env.ADMIN_BOOKING_URL);assert.equal(opts.redirect,'error');assert.equal(opts.cache,'no-store');return {ok:true,json:async()=>({enabled:true,sent:1,review:0,secret:'never'})}}
  let r=res();await cron({method:'GET',headers:{authorization:'Bearer wrong'}},r);assert.equal(r.statusCode,401);assert.equal(calls,0)
  r=res();await cron({method:'GET',headers:{authorization:'Bearer '+process.env.CRON_SECRET}},r);assert.deepEqual(r.body,{enabled:true,sent:1,review:0})
  r=res();await booking({method:'POST',headers:{origin:process.env.PUBLIC_SITE_ORIGIN,'content-type':'text/html'},body:{action:'config'}},r);assert.equal(r.statusCode,415);assert.equal(calls,1)
  process.env.ADMIN_BOOKING_URL='https://user:pass@admin.example/api/web-booking';assert.throws(()=>createForward(),/WB_URL/)
 }finally{global.fetch=orig;for(const k of keys)old[k]===undefined?delete process.env[k]:process.env[k]=old[k]}
})
