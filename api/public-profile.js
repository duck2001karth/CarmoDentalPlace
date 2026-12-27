const {fetchProfile,profileForward}=require('../lib/public-profile')
module.exports=async function(req,res){
 res.setHeader('Cache-Control','no-store')
 if(req.method!=='GET')return res.status(405).json({error:'Método no permitido.'})
 try{
  const result=await fetchProfile(profileForward())
  if(result.error)return res.status(503).json({error:'No pudimos consultar los datos de contacto.'})
  return res.status(200).json({profile:result.profile})
 }catch{return res.status(503).json({error:'No pudimos consultar los datos de contacto.'})}
}
