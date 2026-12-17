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
   await page.keyboard.press('KeyF');
   await page.waitForFunction(()=>!!document.fullscreenElement);
   await page.keyboard.press('KeyF');
   await page.waitForFunction(()=>!document.fullscreenElement);
   await button('Guia do jogo').click();
   await button('Voltar').waitFor();
   await snap('help');
   await button('Táticas').click();await snap('taticas');
   await page.getByText('Rivalidade',{exact:true}).waitFor();
   await button('Armas').click();await snap('armas');
   check.equal(await page.locator('.entry').count(),26);
   await button('Bobina Tesla').click();await button('Testar disparo').click();await snap('guia-tesla');
   await button('Inimigos').click();await snap('monstros');
   check.equal(await page.locator('.entry').count(),14);
   await button('Leviatã').click();await button('Ver ataque').click();await snap('guia-chefe');
   console.log('Guia',await page.locator('#shade').evaluate(el=>[el.clientHeight,el.scrollHeight]));
   await page.setViewportSize({width:1024,height:768});await snap('guia-1024');
   await page.setViewportSize({width:1366,height:768});
   await button('Voltar').click();
   if(!process.argv.includes('--sprites')){
   await button('Desativar som').click();
   await button('Ativar som').click();
   await button('Jogar').click();
   await page.getByText('7 restantes • 0 abates').waitFor();
   await snap('partida');
   console.log('Captura do mouse:',await page.evaluate(()=>!!document.pointerLockElement));
   await page.keyboard.press('Tab');
   await button('Bobina Tesla').waitFor();
   const baseState=await page.locator('#hud').textContent();
   await snap('arsenal');
   await page.keyboard.press('ArrowRight');
   check.equal(await page.locator('#armory button:focus').getAttribute('aria-label'),'Metralhadora rotativa');
   check.equal(await page.locator('#hud').textContent(),baseState);
   await button('Bobina Tesla').click();
   await page.locator('#gun').getByText('Bobina Tesla').waitFor();
   await page.keyboard.press('Digit1');
   await page.mouse.down();
   await page.getByText('6 restantes • 1 abate').waitFor();
   await page.mouse.up();
   await page.mouse.move(850,370,{steps:5});
   await page.mouse.wheel(0,90);
   await page.locator('#gun').getByText('Metralhadora').waitFor();
   await page.keyboard.down('KeyJ');
   await page.waitForFunction(()=>+document.getElementById('ammo').textContent<=60);
   await page.keyboard.up('KeyJ');
   await snap('rajada');
   console.log('Após rajada:',await page.locator('#hud').innerText());
   for(const [key,name] of [['3','Canhão de plasma'],['4','Lança-foguetes'],['5','Lança-chamas']]){
     await page.keyboard.press('Digit'+key);
     await page.locator('#gun').getByText(name,{exact:true}).waitFor();
     const last=+(await page.locator('#ammo').textContent());
     await page.keyboard.down('KeyJ');
     await page.waitForFunction(n=>+document.getElementById('ammo').textContent<n,last);
     await page.keyboard.up('KeyJ');await snap('gun'+key)
   }
   await page.keyboard.press('KeyP');await button('Nova partida').click();
   for(const [key,name] of [['6','Bobina Tesla'],['7','Criogênica'],['8','Pistolas duplas'],['9','Motosserra'],['0','Besta vampírica'],['Z','Lança-minas'],['X','Gravitacional']]){
     await page.keyboard.press((/\d/.test(key)?'Digit':'Key')+key);
     await page.locator('#gun').getByText(name,{exact:true}).waitFor();
     const last=await page.locator('#ammo').textContent();
     const n=await page.evaluate(()=>window.notesPlayed);
     await page.keyboard.down('KeyJ');
     if(key==='9')await page.waitForFunction(initial=>window.notesPlayed>initial,n);
     else await page.waitForFunction(initial=>+document.getElementById('ammo').textContent<+initial,last);
     await page.keyboard.up('KeyJ');await snap('gun'+key);
   }
   console.log('Efeitos de áudio iniciados',await page.evaluate(()=>window.notesPlayed));
   await page.keyboard.press('Digit2');
   await page.keyboard.down('KeyW');
   await page.keyboard.down('ArrowRight');
   await page.waitForFunction(()=>document.getElementById('banner').hidden);
   await page.keyboard.up('ArrowRight');await page.keyboard.up('KeyW');
   await page.keyboard.press('KeyP');
   await button('Continuar').waitFor();
   const slider=page.getByRole('slider');
   await slider.focus();
   await page.keyboard.press('ArrowRight');
   check.equal(await slider.inputValue(),'105');
   await snap('pausa');
   await button('Continuar').click();
   await page.locator('#gun').getByText('Metralhadora').waitFor();
   await page.keyboard.press('KeyP');
   await button('Nova partida').click();
   await page.locator('#gun').getByText('Escopeta').waitFor();
   check.equal(await page.locator('#hp').innerText(),'100');
   await page.keyboard.press('KeyP');await button('Menu').click();
   await page.setViewportSize({width:1024,height:768});
   await snap('quatro');
   await page.setViewportSize({width:1920,height:1080});
   await snap('desktop');
   await page.setViewportSize({width:1280,height:720});
   await button('Jogar').click();
   await page.keyboard.press('Digit2');
   await page.locator('#gun').getByText('Metralhadora').waitFor();
   await page.keyboard.press('KeyP');
   check.equal(await slider.inputValue(),'105');
   await button('Continuar').click();
   await button('De novo').waitFor({timeout:30000});await snap('death');
   await button('De novo').click();
   check.equal(await page.locator('#hp').innerText(),'100');
   console.log('Doze armas, guia, resoluções de PC, tela cheia, mouse, teclado, pausa e reinício verificados');
   await page.keyboard.press('KeyP');
   await button('Menu').click();

   }else await page.setViewportSize({width:1280,height:720});
   // Cenários de teste no contexto descartável do navegador. O jogo distribuído não expõe atalhos.
   await page.evaluate(()=>{
     const Base=window.Horde;
     window.Horde=class extends Base{
       constructor(sfx){
         super(sfx,5);
         this.intro=0;
         this.player.weapon=2;
         this.enemies=[];this.queue=[];this.items=this.items.filter(o=>o.kind!=='barrel');
         for(const [kind,x,y] of [['boss',7.5,6.5],['witch',9.5,4.5],['knight',6.8,8.6],['crawler',6.2,5.2],['skull',8.4,8.5]]){
           this.spawn(kind,{x:x-2.5+this.player.x,y:y-6.5+this.player.y},true)
         }
         this.enemies[0].summoning=true;this.enemies[0].wind=.65;
         const knight=this.enemies[2];
         knight.wind=.72;knight.aim=Math.atan2(-2.1,-4.3);
         window.fixture=this;
       }
     };
   });
   await button('Jogar').click();
   await page.locator('#hud').getByText('Guardião',{exact:true}).waitFor();
   await page.getByText('Invocando reforços').waitFor();
   await snap('guardiao');
   await page.waitForFunction(()=>window.fixture.enemies.length===7);
   await page.evaluate(()=>{
     const g=window.fixture;
     g.enemies=[];g.shots=[];
     g.spawn('knight',{x:g.player.x+4.85,y:g.player.y},true);
     Object.assign(g.enemies[0],{wind:.75,aim:Math.PI,wake:0})
   });
   await page.getByText('Investida').waitFor();await snap('investida');
   await page.evaluate(()=>{
     const g=window.fixture;
     g.enemies=[];g.spawn('crawler',{x:g.player.x+1.55,y:g.player.y},true);
     Object.assign(g.enemies[0],{wind:.5,wake:0})
   });
   await page.getByText('Detonação').waitFor();await snap('acido');
   await page.getByText('Horda 5 vencida').waitFor();
   await page.keyboard.press('Enter');
   await page.getByText('Horda 6 • A fornalha').waitFor();
   await snap('fornalha');
   await page.keyboard.press('KeyP');await button('Menu').click();
   await page.reload();await page.getByText('Horda 6',{exact:true}).waitFor();
   console.log('Efeitos de ataque, reforços, passagem à sexta horda e persistência do recorde verificados');
   await page.evaluate(()=>{
     const Base=window.Horde;
     window.Horde=class extends Base{
       constructor(sfx){
         super(sfx,10);
         this.intro=0;this.player.weapon=5;this.enemies=[];this.queue=[];this.items=this.items.filter(o=>o.kind==='torch');

         for(const [kind,x,y] of [['leviathan',10.55,5.5],['hound',8.9,4.27],['eye',10.9,3.46],['shaman',7.5,6.93],['leech',7.5,4.15],['golem',11.8,6.1]]){
           this.spawn(kind,{x:x-5.5+this.player.x,y:y-5.5+this.player.y},true)
         }
         Object.assign(this.enemies[0],{pattern:1,wind:1.15,aim:Math.PI,wake:0});

         window.fixture=this
       }
     }
   });
   await button('Jogar').click();
   await page.getByText('Laser triplo').waitFor();await snap('leviata');
   await page.mouse.down();
   await page.waitForFunction(()=>window.fixture.links.length>1);
   await snap('tesla');await page.mouse.up();
   await page.keyboard.press('KeyX');await page.keyboard.down('KeyJ');
   await page.waitForFunction(()=>window.fixture.devices.some(o=>o.age>.7));
   await snap('vortex');await page.keyboard.up('KeyJ');
   await page.waitForFunction(()=>window.fixture.rings.some(r=>r.style==='void'));
   console.log('Leviatã, Tesla, Gravitacional verificados');
}).catch(e=>{console.error(e);process.exitCode=1})
