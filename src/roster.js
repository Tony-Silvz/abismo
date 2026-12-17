(() => {
'use strict';
const guns=[
 {name:'Escopeta',sfx:'shotgun',rate:.66,kick:.37,recover:3.7,max:Infinity,initial:Infinity,pack:0,color:'#ffb45e',info:'Chumbo infinito. Sec. dispara cartuchos incendiários.'},
 {name:'Metralhadora rotativa',sfx:'machine',rate:.105,kick:.17,recover:10,max:240,initial:70,pack:50,color:'#f7da81',info:'Fogo contínuo. Segure o sec. para acelerar os canos antes de atirar.'},
 {name:'Canhão de plasma',sfx:'plasma',rate:.5,kick:.28,recover:2.85,max:36,initial:12,pack:7,color:'#70f6ff',info:'Raio perfurante. Segure e solte o sec. para lançar plasma carregado.'},
 {name:'Lança-foguetes',sfx:'rocket',rate:.98,kick:.56,recover:1.86,max:18,initial:5,pack:3,color:'#ff7141',info:'Explode em área. Mantenha distância da explosão.'},
 {name:'Lança-chamas',sfx:'flame',rate:.1,kick:.08,recover:9.1,max:160,initial:55,pack:38,color:'#ff9b39',info:'Incendeia grupos próximos. O fogo continua a causar dano.'},
 {name:'Bobina Tesla',sfx:'tesla',rate:.39,kick:.16,recover:3,max:48,initial:18,pack:10,color:'#a6adff',info:'O raio salta entre até quatro alvos próximos.'},
 {name:'Criogênica',sfx:'cryo',rate:.68,kick:.28,recover:2,max:24,initial:9,pack:5,color:'#83edff',info:'Congele um grupo e acerte de novo para estilhaçar o gelo.'},
 {name:'Pistolas duplas',sfx:'twins',rate:.15,kick:.13,recover:6.6,max:180,initial:60,pack:36,color:'#ffde91',info:'Disparos alternados. Acerte o centro do alvo para dobrar o dano.'},
 {name:'Motosserra',sfx:'saw',rate:.095,kick:.084,recover:9.1,max:Infinity,initial:Infinity,pack:0,color:'#ffad4c',info:'Corta vários inimigos de perto e interrompe ataques leves.'},
 {name:'Besta vampírica',sfx:'crossbow',rate:.72,kick:.19,recover:1.51,max:28,initial:8,pack:5,color:'#ff6689',info:'O virote recupera até 9 de vida ao atingir um monstro.'},
 {name:'Lança-minas',sfx:'mine',rate:.7,kick:.26,recover:1.64,max:18,initial:6,pack:4,color:'#ff993d',info:'Arma uma mina no chão. Atraia inimigos e afaste-se da explosão.'},
 {name:'Gravitacional',sfx:'void',rate:1.5,kick:.45,recover:1.16,max:8,initial:3,pack:2,color:'#df8cff',info:'Cria um buraco negro que puxa os inimigos e implode após dois segundos.'},
 {name:'Pistola pesada',sfx:'gun12',rate:.31,kick:.23,recover:5.2,max:90,initial:36,pack:16,color:'#ffd49b',info:'Segure e solte o sec. para perfurar uma fileira de inimigos.'},
 {name:'Escopeta de quatro canos',sfx:'gun13',rate:.34,kick:.36,recover:3.6,max:48,initial:16,pack:8,color:'#ff8445',info:'Sec. dispara quatro cartuchos de uma vez e empurra você para trás.'},
 {name:'Rifle de precisão',sfx:'gun14',rate:.97,kick:.39,recover:2.6,max:30,initial:10,pack:5,color:'#8de8ff',info:'Segure o sec. para ver criaturas através das paredes.'},
 {name:'Fragmentadora',sfx:'gun15',rate:.73,kick:.31,recover:2.2,max:32,initial:12,pack:6,color:'#ffbe52',info:'Acerte paredes e chão para espalhar estilhaços pela sala.'},
 {name:'Devoradora',sfx:'gun16',rate:.54,kick:.34,recover:3.3,max:36,initial:15,pack:7,color:'#ff929b',info:'Ao atirar, devora um cadáver próximo para curar e aumentar o dano.'},
 {name:'Hemorragia',sfx:'gun17',rate:.36,kick:.19,recover:4.3,max:Infinity,initial:Infinity,pack:0,color:'#ff4358',info:'Cada tiro gasta 7 de vida e atravessa os inimigos na mira.'},
 {name:'Necromante',sfx:'gun18',rate:1.28,kick:.25,recover:2.3,max:10,initial:4,pack:2,color:'#71efb5',info:'Ressuscita um cadáver próximo para combater ao seu lado por 16 s.'},
 {name:'Pecado',sfx:'gun19',rate:.26,kick:.16,recover:5,max:80,initial:30,pack:14,color:'#ff648d',info:'Até dez abates seguidos aumentam o dano. Sofrer dano zera a sequência.'},
 {name:'Parasita',sfx:'gun20',rate:.56,kick:.25,recover:3.6,max:30,initial:12,pack:5,color:'#b3ff4b',info:'Infecta um alvo. A doença se alastra entre inimigos próximos.'},
 {name:'Apocalipse',sfx:'gun21',rate:2.1,kick:.45,recover:1.34,max:6,initial:2,pack:1,color:'#ff7135',info:'Invoca uma chuva de meteoros na área da mira.'},
 {name:'Serradora',sfx:'gun22',rate:.62,kick:.31,recover:3.1,max:30,initial:12,pack:5,color:'#e7e9b2',info:'Dispara serras que atravessam a horda e ricocheteiam nas paredes.'},
 {name:'Singularidade',sfx:'gun23',rate:1.68,kick:.42,recover:1.6,max:8,initial:3,pack:2,color:'#da78fa',info:'Comprime inimigos na mira e lança uma esfera de carne adiante.'},
 {name:'Juízo Final',sfx:'gun24',rate:1.6,kick:.35,recover:1.7,max:10,initial:4,pack:2,color:'#fff591',info:'Marca à frente e executa com até 40% de vida, ou 10% para chefes.'},
 {name:'Retrocesso',sfx:'gun25',rate:2.65,kick:.29,recover:1.3,max:6,initial:2,pack:1,color:'#74eaff',info:'Repete os tiros dos últimos cinco segundos a partir de suas posições originais.'}
];
guns.forEach((g,i)=>g.key='1234567890ZXVBNHUIOKLYT;,.'[i]);
const roster={
 demon:{name:'Carniceiro',hp:96,speed:1.12,r:.29,height:1.12,color:'#ff4e35',info:'Persegue e salta para rasgar a vítima. Saia de lado ao ouvir o rugido.'},
 skull:{name:'Caveira alada',hp:53,speed:1.36,r:.22,height:.68,color:'#ffc265',info:'Voa em círculos e prevê seu movimento. Inverta a direção para evitar o disparo.'},
 crawler:{name:'Aranha ácida',hp:44,speed:2.02,r:.21,height:.51,color:'#abff40',info:'Corre em zigue-zague e explode em ácido. Mate-a antes que detone ou fuja da poça.'},
 witch:{name:'Feiticeira',hp:106,speed:1.1,r:.25,height:1.04,color:'#d57aff',info:'Teleporta-se pelos flancos e lança três orbes. Procure o clarão violeta.'},
 knight:{name:'Cavaleiro',hp:220,speed:.84,r:.36,height:1.38,color:'#74c2ff',info:'Bloqueia balas e investe em linha reta. Desvie para deixá-lo atordoado ou use plasma.'},
 hound:{name:'Cão infernal',hp:62,speed:2.08,r:.25,height:.77,color:'#ff6847',info:'Cerca pelos lados, morde e recua. Acerte-o quando mudar de direção.'},
 shaman:{name:'Xamã',hp:102,speed:.93,r:.25,height:1.14,color:'#6ef9ac',info:'Cura aliados com um elo verde. Elimine-o antes dos grandalhões.'},
 golem:{name:'Colosso',hp:280,speed:.78,r:.38,height:1.52,color:'#ff9140',info:'Esmaga o chão e empurra quem estiver no círculo de magma.'},
 eye:{name:'Olho sentinela',hp:72,speed:1.04,r:.24,height:.76,color:'#ff64cf',info:'Mira com uma linha rosa antes de disparar o laser. Saia da linha.'},
 leech:{name:'Sanguessuga',hp:79,speed:1.78,r:.21,height:.51,color:'#fa5479',info:'Rouba vida a curta distância. Quebre o vínculo atrás de uma parede.'},
 reaper:{name:'Ceifador',hp:137,speed:1.41,r:.27,height:1.21,color:'#a7dcff',info:'Vira névoa para escapar de tiros. Use eletricidade ou espere a foice aparecer.'},
 brood:{name:'Matriarca',hp:182,speed:.96,r:.35,height:1.16,color:'#b2f560',info:'Gera ninhadas de aranhas e expele veneno. Ataque antes da eclosão.'},
 leviathan:{name:'Leviatã',boss:true,hp:1590,speed:1.03,r:.4,height:1.73,color:'#66faef',info:'Três cabeças cospem veneno, disparam raios e criam ondas de choque.'},
 boss:{boss:true,name:'Guardião',hp:1060,speed:1.04,r:.38,height:1.7,color:'#ffcf34',info:'Invoca reforços e dispara rajadas em leque. Com pouca vida, lança anéis de fogo.'}
};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const rand=Math.random;

// Mistura grupos sem impedir a estreia dos novos tipos nem atrasar o chefe.
function composition(wave){
 const count=Math.min(55,6+Math.floor(wave*1.55));
 const order=['demon','skull','crawler','hound'];
 const bag=['demon','demon','skull','crawler','hound'];
 for(const [first,...types] of [[2,'witch','eye'],[3,'knight','shaman'],[4,'golem','leech'],[6,'reaper','brood']]){
   if(wave>=first){order.unshift(...types);bag.push(...types)}
 }
 if(wave%5===0)order.unshift(wave%10===0?'leviathan':'boss');
 while(order.length<count){
   const choice=bag[Math.floor(rand()*bag.length)];
   const limit=choice==='shaman'||choice==='brood'?2:choice==='golem'?3:Infinity;
   order.push(order.filter(k=>k===choice).length<limit?choice:'demon');
 }
 return order;
}
// Uma rivalidade não muda a direção de um ataque já anunciado.
// Quando o alvo muda, interrompemos a preparação e damos um novo aviso.
function chooseTarget(game,e,dt){
 const rival=e.rival;
 if(rival){
   e.anger=(e.anger||0)-dt;
   if(e.lastRival!==rival||game.clear(e,rival))e.lostSight=0;
   else e.lostSight=(e.lostSight||0)+dt;
   if(roster[e.kind].boss||rival===e||rival.hp<=0||!game.enemies.includes(rival)||
      e.anger<=0||e.lostSight>1.25||dist(e,rival)>12){
     e.rival=null;e.anger=0
   }
 }
 if(e.lastRival!==e.rival){
   if(e.wind>0){
     e.wind=0;e.patient=null;e.hatching=false;
     e.cd=Math.max(e.cd,.16);
   }
   e.lastRival=e.rival;
 }
 return e.rival||game.player
}
function walk(game,e,target,dx,dy,d,visible,dt){
 const {time,field}=game;
 const direct=visible&&game.clear(e,target,e.r);
 // O campo de navegação aponta para o jogador. Numa briga, perseguir o rival
 // por um instante mesmo se ele acabar de virar uma esquina.
 if(!direct&&target===game.player){
   const x=e.x|0,y=e.y|0;
   let best=field[y][x],tx=x,ty=y;
   for(const [cx,cy] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){
     if(field[cy][cx]<best){best=field[cy][cx];tx=cx;ty=cy}
   }
   dx=tx+.5-e.x;dy=ty+.5-e.y;
 }
 const len=Math.hypot(dx,dy)||1;
 let vx=dx/len,vy=dy/len;
 if(direct){
   let approach=1,side=0;
   switch(e.kind){
     case 'hound':
       if(e.retreat>0){approach=-1;side=.52}
       else if(d>1.65&&d<6){approach=.72;side=.79*Math.sin(time*2.15+e.phase)}
       break;
     case 'shaman':case 'brood':case 'eye':
       if(d<6.25){approach=d<3.8?-.64:.08;side=Math.cos(time*.91+e.phase)*.52}
       break;
     case 'leech':
       if(d<2.4){approach=.05;side=Math.cos(time*2.15+e.phase)}
       break;
     case 'reaper':
       if(d>2)side=Math.sin(time*1.6)*.44;
       break;
     case 'leviathan':
       if(d<4.4){approach=d<2.6?-.4:.22;side=.61*Math.sin(time)}
       break;
     case 'skull':
       if(d<6){approach=d<2.9?-.81:d<4.7?0:.36;side=Math.sin(time*1.4+e.phase)}
       break;
     case 'witch':
       if(d<6){approach=d<3?-1:.08;side=.55*Math.cos(time+e.phase)}
       break;
     case 'crawler':
       if(d>1.4)side=.69*Math.sin(time*6+e.phase);
       break;
     case 'boss':
       if(d<3.4){approach=d<2?-.4:0;side=.47*Math.sin(time+e.phase)}
       break;
     default: if(d<e.r+.33)approach=0;
   }
   [vx,vy]=[vx*approach-vy*side,vy*approach+vx*side];
 }
 for(const other of game.enemies){
   if(e===other)continue;
   const dd=dist(e,other),radius=other.r+e.r+.15;
   if(dd<radius&&dd>.001){
     const f=(radius-dd)*2.8/dd;
     vx+=(e.x-other.x)*f;vy+=(e.y-other.y)*f;
   }
 }
 const step=e.speed*dt;
 game.move(e,vx*step,vy*step,e.r)
}
const floor=(game,o)=>game.floorAt?.(o.x,o.y)||0;
function orb(game,e,a,speed,power,size=.22,magic=false){
 game.shots.push({owner:e,kind:magic?'orb':'ball',x:e.x,y:e.y,z:floor(game,e)+.56,size,
   vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,vz:speed*e.slope,power});
}
function flank(game,e,p){
 const facing=p===game.player?p.a:Math.atan2(e.y-p.y,e.x-p.x);
 // Só teleporta para posições acessíveis e visíveis, com tempo para reagir.
 const spots=game.spaces.filter(v=>{
   const d=dist(p,v);
   if(d<4||d>6.5||dist(e,v)<2.7||!game.clear(p,v))return false;
   if(p!==game.player&&dist(game.player,v)<2.55)return false;
   const angle=Math.atan2(v.y-p.y,v.x-p.x)-facing;
   return Math.cos(angle)>-.22&&Math.abs(Math.sin(angle))>.64&&game.enemies.every(o=>dist(o,v)>1)
 });
 e.blink=5.3+rand()*1.6;
 if(spots.length){
   const pos=spots[Math.floor(rand()*spots.length)];
   game.pulse(e,'violet');e.x=pos.x;e.y=pos.y;game.pulse(e,'violet');
   e.cd=.64;e.stun=.27;game.sfx('blink');
 }
}
function strike(game,e,victim,amount){
 if(victim===game.player)game.hurt(amount,e);
 else game.friendly(e,victim,amount)
}
// Só o primeiro corpo diante das presas ou da investida recebe o impacto.
function contact(game,e,reach,height){
 const co=Math.cos(e.aim),si=Math.sin(e.aim);
 let hit=null,best=Infinity;
 for(const victim of [game.player,...game.enemies]){
   if(victim===e||victim.hp<=0)continue;
   const player=victim===game.player;
   if(player&&(victim.z+floor(game,victim)-floor(game,e)>height||victim.dash>0))continue;
   const d=dist(e,victim);
   if(d>=reach+(player?0:victim.r-.21)||d>=best)continue;
   const ahead=(victim.x-e.x)*co+(victim.y-e.y)*si;
   if(ahead<d*.32||!game.clear(e,victim))continue;
   best=d;hit=victim;
 }
 return hit
}
function dash(game,e,dt){
 const knight=e.kind==='knight',step=(knight?7.7:5.7)*dt;
 const oldX=e.x,oldY=e.y;
 game.move(e,Math.cos(e.aim)*step,Math.sin(e.aim)*step,e.r);
 const wall=Math.hypot(e.x-oldX,e.y-oldY)<step*.84;
 const hit=contact(game,e,e.r+.44,knight?.94:.66);
 e.dash-=dt;
 if(hit||wall||e.dash<=0){
   if(hit)strike(game,e,hit,knight?24:13);
   if(knight){game.burst(e,false,21);game.sfx('door')}
   e.dash=0;e.stun=knight?(hit?.58:1.46):.34;
 }
}
function laser(game,e,a){
 const dx=Math.cos(a),dy=Math.sin(a);
 const origin={x:e.x,y:e.y,z:floor(game,e)+.56};
 const end=game.shotTrace?game.shotTrace(origin,dx*16,dy*16,e.slope*16):game.trace(e,a,16);
 game.link(origin,end,'laser',.24);
 const range=dist(e,end)+.1;
 for(const p of [game.player,...game.enemies]){
   if(p===e||p.hp<=0)continue;
   const player=p===game.player;
   const x=p.x-e.x,y=p.y-e.y,depth=x*dx+y*dy;
   const height=origin.z+depth*e.slope-floor(game,p);
   if(player&&(p.slide>0||p.z>height+.04||p.z+1.1<height))continue;
   if(!player&&game.inHeight&&!game.inHeight(p,origin.z+depth*e.slope,.18))continue;
   if(depth>0&&depth<=range&&Math.abs(x*dy-y*dx)<(player?.33:p.r+.1)&&game.clear(e,p)){
     strike(game,e,p,14)
   }
 }
}
function area(game,e,radius,amount,height,shock=false){
 for(const p of [game.player,...game.enemies]){
   if(p===e||p.hp<=0||dist(e,p)>=radius||!game.clear(e,p))continue;
   const player=p===game.player;
   if(player&&(p.z>height||p.dash>0))continue;
   if(shock&&!player&&['skull','eye'].includes(p.kind))continue;
   strike(game,e,p,amount);
   if(shock&&p.hp>0){
     const angle=Math.atan2(p.y-e.y,p.x-e.x),step=player?.13:.07;
     for(let i=0;i<10;i++)game.move(p,Math.cos(angle)*step,Math.sin(angle)*step,player?.21:p.r);
   }
 }
}
function quake(game,e,radius){
 game.sfx('stomp');game.ring(e,'quake',radius);
 area(game,e,radius,22,.2,true)
}
function venom(game,e,count){
 game.sfx('venom');
 for(let i=0;i<count;i++){
   const a=e.aim+(i-(count-1)/2)*.24;
   game.shots.push({owner:e,kind:'venom',x:e.x,y:e.y,z:floor(game,e)+.56,size:.19,
     vx:Math.cos(a)*4.1,vy:Math.sin(a)*4.1,vz:e.slope*4.1,power:9})
 }
}
function perform(game,e,p){
 const rapid=e.hp<e.maxHp*.5;
 e.follow=.26;
 switch(e.kind){
   case 'hound':{
     const hit=contact(game,e,1.27,.48);
     if(hit)strike(game,e,hit,10);
     e.retreat=.72;e.cd=1.72;break
   }
   case 'eye':
     game.sfx('laser');laser(game,e,e.aim);e.cd=2.77;break;
   case 'leech':
     if(dist(e,p)<3.2&&game.clear(e,p)&&!(p===game.player&&p.dash>0)){
       game.sfx('drain');game.link(e,p,'drain',.42);
       strike(game,e,p,9);e.hp=Math.min(e.maxHp,e.hp+19)
     }
     e.cd=1.82;break;
   case 'shaman':{
     const ally=e.patient;
     if(ally&&ally!==e.rival&&ally.hp>0&&dist(ally,e)<6.5&&game.clear(e,ally)){
       game.sfx('heal');game.link(e,ally,'heal',.56);
       ally.hp=Math.min(ally.maxHp,ally.hp+38);game.ring(ally,'heal',.72);
     }else{
       e.aim=Math.atan2(p.y-e.y,p.x-e.x);
       e.slope=(floor(game,p)-floor(game,e))/Math.max(.1,dist(e,p));
       if(dist(e,p)<8.5&&game.clear(e,p))venom(game,e,1);
     }
     e.patient=null;e.cd=2.92;break
   }
   case 'golem':quake(game,e,2.84);e.cd=2.14;break;
   case 'reaper':
     area(game,e,2.22,17,.81);
     game.ring(e,'phase',2.22);e.cd=2.22;e.ghost=1.23;e.stun=.33;game.sfx('phase');break;
   case 'brood':
     if(e.hatching){
       game.sfx('brood');game.addReinforcement('crawler',e);game.addReinforcement('crawler',e);
       e.hatching=false;e.calls++;
     }else venom(game,e,3);
     e.cd=3.25;break;
   case 'leviathan':
     if(e.pattern===0)venom(game,e,rapid?9:5);
     else if(e.pattern===1){
       game.sfx('laser');for(const delta of [-.36,0,.36])laser(game,e,e.aim+delta)
     }else{
       quake(game,e,4.3);
       for(let i=0;i<14;i++)orb(game,e,e.aim+i*Math.PI/7,3.7,11,.23,true)
     }
     e.cd=rapid?.86:1.36;break;
   case 'demon':e.dash=.235;e.cd=1.5;break;
   case 'knight':e.dash=.84;e.cd=3.4;break;
   case 'crawler':
     game.sfx('acid');game.pulse(e,'acid');
     game.pools.push({owner:e,x:e.x,y:e.y,kind:'pool',size:2.7,life:4.2});
     area(game,e,1.52,19,.42);
     game.damage(e,e.hp,'acid');break;
   case 'skull':
     orb(game,e,e.aim,3.75,11);game.sfx('fireball');e.cd=2.1+rand();break;
   case 'witch':
     for(const a of [-.32,0,.32])orb(game,e,e.aim+a,3.05,13,.25,true);
     game.sfx('fireball');e.cd=2.5;break;
   case 'boss':
     if(e.summoning){
       game.sfx('summon');game.pulse(e,'violet');
       for(const kind of ['crawler','skull'])game.addReinforcement(kind,e);
       e.summoning=false;e.calls++;
     }else{
       if(rapid&&e.volley++%2===0){
         for(let i=0;i<15;i++)orb(game,e,e.aim+i*Math.PI*2/15,3.25,15,.25);
       }else{
         for(let i=-2;i<=2;i++)orb(game,e,e.aim+i*.265,3.8,17,.26)
       }
       game.sfx('fireball');
     }
     e.cd=rapid?1.06:1.63;
 }
}
function think(game,e,dt){
 if(e.hp<=0)return;
 const p=chooseTarget(game,e,dt);
 e.flash-=dt;e.follow-=dt;
 if(e.frozen>0){e.frozen-=dt;return}
 e.stun-=dt;e.cd-=dt;e.blink-=dt;e.ghost-=dt;e.retreat-=dt;
 if(e.burn>0){
   e.burn-=dt;e.burnTick-=dt;
   if(e.burnTick<=0){
     e.burnTick=.25;game.damage(e,7,'burn');
     if(e.hp<=0)return;
   }
 }
 if(e.wake>game.time||e.stun>0)return;
 if(e.dash>0){dash(game,e,dt);return}
 if(e.wind>0){
   e.wind-=dt;
   if(e.wind<=0)perform(game,e,p);
   return
 }
 if(e.kind==='witch'&&e.blink<0){flank(game,e,p);return}
 const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy),visible=game.clear(e,p);
 const summon=e.kind==='boss'&&e.calls<2&&e.hp/e.maxHp<(.8-e.calls*.41);
 const range={demon:1.77,crawler:1.12,skull:8.6,witch:8.4,knight:6.15,boss:11,
   hound:1.02,eye:10,leech:2.75,golem:2.54,shaman:8,brood:7.8,reaper:1.84,leviathan:11};
 if(e.kind==='shaman'&&!e.rival&&e.cd<=0){
   const patient=game.enemies.filter(o=>o!==e&&o.hp<o.maxHp&&o.kind!=='shaman'&&dist(e,o)<5.8&&game.clear(e,o))
     .sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];
   if(patient){e.patient=patient;e.wind=.72;return}
 }
 if(summon||(e.cd<=0&&visible&&d<range[e.kind])){
   e.aim=Math.atan2(dy,dx);
   // A mira vertical, como a horizontal, fica fixa durante o aviso.
   e.slope=(floor(game,p)-floor(game,e))/Math.max(.1,d);
   switch(e.kind){
     case 'eye':e.wind=1.03;break;
     case 'hound':game.sfx('howl');e.wind=.27;break;
     case 'shaman':e.wind=.49;break;
     case 'golem':e.wind=.93;game.sfx('growl');break;
     case 'leech':e.wind=.59;break;
     case 'reaper':e.ghost=0;e.wind=.54;game.sfx('phase');break;
     case 'brood':e.hatching=!e.rival&&e.calls<2;e.wind=e.hatching?.92:.54;break;
     case 'leviathan':e.pattern=e.volley++%3;e.wind=e.pattern===1?1.15:.77;game.sfx('leviathan');break;
     case 'demon':e.wind=.34;game.sfx('growl');break;
     case 'crawler':e.wind=.56;break;
     case 'skull':
       e.aim=Math.atan2(dy+(p.vy||0)*.32,dx+(p.vx||0)*.32);e.wind=.42;break;
     case 'witch':e.wind=.66;break;
     case 'knight':e.wind=.82;game.sfx('charge');break;
     case 'boss':
       e.summoning=summon;e.wind=summon?.88:.55;game.sfx('growl');break;
   }
   return
 }
 walk(game,e,p,dx,dy,d,visible,dt);
}
window.Abismo={guns,roster,composition,think};
})();
