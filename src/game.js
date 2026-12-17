(() => {
'use strict';
const levels=['A cripta','A fornalha','O trono'];
const {guns,roster,composition,think}=window.Abismo;
const rand=Math.random,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const tau=Math.PI*2;
const arenaFor=wave=>Math.floor((wave-1)/5)%levels.length;
const hover={skull:.43,leech:.43,eye:.32,witch:.19,reaper:.19};
const wallHeight=tile=>tile===2?1.84:1.71;
class Horde {
 constructor(sound,wave=1,carry=null,{layout,seed}={}){
   const level=arenaFor(wave);
   this.sfx=sound;this.wave=wave;
   this.level=level;this.name=levels[level];
   this.time=this.walk=this.recoil=this.cooldown=this.red=this.hit=this.gold=this.shake=this.swap=0;
   this.rest=0;this.messageTime=0;this.acidDelay=0;this.splashes=[];this.pools=[];
   this.combo=0;this.comboTime=0;this.execution=null;this.safeTime=0;
   this.devices=[];this.links=[];this.rings=[];this.corpses=[];this.serial=0;
   this.enemies=[];this.items=[];this.shots=[];this.bits=[];this.decals=[];
   this.seed=seed??Math.floor(rand()*4294967296);
   this.layout=layout||window.makeDungeon(this.seed,level);
   const {map,spawn,spaces,gates,items,secrets,breaches}=this.layout;
   this.map=map;this.spaces=spaces;this.gates=gates;this.secrets=secrets;
   this.breakables=[...breaches,...secrets];
   this.player={...spawn,moving:0,vx:0,vy:0,z:0,vz:0,pitch:0,jumps:0,dash:0,dashCD:0,slide:0,slideCD:0,crouch:0,
     weapon:0,hp:100,armor:0,ammo:guns.map(g=>g.initial),kills:0,score:0,bestCombo:0,executions:0,treasures:0,...carry};
   // Os suprimentos voltam a cada horda. Barreiras e tesouros pertencem à arena.
   this.items=items.filter(o=>o.kind!=='barrel'||(!o.broken&&dist(this.player,o)>1.25))
     .map(o=>({...o,origin:o}));
   for(const secret of secrets){
     if(!secret.found)this.items.push({...secret.loot,kind:'relic',secret});
   }
   this.queue=composition(wave);
   this.total=this.queue.length;
   this.cap=Math.min(15,7+Math.floor(wave*.65));
   this.intro=1.65;this.spawnIn=2.5;
   this.refreshPath();
   this.deploy(Math.min(this.cap,5+Math.floor(wave*.55)),true);
   this.sfx('wave')
 }
 get remaining(){return this.enemies.length+this.queue.length}
 get eyeHeight(){
   const p=this.player;
   return .64+p.z*.71-p.crouch*.32
 }
 get viewTilt(){return Math.tan(this.player.pitch)-this.player.z*.12}
 // Perto do horizonte, o controle só por teclado ainda alcança as aranhas.
 get aimMargin(){return .02+.15*Math.max(0,1-Math.abs(this.player.pitch)/.07)}
 bodyBase(e){
   const base=hover[e.kind];
   if(base)return base+Math.sin(this.time*3+(e.phase||0))*.09;
   if(e.kind==='demon'&&e.dash>0)return Math.sin(e.dash/.235*Math.PI)*.16;
   if(e.kind==='hound'&&e.follow>0)return Math.sin(e.follow/.26*Math.PI)*.14;
   return 0
 }
 bodyHeight(e){
   if(e.kind==='barrel')return .72;
   return roster[e.kind].height*(e.kind==='knight'&&e.stun>0?.81:1)
 }
 inHeight(e,z,margin){
   const base=(e.z||0)+this.bodyBase(e);
   return z>=0&&z>=base-margin&&z<=base+this.bodyHeight(e)+margin
 }
 aimedAt(e,depth){
   return depth>0&&this.inHeight(e,this.eyeHeight+depth*this.viewTilt,this.aimMargin)
 }
 next(){
   const {x,y,a,pitch,weapon,hp,ammo,kills,armor,score,bestCombo,executions,treasures}=this.player;
   const sameArena=arenaFor(this.wave+1)===this.level;
   return new Horde(this.sfx,this.wave+1,{
     ...(sameArena?{x,y,a,pitch}:{}),weapon,kills,score,bestCombo,executions,treasures,armor:Math.min(100,armor+10),
     hp:Math.min(100,hp+22),ammo:ammo.map((n,i)=>Math.min(guns[i].max,n+Math.ceil(guns[i].pack*.66)))
   },sameArena?{layout:this.layout,seed:this.seed}:{})
 }
 spot(origin){
   const safe=(v,d)=>dist(this.player,v)>d&&this.enemies.every(e=>dist(e,v)>.85);
   if(origin){
     const near=this.spaces.filter(v=>safe(v,2.55)&&dist(v,origin)<3&&this.clear(v,origin));
     if(near.length)return near[Math.floor(rand()*near.length)];
   }
   const gates=this.gates.filter(v=>safe(v,4.2));
   const available=gates.length?gates:this.spaces.filter(v=>safe(v,3.8));
   return available[Math.floor(rand()*available.length)]
 }
 spawn(kind,pos,initial=false){
   const {hp,speed,r}=roster[kind],w=this.wave;
   const health=Math.round(hp*(1+Math.max(0,w-4)*.042));
   this.enemies.push({...pos,kind,r,hp:health,maxHp:health,speed:speed*Math.min(1.63,1+.042*(w-1)),
    phase:rand()*4,follow:0,ghost:kind==='reaper'?1.9:0,frozen:0,retreat:0,flash:0,wind:0,stun:0,blink:2.7+rand()*2,calls:0,volley:0,dash:0,burn:0,burnTick:0,
    wake:this.time+(initial?.73+rand()*.46:.55),cd:1.25+rand()*.75});
   if(!initial)this.pulse(pos,'violet')
 }
 deploy(n,initial=false){
   while(n-->0&&this.queue.length&&this.enemies.length<this.cap){
     const kind=this.queue[0];
     // A primeira horda começa com uma linha de tiro livre.
     const {x,y}=this.layout.spawn;
     const first={demon:{x:x+4,y:y-1},skull:{x:x+7,y},crawler:{x:x+5,y:y+2}};
     const pos=this.wave===1&&this.enemies.length<3&&initial?first[kind]:this.spot();
     if(!pos)return;
     this.spawn(kind,pos,initial);this.queue.shift()
   }
 }
 addReinforcement(kind,origin){
   const pos=this.spot(origin);
   if(!pos)return;
   this.spawn(kind,pos);this.total++
 }
 pulse(pos,color){
   this.bits.push({kind:'pulse',x:pos.x,y:pos.y,color,life:.43})
 }
 say(text,duration=1.3){this.message=text;this.messageTime=duration}
 wall(x,y){return this.map[Math.floor(y)]?.[Math.floor(x)]!==0}
 move(o,dx,dy,r){
   const free=(x,y)=>!this.wall(x-r,y-r)&&!this.wall(x+r,y+r)&&!this.wall(x-r,y+r)&&!this.wall(x+r,y-r);
   if(free(o.x+dx,o.y))o.x+=dx;
   if(free(o.x,o.y+dy))o.y+=dy;
 }
 clear(a,b,r=0,impact=null){
   const dx=b.x-a.x,dy=b.y-a.y;
   // Testa cada célula atravessada pelo disparo, inclusive nos cantos.
   if(!r){
     let x=Math.floor(a.x),y=Math.floor(a.y);
     const ix=Math.sign(dx),iy=Math.sign(dy);
     const sx=dx?Math.abs(1/dx):Infinity,sy=dy?Math.abs(1/dy):Infinity;
     let tx=dx?Math.abs(x+(ix>0?1:0)-a.x)*sx:Infinity;
     let ty=dy?Math.abs(y+(iy>0?1:0)-a.y)*sy:Infinity;
     // Uma bala que termina o passo exatamente na face deve colidir já neste quadro.
     while(Math.min(tx,ty)<(impact?1+1e-10:1)){
       if(impact)impact.t=Math.min(1,tx,ty);
       if(Math.abs(tx-ty)<1e-10){
         if(this.map[y]?.[x+ix]!==0||this.map[y+iy]?.[x]!==0)return false;
         x+=ix;y+=iy;tx+=sx;ty+=sy;
       }else if(tx<ty){x+=ix;tx+=sx}
       else{y+=iy;ty+=sy}
       if(this.map[y]?.[x]!==0){
         if(impact)Object.assign(impact,{x,y});
         return false
       }
     }
     return true
   }
   const steps=Math.ceil(dist(a,b)*9);
   for(let i=1;i<steps;i++){
     const x=a.x+dx*i/steps,y=a.y+dy*i/steps;
     if(this.wall(x,y)||r&&(this.wall(x+r,y+r)||this.wall(x-r,y+r)||this.wall(x+r,y-r)||this.wall(x-r,y-r)))return false;
   }
   return true;
 }
 // A mesma busca em largura orienta a horda inteira até a posição do jogador.
 refreshPath(){
   const px=this.player.x|0,py=this.player.y|0;
   if(this.cellX===px&&this.cellY===py)return;
   this.cellX=px;this.cellY=py;
   const q=[[px,py]];
   this.field=this.map.map(row=>row.map(()=>Infinity));this.field[py][px]=0;
   for(let i=0;i<q.length;i++){
     const [x,y]=q[i];
     for(const [xx,yy] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){
       if(!this.map[yy][xx]&&this.field[yy][xx]===Infinity){
         this.field[yy][xx]=this.field[y][x]+1;q.push([xx,yy])
       }
     }
   }
 }
 swapGun(type){
   const p=this.player;
   if(!guns[type]||p.weapon===type)return;
   if(!p.ammo[type]){this.say('Sem munição');this.sfx('empty');return}
   this.swap=.36;p.weapon=type;this.recoil=0;
   this.cooldown=Math.max(this.cooldown,.21);this.sfx('switch');
 }
 cycle(dir=1){
   const p=this.player;
   for(let j=1;j<guns.length;j++){
     const i=(p.weapon+dir*j+guns.length)%guns.length;
     if(p.ammo[i]>0){this.swapGun(i);break}
   }
 }
 trace(o,a,range){
   const dx=Math.cos(a),dy=Math.sin(a);
   let prev={x:o.x,y:o.y};
   for(let i=1;i<=Math.ceil(range*10);i++){
     const d=Math.min(range,i*.1),next={x:o.x+d*dx,y:o.y+d*dy};
     if(this.wall(next.x,next.y)||!this.clear(prev,next))break;
     prev=next;
   }
   return prev;
 }
 // Recorta o segmento no chão antes de testar a primeira parede. Um tiro
 // acima da borda da parede sai pelo céu, sem atingir a alvenaria.
 shotTrace(origin,dx,dy,dz){
   const floor=dz<0&&origin.z+dz<=0;
   let t=floor?-origin.z/dz:1;
   const impact={};
   const blocked=!this.clear(origin,{x:origin.x+dx*t,y:origin.y+dy*t},0,impact);
   if(blocked)t*=impact.t;
   const z=floor&&!blocked?0:origin.z+dz*t;
   const sky=blocked&&z>wallHeight(this.map[impact.y]?.[impact.x]);
   // Mantém o efeito na face visível e o centro da explosão fora da parede.
   if(blocked)t=Math.max(0,t-.002/Math.hypot(dx,dy));
   return {x:origin.x+dx*t,y:origin.y+dy*t,z,sky,stopped:blocked||floor,
     wall:blocked&&!sky&&impact.x!=null?impact:null}
 }
 aimPoint(range){
   const p=this.player;
   return this.shotTrace({x:p.x,y:p.y,z:this.eyeHeight},Math.cos(p.a)*range,Math.sin(p.a)*range,this.viewTilt*range)
 }
 hitWall(amount,range=40){
   const point=this.aimPoint(range);
   if(point.stopped&&!point.sky)this.burst(point,false,6);
   if(point.wall)this.breakWall(point.wall.x,point.wall.y,amount);
   return point
 }
 launch(kind,speed,size){
   const p=this.player;
   this.shots.push({kind,x:p.x,y:p.y,z:this.eyeHeight,size,margin:this.aimMargin,
     vx:Math.cos(p.a)*speed,vy:Math.sin(p.a)*speed,vz:this.viewTilt*speed});
 }
 breakWall(x,y,n){
   const tile=this.map[y]?.[x];
   if(tile!==5&&tile!==6)return;
   const wall=this.breakables.find(o=>o.x===x&&o.y===y);
   wall.hp=(wall.hp??75)-n;
   if(wall.hp>0){this.say('Parede frágil • '+Math.ceil(wall.hp/75*100)+'%',.45);return}
   this.map[y][x]=0;this.cellX=null;this.refreshPath();
   this.sfx('rubble');this.shake=1.15;
   this.say(tile===6?'Câmara secreta aberta':'Atalho aberto');
   this.burst({x:x+.5,y:y+.5},false,42);
   for(let i=0;i<24;i++){
     this.bits.push({kind:'stone',x:x+rand(),y:y+rand(),z:rand()*1.56,vx:rand()*4-2,vy:rand()*4-2,
       vz:rand()*3,size:.03+rand()*.11,life:1+rand(),color:['#c58762','#784546','#57303d'][i%3]});
   }
 }
 blastWalls(center,radius){
   // A explosão precisa alcançar uma face exposta. Não atravessa alvenaria.
   const targets=this.breakables.filter(({x,y})=>{
     if(!this.map[y][x])return false;
     const edge=(u,i)=>u<i?i-.001:u>i+1?i+1.001:u;
     const point={x:edge(center.x,x),y:edge(center.y,y)};
     return dist(center,point)<radius&&this.clear(center,point);
   });
   for(const {x,y} of targets)this.breakWall(x,y,100);
 }
 link(a,b,style,life=.21){
   const copy=obj=>({x:obj.x,y:obj.y,z:obj===this.player?this.eyeHeight:
     obj.z??(this.bodyBase(obj)+(roster[obj.kind]?.height||1.22)*.56)});
   this.links.push({a:copy(a),b:copy(b),style,life,duration:life,fromPlayer:a===this.player,toPlayer:b===this.player});
 }
 ring(o,style,radius){
   this.rings.push({x:o.x,y:o.y,style,radius,life:.48})
 }
 specials(type,targets){
   const p=this.player;
   const aim=targets.find(t=>Math.abs(t.offset)<t.radius+t.depth*(type===5?.085:.031));
   const victim=aim?.e;
   if(type===5){
     let from=p,next=victim;
     const struck=new Set();
     if(!next)this.link(p,this.hitWall(48,15),'tesla');
     while(next&&struck.size<4){
       struck.add(next);
       this.link(from,next,'tesla',.25);
       this.damage(next,97-(struck.size-1)*13,'tesla');
       this.hit=.14;
       from=next;
       next=this.enemies.filter(o=>!struck.has(o)&&dist(from,o)<4.5&&this.clear(from,o))
         .sort((a,b)=>dist(from,a)-dist(from,b))[0];
     }
   }else if(type===6){
     if(!victim)this.hitWall(42,6.2);
     for(const {e,depth,offset,radius} of targets){
       if(e.hp<=0||depth>6.2||Math.abs(offset)>radius+depth*.34)continue;
       this.hit=.14;
       const brittle=e.frozen>0;
       this.damage(e,brittle?136:43,'cryo');
       if(e.hp>0&&!brittle&&e.kind!=='barrel'){
         e.burn=0;e.ghost=0;e.frozen=roster[e.kind].boss?.37:2.15;
         this.ring(e,'ice',.72)
       }
     }
   }else if(type===7){
     this.serial++;
     if(victim){
       const hp=victim.hp;
       this.damage(victim,Math.abs(aim.offset)<.139?61:31,'twins');
       if(victim.hp<hp)this.hit=.14;
     }else this.hitWall(30);
   }else if(type===8){
     this.hitWall(25,1.67);
     for(const {e,depth,offset,radius} of targets){
       if(e.hp<=0||depth>1.67||Math.abs(offset)>radius+.42)continue;
       const hp=e.hp;this.damage(e,39,'saw');
       if(e.hp===hp)continue;
       if(e.hp>0&&['demon','hound','leech','shaman','witch'].includes(e.kind))e.stun=.14;
       this.burst(e,false,6);this.shake=.81;this.hit=.1;
     }
   }else if(type===9){
     this.launch('bolt',17,.15);
   }else if(type===10||type===11){
     const mine=type===10;
     const range=mine?3.35:Math.min(7.6,aim?.depth||6.5);
     const point=mine?this.trace(p,p.a,range):this.aimPoint(range);
     if(!mine&&(point.sky||point.z>1.84))return;
     this.devices.push({x:point.x,y:point.y,kind:mine?'mine':'vortex',fromX:p.x,fromY:p.y,age:0,
       duration:mine?22:2.38,z:mine?0:Math.max(.3,point.z),armed:false});
   }
 }
 devicesTick(dt){
   this.links=this.links.filter(o=>(o.life-=dt)>0);
   this.rings=this.rings.filter(o=>(o.life-=dt)>0);
   this.corpses=this.corpses.filter(o=>(o.life-=dt)>0);
   this.devices=this.devices.filter(o=>{
     o.age+=dt;
     if(o.kind==='mine'){
       if(o.age<.54)return true;
       if(!o.armed){o.armed=true;this.sfx('arm')}
       if(this.enemies.some(e=>dist(o,e)<1.34&&this.clear(o,e))){
         this.explode(o,true);return false
       }
       return o.age<o.duration;
     }
     if(o.age<.31)return true;
     const imploding=o.age>=o.duration;
     for(const e of this.enemies.slice()){
       const d=dist(o,e);
       if(d>4.9||!this.clear(o,e))continue;
       if(imploding){
         this.hit=.14;
         this.damage(e,Math.ceil(385*(1-d/5.4)),'void');
       }else if(d>.29){
         const pull=Math.min(d-.25,dt*(roster[e.kind].boss?.49:3.05))/d;
         this.move(e,(o.x-e.x)*pull,(o.y-e.y)*pull,e.r)
       }
     }
     if(imploding){this.blastWalls(o,3.6);this.sfx('collapse');this.ring(o,'void',4.9);this.shake=1.42}
     return !imploding
   })
 }
 fire(){
   const p=this.player,type=p.weapon,gun=guns[type];
   if(!p.ammo[type]){this.swapGun(0);this.say('Sem munição');return}
   this.sfx(gun.sfx);this.recoil=1;this.shake=gun.kick*2.4;
   this.cooldown=gun.rate;p.ammo[type]--;
   const sin=Math.sin(p.a),cos=Math.cos(p.a);
   if(type===3){
     this.launch('rocket',12,.18);return
   }
   const targets=[];
   for(const e of [...this.enemies,...this.items.filter(i=>i.kind==='barrel')]){
     const dx=e.x-p.x,dy=e.y-p.y;
     const depth=dx*cos+dy*sin,offset=dy*cos-dx*sin;
     if(depth>.01&&Math.abs(offset)<.78+depth*.52&&(type===8||this.aimedAt(e,depth))&&this.clear(p,e)){
       const radius=roster[e.kind]?.boss?.67:e.kind==='barrel'?.23:Math.max(.36,e.r*1.38);
       targets.push({e,depth,offset,radius});
     }
   }
   targets.sort((a,b)=>a.depth-b.depth);
   if(type>=5){this.specials(type,targets);return}
   const hits=new Map();
   if(type===2||type===4){
     for(const {e,depth,offset,radius} of targets){
       if(type===2&&Math.abs(offset)<radius+.06+depth*.022)hits.set(e,131);
       if(type===4&&depth<4.25&&Math.abs(offset)<radius+depth*.44){
         hits.set(e,16);e.burn=1.4
       }
     }
   }else{
     const auto=type===1;
     for(let i=0;i<(auto?1:11);i++){
       const spread=auto?(rand()-.5)*.027:(i-5)*.021;
       const hit=targets.find(({offset,depth,radius})=>Math.abs(offset-spread*depth)<radius+depth*(auto?.039:.021));
       if(hit)hits.set(hit.e,(hits.get(hit.e)||0)+(auto?25:15));
     }
   }
   for(const [e,amount] of hits){
     const hp=e.hp;
     if(hp>0)this.damage(e,amount,gun.sfx);
     if(e.hp<hp)this.hit=.14
   }
   if(!hits.size||type===2)this.hitWall([90,19,120,0,10][type],type===4?4.25:40);
 }
 explode(center,rocket=false){
   this.sfx('explosion');this.burst(center,false,65);this.shake=1.5;
   this.bits.push({kind:'blast',x:center.x,y:center.y,z:Math.max(.01,(center.z||0)-.48),life:.34});
   const radius=rocket?3.65:3.3;
   for(const obj of [...this.items.filter(i=>i.kind==='barrel'),...this.enemies,this.player]){
     const d=dist(center,obj);
     if(d>radius||!this.clear(center,obj)||obj.hp<=0)continue;
     if(obj===this.player)this.hurt(Math.ceil(34*(1-d/radius)),center);
     else{
       if(rocket)this.hit=.14;
       this.damage(obj,Math.ceil((rocket?345:285)*(1-d/radius)),'blast')
     }
   }
   this.blastWalls(center,radius*.79);
 }
 friendly(attacker,victim,amount){
   if(!attacker||attacker===victim||victim.hp<=0)return;
   this.damage(victim,Math.ceil(amount*1.65),'infight');
   if(victim.hp<=0||attacker.hp<=0||roster[victim.kind].boss)return;
   if(victim.rival!==attacker){
     victim.rival=attacker;victim.lostSight=0;
     this.sfx('rage');this.ring(victim,'quake',.64);
   }
   victim.anger=5.5;
 }
 projectiles(dt){
   const p=this.player;
   this.shots=this.shots.filter(o=>{
     const x=o.x,y=o.y;
     if(o.kind==='bolt'||o.kind==='rocket'){
       o.z??=.64;
       const point=this.shotTrace(o,dt*o.vx,dt*o.vy,dt*(o.vz||0));
       if(point.sky)return false;
       o.x=point.x;o.y=point.y;o.z=point.z;
       if(point.stopped){
         if(o.kind==='rocket')this.explode(o,true);
         else{
           this.burst(o,false,4);
           if(point.wall)this.breakWall(point.wall.x,point.wall.y,80);
         }
         return false
       }
     }else{
       o.x+=dt*o.vx;o.y+=dt*o.vy;
     }
     if(o.kind==='bolt'){
       const target=this.enemies.find(e=>dist(e,o)<e.r+.16&&this.inHeight(e,o.z,o.margin??.17)&&this.clear(o,e));
       if(target){
         const was=target.hp;
         this.damage(target,142,'crossbow');
         if(was>target.hp&&p.hp>0){
           this.hit=.18;this.sfx('drain');this.link(target,p,'drain',.41);
           const gain=Math.min(9,100-p.hp);
           if(gain>0){p.hp+=gain;this.say('Vida +'+gain,.65)}
         }
         return false
       }
       return true
     }
     if(o.kind==='rocket'){
       const hit=(e,r)=>dist(o,e)<r&&this.inHeight(e,o.z,o.margin??.17)&&this.clear(o,e);
       if(this.enemies.some(e=>hit(e,e.r+.15))||this.items.some(i=>i.kind==='barrel'&&hit(i,.32))){
         this.explode(o,true);return false
       }
     }else{
       const stopped=this.wall(o.x,o.y)||!this.clear({x,y},o);
       const hitPlayer=!stopped&&p.dash<=0&&p.slide<=0&&p.z<.58&&dist(p,o)<.29&&this.clear(o,p);
       const ally=!stopped&&!hitPlayer&&o.owner&&this.enemies.find(e=>
         e!==o.owner&&dist(e,o)<e.r+o.size*.45&&this.clear(o,e));
       if(stopped||hitPlayer||ally){
         if(o.kind==='venom')this.pools.push({owner:o.owner,x,y,kind:'pool',size:1.64,life:2.75});
         this.burst({x,y},false,14);
         if(hitPlayer)this.hurt(o.power,{x:o.x-o.vx,y:o.y-o.vy});
         if(ally)this.friendly(o.owner,ally,o.power);
         return false
       }
     }
     return true
   })
 }
 stain(x,y,size){
   if(this.wall(x,y))return;
   this.decals.push({x,y,size,kind:'stain',color:['#640714','#8c0914','#470415','#3b0812'][rand()*4|0]});
   if(this.decals.length>330)this.decals.shift()
 }
 burst(o,bloody,count,gibs=0){
   const base=o.z??(o.kind==='boss'?.94:o.kind==='skull'?.82:.64);
   const colors=bloody?['#cb060e','#ff2c1b','#800415','#550512']:['#fff7aa','#ffd422','#fe5a0e','#ff901d'];
   for(let i=0;i<count+gibs;i++){
     const angle=rand()*tau,v=.45+rand()*3.2,gib=i<gibs;
     this.bits.push({kind:gib?'gib':bloody?'blood':'spark',x:o.x,y:o.y,z:base+(rand()-.5)*.34,frame:rand()*4|0,
       vx:Math.cos(angle)*v,vy:Math.sin(angle)*v,vz:rand()*4.2-.8,
       size:gib?.08+rand()*.16:.011+rand()*.041,life:gib?2.8:bloody?1:.12+rand()*.25,color:colors[i%4]});
   }
   if(this.bits.length>440)this.bits.splice(0,this.bits.length-440)
 }
 damage(e,n,source=''){
   if(e.hp<=0)return;
   if(e.ghost>0&&['machine','twins','shotgun','crossbow','saw'].includes(source)){
     this.ring(e,'phase',.65);return
   }
   if(e.frozen>0){
     this.sfx('shatter');this.ring(e,'ice',1.4);e.frozen=0;
     n=Math.ceil(n*1.65);
   }
   if(e.kind==='knight'&&e.stun<=0&&e.wind<=0&&e.dash<=0&&['machine','shotgun','twins'].includes(source)){
     n=Math.ceil(n*.37);this.burst(e,false,7);
   }
   e.hp-=n;e.flash=source==='burn'?.025:.075;e.wake=0;
   if(e.kind==='barrel'){
     if(e.hp<=0){
       if(e.origin)e.origin.broken=true;
       this.items=this.items.filter(i=>i!==e);this.explode(e)
     }
     return
   }
   if(e.hp>0){
     this.burst(e,true,source==='burn'?3:9);
     if(source!=='burn'&&e.kind==='demon'&&e.dash<=0&&e.wind<=0)e.stun=.06;
     return
   }
   const death=roster[e.kind].boss||e.kind==='golem'?'crush':
     ['eye','leech','shaman','witch','reaper'].includes(e.kind)?'scream':
     ['knight','crawler','brood'].includes(e.kind)?'break':'kill';
   this.sfx(death);
   this.corpses.push({kind:'corpse',sprite:e.kind,x:e.x,y:e.y,life:.34});
   if(source!=='acid'&&source!=='infight')this.reward(e,source==='execute');
   this.enemies=this.enemies.filter(a=>a!==e);
   this.burst(e,true,48,roster[e.kind].boss?38:14);
   this.stain(e.x,e.y,1.17);
   for(let i=0;i<18;i++)this.stain(e.x+rand()*1.5-.75,e.y+rand()*1.5-.75,rand()*.64);
 }
 hurt(n,source){
   const p=this.player;
   if(p.hp<=0||p.dash>0||this.execution||this.safeTime>0)return;
   const shield=Math.min(p.armor,Math.ceil(n*.65));
   p.armor-=shield;p.hp=Math.max(0,p.hp-n+shield);
   this.red=.88;this.shake=.96;
   this.sourceAngle=source?Math.atan2(source.y-p.y,source.x-p.x):null;
   this.sfx(p.hp?'hurt':'die');
 }
 pickup(o){
   const p=this.player;
   if(o.kind==='relic'&&!o.secret.found){
     o.secret.found=true;p.treasures++;p.score+=750;
     p.hp=100;p.armor=100;
     p.ammo=p.ammo.map((n,i)=>Math.min(guns[i].max,n+guns[i].pack));
     this.say('Relíquia • Vida e armadura cheias • +750',2.2);
     this.sfx('secret');this.gold=.85;return true
   }
   if(o.kind==='health'&&p.hp<100){
     const inc=Math.min(100-p.hp,35);p.hp+=inc;this.say('Vida +'+inc)
   }else if(o.kind==='armor'&&p.armor<100){
     const inc=Math.min(100-p.armor,50);p.armor+=inc;this.say('Armadura +'+inc)
   }else if(o.kind==='ammo'&&p.ammo.some((n,i)=>n<guns[i].max)){
     p.ammo=p.ammo.map((n,i)=>Math.min(guns[i].max,n+guns[i].pack));this.say('Munição para todas as armas')
   }else return false;
   this.sfx('pickup');this.gold=.42;return true
 }
 reward(enemy,execution){
   const p=this.player;
   p.kills++;
   const before=this.combo;
   this.combo+=execution?2:1;this.comboTime=5;
   p.bestCombo=Math.max(p.bestCombo,this.combo);
   p.score+=(roster[enemy.kind].boss?1000:execution?200:100)*Math.min(this.combo,10);
   if(Math.floor(this.combo/3)>Math.floor(before/3)){
     p.armor=Math.min(100,p.armor+15);
     p.ammo=p.ammo.map((n,i)=>Math.min(guns[i].max,n+Math.ceil(guns[i].pack*.25)));
     this.sfx('combo');this.gold=.36;this.say('Combo • Armadura e munição',1);
   }
 }
 vulnerable(e){
   return e.hp>0&&!(e.ghost>0)&&(roster[e.kind].boss?e.hp<=e.maxHp*.1:e.hp<=e.maxHp*.4||e.exposed>0)
 }
 finishTarget(){
   const p=this.player;
   if(this.execution||p.hp<=0)return;
   let reach=2.15,target;
   for(const e of this.enemies){
     const d=dist(p,e);
     if(d>reach||!this.vulnerable(e))continue;
     const ahead=(e.x-p.x)*Math.cos(p.a)+(e.y-p.y)*Math.sin(p.a);
     if(ahead<d*.79||!this.clear(p,e))continue;
     target=e;reach=d;
   }
   return target;
 }
 startExecution(target){
   this.execution={target,style:this.player.executions%3,progress:0,impact:false};
   Object.assign(this.player,{dash:0,slide:0,vx:0,vy:0,moving:0,vz:0,z:0,pitch:0,jumps:0,crouch:0});
   this.intro=0;this.recoil=0;this.sfx('execute')
 }
 advanceExecution(dt){
   const p=this.player,act=this.execution,e=act.target;
   act.progress+=dt/.72;
   p.pitch=0;
   p.a=Math.atan2(e.y-p.y,e.x-p.x);
   const close=Math.min(6*dt,dist(p,e)-1.26);
   if(close>0&&!act.impact)this.move(p,Math.cos(p.a)*close,Math.sin(p.a)*close,.21);
   if(!act.impact&&act.progress>=.48){
     act.impact=true;this.sfx(act.style===1?'fist':'slash');
     this.damage(e,e.hp+1,'execute');
     this.burst(e,true,85,22);this.shake=1.6;this.gold=.46;
     const gain=Math.min(35,100-p.hp);p.hp+=gain;p.executions++;
     this.say('Execução'+(gain?' • Vida +'+gain:'')+' • Combo +2'+(this.combo%3<2?' • Armadura e munição':''),1.65);
   }
   this.corpses=this.corpses.filter(o=>(o.life-=dt)>0);
   this.particles(dt);
   if(act.progress>=1){this.execution=null;this.safeTime=.35;this.swap=.19}
 }
 movement(dt,input){
   const p=this.player;
   p.dashCD=Math.max(0,p.dashCD-dt);p.slideCD=Math.max(0,p.slideCD-dt);
   p.dash=Math.max(0,p.dash-dt);p.slide=Math.max(0,p.slide-dt);
   p.a=(p.a+(input.turn||0)*dt*2.36)%tau;
   const f=input.forward||0,s=input.strafe||0,len=Math.hypot(f,s);
   const co=Math.cos(p.a),si=Math.sin(p.a);
   const ux=len?(f*co-s*si)/len:co,uy=len?(s*co+f*si)/len:si;
   if(input.dash&&!p.dashCD){
     p.dash=.18;p.dashCD=1.2;p.slide=0;
     p.dx=ux;p.dy=uy;this.sfx('dash');
   }else if(input.slide&&!p.slideCD&&!p.dash&&!p.z){
     p.slide=.57;p.slideCD=.93;p.dx=ux;p.dy=uy;this.sfx('slide');
   }
   if(input.jump&&p.jumps<2){
     p.slide=0;p.vz=p.jumps?4.35:4.95;
     this.sfx(p.jumps?'double':'jump');p.jumps++;
   }
   if(p.jumps){
     p.vz-=dt*17;p.z+=p.vz*dt;
     if(p.z<=0){p.z=0;p.jumps=0;p.vz=0;this.sfx('land');this.shake=.33}
   }
   p.crouch+=((p.slide?1:0)-p.crouch)*Math.min(1,dt*23);
   p.moving+=((len&&!p.z&&!p.slide?1:0)-p.moving)*Math.min(1,dt*12);
   this.walk+=dt*(input.run?14:9)*p.moving;
   const boosted=p.dash||p.slide;
   const speed=p.dash?14:p.slide?3.2+9*p.slide:!len?0:input.run?4.65:3.35;
   p.vx=speed*(boosted?p.dx:ux);p.vy=speed*(boosted?p.dy:uy);
   if(p.dash){
     const x=Math.floor(p.x+p.dx*.38),y=Math.floor(p.y+p.dy*.38);
     if(this.map[y]?.[x]===5)this.breakWall(x,y,100);
   }
   this.move(p,p.vx*dt,p.vy*dt,.21);
   let impact=null,nearest=Infinity;
   for(const e of this.enemies){
     e.exposed=Math.max(0,(e.exposed||0)-dt);
     if(p.z>.59)continue;
     const dx=e.x-p.x,dy=e.y-p.y,dd=Math.hypot(dx,dy),r=e.r+.23;
     if(p.dash&&dd<nearest&&dd<r+.48&&dx*p.dx+dy*p.dy>0&&Math.abs(dy*p.dx-dx*p.dy)<r+.12&&this.clear(p,e)){
       impact=e;nearest=dd;
     }
     if(dd<r&&dd>.001)this.move(p,-dx*(r-dd)/dd,-dy*(r-dd)/dd,.21)
   }
   if(impact){
     p.dash=0;
     if(!roster[impact.kind].boss&&!(impact.ghost>0)){
       impact.wind=impact.dash=0;impact.stun=impact.exposed=1.15;
       this.burst(impact,false,12);this.shake=.54;this.sfx('fist');
     }
   }
 }
 particles(dt){
   this.bits=this.bits.filter(b=>{
     b.life-=dt;
     if(b.life<0)return false;
     if(b.kind==='blast'||b.kind==='pulse')return true;
     if(b.z>0){
       b.x+=dt*b.vx;b.y+=dt*b.vy;b.z+=b.vz*dt;b.vz-=dt*10.6;
       if(this.wall(b.x,b.y)){
         if(b.kind!=='spark'&&b.kind!=='stone'&&b.z>0&&this.splashes.length<1800){
           const x=b.x|0,y=b.y|0,side=(b.x-b.vx*dt|0)===x?1:0;
           const dir=(side?b.vy:b.vx)<0?1:0;
           const face=(y*32+x)*4+side*2+dir;
           this.splashes.push({x,y,face,u:((side?b.x:b.y)*128)&127,z:b.z});
         }
         return false
       }
       if(b.z<=0){
         if(b.kind!=='spark'&&b.kind!=='stone')this.stain(b.x,b.y,.08+rand()*.28);
         if(b.kind!=='gib')return false;
         b.z=0;
       }
     }
     return true
   });
 }
 tick(dt,input){
   const p=this.player;
   this.time+=dt;this.intro-=dt;this.acidDelay-=dt;
   this.cooldown-=dt;this.hit-=dt;this.messageTime-=dt;
   this.shake=Math.max(0,this.shake-5*dt);this.red=Math.max(0,this.red-2.25*dt);this.gold=Math.max(0,this.gold-1.8*dt);
   this.recoil=Math.max(0,this.recoil-dt*guns[p.weapon].recover);this.swap=Math.max(0,this.swap-dt*1.65);
   if(this.execution){this.advanceExecution(dt);return 'play'}
   if(p.hp<=0)return 'dead';
   this.safeTime-=dt;
   if(this.combo>0&&(this.comboTime-=dt)<=0){this.combo=0;this.comboTime=0}
   this.movement(dt,input);
   this.refreshPath();
   this.items=this.items.filter(o=>dist(o,p)>.57||!this.clear(p,o)||!this.pickup(o));
   if(input.execute){
     const target=this.finishTarget();
     if(target){this.startExecution(target);return 'play'}
     this.say('Aproxime-se de um inimigo ferido ou use o dash',1);
   }
   if(input.fire&&this.cooldown<=0)this.fire();
   this.devicesTick(dt);
   for(const e of this.enemies.slice())think(this,e,dt);
   this.projectiles(dt);
   this.pools=this.pools.filter(pool=>{
     pool.life-=dt;
     if(p.z<.14&&p.dash<=0&&this.acidDelay<=0&&dist(pool,p)<pool.size*.47&&this.clear(pool,p)){
       this.hurt(5,pool);this.acidDelay=.55;
     }
     if(pool.owner&&(pool.nextHit??0)<=this.time){
       pool.nextHit=this.time+.55;
       for(const e of this.enemies.slice()){
         if(e!==pool.owner&&dist(pool,e)<pool.size*.47&&this.clear(pool,e))
           this.friendly(pool.owner,e,5);
       }
     }
     return pool.life>0
   });
   this.particles(dt);
   if(!p.hp)return 'dead';
   if(this.queue.length){
     this.spawnIn-=dt;
     if(this.spawnIn<=0||!this.enemies.length){
       this.deploy(3);this.spawnIn=Math.max(.94,2.35-this.wave*.08);
     }
   }else if(!this.enemies.length){
     if(!this.rest){
       this.shots=[];this.pools=[];this.devices=[];this.sfx('door');
     }
     this.rest+=dt;
     if(this.rest>=5||input.skip)return 'next'
   }
   return 'play'
 }
}
window.Horde=Horde;
})();
