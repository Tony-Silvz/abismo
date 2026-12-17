// node build.cjs gera o arquivo completo para jogar sem rede ou servidor.
const fs=require('node:fs');
const path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'src',file),'utf8');
const code=['art','demons','monsters','legion','title','items','sectors','crossing','props','weapon','arsenal','audio','roster','dungeon','finish','renderer','game','controls','ui'].map(name=>read(name+'.js')).join('\n');
const html=read('page.html').replace('/*inline*/',()=>read('font.css')+'\n'+read('style.css')).replace('/*scripts*/',()=>code);
fs.writeFileSync(path.join(__dirname,'Abismo.html'),html);
console.log('Abismo.html | '+Buffer.byteLength(html)+' bytes');
