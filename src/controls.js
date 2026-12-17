(() => {
'use strict';
const $=id=>document.getElementById(id);
const {guns}=window.Abismo;
const movement=[
 ['forward','Avançar','KeyW','ArrowUp'],['back','Recuar','KeyS','ArrowDown'],
 ['left','Ir à esquerda','KeyA'],['right','Ir à direita','KeyD'],
 ['jump','Saltar','Space'],['dash','Dash / Correr','Shift'],['slide','Deslizar','KeyC'],
 ['turnLeft','Girar à esquerda','ArrowLeft'],['turnRight','Girar à direita','ArrowRight'],['alt','Disparo secundário','Mouse2']
];
const actions=[
 ['fire','Atirar','Mouse0','KeyJ','Control'],['execute','Executar','KeyE'],
 ['center','Centralizar mira','KeyR'],['map','Mapa','KeyG'],['arsenal','Arsenal','Tab'],
 ['skip','Pular intervalo','Enter'],['pause','Pausar','KeyP'],['mute','Som','KeyM'],['full','Tela cheia','KeyF']
];
const weapons=guns.map(({name,key},i)=>['gun'+i,name,({';':'Semicolon',',':'Comma','.':'Period'})[key]||(/\d/.test(key)?'Digit':'Key')+key]);
const groups=[
 [movement,actions],
 [[['next','Próxima arma','KeyQ','WheelDown'],...weapons.slice(0,13)],
  [['prev','Arma anterior','WheelUp'],...weapons.slice(13)]]
];
const rows=groups.flat(2);
const names=Object.fromEntries(rows);
const defaults=()=>Object.fromEntries(rows.map(([id,name,...codes])=>[id,codes]));
const labels={
 Shift:'Shift',Control:'Ctrl',Space:'Espaço',Tab:'Tab',Enter:'Enter',Backspace:'Voltar',CapsLock:'Caps',
 ArrowUp:'Cima',ArrowDown:'Baixo',ArrowLeft:'Esq.',ArrowRight:'Dir.',PageUp:'PgUp',PageDown:'PgDn',
 Home:'Home',End:'End',Insert:'Ins',Delete:'Del',Mouse0:'Mouse 1',Mouse1:'Mouse 3',Mouse2:'Mouse 2',
 Mouse3:'Mouse 4',Mouse4:'Mouse 5',WheelUp:'Roda +',WheelDown:'Roda -',Backquote:'Crase',
 Backslash:'Barra inv.',BracketLeft:'[',BracketRight:']',Comma:',',Period:'.',Slash:'/',Quote:"'",
 Semicolon:';',Minus:'-',Equal:'=',IntlBackslash:'Barra',IntlRo:'Inter.',NumpadEnter:'Num Enter',
 NumpadAdd:'Num +',NumpadSubtract:'Num -',NumpadMultiply:'Num *',NumpadDivide:'Num /',NumpadDecimal:'Num .'
};
function label(code){
 return labels[code]??code.replace(/^(Key|Digit)/,'').replace('Numpad','Num ');
}
function supported(code){
 return typeof code==='string'&&(Object.hasOwn(labels,code)||/^(Key[A-Z]|Digit[0-9]|Numpad[0-9]|F[1-9]|F10)$/.test(code));
}
const normalize=code=>code.replace(/^(Control|Shift)(Left|Right)$/,'$1');
function valid(keys){
 const used=new Set();
 return rows.every(([id,name,...initial])=>Array.isArray(keys?.[id])&&keys[id].length===initial.length&&
   keys[id].every(k=>supported(k)&&!used.has(k)&&used.add(k)));
}
let keys=defaults(),inverse=false,captureMouse=true,sensitivity=1;
try{
 const data=JSON.parse(localStorage.getItem('abismoControles'));
 // Mantém os atalhos antigos, inclusive Mouse 2 se já tiver sido atribuído.
 if(data?.keys){
   const next=defaults(),used=new Set();
   for(const [id] of rows){
     const old=data.keys[id];
     if(!Array.isArray(old)||old.length!==next[id].length)continue;
     for(let j=0;j<old.length;j++)if(supported(old[j])&&!used.has(old[j])){
       next[id][j]=old[j];used.add(old[j])
     }
   }
   const missing=rows.filter(([id])=>!(id in data.keys));
   const spare=[...Object.values(defaults()).flat(),'Mouse1','Minus','Equal','Backquote','Slash'];
   for(const [id] of missing)next[id]=next[id].map(key=>{
     const choice=used.has(key)?spare.find(k=>!used.has(k)):key;
     used.add(choice);return choice;
   });
   if(valid(next))keys=next;
 }
 inverse=data?.inverse===true;
 captureMouse=data?.captureMouse!==false;
 sensitivity=Art.clamp(Number(localStorage.getItem('abismoMira'))||1,.35,2)
}catch{}
const bindings=new Map();
function index(){
 bindings.clear();
 for(const [id] of rows)for(const k of keys[id])bindings.set(k,id);
}
index();
function persist(){
 try{
   localStorage.setItem('abismoControles',JSON.stringify({keys,inverse,captureMouse}));
   localStorage.setItem('abismoMira',String(sensitivity));
   return true;
 }catch{return false}
}
function slider(value,onchange){
 const slider=$('sensitivity'),readout=$('sensValue');
 slider.value=Math.round(value*100);
 readout.textContent=slider.value+'%';
 slider.oninput=()=>{readout.textContent=slider.value+'%';onchange(Number(slider.value)/100)}
}
const range='<label for="sensitivity">Sensibilidade <span id="sensValue"></span></label>'+
  '<input id="sensitivity" type="range" min="35" max="200" step="5" aria-label="Sensibilidade do mouse">';
let capture=null,closeEditor=null,blockClick=false;
function edit(panel,done){
 let draft=structuredClone(keys),factor=sensitivity,tab=0;
 const html='<div class="mouseSettings">'+
   '<div class="lockRow"><label class="invert"><input type="checkbox" id="captureMouse"> Fixar câmera no mouse</label><button type="button" id="screenMode">Tela cheia</button></div>'+range+
   '<label class="invert"><input type="checkbox" id="invert"> Inverter eixo Y</label></div>'+
   '<div class="guideTabs" id="keyTabs"><button>Comandos</button><button>Armas</button></div>'+
   '<div id="bindings"></div><div id="keyHint" role="status"></div>';
 function close(save){
   capture=null;closeEditor=null;
   let saved=true;
   if(save){
     keys=draft;captureMouse=$('captureMouse').checked;inverse=$('invert').checked;sensitivity=factor;
     index();saved=persist();
   }
   done(saved)
 }
 closeEditor=()=>close(false);
 function reset(){
   draft=defaults();factor=1;$('captureMouse').checked=true;$('invert').checked=false;
   slider(factor,n=>factor=n);show('Padrão restaurado. Salve para aplicar.')
 }
 panel('Configurações',html,[['Salvar',()=>close(true)],['Restaurar padrão',reset],['Cancelar',closeEditor]]);
 $('captureMouse').checked=captureMouse;
 $('invert').checked=inverse;
 slider(factor,n=>factor=n);
 const tabs=Array.from($('keyTabs').children);
 tabs.forEach((b,i)=>b.onclick=()=>{tab=i;show()});
 function hint(text){$('keyHint').textContent=text}
 function show(message){
   tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===tab)));
   $('bindings').replaceChildren();
   for(const col of groups[tab]){
     const list=document.createElement('div');
     for(const [action,name] of col){
       const row=document.createElement('div'),title=document.createElement('span');
       row.className='binding';title.textContent=name;
       row.append(title);
       draft[action].forEach((code,i)=>{
         const key=document.createElement('button');
         key.textContent=label(code);key.dataset.binding=action+'-'+i;
         key.setAttribute('aria-label',name+' • '+label(code));
         key.onclick=()=>listen(key,action,i);
         row.appendChild(key)
       });
       list.append(row)
     }
     $('bindings').appendChild(list);
   }
   hint(message||'Clique em uma tecla para trocar. Esc sempre pausa o jogo.')
 }
 function listen(button,action,i){
   const old=draft[action][i];
   button.classList.add('listening');button.textContent='...';
   hint('Use uma tecla, botão ou roda do mouse. Esc cancela.');
   capture=raw=>{
     let message;
     if(raw!=='Escape'){
       const code=normalize(raw);
       if(!supported(code)){
         hint('Tecla reservada. Escolha outra ou aperte Esc.');return
       }
       if(code!==old){
         for(const [id] of rows){
           const j=draft[id].indexOf(code);
           if(j===-1)continue;
           draft[id][j]=old;
           message=names[action]+' • '+label(code)+'   /   '+names[id]+' • '+label(old);
           break;
         }
         draft[action][i]=code;
       }
     }
     capture=null;
     show(message);
     document.querySelector('[data-binding="'+action+'-'+i+'"]').focus({preventScroll:true})
   }
 }
 show()
}
// Ao capturar Mouse 1, o clique que termina a pressão não deve acionar outro botão.
document.addEventListener('mousedown',e=>{
 blockClick=false;
 if(!capture)return;
 e.preventDefault();e.stopImmediatePropagation();blockClick=e.button===0;capture('Mouse'+e.button);
},true);
document.addEventListener('click',e=>{
 if(blockClick&&e.detail){e.preventDefault();e.stopImmediatePropagation()}
 blockClick=false
},true);
document.addEventListener('wheel',e=>{
 if(capture&&e.deltaY){
   e.preventDefault();e.stopImmediatePropagation();capture(e.deltaY>0?'WheelDown':'WheelUp')
 }
},{capture:true,passive:false});
document.addEventListener('keydown',e=>{
 if(!closeEditor)return;
 if(capture||e.code==='Escape'){
   e.preventDefault();e.stopImmediatePropagation();
   if(!e.repeat){if(capture)capture(e.code);else closeEditor()}
 }
},true);
window.addEventListener('blur',()=>capture?.('Escape'));
window.Controls={
 edit,range,
 get sensitivity(){return sensitivity},
 get captureMouse(){return captureMouse},
 get inverse(){return inverse},
 quickSlider(){slider(sensitivity,n=>{sensitivity=n;persist()})},
 action:code=>bindings.get(normalize(code)),
 primary:id=>label(keys[id][0]),
 all:id=>keys[id].map(label).join(' / ')
};
})();
