'use strict';
const {withGamePage}=require('./session.cjs');
const check=require('node:assert/strict');

withGamePage(async(page,origin)=>{
    page.setDefaultTimeout(5500);
    page.on('pageerror',err=>{console.error(err.stack);process.exitCode=1});
    // Dimensões da janela em que a opção precisa ser descoberta.
    await page.setViewportSize({width:724,height:761});
    await page.goto(origin);
    const button=name=>page.getByRole('button',{name,exact:true});
    const capture=page.locator('#captureMouse');
    const visibleScreenButtons=()=>page.getByRole('button',{name:/tela cheia|fixar mouse/i}).count();
    check.equal(await visibleScreenButtons(),0,'Tela cheia e captura pertencem às configurações');
    await button('Configurações').click();
    check.ok(await capture.isChecked());
    await page.screenshot({path:'tests/captura-controles.png'});
    const screen=page.locator('#screenMode');
    await screen.click();
    await page.waitForFunction(()=>!!document.fullscreenElement&&document.querySelector('#screenMode').textContent==='Sair da tela cheia');
    await screen.click();
    await page.waitForFunction(()=>!document.fullscreenElement&&document.querySelector('#screenMode').textContent==='Tela cheia');
    await capture.uncheck();
    await button('Salvar').click();
    await page.reload();
    await button('Configurações').click();
    check.equal(await capture.isChecked(),false);
    await button('Cancelar').click();
    // Simula uma visualização que recusa o pedido, sem alterar permissões reais.
    await page.evaluate(()=>{
      window.attempts=0;window.fires=0;
      document.querySelector('#world').requestPointerLock=()=>{
        window.attempts++;
        return Promise.reject(new DOMException('Captura indisponível','NotAllowedError'));
      };
      const Base=window.Horde;
      window.Horde=class extends Base{
        constructor(sfx){
          super(sfx,1,null,{seed:134});window.fixture=this;
          this.queue=[];this.intro=0;this.enemies.forEach(e=>e.wake=500);
        }
        fire(){window.fires++;return super.fire()}
      };
    });
    await button('Jogar').click();
    await page.locator('#hud').waitFor();
    check.equal(await page.evaluate(()=>window.attempts),0);
    await page.keyboard.press('KeyP');
    const settings=button('Configurações');
    await settings.waitFor();
    check.notEqual(await settings.evaluate(el=>getComputedStyle(el).cursor),'none','A pausa deve devolver o cursor');
    await settings.click();
    await screen.click();await page.waitForFunction(()=>!!document.fullscreenElement);
    await screen.click();await page.waitForFunction(()=>!document.fullscreenElement);
    await button('Restaurar padrão').click();
    check.ok(await capture.isChecked());
    await button('Salvar').click();
    await button('Continuar').click();
    await page.locator('#hud').waitFor();
    await page.waitForFunction(()=>window.attempts>0);
    check.equal(await visibleScreenButtons(),0,'Sem botões de tela cheia ou de captura na partida');
    check.doesNotMatch(await page.locator('#hud').innerText(),/mouse livre|mouse fixo|fixar mouse|mova até as bordas/i);
    check.equal(await page.locator('#world').evaluate(el=>getComputedStyle(el).cursor),'none','Cursor oculto mesmo após recusa');
    await page.screenshot({path:'tests/captura-recusada.png'});
    check.equal(await page.evaluate(()=>document.pointerLockElement),null);
    const attempts=await page.evaluate(()=>window.attempts);
    check.ok(attempts>0);

    // Nesta situação o navegador fornece as posições do cursor, mas nenhum delta.
    const [before,world,overlay,limit]=await page.evaluate(()=>{
      const p=window.fixture.player;
      const look=()=>({a:p.a,pitch:p.pitch});
      function move(id,clientX,clientY){
        document.getElementById(id).dispatchEvent(new MouseEvent('mousemove',{
          bubbles:true,clientX,clientY,movementX:0,movementY:0
        }));
      }
      move('world',350,380);
      const before=look();
      move('world',410,320);
      const world=look();
      move('hud',350,380);
      const overlay=look();
      move('world',350,100);
      return [before,world,overlay,look()];
    });
    check.ok(world.a>before.a&&world.pitch>before.pitch,'Mira por coordenadas absolutas do canvas');
    check.ok(overlay.a<world.a&&overlay.pitch<world.pitch,'Movimento recebido sobre o HUD');
    for(const p of [before,world,overlay,limit])check.ok(Math.abs(p.pitch)<=.62);

    // A primeira pressão tenta recuperar a captura, sem gastar um disparo.
    await page.mouse.click(362,380);
    await page.waitForFunction(n=>window.attempts>n,attempts);
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    check.equal(await page.evaluate(()=>window.fires),0,'Tentar a captura não deve atirar');
    await page.mouse.click(362,380);
    await page.waitForFunction(()=>window.fires>0);
    // O cursor fica imóvel na borda. Começamos a medir com a mira no horizonte
    // para que o próprio deslocamento até lá não produza um falso positivo.
    for(const side of [1,-1]){
      await page.mouse.move(362,side===1?1:759);
      await page.evaluate(()=>{fixture.player.pitch=0});
      await page.waitForFunction(sign=>fixture.player.pitch*sign>.25,side);
      await page.mouse.move(362,380);
      await page.keyboard.press('KeyR');
      await page.waitForFunction(()=>fixture.player.pitch===0);
      await page.waitForTimeout(180);
      check.equal(await page.evaluate(()=>fixture.player.pitch),0,'O giro vertical para no centro');
    }
    // Gira mais de 360 graus com o cursor parado em cada extremidade.
    for(const side of [1,-1]){
      await page.mouse.move(side===1?722:1,380);
      await page.evaluate(()=>{
        window.lastYaw=fixture.player.a;window.travel=0;
        function sample(){
          let a=fixture.player.a;
          window.travel+=Math.atan2(Math.sin(a-lastYaw),Math.cos(a-lastYaw));
          window.lastYaw=a;
          if(Math.abs(window.travel)<2*Math.PI)requestAnimationFrame(sample);
        }
        requestAnimationFrame(sample)
      });
      await page.waitForFunction(direction=>travel*direction>=Math.PI*2,side,{timeout:12000});
      await page.mouse.move(365,380);
      await page.waitForTimeout(90);
      const stopped=await page.evaluate(()=>fixture.player.a);
      await page.waitForTimeout(200);
      check.equal(stopped,await page.evaluate(()=>fixture.player.a));
    }
    console.log('Giro horizontal de 360 graus e mira vertical nas bordas, parada no centro e tela cheia pelas configurações confirmados');
    console.log('Preferência, persistência, restauração, movimento absoluto, cursor oculto e nova tentativa sem disparos confirmados.');
}).catch(err=>{console.error(err);process.exitCode=1});
