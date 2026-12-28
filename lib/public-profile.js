// Only public fields cross the bridge. Never expose arbitrary administrative data.
const {createForward}=require('./booking-transport')
const fields={address:300,phone:50,whatsapp:20,email:254,hours:500}
const networks={instagram:['instagram.com','www.instagram.com'],facebook:['facebook.com','www.facebook.com','m.facebook.com'],tiktok:['tiktok.com','www.tiktok.com'],youtube:['youtube.com','www.youtube.com','youtu.be']}
function clean(value,max){return typeof value==='string'?value.trim().slice(0,max):''}
function safeLink(value,hosts){try{const url=new URL(clean(value,400));return url.protocol==='https:'&&!url.username&&!url.password&&!url.port&&hosts.includes(url.hostname)&&url.pathname!=='/'?url.href:''}catch{return ''}}
function sanitizeProfile(value){
 if(!value||typeof value!=='object'||!value.contact||!value.socials||typeof value.privacyReviewed!=='boolean'||typeof value.privacy!=='string')return null
 const contact=Object.fromEntries(Object.entries(fields).map(([key,max])=>[key,clean(value.contact[key],max)]))
 if(!/^\+?[0-9]{7,15}$/.test(contact.whatsapp))contact.whatsapp=''
 const socials=Object.fromEntries(Object.entries(networks).map(([key,hosts])=>[key,safeLink(value.socials[key],hosts)]))
 return {contact,socials,privacy:clean(value.privacy,5000),privacyReviewed:value.privacyReviewed}
}
function profileReady(p){return !!p&&p.privacyReviewed&&!!p.privacy&&!p.privacy.toLowerCase().includes('la clínica debe completar su aviso oficial')&&!!(p.contact.phone||p.contact.whatsapp)}
async function fetchProfile(forward){
 const response=await forward({action:'public-profile'});const body=await response.json().catch(()=>null)
 if(!response.ok||!body||!Object.hasOwn(body,'profile'))return {error:response.status===403?'WB_AUTH':response.status===429?'WB_LIMIT':['WB_SETTINGS','WB_DATA','WB_ADMIN'].includes(body?.diagnostic)?body.diagnostic:'WB_RESPONSE'}
 if(body.profile===null)return {profile:null}
 const profile=sanitizeProfile(body.profile);return profile?{profile}:{error:'WB_RESPONSE'}
}
function profileForward(reference){return createForward({reference,timeout:10000})}
module.exports={sanitizeProfile,profileReady,fetchProfile,profileForward}
