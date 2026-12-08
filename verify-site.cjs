const fs=require('fs'),path=require('path');
const root=path.resolve('meow.average');
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
const errors=[];const files=walk(root).filter(f=>f.endsWith('.html'));
for(const file of files){
 const html=fs.readFileSync(file,'utf8');
 const nav=html.match(/<nav class="museum-nav"[\s\S]*?<\/nav>/)?.[0]||'';
 const side=html.match(/<nav id="museum-nav-links"[\s\S]*?<\/nav>/)?.[0]||'';
 if((side.match(/<a /g)||[]).length!==12)errors.push(file+': additional menu links missing');
 for(const m of side.matchAll(/href="([^"]+)"/g))if(!fs.existsSync(path.resolve(path.dirname(file),m[1])))errors.push(file+': sidebar '+m[1]);
 const css=path.join(path.dirname(file),path.basename(path.dirname(file))==='glavnaya'?'stylemeow.css':'style.css');
 if(fs.readFileSync(css,'utf8')!==fs.readFileSync(path.join(root,'glavnaya','stylemeow.css'),'utf8'))errors.push(file+': main CSS differs');
 if(path.basename(file)==='index.html')errors.push(file+': generic filename');
 if((nav.match(/<a /g)||[]).length!==7)errors.push(file+': seven links required');
 for(const m of nav.matchAll(/href="([^"]+)"/g))if(!fs.existsSync(path.resolve(path.dirname(file),m[1])))errors.push(file+': '+m[1]);
 for(const m of html.matchAll(/(?:href|src)="([^"]+)"/g))if(!/^(https?:)?\/\//.test(m[1])&&/(?:style(?:meow)?\.css|navigation\.js)$/.test(m[1])&&!fs.existsSync(path.resolve(path.dirname(file),m[1])))errors.push(file+': '+m[1]);
 if(!html.includes('bootstrap@5.3.3/dist/css/bootstrap.min.css')||!html.includes('bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js')||!html.includes('container'))errors.push(file+': Bootstrap/container missing');
}
console.log(JSON.stringify({pages:files.length,errors},null,2));
process.exitCode=errors.length?1:0;
