const {test}=require('node:test'),assert=require('node:assert/strict')
const handler=require('../api/booking')
test('public diagnostic distinguishes upstream auth, database and network failures without leaking private data',async()=>{
 const old=global.fetch;const keys=['PUBLIC_SITE_ORIGIN','ADMIN_BOOKING_URL','WEB_BOOKING_SECRET'];const env=Object.fromEntries(keys.map(k=>[k,process.env[k]]));Object.assign(process.env,{PUBLIC_SITE_ORIGIN:'https://public.example',ADMIN_BOOKING_URL:'https://admin.example/api/web-booking',WEB_BOOKING_SECRET:'s'.repeat(32)})
 const call=async()=>{const res={statusCode:200,setHeader(){},status(n){this.statusCode=n;return this},json(x){this.body=x;return this}};await handler({method:'POST',headers:{origin:'https://public.example'},body:{action:'config'}},res);assert.equal(res.statusCode,503);assert.match(res.body.reference,/^[a-f0-9]{32}$/);return res.body}
 try{
  let trace;global.fetch=async(_,opts)=>{trace=opts.headers['x-booking-reference'];return {ok:false,status:403,json:async()=>({error:'private details'})}}
  const denied=await call();assert.equal(denied.diagnostic,'WB_AUTH');assert.equal(denied.reference,trace);assert(!JSON.stringify(denied).includes('private details'))
  global.fetch=async()=>({ok:false,status:503,json:async()=>({diagnostic:'WB_DATA',secret:'private'})});assert.equal((await call()).diagnostic,'WB_DATA')
  global.fetch=async()=>{throw Error('private URL')};assert.equal((await call()).diagnostic,'WB_NETWORK')
 }finally{global.fetch=old;for(const k of keys)env[k]===undefined?delete process.env[k]:process.env[k]=env[k]}
})
