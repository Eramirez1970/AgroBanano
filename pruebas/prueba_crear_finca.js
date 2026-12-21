const { JSDOM } = require('jsdom');const fs=require('fs');
const html=fs.readFileSync(__dirname + '/../prototipo/AgroBanano_prototipo.html','utf8').replace(/<script type="module">[\s\S]*?<\/script>/,'');
const err=[];const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://l.test/',beforeParse(w){w.requestAnimationFrame=f=>setTimeout(f,0);w.addEventListener('error',e=>err.push(e.message));w.confirm=()=>true;w.HTMLElement.prototype.scrollIntoView=()=>{};}});
const w=dom.window,$=i=>w.document.getElementById(i),t=i=>$(i).textContent.replace(/\s+/g,' ').trim();const esp=ms=>new Promise(x=>setTimeout(x,ms));
(async()=>{await esp(300);
 console.log('Opciones al inicio:',[...$('finca-sel').options].map(o=>o.text).join(' | '));
 // elegir "Agregar finca" desde el selector
 $('finca-sel').value='__nueva';$('finca-sel').dispatchEvent(new w.Event('change'));await esp(200);
 console.log('Vista:',w.location.hash,'| filas:',$('cf-flist').children.length);
 const r=$('cf-flist').lastElementChild;r.querySelector('.fx-n').value='Finca Chavela';r.querySelector('.fx-l').value='L01, L02, L03, L04';
 $('cf-form').dispatchEvent(new w.Event('input',{bubbles:true}));
 $('cf-form').dispatchEvent(new w.Event('submit',{cancelable:true}));await esp(300);
 console.log('Guardar:',t('cf-res'));
 console.log('Opciones:',[...$('finca-sel').options].map(o=>o.text).join(' | '),'| elegida:',$('finca-sel').selectedOptions[0].text);
 console.log('Lotes en patio:',[...$('p-lote').options].map(o=>o.value).join(','));
 // segunda finca sin lotes
 $('cf-fadd').click();await esp(50);const r2=$('cf-flist').lastElementChild;r2.querySelector('.fx-n').value='Finca Sin Lotes';$('cf-form').dispatchEvent(new w.Event('submit',{cancelable:true}));await esp(300);
 console.log('Con lote por defecto:',t('cf-res'),'| opciones:',[...$('finca-sel').options].map(o=>o.text).join(' | '),'| lotes:',[...$('p-lote').options].map(o=>o.value).join(','));
 // quitar la última
 $('cf-flist').lastElementChild.querySelector('.fx-del').click();$('cf-form').dispatchEvent(new w.Event('submit',{cancelable:true}));await esp(300);
 console.log('Tras quitar:',[...$('finca-sel').options].map(o=>o.text).join(' | '));
 console.log('ERRORES:',err.length?err:'ninguno');process.exit(0);})();
