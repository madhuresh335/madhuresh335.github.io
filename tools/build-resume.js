// Prints resume/resume.html to a PDF with headless Edge (or Chrome).
//   node tools/build-resume.js .                -> resume/Madhuresh_U_Resume.pdf
//   node tools/build-resume.js . out/file.pdf   -> custom output path (relative to the repo)
const fs=require("fs"),path=require("path"),{execFileSync}=require("child_process");
const root=path.resolve(process.argv[2]||".");
const src="file:///"+path.join(root,"resume","resume.html").replace(/\\/g,"/");
const out=path.resolve(root,process.argv[3]||path.join("resume","Madhuresh_U_Resume.pdf"));
const browsers=[
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome","/usr/bin/chromium"];
const exe=browsers.find(p=>fs.existsSync(p));
if(!exe)throw new Error("No Edge or Chrome found; open resume/resume.html in a browser and print to PDF instead.");
execFileSync(exe,["--headless=new","--disable-gpu","--no-pdf-header-footer",`--print-to-pdf=${out}`,src],{stdio:"ignore"});
console.log("wrote",out,Math.round(fs.statSync(out).size/1024)+" KB");
