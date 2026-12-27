const {test}=require('node:test')
const assert=require('node:assert/strict')
const handler=require('../api/content')
test('public proxy only requests published content and never returns internal slots',async()=>{
 const originalFetch=global.fetch
 process.env.WEB_BOOKING_SECRET='x'.repeat(32)
 process.env.ADMIN_BOOKING_URL='https://admin.example.com/api/web-booking'
 let body,status=200
 const res={setHeader(){},status(n){status=n;return this},json(x){body=x;return this}}
 try{
  global.fetch=async(url,opts)=>{assert.equal(url.href,process.env.ADMIN_BOOKING_URL);assert.deepEqual(JSON.parse(opts.body),{action:'content'});return {ok:true,json:async()=>({content:{hero:{title:'Public'},bookingEnabled:false,socials:{instagram:'https://www.instagram.com/carmo_dental/',internal:'private'},slots:[{doctorId:'private'}],draft:'private'},authorId:'private'})}}
  await handler({method:'GET'},res);assert.equal(status,200);assert.equal(body.content.hero.title,'Public');assert.equal(body.content.slots,undefined);assert.equal(body.content.draft,undefined);assert.equal(body.content.socials.instagram,'https://www.instagram.com/carmo_dental/');assert.equal(body.content.socials.internal,undefined);assert.equal(body.authorId,undefined)
  await handler({method:'POST'},res);assert.equal(status,405)
  global.fetch=async()=>({ok:false});await handler({method:'GET'},res);assert.equal(status,503)
 }finally{global.fetch=originalFetch;delete process.env.WEB_BOOKING_SECRET;delete process.env.ADMIN_BOOKING_URL}
})
