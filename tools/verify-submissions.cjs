const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {once} = require('node:events');

async function run(){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'museum-forms-'));
  const serverFile=path.join(dir,'tools','museum-preview.cjs');
  fs.mkdirSync(path.dirname(serverFile));
  fs.copyFileSync(path.join(__dirname,'museum-preview.cjs'),serverFile);
  fs.mkdirSync(path.join(dir,'editorial'));
  fs.writeFileSync(path.join(dir,'editorial/news.json'),JSON.stringify([
    {title:'Published',status:'approved',publishAt:'2020-01-01'},
    {title:'Future',status:'approved',publishAt:'2099-01-01'},
    {title:'Draft',status:'draft',publishAt:'2020-01-01'}
  ]));
  const server=require(serverFile);
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  try{
    const base='http://127.0.0.1:'+server.address().port;
    const post=async (route,data)=>(await fetch(base+'/api/'+route,{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)
    })).status;
    const data={email:'test@example.com',text:'Проверка',consent:true};
    for(const kind of ['tour','feedback','subscribe']){
      assert.equal(await post('requests',{...data,kind,consent:false}),400);
      assert.equal(await post('requests',{...data,kind}),201);
    }
    assert.equal(await post('requests',{...data,kind:'tour',email:'bad'}),400);
    assert.equal(await post('reviews',{author:'Тест',text:data.text}),400);
    assert.equal(await post('reviews',{author:'Тест',...data}),201);
    const files=fs.readdirSync(path.join(dir,'private-requests'));
    assert.equal(files.length,3);
    const news=await (await fetch(base+'/api/news')).json();
    assert.deepEqual(news.map(x=>x.title),['Published']);
    console.log('Forms, consent and scheduled news OK');
  } finally {
    server.close();
    fs.rmSync(dir,{recursive:true});
  }
}
run().catch(e=>{console.error(e);process.exitCode=1});

