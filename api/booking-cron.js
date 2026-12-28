const {authorized}=require('../lib/bridge-security')
const {createForward}=require('../lib/booking-transport')
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 if(req.method!=='GET')return res.status(405).json({error:'Método no permitido.'})
 const token=req.headers.authorization
 const secret=process.env.CRON_SECRET
 if(typeof token!=='string'||!token.startsWith('Bearer ')||!authorized(token.slice(7),secret))return res.status(401).json({error:'No autorizado.'})
 try{
  const r=await createForward({timeout:55000})({action:'notify'})
  if(!r.ok)throw Error()
  const d=await r.json()
  if(!d||typeof d.enabled!=='boolean'||![d.sent,d.review].every(n=>Number.isSafeInteger(n)&&n>=0))throw Error()
  return res.json({enabled:d.enabled,sent:d.sent,review:d.review})
 }catch{return res.status(503).json({error:'No se pudo ejecutar la revisión de avisos.'})}
}
