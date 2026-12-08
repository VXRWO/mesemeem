const fs = require('fs');
const path = require('path');
const root = path.resolve('meow.average');
const walk = dir => fs.readdirSync(dir, {withFileTypes:true}).flatMap(e => e.isDirectory() ? walk(path.join(dir,e.name)) : [path.join(dir,e.name)]);
const files = walk(root).filter(f => f.endsWith('.html'));
const names = {meow:'glavnaya',about:'o-muzee',detyam:'detyam',docs:'dokumenty',MKiDR:'ministerstvo-kultury',posetitelyu:'posetitelyam',sponsory:'partnery',alive:'zhivaya-vystavka',dolgo:'dolgoletie',onlywin:'vystavka-pobedy','anti-corruption':'protivodeystvie-korrupcii','anticorr-ecspe':'antikorrupcionnaya-ekspertiza','forms-docx':'formy-dokumentov','local-norm-act-meseum':'lokalnye-akty','metodik-material':'metodicheskie-materialy','norm-act-corr':'normativnye-akty','soo-fact-corr':'soobshit-o-korrupcii','anketa-yslyg':'anketa-uslug','collection-cloth':'kollekciya-odezhdy','collection-doc':'kollekciya-dokumentov','collection-gp-griphic-archeology':'grafika-i-arheologiya','collection-history':'istoricheskaya-kollekciya','collection-warden':'kollekciya-hraniteley','collection-wood-metal':'derevo-i-metall','muzeum-3d':'muzei-3d'};
const mapping = new Map(files.map(f => [f,path.join(path.dirname(f),names[path.basename(f,'.html')] || path.basename(f,'.html'),'index.html')]));
for (const [old,dest] of mapping) {
 if (!dest.startsWith(root+path.sep) || fs.existsSync(dest)) throw Error('Unsafe or existing destination: '+dest);
}
const rel = (from,to) => path.relative(path.dirname(from),to).replaceAll('\\','/');
const original = fs.readFileSync(path.join(root,'stylemeow.css'),'utf8');
const base = original.slice(original.indexOf('/* Shared theme'), original.indexOf('/* СТРАНИЦА pushkinskaya-carta.html */'));
const special = original.slice(original.indexOf('/* СТРАНИЦА pushkinskaya-carta.html */'),original.indexOf('/* -- Афиша -- */'));
const homeCSS = base + special.slice(special.indexOf('/* -- Плавные переходы'),special.indexOf('/* СТРАНИЦА about.html  */')) + original.slice(original.indexOf('/* -- Афиша -- */'));
const navCSS = fs.readFileSync(path.join(root,'navigation.css'),'utf8');
const navItems = [['meow.html','Главная'],['tem-sobytia/sobytiya.html','Выставки и события'],['about.html','О музее'],['posetitelyu.html','Посетителям'],['virtualnyj-muzej.html','Виртуальный музей'],['tem-fondi/fondy.html','Фонды'],['izdaniya.html','Издания']];
const bsCSS = '<link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">';
const bsJS = '<script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"></script>';
for (const [old,dest] of mapping) {
 let html = fs.readFileSync(old,'utf8');
 html = html.replace(/\b(href|src|action)=(['"])([^'"<>]+)\2/gi,(all,attr,q,url) => {
   if (/^(?:[a-z]+:|\/\/|#|\/)/i.test(url)) return all;
   const [pathname] = url.split(/[?#]/); const suffix = url.slice(pathname.length);
   let target = path.resolve(path.dirname(old),pathname);
   if (!fs.existsSync(target) && pathname.endsWith('.html')) {
     const candidates = files.filter(f => path.basename(f) === path.basename(pathname));
     if(candidates.length===1) target=candidates[0];
   }
   return `${attr}=${q}${rel(dest,mapping.get(target)||target)}${suffix}${q}`;
 });
 const links = navItems.map(([file,label]) => {
   const target=mapping.get(path.join(root,file));
   return `<a href="${rel(dest,target)}"${target===dest?' aria-current="page"':''}>${label}</a>`;
 }).join('\n');
 const nav = `<nav class="museum-nav" aria-label="Основное меню"><div class="container d-flex flex-wrap gap-2">${links}</div></nav>\n<div class="museum-menu"><button class="museum-nav-toggle btn btn-dark" type="button" aria-expanded="false" aria-controls="museum-nav-links" hidden>☰ Меню</button><nav id="museum-nav-links" class="museum-nav-links shadow rounded" aria-label="Закреплённое меню" hidden>${links}</nav></div>`;
 html=html.replace(/<nav class="museum-nav"[\s\S]*?<\/nav>/,nav);
 html=html.replace(/<link\b[^>]*href=['"][^'"]*(?:stylemeow\.css|bootstrap[^'"]*\.css)[^'"]*['"][^>]*>/gi,'');
 html=html.replace(/<script\b[^>]*src=['"][^'"]*bootstrap[^'"]*['"][^>]*>\s*<\/script>/gi,'');
 const home=path.basename(old)==='meow.html';
 const cssName=home?'stylemeow.css':'style.css';
 html=html.replace(/<head\b[^>]*>/i,m=>m+'\n'+bsCSS);
 html=html.replace(/<\/head>/i,`<link rel="stylesheet" href="${cssName}">\n</head>`);
 if(!/name=['"]viewport/.test(html)) html=html.replace(/<\/head>/i,'<meta name="viewport" content="width=device-width, initial-scale=1"></head>');
 html=html.replace(/<\/body>/i,bsJS+'\n</body>');
 if (/<main\b/i.test(html)) html=html.replace(/<main\b([^>]*)>/i,(m,attrs)=> {
   if(/class=/.test(attrs)) return '<main'+attrs.replace(/class=(['"])(.*?)\1/,(m,q,c)=>`class=${q}${[...new Set((c+' container py-4').split(/\s+/))].join(' ')}${q}`)+'>';
   return '<main class="container py-4"'+attrs+'>';
 });
 else html=html.replace(/<body\b([^>]*)>/i,'<body$1><div class="container-fluid px-3">').replace(/<\/body>/i,'</div></body>');
 fs.mkdirSync(path.dirname(dest),{recursive:true});
 fs.writeFileSync(dest,html);
 fs.writeFileSync(path.join(path.dirname(dest),cssName),(home?homeCSS:base+(['about.html','pushkinskaya-karta.html'].includes(path.basename(old))?special:''))+'\n'+navCSS);
}
// Every destination is written before the original HTML files are moved to backup.
const backup=path.join(root,'..','site-before-restructure');
if(fs.existsSync(backup)) throw Error('Backup already exists');
for(const [old] of mapping){const dest=path.join(backup,path.relative(root,old));fs.mkdirSync(path.dirname(dest),{recursive:true});fs.renameSync(old,dest);}
fs.writeFileSync(path.join(root,'stylemeow.css'),homeCSS+'\n'+navCSS);
fs.writeFileSync(path.join(root,'page-map.json'),JSON.stringify(Object.fromEntries([...mapping].map(([a,b])=>[path.relative(root,a),path.relative(root,b)])),null,2));
console.log(`Organized ${mapping.size} pages; originals preserved in ${backup}`);
