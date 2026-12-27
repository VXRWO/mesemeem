const fs=require('fs'),path=require('path');
const root=path.join(__dirname, '..', 'meow.average');
const home='glavnaya/glavnaya.html';
const base=fs.readFileSync(path.join(root,home),'utf8');
const header=/<header class="top site-header">[\s\S]*?<\/nav>/;
const footer=/<footer class="site-footer">[\s\S]*?<\/footer>/;
const section=/<details class="current-section"[^>]*>[\s\S]*?<\/details>/;
const active=/<a [^>]*aria-current="page"[^>]*>[\s\S]*?<\/a>/;
const pages=fs.globSync('**/*.html',{cwd:root}).map(f=>f.replaceAll('\\','/')).sort();
const links=[];
const siteMap='karta-sajta/karta-sajta.html';
const sections={
  'О музее':'o-muzee/o-muzee.html#tab-history',
  'Выставки и события':siteMap+'#events',
  'Посетителям':siteMap+'#visitors',
  'Виртуальный музей':'virtualnyj-muzej/virtualnyj-muzej.html',
  'Музейное собрание':'tem-fondi/fondy.html'
};
const parents={
  'filialy':['filialy/filialy.html','Филиалы'],
  'corrup':['corrup/protivodeystvie-korrupcii.html','Противодействие коррупции'],
  'otsenka':['otsenka/nezavisimaya-otsenka.html','Независимая оценка качества'],
  'tem-sobytia':['tem-sobytia/sobytiya.html','Архив выставок и мероприятий'],
  'virtualnyj-muzej/master-klassy':['virtualnyj-muzej/master-klassy/master-klassy.html','Мастер-классы']
};
function breadcrumbs(file,current){
  const dir=path.posix.dirname(file);
  const trail=[[home,'Главная']];
  if(file!==siteMap){
    const target=sections[current];
    if(target && target.split('#')[0]!==file)trail.push([target,current]);
    const parent=parents[dir];
    if(parent && parent[0]!==file && file!=='tem-sobytia/afisha.html')trail.push(parent);
  }
  const items=trail.map(([target,label])=>
    `<li><a href="${path.posix.relative(dir,target)}">${label}</a></li>`);
  return '<nav class="breadcrumbs" aria-label="Путь по сайту"><ol>'+items.join('')+'</ol></nav>';
}
for(const file of pages){
  if(file==='404.html')continue;
  const name=path.join(root,file);
  let html=fs.readFileSync(name,'utf8');
  if(file!==home){
    const old=html.match(section)?.[0];
    if(!old||!header.test(html)||!footer.test(html))throw Error(file);
    const prefix='../'.repeat(file.split('/').length-1);
    const local=block=>block.replace(/(src|href)="(\.\.\/|glavnaya.html|#page-top)/g,(_,attr,url)=>
      attr+'="'+prefix+(url==='../'?'':home));
    let head=local(base.match(header)[0]);
    const oldLink=old.match(active)?.[0];
    const current=file==='payment.html'?'Посетителям':old.match(/<summary[^>]*>(.*?)<\/summary>/)[1];
    head=head.replace(/<details name="home-sections">[\s\S]*?<\/details>/g,group=>{
      if(!group.includes('<summary>'+current+'</summary>'))return group;
      group=group.replace('<details ','<details class="current-section" ');
      if(file==='virtualnyj-muzej/virtualnyj-muzej.html'){
        return group.replace('<summary>','<summary aria-current="page">');
      }
      if(!oldLink)return group;
      const href=prefix+file+(file==='o-muzee/o-muzee.html'?'#tab-history':'');
      const marker='href="'+href+'"';
      return group.includes(marker)?group.replace(marker,marker+' aria-current="page"'):
        group.replace('<div class="home-panel">','<div class="home-panel">\n      '+oldLink);
    });
    if(file==='payment.html')head=head.replace('class="btn nav-tickets"','class="btn nav-tickets" aria-current="page"');
    let foot=local(base.match(footer)[0]);
    if(file.startsWith('virtualnyj-muzej/')){
      foot=foot.replace('https://yakutmuseum.ru/politika-zashhity-i-obrabotki-personalnyh-dannyh-2/',
        prefix+'dokumenty/dokumenty.html#personal-data');
    }
    html=html.replace(header,()=>head).replace(footer,()=>foot);
    html=html.replace(/(<main\b[^>]*>)\s*(?:<nav class="breadcrumbs"[^>]*>[\s\S]*?<\/nav>\s*)?/,
      (_,main)=>main+'\n  '+breadcrumbs(file,current)+'\n  ');
    fs.writeFileSync(name,html);
  }
  links.push('  <url><loc>https://yakutmuseum.ru/'+file+'</loc></url>');
}
fs.writeFileSync(path.join(root,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+links.join('\n')+'\n</urlset>\n');
