import fs from 'node:fs';
const read = file => fs.readFileSync(new URL(file,import.meta.url),'utf8');
const assets = {};
for (const name of ['app.js','products.js','index.html','style.css']) {
  const type = {js:'text/javascript',html:'text/html',css:'text/css'}[name.split('.')[1]];
  assets['/'+name] = {type:type+'; charset=utf-8',body:read('client/'+name)};
}
const seed = JSON.parse(read('server/products.json'));
for (const {id} of seed) {
  const path = '/images/'+id+'.webp';
  const body = fs.readFileSync(new URL('client'+path,import.meta.url)).toString('base64');
  assets[path] = {type:'image/webp',body};
}
const code = [read('server/worker.js'),read('server/dashboard.js'),
  'const schema = '+JSON.stringify(read('server/schema.sql'))+';',
  'const seed = '+JSON.stringify(seed)+';',
  'const assets = '+JSON.stringify(assets,null,2)+';'].join('\n');
fs.writeFileSync(new URL('../Cloudflare.txt',import.meta.url),code);
