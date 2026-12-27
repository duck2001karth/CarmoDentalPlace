const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {execFileSync}=require('node:child_process');
const root=path.join(__dirname,'..');
test('Git ignora credenciales y permite plantilla',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'carmo-git-'));
 try {fs.copyFileSync(path.join(root,'.gitignore'),path.join(dir,'.gitignore'));execFileSync('git',['init','-q'],{cwd:dir});
 for(const f of ['.env','.env.local','.env.production','public/.env','private.pem','credentials.json','secrets/token.txt','.vercel/project.json'])execFileSync('git',['check-ignore','-q',f],{cwd:dir});
 assert.throws(()=>execFileSync('git',['check-ignore','-q','.env.example'],{cwd:dir}));
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});
test('plantilla sin secretos y carpeta pública sin archivos privados',()=>{
 const env=fs.readFileSync(path.join(root,'.env.example'),'utf8');
 for(const key of ['WEB_BOOKING_SECRET','TURNSTILE_SECRET','CRON_SECRET'])assert.match(env,new RegExp('^'+key+'=$','m'));
 for(const f of fs.readdirSync(path.join(root,'public'),{recursive:true}))assert.doesNotMatch(String(f),/(^|[\\/])\.env|\.(pem|key|p12|pfx)$/i);
 assert.equal(JSON.parse(fs.readFileSync(path.join(root,'vercel.json'))).outputDirectory,'public');
});
