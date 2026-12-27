const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..','meow.average');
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
 const searchPrefix='../'.repeat(path.relative(root,file).split(path.sep).length-1);
 for(const asset of ['search.css','search-index.js','search.js']){
  if(!html.includes('"'+searchPrefix+asset+'"')||!fs.existsSync(path.join(root,asset)))errors.push(file+': missing '+asset);
 }
 const themes=localStyles.map(h=>checkCss(path.resolve(path.dirname(file),h)));
 const pageStyles=localStyles.filter(h=>h!==searchPrefix+'search.css');
 if(!themes.some(Boolean))errors.push(file+': shared theme missing');
 if(file===path.join(root,'404.html')){
  for(const item of ['<base href="/">','id="museum-search"','href="glavnaya/glavnaya.html"','href="karta-sajta/karta-sajta.html"']){
   if(!html.includes(item))errors.push(file+': missing '+item);
  }
  continue;
 }
 const section=path.relative(root,file).split(path.sep)[0];
 if(['tem-sobytia','tem-fondi','corrup','otsenka','filialy'].includes(section)){
  const expected=path.join(root,section,'style.css');
  if(pageStyles.length!==1 || path.resolve(path.dirname(file),pageStyles[0])!==expected)
   errors.push(file+': expected shared section stylesheet '+expected);
 }else if(!pageStyles.some(h=>path.basename(h)===h))errors.push(file+': missing page stylesheet');
 const menu=html.match(/<nav class="museum-nav home-nav"[^]*?<\/nav>/)?.[0]||'';
 const home=file===path.join(root,'glavnaya','glavnaya.html');
 if((menu.match(/<details\b/g)||[]).length!==6 || !menu.includes('sections-toggle'))errors.push(file+': missing home sections');
 if(!menu.includes('<summary>Главная</summary>'))errors.push(file+': missing home menu');
 for(const panel of menu.matchAll(/<details\b[^]*?<\/details>/g)){
  if(!panel[0].includes('<a '))errors.push(file+': empty section');
 }
 for(const link of menu.matchAll(/<a\b[^>]*>/g)){
  if(!/href="(?!https?:)[^"]+\.html(?:#[^"]+)?"/.test(link[0]))errors.push(file+': expected local page '+link[0]);
 }
 const script=html.match(/src="([^"]*home-nav\.js)"/)?.[1];
 if(!script||!fs.existsSync(path.resolve(path.dirname(file),script)))errors.push(file+': missing navigation script');
 if(html.includes('section-index'))errors.push(file+': obsolete section index');
 const active=menu.match(/<details class="current-section"[^>]*>[^]*?<\/details>/)?.[0]||'';
 if((menu.match(/class="current-section"/g)||[]).length!==(home?0:1))errors.push(file+': incorrect active section');
 const trails=html.match(/<nav class="breadcrumbs"[^>]*>[^]*?<\/nav>/g)||[];
 const trail=trails[0]||'';
 if(trails.length!==(home?0:1) || (!home && (!trail.includes('aria-label="Путь по сайту"') ||
    !trail.includes('href="'+searchPrefix+'glavnaya/glavnaya.html"') || html.indexOf(trail)>html.indexOf('<h1'))))
   errors.push(file+': incorrect breadcrumb navigation');
 if(file===path.join(root,'payment.html')){
  if(active.includes('href="payment.html"')||!menu.includes('nav-tickets" aria-current="page"'))errors.push(file+': incorrect ticket navigation');
  continue;
 }
 if(!home && !active.includes('aria-current="page"'))errors.push(file+': incorrect active page');
 if(path.basename(file)==='index.html')errors.push(file+': generic filename');
 if(!html.includes('bootstrap@5.3.3/dist/css/bootstrap.min.css')||!html.includes('bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js')||!html.includes('container'))errors.push(file+': Bootstrap/container missing');
}
console.log(JSON.stringify({pages:files.length,errors},null,2));
process.exitCode=errors.length?1:0;
