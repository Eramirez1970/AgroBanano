const { JSDOM } = require('jsdom');const fs=require('fs');
const html=fs.readFileSync(__dirname + '/../prototipo/AgroBanano_prototipo.html','utf8').replace(/<script type="module">[\s\S]*?<\/script>/,'');
const err=[];const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://l.test/',beforeParse(w){w.requestAnimationFrame=f=>setTimeout(f,0);w.addEventListener('error',e=>err.push(e.message));w.confirm=()=>true;}});
const w=dom.window,$=i=>w.document.getElementById(i),t=i=>$(i).textContent.replace(/\s+/g,' ').trim();const esp=ms=>new Promise(x=>setTimeout(x,ms));
const sel=v=>{$('finca-sel').value=v;$('finca-sel').dispatchEvent(new w.Event('change'));};
(async()=>{await esp(300);
 console.log('Vista inicial:',w.document.querySelector('section.on').dataset.v,'| nav:',t('nav-g'));
 $('cf-demo').click();await esp(1200);console.log('Demo:',t('cf-demo-res'));
 console.log('Fincas:',[...$('finca-sel').options].map(o=>o.text).join(' | '),'| sub:',t('subt'));
 console.log('Panel F1:',t('pn-kpi').slice(0,120));
 sel('F2');await esp(200);console.log('Panel F2:',t('pn-kpi').slice(0,120),'| lotes tabla:',[...$('pn-tab').querySelectorAll('tbody th')].map(x=>x.textContent).join(','));
 sel('todas');await esp(200);console.log('Todas:',t('pn-kpi').slice(0,120),'| lotes:',[...$('pn-tab').querySelectorAll('tbody th')].map(x=>x.textContent).join(','));
 console.log('Aviso todas:',t('aviso'),'| guardar bloqueado:',$('p-guardar').disabled);
 sel('F1');await esp(200);w.location.hash='#ciclo';await esp(200);
 console.log('Alertas:',t('ci-alerta'));console.log('Fichas:',t('ci-fichas').slice(0,600));
 // registrar siembra nueva en F1 L02
 $('f-ciclo-lote').value='L02';$('f-ciclo-ha').value='5';$('f-ciclo-fecha').value='2026-03-01';$('form-ciclo').dispatchEvent(new w.Event('submit',{cancelable:true}));await esp(300);
 console.log('Tras siembra:',t('res-ciclo'),'|',[...$('ci-fichas').children].map(c=>c.textContent.replace(/\s+/g,' ')).find(x=>x.startsWith('L02')).slice(0,160));
 // config fincas
 w.location.hash='#config';await esp(100);console.log('Config fincas:',JSON.stringify($('cf-fincas').value));
 console.log('ERRORES:',err.length?err:'ninguno');process.exit(0);})();
