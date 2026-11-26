import {master,mapTokens,colorDisplay} from './token-mapper.js';
export function workspace(rows,mapped=mapTokens(rows)){
 const leaves=[];function walk(o,p){for(const [k,v] of Object.entries(o)){if(k.startsWith('$')||!v||typeof v!=='object')continue;const path=[...p,k];if('$value'in v)leaves.push({path,node:v});else walk(v,path);}}walk(master,[]);
 const byPath=new Map(leaves.map(x=>[x.path.join('.'),x]));const rec=new Map(mapped.map(x=>[x.path.join('.'),x]));
 const fmt=v=>typeof v==='object'&&v?.hex?(v.alpha===1?v.hex:`rgba(${v.components.map(x=>x*255).join(', ')}, ${v.alpha})`):typeof v==='object'?JSON.stringify(v):String(v);
 const alias=n=>typeof n.$value==='string'&&/^\{.*\}$/.test(n.$value)?n.$value.slice(1,-1):null;
 function resolve(x,seen=new Set()){if(!x||seen.has(x))return null;seen.add(x);const a=alias(x.node);if(a)return resolve(byPath.get(a),seen);if(x.node.$extensions?.['com.figma.aliasData'])return null;return x.path.join('.');}
 const tokens=leaves.filter(x=>['Brand Primitives','Component Theme'].includes(x.path[0])).map(x=>{const p=x.path,n=x.node,k=p.join('.'),a=alias(n),root=resolve(x),r=rec.get(k),external=!!n.$extensions?.['com.figma.aliasData'];return {...(r||{path:p,name:p.at(-1),type:n.$type,defaultValue:fmt(n.$value),suggestedValue:fmt(n.$value),instances:0,instanceIds:[],semanticInstances:null,confidence:'—',status:'Protected — default retained',reason:'Outside approved automatic mapping scope.'}),editable:!!r,alias:a,external,root,collection:p[0],category:p[1],resolvedDefault:root?fmt(byPath.get(root).node.$value):null};});
 return tokens;
}
