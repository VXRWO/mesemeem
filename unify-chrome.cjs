const fs=require('fs'),p=require('path');
const root=p.resolve('meow.average'),home=p.join(root,'glavnaya','glavnaya.html');
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(p.join(d,e.name)):[p.join(d,e.name)]);
const source=fs.readFileSync(home,'utf8');
const header=source.match(/<header\b[\s\S]*?<\/header>/)[0].replace('class="top"','class="top site-header"');
const footer=source.match(/<footer\b[\s\S]*?<\/footer>/)[0].replace('<footer>','<footer class="site-footer">').replace('href="/"','href="glavnaya.html"');
function adapt(block,file){return block.replace(/\b(href|src)="([^"]+)"/g,(all,attr,url)=>{
 if(/^(?:[a-z]+:|\/\/|#|\/)/i.test(url))return all;
 return `${attr}="${p.relative(p.dirname(file),p.resolve(p.dirname(home),url)).replaceAll('\\','/')}"`;
});}
// Match balanced div elements, including the nested header in the old accessible theme.
function divs(html){const stack=[],found=[];for(const m of html.matchAll(/<\/?div\b[^>]*>/gi)){
 if(/^<\/div/i.test(m[0])){const start=stack.pop();if(start)found.push({...start,end:m.index+m[0].length});}
 else stack.push({start:m.index,tag:m[0]});
}return found;}
let count=0;
for(const file of walk(root).filter(f=>f.endsWith('.html'))){
 let h=fs.readFileSync(file,'utf8');
 if(file.includes('ministerstvo-kultury')){
  const candidates=divs(h).filter(d=>/class="(?:header|footer)"/.test(d.tag));
  const inner=candidates.filter(d=>!candidates.some(x=>x.start>d.start&&x.end<d.end));
  for(const d of inner.sort((a,b)=>b.start-a.start))h=h.slice(0,d.start)+h.slice(d.end);
 }
 h=h.replace(/<header\b[^>]*>[\s\S]*?<\/header>/gi,'').replace(/<footer\b[^>]*>[\s\S]*?<\/footer>/gi,'');
 h=h.replace(/<body\b[^>]*>/i,m=>m+'\n'+adapt(header,file));
 h=h.replace(/<\/body>/i,adapt(footer,file)+'\n</body>');
 fs.writeFileSync(file,h);
 const normalize=s=>s.replace(/(?:href|src)="[^"]*"/g,'URL');
 if(normalize(h.match(/<header\b[\s\S]*?<\/header>/)[0])!==normalize(header)||normalize(h.match(/<footer\b[\s\S]*?<\/footer>/)[0])!==normalize(footer))throw Error(file);
 count++;
}
console.log(`Identical header/footer markup verified on ${count} pages.`);
