// Regenerates api/*.json from the data in index.html. Run after editing that data:  node tools/prerender.js . && node tools/build-api.js .
const fs=require("fs"),path=require("path");
const root=process.argv[2],html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const between=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);if(i<0||j<0)throw new Error("marker "+a);return html.slice(i,j)};
const code=between("const EMAIL","const P={")+between("const SITE","/* real request")+"return {api,skills,groups:[...new Set(skills.map(s=>s[0]))],slug,SITE};";
const {api,groups,slug,SITE}=new Function("matchMedia",code)(()=>({matches:false}));
const out={"me":api.me(),"experience":api.experience(),"impact":api.impact(),"skills":api.skills("all"),"projects":api.projects(),"contact":api.contact()};
groups.forEach(g=>out["skills/"+slug(g)]=api.skills(slug(g)));
const dir=path.join(root,"api");fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(path.join(dir,"skills"),{recursive:true});
// Public API = the Cloudflare Worker, which serves these files under clean URLs (/api/me, /api/skills?group=data).
const API=(html.match(/const API="([^"]+)"/)||[])[1];if(!API)throw new Error("const API not found in index.html");
const clean=k=>k.startsWith("skills/")?"/api/skills?group="+k.slice(7):"/api/"+k;
const redirect=(title,to)=>`<!DOCTYPE html><meta charset="utf-8"><title>${title}</title><meta http-equiv="refresh" content="0;url=${to}"><link rel="canonical" href="${to}"><a href="${to}">${to}</a>\n`;
for(const [k,v] of Object.entries(out)){
  fs.writeFileSync(path.join(dir,k+".json"),JSON.stringify(v,null,2)+"\n");
  // github.io/api/me in a browser -> forward to the clean Worker URL
  fs.writeFileSync(path.join(dir,k+".html"),redirect(clean(k),API+clean(k)));
}
const index={name:"Madhuresh U profile API",base_url:API,docs:SITE+"/#playground",
  endpoints:[
    {method:"GET",path:"/api/me",description:"Profile summary"},
    {method:"GET",path:"/api/experience",description:"Roles and dates"},
    {method:"GET",path:"/api/impact",description:"Measured results"},
    {method:"GET",path:"/api/skills",description:"All skills, grouped",query:{group:groups.map(slug)}},
    {method:"GET",path:"/api/projects",description:"Products I've worked on"},
    {method:"GET",path:"/api/contact",description:"How to reach me"}]};
fs.writeFileSync(path.join(dir,"index.json"),JSON.stringify(index,null,2)+"\n");
fs.writeFileSync(path.join(dir,"index.html"),redirect("/api",API+"/api"));
console.log(JSON.stringify(index,null,2));
