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
   this.charge=this.spin=this.digest=0;this.scan=false;
   this.remains=[];this.allies=[];this.compressions=[];
   this.history=[];this.echoes=[];
   this.enemies=[];this.items=[];this.shots=[];this.bits=[];this.decals=[];
   this.seed=seed??Math.floor(rand()*4294967296);
   this.layout=layout||window.makeDungeon(this.seed,level);
   const {map,spawn,spaces,gates,items,secrets,breaches}=this.layout;
   this.map=map;this.spaces=spaces;this.gates=gates;this.secrets=secrets;
   this.breakables=[...breaches,...secrets];
   this.player={...spawn,moving:0,vx:0,vy:0,z:0,vz:0,pitch:0,jumps:0,dash:0,dashCD:0,slide:0,slideCD:0,crouch:0,
     weapon:0,hp:100,armor:0,ammo:guns.map(g=>g.initial),kills:0,score:0,bestCombo:0,executions:0,treasures:0,sin:0,...carry};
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
 floorAt(x,y){return this.layout.floors?.[Math.floor(y)]?.[Math.floor(x)]||0}
 get region(){return this.layout.zones?.[this.player.y|0]?.[this.player.x|0]??0}
 get destination(){return this.layout.destination??null}
 markRegion(id){
   this.layout.destination=id;
   this.updateRoute()
 }
 updateRoute(){
   this.route=[];
   if(this.destination===null)return;
   const {terrain,landmarks}=this.layout;
   const goal=landmarks[this.destination],px=this.player.x|0,py=this.player.y|0;
   if(dist(goal,this.player)<1.1){
     this.layout.destination=null;this.say('Chegada • '+goal.name);return
   }
   // Busca independente da IA, pois o jogador prefere as pontes mesmo
   // quando atravessar o rio em linha reta é um caminho mais curto.
   const w=this.map[0].length,src=py*w+px,end=(goal.y|0)*w+(goal.x|0);
   const prev=new Int32Array(w*this.map.length),queue=[src];prev[src]=src;
   const hazard=t=>t==='vent'||t==='lava';
   for(let i=0;i<queue.length&&!prev[end];i++){
     const k=queue[i],x=k%w,y=k/w|0;
     for(const j of [k-1,k+1,k-w,k+w]){
       const u=j%w,v=j/w|0;
       if(prev[j]||this.map[v][u])continue;
       if(hazard(terrain[v][u])&&!hazard(terrain[y][x]))continue;
       prev[j]=k;queue.push(j)
     }
   }
   if(!prev[end])return;
   for(let k=end;k!==src;k=prev[k])this.route.push({x:k%w+.5,y:(k/w|0)+.5});
   this.route.reverse()
 }
 get furnacePhase(){return this.time%3.6}
 terrainTick(){
   const p=this.player,kind=this.layout.terrain?.[p.y|0]?.[p.x|0];
   if(p.z>.13||p.dash>0||this.heatAt>this.time||this.safeTime>0)return;
   if(kind==='lava'||kind==='vent'&&this.furnacePhase>=2.6){
     this.hurt(kind==='lava'?11:14);
     this.heatAt=this.time+.55;
     this.say(kind==='lava'?'Lava • Alcance a ponte':'Vapor • Salte sobre as grelhas',.85)
   }
 }
 get eyeHeight(){
   const p=this.player;
   return this.floorAt(p.x,p.y)+.64+p.z*.71-p.crouch*.32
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
   const base=this.floorAt(e.x,e.y)+(e.z||0)+this.bodyBase(e);
   return z>=0&&z>=base-margin&&z<=base+this.bodyHeight(e)+margin
 }
 aimedAt(e,depth,shot){
   const p=shot||{x:this.player.x,y:this.player.y,z:this.eyeHeight,tilt:this.viewTilt,margin:this.aimMargin};
   const dz=depth*p.tilt;
   if(depth<=0||!this.inHeight(e,p.z+dz,p.margin))return false;
   if(!this.layout.floors)return this.clear(p,e);
   return !this.shotTrace(p,e.x-p.x,e.y-p.y,dz).stopped
 }
 next(){
   const {x,y,a,pitch,weapon,hp,ammo,kills,armor,score,bestCombo,executions,treasures,sin}=this.player;
   const sameArena=arenaFor(this.wave+1)===this.level;
   const next=new Horde(this.sfx,this.wave+1,{
     ...(sameArena?{x,y,a,pitch}:{}),weapon,kills,score,bestCombo,executions,treasures,sin,armor:Math.min(100,armor+10),
     hp:Math.min(100,hp+22),ammo:ammo.map((n,i)=>Math.min(guns[i].max,n+Math.ceil(guns[i].pack*.66)))
   },sameArena?{layout:this.layout,seed:this.seed}:{});
   if(sameArena){
     next.allies=this.allies.map(a=>({...a}));
     next.remains=this.remains.map(o=>({...o}));
     // O relógio da próxima horda começa em zero.
     const rebase=o=>({...o,time:o.time-this.time});
     next.history=this.history.map(rebase);
     next.echoes=this.echoes.map(rebase);
   }
   return next
 }
 spot(origin){
   const p=this.player,path=v=>this.field[v.y|0][v.x|0];
   const safe=(v,d)=>Number.isFinite(path(v))&&dist(p,v)>d&&this.enemies.every(e=>dist(e,v)>.85);
   if(origin){
     const near=this.spaces.filter(v=>dist(v,origin)<3&&safe(v,2.55)&&this.clear(v,origin));
     if(near.length)return near[Math.floor(rand()*near.length)];
   }
   // Um portão próximo em linha reta pode exigir uma volta por várias salas.
   const nearby=v=>path(v)>=7&&path(v)<=14&&safe(v,4.2);
   let options=this.gates.filter(nearby);
   if(options.length<3)options=this.spaces.filter(nearby);
   if(!options.length)options=this.spaces.filter(v=>safe(v,3.8));
   // Distribui pelos quatro flancos. No empate, prefere chegar sob cobertura.
   const side=v=>Math.abs(v.x-p.x)>Math.abs(v.y-p.y)?(v.x>p.x?0:2):(v.y>p.y?1:3);
   const counts=[0,0,0,0],choices=[];
   for(const e of this.enemies)counts[side(e)]++;
   let best=Infinity;
   for(const v of options){
     const score=2*counts[side(v)]+Number(this.clear(p,v));
     if(score<best){best=score;choices.length=0}
     if(score===best)choices.push(v);
   }
   return choices[Math.floor(rand()*choices.length)]
 }
 spawn(kind,pos,initial=false){
   const {hp,speed,r}=roster[kind],w=this.wave;
   const health=Math.round(hp*(1+Math.max(0,w-4)*.042));
   this.enemies.push({...pos,kind,r,hp:health,maxHp:health,speed:speed*Math.min(1.63,1+.042*(w-1)),
    phase:rand()*4,follow:0,ghost:kind==='reaper'?1.9:0,frozen:0,retreat:0,flash:0,wind:0,slope:0,stun:0,blink:2.7+rand()*2,calls:0,volley:0,dash:0,burn:0,burnTick:0,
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
   const w=this.map[0].length;
   const queue=this.pathQueue??=new Int32Array(w*this.map.length);
   this.field??=this.map.map(row=>new Float64Array(row.length));
   for(const row of this.field)row.fill(Infinity);
   this.field[py][px]=0;queue[0]=py*w+px;
   let tail=1;
   for(let i=0;i<tail;i++){
     const k=queue[i],x=k%w,y=k/w|0;
     const depth=this.field[y][x]+1;
     for(const step of [-1,1,-w,w]){
       const j=k+step,u=j%w,v=j/w|0;
       if(!this.map[v][u]&&this.field[v][u]===Infinity){
         this.field[v][u]=depth;queue[tail++]=j
       }
     }
   }
   this.updateRoute();
 }
 swapGun(type){
   const p=this.player;
   if(!guns[type]||p.weapon===type)return;
   if(!p.ammo[type]){this.say('Sem munição');this.sfx('empty');return}
   this.swap=.36;p.weapon=type;this.recoil=0;
   this.charge=this.spin=0;this.scan=false;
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
   const impact={};
   let blocked=!this.clear(origin,{x:origin.x+dx,y:origin.y+dy},0,impact);
   let t=blocked?impact.t:1,floor=false;
   // Testa cada degrau alcançado antes do primeiro impacto em parede.
   if(Math.min(origin.z,origin.z+dz*t)<=.85){
     const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)*t*8));
     for(let n=1;n<=steps;n++){
       const f=t*n/steps;
       const base=this.floorAt(origin.x+dx*f,origin.y+dy*f);
       if(origin.z+dz*f>base)continue;
       t=dz<0?Math.max(t*(n-1)/steps,(base-origin.z)/dz):f;
       floor=true;blocked=false;break
     }
   }
   const z=origin.z+dz*t;
   const sky=blocked&&z>(this.layout.heights?.[impact.y]?.[impact.x]||wallHeight(this.map[impact.y]?.[impact.x]));
   // Mantém o efeito na face visível e o centro da explosão fora da parede.
   if(blocked)t=Math.max(0,t-.002/Math.hypot(dx,dy));
   return {x:origin.x+dx*t,y:origin.y+dy*t,z,sky,stopped:blocked||floor,
     wall:blocked&&!sky&&impact.x!=null?impact:null}
 }
 aimPoint(range,p){
   return this.shotTrace(p,Math.cos(p.a)*range,Math.sin(p.a)*range,p.tilt*range)
 }
 hitWall(amount,range,p){
   const point=this.aimPoint(range,p);
   if(point.stopped&&!point.sky)this.burst(point,false,6);
   if(point.wall)this.breakWall(point.wall.x,point.wall.y,amount);
   return point
 }
 launch(kind,speed,size,p,extra){
   this.shots.push({kind,x:p.x,y:p.y,z:p.z,size,margin:p.margin,
     vx:Math.cos(p.a)*speed,vy:Math.sin(p.a)*speed,vz:p.tilt*speed,...extra});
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
     obj.z??(this.floorAt(obj.x,obj.y)+this.bodyBase(obj)+(roster[obj.kind]?.height||1.22)*.56)});
   this.links.push({a:copy(a),b:copy(b),style,life,duration:life,fromPlayer:a===this.player||!!a.hand,toPlayer:b===this.player});
 }
 ring(o,style,radius){
   this.rings.push({x:o.x,y:o.y,style,radius,life:.48})
 }
 specials(type,targets,p){
   const aim=targets.find(t=>Math.abs(t.offset)<t.radius+t.depth*(type===5?.085:.031));
   const victim=aim?.e;
   if(type===5){
     let from=p,next=victim;
     const struck=new Set();
     if(!next)this.link(p,this.hitWall(48,15,p),'tesla');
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
     if(!victim)this.hitWall(42,6.2,p);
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
     }else this.hitWall(30,40,p);
   }else if(type===8){
     this.hitWall(25,1.67,p);
     for(const {e,depth,offset,radius} of targets){
       if(e.hp<=0||depth>1.67||Math.abs(offset)>radius+.42)continue;
       const hp=e.hp;this.damage(e,39,'saw');
       if(e.hp===hp)continue;
       if(e.hp>0&&['demon','hound','leech','shaman','witch'].includes(e.kind))e.stun=.14;
       this.burst(e,false,6);this.shake=.81;this.hit=.1;
     }
   }else if(type===9){
     this.launch('bolt',17,.15,p);
   }else if(type===10||type===11){
     const mine=type===10;
     const range=mine?3.35:Math.min(7.6,aim?.depth||6.5);
     const point=mine?this.trace(p,p.a,range):this.aimPoint(range,p);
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
 trigger(dt,input){
   const type=this.player.weapon;
   this.scan=type===14&&!!input.alt;
   if(type===1&&input.alt){
     if(!this.spin)this.sfx('saw');
     this.spin=Math.min(1,this.spin+dt*1.8)
   }else this.spin=Math.max(0,this.spin-dt*1.35);
   if(type===2||type===12){
     if(input.alt){
       if(!this.charge)this.sfx('tesla');
       this.charge=Math.min(1,this.charge+dt*(type===12?1.45:1));
       return
     }
     if(this.charge){
       if(this.cooldown<=0)this.fire(this.charge);
       this.charge=0;return
     }
   }
   const alt=input.alt&&(type===0||type===13);
   if((input.fire||alt)&&this.cooldown<=0)this.fire(alt?1:0)
 }
 fire(alt=0){
   const p=this.player,type=p.weapon,gun=guns[type];
   if(!p.ammo[type]){this.swapGun(0);this.say('Sem munição');return}
   const cost=type===13&&alt?4:1;
   const deny=message=>{this.say(message,.85);this.sfx('empty');this.cooldown=.39};
   if(p.ammo[type]<cost)return deny('Precisa de 4 cartuchos');
   if(type===17&&p.hp<=7)return deny('Vida insuficiente');
   if(type===25&&!this.history.length)return deny('Nenhum disparo nos últimos 5 s');
   // Guarda a origem real, inclusive altura da mira, carga e dispersão.
   // Um eco nunca volta ao histórico e não altera a arma que está na mão.
   const shot={time:this.time,x:p.x,y:p.y,a:p.a,z:this.eyeHeight,tilt:this.viewTilt,
     margin:this.aimMargin,weapon:type,alt,sin:p.sin,hand:true};
   if(type===1)shot.spread=(rand()-.5)*.027;
   if(type===16||type===18){
     const body=this.remains.filter(b=>dist(p,b)<7&&this.clear(p,b))
       .sort((a,b)=>dist(p,a)-dist(p,b))[0];
     if(!body&&type===18)return deny('Aproxime-se de um cadáver');
     if(body){
       this.remains.splice(this.remains.indexOf(body),1);
       shot.body={x:body.x,y:body.y,sprite:body.sprite};
       if(type===16){
         this.digest=1;this.link(body,p,'drain',.4);
         p.hp=Math.min(100,p.hp+12);this.say('Cadáver devorado',.8)
       }
     }
   }
   if(type===17){p.hp-=7;p.sin=0;this.red=Math.max(.24,this.red)}
   if(type===0&&alt)this.sfx('flame');
   shot.sound=type===13&&alt?'quad':gun.sfx;
   this.sfx(shot.sound);this.recoil=1;this.shake=gun.kick*2.4;
   this.cooldown=gun.rate;p.ammo[type]-=cost;
   if(type===1)this.cooldown-=.052*this.spin;
   if(type===13&&alt){
     this.cooldown=1.1;this.shake=1.45;
     for(let i=0;i<10;i++)this.move(p,-Math.cos(p.a)*.12,-Math.sin(p.a)*.12,.21);
     this.refreshPath()
   }
   if(type===25){
     const first=this.history[0].time;
     for(const record of this.history)this.echoes.push({...record,time:this.time+(record.time-first)*.5});
     this.say('Retrocesso • '+this.history.length+' disparos',1.2);return
   }
   this.history.push({...shot,hand:false});
   this.shoot(shot)
 }
 shoot(p){
   const {weapon:type,alt}=p,gun=guns[type];
   const sin=Math.sin(p.a),cos=Math.cos(p.a);
   if(type===3)return this.launch('rocket',12,.18,p);
   if(type===2&&alt)return this.launch('plasma',13,.23+.18*alt,p,{struck:new Set(),power:Math.round(111+162*alt)});
   if(type===15)return this.launch('frag',13,.21,p,{power:89});
   if(type===22)return this.launch('disc',12,.41,p,{power:85,bounces:5,struck:new Set(),life:3.9});
   if(type===18)return this.raise(p.body);
   const targets=[];
   for(const e of [...this.enemies,...this.items.filter(i=>i.kind==='barrel')]){
     const dx=e.x-p.x,dy=e.y-p.y;
     const depth=dx*cos+dy*sin,offset=dy*cos-dx*sin;
     if(depth>.01&&Math.abs(offset)<.78+depth*.52&&
       (type===8||type===24?this.clear(p,e):this.aimedAt(e,depth,p))){
       const radius=roster[e.kind]?.boss?.67:e.kind==='barrel'?.23:Math.max(.36,e.r*1.38);
       targets.push({e,depth,offset,radius});
     }
   }
   targets.sort((a,b)=>a.depth-b.depth);
   if(type>=5&&type<12)return this.specials(type,targets,p);
   if(type>=12&&type!==13)return this.cursedShot(p,targets);
   const hits=new Map();
   if(type===2||type===4){
     for(const {e,depth,offset,radius} of targets){
       if(type===2&&Math.abs(offset)<radius+.06+depth*.022)hits.set(e,131);
       if(type===4&&depth<4.25&&Math.abs(offset)<radius+depth*.44){
         hits.set(e,16);e.burn=1.4
       }
     }
   }else{
     const auto=type===1,pellets=auto?1:type===13&&alt?44:11;
     for(let i=0;i<pellets;i++){
       const spread=auto?p.spread:(i-(pellets-1)/2)/(pellets-1)*(pellets>11?.36:.21);
       const hit=targets.find(({offset,depth,radius})=>Math.abs(offset-spread*depth)<radius+depth*(auto?.039:.021));
       if(hit){
         if(type===0&&alt)hit.e.burn=2.25;
         const damage=auto?25:type===13?12:alt?10:15;
         hits.set(hit.e,(hits.get(hit.e)||0)+damage)
       }
     }
   }
   for(const [e,amount] of hits){
     const hp=e.hp;
     if(hp>0)this.damage(e,amount,gun.sfx);
     if(e.hp<hp)this.hit=.14
   }
   if(!hits.size||type===2)this.hitWall(type===13?90:[90,19,120,0,10][type],type===4?4.25:40,p);
 }
 cursedShot(p,targets){
   const {weapon:type,alt}=p;
   const lined=targets.filter(t=>Math.abs(t.offset)<t.radius+t.depth*(type===14?.012:.028));
   const aim=lined[0];
   if(type===24){
     let count=0;
     for(const {e,depth} of targets){
       if(e.kind==='barrel'||depth>16)continue;
       count++;e.marked=.56;this.link(p,e,'laser',.32)
     }
     if(p.hand)this.say(count?'Alvos marcados • '+count:'Nenhum alvo na mira',.8);
     return
   }
   if(type===21||type===23){
     const center=aim?.e||this.trace(p,p.a,type===21?8:4.5);
     if(type===21){
       for(let i=0;i<8;i++){
         const q=this.trace(center,i*2.4,i?1.2+(i%3)*.72:0);
         this.shots.push({...q,kind:'meteor',z:3+i*1.3,size:.55,vx:0,vy:0,vz:-8,power:175});
         this.ring(q,'quake',.84)
       }
     }else{
       const z=Math.max(this.floorAt(center.x,center.y)+.4,p.z+p.tilt*dist(p,center));
       const o={x:center.x,y:center.y,z,a:p.a,tilt:p.tilt,margin:p.margin,life:.56};
       this.compressions.push(o);
       this.ring(o,'void',3.1);this.link(p,o,'drain',.45)
     }
     return
   }
   const power=type===12?Math.round(69+153*alt):type===14?247:
     type===16?(p.body?208:69):type===17?155:type===19?38+12*p.sin:23;
   const style=type===20?'heal':type===14||type===12?'phase':'drain';
   const pierce=type===17||type===12&&alt;
   if(!aim||pierce)this.link(p,this.hitWall(power,52,p),style);
   else this.link(p,aim.e,style);
   for(const {e} of lined){
     if(type===20&&e.kind!=='barrel')this.infect(e);
     this.damage(e,power,guns[type].sfx);
     this.hit=.14;
     if(!pierce)break
   }
 }
 raise(body){
   const kind=body.sprite,{r,hp}=roster[kind];
   this.allies.push({kind,x:body.x,y:body.y,ally:true,r,hp,maxHp:hp,life:16,phase:0,cd:.35,wind:0});
   this.pulse(body,'green');this.ring(body,'heal',1.2)
 }
 allyTick(a,dt){
   a.life-=dt;a.cd-=dt;a.wind=Math.max(0,a.wind-dt);
   if(a.life<=0){this.pulse(a,'green');return false}
   // Os ressuscitados caçam à vista. Sem alvo, voltam pela rota da horda.
   const foe=this.enemies.filter(e=>dist(a,e)<11&&this.clear(a,e)).sort((b,c)=>dist(a,b)-dist(a,c))[0];
   if(foe&&a.cd<=0){
     a.cd=.81;a.wind=.19;this.link(a,foe,'heal');
     this.damage(foe,35+Math.ceil(a.maxHp*.16),'ally')
   }
   let dest=foe||this.player;
   if(dist(a,dest)<(foe?3.1:1.45))return true;
   if(!foe&&!this.clear(a,dest,a.r)){
     const x=a.x|0,y=a.y|0;
     let best=this.field[y][x];
     for(const [i,j] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){
       if(this.field[j][i]<best){best=this.field[j][i];dest={x:i+.5,y:j+.5}}
     }
   }
   const step=dt*(foe?2.1:4.9)/Math.max(.1,dist(a,dest));
   this.move(a,(dest.x-a.x)*step,(dest.y-a.y)*step,a.r);
   return true
 }
 infect(e){
   e.infected=3.3;e.contagion=.36;
   this.ring(e,'heal',.67)
 }
 curseTick(dt){
   this.digest=Math.max(0,this.digest-dt);
   this.remains=this.remains.filter(o=>(o.life-=dt)>0);
   this.allies=this.allies.filter(a=>this.allyTick(a,dt));
   let judged=0;
   for(const e of this.enemies.slice()){
     if(e.marked>0&&(e.marked-=dt)<=0){
       if(e.hp<=e.maxHp*(roster[e.kind].boss?.1:.4)){
         this.damage(e,e.hp,'execute');this.ring(e,'quake',1);
         judged++;this.player.executions++;continue
       }
     }
     if(e.infected>0){
       e.infected-=dt;e.contagion-=dt;
       if(e.contagion>0)continue;
       e.contagion=.46;
       for(const other of this.enemies){
         if(other===e||other.infected>0||dist(e,other)>2.55||!this.clear(e,other))continue;
         this.infect(other);this.link(e,other,'heal',.39)
       }
       this.damage(e,16,'parasite')
     }
   }
   if(judged){this.sfx('execute');this.shake=1;this.say('Juízo Final • '+judged+' abatidos')}
   this.compressions=this.compressions.filter(o=>{
     o.life-=dt;let mass=0;
     for(const e of this.enemies.slice()){
       const d=dist(e,o);
       if(d>3.1||!this.clear(o,e))continue;
       const boss=roster[e.kind].boss;
       if(o.life>0){
         if(boss)continue;
         if(e.stun<.1){e.wind=e.dash=0;e.stun=.17;this.link(e,o,'drain',.12)}
         const step=Math.min(1,dt*7/Math.max(.01,d));
         this.move(e,(o.x-e.x)*step,(o.y-e.y)*step,e.r);
       }else{
         this.damage(e,boss?104:230,'compression');
         if(e.hp<=0)mass++
       }
     }
     if(o.life>0)return true;
     this.sfx('collapse');
     this.launch('flesh',11,.48+.08*mass,o,{power:138+mass*70});
     return false
   })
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
 // Os estilhaços entram na fila somente após a atualização de todos os projéteis atuais.
 scatter(o,children,direct){
   for(let i=0;i<16;i++){
     const a=i*tau/16;
     children.push({kind:'shard',size:.11,x:o.x,y:o.y,z:Math.max(this.floorAt(o.x,o.y)+.32,o.z),vx:Math.cos(a)*10,
       vy:Math.sin(a)*10,vz:0,margin:.14,power:54,direct,life:1.24})
   }
   this.sfx('shatter');this.burst(o,false,26)
 }
 impact(o,radius){
   this.sfx('explosion');this.shake=Math.max(.73,this.shake);
   this.bits.push({kind:'blast',x:o.x,y:o.y,z:Math.max(0,o.z-.42),life:.34});
   this.burst(o,o.kind==='flesh',26,o.kind==='flesh'?15:0);
   for(const e of [...this.enemies,...this.items.filter(i=>i.kind==='barrel')]){
     const d=dist(o,e);
     if(d>=radius||!this.clear(o,e))continue;
     this.damage(e,Math.ceil(o.power*(1-d/radius)),o.kind);
     this.hit=.14
   }
   this.blastWalls(o,radius*.62)
 }
 weaponFlight(o,dt,children){
   if(o.life!=null&&(o.life-=dt)<=0)return false;
   if(o.kind==='meteor'){
     o.z+=dt*o.vz;
     if(o.z>this.floorAt(o.x,o.y))return true;
     this.impact(o,2.85);return false
   }
   const x=o.x,y=o.y,point=this.shotTrace(o,dt*o.vx,dt*o.vy,dt*o.vz);
   if(point.sky)return false;
   o.x=point.x;o.y=point.y;o.z=point.z;
   if(point.stopped){
     const wall=point.wall;
     if(o.kind==='frag')this.scatter(o,children);
     else if(o.kind==='flesh')this.impact(o,2.3);
     else this.burst(o,false,8);
     if(wall)this.breakWall(wall.x,wall.y,o.power);
     if(o.kind==='disc'&&o.bounces-->0){
       if(wall){
         if(wall.x!==(x|0))o.vx=-o.vx;
         if(wall.y!==(y|0))o.vy=-o.vy
       }else if(o.z<=this.floorAt(o.x,o.y)+.01&&o.vz<0){
         o.z=this.floorAt(o.x,o.y)+.01;o.vz=-o.vz
       }else{o.vx=-o.vx;o.vy=-o.vy}
       o.struck.clear();this.sfx('saw');return true
     }
     return false
   }
   for(const e of [...this.enemies,...this.items.filter(i=>i.kind==='barrel')]){
     if(e===o.direct||o.struck?.has(e)||dist(e,o)>(e.r||.23)+o.size*.5||
       !this.inHeight(e,o.z,o.margin)||!this.clear(o,e))continue;
     if(o.kind==='flesh'){this.impact(o,2.3);return false}
     this.damage(e,o.power,o.kind);this.hit=.14;
     if(o.kind==='frag')this.scatter(o,children,e);
     if(!o.struck)return false;
     o.struck.add(e)
   }
   return true
 }
 projectiles(dt){
   const p=this.player,children=[];
   this.shots=this.shots.filter(o=>{
     if(['frag','shard','plasma','meteor','disc','flesh'].includes(o.kind))return this.weaponFlight(o,dt,children);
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
       o.x+=dt*o.vx;o.y+=dt*o.vy;o.z=(o.z??.56)+(o.vz||0)*dt;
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
       const stopped=this.wall(o.x,o.y)||o.z<=this.floorAt(o.x,o.y)||!this.clear({x,y},o);
       const height=o.z-this.floorAt(p.x,p.y)-p.z;
       const hitPlayer=!stopped&&p.dash<=0&&p.slide<=0&&height>-.02&&height<1.1&&dist(p,o)<.29&&this.clear(o,p);
       const ally=!stopped&&!hitPlayer&&o.owner&&this.enemies.find(e=>
         e!==o.owner&&dist(e,o)<e.r+o.size*.45&&this.inHeight(e,o.z,.18)&&this.clear(o,e));
       if(stopped||hitPlayer||ally){
         if(o.kind==='venom')this.pools.push({owner:o.owner,x,y,kind:'pool',size:1.64,life:2.75});
         this.burst({x,y},false,14);
         if(hitPlayer)this.hurt(o.power,{x:o.x-o.vx,y:o.y-o.vy});
         if(ally)this.friendly(o.owner,ally,o.power);
         return false
       }
     }
     return true
   });
   this.shots.push(...children)
 }
 stain(x,y,size){
   if(this.wall(x,y))return;
   this.decals.push({x,y,size,kind:'stain',color:['#640714','#8c0914','#470415','#3b0812'][rand()*4|0]});
   if(this.decals.length>330)this.decals.shift()
 }
 burst(o,bloody,count,gibs=0){
   const base=o.z??this.floorAt(o.x,o.y)+(o.kind==='boss'?.94:o.kind==='skull'?.82:.64);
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
   if(!roster[e.kind].boss&&source!=='compression')
     this.remains.push({x:e.x,y:e.y,sprite:e.kind,life:15});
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
   if(n>shield)p.sin=0;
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
   p.sin=Math.min(10,p.sin+1);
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
   this.charge=this.spin=0;this.scan=false;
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
           const face=(y*this.map[0].length+x)*4+side*2+dir;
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
   this.movement(dt,input);this.terrainTick();
   if(p.hp<=0)return 'dead';
   this.refreshPath();
   this.items=this.items.filter(o=>dist(o,p)>.57||!this.clear(p,o)||!this.pickup(o));
   if(input.execute){
     const target=this.finishTarget();
     if(target){this.startExecution(target);return 'play'}
     this.say('Aproxime-se de um inimigo ferido ou use o dash',1);
   }
   while(this.history.length&&this.time-this.history[0].time>5)this.history.shift();
   this.trigger(dt,input);
   while(this.echoes.length&&this.echoes[0].time<=this.time){
     const echo=this.echoes.shift();
     this.pulse(echo,'violet');this.sfx(echo.sound);this.shoot(echo)
   }
   this.curseTick(dt);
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
