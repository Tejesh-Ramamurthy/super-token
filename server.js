import express from "express";
import { extractPage } from "./extract-page.js";
import { mapTokens } from "./token-mapper.js";
import { workspace } from "./token-workspace.js";
import { chromium } from "playwright";
import robotsParser from "robots-parser";
import dns from "node:dns/promises";
import { isIP } from "node:net";

const app=express(); app.use(express.json({limit:"1mb"})); app.use(express.static("public"));
const PORT=Number(process.env.PORT||4173), UA="PaletteStyleExtractor/0.7 (+polite website audit)";
const CAP=12000; let lastScan=0;
function private4(ip){const p=ip.split(".").map(Number);return p[0]===10||p[0]===127||p[0]===0||(p[0]===169&&p[1]===254)||(p[0]===172&&p[1]>=16&&p[1]<=31)||(p[0]===192&&p[1]===168)||p[0]>=224}
function private6(ip){const s=ip.toLowerCase();return s==="::1"||s==="::"||s.startsWith("fc")||s.startsWith("fd")||s.startsWith("fe80:")}
async function validate(input){let u;try{u=new URL(input)}catch{throw Error("Enter a valid website URL.")}if(!["http:","https:"].includes(u.protocol)||u.username||u.password)throw Error("Only public HTTP/HTTPS URLs without credentials are supported.");const h=u.hostname.replace(/^\[|\]$/g,"").toLowerCase(),t=isIP(h);if(h==="localhost"||h.endsWith(".local")||h.endsWith(".localhost")||(t===4&&private4(h))||(t===6&&private6(h)))throw Error("Local and private network addresses are blocked.");if(!t){const rs=await dns.lookup(h,{all:true});if(!rs.length||rs.some(x=>isIP(x.address)===4?private4(x.address):private6(x.address)))throw Error("Hostname resolves to a private or unsupported address.")}return u}
async function robots(u){const ru=new URL("/robots.txt",u);const r=await fetch(ru,{headers:{"User-Agent":UA},signal:AbortSignal.timeout(6000)});if(r.status===404)return;if(!r.ok)throw Error(`Could not verify robots.txt (HTTP ${r.status}); scan stopped.`);if(!robotsParser(ru.href,await r.text()).isAllowed(u.href,UA))throw Error("This page is disallowed by robots.txt.")}
app.post("/api/scan",async(req,res)=>{let browser;try{
 const target=await validate(String(req.body?.url||"")),viewport=Math.max(320,Math.min(1920,Number(req.body?.viewport||1440)));
 const pause=Math.max(0,1200-(Date.now()-lastScan));if(pause)await new Promise(r=>setTimeout(r,pause));lastScan=Date.now();await robots(target);
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:viewport,height:1000},userAgent:UA});page.setDefaultNavigationTimeout(45000);
 const response=await page.goto(target.href,{waitUntil:"domcontentloaded",timeout:45000});
 if(response&&response.status()>=400)throw Error(`Page returned HTTP ${response.status()}; scan stopped.`);
 await page.waitForLoadState("networkidle",{timeout:10000}).catch(()=>{});await page.waitForTimeout(700);
 await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,3000))]));
 const data=await page.evaluate(extractPage,CAP);
 data.tokenMapping=mapTokens(data.rows); data.tokenWorkspace=workspace(data.rows,data.tokenMapping);
 const title=await page.title();await browser.close();browser=null;res.json({ok:true,root_url:target.href,title,scanned_at:new Date().toISOString(),viewport,...data});
 }catch(e){res.status(400).json({ok:false,error:e.message||"Scan failed."})}finally{if(browser)await browser.close().catch(()=>{})}});
function listen(port, attempts=0) {
  const server=app.listen(port,"127.0.0.1",()=>console.log(`Palette is running at http://localhost:${server.address().port}`));
  server.once("error",err=>{
    if(err.code==="EADDRINUSE" && attempts<20 && port<65535){console.log(`Port ${port} is occupied; trying ${port+1}.`);listen(port+1,attempts+1);}
    else {console.error(err);process.exitCode=1;}
  });
}
listen(PORT);
