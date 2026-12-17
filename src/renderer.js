(() => {
'use strict';
const {clamp,canvas,glow,sky,floor,sprites,ball,walls,rng}=Art;
const view=document.getElementById('world');
const g=view.getContext('2d',{alpha:false,willReadFrequently:true});
const px=floor.getContext('2d').getImageData(0,0,128,128).data;
const PI=Math.PI;
let W,H,F,C,z,bg,tiles,eye;
function resize(){
 const aspect=innerWidth/innerHeight;
 H=Math.min(540,Math.max(252,Math.min(390,Math.round(890/aspect),Math.round(innerHeight))));
 if(aspect<.9)H=510;
 W=Math.round(H*aspect);
 C=Math.round(W/2); F=clamp(W*.565,H*.52,H*.99);
 view.width=W;view.height=H;g.imageSmoothingEnabled=false;
 z=new Float32Array(W);tiles=g.createImageData(W,H);
 bg=null;
}
resize();
// Um monitor ou modo de exibição novo pode invalidar os canvas em conjunto.
// O campo de profundidade e as manchas são derivados do estado da partida.
let lastCheck=0;
function restoreScene(){
 Art.restoreImages();
 stains=new WeakMap();bg=null;
 g.imageSmoothingEnabled=false;
}
function checkScene(force=false){
 const now=performance.now();
 if(!force&&now-lastCheck<750)return;
 lastCheck=now;
 const tile=walls[0].getContext('2d');
 if(!tile.isContextLost?.()&&!tile.getImageData(0,0,1,1).data[3])restoreScene();
}
window.addEventListener('resize',()=>{resize();checkScene(true)});
document.addEventListener('fullscreenchange',restoreScene);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkScene(true)});
view.addEventListener('contextrestored',()=>{resize();restoreScene()});
const {roster}=window.Abismo;
// Fissuras e o selo da câmara são texturas em perspectiva, como os demais muros.
function fracture(sealed){
 const tile=canvas(128,128),ctx=tile.getContext('2d'),noise=rng(119);
 ctx.drawImage(walls[0],0,0);
 const cracks=[[[0,10],[25,30],[40,30],[34,41],[63,61],[90,48],[85,36],[106,22],[118,0]],
 [[0,88],[23,84],[19,77],[38,76],[63,61],[70,83],[64,86],[82,106],[75,128]],
 [[34,41],[13,46],[0,38]],[[63,61],[90,64],[103,78],[128,73]],
 [[19,77],[30,89],[27,99],[46,107],[43,128]],[[82,106],[108,98],[128,120]],
 [[90,48],[112,51],[128,39]],[[63,61],[68,35],[57,24],[68,0]]];
 const layers=sealed?[[4,'#120a17'],[1,'#b5783e']]:[[11,'#260b1488'],[7,'#130911'],[4,'#9a2310'],[2,'#ff730e'],[1,'#ffe274']];
 function vein(path,width,color){
   ctx.fillStyle=color;
   for(let i=1;i<path.length;i++){
     const [x,y]=path[i-1],[u,v]=path[i],d=Math.max(Math.abs(x-u),Math.abs(y-v));
     for(let j=0;j<=d;j++)ctx.fillRect(Math.round(x+(u-x)*j/d-width/2),Math.round(y+(v-y)*j/d-width/2),width,width);
   }
 }
 for(const [width,color] of layers)for(const path of cracks)vein(path,width,color);
 for(let i=0;i<240;i++){
   const x=noise()*128|0,y=noise()*128|0;
   ctx.fillStyle=i%3?'#1b08196b':'#faa7536e';ctx.fillRect(x,y,1+Math.floor(noise()*3),2);
 }
 if(sealed){
   const paths=[[[64,28],[94,60],[64,92],[34,60],[64,28]],[[64,10],[64,43]],[[64,77],[64,110]],
     [[43,60],[64,48],[85,60],[64,72],[43,60]],[[64,56],[64,64]]];
   for(const [width,color] of [[9,'#180b11'],[5,'#8a481f'],[3,'#ffce62'],[1,'#ffefa6']]){
     for(const path of paths)vein(path,width,color);
   }
 }
 return tile
}
walls.push(fracture(false),fracture(true));
function relic(){
 const c=canvas(32,40),ctx=c.getContext('2d');
 for(let y=0;y<40;y++){
   const r=1+Math.floor((20-Math.abs(19.5-y))*.76);
   const row=(size,color)=>{ctx.fillStyle=color;ctx.fillRect(16-size,y,2*size,1)};
   row(r,'#361321');
   if(r>1)row(r-1,'#c37124');
   if(r>2)row(r-2,y<20?'#fff3b0':'#ffb637');
   if(r>5)row(r-5,'#6a2426');
   if(r>7)row(r-7,'#2b1223');
   if(r>9)row(r-9,'#ffab28');
   if(r>10)row(r-10,'#fff7c3');
 }
 return c
}
sprites.relic=relic();
function colored(src,color){
 const c=canvas(src.width,src.height),ctx=c.getContext('2d');
 ctx.drawImage(src,0,0);ctx.globalCompositeOperation='source-in';
 ctx.fillStyle=color;ctx.fillRect(0,0,c.width,c.height);
 return c
}
const violet=colored(glow,'#b340ff'),acid=colored(glow,'#8dff2f'),cyan=colored(glow,'#30dfff');
const magic=colored(ball,'#a12cff'),rock=colored(ball,'#f67b24');
for(const [sprite,hot] of [[magic,'#f4cdff'],[rock,'#fffbd8']]){
 const ctx=sprite.getContext('2d');
 ctx.fillStyle=hot;ctx.fillRect(11,9,14,18);ctx.fillRect(9,12,18,11);
 ctx.fillStyle='#ffffff';ctx.fillRect(14,13,7,10)
}
function aura(x,y,w,opacity=1,light=glow){
 g.globalCompositeOperation='lighter';g.globalAlpha=opacity;
 g.drawImage(light,x-w*.5,y-w*.5,w,w);
 g.globalAlpha=1;g.globalCompositeOperation='source-over';
}
function ground(mid,focal,height,angle,ox,oy,menu,flash=0){
 // A linha do horizonte pode estar acima ou abaixo da imagem. O tampão
 // começa na primeira linha visível, mas a distância usa o horizonte real.
 const first=Math.max(0,mid);
 if(first>=H)return;
 const sin=Math.sin(angle),cos=Math.cos(angle),data=tiles.data;
 for(let y=first;y<H;y++){
   const depth=focal*height/(y-mid+.5),u=-C*depth/focal;
   const sx=-sin*depth/focal*64,sy=cos*depth/focal*64;
   let ax=(ox+cos*depth-sin*u)*64,ay=(oy+sin*depth+cos*u)*64;
   const light=clamp(1.23-depth*.092,.16,1.05)+flash;
   const edge=menu?.85:.39;
   for(let x=0,i=(y-first)*W*4;x<W;x++,i+=4){
     const id=(((ay&127)<<7)+(ax&127))*4;
     const f=light*(1-edge*((x-C)/W)**2);
     data[i]=Math.min(255,px[id]*f*1.13+(1-light)*42);
     data[i+1]=px[id+1]*f*.85+4;
     data[i+2]=px[id+2]*f*.87+12;
     data[i+3]=255;
     ax+=sx;ay+=sy;
   }
 }
 g.putImageData(tiles,0,first,0,0,W,H-first);
}
// Prolonga as nuvens acima das torres, sem deformar a paisagem ao inclinar a câmera.
const zenith=canvas(sky.width,sky.height*2);
{
 const ctx=zenith.getContext('2d'),rand=rng(901);
 ctx.fillStyle='#0d0716';ctx.fillRect(0,0,zenith.width,zenith.height);
 for(let y=0;y<zenith.height;y++){
   const f=y/zenith.height;
   ctx.globalAlpha=(1-f)**3;
   ctx.drawImage(sky,0,Math.floor(y*.31),sky.width,1,0,zenith.height-1-y,zenith.width,1);
 }
 for(let i=0;i<490;i++){
   const y=rand()*zenith.height;
   ctx.globalAlpha=rand()*Math.min(.8,1-y/zenith.height);
   ctx.fillStyle=i%3?'#ffad89':'#fb5838';
   ctx.fillRect(Math.floor(rand()*zenith.width),Math.floor(y),1+i%2,1+i%2);
 }
}
function horizon(mid,angle){
 if(mid<=0)return;
 const w=Math.round(H*3.4),height=Math.ceil(H*.59),top=mid-height;
 const offset=Math.floor((angle/PI/2*w)%w+w)%w;
 for(let x=-offset;x<W;x+=w){
   if(top>0)g.drawImage(zenith,x,top-2*height,w,2*height);
   if(top<H)g.drawImage(sky,x,top,w,height+1);
 }
}
function shadow(x,y,w,clr='#120815aa',ratio=.12){
 g.fillStyle=clr;g.beginPath();g.ellipse(x,y,w*.5,w*ratio,0,0,Math.PI*2);g.fill();
}
function chain(x0,y0,x1,y1,sag,thick) {
 const steps=Math.ceil(Math.hypot(x1-x0,y1-y0)/(thick*.78));
 for(let i=0;i<=steps;i++){
   const t=i/steps,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t+4*sag*t*(1-t);
   g.save();g.translate(Math.round(x),Math.round(y));g.rotate(Math.atan2(y1-y0+4*sag*(1-2*t),x1-x0));
   const h=thick*(i%2?.4:.85),w=thick*1.25;
   g.fillStyle='#120912';g.fillRect(-w/2,-h/2,w,h);
   g.fillStyle='#593437';g.fillRect(-w/2,-h/2,w,1);
   if(i%2===0){g.fillStyle='#862823';g.fillRect(-w/3,-h/5,w*.65,h*.38)}
   g.restore();
 }
}
function backdrop(){
 horizon(Math.floor(H*.588),W/H<.92?1.3:.45);
 const mid=Math.floor(H*.58);
 ground(mid,H*.75,.65,0,0,0,true);
 const rand=rng(117);
 for(const d of [-1,1]){
   const size=Math.min(W,H*1.7);
   g.save();
   g.translate(C,0);g.scale(d,1);
   // Parapeito e contrafortes do pátio.
   for(let x=0;x<=C;x+=Math.ceil(H*.115)){
     const h=H*.083;
     g.drawImage(walls[0],x,mid-h,H*.116,h+1)
   }
   for(let j=0;j<2;j++){
     const pos=size*(j===0?.31:.18);
     const top=H*(j===0?.08:.38),width=size*(j===0?.076:.039);
     for(let y=top;y<mid;y+=width*1.6){
       const h=Math.min(mid-y,width*1.6);
       g.drawImage(walls[1],0,0,128,Math.floor(h/(width*1.6)*128),pos,y,width,h+1)
     }
     g.fillStyle='#0b0714a0';g.fillRect(pos,top,width,mid-top);
     for(let i=0;i<5;i++){
       g.fillStyle='#150c16';g.fillRect(pos+width*i/5,top-width*.2,width/8,width*.25);
     }
     g.fillStyle='#f3461e';g.fillRect(pos,top,1,mid-top);
   }
   const start=Math.min(C*.86,H*.625);
   for(let x=Math.floor(start);x<C+2;x++){
     const t=(x-start)/(C-start),base=H*(.60+.28*t),h=H*(.72+.98*t);
     g.drawImage(walls[2],Math.floor(t*127)&127,0,1,128,x,base-h,1,h);
     g.fillStyle='#130914a6';g.fillRect(x,0,1,base);
   }
   const w=size*.06;
   for(let y=-H*.1;y<mid;y+=w*1.84)g.drawImage(walls[1],start-w*.2,y,w,w*1.84+1);
   chain(start+w*.4,-5,size*.095,-H*.01,H*.20,5);
   chain(start+w*.4,H*.12,size*.21,-15,H*.065,7);
   g.restore();
 }
 // Poças de sangue e respingos
 for(let i=0;i<260;i++){
   const side=rand()<.5?-1:1;
   const x=C+side*W*(.25+rand()*.12)+rand()*60-30,y=H*(.75+rand()*.22);
   shadow(x,y,1+rand()**4*H*.27,rand()<.5?'#3d0610':'#580b12',.07);
 }
 bg=canvas(W,H,false);bg.getContext('2d').drawImage(view,0,0);
}
function vignette(strength){
 const v=g.createRadialGradient(C,H*.47,H*.22,C,H*.48,Math.max(H*.72,W*.58));
 v.addColorStop(0,'#07030b00');v.addColorStop(1,'rgba(5,1,8,'+strength+')');
 g.fillStyle=v;g.fillRect(0,0,W,H);
}
function menu(t){
 checkScene();
 if(!bg)backdrop();else g.drawImage(bg,0,0);
 const small=W/H<1;
 const span=Math.min(W,H*1.65);
 for(let d of [-1,1]){
   const x=C+d*span*(small?.423:.393), y=H*(small?.68:.71),h=H*(small?.28:.36);
   g.drawImage(sprites.torch[Math.floor(t*9+(d+1))%4],Math.round(x-h*.24),Math.round(y-h),Math.round(h*.48),Math.round(h));
   aura(x,y-h*.8,h*(1.19+.06*Math.sin(t*11+d)),.81);
   aura(x,y,h*.93,.4);
 }
 const frame=Math.floor(t*5)%4;
 for(const d of [-1,1]){
   const x=C+d*span*(small?.32:W/H<1.53?.282:.26);
   const y=H*(small?.835:.862);
   const h=small?Math.min(H*.226,W*.455):Math.min(H*.48,W*.302);
   shadow(x,y-h*.016,h*.91);
   const sprite=(d===1?sprites.knight:sprites.demon)[Math.floor(t*1.6+(d+1)*.6)%4===2?1:0];
   g.drawImage(sprite,Math.round(x-h*.47),Math.round(y-h),Math.round(h*.94),Math.round(h));
   const q=C+d*span*(small?.395:W/H<1.59?.364:.295),sy=H*(small?.348:W/H<1.59?.337:.32)+Math.sin(t*2+d*3)*4;
   const a=Math.min(W*.139,H*.198);
   if(d<0){
     g.drawImage(sprites.skull[[0,1,2,1][frame]],Math.round(q-a/2),Math.round(sy-a*.35),Math.round(a),Math.round(a*.69));
     if(W/H>1.28){
       const r=Math.floor(C-span*.376),b=Math.floor(H*.93),w=Math.floor(span*.141);
       shadow(r,b,w);
       g.drawImage(sprites.crawler[frame%3],r-w*.5,b-w*.58,w,w*.58)
     }
   }else{
     const w=Math.round(a*.74);
     aura(q,sy,w*1.45,.45,violet);
     g.drawImage(sprites.witch[frame%3],Math.round(q-w/2),Math.round(sy-w*.63),w,Math.round(w*1.1))
   }
 }
 vignette(.8);
 const random=rng(820);
 for(let i=0;i<156;i++){
   const s=random(),x=(random()*W+Math.sin(t*1.5+i)*7+t*(s*5+1))%W,y=H-((random()*H+t*(8+s*19))%H);
   g.fillStyle=['#e93213','#ff931b','#ffce57','#bf3514'][i%4];
   g.globalAlpha=.45+s*.5;g.fillRect(Math.floor(x),Math.floor(y),s>.77?2:1,s>.65?2:1);
   g.globalAlpha=1;
   if(i%5===0)aura(x,y,9,.5)
 }
 drawWeapon(g,C,H+5,Math.min(H*.465,W*.69),0,0,t,0);
}
// Pintamos uma cópia da face atingida, sem modificar a textura das outras paredes.
let stains=new WeakMap();
function bloodOnWalls(game){
 let cache=stains.get(game);
 if(!cache){
   cache={index:0,faces:[],random:rng(310)};
   stains.set(game,cache);
 }
 const random=cache.random;
 while(cache.index<game.splashes.length){
   const {face,u,z,x,y}=game.splashes[cache.index++],type=game.map[y][x];
   if(!type)continue;
   let surface=cache.faces[face];
   if(!surface){
     surface=canvas(128,128,false);surface.getContext('2d').drawImage(walls[type-1],0,0);
     cache.faces[face]=surface;
   }
   const ctx=surface.getContext('2d'),v=128-Math.floor(128*z/(type===2?1.84:1.71));
   ctx.fillStyle='#6b0113df';
   for(let j=0;j<25;j++){
     const dx=(random()-.5)*24,dy=(random()-.5)*18;
     const w=Math.max(1,Math.floor(6-Math.hypot(dx,dy)*.48));
     if(j%5===0)ctx.fillStyle=j%2?'#af0817bc':'#550011df';
     ctx.fillRect(Math.round(u+dx),Math.round(v+dy),w,w+Math.floor(random()**7*20));
   }
 }
 return cache.faces;
}
function scenery(game,mid,focal,flash){
 const {player:p,map}=game;
 const cos=Math.cos(p.a),sin=Math.sin(p.a);
 const faces=bloodOnWalls(game);
 horizon(mid,p.a+game.level*1.65);
 if(game.level&&mid>0){
   g.fillStyle=game.level===1?'#fb640c30':'#8c000553';
   g.fillRect(0,0,W,Math.min(mid,H));
 }
 ground(mid,focal,eye,p.a,p.x,p.y,false,flash);
 for(let col=0;col<W;col++){
   const plane=(col-C)/focal;
   const dx=cos-sin*plane,dy=sin+cos*plane;
   let mx=p.x|0,my=p.y|0;
   const ddx=Math.abs(1/(dx||.00001)),ddy=Math.abs(1/(dy||.00001));
   const stepx=dx<0?-1:1,stepy=dy<0?-1:1;
   let tx=(dx<0?p.x-mx:mx+1-p.x)*ddx,ty=(dy<0?p.y-my:my+1-p.y)*ddy;
   let side=0,d,block;
   do{
     if(tx<ty){mx+=stepx;d=tx;tx+=ddx;side=0}
     else{my+=stepy;d=ty;ty+=ddy;side=1}
     block=map[my]?.[mx]??1;
   }while(!block);
   z[col]=d;
   const u=Math.floor((side?p.x+d*dx:p.y+d*dy)*128)&127;
   const h=focal/d,top=Math.floor(mid-h*(1.71-eye+.13*(block===2))),end=Math.ceil(mid+h*eye);
   const face=(my*32+mx)*4+side*2+((side?dy:dx)<0?1:0);
   g.drawImage(faces[face]||walls[block-1],u,0,1,128,col,top,1,end-top);
   g.globalAlpha=clamp(.12+d*.055+side*.11-flash-(block>=5?.19:0),0,.82);
   g.fillStyle=block===4?'#3b0e18':'#170d1a';
   g.fillRect(col,top,1,end-top);
   g.globalAlpha=1;
 }
}
// Faixas no chão e arcos mostram onde o próximo ataque pode atingir.
function dangerZones(game,mid,focal){
 const p=game.player,co=Math.cos(p.a),si=Math.sin(p.a);
 function mark(x,y,width,color){
   const dx=x-p.x,dy=y-p.y,d=dx*co+dy*si;
   if(d<.105)return;
   const k=focal/d,u=Math.round(C+(dy*co-dx*si)*k),v=Math.floor(mid+(eye-.008)*k);
   if(u<0||u>=W||v>=H||v+width*k*.18<0||d>z[u])return;
   g.fillStyle=color;
   g.fillRect(u-width*k*.5,v,Math.max(1,width*k),Math.max(1,width*k*.18))
 }
 for(const e of game.enemies){
   if(e.wind<=0||e.frozen>0)continue;
   if(e.kind==='eye'||e.kind==='leviathan'&&e.pattern===1){
     for(const delta of e.kind==='eye'?[0]:[-.36,0,.36]){
       const co=Math.cos(e.aim+delta),si=Math.sin(e.aim+delta);
       for(let i=1;i<130;i++){
         const x=e.x+co*i*.1,y=e.y+si*i*.1;
         if(game.wall(x,y))break;
         mark(x,y,.08,'#ff49aa')
       }
     }
   }
   if(e.kind==='knight'){
     const dx=Math.cos(e.aim),dy=Math.sin(e.aim);
     for(let i=1;i<=64;i++){
       const x=e.x+dx*i*.1,y=e.y+dy*i*.1;
       if(game.wall(x,y))break;
       for(const s of [-1,1]){
         mark(x-dy*.48*s,y+dx*.48*s,.052,'#ff6425d8');
       }
       if((i+Math.floor(e.wind*26))%8<2)mark(x,y,.09,'#ffce49')
     }
   }
   if(['crawler','reaper','golem'].includes(e.kind)||e.kind==='leviathan'&&e.pattern===2||e.summoning){
     const acid=e.kind==='crawler',r=({crawler:1.52,reaper:2.22,golem:2.84,leviathan:4.3})[e.kind]||1.23;
     const tint=acid?'#c2ff30':e.kind==='golem'?'#ff803a':e.summoning?'#d567ff':'#79eeff';
     for(let i=0;i<84;i++){
       const a=i*Math.PI/42+game.time*.72;
       if(i%7!==0)mark(e.x+Math.cos(a)*r,e.y+Math.sin(a)*r,.085,tint);
     }
   }
 }
 for(const ring of game.rings){
   const f=1-ring.life/.48,rad=ring.radius*(ring.style==='void'?1-f:f);
   const shade=energy[ring.style];
   for(let i=0;i<120;i++){
     const a=i*Math.PI/60;
     mark(ring.x+Math.cos(a)*rad,ring.y+Math.sin(a)*rad,.146,shade);
   }
 }
}
// Os raios usam coordenadas do mundo para acompanhar o jogador e respeitar a profundidade.
const energy={tesla:'#9180ff',drain:'#ff2556',laser:'#ff179d',heal:'#46ffae',ice:'#7ffbff',phase:'#b5efff',void:'#df5eff',quake:'#ff6927'};
const venomBall=colored(ball,'#aef935'),bolt=colored(ball,'#ff0a4c');
function drawLinks(game,mid,focal){
 const p=game.player,co=Math.cos(p.a),si=Math.sin(p.a);
 function project(v){
   const dx=v.x-p.x,dy=v.y-p.y,d=dx*co+dy*si;
   if(d<.08)return null;
   const u=C+focal*(dy*co-dx*si)/d;
   if(u<0||u>=W||z[Math.floor(u)]+.12<d)return null;
   return [u,mid+focal*(eye-v.z)/d]
 }
 const lines=game.links.slice();
 for(const e of game.enemies){
   if(e.wind<=0||e.frozen>0)continue;
   if(e.kind==='eye'||e.kind==='leviathan'&&e.pattern===1){
     for(const angle of e.kind==='eye'?[0]:[-.36,0,.36]){
       const end=game.trace(e,e.aim+angle,15);
       lines.push({a:{x:e.x,y:e.y,z:.72},b:{...end,z:.34},style:'laser',guide:true,life:.58,duration:1});
     }
   }else if(e.patient?.hp>0&&game.clear(e,e.patient)){
     lines.push({a:{x:e.x,y:e.y,z:.71},b:{x:e.patient.x,y:e.patient.y,z:.61},style:'heal',guide:true,life:.66,duration:1})
   }
 }
 for(const l of lines){
   const tesla=l.style==='tesla',color=energy[l.style],progress=l.life/l.duration;
   // Prende a primeira ponta do raio à arma. A outra permanece no mundo
   // mesmo se o jogador virar ou saltar no intervalo entre dois quadros.
   const anchor=v=>({x:p.x+co*.12,y:p.y+si*.12,z:eye+(mid-H*v)*.12/focal});
   const a=l.fromPlayer?anchor(.687):l.a,b=l.toPlayer?anchor(.78):l.b;
   const da=(a.x-p.x)*co+(a.y-p.y)*si,db=(b.x-p.x)*co+(b.y-p.y)*si;
   let prev=null;
   g.beginPath();
   for(let i=0;i<=30;i++){
     const f=i/30;
     const t=da>.08&&db>.08?f*da/(db*(1-f)+f*da):f;
     const pt=project({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+t*(b.z-a.z)});
     if(!pt){prev=null;continue}
     if(tesla&&i&&i<30){
       pt[0]+=(Math.random()-.5)*14;pt[1]+=(Math.random()-.5)*11
     }else if(l.style==='heal'||l.style==='drain')pt[1]-=Math.sin(f*PI)*H*.1;
     if(prev)g.lineTo(...pt);else g.moveTo(...pt);
     prev=pt
   }
   g.globalAlpha=progress;
   g.strokeStyle=color;g.lineWidth=l.guide?1.5:5;g.stroke();
   if(!l.guide){g.strokeStyle='#fffced';g.lineWidth=1.5;g.stroke()}
   g.globalAlpha=1;
 }
}
function device(o,x,y,k,t){
 if(o.kind==='mine'){
   const w=k*.52;
   shadow(x,y,w*1.25);
   g.fillStyle='#261821';g.fillRect(x-w*.46,y-w*.18,w*.92,w*.18);
   shadow(x,y-w*.2,w,'#dd822d',.14);
   shadow(x,y-w*.23,w*.76,'#473644',.105);
   for(let i=-1;i<2;i++){
     g.fillStyle='#ead58d';g.fillRect(x+w*(i*.35-.045),y-w*.144,w*.09,w*.129)
   }
   shadow(x,y-w*.29,w*.3,o.armed?'#ff2811':'#ffda62',.24);
   if(o.armed)aura(x,y-w*.31,w*.96,.61+.29*Math.sin(t*12))
 }else{
   const w=Math.min(H*.32,k*(.24+Math.sin(o.age/o.duration*PI)*.45));
   aura(x,y,w*3.2,.97,violet);
   for(let j=0;j<4;j++){
     g.strokeStyle=['#b640ff','#ffafff','#7126fc','#efd4ff'][j];
     g.lineWidth=Math.max(1,w*.027);
     const r=t*(j%2?3:-4)+j*PI*.5;
     g.beginPath();g.ellipse(x,y,w*(.54+j*.13),w*.29,r,0,PI*1.67);g.stroke()
   }
   shadow(x,y,w,'#d899ff',.5);shadow(x,y,w*.89,'#2e0a4c',.5);shadow(x,y,w*.72,'#0a0411',.5);
   for(let i=0;i<46;i++){
     const phase=(i*.41+t*.9)%1,a=t*5+phase*4+i*2.36,r=w*(1.89-1.47*phase);
     g.fillStyle=i%3?'#b65bfb':'#f4d6ff';g.fillRect(x+Math.sin(a)*r,y+Math.cos(a)*r*.56,2,2);
   }
 }
}
function objects(game,mid,focal){
 const {player:p,time:t}=game,cos=Math.cos(p.a),sin=Math.sin(p.a);
 const list=[];
 for(const group of [game.decals,game.pools,game.items,game.corpses,game.devices,game.enemies,game.shots,game.bits]){
   for(const obj of group){
     const flight=obj.fromX!=null?Math.max(0,1-obj.age/.31):0;
     let dx=(flight?obj.x+(obj.fromX-obj.x)*flight:obj.x)-p.x,dy=(flight?obj.y+(obj.fromY-obj.y)*flight:obj.y)-p.y;
     const dist=dx*cos+dy*sin;
     if(dist<.105)continue;
     const k=focal/dist,x=C+(dy*cos-dx*sin)*k;
     if(x+k*1.15<0||x-k*1.15>W)continue;
     list.push({obj,k,x,dist});
   }
 }
 // A coroa de energia atravessa as criaturas que o vórtice está puxando.
 const layer=entry=>entry.dist-(entry.obj.kind==='vortex'?1.6:0);
 list.sort((a,b)=>layer(b)-layer(a));
 for(const {obj:o,k,x,dist} of list){
   const kind=o.kind;
   let y=mid+(eye-(o.z||0))*k;
   const idx=clamp(Math.round(x),0,W-1);
   if(kind==='mine'||kind==='vortex'){
     const flight=Math.max(0,1-o.age/.31);
     const lift=flight*(kind==='mine'?.54:.12)+Math.sin(flight*PI)*.13;
     if(z[idx]>dist){
       if(kind==='vortex'){
         g.save();g.beginPath();
         const half=Math.floor(Math.min(H*.64,k*1.38));
         const to=Math.min(W,idx+half+1);
         for(let i=Math.max(0,idx-half);i<to;){
           while(i<to&&z[i]<dist)i++;
           const a=i;
           while(i<to&&z[i]>=dist)i++;
           if(i>a)g.rect(a,0,i-a,H)
         }
         g.clip();
       }
       device(o,x,y-lift*k,k,t);
       if(kind==='vortex')g.restore();
     }
     continue
   }
   if(kind==='pool'||kind==='pulse'){
     if(z[idx]<dist)continue;
     if(kind==='pool'){
       const w=k*o.size;
       g.globalAlpha=Math.min(1,o.life*1.6);
       shadow(x,y,w,'#18380ed9',.109);shadow(x,y,w*.93,'#5cc11bca',.1);
       for(let j=0;j<12;j++){
         const move=Math.sin(t*4+j*3.1);
         shadow(x+Math.cos(j*5)*w*.38,y+Math.sin(j*2)*w*.04,w*(.05+.022*move),'#c4ff39',.24)
       }
       g.globalAlpha=1;
     }else{
       const light=o.color==='violet'?violet:acid;
       aura(x,y-k*.48,Math.min(H*2.4,k*2.25),o.life*2,light);
       for(let i=0;i<18;i++){
         g.fillStyle=o.color==='violet'?'#e7adff':'#9cff25';
         g.fillRect(x+k*Math.cos(i*2.1)*(.48-o.life),y-k*(1.4-o.life*3)*(i%6)/6,k*.045+1,k*.1+1);
       }
     }
     continue;
   }
   if(kind==='blast'){
     if(z[idx]<dist)continue;
     const age=1-o.life/.34;
     aura(x,y-k*.48,k*(1.8+age*2.2),1-age);
     g.globalAlpha=1-age*age;
     for(let j=0;j<13;j++){
       const angle=j*2.4,d=k*age*(.3+.36*(j%3));
       const w=k*(.54+age*.16-j*.017);
       g.drawImage(ball,x+Math.cos(angle)*d-w/2,y-k*.48+Math.sin(angle)*d-w/2-age*k*.47,w,w);
     }
     g.globalAlpha=1;continue;
   }
   if(kind==='blood'||kind==='stone'||kind==='spark'||kind==='stain'){
     if(z[idx]<dist)continue;
     if(kind==='stain')shadow(x,y,k*o.size,o.color,.085);
     else{
       g.fillStyle=o.color;
       const s=Math.ceil(k*o.size);g.fillRect(Math.round(x),Math.round(y),s,s);
     }
     continue;
   }
   let frame=sprites[kind],effect=0,w,h;
   if(kind==='corpse'){
     const frames=sprites[o.sprite];
     frame=frames[o.life>.18?6:7]||frames[0];
     h=roster[o.sprite].height*k*(frames.length>4?.93:(.35+o.life*1.55));
   }else if(o.hp!=null&&kind!=='barrel'){
     const flying=['skull','witch','eye','leech','reaper'].includes(kind);
     const stride=['crawler','hound','leech'].includes(kind)?14:7;
     let pose=o.wind>0||o.dash>0?3:flying?[0,1,2,1][Math.floor(t*stride)%4]:[0,1,0,2][Math.floor(t*stride+o.phase)%4];
     if(o.frozen>0)pose=0;
     else if(o.follow>0&&frame[4])pose=4;
     else if(o.flash>0&&frame[5])pose=5;
     frame=frame[pose];
     y-=game.bodyBase(o)*k;
     h=k*game.bodyHeight(o);
   }else if(kind==='venom'||kind==='bolt'||kind==='ball'||kind==='orb'||kind==='rocket'){
     frame=kind==='venom'?venomBall:kind==='bolt'?bolt:kind==='orb'?magic:kind==='rocket'?rock:ball;
     h=k*o.size;effect=kind==='venom'||kind==='bolt'?.91:1.1;
     y+=h*.5; // A altura do projétil representa seu centro.
   }
   else if(kind==='torch'){frame=frame[Math.floor(t*9+o.x)%4];h=k*1.22;effect=.8}
   else if(kind==='gib'){frame=frame[o.frame];h=k*o.size}
   else if(kind==='barrel')h=k*game.bodyHeight(o);
   else if(kind==='relic'){h=k*.56;y-=(.33+.08*Math.sin(t*3))*k;effect=1}
   else {h=k*.3;y-=(.035+.024*Math.sin(t*4))*k}
   w=h*frame.width/frame.height;
   if(h<1||x+w/2<0||x-w/2>W||y-h>H||y<0)continue;
   let left=Math.max(0,Math.floor(x-w/2)),right=Math.min(W,Math.ceil(x+w/2));
   while(left<right&&z[left]<dist)left++;
   while(right>left&&z[right-1]<dist)right--;
   if(right<=left)continue;
   const top=Math.round(y-h),u=Math.round(x-w/2);
   let clip=left>u+1||right<u+w-1;
   for(let i=left;!clip&&i<right;i++)if(z[i]<dist)clip=true;
   if(clip){
     g.save();g.beginPath();
     for(let i=left;i<right;){
       while(i<right&&z[i]<dist)i++;
       const start=i;
       while(i<right&&z[i]>=dist)i++;
       if(i>start)g.rect(start,0,i-start,H);
     }
     g.clip();
   }
   if(!o.z&&(!effect||kind==='torch'||kind==='relic'))shadow(x,mid+(eye-.005)*k,w*.83);
   if(kind==='corpse')g.globalAlpha=Math.min(1,o.life*4.7);
   if(o.ghost>0)g.globalAlpha=.29+.12*Math.sin(t*14);
   g.drawImage(frame,u,top,Math.ceil(w),Math.ceil(h));g.globalAlpha=1;
   if(o.frozen>0){
     aura(x,y-h*.41,h*1.4,.59,cyan);
     for(let i=0;i<12;i++){
       const sx=x+w*.34*Math.sin(i*13.3),sy=y-h*(.18+.37*(i%3));
       g.fillStyle=i%2?'#75d6ffcb':'#d5ffffbd';
       g.beginPath();g.moveTo(sx,sy);g.lineTo(sx-.04*w,sy-.24*h);
       g.lineTo(sx+.06*w,sy-.1*h);g.fill()
     }
   }
   if(o.flash>0){g.globalCompositeOperation='lighter';g.globalAlpha=.8;g.drawImage(frame,u,top,Math.ceil(w),Math.ceil(h));g.globalAlpha=1;g.globalCompositeOperation='source-over'}
   if(o.burn>0){
     for(let j=0;j<5;j++){
       const dy=(t*1.9+j*.27)%1;
       g.globalAlpha=1-dy*.7;
       g.drawImage(ball,x+w*(Math.sin(j*6.9+3)*.29-.09),y-h*(.21+dy*.67),w*.17,h*(.32-.19*dy))
     }
     g.globalAlpha=1;
   }
   if(o.frozen<=0&&(o.wind>0||o.dash>0)){
     const light=kind==='crawler'||kind==='brood'||kind==='shaman'?acid:kind==='witch'||kind==='eye'||o.summoning?violet:kind==='reaper'||kind==='leviathan'?cyan:glow;
     aura(x,y-h*.51,Math.min(H*2,w*(1.13+.15*Math.cos(t*24))),.57,light);
   }
   // Livre a área da barra de vida quando a criatura chega muito perto.
   const markerFloor=Math.abs(x-C)<H*.24?H*.165:14;
   if(o.maxHp&&o.rival&&o.anger>0&&!game.vulnerable(o)&&!game.execution){
     const s=clamp(Math.ceil(h*.012),1,3),cx=Math.round(x),cy=Math.round(Math.max(markerFloor,y-h-7+2*Math.sin(t*10)));
     for(const edge of [1,0]){
       g.fillStyle=edge?'#420818':'#ff7752';
       for(const d of [-1,1])for(let j=-3;j<=3;j++){
         g.fillRect(cx+j*s-edge,cy+d*j*s-edge,2*s+edge*2,2*s+edge*2);
       }
     }
   }
   if(o.maxHp&&game.vulnerable(o)&&!game.execution&&y-h*.94>markerFloor){
     const s=clamp(Math.ceil(h*.014),1,4),cy=Math.round(y-h*.94-3+Math.sin(t*8)*3);
     for(const edge of [1,0]){
       g.fillStyle=edge?'#390911':'#ffda68';
       for(let j=-4;j<=4;j++){
         g.fillRect(Math.round(x)+s*j-edge,cy-s*Math.abs(j)-edge,s+edge*2,2*s+edge*2);
       }
     }
   }
   if(kind==='knight'&&o.stun>0){
     for(let j=0;j<3;j++){
       const a=t*7+j*PI*2/3;
       const cx=Math.round(x+Math.cos(a)*w*.21),cy=Math.round(y-h*.96+Math.sin(a)*h*.052);
       const s=Math.max(1,Math.round(h*.012));
       g.fillStyle='#ffed77';g.fillRect(cx-2*s,cy,5*s,s);g.fillRect(cx,cy-2*s,s,5*s)
     }
   }
   if(clip)g.restore();
   if(effect&&z[idx]>dist)aura(x,y-h*(kind==='torch'?.8:.52),h*(kind==='torch'?1.28:2.7),Math.min(.84,effect),kind==='orb'?violet:kind==='venom'?acid:glow);
 }
}
function projectAttack(game){
 const p=game.player;
 if(!game.recoil||game.swap>0)return;
 const r=game.recoil;
 if(p.weapon===6&&r>.34){
   const f=(1-r)*1.53;
   for(let j=0;j<94;j++){
     const s=1+j%4,off=(j%17-8)/8;
     g.fillStyle=['#8cf9ff','#c5ecff','#47b5f7','#ffffff'][j%4];
     g.fillRect(C+(Math.sin(j*21.9)*.12+off*.136)*H*f,H*(.674-f*.171)+Math.sin(j*1.2)*f*H*.115,s,s*1.6)
   }
   aura(C,H*.6,H*.56,r*.52,cyan)
 }else if(p.weapon===2&&r>.46){
   const beam=(color,width)=>{
     g.beginPath();g.strokeStyle=color;g.lineWidth=width;
     g.moveTo(C,H*.69);g.lineTo(C,H>>1);g.stroke()
   };
   aura(C,H>>1,H*.24,r*.8,cyan);
   beam('#148dc480',12*r);beam('#33fff9',5*r);beam('#ffffff',2*r);
 }else if(p.weapon===4){
   const length=Math.min(1,z[C]/4);
   for(let j=0;j<34;j++){
     const f=(j*.275+game.time*3.9)%1;
     const x=C+Math.sin(j*8.53)*f*H*.144*length;
     const y=H*.674-f*H*.181+Math.sin(j*3+game.time*17)*H*.049*f;
     const size=(.075+.06*Math.cos(j*2.7))*H*(.61+.46*f);
     g.globalAlpha=(1-f*.68)*(.46+r*.54);
     g.drawImage(ball,x-size/2,y-size/2,size,size)
   }
   g.globalAlpha=1;aura(C,H*.621,H*.43,.51)
 }
}
function draw(game){
 checkScene();
 const p=game.player,t=game.time,flash=game.recoil>.62?.2:0;
 const act=game.execution;
 const burst=Math.sin(PI*p.dash/.18);
 // Ajuste o enquadramento da execução à altura do alvo, inclusive no chão.
 const focus=act?clamp(Math.min(act.progress,1-act.progress)*5):0;
 const target=act?.target;
 const d=target?Math.hypot(target.x-p.x,target.y-p.y):1;
 const focal=F*(1-burst*.14-p.crouch*.054-focus*clamp(1-d,.0,.45));
 const targetEye=target?clamp(game.bodyBase(target)+game.bodyHeight(target)*.56,.29,.92):.64;
 eye=game.eyeHeight+(targetEye-game.eyeHeight)*focus;
 const sway=Math.sin(game.walk)*p.moving*.012+(Math.random()-.5)*game.shake*.025;
 const mid=Math.round((H>>1)+focal*game.viewTilt+H*sway);
 scenery(game,mid,focal,flash);dangerZones(game,mid,focal);objects(game,mid,focal);drawLinks(game,mid,focal);
 vignette(.42+burst*.4);
 if(act){
   drawFinisher(g,W,H,act.progress,act.style,act.target.kind);return
 }
 if(p.dash||p.slide){
   g.save();g.translate(C,H>>1);
   for(let j=0;j<40;j++){
     const angle=j*2.4;
     if(!p.dash&&Math.sin(angle)<.41)continue;
     const u=Math.cos(angle)*W,v=Math.sin(angle)*H,d=.34+((t*2+j*.17)%.22);
     g.strokeStyle=j%3?'#ffcb843c':'#ffeedb82';g.lineWidth=j%3?1:2;
     g.beginPath();g.moveTo(u*d,v*d);g.lineTo(u*(d+.15),v*(d+.15));g.stroke()
   }
   g.restore()
 }
 projectAttack(game);
 drawWeapon(g,C,H+3+(game.swap*.84+.1*burst+p.crouch*.065)*H,Math.min(H*.47,W*.65),p.weapon,game.recoil,game.walk*.1+t*.5,p.moving,game.serial);
 if(game.red>0||game.gold>0){
   const v=g.createRadialGradient(C,H*.5,0,C,H*.5,W*.56);
   v.addColorStop(0,'#55000000');v.addColorStop(1,game.red>0?'#e50005':'#ffa900');
   g.fillStyle=v;g.globalAlpha=Math.min(.86,game.red+game.gold);g.fillRect(0,0,W,H);g.globalAlpha=1;
 }
 const hit=game.hit>0;
 const y=H>>1;
 for(const pad of [1,0]){
   g.fillStyle=pad?'#1b050a':hit?'#ff532c':'#fffce7';
   for(const d of [-1,1]){
     g.fillRect(C+d*6-2-pad,y-pad,5+2*pad,1+2*pad);
     g.fillRect(C-pad,y+d*6-2-pad,1+2*pad,5+2*pad);
   }
   g.fillRect(C-pad,y-pad,1+2*pad,1+2*pad);
 }
 if(game.red>.01&&game.sourceAngle!=null){
   g.save();g.translate(C,y);g.rotate(game.sourceAngle-p.a);
   g.globalAlpha=Math.min(1,game.red*3);
   g.fillStyle='#fa3019';g.strokeStyle='#490617';g.lineWidth=1.5;
   g.beginPath();g.moveTo(-10,-32);g.lineTo(0,-38);g.lineTo(10,-32);g.lineTo(0,-46);g.closePath();
   g.fill();g.stroke();g.restore();
 }
 radar(game);
}
function radar(game,canvas){
 const {player:p,map,enemies}=game;
 const big=!!canvas;
 const ctx=big?canvas.getContext('2d'):g;
 const s=big?12:Math.max(2,Math.floor(Math.min(H*.009,W*.006)));
 const w=map[0].length*s,h=map.length*s;
 const x=big?0:Math.floor(W*.02),y=big?0:Math.floor(Math.max(.114*H,58*H/innerHeight));
 if(big){canvas.width=w;canvas.height=h}
 ctx.fillStyle=big?'#241a20':'#130b17ad';ctx.fillRect(x-2,y-2,w+4,h+4);
 const wall=big?'#866d66':'#8b7473';
 function block(col,row,color){
   ctx.fillStyle=color;
   ctx.fillRect(x+col*s,y+row*s,s,s);
 }
 map.forEach((row,i)=>row.forEach((stone,j)=>{
   if(stone)block(j,i,stone===5?'#ff762a':wall);
   else if(big&&(i+j)%2===0)block(j,i,'#291e24')
 }));
 for(const secret of game.secrets){
   if(map[secret.y][secret.x])for(const cell of secret.cells)block(cell.x,cell.y,wall);
 }
 function dot(o,color,r){
   ctx.fillStyle=color;ctx.fillRect(Math.floor(x+o.x*s)-r,Math.floor(y+o.y*s)-r,2*r+1,2*r+1);
 }
 for(const o of game.items){
   if(o.kind==='relic'&&!map[o.secret.y][o.secret.x])dot(o,'#ffe578',big?5:2);
   if(big&&['health','ammo','armor'].includes(o.kind)){
     const px=x+s*o.x,py=y+s*o.y;
     ctx.fillStyle=o.kind==='health'?'#83ef97':o.kind==='armor'?'#74beff':'#ffc48d';
     if(o.kind==='health'){ctx.fillRect(px-5,py-2,10,4);ctx.fillRect(px-2,py-5,4,10)}
     if(o.kind==='armor'){ctx.fillRect(px-4,py-4,8,7);ctx.fillRect(px-2,py+3,4,2)}
     if(o.kind==='ammo'){ctx.fillRect(px-4,py-4,3,8);ctx.fillRect(px+1,py-4,3,8)}
   }
 }
 for(const o of game.devices)dot(o,o.kind==='mine'?'#ffc45d':'#cd65ff',big?4:1);
 for(const e of enemies){
   if(e.wind>0||e.rival){
     const a=big?6:3;
     ctx.strokeStyle=e.rival?'#ff422d':'#fffad6';ctx.lineWidth=1;
     ctx.strokeRect(Math.floor(x+e.x*s)-a+.5,Math.floor(y+e.y*s)-a+.5,2*a,2*a)
   }
   dot(e,big?'#ff493e':roster[e.kind].color,big?4:1)
 }
 ctx.save();ctx.translate(x+p.x*s,y+p.y*s);ctx.rotate(p.a);
 if(big)ctx.scale(2.5,2.5);
 ctx.fillStyle='#fff6cc';ctx.strokeStyle='#18090b';ctx.lineWidth=1;
 ctx.beginPath();ctx.moveTo(6,0);ctx.lineTo(-3,-3.5);ctx.lineTo(-2,0);ctx.lineTo(-3,3.5);ctx.closePath();ctx.stroke();ctx.fill();ctx.restore()
}
window.Render={menu,draw,radar};
})();
