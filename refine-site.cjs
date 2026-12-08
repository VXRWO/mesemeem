const fs=require('fs'),p=require('path');
const root=p.resolve('meow.average');
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(p.join(d,e.name)):[p.join(d,e.name)]);
const files=walk(root).filter(f=>p.basename(f)==='index.html');
const map=new Map(files.map(f=>[f,p.join(p.dirname(f),p.basename(p.dirname(f))+'.html')]));
for(const dest of map.values())if(!dest.startsWith(root+p.sep)||fs.existsSync(dest))throw Error('Destination collision '+dest);
const home=p.join(root,'glavnaya','stylemeow.css');
let theme=fs.readFileSync(home,'utf8').split('/* Seven primary sections')[0]+fs.readFileSync(p.join(root,'navigation.css'),'utf8');
const about=p.join(root,'o-muzee','style.css');
const aboutOld=fs.readFileSync(about,'utf8');
const extra=aboutOld.slice(aboutOld.indexOf('/* СТРАНИЦА pushkinskaya-carta.html */'),aboutOld.indexOf('/* Seven primary sections'));
fs.writeFileSync(p.join(root,'o-muzee','page.css'),extra);
const primary=new Set(['glavnaya','sobytiya','o-muzee','posetitelyam','virtualnyj-muzej','fondy','izdaniya']);
const titles={ 'pushkinskaya-karta':'Пушкинская карта',detyam:'Детям',partnery:'Партнёры','nauchnye-opisaniya':'Научные описания','nezavisimaya-otsenka':'Оценка качества','gosudarstvennoe-zadanie':'Государственное задание','np-kultura':'НП «Культура»','protivodeystvie-korrupcii':'Противодействие коррупции',dokumenty:'Документы','dopolnitelnoe-obrazovanie':'Образование','pravila-poseshheniya':'Правила посещения','ministerstvo-kultury':'Министерство культуры'};
const rel=(f,t)=>p.relative(p.dirname(f),t).replaceAll('\\','/');
const menuFiles=files.filter(f=>titles[p.basename(p.dirname(f))]);
for(const [old,dest] of map){
 let h=fs.readFileSync(old,'utf8');
 h=h.replace(/\b(href|src|action)=(['"])([^'"<>]+)\2/gi,(all,attr,q,url)=>{
  if(/^(?:[a-z]+:|\/\/|#|\/)/i.test(url))return all;
  const pathname=url.split(/[?#]/)[0],target=map.get(p.resolve(p.dirname(old),pathname));
  return target?`${attr}=${q}${rel(dest,target)}${url.slice(pathname.length)}${q}`:all;
 });
 const links=menuFiles.map(f=>`<a href="${rel(dest,map.get(f))}"${f===old?' aria-current="page"':''}>${titles[p.basename(p.dirname(f))]}</a>`).join('\n');
 h=h.replace(/(<nav id="museum-nav-links"[^>]*>)[\s\S]*?<\/nav>/,`$1<p class="menu-heading">Другие разделы музея</p>${links}</nav>`);
 if(!h.includes('fonts.googleapis.com/css2'))h=h.replace('</head>','<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Golos+Text:wght@400;500;600&family=Noto+Sans+JP:wght@500&display=swap">\n</head>');
 const slug=p.basename(p.dirname(old));
 if(['pushkinskaya-karta','o-muzee'].includes(slug))h=h.replace('</head>','<link rel="stylesheet" href="page.css">\n</head>');
 if(slug==='pushkinskaya-karta')h=h.replace('href="../pushkin_card.html"','href="pushkinskaya-karta.html"');
 fs.writeFileSync(old,h);
 fs.writeFileSync(p.join(p.dirname(old),slug==='glavnaya'?'stylemeow.css':'style.css'),theme);
}
// Renames are constrained to the validated site directory and never overwrite destinations.
for(const [old,dest] of map)fs.renameSync(old,dest);
fs.writeFileSync(p.join(root,'stylemeow.css'),theme);
const manifest=JSON.parse(fs.readFileSync(p.join(root,'page-map.json'),'utf8'));
for(const key in manifest){const old=p.resolve(root,manifest[key]);if(map.has(old))manifest[key]=p.relative(root,map.get(old));}
fs.writeFileSync(p.join(root,'page-map.json'),JSON.stringify(manifest,null,2));
console.log(`Renamed ${files.length} pages. Identical main CSS on every page; ${menuFiles.length} additional menu sections.`);
