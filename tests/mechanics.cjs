const {withGamePage}=require('./session.cjs');

withGamePage(async(page,origin)=>{
   page.on('pageerror',err=>{console.error(err.stack);process.exitCode=1});
   page.on('console',msg=>console.log(msg.type(),msg.text().slice(0,190)));
   await page.setViewportSize({width:1366,height:768});
   await page.addInitScript(()=>{
     window.notesPlayed=0;
     const start=AudioBufferSourceNode.prototype.start;
     AudioBufferSourceNode.prototype.start=function(...args){
       if(this.buffer&&this.buffer.length&&!this.loop)window.notesPlayed++;
       return start.apply(this,args)
     };
   });
   await page.goto(origin);
   await page.evaluate(async()=>{try{await document.fonts.load("20px AbismoPixel")}catch(e){console.log(e.message)}await document.fonts.ready});
   console.log(await page.evaluate(()=>[document.title,document.fonts.check('20px AbismoPixel'),typeof Art,typeof Render]));
   await page.screenshot({path:'tests/tela.png'});
   const check=require('node:assert/strict');
   const button=name=>page.getByRole('button',{name,exact:true});
   const snap=name=>page.screenshot({path:'tests/'+name+'.png'});
   check.equal(await page.evaluate(()=>document.fonts.check('20px AbismoPixel')),true);
   page.setDefaultTimeout(8500);
   // Pausar em um quadro específico para inspecionar efeitos rápidos.
   await page.evaluate(()=>{
     const Base=window.Horde;
     window.Horde=class extends Base{
       constructor(sfx){
         window.sounds=[];
         super(key=>{sounds.push(key);sfx(key)},1,null,{seed:134});
         this.queue=[];this.intro=0;
         this.enemies.forEach(e=>e.wake=500);
         window.fixture=this;
       }
       tick(dt,input){
         if(this.hold?.())return 'play';
         return super.tick(dt,input);
       }
     };
   });
   const key=k=>page.keyboard.press(k);
   await button('Jogar').click();
   await key('KeyG');await page.locator('#tactical').waitFor();
   await snap('mapa');
   await key('KeyG');await page.locator('#hud').waitFor();
   await page.evaluate(()=>{fixture.hold=()=>fixture.player.z>.55&&fixture.player.jumps===2});
   await key('Space');
   await page.waitForFunction(()=>fixture.player.z>.36);
   await key('Space');
   await page.waitForFunction(()=>fixture.hold());
   await snap('salto');
   await page.evaluate(()=>fixture.hold=null);
   await page.waitForFunction(()=>fixture.player.jumps===0);
   await key('KeyC');
   await page.waitForFunction(()=>fixture.player.slide>0&&fixture.player.crouch>.7);
   await snap('deslize');
   await page.waitForFunction(()=>fixture.player.slide===0);
   await page.evaluate(()=>{
     const g=fixture;
     const {x,y}=g.layout.spawn;
     Object.assign(g.player,{x,y,a:0,hp:21});
     g.enemies[0].x=x+3;g.enemies[0].y=y;
     g.items=g.items.filter(o=>o.kind!=='barrel')
   });
   for(let i=0;i<3;i++){
     if(i>0){
       await page.evaluate(()=>{
         const g=fixture;
         g.spawn('demon',{x:g.player.x+1.6,y:g.player.y},true);
         const e=g.enemies.at(-1);e.hp=26;e.wake=200;
       })
     }else await key('ShiftLeft');
     await page.locator('#execute').waitFor();
     await page.evaluate(()=>{const g=fixture;g.hold=()=>g.execution?.progress>.39});
     if(!i)await snap('atordoado');
     await key('KeyE');
     await page.waitForFunction(()=>fixture.hold());
     check.equal(await page.evaluate(()=>fixture.execution.style),i);
     await snap('golpe'+i);
     await page.evaluate(()=>{const g=fixture;g.hold=()=>g.execution?.progress>.58});
     await page.waitForFunction(()=>fixture.hold());
     await snap('impacto'+i);
     await page.evaluate(()=>fixture.hold=null);
     await page.waitForFunction(()=>!fixture.execution)
   }
   await snap('combo');
   check.deepEqual(await page.evaluate(()=>[fixture.player.hp,fixture.player.armor,fixture.player.executions,fixture.combo]),[100,30,3,6]);
   console.log('Espaço, C, Shift, E e G, três execuções, cura, combo e armadura confirmados');
   await page.evaluate(()=>{
     const g=fixture,p=g.player;
     g.enemies=[];g.spawn('knight',g.gates.at(-1),true);g.enemies[0].wake=1000;
     const wall=g.layout.breaches[0];
     Object.assign(p,{x:wall.x-2.5,y:wall.y+.5,a:0,weapon:0});
     g.messageTime=0;g.combo=0;
   });
   await snap('rachadura');
   await key('KeyJ');
   await page.waitForFunction(()=>{const {x,y}=fixture.layout.breaches[0];return !fixture.map[y][x]});
   await snap('atalho');
   await page.evaluate(()=>{
     const g=fixture,p=g.player,b=g.secrets[0];
     Object.assign(p,{x:b.x-2.5,y:b.y+.5,a:0});g.messageTime=0
   });
   await page.waitForFunction(()=>fixture.cooldown<=0);
   await snap('selo');
   await page.mouse.click(690,385);
   await page.waitForFunction(()=>{const {x,y}=fixture.secrets[0];return !fixture.map[y][x]});
   await page.waitForFunction(()=>fixture.recoil<=0);
   await snap('camara');
   await page.keyboard.down('KeyW');
   await page.waitForFunction(()=>fixture.player.treasures===1);
   await page.keyboard.up('KeyW');
   await key('KeyG');
   await page.getByText(/Relíquias 1 \/ 4/).waitFor();
   await key('KeyG');
   await page.locator('#hud').waitFor();
   console.log('Atalho, câmara, coleta e contagem de segredos confirmados');
   await page.evaluate(()=>{
     const g=fixture,p=g.player,{x,y}=g.layout.spawn;
     Object.assign(p,{x,y,a:0});
     g.enemies=[];g.messageTime=0;
     g.spawn('skull',{x:x+6,y},true);g.spawn('demon',{x:x+3,y},true);
     const [a,v]=g.enemies;
     a.cd=0;a.wake=0;v.wake=500;
     g.hold=()=>!!v.rival
   });
   await page.waitForFunction(()=>fixture.hold());
   check.equal(await page.evaluate(()=>fixture.enemies[1].rival.kind),'skull');
   await snap('rivalidade');
   const sounds=await page.evaluate(()=>window.sounds);
   for(const k of ['dash','slide','jump','double','land','execute','slash','fist','secret','combo','rubble','rage'])check.ok(sounds.includes(k),k);
   check.ok(await page.evaluate(()=>window.notesPlayed>10));
   console.log('Fogo amigo real, indicação de rivalidade e 12 novos efeitos sonoros confirmados');
}).catch(e=>{console.error(e);process.exitCode=1})
