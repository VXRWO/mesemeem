const http = require('node:http');
const path = require('node:path');
const fs = require('node:fs');
const project = path.dirname(__dirname);
const root = path.join(project, 'meow.average');
const types = {'.xml':'application/xml','.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png'};
const {randomUUID} = require('node:crypto');
const inbox = path.join(project, 'private-reviews');
async function publishedReviews(file) {
  const examples = JSON.parse(await fs.promises.readFile(file, 'utf8'));
  const files = await fs.promises.readdir(inbox).catch(error => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  const approved = [];
  for (const name of files) {
    if (!name.endsWith('.json')) continue;
    try {
      const {status, author, text, createdAt} = JSON.parse(await fs.promises.readFile(path.join(inbox, name), 'utf8'));
      if (status === 'approved' && typeof author === 'string' && typeof text === 'string') {
        approved.push({author, text, createdAt});
      }
    } catch { /* Skip incomplete files during writes. */ }
  }
  approved.sort((a,b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  return JSON.stringify([...approved, ...examples]);
}
async function receiveSubmission(req,res) {
  const finish = code => res.writeHead(code, {'Cache-Control':'no-store'}).end();
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') return finish(415);
  if (req.headers['sec-fetch-site'] === 'cross-site') return finish(403);
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 8192) return finish(413);
    chunks.push(chunk);
  }
  let data;
  try { data = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { return finish(400); }
  if (data?.consent !== true) return finish(400);
  if (req.url === '/api/requests') {
    const {kind,email,text} = data;
    if (!['feedback','tour','subscribe'].includes(kind) ||
        typeof email !== 'string' || email.length>254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return finish(400);
    if (kind!=='subscribe' && (typeof text!=='string' || text.trim().length<5 || text.length>1500)) return finish(400);
    const dir=path.join(project,'private-requests');
    const record={kind,email,consent:true,status:'pending',createdAt:new Date().toISOString()};
    if(kind!=='subscribe')record.text=text.trim();
    await fs.promises.mkdir(dir,{recursive:true});
    await fs.promises.writeFile(path.join(dir,randomUUID()+'.json'), JSON.stringify(record,null,2), {flag:'wx'});
    return finish(201);
  }
  if (typeof data.author !== 'string' || typeof data.text !== 'string') return finish(400);
  const author = data.author.trim(), text = data.text.trim();
  if (author.length > 60 || !/[\p{L}\p{N}]/u.test(author) ||
      text.length < 5 || text.length > 1500 || !/\p{L}/u.test(text)) return finish(400);
  const record = {author, text, consent:true, createdAt:new Date().toISOString(), status:'pending'};
  await fs.promises.mkdir(inbox, {recursive:true});
  await fs.promises.writeFile(path.join(inbox,randomUUID()+'.json'), JSON.stringify(record,null,2), {flag:'wx'});
  finish(201);
}
async function publishedNews() {
  const file=path.join(project,'editorial','news.json');
  const items=JSON.parse(await fs.promises.readFile(file,'utf8'));
  return items.filter(item=>item.status==='approved' && Date.parse(item.publishAt)<=Date.now())
    .sort((a,b)=>Date.parse(b.publishAt)-Date.parse(a.publishAt))
    .map(({title,summary,href,publishAt,image,alt})=>({title,summary,href,publishAt,image,alt}));
}
const server=http.createServer((req,res)=>{
  if(req.url==='/api/news' && req.method==='GET'){
    publishedNews().then(items=>res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}).end(JSON.stringify(items)))
      .catch(()=>res.writeHead(500).end());
    return;
  }
  if(['/api/reviews','/api/requests'].includes(req.url) && req.method==='POST') {
    receiveSubmission(req,res).catch(()=>res.writeHead(500).end());
    return;
  }
  const missing = () => fs.readFile(path.join(root, '404.html'), (error, page) => {
    res.writeHead(404, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    }).end(error ? '404 — Страница не найдена' : page);
  });
  if (!['GET','HEAD'].includes(req.method)) return missing();
  let url;
  try { url = decodeURIComponent(new URL(req.url,'http://localhost').pathname); }
  catch { return missing(); }
  if (url === '/') return res.writeHead(302,{Location:'/glavnaya/glavnaya.html'}).end();
  if (url === '/404.html') return missing();
  const file = path.resolve(root,'.'+url);
  if (url === '/glavnaya/reviews/reviews.json') {
    publishedReviews(file).then(data => res.writeHead(200, {
      'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'no-store'
    }).end(data)).catch(() => res.writeHead(500).end());
    return;
  }
  const isPdf = path.extname(file).toLowerCase() === '.pdf'
    && path.dirname(file) === path.join(root,'vir-vistavki','музей');
  const type = isPdf ? 'application/pdf' : types[path.extname(file)];
  if (!file.startsWith(root+path.sep) || !type || /[:\x00]/.test(url)) return missing();
  if (isPdf) {
    return fs.stat(file,(error,stat)=>{
      if(error || !stat.isFile()) return missing();
      res.writeHead(200,{'Content-Type':type,'Content-Length':stat.size});
      if(req.method === 'HEAD') return res.end();
      const stream = fs.createReadStream(file);
      res.on('close',()=>stream.destroy());
      stream.on('error',()=>res.destroy()).pipe(res);
    });
  }
  fs.readFile(file,(error,data)=>{
    if(error) return missing();
    res.writeHead(200,{'Content-Type':type}).end(data);
  });
});
if(require.main===module)server.listen(8791,'127.0.0.1');
module.exports=server;
