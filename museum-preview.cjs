const http = require('node:http');
const path = require('node:path');
const fs = require('node:fs');
const root = path.join(__dirname, 'meow.average');
const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png'};
http.createServer((req,res)=>{
  const missing = () => res.writeHead(404).end();
  if (!['GET','HEAD'].includes(req.method)) return missing();
  let url;
  try { url = decodeURIComponent(new URL(req.url,'http://localhost').pathname); }
  catch { return missing(); }
  if (url === '/') return res.writeHead(302,{Location:'/glavnaya/glavnaya.html'}).end();
  const file = path.resolve(root,'.'+url);
  const type = types[path.extname(file)];
  if (!file.startsWith(root+path.sep) || !type || /[:\x00]/.test(url)) return missing();
  fs.readFile(file,(error,data)=>{
    if(error) return missing();
    res.writeHead(200,{'Content-Type':type}).end(data);
  });
}).listen(8791,'127.0.0.1');
