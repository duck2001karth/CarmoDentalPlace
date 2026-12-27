module.exports=async function(req,res){
 res.setHeader('Cache-Control','no-store')
 if(req.method!=='GET')return res.status(405).json({error:'Método no permitido.'})
 try{
  const secret=process.env.WEB_BOOKING_SECRET||'',base=new URL(process.env.ADMIN_BOOKING_URL||'')
  if(secret.length<32||base.protocol!=='https:'||base.pathname!=='/api/web-booking')throw Error('config')
  const r=await fetch(base,{method:'POST',headers:{'Content-Type':'application/json','x-booking-secret':secret},body:JSON.stringify({action:'content'}),redirect:'error',signal:AbortSignal.timeout(10000)})
  if(!r.ok)throw Error('upstream')
  const d=await r.json()
  // Whitelist again at the public edge: never forward draft, author, slots or versions.
  if(!d.content)return res.json({content:null})
  const {hero,about,services,professionals,gallery,articles,faq,contact,socials,seo,privacy,bookingEnabled}=d.content
  return res.json({content:{hero,about,services,professionals,gallery,articles,faq,contact,socials:socials?{instagram:socials.instagram,facebook:socials.facebook,tiktok:socials.tiktok,youtube:socials.youtube}:undefined,seo,privacy,bookingEnabled}})
 }catch{return res.status(503).json({error:'No pudimos actualizar el contenido.'})}
}
