const {test}=require('node:test')
const assert=require('node:assert/strict')
const handler=require('../api/content')
const {site,siteBookingReady}=require('../lib/site-booking')
test('public content is local, whitelisted, does not contact the admin',async()=>{
 const original=global.fetch;global.fetch=async()=>{throw Error('Unexpected upstream')}
 const res={setHeader(){},status(n){this.statusCode=n;return this},json(x){this.body=x;return this}}
 try{
  await handler({method:'GET'},res)
  assert.equal(res.body.content.hero.title,site.hero.title)
  assert(res.body.content.services.some(s=>s.name==='Cirugía oral'))
  assert.equal(res.body.content.slots,undefined)
  assert.equal(res.body.content.draft,undefined)
  assert.equal(res.body.content.contact,undefined)
  assert.equal(res.body.content.privacy,undefined)
  await handler({method:'POST'},res);assert.equal(res.statusCode,405)
 }finally{global.fetch=original}
})
test('profile readiness requires reviewed notice and public contact',()=>{
 assert.equal(siteBookingReady({...site,privacyReviewed:false}),false)
 assert.equal(siteBookingReady({...site,privacyReviewed:true,contact:{phone:'000000000'},privacy:'La clínica debe completar su aviso oficial'}),false)
 assert.equal(siteBookingReady({...site,privacyReviewed:true,contact:{phone:'000000000'},privacy:'Aviso de prueba'}),true)
 assert.equal(siteBookingReady({...site,privacyReviewed:true,contact:{phone:''},privacy:'Aviso de prueba'}),false)
})
