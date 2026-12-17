// Writes the Impact, Experience and Skills HTML into index.html, so the content is in the page itself
// (search engines, link previews, ATS scrapers and readers without JavaScript see it; the page script re-renders over it).
// Run after editing the data in index.html:  node tools/prerender.js .   (then node tools/build-api.js . for the API)
const fs=require("fs"),path=require("path");
const file=path.join(process.argv[2]||".","index.html");
let html=fs.readFileSync(file,"utf8");

// Same data and templates the browser uses: everything from the data down to the templates (const T).
const i=html.indexOf("const EMAIL"),j=html.indexOf("const paint=");
if(i<0||j<0)throw new Error("data/template markers not found in index.html");
const code=html.slice(i,j)+"return {metrics,jobs,skills,competencies,projects,T};";
const {metrics,jobs,skills,competencies,projects,T}=new Function("matchMedia",code)(()=>({matches:false}));

const parts={
  mlist:metrics.map(T.tab).join(""),
  detail:metrics.map(m=>T.metric(m,true)).join(""),  // every result, so none is hidden behind a tab
  jobs:jobs.map((j,n)=>T.job(j,n,true)).join(""),     // every role open
  skills:skills.map(T.skill).join(""),
  comp:competencies.map(T.pill).join(""),
  projects:projects.map(T.project).join("")
};
for(const [k,v] of Object.entries(parts)){
  const re=new RegExp(`<!--pre:${k}-->[\\s\\S]*?<!--/pre:${k}-->`);
  if(!re.test(html))throw new Error(`marker <!--pre:${k}--> not found`);
  html=html.replace(re,()=>`<!--pre:${k}-->${v}<!--/pre:${k}-->`);
}
fs.writeFileSync(file,html);
console.log("prerendered:",Object.keys(parts).join(", "));
