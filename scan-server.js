import express from "express";
import { timingSafeEqual, createHash } from "node:crypto";
import { extractPage } from "./extract-page.js";
import { mapTokens } from "./token-mapper.js";
import { workspace } from "./token-workspace.js";
import { chromium } from "playwright-core";
import robotsParser from "robots-parser";
import dns from "node:dns/promises";
import { isIP } from "node:net";

const app=express();
const hosted=process.env.VERCEL === "1" || process.env.HOSTED === "true";
const password=process.env.PALETTE_PASSWORD;

app.get("/health", (_req,res)=>res.send("ok"));
if(hosted && password) app.use((req,res,next)=>{
 const expected=Buffer.from("Basic "+Buffer.from("tester:"+password).toString("base64"));
 const actual=Buffer.from(req.get("authorization")||"");
 const hash=x=>createHash("sha256").update(x).digest();
 res.set("Cache-Control","no-store");
 if(!timingSafeEqual(hash(actual),hash(expected))) {res.set("WWW-Authenticate",'Basic realm="Palette"');return res.status(401).send("Authentication required");} next();
});
app.use(express.json({limit:"1mb"})); if(!process.env.VERCEL) app.use(express.static("public"));
const PORT=Number(process.env.PORT||4173), UA="PaletteStyleExtractor/0.9 (+polite website audit)";
const CAP=2500; let lastScan=0, busy=false;
function private4(ip){const p=ip.split(".").map(Number);return p[0]===10||p[0]===127||p[0]===0||(p[0]===169&&p[1]===254)||(p[0]===172&&p[1]>=16&&p[1]<=31)||(p[0]===192&&p[1]===168)||(p[0]===100&&p[1]>=64&&p[1]<=127)||(p[0]===198&&(p[1]===18||p[1]===19))||p[0]>=224}
function private6(ip){const s=ip.toLowerCase();return !/^[23][0-9a-f]{3}:/.test(s)}
async function validate(input){let u;try{u=new URL(input)}catch{throw Error("Enter a valid website URL.")}if(!["http:","https:"].includes(u.protocol)||u.username||u.password)throw Error("Only public HTTP/HTTPS URLs without credentials are supported.");const h=u.hostname.replace(/^\[|\]$/g,"").toLowerCase(),t=isIP(h);if(h==="localhost"||h.endsWith(".local")||h.endsWith(".localhost")||(t===4&&private4(h))||(t===6&&private6(h)))throw Error("Local and private network addresses are blocked.");if(!t){const rs=await dns.lookup(h,{all:true});if(!rs.length||rs.some(x=>isIP(x.address)===4?private4(x.address):private6(x.address)))throw Error("Hostname resolves to a private or unsupported address.")}return u}
async function robots(u){const ru=new URL("/robots.txt",u);const r=await fetch(ru,{headers:{"User-Agent":UA},redirect:"error",signal:AbortSignal.timeout(6000)});if(r.status===404)return;if(!r.ok)throw Error(`Could not verify robots.txt (HTTP ${r.status}); scan stopped.`);if(!robotsParser(ru.href,await r.text()).isAllowed(u.href,UA))throw Error("This page is disallowed by robots.txt.")}
app.post(["/api/scan","/"],async(req,res)=>{if(busy)return res.status(429).json({ok:false,error:"Another scan is running. Please retry shortly."});busy=true;let browser;try{
 const target=await validate(String(req.body?.url||"")),viewport=Math.max(320,Math.min(1920,Number(req.body?.viewport||1440)));
 const pause=Math.max(0,1200-(Date.now()-lastScan));if(pause)await new Promise(r=>setTimeout(r,pause));lastScan=Date.now();await robots(target);
 const bundled=(await import("@sparticuz/chromium")).default; browser=await chromium.launch({headless:true,args:bundled.args,executablePath:await bundled.executablePath()});const page=await browser.newPage({viewport:{width:viewport,height:1000},userAgent:UA,serviceWorkers:"block"});page.setDefaultNavigationTimeout(25000);
 await page.context().route("**/*",async route=>{try{await validate(route.request().url());await route.continue();}catch{await route.abort();}});
 const response=await page.goto(target.href,{waitUntil:"domcontentloaded",timeout:25000});
 if(response&&response.status()>=400)throw Error(`Page returned HTTP ${response.status()}; scan stopped.`);
 await page.waitForLoadState("networkidle",{timeout:5000}).catch(()=>{});await page.waitForTimeout(700);
 await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,3000))]));
 const data=await page.evaluate(extractPage,CAP);
 data.tokenMapping=mapTokens(data.rows); data.tokenWorkspace=workspace(data.rows,data.tokenMapping);
 const title=await page.title();await browser.close();browser=null;const result={ok:true,root_url:target.href,title,scanned_at:new Date().toISOString(),viewport,...data}; const body=JSON.stringify(result); if(Buffer.byteLength(body)>4_000_000) throw Error("Scan result exceeds the hosted response limit. Try a smaller page."); res.type("json").send(body);
 }catch(e){res.status(400).json({ok:false,error:e.message||"Scan failed."})}finally{if(browser)await browser.close().catch(()=>{});busy=false}});
function listen(port, attempts=0) {
  const server=app.listen(port,hosted?"0.0.0.0":"127.0.0.1",()=>console.log(`Palette is running at http://localhost:${server.address().port}`));
  server.once("error",err=>{
    if(!hosted && err.code==="EADDRINUSE" && attempts<20 && port<65535){console.log(`Port ${port} is occupied; trying ${port+1}.`);listen(port+1,attempts+1);}
    else {console.error(err);process.exitCode=1;}
  });
}
export default app;
if(!process.env.VERCEL) listen(PORT);
