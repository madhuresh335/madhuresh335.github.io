// Regenerates api/*.json from the data in index.html. Run after editing that data:  node tools/build-api.js .
const fs=require("fs"),path=require("path");
const root=process.argv[2],html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const between=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);if(i<0||j<0)throw new Error("marker "+a);return html.slice(i,j)};
const code=between("const EMAIL","const P={")+between("const SITE","/* real request")+"return {api,skills,groups:[...new Set(skills.map(s=>s[0]))],slug,SITE};";
const {api,groups,slug,SITE}=new Function("matchMedia",code)(()=>({matches:false}));
const out={"me":api.me(),"experience":api.experience(),"impact":api.impact(),"skills":api.skills("all"),"contact":api.contact()};
groups.forEach(g=>out["skills/"+slug(g)]=api.skills(slug(g)));
const dir=path.join(root,"api");fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(path.join(dir,"skills"),{recursive:true});
const list=[];
for(const [k,v] of Object.entries(out)){
  fs.writeFileSync(path.join(dir,k+".json"),JSON.stringify(v,null,2)+"\n");
  // /api/me (no extension) -> GitHub Pages looks for me.html, so redirect it to the JSON
  fs.writeFileSync(path.join(dir,k+".html"),`<!DOCTYPE html><meta charset="utf-8"><title>/api/${k}</title><meta http-equiv="refresh" content="0;url=${path.posix.basename(k)}.json"><link rel="canonical" href="${SITE}/api/${k}.json"><a href="${path.posix.basename(k)}.json">/api/${k}.json</a>\n`);
  list.push("/api/"+k+".json");
}
fs.writeFileSync(path.join(dir,"index.json"),JSON.stringify({name:"Madhuresh U profile API",docs:SITE+"/#playground",endpoints:list},null,2)+"\n");
fs.writeFileSync(path.join(dir,"index.html"),`<!DOCTYPE html><meta charset="utf-8"><title>/api</title><meta http-equiv="refresh" content="0;url=index.json"><a href="index.json">/api/index.json</a>\n`);
console.log(list.join("\n"));
