
export function extractPage(cap){
 const rows=[],cssVars=[],transparent=new Set(["transparent","rgba(0, 0, 0, 0)",""]);
 const defs=[
 ["font-family","typography","font-family",null],["font-size","typography","font-size",null],["font-weight","typography","font-weight","400"],["font-style","typography","font-style","normal"],["line-height","typography","line-height","normal"],["letter-spacing","typography","letter-spacing","normal"],["text-align","typography","text-align","start"],["text-transform","typography","text-transform","none"],["text-decoration-line","typography","text-decoration-line","none"],["text-indent","typography","text-indent","0px"],["word-spacing","typography","word-spacing","0px"],["white-space","typography","white-space","normal"],
 ["background-image","colors","gradient","none"],["background-size","other","background-size","auto"],["background-position","other","background-position","0% 0%"],["background-repeat","other","background-repeat","repeat"],["background-attachment","other","background-attachment","scroll"],
 ["opacity","other","opacity","1"],["mix-blend-mode","other","mix-blend-mode","normal"],["filter","other","filter","none"],["backdrop-filter","other","backdrop-filter","none"],
 ...["top","right","bottom","left"].flatMap(s=>[[`border-${s}-width`,"other","border-width","0px"],[`border-${s}-style`,"other","border-style","none"],[`border-${s}-radius`,"other","radius","0px"]]),
 ["border-top-left-radius","other","radius","0px"],["border-top-right-radius","other","radius","0px"],["border-bottom-right-radius","other","radius","0px"],["border-bottom-left-radius","other","radius","0px"],
 ["box-shadow","other","shadow","none"],["text-shadow","other","text-shadow","none"],["outline-width","other","outline-width","0px"],["outline-style","other","outline-style","none"],["outline-offset","other","outline-offset","0px"],
 ...["top","right","bottom","left"].flatMap(s=>[[`margin-${s}`,"other","margin","0px"],[`padding-${s}`,"other","padding","0px"]]),
 ["gap","other","gap","normal"],["row-gap","other","row-gap","normal"],["column-gap","other","column-gap","normal"],
 ...["width","height","min-width","max-width","min-height","max-height"].map(p=>[p,"other",p,({"min-width":"auto","max-width":"none","min-height":"auto","max-height":"none"})[p]||null]),
 ["display","other","display",null],["position","other","position","static"],["overflow-x","other","overflow","visible"],["overflow-y","other","overflow","visible"],["z-index","other","z-index","auto"],["box-sizing","other","box-sizing","content-box"],
 ...["flex-direction","flex-wrap","justify-content","align-items","align-content","align-self","flex-grow","flex-shrink","flex-basis","grid-template-columns","grid-template-rows","grid-auto-flow"].map(p=>[p,"other",p,({"flex-direction":"row","flex-wrap":"nowrap","justify-content":"normal","align-items":"normal","align-content":"normal","align-self":"auto","flex-grow":"0","flex-shrink":"1","flex-basis":"auto","grid-template-columns":"none","grid-template-rows":"none","grid-auto-flow":"row"})[p]||null]),
 ["transform","other","transform","none"],["transition-property","other","transition","all"],["transition-duration","other","transition-duration","0s"],["animation-name","other","animation","none"],["cursor","other","cursor","auto"],["object-fit","other","object-fit","fill"],["list-style-type","other","list-style","disc"],["vertical-align","other","vertical-align","baseline"]
 ];
 const typo=["font-family","font-size","font-weight","font-style","line-height","letter-spacing"];
 let visited=0;
 for(const el of document.querySelectorAll("*")){
 if(visited>=cap)break;const cs=getComputedStyle(el),r=el.getBoundingClientRect();if(cs.display==="none"||cs.visibility==="hidden"||r.width<=0||r.height<=0)continue;visited++;
 const tag=el.tagName.toLowerCase(),sel=(()=>{if(el.id)return "#"+CSS.escape(el.id);let a=[],n=el;while(n&&n.nodeType===1&&a.length<5){let s=n.tagName.toLowerCase();if(n.classList.length)s+="."+[...n.classList].slice(0,2).map(CSS.escape).join(".");a.unshift(s);n=n.parentElement}return a.join(" > ")})();
 const se=el.closest("main,header,nav,footer,section,article,aside"),section=se?(se.getAttribute("aria-label")||se.id||se.tagName.toLowerCase()):null;
 const component=el.getAttribute("data-testid")||el.getAttribute("data-component")||(typeof el.className==="string"?el.className.trim().split(/\s+/).slice(0,3).join(" "):"")||null;
 const text=(el.innerText||el.textContent||"").trim().replace(/\s+/g," ").slice(0,80);
 const direct_text=[...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())||((tag==='input'||tag==='textarea')&&!!(el.value||el.placeholder));
 const controlEl=el.closest('a[href],button,input[type="button"],input[type="submit"],[role="button"],[role="link"]');
 const control=!!controlEl,navigation=!!el.closest('nav,[role="navigation"]');
 const hint=(component||'')+' '+(el.id||'');
 const is_section=['html','body','main','section','article','footer','header','aside'].includes(tag)&&!navigation&&r.width>=Math.min(innerWidth*.55,600)&&r.height>=60;
 const solid=v=>!transparent.has(v)&&!/^rgba\([^)]*,\s*0\s*\)$/.test(v);
 const parentSurface=(start)=>{for(let n=start;n;n=n.parentElement){const v=getComputedStyle(n).backgroundColor;if(solid(v))return v;}return 'rgb(255, 255, 255)';};
 const surface_background=parentSurface(controlEl?controlEl.parentElement:el);
 const filled_control=control&&solid(getComputedStyle(controlEl).backgroundColor);
 const primary_control=control&&/primary|cta|prominent/i.test((controlEl.className?.toString()||'')+' '+controlEl.id);
 let font_role=null;
 if(direct_text){if(/^h[1-6]$/.test(tag)||el.getAttribute('role')==='heading')font_role='Headings';else if(navigation&&control)font_role='Navigation';else if(control&&(!el.closest('p')||controlEl.tagName.toLowerCase()==='button')&&(filled_control||primary_control||controlEl.tagName.toLowerCase()==='button'))font_role='CTA';else if(/overline|eyebrow|kicker/i.test(hint))font_role='Overline';else if(/intro|lead|lede/i.test(hint))font_role='Intro';else if(el.closest('table,[role="table"],[role="grid"]')||/statistic|metric|numeric/i.test(hint))font_role='Data';else if(/(?:^|[\s_-])(?:font-alt|alternate-font)(?:$|[\s_-])/i.test(hint))font_role='Alt';else if(tag==='p')font_role='Body';else if(el.closest('p')&&['a','span','strong','em','b','i','small','code'].includes(tag))font_role='Body Inline';}
 const family=cs.fontFamily.split(',')[0].trim().replace(/^["']|["']$/g,'');
 const registered=[...document.fonts].filter(f=>f.family.replace(/^["']|["']$/g,'').toLowerCase()===family.toLowerCase());
 const font_available=registered.length?registered.some(f=>f.status==='loaded'):null;
 const brandMatch=/(?:^|\s)(?:brand-)(primary|secondary|accent-[123])-(light-base|dark-base|light-tint-[12]|dark-shade-[123])(?:\s|$)/i.exec(hint);
 const explicit_brand_role=brandMatch?{group:brandMatch[1].toLowerCase().replace(/^accent-(\d)$/,"Accent $1").replace(/^primary$/,"Primary").replace(/^secondary$/,"Secondary"),name:brandMatch[2].toLowerCase()}:null;
 const base={explicit_brand_role,direct_text,control,navigation,is_section,surface_background,filled_control,primary_control,font_role,font_available,page_url:location.href,viewport:innerWidth,tag,selector:sel,section,component,text_sample:text||null,bbox:{x:r.x,y:r.y,width:r.width,height:r.height}};
 const add=(property,raw,category,group_key,role)=>{if(!raw||raw==="none")return;rows.push({...base,property,raw_value:raw,display_value:null,category,group_key,role,css_variable:null})};
 if(direct_text)add("font-family",cs.fontFamily,"typography","font-family",font_role||"Unclassified text");
 if(!transparent.has(cs.backgroundColor))add("background-color",cs.backgroundColor,"colors","surface-color","surface");
 if(!transparent.has(cs.color))add("color",cs.color,"colors","text-color",tag==="a"?"link text":"text");
 for(const s of ["top","right","bottom","left"]){const side=s==="top"?"Top":s==="right"?"Right":s==="bottom"?"Bottom":"Left",p=`border-${s}-color`,v=cs.getPropertyValue(p);if(!transparent.has(v)&&parseFloat(cs.getPropertyValue(`border-${s}-width`))>0&&cs.getPropertyValue(`border-${s}-style`)!=="none")add(p,v,"colors","border-color","border")}
 if(!transparent.has(cs.outlineColor)&&cs.outlineStyle!=="none"&&parseFloat(cs.outlineWidth)>0)add("outline-color",cs.outlineColor,"colors","border-color","outline");
 const role=tag.match(/^h[1-6]$/)?tag:(el.closest("nav")&&tag==="a"?"navigation-link":tag==="p"?"paragraph":tag==="button"?"button-label":el.closest("header")?"header-text":"text");
 if(tag.match(/^h[1-6]$/)||tag==="p"||tag==="a"||tag==="button"||text)add("typography",JSON.stringify(Object.fromEntries(typo.map(p=>[p,cs.getPropertyValue(p)]))),"typography",`typography-${role}`,role);
 for(const [p,cat,g,d] of defs){const raw=cs.getPropertyValue(p);if(cat==="typography")continue;if(p==="background-image"){if(raw.includes("gradient("))add(p,raw,"colors","gradient","gradient");continue}if(!raw||raw===d)continue;add(p,raw,cat,g,p)}
 for(let i=0;i<cs.length;i++){const p=cs[i];if(p.startsWith("--")){const v=cs.getPropertyValue(p).trim();if(v)cssVars.push({selector:sel,name:p,raw_value:v,page_url:location.href})}}
 }
 const sourceCss=[];for(const sh of document.styleSheets){try{sourceCss.push({href:sh.href||"inline stylesheet",cssText:[...sh.cssRules].map(x=>x.cssText).join("\n")})}catch{sourceCss.push({href:sh.href||"inaccessible stylesheet",cssText:null,unavailable:true})}}
 return {title:document.title,finalUrl:location.href,elementCount:visited,capped:visited>=cap,rows,cssVars,sourceCss}
}
