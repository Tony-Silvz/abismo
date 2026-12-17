'use strict';
const {withGamePage}=require('./session.cjs');
const assert=require('node:assert/strict');
withGamePage(async(page,origin)=>{
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
 page.setDefaultTimeout(6000);
 await page.setViewportSize({width:1366,height:768});
 const button=name=>page.getByRole('button',{name,exact:true});
 const snap=name=>page.screenshot({path:'tests/exp-'+name+'.png'});
 await page.goto(origin);
 await button('Configurações').click();
 assert.equal(await page.locator('[data-binding="alt-0"]').count(),1);
 await button('Armas').click();
 assert.equal(await page.locator('[data-binding="gun25-0"]').count(),1);
 await snap('teclas');
 await button('Cancelar').click();
 await page.evaluate(()=>{
   const Base=window.Horde;
   window.Horde=class extends Base{
     constructor(sfx){
       super(sfx,1,null,{seed:134});this.intro=0;
       this.enemies.forEach(o=>o.wake=9999);
       this.enemies=this.enemies.slice(0,3);
       window.fixture=this;
     }
     tick(dt,input){if(this.freeze)return 'play';return super.tick(dt,input)}
   };
 });
 await button('Jogar').click();await page.locator('#hud').waitFor();
 await snap('jogo');
 const press=k=>page.keyboard.press(k);
 await press('KeyG');
 assert.equal(await page.locator('#regions button').count(),8);
 await page.getByRole('button',{name:/Catedral profanada/}).click();
 await page.waitForFunction(()=>fixture.destination===1&&fixture.route.length>0);
 await snap('rota');
 await press('KeyG');
 await press('Tab');
 await page.locator('#armory').waitFor();
 assert.equal(await page.locator('#armory button').count(),26);
 await snap('arsenal');
 await button('Rifle de precisão').click();
 await page.mouse.down({button:'right'});
 await page.waitForFunction(()=>fixture.scan);await snap('visor');await page.mouse.up({button:'right'});
 await page.waitForFunction(()=>!fixture.scan);
 await press('KeyV');
 await page.mouse.down({button:'right'});
 await page.waitForFunction(()=>fixture.charge>.8);await snap('carga');
 await page.mouse.up({button:'right'});
 await page.waitForFunction(()=>fixture.player.ammo[12]===35);
 await press('Period');await page.waitForFunction(()=>fixture.player.weapon===25);
 await page.evaluate(()=>{
   const g=fixture;
   g.freeze=true;g.recoil=g.swap=g.hit=g.shake=g.gold=0;g.enemies=[];g.bits=[];g.links=[];g.corpses=[];g.decals=[];
   g.markRegion(null);
 });
 for(let i=0;i<8;i++){
   const region=await page.evaluate(i=>{
     const g=fixture,{landmarks,spawn}=g.layout;
     const [dx,dy,a,pitch]=[[0,0,0,.08],[0,4,-1.57,.04],[-1,0,Math.PI,0],
       [0,-5,Math.PI/2,-.22],[0,0,.31,.03],[0,0,.19,0],[0,-4,1.04,-.19],[-9,0,0,.02]][i];
     const pos=i?landmarks[i]:spawn;
     Object.assign(g.player,{x:pos.x+dx,y:pos.y+dy,a,pitch,weapon:12});
     g.time=2.9;
     Render.draw(g);
     return [g.region,g.wall(g.player.x,g.player.y)];
   },i);
   assert.deepEqual(region,[i,false]);
   await snap('regiao'+i);
   if([3,6,7].includes(i)){
     const diff=await page.evaluate(i=>{
       const g=fixture,c=document.querySelector('#world'),ctx=c.getContext('2d');
       const sample=()=>{Render.draw(g);return ctx.getImageData(c.width/4,c.height*.4,c.width*.5,c.height*.35).data};
       const a=sample(),keep=g.layout.floors,ground=g.layout.terrain;
       if(i===7)g.layout.floors=keep.map(row=>row.map(()=>0));
       else g.layout.terrain=ground.map(row=>row.map(()=>''));
       const b=sample();
       g.layout.floors=keep;g.layout.terrain=ground;
       return a.reduce((n,v,j)=>n+Number(Math.abs(v-b[j])>22),0);
     },i);
     assert.ok(diff>5000,'Sem variação de terreno em '+i+' ('+diff+')');
   }
 }
 const renders=await page.evaluate(()=>{
   const g=fixture;
   Object.assign(g.player,g.layout.spawn,{pitch:0});
   const {x,y}=g.player;
   g.spawn('demon',{x:x+4,y},true);
   g.spawn('hound',{x:x+4,y:y+2},true);
   g.enemies[0].infected=3;g.enemies[0].marked=.5;
   g.remains.push({x:x+2,y:y-1,sprite:'crawler',life:12});
   g.raise({x:x+4,y:y-2,sprite:'knight'});
   g.shots=['plasma','frag','shard','meteor','disc','flesh'].map((kind,i)=>
     ({kind,x:x+3,y:y-1.25+i*.5,z:.66,size:.36}));
   const seen=new Set();
   for(let i=0;i<26;i++){
     g.player.weapon=i;g.recoil=.23;
     Render.draw(g);
     const canvas=document.querySelector('#world');
     const data=canvas.getContext('2d').getImageData(canvas.width/2-62,canvas.height-88,124,88).data;
     let hash=0;
     for(let j=0;j<data.length;j+=4)hash=(Math.imul(hash,31)+data[j])|0;
     seen.add(hash);
   }
   return seen.size;
 });
 assert.equal(renders,26);
 await snap('efeitos');
 assert.deepEqual(errors,[]);
 console.log('8 regiões renderizadas, rota ativa, 26 armas distintas, disparo secundário, HUD, projéteis e aliados.');
}).catch(e=>{console.error(e);process.exitCode=1});
