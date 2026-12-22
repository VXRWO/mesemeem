const fs=require('fs'),path=require('path');
const root=path.resolve('meow.average');
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
const errors=[];const files=walk(root).filter(f=>f.endsWith('.html'));
const theme=path.join(root,'stylemeow.css');
function checkCss(file,parents=[]){
 if(parents.includes(file)){errors.push(file+': circular CSS import');return false;}
 if(!fs.existsSync(file)){errors.push(file+': missing stylesheet');return false;}
 const css=fs.readFileSync(file,'utf8');
 let includesTheme=file===theme;
 for(const m of css.matchAll(/@import\s+(?:url\(\s*)?["']([^"']+)["']/g)){
  if(/^(https?:)?\/\//.test(m[1]))continue;
  const imported=checkCss(path.resolve(path.dirname(file),m[1]),[...parents,file]);
  includesTheme=imported||includesTheme;
 }
 return includesTheme;
}
for(const file of files){
 const html=fs.readFileSync(file,'utf8');
 const localStyles=[...html.matchAll(/<link\b[^>]*>/g)].filter(m=>/rel=["']stylesheet["']/.test(m[0])).map(m=>m[0].match(/href=["']([^"']+)["']/)?.[1]).filter(h=>h&&!/^(https?:)?\/\//.test(h));
 const themes=localStyles.map(h=>checkCss(path.resolve(path.dirname(file),h)));
 if(!themes.some(Boolean))errors.push(file+': shared theme missing');
 const section=path.relative(root,file).split(path.sep)[0];
 if(['tem-sobytia','tem-fondi','corrup','otsenka','filialy'].includes(section)){
  const expected=path.join(root,section,'style.css');
  if(localStyles.length!==1 || path.resolve(path.dirname(file),localStyles[0])!==expected)
   errors.push(file+': expected shared section stylesheet '+expected);
 }else if(!localStyles.some(h=>path.basename(h)===h))errors.push(file+': missing page stylesheet');
 const menu=html.match(/<nav class="museum-nav home-nav"[^]*?<\/nav>/)?.[0]||'';
 if((menu.match(/<details\b/g)||[]).length!==5 || !menu.includes('sections-toggle'))errors.push(file+': missing home sections');
 for(const panel of menu.matchAll(/<details\b[^]*?<\/details>/g)){
  if(!panel[0].includes('<a '))errors.push(file+': empty section');
 }
 for(const link of menu.matchAll(/<a\b[^>]*>/g)){
  if(!/href="(?!https?:)[^"]+\.html(?:#[^"]+)?"/.test(link[0]))errors.push(file+': expected local page '+link[0]);
 }
 const script=html.match(/src="([^"]*home-nav\.js)"/)?.[1];
 if(!script||!fs.existsSync(path.resolve(path.dirname(file),script)))errors.push(file+': missing navigation script');
 if(html.includes('section-index'))errors.push(file+': obsolete section index');
 const home=file===path.join(root,'glavnaya','glavnaya.html');
 const trail=html.match(/<nav class="breadcrumbs"[^]*?<\/nav>/)?.[0]||'';
 if((menu.match(/class="current-section"/g)||[]).length!==(home?0:1))errors.push(file+': incorrect active section');
 if(home?trail:!trail.includes('aria-current="page"'))errors.push(file+': incorrect breadcrumb');
 if(file===path.join(root,'payment.html'))continue;
 if(path.basename(file)==='index.html')errors.push(file+': generic filename');
 if(!html.includes('bootstrap@5.3.3/dist/css/bootstrap.min.css')||!html.includes('bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js')||!html.includes('container'))errors.push(file+': Bootstrap/container missing');
}
console.log(JSON.stringify({pages:files.length,errors},null,2));
process.exitCode=errors.length?1:0;
