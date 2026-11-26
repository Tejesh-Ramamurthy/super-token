import {readFileSync} from 'node:fs';
export const master = JSON.parse(readFileSync(new URL('./tokens/Website-brand/Default Styles.tokens.json',import.meta.url),'utf8'));
const allowed=['Section','Neutral','Interactive','Primary','Secondary','Accent 1','Accent 2','Accent 3'];
const colorPath=['Brand Primitives','🎨 Color'];
const fontPath=['Brand Primitives','🔠 Typography Styles','Font Family'];
const at=(o,p)=>p.reduce((a,k)=>a[k],o);
const hex=rgb=>'#'+rgb.map(n=>n.toString(16).padStart(2,'0')).join('').toUpperCase();
// Only convert exact 8-bit opaque channels; retain all other browser strings.
export function colorDisplay(s){const m=/^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/i.exec(s);return m&&m.slice(1).every(x=>Number(x)<=255)?hex(m.slice(1).map(Number)):s;}
function color(s){if(/^#[0-9a-f]{6}$/i.test(s))return {rgb:[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),alpha:1};const m=/^rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)(?:\s*,\s*(\d+(?:\.\d+)?|\.\d+))?\s*\)$/i.exec(s);if(!m)return null;const rgb=m.slice(1,4).map(Number),alpha=m[4]===undefined?1:Number(m[4]);return rgb.every(x=>x>=0&&x<=255)&&alpha>=0&&alpha<=1?{rgb,alpha}:null;}
function key(s){const c=color(s);return c?JSON.stringify([...c.rgb,c.alpha]):s;}
function lum(c){return c.rgb.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);}
const contrast=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
const tone=c=>lum(c)>=.179?'light':'dark';
const neutral=c=>Math.max(...c.rgb)-Math.min(...c.rgb)<=12;
const fontFamily=s=>{const m=/^\s*(?:"([^"]+)"|'([^']+)'|([^,]+))/.exec(s||'');return (m?.[1]||m?.[2]||m?.[3]||'').trim();};
const generic=new Set(['serif','sans-serif','monospace','system-ui','ui-serif','ui-sans-serif','ui-monospace','cursive','fantasy','inherit','initial','unset','revert','-apple-system','blinkmacsystemfont','emoji','math','fangsong']);
function defaultValue(t){const v=t.$value;if(t.$type==='string')return v;return v.alpha===1?v.hex:`rgba(${v.components.map(x=>x*255).join(', ')}, ${v.alpha})`;}
export function registry(){const out=[];function walk(o,p,g){for(const [k,v] of Object.entries(o)){if(!v||typeof v!=='object'||k.startsWith('$'))continue;const path=[...p,k];if('$value' in v){if(v.$extensions?.['com.figma.aliasData']||typeof v.$value==='string'&&v.$value.startsWith('{'))continue;if(v.$type==='color'&&v.$value?.colorSpace==='srgb'||v.$type==='string')out.push({path,group:g,name:k,type:v.$type,defaultValue:defaultValue(v)});}else walk(v,path,g);}}for(const g of allowed)walk(at(master,[...colorPath,g]),[...colorPath,g],g);walk(at(master,fontPath),fontPath,'Font Family');return out;}
// Ranking is evidence-only; the input records remain untouched.
export function mapTokens(rows){const tokens=registry(), index=new Map(), evidence=new Map(), picks=new Map();
 const isColor=r=>r.category==='colors'&&r.property!=='background-image'&&color(r.raw_value);
 const add=(m,k,i)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(i);};
 const bucket=(g,n,i,weight=1)=>{const r=rows[i],v=g==='Font Family'?fontFamily(r.raw_value):colorDisplay(r.raw_value),k=g+'/'+n;if(!evidence.has(k))evidence.set(k,new Map());const m=evidence.get(k);if(!m.has(v))m.set(v,{v,score:0,ids:[]});const o=m.get(v);o.score+=weight;o.ids.push(i);};
 const sections={light:new Map(),dark:new Map()};
 for(let i=0;i<rows.length;i++){const r=rows[i],c=isColor(r);if(c)add(index,'color:'+key(r.raw_value),i);if(r.property==='font-family'){const f=fontFamily(r.raw_value);if(f)add(index,'string:'+f.toLowerCase(),i);if(!f||generic.has(f.toLowerCase())||r.font_available===false)continue;if(r.font_role)bucket('Font Family',r.font_role,i);continue;}
 if(!c||c.alpha===0)continue;const bg=color(r.surface_background||''),st=bg&&bg.alpha===1?tone(bg):null;const surface=r.property==='background-color';
 if(surface&&c.alpha===1&&r.is_section&&!r.control){const t=tone(c),v=colorDisplay(r.raw_value),m=sections[t];if(!m.has(v))m.set(v,{v,score:0,ids:[]});const x=m.get(v);x.ids.push(i);x.score+=Math.min((r.bbox?.width||1)*(r.bbox?.height||1), (r.viewport||1440)*1800)*((r.tag==='body'||r.tag==='html')?0.1:1);}
 if(!st)continue;
 if(r.control&&!r.navigation&&c.alpha===1){if(surface&&r.filled_control)bucket('Interactive',st+'-2',i,r.primary_control?4:2);else if(r.property==='color'&&r.direct_text){if(r.filled_control)bucket('Interactive',st+'-1',i,2);else if(!neutral(c))bucket('Interactive',st+'-2',i,1);}}
 if(neutral(c)&&c.alpha===1&&r.property==='color'&&r.direct_text&&!r.control&&bg&&contrast(c,bg)>=3)bucket('Neutral',st==='light'?'dark-base':'light-base',i);
 if(neutral(c)&&c.alpha===1&&!r.control&&r.property.startsWith('border-')&&r.property.endsWith('-color'))bucket('Neutral',st==='light'?'light-tint-3':'dark-shade-2',i);
 if(neutral(c)&&c.alpha<1&&!r.control&&r.property==='color'&&r.direct_text){const name=st==='light'?'dark-alpha-64':'light-alpha-72';if(c.alpha===(st==='light'?.64:.72))bucket('Neutral',name,i);}
 // Additional brand colors need explicit author hints, not a palette fabricated from frequency.
 if(c.alpha===1&&!r.control&&surface&&r.explicit_brand_role&&allowed.slice(3).includes(r.explicit_brand_role.group)&&!neutral(c))bucket(r.explicit_brand_role.group,r.explicit_brand_role.name,i,2);
 }
 for(const t of ['light','dark']){const ranked=[...sections[t].values()].sort((a,b)=>b.score-a.score||a.v.localeCompare(b.v));for(let i=0;i<Math.min(6,ranked.length);i++){const x=ranked[i];picks.set('Section/section-bg-'+t+'-'+(i+1),{...x,confidence:'Medium',reason:'Explicit page/section surface; ranked by visible area, not color similarity.'});}}
 for(const [k,m] of evidence){const a=[...m.values()].sort((a,b)=>b.score-a.score||a.v.localeCompare(b.v));if(!a.length)continue;const top=a[0],next=a[1];if(next&&top.score<next.score*1.5){picks.set(k,{ambiguous:true,reason:'Competing semantic candidates; original default retained.'});continue;}picks.set(k,{...top,confidence:k.startsWith('Font Family')?'Medium':top.ids.length>=3?'High':'Medium',reason:k.startsWith('Font Family')?'Detected font family on text elements with the matching role.':'Detected value on matching element roles and surface context.'});}
 return tokens.map(t=>{const p=picks.get(t.group+'/'+t.name);const suggested=p&&!p.ambiguous?p.v:t.defaultValue;const ids=index.get(t.type+':'+(t.type==='color'?key(suggested):suggested.toLowerCase()))||[];return {...t,suggestedValue:suggested,instanceIds:ids,instances:ids.length,semanticInstances:p?.ids?.length||0,confidence:p&&!p.ambiguous?p.confidence:'Low',status:p?.ambiguous?'Unclear — default retained':p?(suggested===t.defaultValue?'Default retained':'Recommended'):ids.length?'Default retained':'Not detected — default retained',reason:p?.reason||'No sufficiently specific role evidence in this scan.'};});
}
