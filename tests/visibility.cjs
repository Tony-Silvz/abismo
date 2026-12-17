'use strict';
const {withGamePage}=require('./session.cjs');
const check=require('node:assert/strict');

withGamePage(async(page,origin)=>{
    page.setDefaultTimeout(5500);
    page.on('pageerror',err=>{console.error(err.stack);process.exitCode=1});
    await page.setViewportSize({width:1920,height:1080});
    await page.addInitScript(()=>{
      const paint=CanvasRenderingContext2D.prototype.drawImage;
      const sources=window.sources=new Set();
      CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
        if(img instanceof HTMLCanvasElement&&img.id!=='world')sources.add(img);
        return paint.call(this,img,...args)
      }
    });
    await page.goto(origin);
    await page.evaluate(()=>{
      const Base=window.Horde;
      window.Horde=class extends Base{
        constructor(sound){
          super(sound,1,null,{seed:134});
          this.intro=0;window.gameTest=this;
          this.enemies=this.enemies.slice(0,3);
          this.player.hp=15;
        }
        tick(){return 'play'}
      };
      const world=document.getElementById('world');
      const ctx=world.getContext('2d');
      window.compare=(base=false)=>{
        const data=ctx.getImageData(0,0,world.width,world.height).data;
        if(base){window.baseline=data;return}
        const diff={sky:0,walls:0,enemy:0,weapon:0};
        for(let i=0;i<data.length;i+=4){
          const x=(i/4%world.width)/world.width,y=Math.floor(i/4/world.width)/world.height;
          if(Math.abs(data[i]-baseline[i])+Math.abs(data[i+1]-baseline[i+1])+Math.abs(data[i+2]-baseline[i+2])<18)continue;
          if(y<.24)diff.sky++;
          if(y>.38&&y<.56&&x>.8)diff.walls++;
          if(y>.35&&y<.66&&x>.26&&x<.41)diff.enemy++;
          if(y>.72&&x>.41&&x<.59)diff.weapon++;
        }
        return diff
      };
      // Dispara a perda das superfícies que alimentam drawImage e preserva
      // a simulação e o piso. O segundo cenário não envia eventos de contexto.
      window.loseImages=(notify)=>{
        for(const src of sources){
          if(notify)src.dispatchEvent(new Event('contextlost'));
          src.width=src.width;
          if(notify)src.dispatchEvent(new Event('contextrestored'));
        }
        if(!notify)window.dispatchEvent(new Event('resize'));
      }
    });
    await page.getByRole('button',{name:'Jogar',exact:true}).click();
    await page.locator('#hud').waitFor();
    await page.waitForTimeout(200);
    await page.evaluate(()=>compare(true));
    await page.screenshot({path:'tests/referencia-visibilidade.png'});
    const results=[];
    for(const notify of [true,false]){
      await page.evaluate(notify=>loseImages(notify),notify);
      await page.waitForTimeout(400);
      const diff=await page.evaluate(()=>compare());
      results.push(diff);
      await page.screenshot({path:'tests/visibilidade-'+notify+'.png'});
      console.log('Diferença de pixels após '+(notify?'restauração dos contextos':'redimensionamento'),diff);
    }
    for(const diff of results)for(const [region,pixels] of Object.entries(diff)){
      check.ok(pixels<100,'Perda de imagem em '+region+' ('+pixels+' pixels)');
    }
}).catch(err=>{console.error(err);process.exitCode=1});
