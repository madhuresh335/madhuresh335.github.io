// Renders tools/og-card.html to og.png (1200x630), the image link previews show for the site.
//   node tools/build-og.js .
const fs=require("fs"),path=require("path"),{execFileSync}=require("child_process");
const root=path.resolve(process.argv[2]||".");
const src="file:///"+path.join(root,"tools","og-card.html").replace(/\\/g,"/");
const out=path.join(root,"og.png");
const browsers=[
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome","/usr/bin/chromium"];
const exe=browsers.find(p=>fs.existsSync(p));
if(!exe)throw new Error("No Edge or Chrome found.");
execFileSync(exe,["--headless=new","--disable-gpu","--hide-scrollbars","--virtual-time-budget=5000","--window-size=1200,630",`--screenshot=${out}`,src],{stdio:"ignore"});
console.log("wrote",out,Math.round(fs.statSync(out).size/1024)+" KB");
