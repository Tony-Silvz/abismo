(() => {
'use strict';
const $=id=>document.getElementById(id);
const world=$('world'),audio=window.infernoAudio;
$('logo').appendChild(Art.logo);
const held=new Map(),pressed=new Set();
const controls=window.Controls,keyName=controls.primary;
const gunKey=i=>keyName('gun'+i);
const ammoLeft=(p,i)=>i===17?Math.max(0,Math.floor((p.hp-1)/7)):p.ammo[i];
let mode='menu',game,previous=performance.now(),lastPaint=0;
const {guns,roster}=window.Abismo;
const slots=guns.map((gun,i)=>{
 const el=document.createElement('span');
 el.textContent=gunKey(i);el.style.setProperty('--gunColor',gun.color);$('slots').appendChild(el);
 return el
});
let best=0;
try{best=parseInt(localStorage.getItem('abismoHorda'),10)||0}catch{}
function updateBest(){
 if(game&&game.wave>best){
   best=game.wave;
   try{localStorage.setItem('abismoHorda',String(best))}catch{}
 }
 $('record').hidden=best<2;
 $('record').innerHTML='Recorde<strong>Horda '+best+'</strong>'
}
updateBest();
let enabled=true,locked=false;
const sfx=id=>audio.sfx(id);
function soundIcon(){
 audio.setEnabled(enabled);
 $('sound').classList.toggle('muted',!enabled);
 const name=enabled?'Desativar som':'Ativar som';
 $('sound').setAttribute('aria-label',name);$('sound').title=name+' ('+keyName('mute')+')';
}
try{enabled=localStorage.getItem('abismoSom')!=='0'}catch{}
soundIcon();
function toggleSound(){
 audio.unlock();enabled=!enabled;soundIcon();
 try{localStorage.setItem('abismoSom',enabled?'1':'0')}catch{}
 if(enabled)sfx('click');
}
$('sound').onclick=toggleSound;
async function full(){
 try{
   if(document.fullscreenElement)await document.exitFullscreen();
   else await document.documentElement.requestFullscreen()
 }catch{
   const text='Tela cheia indisponível nesta janela. Abra o jogo no Chrome ou Edge.';
   if(mode==='controls')setText('keyHint',text);
   else if(mode==='play')game.say(text,3)
 }
}
function fullLabel(){
 const label=document.fullscreenElement?'Sair da tela cheia':'Tela cheia';
 if($('screenMode')){
   setText('screenMode',label);
   $('screenMode').setAttribute('aria-pressed',String(!!document.fullscreenElement))
 }
}
document.addEventListener('fullscreenchange',()=>{resetLook();fullLabel()});
let lastMouse=null,pointerSample=null,edgeTurn=0,edgePitch=0,retryCapture=false;
function resetLook(){
 lastMouse=null;pointerSample=null;edgeTurn=edgePitch=0
}
function resetInput(){
 held.clear();pressed.clear();resetLook()
}
function release(){
 resetInput();retryCapture=false;
 if(document.pointerLockElement)document.exitPointerLock()
}
// Faça o pedido durante o gesto de início. Alguns navegadores exigem
// que o clique ocorra no próprio canvas, por isso há uma segunda tentativa.
function lock(){
 world.focus({preventScroll:true});
 if(!controls.captureMouse||document.pointerLockElement===world||!world.requestPointerLock)return;
 try{world.requestPointerLock()?.catch(()=>{})}catch{}
}
function visibility(){
 $('home').hidden=mode!=='menu';
 $('hud').hidden=mode!=='play';
 $('pause').hidden=mode!=='play';
 document.querySelector('nav').hidden=mode==='play'&&controls.captureMouse;
 $('shade').hidden=['play','menu'].includes(mode);
 document.querySelector('nav').inert=!$('shade').hidden;
 world.style.cursor=mode==='play'&&controls.captureMouse?'none':'auto';
}
function setText(id,text){
 if($(id).textContent!==String(text))$(id).textContent=text;
}
function showBindings(){
 setText('dashKey',keyName('dash'));setText('slideKey',keyName('slide'));
 setText('mapKey',keyName('map'));setText('executeKey',keyName('execute'));
 $('slots').dataset.tip=keyName('arsenal')+' • Arsenal';
 $('pause').title='Pausar ('+keyName('pause')+')';
 slots.forEach((slot,i)=>{
   slot.textContent=gunKey(i);slot.classList.toggle('long',slot.textContent.length>3);
 });
 soundIcon();fullLabel()
}
function settings(){
 const fromPause=mode==='pause';
 mode='controls';release();sfx('click');
 controls.edit(panel,saved=>{
   showBindings();
   if(fromPause)pausePanel();else home();
   if(!saved){
     const note=document.createElement('div');
     note.id='storageWarning';note.textContent='O navegador bloqueou o armazenamento. Alterações válidas nesta sessão.';
     document.body.append(note);setTimeout(()=>note.remove(),4800);
   }
 });
 $('screenMode').onclick=full;
 fullLabel()
}
function threat(){
 const p=game.player,co=Math.cos(p.a),si=Math.sin(p.a);
 const boss=game.enemies.find(e=>roster[e.kind].boss);
 let target=boss,nearest=Infinity;
 if(!boss){
   for(const e of game.enemies){
     const x=e.x-p.x,y=e.y-p.y,d=x*co+y*si;
     if(d>0&&d<nearest&&Math.abs(y*co-x*si)<e.r+.045+d*.022&&game.aimedAt(e,d)&&game.clear(p,e)){
       nearest=d;target=e;
     }
   }
 }
 const panel=$('foe');
 panel.hidden=!target;
 if(!target)return;
 const type=roster[target.kind];
 panel.classList.toggle('boss',!!boss);
 panel.style.setProperty('--accent',boss?'#fa4222':type.color);
 $('foeHealth').style.transform='scaleX('+(target.hp/target.maxHp)+')';
 setText('foeTitle',type.name);
 let status='';
 if(game.vulnerable(target))status='Vulnerável';
 else if(target.rival)status='Contra '+roster[target.rival.kind].name;
 else if(target.frozen>0)status='Congelado';
 else if(target.ghost>0)status='Em névoa';
 else if(target.patient)status='Curando aliado';
 else if(target.summoning)status='Invocando reforços';
 else if(target.wind>0||target.dash>0){
   const attack={hound:'Mordida',eye:'Laser',leech:'Dreno de vida',reaper:'Golpe de foice',golem:'Terremoto',shaman:'Veneno',brood:target.hatching?'Eclosão':'Veneno',leviathan:['Nuvem de veneno','Laser triplo','Onda de choque'][target.pattern],demon:'Salto',skull:'Bola de fogo',witch:'Rajada tripla',knight:'Investida',crawler:'Detonação',boss:target.hp<target.maxHp*.5&&target.volley%2===0?'Anel de fogo':'Rajada em leque'};
   status=attack[target.kind]
 }else if(target.kind==='knight')status=target.stun>0?'Atordoado':'Escudo ativo';
 else if(target.burn>0)status='Em chamas';
 else if(boss&&target.hp<target.maxHp*.5)status='Enfurecido';
 setText('intent',status)
}
function updateHUD(){
 threat();
 const p=game.player;
 $('execute').hidden=!game.finishTarget();
 $('chain').hidden=game.combo<1;
 setText('points',p.score.toLocaleString('pt-BR')+' pts'+(game.combo>1?' • x'+Math.min(game.combo,10):''));
 setText('combo','Combo '+game.combo);
 $('ttl').style.transform='scaleX('+game.comboTime/5+')';
 $('boost').style.transform='scaleX('+(1-p.dashCD/1.2)+')';
 $('glide').style.transform='scaleX('+(1-p.slideCD/.93)+')';
 const area=game.layout.landmarks[game.region];
 setText('region',area.name);
 $('region').style.color=area.color;
 const dest=game.layout.landmarks[game.destination];
 setText('waypoint',dest?'› '+dest.name+' • '+game.route.length+' m':'');
 const power=game.charge||game.spin;
 const label=game.scan?'Visão espectral':power?(game.charge?'Carga ':'Rotação ')+Math.round(100*power)+'%':
   p.weapon===19?'Pecado '+p.sin+' / 10':p.weapon===25?'Ecos '+game.history.length:
   p.weapon===17?'7 de vida por tiro':game.allies.length?'Aliados '+game.allies.length:'';
 $('power').hidden=!label;setText('power',label);
 setText('stage','Horda '+game.wave+' • '+game.name);
 setText('tally',game.remaining+(game.remaining===1?' restante':' restantes')+' • '+p.kills+(p.kills===1?' abate':' abates'));
 setText('hp',p.hp);setText('armor',p.armor);
 setText('ammo',isFinite(ammoLeft(p,p.weapon))?ammoLeft(p,p.weapon):'∞');setText('gun',guns[p.weapon].name);
 $('loadout').style.setProperty('--gunColor',guns[p.weapon].color);
 slots.forEach((el,i)=>{
   el.hidden=Math.floor(i/6)!==Math.floor(p.weapon/6);
   el.classList.toggle('equipped',p.weapon===i);
   el.classList.toggle('empty',ammoLeft(p,i)===0);
 });
 $('ammo').classList.toggle('unlimited',!isFinite(ammoLeft(p,p.weapon)));
 const alt=[0,1,2,12,13,14].includes(p.weapon)?keyName('alt')+' • Secundário   /   ':'';
 $('slots').dataset.tip=alt+keyName('arsenal')+' • Arsenal';
 setText('notice',game.messageTime>0?game.message:'');
 $('banner').hidden=game.intro<=0&&!game.rest;
 if(game.rest){
   setText('headline','Horda '+game.wave+' vencida');
   setText('hint',(game.wave%5===4?'Chefe':'Próxima horda')+' em '+Math.ceil(5-game.rest)+' s • '+keyName('skip')+' para avançar')
 }else if(game.intro>0){
   const hints=[keyName('dash')+' para atordoar • '+keyName('execute')+' para executar','Deslize com '+keyName('slide')+' sob o laser','Entre na linha de tiro e desvie para provocar brigas','Salte sobre o tremor com '+keyName('jump'),'','Procure selos dourados nas paredes'];
   setText('headline','Horda '+game.wave);
   setText('hint',game.wave%10===0?'Leviatã das profundezas':game.wave%5===0?'Guardião do Abismo':hints[game.wave-1]||game.name)
 }
}
function play(){
 mode='play';visibility();resetInput();
 retryCapture=controls.captureMouse&&!!world.requestPointerLock;
 lock();audio.unlock();syncBattleMusic();
 previous=performance.now();updateHUD();
 Render.draw(game)
}
function start(){
 game=new Horde(sfx);play()
}
function home(){
 mode='menu';exhibit=null;updateBest();release();visibility();audio.mode('menu');Render.menu(performance.now()/1000);
 $('play').focus({preventScroll:true})
}
function panel(title,details,choices){
 document.querySelector('.panel').classList.toggle('manual',mode==='help'||mode==='arsenal'||mode==='map');
 document.querySelector('.panel').classList.toggle('keyPanel',mode==='controls');
 setText('heading',title);$('details').innerHTML=details;
 const actions=$('actions');actions.replaceChildren();
 choices.forEach(([label,run],i)=>{
   const b=document.createElement('button');b.className=i?'secondary':'big';b.textContent=label;
   b.onclick=()=>{sfx('click');run()};actions.appendChild(b)
 });
 visibility();actions.firstChild.focus({preventScroll:true})
}
function line(a,b){return '<div class="line"><span>'+a+'</span><span>'+b+'</span></div>'}
const enemySounds={demon:'growl',skull:'fireball',crawler:'acid',witch:'blink',knight:'charge',boss:'summon',
 hound:'howl',golem:'stomp',eye:'laser',shaman:'heal',leech:'drain',reaper:'phase',brood:'brood',leviathan:'leviathan'};
const enemyKeys=Object.keys(roster);
let exhibit=null;
function drawPreview(time){
 if(!exhibit)return;
 const {gun,i,ctx,launched,serial}=exhibit;
 const {width:w,height:h}=ctx.canvas;
 const t=time/1000,elapsed=(time-launched)/1000;
 ctx.clearRect(0,0,w,h);
 if(gun){
   const recoil=elapsed<0?0:Math.max(0,1-elapsed*guns[i].recover);
   drawWeapon(ctx,w*.5,h,171,i,recoil,t,.07,serial);
 }else{
   const frames=Art.sprites[enemyKeys[i]];
   const phase=elapsed<.36?3:elapsed<.65&&frames[4]?4:[0,1,0,2][Math.floor(t*5)%4];
   const frame=frames[phase];
   const scale=Math.min((h-19)/frame.height,(w-26)/frame.width);
   const fw=Math.floor(frame.width*scale),fh=Math.floor(frame.height*scale);
   const fly=['skull','eye','witch','leech','reaper'].includes(enemyKeys[i]);
   const y=h-fh-6-(fly?Math.round(8+Math.sin(t*3)*5):0);
   ctx.fillStyle='#080308b0';ctx.beginPath();ctx.ellipse(w*.5,h-8,fw*.44,7,0,0,Math.PI*2);ctx.fill();
   ctx.drawImage(frame,Math.round((w-fw)/2),y,fw,fh);
 }
}
function iconFor(i,gun){
 const c=Art.canvas(gun?242:120,gun?154:96,false);
 const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;
 if(gun)drawWeapon(ctx,121,154,177,i,0,.7,0);
 else{
   const frame=Art.sprites[enemyKeys[i]][0];
   const scale=Math.min(c.width/frame.width,c.height/frame.height);
   ctx.drawImage(frame,(c.width-frame.width*scale)/2,(c.height-frame.height*scale)/2,frame.width*scale,frame.height*scale)
 }
 c.setAttribute('aria-hidden','true');return c
}
function collection(gun){
 const data=gun?guns:Object.values(roster);
 const catalog=document.createElement('div');
 catalog.className='collection';
 catalog.innerHTML='<div id="shelf"></div><div class="exhibit"><canvas width="290" height="188" id="exhibit"></canvas><h3 id="exName"></h3><p id="exInfo"></p><button id="demo">'+(gun?'Testar disparo':'Ver ataque')+'</button></div>';
 $('details').appendChild(catalog);
 const ctx=$('exhibit').getContext('2d');ctx.imageSmoothingEnabled=false;
 const replay=()=>{
   if(performance.now()-exhibit.launched<95)return;
   exhibit.serial++;exhibit.launched=performance.now();
   sfx(gun?guns[exhibit.i].sfx:enemySounds[enemyKeys[exhibit.i]]);
 };
 function choose(i,preview=true){
   exhibit={gun,i,ctx,launched:-10000,serial:0};
   const entry=data[i];
   catalog.style.setProperty('--tint',entry.color);
   setText('exName',entry.name);setText('exInfo',entry.info);
   Array.from($('shelf').children).forEach((b,j)=>b.setAttribute('aria-pressed',i===j?'true':'false'));
   if(preview)replay();
   drawPreview(performance.now());
 }
 $('demo').onclick=replay;
 data.forEach(({name},i)=>{
   const btn=document.createElement('button');
   btn.className='entry';btn.setAttribute('aria-label',name);
   btn.append(iconFor(i,gun),(gun?gunKey(i)+' • ':'')+name);
   btn.onclick=()=>choose(i);$('shelf').appendChild(btn)
 });
 choose(0,false)
}
function help(tab=0){
 if(typeof tab!=='number')tab=0;
 exhibit=null;audio.unlock();sfx('click');mode='help';Render.menu(performance.now()/1000);
 const pair=(a,b)=>keyName(a)+' / '+keyName(b);
 const summary=
   line('Mover',['forward','left','back','right'].map(keyName).join(' '))+line('Mirar / Centralizar','Mouse / '+keyName('center'))+
   line('Atirar / Secundário',controls.all('fire')+' / '+keyName('alt'))+line('Dash / Correr',keyName('dash')+' / Segure '+keyName('dash'))+
   line('Deslizar / Executar',pair('slide','execute'))+line('Salto duplo',keyName('jump')+' duas vezes')+
   line('Mapa / Arsenal',pair('map','arsenal'))+line('Próxima arma',controls.all('next'))+line('Arma anterior',controls.all('prev'))+
   line('Pausar','Esc ou '+keyName('pause'))+line('Som / Tela cheia',pair('mute','full'));
 const names=['Controles','Táticas','Armas','Inimigos'];
 const tabs='<div class="guideTabs">'+names.map((title,i)=>'<button aria-pressed="'+(i===tab)+'">'+title+'</button>').join('')+'</div>';
 const body='<div class="controls">'+summary+'</div>';
 const tactics='<div class="controls tactics">'+
   '<p><strong>Exploração</strong> • Use '+keyName('map')+' e clique em uma região para traçar uma rota. A cada cinco hordas, vença o chefe para mudar de mapa. '+keyName('skip')+' pula o intervalo.</p>'+
   '<p><strong>Passagens</strong> • Atire nas rachaduras laranja ou use o dash. Atire nos selos dourados para encontrar relíquias que restauram vida, armadura e munição.</p>'+
   '<p><strong>Esquiva</strong> • Segure uma direção e aperte '+keyName('dash')+'. Deslize sob projéteis e lasers ou salte sobre ácido e tremores.</p>'+
   '<p><strong>Rivalidade</strong> • Atraia um disparo para outro monstro. Quem for atingido pode revidar. Chefes mantêm o foco em você.</p>'+
   '<p><strong>Execução</strong> • Acerte um monstro comum com o dash ou deixe o alvo com até 40% de vida (10% para chefes). Aproxime-se da marca dourada e aperte '+keyName('execute')+' para recuperar até 35 de vida.</p>'+
   '<p><strong>Combo</strong> • Abates em até cinco segundos multiplicam os pontos até 10x. Uma execução vale dois na sequência. A cada três, ganhe até 15 de armadura e munição extra.</p></div>';
 panel('Guia do jogo',tabs+([body,tactics][tab]||''),[['Voltar',home]]);
 document.querySelectorAll('.guideTabs button').forEach((b,i)=>b.onclick=()=>{help(i);document.querySelectorAll('.guideTabs button')[i].focus()});
 if(tab>1)collection(tab===2)
}
function equip(i){
 if(!game.player.ammo[i]){sfx('empty');return}
 game.swapGun(i);play()
}
function tactical(){
 mode='map';release();audio.mode('pause');sfx('click');
 const count=game.secrets.filter(o=>o.found).length;
 const keys=[['#fff6cc','Você'],['#ff493e','Inimigo'],['#58f7bb','Aliado'],['#ff762a','Atalho'],['#83ef97','Vida'],['#74beff','Armadura'],['#ffc48d','Munição'],['#ffe578','Relíquia']];
 panel(game.name,'<div class="atlas"><canvas id="tactical" aria-label="Mapa da arena"></canvas>'+
   '<div class="itinerary"><div id="regions"></div><p id="routeHint"></p></div></div><div id="legend">'+
   keys.map(([color,name])=>'<span style="color:'+color+'">'+name+'</span>').join('')+'</div>'+
   '<p>Relíquias '+count+' / '+game.secrets.length+' • Atire nos selos dourados</p>',[['Voltar',play]]);
 const list=$('regions'),areas=game.layout.landmarks;
 function redraw(){
   const dest=game.destination;
   Array.from(list.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(dest===i)));
   setText('routeHint',dest===null?'Escolha um setor para marcar a rota.':areas[dest].hint+' Clique de novo para remover.');
   Render.radar(game,$('tactical'))
 }
 areas.forEach(({name,color},i)=>{
   const b=document.createElement('button');
   b.style.setProperty('--zone',color);
   b.innerHTML='<b>'+(i+1)+'</b>'+name+(i===game.region?'<small>Aqui</small>':'');
   b.onclick=()=>{sfx('click');game.markRegion(game.destination===i?null:i);redraw()};
   list.append(b);
 });
 $('tactical').onclick=e=>{
   const rect=e.currentTarget.getBoundingClientRect();
   const x=Math.floor((e.clientX-rect.left)*game.map[0].length/rect.width),y=Math.floor((e.clientY-rect.top)*game.map.length/rect.height);
   if(!game.map[y]?.[x])list.children[game.layout.zones[y][x]].click()
 };
 redraw()
}
function armory(){
 mode='arsenal';release();audio.mode('pause');sfx('click');
 const p=game.player;
 panel('Arsenal','<div class="arsenalGrid"><div id="armory"></div><p id="equipHint"></p></div>',[['Voltar',play]]);
 guns.forEach((gun,i)=>{
   const b=document.createElement('button');
   b.style.setProperty('--tint',gun.color);b.setAttribute('aria-label',gun.name);
   b.innerHTML='<span>'+gunKey(i)+'</span><small>'+(isFinite(ammoLeft(p,i))?ammoLeft(p,i):'∞')+'</small>';
   b.append(iconFor(i,true),gun.name);
   b.classList.toggle('selected',p.weapon===i);
   b.disabled=!p.ammo[i];
   b.onfocus=b.onmouseenter=()=>setText('equipHint',gun.info.replace(/sec\./gi,keyName('alt')));
   b.onclick=()=>equip(i);
   $('armory').appendChild(b);
 });
 $('armory').children[p.weapon].focus()
}
function syncBattleMusic(){
 audio.mode(game.enemies.some(e=>roster[e.kind].boss)?'boss':'play')
}
function pause(){
 if(mode!=='play')return;
 pausePanel()
}
function pausePanel(){
 mode='pause';release();audio.mode('pause');
 panel('Pausado',line('Horda '+game.wave,game.name)+line('Abates',game.player.kills)+line('Pontos',game.player.score)+line('Melhor combo',game.player.bestCombo)+
  controls.range.replace('<label ','<label class="quick" '),
  [['Continuar',play],['Configurações',settings],['Nova partida',start],['Menu',home]]);
 controls.quickSlider()
}
function finish(result){
 if(result==='next'){
   game=game.next();syncBattleMusic();updateBest();updateHUD();return
 }
 mode='dead';release();audio.mode('over');updateBest();
 panel('Você morreu',line('Horda '+game.wave,game.name)+line('Abates totais',game.player.kills)+line('Execuções',game.player.executions)+
 line('Pontos',game.player.score)+line('Melhor combo',game.player.bestCombo)+line('Relíquias',game.player.treasures)+line('Recorde','Horda '+best),
 [['De novo',start],['Menu',home]])
}
$('play').onclick=start;$('help').onclick=help;$('pause').onclick=pause;$('settings').onclick=settings;
window.addEventListener('blur',()=>{resetInput();pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
document.addEventListener('pointerlockchange',()=>{
 const was=locked;locked=document.pointerLockElement===world;
 resetLook();
 if(locked){
   retryCapture=false;
   if(mode!=='play'||!controls.captureMouse)document.exitPointerLock();
 }else if(was&&mode==='play')pause();
});
// Teclado, mouse e roda passam pelas mesmas ações, inclusive nos atalhos das armas.
function begin(code,action){
 if(!action)return;
 if(action==='pause'){pause();return}
 if(action==='map'){tactical();return}
 if(action==='arsenal'){armory();return}
 if(action==='mute'){toggleSound();return}
 if(action==='full'){full();return}
 if(action==='center'){game.player.pitch=0;return}
 if(action.startsWith('gun')){game.swapGun(Number(action.slice(3)));return}
 if(action==='next'||action==='prev'){game.cycle(action==='next'?1:-1);return}
 if(action==='skip'&&!game.rest)return;
 pressed.add(action);held.set(code,action)
}
function navigate(action){
 if(mode==='map'&&(action==='map'||action==='pause')||
    mode==='arsenal'&&(action==='arsenal'||action==='pause')||
    mode==='pause'&&action==='pause'){
   play();return true
 }
 if(mode==='arsenal'&&action?.startsWith('gun')){
   equip(Number(action.slice(3)));return true
 }
 return false
}
document.addEventListener('keydown',e=>{
 if(e.metaKey||e.altKey)return;
 const k=e.code,action=controls.action(k);
 if(mode==='play'){
   if(action||k==='Tab'||k==='Space'||k.startsWith('Arrow')||k==='Escape')e.preventDefault();
   if(!e.repeat)begin(k,k==='Escape'?'pause':action);
   return
 }
 if(!e.repeat&&mode!=='controls'){
   if(k==='Escape'){
     if(mode==='help')home();else navigate('pause');
     return
   }
   if(navigate(action)){e.preventDefault();return}
   if(mode==='menu'&&k==='Enter'&&document.activeElement===document.body){start();return}
   if((mode==='menu'||mode==='pause')&&!['Tab','Enter','Space'].includes(k)&&!k.startsWith('Arrow')){
     if(action==='mute'){toggleSound();return}
     if(action==='full'){full();return}
   }
 }
 if(mode==='arsenal'&&k.startsWith('Arrow')){
   e.preventDefault();
   const items=[...$('armory').children];
   let j=items.indexOf(document.activeElement);
   const inc={ArrowUp:-6,ArrowDown:6,ArrowLeft:-1,ArrowRight:1}[k];
   for(let n=0;n<items.length;n++){
     j=(j+items.length+inc)%items.length;
     if(!items[j].disabled){items[j].focus();break}
   }
   return
 }
 if(k==='Tab'&&!$('shade').hidden){
   const buttons=Array.from($('shade').querySelectorAll('input,button:enabled')),idx=buttons.indexOf(document.activeElement);
   buttons[(idx+(e.shiftKey?-1:1)+buttons.length)%buttons.length].focus();e.preventDefault()
 }
});
document.addEventListener('keyup',e=>held.delete(e.code));
document.addEventListener('contextmenu',e=>e.preventDefault());
// Sem captura, algumas janelas fornecem a posição do cursor, mas deltas zerados.
// Receba movimento também sobre o HUD e em navegadores que só enviam pointermove.
function look(e){
 if(mode!=='play'||game.execution){resetLook();return}
 const x=e.clientX,y=e.clientY;
 let dx=e.movementX||0,dy=e.movementY||0;
 if(!dx&&!dy&&lastMouse){
   dx=x-lastMouse.x;dy=y-lastMouse.y;
 }
 lastMouse={x,y};
 const gain=.0026*controls.sensitivity,p=game.player;
 p.a+=Art.clamp(dx,-360,360)*gain;
 p.pitch=Art.clamp(p.pitch+Art.clamp(dy,-360,360)*gain*(controls.inverse?1:-1),-.62,.62);
 if(locked||e.target?.closest?.('button')){edgeTurn=edgePitch=0;return}
 // Sem captura, as quatro bordas continuam o movimento com o cursor parado.
 const edge=(pos,size)=>{
   const band=Art.clamp(size*.045,18,54);
   return Art.clamp((pos-size+band)/band)-Art.clamp((band-pos)/band)
 };
 edgeTurn=edge(x,innerWidth);
 edgePitch=edge(y,innerHeight)*(controls.inverse?1:-1);
}
window.addEventListener('pointermove',e=>{
 if(mode==='play'&&e.pointerType!=='touch')pointerSample=e
},true);
window.addEventListener('mousemove',e=>{
 pointerSample=null;look(e)
},true);
document.addEventListener('mouseleave',resetLook);
document.addEventListener('mousedown',e=>{
 const code='Mouse'+e.button,action=controls.action(code);
 if(mode!=='play'){
   if(e.button>0&&!e.target.closest('button,input')&&navigate(action))e.preventDefault();
   return
 }
 if(e.target.closest('button'))return;
 e.preventDefault();
 if(e.button===0&&retryCapture&&!document.pointerLockElement){
   retryCapture=false;lock();return
 }
 if(!locked)world.focus({preventScroll:true});
 begin(code,action);
});
document.addEventListener('mouseup',e=>held.delete('Mouse'+e.button));
document.addEventListener('wheel',e=>{
 if(!e.deltaY)return;
 const code=e.deltaY>0?'WheelDown':'WheelUp',action=controls.action(code);
 if(mode==='play'){
   e.preventDefault();begin(code,action);held.delete(code)
 }else if(navigate(action))e.preventDefault()
},{passive:false});
function update(dt){
 if(!(dt>0))return;
 // O mousemove compatível já consumiu a amostra quando ambos são enviados.
 if(pointerSample){look(pointerSample);pointerSample=null}
 if(!locked&&!game.execution){
   const p=game.player,step=dt*controls.sensitivity;
   p.a+=edgeTurn*step*2.7;
   p.pitch=Art.clamp(p.pitch+edgePitch*step*1.7,-.62,.62);
 }
 const down=new Set(held.values());
 const key=id=>Number(down.has(id)||pressed.has(id));
 const input={
   jump:pressed.has('jump'),slide:pressed.has('slide'),execute:pressed.has('execute'),
   dash:pressed.has('dash'),skip:pressed.has('skip'),strafe:key('right')-key('left'),forward:key('forward')-key('back'),
   turn:key('turnRight')-key('turnLeft'),fire:key('fire'),alt:key('alt'),run:key('dash')
 };
 pressed.clear();
 while(dt>0){
   const time=Math.min(1/90,dt),result=game.tick(time,input);
   if(result!=='play'){finish(result);break}
   input.jump=input.dash=input.slide=input.execute=false;
   dt-=time;
 }
 if(mode==='play'){updateHUD();Render.draw(game)}
}
function animate(now){
 const dt=Math.min(.1,(now-previous)*.001);previous=now;
 if(mode==='menu'&&now-lastPaint>32){Render.menu(now*.001);lastPaint=now}
 else if(mode==='play')update(dt);
 else if(mode==='help'&&exhibit&&now-lastPaint>35){drawPreview(now);lastPaint=now}
 requestAnimationFrame(animate)
}
window.addEventListener('resize',()=>{if(mode==='menu'||mode==='help')Render.menu(0);else if(game)Render.draw(game)});
showBindings();visibility();Render.menu(0);requestAnimationFrame(animate);
})();
