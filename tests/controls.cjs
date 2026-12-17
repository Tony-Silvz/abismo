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
   await page.screenshot({path:'tests/inicio-controles.png'});
   const check=require('node:assert/strict');
   const button=name=>page.getByRole('button',{name,exact:true});
   const snap=name=>page.screenshot({path:'tests/'+name+'.png'});
   check.equal(await page.evaluate(()=>document.fonts.check('20px AbismoPixel')),true);
   page.setDefaultTimeout(5500);
   const bind=(id,i=0)=>page.locator('[data-binding="'+id+'-'+i+'"]');
   const press=code=>page.keyboard.press(code);
   const assign=async(id,code)=>{await bind(id).click();await press(code)};
   await button('Configurações').click();await snap('teclas');
   for(const [width,height] of [[1366,768],[1024,768],[1280,720]]){
     await page.setViewportSize({width,height});
     check.ok(await page.locator('.keyPanel').evaluate(el=>el.getBoundingClientRect().top>0&&el.getBoundingClientRect().bottom<=innerHeight));
     check.equal(await page.locator('.binding').evaluateAll(rows=>rows.filter(el=>el.scrollWidth>el.clientWidth+1).length),0)
   }
   await assign('jump','KeyC');
   check.equal(await bind('slide').innerText(),'Espaço');
   await assign('jump','Escape');check.equal(await bind('jump').innerText(),'C');
   await assign('forward','KeyT');
   await bind('fire').click();
   await page.mouse.click(250,300,{button:'right'});
   check.equal(await bind('fire').innerText(),'Mouse 2');
   await assign('dash','KeyV');await assign('map','KeyH');
   await assign('arsenal','KeyB');await assign('execute','KeyL');
   await assign('pause','KeyO');
   await page.locator('#invert').check();
   const slider=page.getByRole('slider');await slider.focus();await press('ArrowRight');
   await button('Armas').click();
   await assign('gun1','KeyY');await snap('teclas-armas');
   await button('Salvar').click();await page.reload();await button('Configurações').click();
   check.equal(await bind('jump').innerText(),'C');check.equal(await bind('forward').innerText(),'T');
   check.equal(await bind('fire').innerText(),'Mouse 2');
   check.equal(await slider.inputValue(),'105');check.equal(await page.locator('#invert').isChecked(),true);
   await button('Restaurar padrão').click();check.equal(await bind('jump').innerText(),'Espaço');
   await button('Cancelar').click();
   console.log('Captura de teclado e mouse, troca de teclas repetidas, cancelamento e persistência confirmados');
   // Observa somente esta instância de teste, mantendo os monstros imóveis.
   await page.evaluate(()=>{
     const Base=window.Horde;
     window.Horde=class extends Base{
       constructor(sfx){
         super(sfx,1,null,{seed:134});window.fixture=this;
         this.queue=[];this.intro=0;this.enemies.forEach(e=>e.wake=500);
       }
     }
   });
   await button('Jogar').click();
   await page.locator('#hud').waitFor();
   check.equal(await page.locator('#dashKey').innerText(),'V');
   check.equal(await page.locator('#mapKey').innerText(),'H');
   check.equal(await page.locator('#executeKey').innerText(),'L');
   check.equal(await page.locator('#slots span').nth(1).innerText(),'Y');
   const player=()=>page.evaluate(()=>window.fixture.player);
   const motion=async(x,y)=>page.evaluate(([movementX,movementY])=>{
     document.getElementById('world').dispatchEvent(new MouseEvent('mousemove',{bubbles:true,movementX,movementY}))
   },[x,y]);
   const locked=await page.evaluate(()=>!!document.pointerLockElement);
   const start=await player();
   await motion(40,60);
   const after=await player();
   check.ok(after.a>start.a+.10&&after.pitch>.15);
   check.equal(after.kills,0);
   await press('KeyR');check.equal((await player()).pitch,0);
   await press('KeyW');await page.waitForTimeout(70);check.equal((await player()).x,start.x);
   await page.keyboard.down('KeyT');
   await page.waitForFunction(x=>fixture.player.x>x+.22,start.x);await page.keyboard.up('KeyT');
   await press('KeyC');await page.waitForFunction(()=>fixture.player.z>.18);
   await page.waitForFunction(()=>fixture.player.z===0);
   await press('Space');await page.waitForFunction(()=>fixture.player.slide>0);
   await press('KeyH');await page.locator('#tactical').waitFor();
   await press('KeyH');await press('KeyB');await page.locator('#armory').waitFor();
   await press('KeyY');await page.locator('#gun').getByText('Metralhadora').waitFor();
   await page.waitForFunction(()=>fixture.cooldown<=0);
   const ammo=(await player()).ammo[1];
   await page.mouse.down();await page.waitForTimeout(170);await page.mouse.up();
   check.equal((await player()).ammo[1],ammo);
   await page.mouse.down({button:'right'});await page.waitForFunction(n=>fixture.player.ammo[1]<n,ammo);
   await page.mouse.up({button:'right'});
   await press('KeyO');await button('Continuar').waitFor();await snap('nova-pausa');
   const paused=await player();await motion(120,-100);
   check.equal((await player()).pitch,paused.pitch);check.equal((await player()).a,paused.a);
   await button('Configurações').click();await button('Restaurar padrão').click();await button('Salvar').click();
   await button('Continuar').click();check.equal(await page.locator('#dashKey').innerText(),'Shift');
   console.log('Comandos salvos em jogo, pausa, restauração e mira invertida confirmados. Captura do cursor',locked);
   await page.evaluate(()=>{Object.assign(fixture.player,fixture.layout.spawn,{pitch:0})});
   await motion(0,-95);check.ok((await player()).pitch>.2);await snap('olhar-cima');
   await motion(0,-320);check.equal((await player()).pitch,.62);await snap('limite-cima');
   await motion(0,360);await motion(0,360);check.equal((await player()).pitch,-.62);await snap('limite-baixo');
   await press('KeyR');check.equal((await player()).pitch,0);
   await press('KeyP');await button('Menu').click();
   await page.evaluate(()=>{document.getElementById('world').requestPointerLock=undefined});
   await button('Jogar').click();
   await page.mouse.move(580,430);await press('KeyR');
   const before=await player();await page.mouse.move(640,350,{steps:4});
   const moved=await player();
   check.ok(moved.pitch>0&&moved.a>before.a);check.equal(moved.kills,0);
   await page.reload();await button('Configurações').click();
   check.equal(await bind('jump').innerText(),'Espaço');check.equal(await slider.inputValue(),'100');
   check.equal(await page.locator('#invert').isChecked(),false);
   console.log('Mira livre nos dois eixos sem disparar, limites, centralização e alternativa sem Pointer Lock confirmados');
}).catch(e=>{console.error(e);process.exitCode=1})
