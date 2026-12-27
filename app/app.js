/* Banano IA · App piloto · plataforma web (fase 1 + paridad de módulos) */
{
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fx=(n,d=1)=>Number(n||0).toLocaleString('es-EC',{minimumFractionDigits:d,maximumFractionDigits:d});
const fechaLocal=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const hoy=fechaLocal(new Date());
const ahora=()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
function semanaISO(f){const [y,m,d]=f.split('-').map(Number);const t=new Date(Date.UTC(y,m-1,d));const dn=t.getUTCDay()||7;t.setUTCDate(t.getUTCDate()+4-dn);const y0=new Date(Date.UTC(t.getUTCFullYear(),0,1));return{anio:t.getUTCFullYear(),sem:Math.ceil(((t-y0)/864e5+1)/7)};}
const SEM=semanaISO(hoy);
const semKey=(a,s)=>a*100+s;
const semHoy=semKey(SEM.anio,SEM.sem);
const semMenos=(k,n)=>{let a=Math.floor(k/100),s=k%100-n;while(s<1){a--;s+=52;}return semKey(a,s);};
const semDif=(k1,k0)=>{let n=0,k=k1;while(k>k0&&n<200){k=semMenos(k,1);n++;}return n;};
const DEF=['Cicatriz de empaque','Cicatriz por fricción','Mancha de látex','Estropeo o golpe','Cuello roto','Dedo corto','Dedo deforme','Sobregrado','Madurez prematura','Daño de trips','Cochinilla','Pudrición de corona','Daño de cosecha','Racimo caído'];
const CINTAS=['amarilla','verde','azul','blanca','negra','morada','café','roja','naranja','gris','celeste','rosada'];
const LABORES=['Enfunde','Deshoje','Deshije','Apuntalamiento','Cosecha','Fumigación','Fertilización','Riego','Limpieza de drenajes','Empaque','Otra'];
const DEFAULT={finca:'Hacienda La Demo',empacadora:'Empacadora 1',lotes:['L01','L02','L03'],ha:{},empacadores:['EMP-1','EMP-2','EMP-3','EMP-4'],neto:41.5,tol:0.5,precio:7.25,raq:9.5,ratio:1.3,cintaBase:0,turnos:'Turno 1 06:00-14:00, Turno 2 14:00-22:00',lineas:['Línea 1','Línea 2'],cicloPrimera:40,cicloHijo:19};
let cfg={...DEFAULT},db=null,assets=null,sample=null;
const D={racimos:[],cajas:[],mermas:[],ordenes:[],calidad:[],enfunde:[],cosecha:[],caidos:[],foliar:[],auditoria:[],sanidad:[],labores:[],liquidaciones:[],etiquetas:[],siembras:[],aplicaciones:[],precios:[]};
const RAW={};
let J=null;
const deHoy=c=>D[c].filter(r=>r.fecha===hoy);
const cintaDe=k=>CINTAS[((k%100)-1+(+cfg.cintaBase||0)+1200)%12];
const sellada=()=>!!(J&&J.sellada);
const usd=lb=>lb/cfg.neto*cfg.precio;
/* ---------- fincas ---------- */
const FKEY='agrobanano_finca';let FSEL='';try{FSEL=localStorage.getItem(FKEY)||'';}catch{}
const fincas=()=>cfg.fincas&&cfg.fincas.length?cfg.fincas:[{id:'F1',nombre:cfg.finca||DEFAULT.finca,lotes:cfg.lotesBase||DEFAULT.lotes}];
const todas=()=>FSEL==='todas'&&fincas().length>1;
const fActual=()=>fincas().find(f=>f.id===FSEL)||fincas()[0];
const fNombre=id=>(fincas().find(f=>f.id===id)||fincas()[0]).nombre;
const fDe=r=>r.finca||fincas()[0].id;
function actualizarLotes(){if(!todas()&&!fincas().some(f=>f.id===FSEL))FSEL=fincas()[0].id;
  cfg.lotes=todas()?fincas().flatMap(f=>f.lotes.map(l=>f.nombre+' · '+l)):[...fActual().lotes];}
function filtrar(c){const arr=RAW[c]||[];if(todas()){D[c]=arr.map(r=>r.lote!=null?{...r,lote:fNombre(fDe(r))+' · '+r.lote}:r);}else{const id=fActual().id;D[c]=arr.filter(r=>fDe(r)===id);}}
const jornadaId=()=>fActual().id===fincas()[0].id?hoy:hoy+'_'+fActual().id;
const minDe=h=>{const m=/^(\d{1,2}):(\d{2})/.exec(h||'');return m?+m[1]*60+ +m[2]:null;};
function turnos(){const out=[];for(const t of String(cfg.turnos||'').split(',')){const m=/^(.*?)\s*(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})\s*$/.exec(t.trim());if(m)out.push({n:m[1]||'Turno '+(out.length+1),ini:minDe(m[2]),fin:minDe(m[3]),txt:m[2]+' a '+m[3]});}return out.length?out:[{n:'Jornada',ini:0,fin:1440,txt:'todo el día'}];}
function turnoDe(h){const m=minDe(h);if(m==null)return turnos()[0].n;for(const t of turnos()){if(t.ini<t.fin?(m>=t.ini&&m<t.fin):(m>=t.ini||m<t.fin))return t.n;}return 'Fuera de turno';}
const turnoReg=r=>r.turno||turnoDe(r.hora);
let ultAct=0,enLinea=false;

/* ---------- navegación por áreas ---------- */
const AREAS=[
 ['Indicadores',[['panel','Así va el día'],['turnos','Turnos y ranking'],['semana','Semana y dólar por caja'],['pregunta','Pregúntale a tu finca']]],
 ['Empacadora',[['etiquetas','Etiquetas QR'],['patio','Patio con IA'],['merma','Merma'],['cajas','Cajas'],['calidad','Calidad de cajas'],['orden','Orden de corte']]],
 ['Campo',[['ciclo','Ciclo del lote'],['enfunde','Enfunde y cintas'],['aplicaciones','Aplicaciones (agroquímicos)'],['inventario','Inventario y proyección'],['cosecha','Cosecha'],['caidos','Racimos caídos'],['foliar','Emisión foliar'],['auditoria','Auditoría con foto'],['sanidad','Sanidad y Sigatoka']]],
 ['Personal',[['labores','Labores y costos']]],
 ['Productores',[['liquidacion','Liquidación']]],
 ['Configuración',[['config','Configuración']]]
];
const vistas=AREAS.flatMap(a=>a[1].map(x=>x[0]));
const AICON={
 'Indicadores':'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
 'Empacadora':'<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
 'Campo':'<path d="M12 21c0-6 3-10 8-12-1 6-4 10-8 12zM12 21c0-5-2-8-7-10 1 5 3 8 7 10z"/><path d="M12 21V11"/>',
 'Personal':'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14.5c2.4.2 4 1.8 4.5 4.5"/>',
 'Productores':'<path d="M3 8h11v8H3zM14 11h4l3 3v2h-7z"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  'Más':'<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
 'Configuración':'<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>'};
const ACORTO2={};
const ACORTO={'Indicadores':'Resumen','Empacadora':'Empaque','Configuración':'Ajustes'};
const icono=n=>`<span class="ic" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${AICON[n]||''}</svg></span>`;
function ruta(){
  const v=vistas.includes(location.hash.slice(1))?location.hash.slice(1):'panel';
  const area=AREAS.find(a=>a[1].some(x=>x[0]===v));
  const ix=AREAS.indexOf(area);$('nav-g').innerHTML=AREAS.map((a,i)=>`<a href="#${a[1][0][0]}" class="${i>=4?'extra':''}" aria-current="${a===area?'page':'false'}">${icono(a[0])}<span class="lg">${esc(a[0])}</span><span class="sh">${esc(ACORTO[a[0]]||a[0])}</span></a>`).join('')+`<button type="button" class="mas" aria-expanded="false" aria-current="${ix>=4?'page':'false'}">${icono('Más')}<span>Más</span></button>`;$('nav-g').classList.remove('abierto');
  $('nav-s').innerHTML=`<span class="sn-area" aria-hidden="true">${icono(area[0])}${esc(area[0])}</span>`+area[1].map(([k,n])=>`<a href="#${k}" aria-current="${k===v?'page':'false'}">${esc(n)}</a>`).join('');
  $('subnav-w').style.display=area[1].length>1?'':'none';
  requestAnimationFrame(()=>document.querySelectorAll('#nav-g a[aria-current=page],#nav-s a[aria-current=page]').forEach(a=>{const n=a.parentElement;if(n.scrollWidth>n.clientWidth)n.scrollLeft=a.offsetLeft-n.offsetLeft-(n.clientWidth-a.offsetWidth)/2;}));
  document.querySelectorAll('section[data-v]').forEach(s=>s.classList.toggle('on',s.dataset.v===v));
  if(['inventario','semana','panel','turnos','etiquetas','ciclo'].includes(v))pintar();
}

/* ---------- secciones generadas ---------- */
const main=document.querySelector('main');
function seccion(id,titulo,desc,html){const s=document.createElement('section');s.dataset.v=id;s.innerHTML=`<div><h1 style="font-size:32px">${esc(titulo)}</h1><p class="mut" style="margin:4px 0 0">${esc(desc)}</p></div>`+html;main.appendChild(s);return s;}

/* Formularios por esquema (módulos de registro) */
const opt=a=>a.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('');
const MODS={
 ciclo:{col:'siembras',t:'Ciclo del lote',d:'Desde la siembra hasta la cosecha. La primera cosecha llega a unas 40 semanas; después, cada hijo elegido da otra cosecha a unas 19 semanas. Los tiempos se ajustan en Configuración.',
  campos:[['fecha','Fecha de siembra o renovación','date'],['lote','Lote','lote'],['tipo','Tipo','sel',['Siembra nueva','Resiembra','Renovación']],['ha','Hectáreas','number'],['variedad','Variedad','text']],
  fila:r=>`<strong>${esc(r.lote)}</strong> · ${esc(r.tipo)} · ${fx(r.ha,1)} ha${r.variedad?' · '+esc(r.variedad):''}`},
 orden:{col:'ordenes',t:'Orden de corte',d:'Lo que pide la exportadora para cada día de proceso. El avance se mide con las cajas registradas.',
  campos:[['fecha','Fecha de proceso','date'],['cliente','Exportadora o cliente','text'],['tipo','Tipo de caja','text','22XU'],['marca','Marca','text'],['cajas','Cajas solicitadas','number']],
  fila:r=>{const hechas=D.cajas.filter(c=>c.fecha===r.fecha).length;const p=r.cajas?Math.min(100,hechas/r.cajas*100):0;return `<strong>${esc(r.fecha)}</strong> · ${esc(r.cliente)} · ${esc(r.tipo)} ${esc(r.marca)} · ${hechas} de ${esc(r.cajas)} cajas <span class="pill ${p>=100?'ok':p>=60?'warn':'bad'}">${fx(p,0)} %</span>`;}},
 enfunde:{col:'enfunde',t:'Enfunde y cintas',d:'Racimos enfundados por lote y semana. Cada semana tiene su color de cinta; con eso el sistema sabe la edad de cada racimo.',
  campos:[['fecha','Fecha','date'],['lote','Lote','lote'],['cantidad','Racimos enfundados','number'],['enfundador','Enfundador','text']],
  calc:v=>({cinta:cintaDe(semKey(...Object.values(semanaISO(v.fecha))))}),
  fila:r=>`<strong>${esc(r.lote)}</strong> · semana ${esc(r.sem%100)} · cinta ${esc(r.cinta)} · ${esc(r.cantidad)} racimos · ${esc(r.enfundador||'')}`},
 cosecha:{col:'cosecha',t:'Cosecha',d:'Racimos cortados por lote y por semana de enfunde (la cinta). Con esto se calcula el recobro de cinta.',
  campos:[['fecha','Fecha','date'],['lote','Lote','lote'],['cintaSem','Semana de enfunde (cinta)','number'],['racimos','Racimos cortados','number'],['cuadrilla','Cuadrilla','text']],
  calc:v=>({cinta:cintaDe(semKey(SEM.anio,+v.cintaSem)),edad:semDif(semHoy,semKey(+v.cintaSem>SEM.sem?SEM.anio-1:SEM.anio,+v.cintaSem))}),
  fila:r=>`<strong>${esc(r.lote)}</strong> · cinta ${esc(r.cinta)} (sem ${esc(r.cintaSem)}, ${esc(r.edad)} semanas) · ${esc(r.racimos)} racimos · ${esc(r.cuadrilla||'')}`},
 aplicaciones:{col:'aplicaciones',t:'Aplicaciones de agroquímicos',d:'Cada fumigación, fertilización o herbicida por lote, con su dosis. Los días de carencia avisan qué lotes no se pueden cosechar ni entrar todavía.',
  campos:[['fecha','Fecha','date'],['lote','Lote','lote'],['tipo','Tipo','sel',['Fumigación','Fertilización','Herbicida','Otro']],['producto','Producto','text'],['dosis','Dosis','number'],['unidad','Unidad','sel',['L/ha','cc/ha','kg/ha','g/ha']],['area','Hectáreas aplicadas','number'],['carencia','Días sin cosechar ni entrar','number',0],['responsable','Responsable','text']],
  calc:v=>({hasta:fechaLocal(new Date(new Date(v.fecha+'T12:00:00').getTime()+(+v.carencia||0)*864e5))}),
  fila:r=>`<strong>${esc(r.lote)}</strong> · ${esc(r.tipo)} · ${esc(r.producto)} ${fx(r.dosis,2)} ${esc(r.unidad)} · ${fx(r.area,1)} ha${+r.carencia?` · <span class="pill ${r.hasta>hoy?'warn':'ok'}">sin cosechar hasta ${esc(r.hasta)}</span>`:''}${r.responsable?' · '+esc(r.responsable):''}`},
 caidos:{col:'caidos',t:'Racimos caídos',d:'Cada racimo que se cae en el campo, con su causa. Es pérdida antes de llegar a la empacadora.',
  campos:[['fecha','Fecha','date'],['lote','Lote','lote'],['cintaSem','Semana de enfunde (cinta)','number'],['cantidad','Racimos caídos','number'],['causa','Causa','sel',['Viento','Peso del racimo','Sin apuntalar','Enfermedad','Robo o extravío','Otra']]],
  fila:r=>`<strong>${esc(r.lote)}</strong> · ${esc(r.cantidad)} caídos · cinta sem ${esc(r.cintaSem)} · ${esc(r.causa)}`},
 foliar:{col:'foliar',t:'Emisión foliar',d:'Hojas nuevas por planta entre dos inspecciones. Una emisión baja avisa estrés o enfermedad.',
  campos:[['fecha','Fecha','date'],['lote','Lote','lote'],['planta','Planta (número)','number'],['hAnt','Hojas en la inspección anterior','number'],['hAct','Hojas hoy','number'],['dias','Días desde la inspección anterior','number','7']],
  calc:v=>({emision:(+v.hAct-+v.hAnt)/((+v.dias||7)/7)}),
  fila:r=>`<strong>${esc(r.lote)}</strong> · planta ${esc(r.planta)} · ${fx(r.emision,2)} hojas por semana <span class="pill ${r.emision>=0.8?'ok':r.emision>=0.5?'warn':'bad'}">${r.emision>=0.8?'normal':r.emision>=0.5?'baja':'muy baja'}</span>`},
 labores:{col:'labores',t:'Labores y costos',d:'Qué hizo cada trabajador, en qué lote y cuánto cuesta. Alimenta el costo por lote y el dólar por caja.',
  campos:[['fecha','Fecha','date'],['trabajador','Trabajador','text'],['labor','Labor','sel',LABORES],['lote','Lote','lote'],['cantidad','Cantidad','number'],['unidad','Unidad','sel',['jornal','hectárea','planta','racimo','hora','caja']],['tarifa','Tarifa por unidad (USD)','number']],
  calc:v=>({valor:(+v.cantidad||0)*(+v.tarifa||0)}),
  fila:r=>`<strong>${esc(r.trabajador)}</strong> · ${esc(r.labor)} · ${esc(r.lote)} · ${fx(r.cantidad,1)} ${esc(r.unidad)} · <strong>$${fx(r.valor,2)}</strong>`},
 liquidacion:{col:'liquidaciones',t:'Liquidación al productor',d:'Lo que se paga a cada productor por la fruta de la semana: cajas recibidas, precio, bonificación, descuentos y retención.',
  campos:[['semana','Semana','number',String(SEM.sem)],['productor','Productor','text'],['cajasOrden','Cajas en la orden','number'],['cajasRec','Cajas recibidas','number'],['precio','Precio por caja (USD)','number','7.25'],['bonif','Bonificación por caja (USD)','number','0'],['carton','Descuento cartón y materiales (USD)','number','0'],['transporte','Transporte (USD)','number','0'],['anticipo','Anticipos (USD)','number','0'],['retPct','Retención (%)','number','1']],
  calc:v=>{const bruto=(+v.cajasRec||0)*((+v.precio||0)+(+v.bonif||0));const base=bruto-(+v.carton||0)-(+v.transporte||0);const ret=base*(+v.retPct||0)/100;return{bruto,ret,total:base-ret-(+v.anticipo||0),cumple:(+v.cajasOrden)?(+v.cajasRec)/(+v.cajasOrden)*100:null};},
  fila:r=>`<strong>${esc(r.productor)}</strong> · semana ${esc(r.semana)} · ${esc(r.cajasRec)} de ${esc(r.cajasOrden)} cajas · bruto $${fx(r.bruto,2)} · retención $${fx(r.ret,2)} · <strong>a pagar $${fx(r.total,2)}</strong> <button class="chip" data-copiar="${esc(r.id)}">Copiar resumen</button>`}
};
function formMod(k){
  const m=MODS[k];
  const campos=m.campos.map(([n,l,tipo,def])=>{
    const id=`f-${k}-${n}`;
    if(tipo==='lote')return `<label>${esc(l)}<select id="${id}" data-lotes="1" required></select></label>`;
    if(tipo==='sel')return `<label>${esc(l)}<select id="${id}" required>${opt(def)}</select></label>`;
    if(tipo==='date')return `<label>${esc(l)}<input id="${id}" type="date" value="${hoy}" required></label>`;
    if(tipo==='number')return `<label>${esc(l)}<input id="${id}" type="number" step="any" inputmode="decimal" ${def!=null?`value="${esc(def)}"`:''} required></label>`;
    return `<label>${esc(l)}<input id="${id}" type="text" ${def?`value="${esc(def)}"`:''} ${n==='enfundador'||n==='cuadrilla'||n==='marca'||n==='variedad'||n==='responsable'?'':'required'}></label>`;
  }).join('');
  const s=seccion(k,m.t,m.d,`<form class="card" id="form-${k}"><div class="grid2">${campos}</div><button class="btn k" type="submit" data-bloq="1">Guardar</button><p class="mut" id="res-${k}" style="margin:0"></p></form>${k==='enfunde'?'<div class="card" id="cintas-cal"></div>':''}<div class="card"><h2 style="font-size:20px">Últimos registros</h2><div id="lista-${k}" class="lista"></div></div>`);
  s.querySelector('form').addEventListener('submit',async e=>{
    e.preventDefault();if(!db){$(`res-${k}`).textContent='Sin conexión a la base de datos.';return;}
    const v={};for(const [n,,tipo] of m.campos){const el=$(`f-${k}-${n}`);v[n]=tipo==='number'?parseFloat(el.value):el.value.trim();}
    const fecha=v.fecha||hoy;if(fecha===hoy&&sellada()){$(`res-${k}`).textContent='La jornada de hoy está sellada.';return;}
    const w=semanaISO(fecha);
    try{await db.collection(m.col).add({...v,fecha,sem:semKey(w.anio,w.sem),hora:ahora(),creado:Date.now(),...(m.calc?m.calc(v):{})});
      $(`res-${k}`).textContent='Guardado.';for(const [n,,tipo,def] of m.campos){if(n==='fecha'||tipo==='lote'||tipo==='sel'||n==='tipo'||n==='semana')continue;const el=$(`f-${k}-${n}`);el.value=def??'';}}
    catch(err){$(`res-${k}`).textContent=err?.code==='quota_exceeded'?'La base de datos está llena.':'No se pudo guardar.';}
  });
}
Object.keys(MODS).forEach(formMod);
const carencias=()=>{const m={};for(const a of D.aplicaciones){if(a.hasta&&a.hasta>hoy&&(!m[a.lote]||a.hasta>m[a.lote].hasta))m[a.lote]=a;}return Object.values(m).sort((a,b)=>a.hasta<b.hasta?-1:1);};
(()=>{const f=document.querySelector('section[data-v="aplicaciones"] form');f.insertAdjacentHTML('beforebegin','<div class="card"><h2 style="font-size:20px">Lotes en carencia</h2><div id="ap-alerta" class="lista"></div></div>');
  const fc=$('form-cosecha');fc.insertAdjacentHTML('beforeend','<p class="pill warn" id="co-carencia" hidden style="margin:0"></p>');
  const av=()=>{const l=$('f-cosecha-lote').value;const c=carencias().find(x=>x.lote===l);const el=$('co-carencia');el.hidden=!c;if(c)el.textContent=`Atención: ${l} tiene ${c.tipo.toLowerCase()} con ${c.producto}; no cosechar hasta ${c.hasta}.`;};
  $('f-cosecha-lote').addEventListener('change',av);addEventListener('agro-repinta',av);})();
(()=>{const s=document.querySelector('section[data-v="ciclo"]');const f=s.querySelector('form');
  f.insertAdjacentHTML('beforebegin','<div class="card"><h2 style="font-size:20px">Próximas cosechas</h2><div id="ci-alerta" class="lista"></div></div><div class="grid2" id="ci-fichas" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr))"></div>');
  f.insertAdjacentHTML('afterbegin','<h2 style="font-size:20px">Registrar siembra o renovación</h2>');})();
const DIA=864e5;const fechaD=f=>new Date(f+'T12:00:00');const masSem=(f,w)=>{const d=fechaD(f);d.setDate(d.getDate()+Math.round(w*7));return fechaLocal(d);};
function ciclo(){const P=+cfg.cicloPrimera||40,S=+cfg.cicloHijo||19,hoyD=fechaD(hoy);
  return cfg.lotes.map(l=>{const sb=D.siembras.filter(x=>x.lote===l).sort((a,b)=>a.fecha<b.fecha?1:-1)[0];
    const lab=n=>[...D.labores.filter(x=>x.lote===l&&x.labor===n),...D.aplicaciones.filter(x=>x.lote===l&&x.tipo===n)].sort((a,b)=>a.fecha<b.fecha?1:-1);
    const ult=n=>{const a=lab(n);return a[0]?a[0].fecha:null;};const cnt=n=>lab(n).filter(x=>(hoyD-fechaD(x.fecha))/DIA<=56).length;
    const cos=D.cosecha.filter(x=>x.lote===l&&(hoyD-fechaD(x.fecha))/DIA<=28).reduce((a,x)=>a+(+x.racimos||0),0);
    const o={lote:l,abono:ult('Fertilización'),nAbono:cnt('Fertilización'),fumi:ult('Fumigación'),nFumi:cnt('Fumigación'),deshije:ult('Deshije'),cos};
    if(!sb)return o;const ed=(hoyD-fechaD(sb.fecha))/DIA/7;o.sb=sb;o.edad=Math.floor(ed);
    if(ed<P){o.gen=1;o.etapa='Crecimiento';o.prox=masSem(sb.fecha,P);o.pct=ed/P*100;}
    else{const k=Math.floor((ed-P)/S)+1;o.gen=k+1;o.etapa='En producción';o.prox=masSem(sb.fecha,P+k*S);o.pct=(ed-P-(k-1)*S)/S*100;}
    o.faltan=Math.max(0,Math.ceil((fechaD(o.prox)-hoyD)/DIA/7));return o;});}
document.addEventListener('click',e=>{const b=e.target.closest('[data-copiar]');if(!b)return;const r=D.liquidaciones.find(x=>x.id===b.dataset.copiar);if(!r)return;
  const txt=`Liquidación semana ${r.semana} - ${r.productor}\nCajas recibidas: ${r.cajasRec} de ${r.cajasOrden}\nPrecio: $${fx(r.precio,2)} + bonificación $${fx(r.bonif,2)}\nBruto: $${fx(r.bruto,2)}\nCartón y materiales: -$${fx(r.carton,2)}\nTransporte: -$${fx(r.transporte,2)}\nRetención (${fx(r.retPct,1)} %): -$${fx(r.ret,2)}\nAnticipos: -$${fx(r.anticipo,2)}\nTOTAL A PAGAR: $${fx(r.total,2)}`;
  navigator.clipboard?.writeText(txt).then(()=>{b.textContent='Copiado';},()=>{b.textContent='No se pudo copiar';});});

/* Inventario y proyección */
seccion('inventario','Inventario y proyección','Racimos en pie por lote y cinta: enfundados menos caídos menos cosechados. La proyección de cajas es estimada.',
 `<div class="grid2" id="inv-kpi"></div><div class="card"><h2 style="font-size:20px">Racimos en pie por cinta</h2><div class="scroll"><table id="inv-tab" style="width:100%;border-collapse:collapse;font-size:14px;min-width:720px"></table></div><p class="mut" style="margin:0">Listo para corte: 11 a 13 semanas desde el enfunde. Más de 13 semanas: riesgo de sobregrado. Ajusta la edad de corte con tu técnico.</p></div>`);

/* Calidad de cajas */
seccion('calidad','Calidad de cajas','Evaluación de cajas por despacho. Las dos fotos son obligatorias y la IA revisa la caja abierta.',
 `<form class="card" id="q-form"><div class="grid2">
  <label>Marca<input id="q-marca" type="text" required></label><label>Cliente<input id="q-cliente" type="text" required></label>
  <label>Contenedor o placa<input id="q-cont" type="text" required></label><label>Destino o puerto<input id="q-dest" type="text" required></label>
  <label>Peso de la caja (lb)<input id="q-peso" type="number" step="0.1" required></label><label>Color del embalador<input id="q-color" type="text"></label>
  <label>Clústeres<input id="q-clus" type="number" step="1" required></label><label>Largo mínimo (pulg)<input id="q-lmin" type="number" step="0.1" required></label>
  <label>Largo máximo (pulg)<input id="q-lmax" type="number" step="0.1" required></label><label>Calibre mínimo<input id="q-cmin" type="number" step="1" required></label>
  <label>Calibre máximo<input id="q-cmax" type="number" step="1" required></label><label>Defecto (opcional)<select id="q-def"><option value="">Ninguno</option>${opt(DEF)}</select></label></div>
  <div class="row"><label class="btn o" style="flex:1 1 200px;flex-direction:row;justify-content:center;align-items:center;color:var(--ink)">Foto caja cerrada<input id="q-f1" type="file" accept="image/*" capture="environment" style="position:absolute;left:-9999px"></label>
  <label class="btn o" style="flex:1 1 200px;flex-direction:row;justify-content:center;align-items:center;color:var(--ink)">Foto caja abierta<input id="q-f2" type="file" accept="image/*" capture="environment" style="position:absolute;left:-9999px"></label></div>
  <p class="mut" id="q-est" style="margin:0">Faltan las dos fotos.</p>
  <button class="btn k" type="submit" data-bloq="1">Guardar evaluación</button></form>
  <div class="card"><h2 style="font-size:20px">Evaluaciones recientes</h2><div id="q-lista" class="lista"></div></div>`);

/* Auditoría con foto */
seccion('auditoria','Auditoría con foto','El técnico toma la foto de la planta y toca donde ve el problema. La IA también sugiere qué está mal.',
 `<div class="row"><div class="card" style="flex:3 1 460px">
  <div class="grid2"><label>Lote<select id="a-lote" data-lotes="1"></select></label><label>Labor auditada<select id="a-labor">${opt(LABORES)}</select></label></div>
  <label class="btn y" style="flex-direction:row;justify-content:center;align-items:center;color:#15201A">Tomar o subir foto<input id="a-file" type="file" accept="image/*" capture="environment" style="position:absolute;left:-9999px"></label>
  <div id="a-foto" style="position:relative;border-radius:12px;background:#22302A;min-height:220px;overflow:hidden;cursor:crosshair"></div>
  <div class="row" id="a-cats"></div>
  <p class="mut" style="margin:0">Elige el tipo de hallazgo y toca la foto donde lo ves. Toca una marca para quitarla.</p></div>
  <div class="card" style="flex:2 1 300px"><button class="btn" type="button" id="a-ia" disabled>Sugerir hallazgos con IA</button><p class="mut" id="a-iares" style="margin:0"></p>
  <label>Observaciones<textarea id="a-obs" rows="3"></textarea></label><button class="btn k" id="a-guardar" data-bloq="1">Guardar auditoría</button><p class="mut" id="a-est" style="margin:0"></p></div></div>
  <div class="card"><h2 style="font-size:20px">Auditorías recientes</h2><div id="a-lista" class="lista"></div></div>`);

/* Sanidad */
seccion('sanidad','Sanidad y Sigatoka','Foto de la hoja: la IA estima el grado de Sigatoka y otras plagas. El técnico confirma.',
 `<div class="row"><div class="card" style="flex:3 1 460px"><div class="grid2"><label>Lote<select id="s-lote" data-lotes="1"></select></label><label>Planta<input id="s-planta" type="number" step="1"></label><label>Hojas funcionales<input id="s-hf" type="number" step="1"></label></div>
  <label class="btn y" style="flex-direction:row;justify-content:center;align-items:center;color:#15201A">Foto de la hoja<input id="s-file" type="file" accept="image/*" capture="environment" style="position:absolute;left:-9999px"></label>
  <div id="s-foto" style="border-radius:12px;background:#22302A;min-height:200px;overflow:hidden;display:grid;place-items:center;color:#C9D3C8">Sin foto</div></div>
  <div class="card" style="flex:2 1 300px"><button class="btn" id="s-ia" disabled>Analizar hoja con IA</button><p class="mut" id="s-iares" style="margin:0"></p>
  <label>Grado de Sigatoka (0 a 6)<input id="s-grado" type="number" min="0" max="6" step="1"></label><label>Otras plagas o daños<input id="s-otras" type="text"></label>
  <button class="btn k" id="s-guardar" data-bloq="1">Guardar</button><p class="mut" id="s-est" style="margin:0"></p></div></div>
  <div class="card"><h2 style="font-size:20px">Registros recientes</h2><div id="s-lista" class="lista"></div></div>`);

/* Panel del día */
seccion('panel','Así va el día','Todo lo de hoy en un vistazo: racimos, cajas, merma y dinero. Se actualiza solo mientras registran.',
 `<div class="hero" id="pn-hero"></div><div class="card" style="gap:12px"><h2 style="font-size:20px">Hoy, en un solo flujo</h2><div class="flujo" id="pn-flujo"></div></div><div class="vivo" id="pn-vivo"><i></i><span>Conectando…</span></div><div class="grid2" id="pn-kpi"></div><div class="card" style="gap:14px"><div class="row" style="justify-content:space-between;align-items:center"><h2 style="font-size:20px">La semana</h2><label style="flex-direction:row;align-items:center;gap:8px">Semana<select id="sm-sel"></select></label></div><div class="grid2" id="sm-kpi"></div><div><div class="mut" style="font-weight:600;margin-bottom:6px">Racimos enfundados por semana</div><div id="sm-graf"></div></div><form class="row" id="pr-form" style="align-items:flex-end"><label style="flex:1 1 200px">Precio de la caja esta semana (USD)<input id="pr-val" type="number" step="0.01" min="0" inputmode="decimal" required></label><button class="btn o" type="submit" data-bloq="1">Guardar precio</button></form><p class="mut" id="pr-res" style="margin:0">Lo escribe el productor o la exportadora cada semana. La app muestra cuánto subió o bajó.</p></div><div class="card"><h2 style="font-size:20px">Cada lote, medido antes de la piscina</h2><div class="scroll"><table id="pn-tab" style="width:100%;border-collapse:collapse;font-size:14px;min-width:760px"></table></div><p class="mut" style="margin:0">Exacto por racimo registrado. La merma prevista sale de los defectos confirmados y de los rechazos.</p></div><div class="card" id="pn-acta"></div>`);

$('sm-sel').addEventListener('change',()=>pintar());
$('pr-form').addEventListener('submit',async e=>{e.preventDefault();if(!db)return;const v=parseFloat($('pr-val').value);if(!(v>=0)){$('pr-res').textContent='Escribe un precio válido.';return;}
  try{await db.collection('precios').add({fecha:hoy,sem:semHoy,hora:ahora(),creado:Date.now(),precio:v});$('pr-val').value='';$('pr-res').textContent='Precio guardado para la semana '+SEM.sem+'.';}catch{$('pr-res').textContent='No se pudo guardar.';}});
/* Turnos y ranking */
seccion('turnos','Turnos y ranking','Cómo rinde cada turno, cada embalador y cada línea. Se actualiza solo mientras registran.',
 `<div class="row" style="align-items:center;justify-content:space-between"><div class="vivo" id="tr-vivo"><i></i><span>Conectando…</span></div><label style="flex-direction:row;align-items:center;gap:8px">Periodo<select id="tr-per"><option value="hoy">Hoy</option><option value="sem">Esta semana</option></select></label></div>
  <div class="grid2" id="tr-turnos"></div>
  <div class="grid2" id="tr-dest"></div>
  <div class="card"><h2 style="font-size:20px">Ranking de embaladores</h2><div class="scroll"><table id="tr-emp" style="width:100%;border-collapse:collapse;font-size:14px;min-width:720px"></table></div><p class="mut" style="margin:0">Ordenado por cajas en rango: rápido y sin regalar fruta. Cajas por hora = cajas entre su primera y su última caja de cada día.</p></div>
  <div class="card"><h2 style="font-size:20px">Líneas de empaque</h2><div id="tr-lin" class="lista"></div></div>`);
$('tr-per').addEventListener('change',()=>pintar());

/* Etiquetas QR */
seccion('etiquetas','Etiquetas QR','Imprime las etiquetas antes del corte. Cada racimo lleva la suya desde el lote, así el convoy puede llegar mezclado y el patio igual sabe de qué lote es.',
 `<form class="card" id="e-form"><div class="grid2">
  <label>Lote<select id="e-lote" data-lotes="1" required></select></label>
  <label>Fecha de corte<input id="e-fecha" type="date" value="${hoy}" required></label>
  <label>Cinta<select id="e-cinta">${opt(CINTAS)}</select></label>
  <label>Cantidad de etiquetas<input id="e-cant" type="number" min="1" max="300" step="1" value="40" required></label>
  <label>Tamaño de etiqueta<select id="e-tam"><option value="50x30">50 x 30 mm (térmica)</option><option value="100x50">100 x 50 mm (térmica)</option><option value="a4">Hoja A4 (impresora normal)</option></select></label>
  </div><p class="mut" id="e-sig" style="margin:0"></p>
  <button class="btn k" type="submit" data-bloq="1">Generar e imprimir</button><p class="mut" id="e-res" style="margin:0"></p></form>
  <div class="card"><h2 style="font-size:20px">Vista previa</h2><div id="e-prev" class="etq-prev"><div class="mut">Genera etiquetas para verlas aquí.</div></div></div>
  <div class="card"><h2 style="font-size:20px">Etiquetas impresas</h2><div id="e-lista" class="lista"></div><p class="mut" style="margin:0">En el patio, la foto del racimo lee el QR y llena el lote solo (en Chrome de Android). Si no lo lee, se elige el lote a mano.</p></div>`);
const mmdd=f=>f.slice(5,7)+f.slice(8,10);
function sigNum(lote,fecha){return D.etiquetas.filter(e=>e.lote===lote&&e.fechaCorte===fecha).reduce((a,e)=>Math.max(a,e.hasta),0)+1;}
function etqSVG(txt){try{const q=qrcode(0,'M');q.addData(txt);q.make();return q.createSvgTag({cellSize:4,margin:0,scalable:true});}catch{return '';}}
function etqHTML(e){const pay=`BIA1|${e.tag}|${e.lote}|${e.cinta}|${e.fecha}`;return `<div class="etq">${etqSVG(pay)}<div><b>${esc(e.tag)}</b><span>Lote ${esc(e.lote)}</span><span>Cinta ${esc(e.cinta)}</span><span>Corte ${esc(e.fecha)}</span><span>${esc(cfg.finca)}</span></div></div>`;}
function pintarSig(){const l=$('e-lote').value,f=$('e-fecha').value;if(l&&f)$('e-sig').textContent=`Empieza en ${l}-${mmdd(f)}-${String(sigNum(l,f)).padStart(3,'0')}.`;}
['e-lote','e-fecha'].forEach(i=>$(i).addEventListener('change',pintarSig));
$('e-form').addEventListener('submit',async e=>{e.preventDefault();
  const lote=$('e-lote').value,fecha=$('e-fecha').value,cinta=$('e-cinta').value,cant=Math.max(1,Math.min(300,parseInt($('e-cant').value)||0)),tam=$('e-tam').value;
  const desde=sigNum(lote,fecha),hasta=desde+cant-1;
  const lista=[...Array(cant)].map((_,i)=>({tag:`${lote}-${mmdd(fecha)}-${String(desde+i).padStart(3,'0')}`,lote,cinta,fecha}));
  const html=lista.map(etqHTML).join('');
  $('e-prev').innerHTML=lista.slice(0,12).map(etqHTML).join('')+(cant>12?`<div class="mut" style="align-self:center">y ${cant-12} más</div>`:'');
  $('print-area').innerHTML=html;
  const dims={'50x30':['50mm','30mm'],'100x50':['100mm','50mm']}[tam];
  $('print-css').textContent=dims?`@media print{@page{size:${dims[0]} ${dims[1]};margin:0}.etq{width:${dims[0]};height:${dims[1]}}}`:`@media print{@page{size:A4;margin:8mm}#print-area{display:grid!important;grid-template-columns:repeat(3,1fr);gap:3mm}.etq{height:30mm;break-after:auto;border:0.2mm dashed #999}}`;
  if(db){try{await db.collection('etiquetas').add({fecha:hoy,sem:semHoy,hora:ahora(),creado:Date.now(),lote,fechaCorte:fecha,cinta,desde,hasta,cantidad:cant,tam});}catch{}}
  $('e-res').textContent=`${cant} etiquetas listas: ${lista[0].tag} a ${lista[cant-1].tag}. Se abre la ventana de impresión.`;
  setTimeout(()=>{try{print();}catch{}},150);
});

/* Semana */
seccion('semana','Semana y dólar por caja','El indicador que manda: cuánto cuesta cada caja, semana a semana. Incluye labores, merma y fruta regalada.',
 `<div class="card"><div class="scroll"><table id="sm-tab" style="width:100%;border-collapse:collapse;font-size:14px;min-width:820px"></table></div><p class="mut" style="margin:0">Costo por caja = (labores + merma prevista + fruta regalada) / cajas. Agrega más costos cuando conectemos contabilidad.</p></div><div class="card"><h2 style="font-size:20px">Costo por lote en la semana actual</h2><div id="sm-lotes" class="lista"></div></div>`);

/* Pregunta */
seccion('pregunta','Pregúntale a tu finca','Escribe una pregunta en palabras normales. La IA responde con los datos registrados en la app.',
 `<form class="card" id="g-form"><label>Tu pregunta<textarea id="g-q" rows="3" placeholder="¿Qué lote me está dando más merma esta semana y por qué?" required></textarea></label>
  <div class="row" id="g-sug"></div><button class="btn k" type="submit" id="g-btn">Preguntar</button></form>
  <div class="card"><h2 style="font-size:20px">Respuesta</h2><div id="g-r" style="white-space:pre-wrap">Todavía no hay preguntas.</div></div>`);

/* ---------- utilidades comunes ---------- */
function llenar(){
  document.querySelectorAll('select[data-lotes]').forEach(e=>{const vv=e.value;e.innerHTML=opt(cfg.lotes);if(cfg.lotes.includes(vv))e.value=vv;});
  for(const id of['p-lote','ml-lote','md-lote']){const e=$(id);if(!e)continue;const vv=e.value;e.innerHTML=opt(cfg.lotes);if(cfg.lotes.includes(vv))e.value=vv;}
  const ce=$('c-emp'),cv=ce.value;ce.innerHTML=opt(cfg.empacadores);if(cfg.empacadores.includes(cv))ce.value=cv;
  const cl=$('c-linea'),lv=cl.value,lins=cfg.lineas?.length?cfg.lineas:DEFAULT.lineas;cl.innerHTML=opt(lins);if(lins.includes(lv))cl.value=lv;
  if(!$('e-cinta').dataset.f){$('e-cinta').dataset.f=1;$('e-cinta').value=cintaDe(semMenos(semHoy,12));}
  $('c-turno').textContent='Turno actual: '+turnoDe(ahora())+'. Se guarda solo con cada caja.';pintarSig();
  if(!$('p-cinta').options.length)$('p-cinta').innerHTML=opt(CINTAS);
  for(const id of['ml-def','md-def'])if(!$(id).options.length)$(id).innerHTML=opt(DEF);
  if($('p-adddef').options.length<2)$('p-adddef').innerHTML='<option value="">Elegir…</option>'+opt(DEF);
  const fs=$('finca-sel');if(fs){fs.innerHTML=fincas().map(f=>`<option value="${esc(f.id)}">${esc(f.nombre)}</option>`).join('')+(fincas().length>1?'<option value="todas">Todas las fincas</option>':'')+'<option value="__nueva">＋ Agregar finca</option>';fs.value=todas()?'todas':fActual().id;}
  $('subt').textContent=(fincas().length>1?'':fActual().nombre+' · ')+cfg.empacadora+' · semana '+SEM.sem+' · cinta '+cintaDe(semHoy);
  if(!cfSucio&&(!document.activeElement||!document.activeElement.closest('#cf-form'))){
    $('cf-finca').value=cfg.finca;$('cf-emp').value=cfg.empacadora;pintarFincasCfg(fincas());$('cf-p1').value=cfg.cicloPrimera;$('cf-p2').value=cfg.cicloHijo;$('cf-empac').value=cfg.empacadores.join(', ');
    $('cf-turnos').value=cfg.turnos||'';$('cf-lineas').value=(cfg.lineas||[]).join(', ');$('cf-neto').value=cfg.neto;$('cf-tol').value=cfg.tol;$('cf-precio').value=cfg.precio;$('cf-raq').value=cfg.raq;}
}
function aviso(txt,cls='warn'){$('aviso').innerHTML=txt?`<div class="banner ${cls}">${esc(txt)}</div>`:'';}
function bloqueo(){const s=sellada()||todas();document.querySelectorAll('[data-bloq],#p-guardar,#c-guardar,#m-lote button[type=submit],#m-dedo button[type=submit]').forEach(b=>{if(b.closest('form')?.id?.startsWith('form-')&&b.closest('form').querySelector('input[type=date]')&&b.closest('form').querySelector('input[type=date]').value!==hoy)return;b.disabled=s;});if(todas())aviso('Estás viendo todas las fincas juntas. Para registrar, elige una finca arriba.','warn');else if(sellada())aviso('La jornada de hoy está sellada. Los datos de hoy ya no se pueden cambiar.','ok');}
async function achicar(file,max=1280){const img=await createImageBitmap(file);const k=Math.min(1,max/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);return await new Promise(r=>c.toBlob(r,'image/jpeg',0.82));}
function verFoto(blob,cont,alt){const u=URL.createObjectURL(blob);const im=document.createElement('img');im.src=u;im.alt=alt;im.style.cssText='width:100%;display:block;max-height:420px;object-fit:contain';cont.replaceChildren(im);return im;}
async function subir(blob){if(!blob||!assets)return null;try{return(await assets.upload(blob)).id;}catch{return null;}}
const errIA=e=>e?.code==='rate_limited'?'La IA está ocupada. Espera un momento.':e?.code==='not_granted'?'Hay que permitir la IA en esta app.':'No se pudo analizar. Puedes registrar a mano.';

/* ---------- PATIO ---------- */
let foto=null,iaRes=null,defs=[];
let qrLeido=null;
async function leerQR(f){qrLeido=null;if(!('BarcodeDetector' in window))return;try{const bd=new BarcodeDetector({formats:['qr_code']});const bmp=await createImageBitmap(f);const r=await bd.detect(bmp);
  const raw=(r.find(x=>String(x.rawValue).startsWith('BIA1|'))||{}).rawValue;if(!raw)return;const [,tag,lote,cinta]=raw.split('|');qrLeido={tag,lote,cinta};
  if(lote&&![...$('p-lote').options].some(o=>o.value===lote))$('p-lote').insertAdjacentHTML('beforeend',`<option value="${esc(lote)}">${esc(lote)}</option>`);
  if(lote)$('p-lote').value=lote;if(cinta&&CINTAS.includes(cinta))$('p-cinta').value=cinta;}catch{qrLeido=null;}}
$('p-file').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;await leerQR(f);try{foto=await achicar(f);}catch{foto=f;}verFoto(foto,$('foto'),'Foto del racimo');$('p-analizar').disabled=!sample;$('p-estado').textContent=(qrLeido?`Etiqueta ${qrLeido.tag} leída: lote ${qrLeido.lote}. `:'')+(sample?'Foto lista. Toca Analizar con IA.':'Foto lista. La IA no está disponible en esta versión: registra a mano.');});
function pintarDefs(){$('p-defs').innerHTML=defs.map((d,i)=>`<div><span><strong>${esc(d.nombre)}</strong> · ${esc(d.severidad||'media')}${d.origen==='ia'?' · IA':''}</span><button class="chip" data-i="${i}" aria-label="Quitar ${esc(d.nombre)}">Quitar</button></div>`).join('')||'<div class="mut">Sin defectos marcados.</div>';}
pintarDefs();
$('p-defs').addEventListener('click',e=>{const b=e.target.closest('button[data-i]');if(!b)return;e.preventDefault();defs.splice(+b.dataset.i,1);pintarDefs();});
$('p-adddef').addEventListener('change',e=>{if(e.target.value){defs.push({nombre:e.target.value,severidad:'media',origen:'humano'});e.target.value='';pintarDefs();}});
const PROMPT=`Eres inspector de calidad de banano de exportación en Ecuador. Te paso la foto de un racimo (o de sus manos) recién llegado a la empacadora, antes de la piscina.
Responde SOLO con JSON válido, sin texto extra, con esta forma:
{"es_banano":true,"manos":8,"calibre_estimado":42,"cinta_color":"naranja","defectos":[{"nombre":"Cicatriz de empaque","severidad":"leve","donde":"mano 3, lado izquierdo"}],"merma_prevista_pct":4,"decision":"pasa","motivo":"frase corta","confianza":0.8}
Reglas:
- "nombre" de cada defecto debe ser uno de: ${DEF.join(', ')}.
- "severidad": leve, media o grave.
- "decision": "pasa" (apto), "separar_manos" (pasa pero hay manos que descartar en el desmane) o "rechazo_total" (no debe entrar a la piscina: sobregrado, daño de cosecha grave, pudrición).
- "merma_prevista_pct": porcentaje de la fruta de este racimo que se perderá (0 a 100; 100 si es rechazo total).
- "cinta_color": uno de ${CINTAS.join(', ')}, o null si no se ve.
- Si algo no se puede ver en la foto, usa null. No inventes defectos que no se ven.
- Si la foto no es de banano, responde {"es_banano":false}.`;
$('p-analizar').addEventListener('click',async()=>{
  if(!sample||!foto)return;const b=$('p-analizar');b.disabled=true;$('p-estado').textContent='Analizando la foto…';
  try{const r=await sample.json(PROMPT,{images:[foto]});
    if(!r||r.es_banano===false){$('ia-body').textContent='La IA no reconoce un racimo de banano en esta foto. Prueba con otra o registra a mano.';$('p-estado').textContent='';return;}
    iaRes=r;if(r.manos)$('p-manos').value=r.manos;if(r.calibre_estimado)$('p-calibre').value=r.calibre_estimado;
    if(r.cinta_color&&CINTAS.includes(r.cinta_color))$('p-cinta').value=r.cinta_color;
    defs=(Array.isArray(r.defectos)?r.defectos:[]).filter(d=>d&&DEF.includes(d.nombre)).map(d=>({nombre:d.nombre,severidad:d.severidad||'media',donde:d.donde||'',origen:'ia'}));pintarDefs();
    if(['pasa','separar_manos','rechazo_total'].includes(r.decision))$('p-dec').value=r.decision;
    if(r.merma_prevista_pct!=null)$('p-merma').value=Math.round(r.merma_prevista_pct);
    const conf=r.confianza!=null?Math.round(r.confianza*100)+' %':'s/d';
    $('ia-body').innerHTML=`<div class="dec ${r.decision==='rechazo_total'?'bad':r.decision==='separar_manos'?'warn':'ok'}"><strong>${esc({pasa:'Pasa a la piscina',separar_manos:'Pasa, separando manos',rechazo_total:'Rechazo total'}[r.decision]||'Sin decisión')}</strong><br>${esc(r.motivo||'')}<br><span style="font-size:13px">Confianza ${esc(conf)} · revisa y corrige antes de guardar</span></div>`;
    $('p-estado').textContent='Propuesta lista. Confirma o corrige.';
  }catch(e){$('p-estado').textContent=errIA(e);}finally{b.disabled=!foto;}
});
function limpiarPatio(){qrLeido=null;foto=null;iaRes=null;defs=[];pintarDefs();$('foto').innerHTML='<span>Toma o sube la foto del racimo</span>';$('p-file').value='';$('p-peso').value='';$('p-manos').value='';$('p-calibre').value='';$('p-dec').value='pasa';$('p-merma').value=2;$('ia-body').textContent='Aún no hay análisis.';$('p-analizar').disabled=true;}
$('p-guardar').addEventListener('click',async()=>{
  if(!db){$('p-estado').textContent='No hay conexión con la base de datos en esta vista.';return;}if(sellada())return;
  const peso=parseFloat($('p-peso').value);if(!(peso>20&&peso<200)){$('p-estado').textContent='Falta el peso de la balanza (entre 20 y 200 lb).';$('p-peso').focus();return;}
  const b=$('p-guardar');b.disabled=true;$('p-estado').textContent='Guardando…';
  try{const fotoId=await subir(foto);const dec=$('p-dec').value,lote=$('p-lote').value;
    const ia=iaRes?{manos:iaRes.manos??null,calibre:iaRes.calibre_estimado??null,decision:iaRes.decision??null,merma:iaRes.merma_prevista_pct??null,defectos:(iaRes.defectos||[]).map(d=>d.nombre),confianza:iaRes.confianza??null}:null;
    const final={manos:parseInt($('p-manos').value)||null,calibre:parseInt($('p-calibre').value)||null,decision:dec,merma:dec==='rechazo_total'?100:Math.max(0,Math.min(100,parseFloat($('p-merma').value)||0)),defectos:defs.map(d=>d.nombre)};
    const corregido=ia?(ia.decision!==final.decision||ia.manos!==final.manos||JSON.stringify([...ia.defectos].sort())!==JSON.stringify([...final.defectos].sort())):null;
    const n=deHoy('racimos').filter(r=>r.lote===lote).length+1;
    const tag=qrLeido&&qrLeido.lote===lote?qrLeido.tag:lote+'-'+String(n).padStart(4,'0');
    if(qrLeido&&D.racimos.some(r=>r.tag===tag)&&!confirm(`La etiqueta ${tag} ya se registró antes. ¿Guardar de todas formas?`)){b.disabled=false;$('p-estado').textContent='No se guardó: etiqueta repetida.';return;}
    await db.collection('racimos').add({fecha:hoy,sem:semHoy,hora:ahora(),creado:Date.now(),turno:turnoDe(ahora()),qr:!!(qrLeido&&qrLeido.lote===lote),lote,tag,cinta:$('p-cinta').value,convoy:$('p-convoy').value.trim(),peso,...final,defDet:defs.map(d=>({nombre:d.nombre,severidad:d.severidad,origen:d.origen})),ia,corregido,fotoId});
    limpiarPatio();$('p-estado').textContent='Racimo guardado en el lote '+lote+'.';
  }catch(e){$('p-estado').textContent=e?.code==='quota_exceeded'?'La base de datos está llena.':'No se pudo guardar. Intenta de nuevo.';}finally{b.disabled=sellada();}
});

/* ---------- MERMA ---------- */
$('m-lote').addEventListener('submit',async e=>{e.preventDefault();if(!db||sellada())return;
  const bruto=+$('ml-bruto').value,pinz=+$('ml-pinz').value,dan=+$('ml-dan').value,rac=+$('ml-rac').value;const fruta=bruto-pinz;
  if(!(fruta>0)){$('ml-res').textContent='El peso bruto debe ser mayor que el de los pinzotes.';return;}
  try{await db.collection('mermas').add({fecha:hoy,sem:semHoy,hora:ahora(),creado:Date.now(),tipo:'lote',lote:$('ml-lote').value,racimos:rac,bruto,pinzote:pinz,danado:dan,pct:dan/fruta*100,defecto:$('ml-def').value});
    $('ml-res').textContent='Guardado: merma de '+fx(dan/fruta*100)+' % en esta muestra.';e.target.reset();llenar();}catch{$('ml-res').textContent='No se pudo guardar.';}});
let timer=null,fin=0;
function reloj(){const s=Math.max(0,Math.round((fin-Date.now())/1000));$('md-reloj').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');if(s<=0)parar(true);}
function parar(auto){clearInterval(timer);timer=null;$('md-start').disabled=false;$('md-stop').disabled=true;if(auto)$('md-reloj').textContent='Listo';}
$('md-start').addEventListener('click',()=>{fin=Date.now()+300000;timer=setInterval(reloj,500);reloj();$('md-start').disabled=true;$('md-stop').disabled=false;});
$('md-stop').addEventListener('click',()=>parar(true));
$('m-dedo').addEventListener('submit',async e=>{e.preventDefault();if(!db||sellada())return;
  try{await db.collection('mermas').add({fecha:hoy,sem:semHoy,hora:ahora(),creado:Date.now(),tipo:'dedo',lote:$('md-lote').value,dedos:+$('md-dedos').value,peso:+$('md-peso').value,defecto:$('md-def').value,minutos:5});e.target.reset();llenar();$('md-reloj').textContent='5:00';}catch{}});

/* ---------- CAJAS ---------- */
let cajaFoto=null,cajaIA=null;
function semaforo(p){if(!(p>0))return null;if(p<cfg.neto)return{c:'bad',t:'Bajo peso: agrega fruta'};if(p>cfg.neto+cfg.tol)return{c:'bad',t:'Sobrepeso: quita un clúster'};if(p>cfg.neto+cfg.tol/2)return{c:'warn',t:'Al límite'};return{c:'ok',t:'En rango'};}
$('c-peso').addEventListener('input',()=>{const s=semaforo(+$('c-peso').value);const el=$('c-sem');el.className='dec '+(s?s.c:'mut');el.style.background=s?'':'var(--bg)';el.textContent=s?s.t+' · '+fx(+$('c-peso').value)+' lb (meta '+fx(cfg.neto)+')':'Ingresa el peso para ver el semáforo.';});
$('c-file').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{cajaFoto=await achicar(f,1024);}catch{cajaFoto=f;}$('c-ia').disabled=!sample;$('c-iares').textContent=sample?'Foto lista.':'Foto lista (IA no disponible).';});
const PROMPT_CAJA=`Eres auditor de calidad de cajas de banano de exportación. Mira la foto de la caja abierta. Responde SOLO JSON: {"clusters":número o null,"acomodo":"bien" o "mal","defectos_visibles":[nombres de: ${DEF.join(', ')}],"comentario":"una frase corta"}. No inventes lo que no se ve.`;
$('c-ia').addEventListener('click',async()=>{if(!sample||!cajaFoto)return;$('c-ia').disabled=true;$('c-iares').textContent='Revisando la caja…';
  try{const r=await sample.json(PROMPT_CAJA,{images:[cajaFoto]});cajaIA=r;$('c-iares').textContent='IA: '+(r.clusters?r.clusters+' clústeres · ':'')+'acomodo '+(r.acomodo||'s/d')+(r.defectos_visibles?.length?' · '+r.defectos_visibles.join(', '):' · sin defectos visibles')+(r.comentario?' · '+r.comentario:'');}
  catch(e){$('c-iares').textContent=errIA(e);}finally{$('c-ia').disabled=!cajaFoto;}});
$('c-form').addEventListener('submit',async e=>{e.preventDefault();if(!db||sellada())return;const p=+$('c-peso').value;const s=semaforo(p);if(!s)return;
  try{const fotoId=await subir(cajaFoto);
    await db.collection('cajas').add({fecha:hoy,sem:semHoy,hora:ahora(),creado:Date.now(),turno:turnoDe(ahora()),linea:$('c-linea').value,peso:p,empacador:$('c-emp').value,estado:s.t,enRango:p>=cfg.neto&&p<=cfg.neto+cfg.tol,regalada:Math.max(0,p-cfg.neto),calidad:cajaIA,fotoId});
    $('c-peso').value='';$('c-sem').className='dec mut';$('c-sem').textContent='Caja registrada. Ingresa la siguiente.';cajaFoto=null;cajaIA=null;$('c-file').value='';$('c-iares').textContent='';$('c-ia').disabled=true;$('c-peso').focus();}
  catch{$('c-sem').textContent='No se pudo registrar.';}});

/* ---------- CALIDAD DE CAJAS ---------- */
let qF1=null,qF2=null,qIA=null;
const qEst=()=>{$('q-est').textContent=(qF1&&qF2)?(qIA?'Fotos listas · IA: '+(qIA.acomodo||'')+(qIA.defectos_visibles?.length?' · '+qIA.defectos_visibles.join(', '):' · sin defectos visibles')+(qIA.comentario?' · '+qIA.comentario:''):'Fotos listas.'):'Faltan '+(!qF1&&!qF2?'las dos fotos':!qF1?'la foto de la caja cerrada':'la foto de la caja abierta')+'.';};
$('q-f1').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{qF1=await achicar(f,1024);}catch{qF1=f;}qEst();});
$('q-f2').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{qF2=await achicar(f,1024);}catch{qF2=f;}qIA=null;qEst();
  if(sample){$('q-est').textContent='La IA está revisando la caja abierta…';try{qIA=await sample.json(PROMPT_CAJA,{images:[qF2]});if(qIA?.clusters&&!$('q-clus').value)$('q-clus').value=qIA.clusters;}catch{}qEst();}});
$('q-form').addEventListener('submit',async e=>{e.preventDefault();if(!db||sellada())return;if(!qF1||!qF2){qEst();return;}
  try{const [i1,i2]=[await subir(qF1),await subir(qF2)];const g=id=>$(id).value.trim();
    await db.collection('calidad').add({fecha:hoy,sem:semHoy,hora:ahora(),creado:Date.now(),marca:g('q-marca'),cliente:g('q-cliente'),contenedor:g('q-cont'),destino:g('q-dest'),peso:+g('q-peso'),color:g('q-color'),clusters:+g('q-clus'),largoMin:+g('q-lmin'),largoMax:+g('q-lmax'),calMin:+g('q-cmin'),calMax:+g('q-cmax'),defecto:g('q-def'),ia:qIA,fotoCerrada:i1,fotoAbierta:i2});
    for(const id of['q-peso','q-color','q-clus','q-lmin','q-lmax','q-cmin','q-cmax'])$(id).value='';$('q-def').value='';qF1=qF2=qIA=null;$('q-f1').value='';$('q-f2').value='';$('q-est').textContent='Evaluación guardada. Sigue con la próxima caja del mismo despacho.';}
  catch{$('q-est').textContent='No se pudo guardar.';}});

/* ---------- AUDITORÍA ---------- */
const CATS=['Labor mal hecha','Hoja enferma','Hijo mal deshijado','Falta apuntalar','Funda mal puesta','Maleza','Plaga visible'];
let aFoto=null,aMarcas=[],aCat=CATS[0];
$('a-cats').innerHTML=CATS.map(c=>`<button type="button" class="chip" data-cat="${esc(c)}" aria-pressed="${c===aCat}">${esc(c)}</button>`).join('');
$('a-cats').addEventListener('click',e=>{const b=e.target.closest('[data-cat]');if(!b)return;aCat=b.dataset.cat;$('a-cats').querySelectorAll('[data-cat]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.cat===aCat));});
function aPintar(){$('a-foto').querySelectorAll('.marca').forEach(m=>m.remove());aMarcas.forEach((m,i)=>{const d=document.createElement('button');d.type='button';d.className='marca';d.dataset.i=i;d.setAttribute('aria-label','Quitar '+m.cat);d.style.cssText=`position:absolute;left:calc(${m.x}% - 14px);top:calc(${m.y}% - 14px);width:28px;height:28px;border-radius:14px;border:3px solid #fff;background:#B4351A;color:#fff;font-weight:700;font-size:13px;padding:0`;d.textContent='X';d.title=m.cat;$('a-foto').appendChild(d);});}
$('a-file').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{aFoto=await achicar(f);}catch{aFoto=f;}aMarcas=[];verFoto(aFoto,$('a-foto'),'Foto de la planta auditada');$('a-ia').disabled=!sample;});
$('a-foto').addEventListener('click',e=>{if(!aFoto)return;const m=e.target.closest('.marca');if(m){aMarcas.splice(+m.dataset.i,1);aPintar();return;}const r=$('a-foto').getBoundingClientRect();aMarcas.push({x:+((e.clientX-r.left)/r.width*100).toFixed(1),y:+((e.clientY-r.top)/r.height*100).toFixed(1),cat:aCat});aPintar();});
$('a-ia').addEventListener('click',async()=>{if(!sample||!aFoto)return;$('a-ia').disabled=true;$('a-iares').textContent='Revisando la foto…';
  try{const r=await sample.json(`Eres técnico agrícola auditando una plantación de banano en Ecuador. Labor auditada: ${$('a-labor').value}. Mira la foto y responde SOLO JSON: {"hallazgos":[{"tipo":"uno de: ${CATS.join(', ')}","donde":"descripción corta de la zona de la foto"}],"calificacion":número de 0 a 100 de qué tan bien está hecha la labor,"comentario":"una frase"}. No inventes lo que no se ve.`,{images:[aFoto]});
    $('a-iares').textContent=`Calificación IA: ${r.calificacion??'s/d'}/100. `+(r.hallazgos?.length?r.hallazgos.map(h=>h.tipo+' ('+h.donde+')').join('; '):'Sin hallazgos visibles.')+(r.comentario?' '+r.comentario:'');$('a-iares').dataset.cal=r.calificacion??'';}
  catch(e){$('a-iares').textContent=errIA(e);}finally{$('a-ia').disabled=!aFoto;}});
$('a-guardar').addEventListener('click',async()=>{if(!db||sellada())return;if(!aFoto){$('a-est').textContent='Falta la foto.';return;}
  try{const id=await subir(aFoto);await db.collection('auditoria').add({fecha:hoy,sem:semHoy,hora:ahora(),creado:Date.now(),lote:$('a-lote').value,labor:$('a-labor').value,marcas:aMarcas,obs:$('a-obs').value.trim(),iaTexto:$('a-iares').textContent,iaCal:$('a-iares').dataset.cal?+$('a-iares').dataset.cal:null,fotoId:id});
    aFoto=null;aMarcas=[];$('a-foto').innerHTML='';$('a-file').value='';$('a-obs').value='';$('a-iares').textContent='';$('a-est').textContent='Auditoría guardada.';}catch{$('a-est').textContent='No se pudo guardar.';}});

/* ---------- SANIDAD ---------- */
let sFoto=null;
$('s-file').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{sFoto=await achicar(f);}catch{sFoto=f;}verFoto(sFoto,$('s-foto'),'Foto de la hoja');$('s-ia').disabled=!sample;});
$('s-ia').addEventListener('click',async()=>{if(!sample||!sFoto)return;$('s-ia').disabled=true;$('s-iares').textContent='Analizando la hoja…';
  try{const r=await sample.json(`Eres fitopatólogo de banano en Ecuador. Mira la foto de una hoja de banano y estima la Sigatoka negra en escala de 0 (sana) a 6 (necrosis severa) según los síntomas visibles. Responde SOLO JSON: {"es_hoja_banano":true,"grado_sigatoka":número 0-6 o null,"area_afectada_pct":número o null,"otras":["otras plagas o daños visibles"],"recomendacion":"una frase prudente"}. Si no es hoja de banano: {"es_hoja_banano":false}.`,{images:[sFoto]});
    if(r.es_hoja_banano===false){$('s-iares').textContent='La IA no reconoce una hoja de banano.';return;}
    if(r.grado_sigatoka!=null)$('s-grado').value=Math.round(r.grado_sigatoka);if(r.otras?.length)$('s-otras').value=r.otras.join(', ');
    $('s-iares').textContent=`Grado estimado ${r.grado_sigatoka??'s/d'}${r.area_afectada_pct!=null?' · '+r.area_afectada_pct+' % del área':''}. ${r.recomendacion||''} Confirma con tu técnico.`;}
  catch(e){$('s-iares').textContent=errIA(e);}finally{$('s-ia').disabled=!sFoto;}});
$('s-guardar').addEventListener('click',async()=>{if(!db||sellada())return;const g=$('s-grado').value;if(g===''){$('s-est').textContent='Falta el grado (0 a 6).';return;}
  try{const id=await subir(sFoto);await db.collection('sanidad').add({fecha:hoy,sem:semHoy,hora:ahora(),creado:Date.now(),lote:$('s-lote').value,planta:$('s-planta').value,hojasFuncionales:+$('s-hf').value||null,grado:+g,otras:$('s-otras').value.trim(),ia:$('s-iares').textContent,fotoId:id});
    sFoto=null;$('s-foto').textContent='Sin foto';$('s-file').value='';$('s-grado').value='';$('s-otras').value='';$('s-iares').textContent='';$('s-est').textContent='Guardado.';}catch{$('s-est').textContent='No se pudo guardar.';}});

/* ---------- PREGUNTA ---------- */
const SUG=['¿Qué lote tiene más merma esta semana?','¿Cuánta fruta regalamos hoy y quién empaca con sobrepeso?','¿Cuántas cajas puedo proyectar para la próxima semana?','¿Cómo va la Sigatoka por lote?'];
$('g-sug').innerHTML=SUG.map(s=>`<button type="button" class="chip" data-s="${esc(s)}">${esc(s)}</button>`).join('');
$('g-sug').addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(b){$('g-q').value=b.dataset.s;}});
$('g-form').addEventListener('submit',async e=>{e.preventDefault();if(!sample){$('g-r').textContent='La IA no está disponible en esta versión.';return;}
  const k=calc();const inv=inventario();const sems=semanas();
  const ctx={finca:cfg.finca,hoy,semana:SEM.sem,cinta_actual:cintaDe(semHoy),hoy_resumen:{racimos:deHoy('racimos').length,cajas:deHoy('cajas').length,merma_lb:+k.mermaLb.toFixed(0),merma_usd:+usd(k.mermaLb).toFixed(2),regalada_usd:+usd(k.reg).toFixed(2),por_lote:Object.fromEntries(Object.entries(k.lotes).map(([l,x])=>[l,{racimos:x.rac,peso_prom:x.rac?+(x.peso/x.rac).toFixed(1):null,pct_con_defectos:x.rac?Math.round(x.conDef/x.rac*100):null,rechazos:x.rech,merma_pct:x.fruta?+(x.mermaLb/x.fruta*100).toFixed(1):null}])),empacadores:k.emp},
    semanas:sems.slice(0,6),inventario:inv.filas.slice(0,40).map(f=>({lote:f.lote,cinta:f.cinta,edad:f.edad,en_pie:f.enPie})),proyeccion_cajas:inv.proy,
    sanidad:D.sanidad.slice(0,30).map(s=>({fecha:s.fecha,lote:s.lote,grado:s.grado})),caidos:D.caidos.slice(0,30).map(c=>({fecha:c.fecha,lote:c.lote,cantidad:c.cantidad,causa:c.causa})),foliar:D.foliar.slice(0,30).map(f=>({lote:f.lote,emision:+(+f.emision).toFixed(2)}))};
  $('g-btn').disabled=true;$('g-r').textContent='Pensando…';
  try{await sample([{role:'user',content:`Eres el asistente de una finca bananera en Ecuador. Responde en español sencillo, directo y corto (máximo 8 líneas), usando SOLO estos datos registrados en la app. Si los datos no alcanzan para responder, dilo y explica qué falta registrar. Cuando des una cifra, di de dónde sale.\n\nDATOS:\n${JSON.stringify(ctx)}\n\nPREGUNTA: ${$('g-q').value}`}],{onText:({text})=>{$('g-r').textContent=text;}});}
  catch(err){$('g-r').textContent=errIA(err);}finally{$('g-btn').disabled=false;}});

/* ---------- CONFIGURACIÓN ---------- */
let cfSucio=false;
function filaFinca(f){return `<div class="fx-row" data-id="${esc(f.id||'')}"><label>Nombre de la finca<input class="fx-n" type="text" value="${esc(f.nombre||'')}" placeholder="Ej.: Finca Chavela"></label><label>Lotes<input class="fx-l" type="text" value="${esc((f.lotes||[]).join(', '))}" placeholder="L01, L02, L03"></label><button type="button" class="fx-del">Quitar</button></div>`;}
function pintarFincasCfg(fs){$('cf-flist').innerHTML=fs.map(filaFinca).join('');}
function leerFincas(){const prev=fincas();let n=prev.reduce((a,f)=>Math.max(a,parseInt(String(f.id).slice(1))||0),0);const out=[];
  for(const r of $('cf-flist').querySelectorAll('.fx-row')){const nombre=r.querySelector('.fx-n').value.trim();if(!nombre)continue;
    let lotes=r.querySelector('.fx-l').value.split(',').map(x=>x.trim()).filter(Boolean).slice(0,60);if(!lotes.length)lotes=['L01'];
    const libre=x=>x&&!out.some(o=>o.id===x);const porNombre=(prev.find(f=>f.nombre.toLowerCase()===nombre.toLowerCase()&&libre(f.id))||{}).id;const id=libre(r.dataset.id)?r.dataset.id:porNombre||'F'+(++n);out.push({id,nombre,lotes});}
  return out.length?out:prev;}
function agregarFinca(){cfSucio=true;$('cf-flist').insertAdjacentHTML('beforeend',filaFinca({}));const r=$('cf-flist').lastElementChild;r.scrollIntoView?.({block:'center'});r.querySelector('.fx-n').focus();}
$('cf-fadd').addEventListener('click',agregarFinca);
$('cf-flist').addEventListener('click',e=>{const b=e.target.closest('.fx-del');if(!b)return;const r=b.closest('.fx-row');const nom=r.querySelector('.fx-n').value||'esta finca';
  if($('cf-flist').children.length<=1){$('cf-res').textContent='Debe quedar al menos una finca.';return;}
  if(r.dataset.id&&!confirm(`¿Quitar ${nom}? Sus registros no se borran, pero dejarán de verse hasta que la vuelvas a crear con el mismo nombre.`))return;cfSucio=true;r.remove();});
$('cf-form').addEventListener('input',()=>{cfSucio=true;});
function parseFincas(txt){const prev=fincas();let n=prev.reduce((a,f)=>Math.max(a,parseInt(String(f.id).slice(1))||0),0);const out=[];
  for(const line of txt.split('\n')){const m=/^([^:]+):(.*)$/.exec(line.trim());if(!m)continue;const nombre=m[1].trim();const lotes=m[2].split(',').map(x=>x.trim()).filter(Boolean).slice(0,60);if(!nombre||!lotes.length)continue;
    const ex=prev.find(f=>f.nombre.toLowerCase()===nombre.toLowerCase()&&!out.some(o=>o.id===f.id));
    out.push({id:ex?ex.id:'F'+(++n),nombre,lotes});}
  return out.length?out:prev;}
$('cf-form').addEventListener('submit',async e=>{e.preventDefault();if(!db)return;const lista=s=>s.split(',').map(x=>x.trim()).filter(Boolean);
  const nuevo={...cfg,finca:$('cf-finca').value.trim()||DEFAULT.finca,empacadora:$('cf-emp').value.trim()||DEFAULT.empacadora,fincas:leerFincas(),cicloPrimera:+$('cf-p1').value||40,cicloHijo:+$('cf-p2').value||19,empacadores:lista($('cf-empac').value).slice(0,60),neto:+$('cf-neto').value||41.5,tol:+$('cf-tol').value||0.5,precio:+$('cf-precio').value||7.25,raq:+$('cf-raq').value||9.5,turnos:$('cf-turnos').value.trim()||DEFAULT.turnos,lineas:lista($('cf-lineas').value).slice(0,20)};
  if(!nuevo.lineas.length)nuevo.lineas=DEFAULT.lineas;
  delete nuevo.lotes;delete nuevo.lotesBase;if(!nuevo.empacadores.length)nuevo.empacadores=DEFAULT.empacadores;
  const antes=new Set(fincas().map(f=>f.id));const nueva=nuevo.fincas.find(f=>!antes.has(f.id));
  try{await db.doc('config/main').set(nuevo);cfSucio=false;$('cf-res').textContent=nueva?`Configuración guardada. La finca ${nueva.nombre} ya está en la lista de arriba.`:'Configuración guardada.';if(nueva)cambiarFinca(nueva.id);}catch{$('cf-res').textContent='No se pudo guardar.';}});

/* ---------- CÁLCULOS ---------- */
function calc(){
  const R=deHoy('racimos'),C=deHoy('cajas'),M=deHoy('mermas');
  const lotes={};const nuevoL=()=>({rac:0,peso:0,conDef:0,rech:0,mermaLb:0,fruta:0,muestras:[]});for(const l of cfg.lotes)lotes[l]=nuevoL();
  for(const r of R){const l=lotes[r.lote]||(lotes[r.lote]=nuevoL());l.rac++;l.peso+=r.peso||0;if((r.defectos||[]).length)l.conDef++;const neta=(r.peso||0)*(1-cfg.raq/100);
    if(r.decision==='rechazo_total'){l.rech++;l.mermaLb+=neta;}else{l.fruta+=neta;l.mermaLb+=neta*(r.merma||0)/100;}}
  for(const m of M){const l=lotes[m.lote];if(l&&m.tipo==='lote'&&m.pct!=null)l.muestras.push(m.pct);}
  const proc=R.filter(r=>r.decision!=='rechazo_total').length;const reg=C.reduce((a,c)=>a+(c.regalada||0),0);const enR=C.filter(c=>c.enRango).length;
  const mermaLb=Object.values(lotes).reduce((a,l)=>a+l.mermaLb,0);const conIA=R.filter(r=>r.ia);const ok=conIA.filter(r=>r.corregido===false).length;
  const emp={};for(const c of C){const x=emp[c.empacador]||(emp[c.empacador]={cajas:0,sobrepeso:0});x.cajas++;if(c.peso>cfg.neto+cfg.tol)x.sobrepeso++;}
  return{R,C,M,lotes,proc,reg,enR,mermaLb,conIA:conIA.length,ok,emp};
}
function inventario(){
  const m={};const key=(l,s)=>l+'|'+s;const get=(l,s)=>m[key(l,s)]||(m[key(l,s)]={lote:l,sem:s,enf:0,caidos:0,cos:0});
  for(const e of D.enfunde)get(e.lote,e.sem).enf+=+e.cantidad||0;
  const semCinta=n=>semKey(+n>SEM.sem?SEM.anio-1:SEM.anio,+n);
  for(const c of D.caidos)get(c.lote,semCinta(c.cintaSem)).caidos+=+c.cantidad||0;
  for(const c of D.cosecha)get(c.lote,semCinta(c.cintaSem)).cos+=+c.racimos||0;
  const filas=Object.values(m).map(x=>({...x,cinta:cintaDe(x.sem),edad:semDif(semHoy,x.sem),enPie:Math.max(0,x.enf-x.caidos-x.cos),recobro:x.enf?x.cos/x.enf*100:null})).filter(x=>x.edad<=16).sort((a,b)=>a.lote.localeCompare(b.lote)||b.edad-a.edad);
  const rat=ratioHist()||cfg.ratio;const proy=[0,1,2].map(i=>({semana:(SEM.sem+i-1)%52+1,cajas:Math.round(filas.filter(f=>f.edad+i===12).reduce((a,f)=>a+f.enPie,0)*rat)}));
  return{filas,proy,rat};
}
function ratioHist(){const rs=D.racimos.filter(r=>r.decision!=='rechazo_total').length;return rs>=20&&D.cajas.length?D.cajas.length/rs:null;}
function semanas(){
  const ks=[...Array(8)].map((_,i)=>semMenos(semHoy,i));
  return ks.map(k=>{const R=D.racimos.filter(r=>r.sem===k),C=D.cajas.filter(c=>c.sem===k),Lb=D.labores.filter(l=>l.sem===k);
    let merma=0;for(const r of R){const neta=(r.peso||0)*(1-cfg.raq/100);merma+=r.decision==='rechazo_total'?neta:neta*(r.merma||0)/100;}
    const reg=C.reduce((a,c)=>a+(c.regalada||0),0),lab=Lb.reduce((a,l)=>a+(l.valor||0),0);const proc=R.filter(r=>r.decision!=='rechazo_total').length;
    const costo=lab+usd(merma)+usd(reg);
    return{semana:k%100,racimos:R.length,cajas:C.length,ratio:proc&&C.length?+(C.length/proc).toFixed(2):null,labores_usd:+lab.toFixed(2),merma_usd:+usd(merma).toFixed(2),regalada_usd:+usd(reg).toFixed(2),costo_por_caja:C.length?+(costo/C.length).toFixed(3):null};});
}

/* ---------- PINTAR ---------- */
const TH=a=>`<th scope="col" style="text-align:${a||'right'};padding:9px 8px;border-bottom:1px solid var(--line);font-size:12px;color:var(--mut);text-transform:uppercase;letter-spacing:.02em">`;
const TD='<td style="text-align:right;padding:9px 8px;border-bottom:1px solid var(--line)">';
function pintar(){
  const k=calc();
  $('p-ult').innerHTML=k.R.slice(0,8).map(r=>`<div><span><span class="pill ${r.decision==='rechazo_total'?'bad':r.decision==='separar_manos'?'warn':'ok'}">${esc(r.tag)}</span> ${esc(r.hora)} · ${fx(r.peso)} lb · ${esc(r.manos??'?')} manos${(r.defectos||[]).length?' · '+esc(r.defectos.join(', ')):''}</span><span class="mut">${r.ia?(r.corregido?'IA corregida':'IA confirmada'):'manual'}</span></div>`).join('')||'<div class="mut">Todavía no hay racimos registrados hoy.</div>';
  $('c-n').textContent=k.C.length;$('c-rango').textContent=k.C.length?Math.round(k.enR/k.C.length*100)+' %':'-';$('c-reg').textContent='$'+fx(usd(k.reg),2);
  $('c-emps').innerHTML=Object.entries(k.emp).map(([e,x])=>`${esc(e)}: ${x.cajas} cajas${x.sobrepeso?`, <strong>${x.sobrepeso} con sobrepeso</strong>`:''}`).join('<br>')||'-';
  $('c-ult').innerHTML=k.C.slice(0,8).map(c=>{const s=semaforo(c.peso);return`<div><span><span class="pill ${s?s.c:''}">${fx(c.peso)} lb</span> ${esc(c.hora)} · ${esc(c.empacador)}${c.calidad?' · IA: '+esc(c.calidad.acomodo||''):''}</span><span class="mut">${esc(c.estado)}</span></div>`}).join('')||'<div class="mut">Sin cajas todavía.</div>';
  $('m-ult').innerHTML=k.M.slice(0,10).map(m=>`<div><span><strong>${esc(m.lote)}</strong> · ${m.tipo==='lote'?'muestra de '+esc(m.racimos)+' racimos · '+fx(m.pct)+' %':'dedo a dedo · '+esc(m.dedos)+' dedos, '+fx(m.peso)+' lb'} · ${esc(m.defecto)}</span><span class="mut">${esc(m.hora)}</span></div>`).join('')||'<div class="mut">Sin registros todavía.</div>';
  for(const mk of Object.keys(MODS)){const el=$('lista-'+mk);if(el)el.innerHTML=D[MODS[mk].col].slice(0,10).map(r=>`<div><span>${MODS[mk].fila(r)}</span><span class="mut">${esc(r.fecha)}</span></div>`).join('')||'<div class="mut">Sin registros todavía.</div>';}
  // calendario de cintas
  $('cintas-cal').innerHTML='<h2 style="font-size:20px">Calendario de cintas</h2><div class="row">'+[...Array(14)].map((_,i)=>{const s=semMenos(semHoy,i);return`<div class="chip" style="flex-direction:column;align-items:flex-start;height:auto;padding:8px 12px"><strong>Semana ${s%100}</strong><span>${esc(cintaDe(s))} · ${i} sem</span></div>`}).join('')+'</div><p class="mut" style="margin:0">El orden de colores se ajusta en Configuración si tu finca usa otro.</p>';
  // calidad, auditoría, sanidad
  $('q-lista').innerHTML=D.calidad.slice(0,10).map(q=>`<div><span><strong>${esc(q.marca)}</strong> · ${esc(q.cliente)} · ${esc(q.contenedor)} → ${esc(q.destino)} · ${fx(q.peso)} lb · ${esc(q.clusters)} clústeres · calibre ${esc(q.calMin)}-${esc(q.calMax)}${q.defecto?' · '+esc(q.defecto):''}${q.ia?' · IA: '+esc(q.ia.acomodo||''):''}</span><span class="mut">${esc(q.fecha)}</span></div>`).join('')||'<div class="mut">Sin evaluaciones todavía.</div>';
  $('a-lista').innerHTML=D.auditoria.slice(0,10).map(a=>`<div><span><strong>${esc(a.lote)}</strong> · ${esc(a.labor)} · ${a.marcas?.length||0} hallazgos${a.iaCal!=null?' · IA '+esc(a.iaCal)+'/100':''}${a.obs?' · '+esc(a.obs):''}</span><span class="mut">${esc(a.fecha)}</span></div>`).join('')||'<div class="mut">Sin auditorías todavía.</div>';
  $('s-lista').innerHTML=D.sanidad.slice(0,10).map(s=>`<div><span><strong>${esc(s.lote)}</strong> · planta ${esc(s.planta||'-')} · Sigatoka grado <span class="pill ${s.grado>=4?'bad':s.grado>=2?'warn':'ok'}">${esc(s.grado)}</span>${s.otras?' · '+esc(s.otras):''}</span><span class="mut">${esc(s.fecha)}</span></div>`).join('')||'<div class="mut">Sin registros todavía.</div>';
  // inventario
  const inv=inventario();
  $('inv-kpi').innerHTML=[['Racimos en pie',fx(inv.filas.reduce((a,f)=>a+f.enPie,0),0),'todas las cintas'],['Listos para corte',fx(inv.filas.filter(f=>f.edad>=11&&f.edad<=13).reduce((a,f)=>a+f.enPie,0),0),'cintas de 11 a 13 semanas'],['Riesgo de sobregrado',fx(inv.filas.filter(f=>f.edad>13).reduce((a,f)=>a+f.enPie,0),0),'más de 13 semanas'],...inv.proy.map(p=>['Proyección semana '+p.semana,fx(p.cajas,0)+' cajas','estimado con ratio '+fx(inv.rat,2)])]
    .map(([a,b,c])=>`<div class="card" style="gap:2px"><div class="mut">${esc(a)}</div><div class="big">${esc(b)}</div><div class="mut" style="font-size:13px">${esc(c)}</div></div>`).join('');
  $('inv-tab').innerHTML=`<thead><tr>${TH('left')}Lote</th>${TH('left')}Cinta</th>${TH()}Edad (sem)</th>${TH()}Enfundados</th>${TH()}Caídos</th>${TH()}Cosechados</th>${TH()}En pie</th>${TH()}Recobro</th>${TH('left')}Estado</th></tr></thead><tbody>`+
    (inv.filas.map(f=>`<tr><th scope="row" style="text-align:left;padding:9px 8px;border-bottom:1px solid var(--line)">${esc(f.lote)}</th><td style="padding:9px 8px;border-bottom:1px solid var(--line)">${esc(f.cinta)} · sem ${f.sem%100}</td>${TD}${f.edad}</td>${TD}${f.enf}</td>${TD}${f.caidos}</td>${TD}${f.cos}</td>${TD}<strong>${f.enPie}</strong></td>${TD}${f.recobro!=null?fx(f.recobro,0)+' %':'-'}</td><td style="padding:9px 8px;border-bottom:1px solid var(--line)"><span class="pill ${f.edad>13?'bad':f.edad>=11?'ok':'warn'}">${f.edad>13?'Sobregrado':f.edad>=11?'Lista para corte':'Creciendo'}</span></td></tr>`).join('')||`<tr><td colspan="9" class="mut" style="padding:12px">Registra el enfunde para ver el inventario.</td></tr>`)+'</tbody>';
  // panel del día
  const ratio=k.proc?k.C.length/k.proc:0;const costo=usd(k.mermaLb)+usd(k.reg);
  const ord=D.ordenes.filter(o=>o.fecha===hoy).reduce((a,o)=>a+(+o.cajas||0),0);
  {const fr=Object.values(k.lotes).reduce((a,x)=>a+x.fruta,0);
   const bars=[['Avance de la orden',ord?k.C.length/ord*100:null],['Cajas en rango',k.C.length?k.enR/k.C.length*100:null],['Racimos sin defectos',k.R.length?k.R.filter(r=>!(r.defectos||[]).length).length/k.R.length*100:null],['Fruta aprovechada',fr?100-k.mermaLb/fr*100:null]].filter(b=>b[1]!=null).map(([n,v])=>[n,Math.max(0,Math.min(100,v))]);
   const idx=bars.length?Math.round(bars.reduce((a,b)=>a+b[1],0)/bars.length):0;const peor=[...bars].sort((a,b)=>a[1]-b[1])[0];
   $('pn-hero').innerHTML=`<div><h2>${bars.length?'Lo que más frena hoy: '+esc(peor[0].toLowerCase()):'Todavía no hay registros hoy'}</h2><p class="m">${esc(todas()?'Todas las fincas':fActual().nombre)} · ${k.C.length} cajas${ord?' de '+ord+' pedidas':''} · ${k.R.length} racimos</p><div class="ring" style="--v:${idx}" role="img" aria-label="Índice del día ${idx} de 100"><big>${idx}</big><small>índice del día</small></div></div>
    <div>${bars.map(([n,v])=>`<div class="per"><div><span>${esc(n)}</span><span>${Math.round(v)} %</span></div><div class="bar"><i style="width:${v}%"></i></div></div>`).join('')||'<p class="m">Registra racimos y cajas para ver el avance.</p>'}</div>`;}
  $('pn-kpi').innerHTML=[['Racimos registrados',k.R.length,k.R.filter(r=>r.decision==='rechazo_total').length+' rechazados en patio'],['Cajas',k.C.length,ord?Math.round(k.C.length/ord*100)+' % de la orden de '+ord:(k.C.length?Math.round(k.enR/k.C.length*100)+' % en rango':'sin cajas')],['Ratio',k.proc&&k.C.length?fx(ratio,2):'-','cajas por racimo procesado'],['Cajas en la última hora',k.C.filter(c=>(c.creado||0)>Date.now()-36e5).length,'turno actual: '+turnoDe(ahora())],['Merma prevista','$'+fx(usd(k.mermaLb),2),fx(k.mermaLb,0)+' lb antes de la piscina'],['Fruta regalada','$'+fx(usd(k.reg),2),fx(k.reg,1)+' lb de sobrepeso'],['Pérdida por caja',k.C.length?'$'+fx(costo/k.C.length,2):'-','merma + sobrepeso'],['Acierto de la IA',k.conIA?Math.round(k.ok/k.conIA*100)+' %':'-',k.conIA+' racimos analizados con foto']]
    .map(([a,b,c])=>`<div class="card" style="gap:2px"><div class="mut">${esc(a)}</div><div class="big">${esc(b)}</div><div class="mut" style="font-size:13px">${esc(c)}</div></div>`).join('');
  $('pn-tab').innerHTML=`<thead><tr>${TH('left')}Lote</th>${TH()}Racimos</th>${TH()}Peso prom.</th>${TH()}Fruta a piscina (lb)</th>${TH()}Con defectos</th>${TH()}Rechazos</th>${TH()}Merma prevista</th>${TH()}Muestras de merma</th></tr></thead><tbody>`+
    Object.entries(k.lotes).map(([l,x])=>{const pm=x.fruta?x.mermaLb/x.fruta*100:0;const cls=pm>5?'bad':pm>3.5?'warn':'ok';const mu=x.muestras.length?fx(x.muestras.reduce((a,b)=>a+b,0)/x.muestras.length)+' %':'-';
      return`<tr><th scope="row" style="text-align:left;padding:9px 8px;border-bottom:1px solid var(--line)">${esc(l)}</th>${TD}${x.rac}</td>${TD}${x.rac?fx(x.peso/x.rac):'-'}</td>${TD}${fx(x.fruta,0)}</td>${TD}${x.rac?Math.round(x.conDef/x.rac*100)+' %':'-'}</td>${TD}${x.rech}</td>${TD}${x.rac?`<span class="pill ${cls}">${fx(pm)} %</span>`:'-'}</td>${TD}${mu}</td></tr>`}).join('')+'</tbody>';
  // semana
  const sm=semanas();
  $('sm-tab').innerHTML=`<thead><tr>${TH('left')}Semana</th>${TH()}Racimos</th>${TH()}Cajas</th>${TH()}Ratio</th>${TH()}Labores</th>${TH()}Merma</th>${TH()}Fruta regalada</th>${TH()}Costo por caja</th></tr></thead><tbody>`+
    sm.map(s=>`<tr><th scope="row" style="text-align:left;padding:9px 8px;border-bottom:1px solid var(--line)">${s.semana}${s.semana===SEM.sem?' (actual)':''}</th>${TD}${s.racimos}</td>${TD}${s.cajas}</td>${TD}${s.ratio??'-'}</td>${TD}$${fx(s.labores_usd,2)}</td>${TD}$${fx(s.merma_usd,2)}</td>${TD}$${fx(s.regalada_usd,2)}</td>${TD}<strong>${s.costo_por_caja!=null?'$'+fx(s.costo_por_caja,3):'-'}</strong></td></tr>`).join('')+'</tbody>';
  const cl={};for(const l of D.labores.filter(x=>x.sem===semHoy))cl[l.lote]=(cl[l.lote]||0)+(l.valor||0);
  $('sm-lotes').innerHTML=Object.entries(cl).map(([l,v])=>`<div><span><strong>${esc(l)}</strong>${cfg.ha?.[l]?' · $'+fx(v/cfg.ha[l],2)+' por ha':''}</span><span>$${fx(v,2)}</span></div>`).join('')||'<div class="mut">Registra labores para ver el costo por lote.</div>';
  // acta
  if(sellada()){$('pn-acta').innerHTML=`<h2 style="font-size:20px">Jornada sellada a las ${esc(J.hora)}</h2><p style="margin:0">${esc(J.resumen)}</p><p class="mut" style="margin:0">Responsable: ${esc(J.tecnico)}${J.obs?' · '+esc(J.obs):''}. Ya no se puede editar.</p>`;delete $('pn-acta').dataset.f;}
  else if(!$('pn-acta').dataset.f){$('pn-acta').dataset.f=1;$('pn-acta').innerHTML=`<h2 style="font-size:20px">Cerrar y sellar la jornada</h2><p class="mut" style="margin:0">Al sellar, nadie puede cambiar los registros de hoy.</p><form id="ac-form" class="grid2"><label>Responsable<input id="ac-tec" type="text" required></label><label>Observaciones<input id="ac-obs" type="text"></label><button class="btn k" type="submit" style="align-self:end">Sellar jornada</button></form>`;
    $('ac-form').addEventListener('submit',async e=>{e.preventDefault();if(!db)return;const k2=calc();
      const resumen=`${k2.R.length} racimos, ${k2.C.length} cajas, merma prevista ${fx(k2.mermaLb,0)} lb ($${fx(usd(k2.mermaLb),2)}), fruta regalada $${fx(usd(k2.reg),2)}.`;
      try{if(todas())return;await db.doc('jornadas/'+jornadaId()).set({sellada:true,hora:ahora(),tecnico:$('ac-tec').value.trim(),obs:$('ac-obs').value.trim(),resumen,racimos:k2.R.length,cajas:k2.C.length});}catch{}});}
  if(todas()){$('pn-acta').innerHTML='<p class="mut" style="margin:0">Para sellar la jornada, elige una finca arriba.</p>';delete $('pn-acta').dataset.f;}
  // semana: selector, cifras, gráfico y precio
  {const sel=$('sm-sel'),cur=sel.value||String(semHoy);const ops=[...Array(12)].map((_,i)=>semMenos(semHoy,i));
   if(sel.options.length!==12||+sel.options[0].value!==semHoy){sel.innerHTML=ops.map(w=>`<option value="${w}">${w===semHoy?'Esta semana':'Semana '+(w%100)} (${Math.floor(w/100)})</option>`).join('');}
   sel.value=ops.includes(+cur)?cur:String(semHoy);const ws=+sel.value;
   const suma=(arr,f)=>arr.reduce((a,x)=>a+(+f(x)||0),0);
   const enf=w=>suma(D.enfunde.filter(x=>+x.sem===w),x=>x.cantidad),cos=w=>suma(D.cosecha.filter(x=>+x.sem===w),x=>x.racimos),caj=w=>D.cajas.filter(x=>+x.sem===w).length;
   const prs=D.precios.slice().sort((a,b)=>(b.creado||0)-(a.creado||0));const pDe=w=>(prs.find(x=>+x.sem===w)||{}).precio;
   const pAnt=(()=>{for(let i=1;i<20;i++){const v=pDe(semMenos(ws,i));if(v!=null)return v;}return null;})(),pAct=pDe(ws);
   const varp=pAct!=null&&pAnt?((pAct-pAnt)/pAnt*100):null;
   $('sm-kpi').innerHTML=[['Racimos cosechados',cos(ws),'semana '+(ws%100)],['Racimos enfundados',enf(ws),'cinta '+cintaDe(ws)],['Cajas producidas',caj(ws),(()=>{const rp=D.racimos.filter(x=>+x.sem===ws&&x.decision!=='rechazo_total').length;return rp?'ratio '+fx(caj(ws)/rp,2)+' cajas por racimo procesado':'registradas en el pesaje';})()],
     ['Precio de la caja',pAct!=null?'$'+fx(pAct,2):'—',varp!=null?`<span class="pill ${varp>=0?'ok':'bad'}">${varp>=0?'▲':'▼'} ${fx(Math.abs(varp),1)} % frente a la anterior</span>`:(pAct!=null?'primera semana con precio':'escríbelo abajo')]]
     .map(([a,b,c])=>`<div class="card" style="gap:2px"><div class="big" style="order:-1">${esc(String(b))}</div><div class="mut">${esc(a)}</div><div class="mut" style="font-size:13px">${c}</div></div>`).join('');
   const ult=[...Array(8)].map((_,i)=>semMenos(ws,7-i));const vals=ult.map(enf);const mx=Math.max(1,...vals);
   $('sm-graf').innerHTML=`<div class="barras" role="img" aria-label="Racimos enfundados en las últimas 8 semanas">${ult.map((w,i)=>`<div class="bc${w===ws?' on':''}"><span class="v">${vals[i]}</span><i style="height:${Math.round(vals[i]/mx*100)}%"></i><span class="l">S${w%100}</span></div>`).join('')}</div>`;}
  // un solo flujo
  {const hoyR=k.R.length,cosH=D.cosecha.filter(x=>x.fecha===hoy).reduce((a,x)=>a+(+x.racimos||0),0),enfH=D.enfunde.filter(x=>x.fecha===hoy).reduce((a,x)=>a+(+x.cantidad||0),0),caiH=D.caidos.filter(x=>x.fecha===hoy).reduce((a,x)=>a+(+x.cantidad||0),0);
   const fr=Object.values(k.lotes).reduce((a,x)=>a+x.fruta,0),mp=fr?k.mermaLb/fr*100:0,carL=carencias().length,calH=D.calidad.filter(x=>x.fecha===hoy).length;
   const et=(t,ic,items)=>`<div class="fj"><div class="fj-t">${icono(ic)}${esc(t)}</div>${items.map(([n,v,w])=>`<div class="fj-i"><span>${esc(n)}</span><strong class="${w||''}">${v}</strong></div>`).join('')}</div>`;
   $('pn-flujo').innerHTML=et('Campo','Campo',[['Enfundados',enfH],['Cosechados',cosH],['Caídos',caiH,caiH?'bad':''],['Lotes en carencia',carL,carL?'warn':'']])+'<div class="fj-f" aria-hidden="true">→</div>'+
     et('Empacadora','Empacadora',[['Racimos en patio',hoyR],['Merma prevista',fx(mp,1)+' %',mp>8?'bad':''],['Cajas',k.C.length],['En rango',k.C.length?fx(k.enR/k.C.length*100,0)+' %':'—']])+'<div class="fj-f" aria-hidden="true">→</div>'+
     et('Despacho','Productores',[['Cajas pedidas',ord||'—'],['Avance',ord?fx(k.C.length/ord*100,0)+' %':'—'],['Revisiones de calidad',calH],['Fruta regalada','$'+fx(usd(k.reg||0),2)]]);}
  // carencias
  {const cs=carencias();$('ap-alerta').innerHTML=cs.map(a=>`<div><span><strong>${esc(a.lote)}</strong> · ${esc(a.tipo)} con ${esc(a.producto)} el ${esc(a.fecha)}</span><span class="pill warn">no cosechar hasta ${esc(a.hasta)}</span></div>`).join('')||'<div class="mut">Ningún lote en carencia hoy.</div>';
   dispatchEvent(new Event('agro-repinta'));}
  // ciclo del lote
  const ci=ciclo();
  $('ci-fichas').innerHTML=ci.map(o=>`<div class="card" style="gap:8px"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="font-size:20px">${esc(o.lote)}</h3>${o.sb?`<span class="pill ${o.etapa==='Crecimiento'?'warn':'ok'}">${esc(o.etapa)}</span>`:''}</div>`+
    (o.sb?`<div class="mut">${esc(o.sb.tipo)} el ${esc(o.sb.fecha)} · ${o.edad} semanas${o.sb.ha?' · '+fx(o.sb.ha,1)+' ha':''}</div>
    <div>${o.gen===1?'Primera cosecha':'Cosecha del hijo, generación '+o.gen}: <strong>${esc(o.prox)}</strong> (${o.faltan?'en '+o.faltan+(o.faltan===1?' semana':' semanas'):'esta semana'})</div>
    <div class="barra" role="img" aria-label="Avance hacia la próxima cosecha ${Math.round(o.pct)} %"><div style="width:${Math.max(3,Math.min(100,o.pct))}%"></div></div>`:'<div class="mut">Registra la fecha de siembra para ver su ciclo.</div>')+
    `<div class="mut" style="font-size:13px">Abono: ${o.abono?esc(o.abono)+' ('+o.nAbono+' en 8 sem)':'sin registro'} · Fumigación: ${o.fumi?esc(o.fumi)+' ('+o.nFumi+' en 8 sem)':'sin registro'} · Deshije: ${o.deshije?esc(o.deshije):'sin registro'}${o.cos?' · '+o.cos+' racimos cosechados en 4 sem':''}</div></div>`).join('')||'<div class="mut">Configura los lotes de la finca.</div>';
  const pr=ci.filter(o=>o.sb&&o.faltan<=4).sort((a,b)=>a.faltan-b.faltan);
  $('ci-alerta').innerHTML=pr.map(o=>`<div><span><strong>${esc(o.lote)}</strong> · ${o.gen===1?'primera cosecha':'generación '+o.gen}</span><span class="pill ${o.faltan<=1?'bad':'warn'}">${o.faltan?'en '+o.faltan+' sem':'esta semana'}</span></div>`).join('')||'<div class="mut">Ningún lote entra a cosecha en las próximas 4 semanas.</div>';
  // en vivo
  vivo();
  // etiquetas
  $('e-lista').innerHTML=D.etiquetas.slice(0,10).map(e=>`<div><span><strong>${esc(e.lote)}</strong> · corte ${esc(e.fechaCorte)} · cinta ${esc(e.cinta)} · ${esc(e.lote)}-${mmdd(e.fechaCorte)}-${String(e.desde).padStart(3,'0')} a ${String(e.hasta).padStart(3,'0')} (${esc(e.cantidad)})</span><span class="mut">${esc(e.fecha)} ${esc(e.hora)}</span></div>`).join('')||'<div class="mut">Todavía no se imprimen etiquetas.</div>';
  pintarSig();
  // turnos y ranking
  const tr=rendimiento($('tr-per').value);
  const maxC=Math.max(1,...tr.turnos.map(t=>t.cajas));
  $('tr-turnos').innerHTML=tr.turnos.map(t=>`<div class="card" style="gap:6px"><div class="mut">${esc(t.n)} · ${esc(t.txt)}</div><div class="big">${t.cajas} cajas</div><div class="barra"><div style="width:${Math.round(t.cajas/maxC*100)}%"></div></div><div class="mut" style="font-size:13px">${t.racimos} racimos · ratio ${t.ratio!=null?fx(t.ratio,2):'-'} · ${t.cph!=null?fx(t.cph,1)+' cajas/h':'- cajas/h'} · ${t.emb} embaladores${t.cphEmb!=null?' ('+fx(t.cphEmb,1)+' c/h c/u)':''}<br>${t.cajas?fx(t.enR/t.cajas*100,0)+' % en rango':'-'} · fruta regalada $${fx(usd(t.reg),2)}</div></div>`).join('');
  $('tr-dest').innerHTML=tr.dest.map(([a,b,c])=>`<div class="card" style="gap:2px"><div class="mut">${esc(a)}</div><div class="big" style="font-size:22px">${esc(b)}</div><div class="mut" style="font-size:13px">${esc(c)}</div></div>`).join('');
  $('tr-emp').innerHTML=`<thead><tr>${TH('left')}#</th>${TH('left')}Embalador</th>${TH()}Cajas</th>${TH()}En rango</th>${TH()}Cajas por hora</th>${TH()}Sobrepeso</th>${TH()}Fruta regalada</th></tr></thead><tbody>`+(tr.emp.map((x,i)=>`<tr><td style="padding:9px 8px;border-bottom:1px solid var(--line);font-weight:700">${i+1}</td><th scope="row" style="text-align:left;padding:9px 8px;border-bottom:1px solid var(--line)">${esc(x.n)}</th>${TD}${x.cajas}</td>${TD}<span class="pill ${x.pct>=90?'ok':x.pct>=75?'warn':'bad'}">${fx(x.pct,0)} %</span></td>${TD}${x.cph!=null?fx(x.cph,1):'-'}</td>${TD}${x.sobre}</td>${TD}$${fx(usd(x.reg),2)}</td></tr>`).join('')||`<tr><td colspan="7" class="mut" style="padding:12px">Registra cajas para ver el ranking.</td></tr>`)+'</tbody>';
  $('tr-lin').innerHTML=tr.lin.map(x=>`<div><span><strong>${esc(x.n)}</strong> · ${x.cajas} cajas · ${x.cph!=null?fx(x.cph,1)+' cajas/h':'-'} · ${x.cajas?fx(x.enR/x.cajas*100,0)+' % en rango':'-'}</span><span>$${fx(usd(x.reg),2)} regalados</span></div>`).join('')||'<div class="mut">Sin cajas por línea todavía.</div>';
  bloqueo();
}
function porHora(regs){const dias={};for(const r of regs){const d=dias[r.fecha]||(dias[r.fecha]=[]);d.push(r.creado||0);}let h=0;for(const ts of Object.values(dias)){if(ts.length<2)continue;h+=Math.max(0.25,(Math.max(...ts)-Math.min(...ts))/36e5);}return h?regs.length/h:null;}
function rendimiento(per){
  const filt=r=>per==='sem'?r.sem===semHoy:r.fecha===hoy;const C=D.cajas.filter(filt),R=D.racimos.filter(filt);
  const enR=c=>c.enRango?1:0;
  const ts=turnos().map(t=>{const c=C.filter(x=>turnoReg(x)===t.n),r=R.filter(x=>turnoReg(x)===t.n);const proc=r.filter(x=>x.decision!=='rechazo_total').length;const emb=new Set(c.map(x=>x.empacador)).size;const cph=porHora(c);
    return{...t,cajas:c.length,racimos:r.length,ratio:proc&&c.length?c.length/proc:null,cph,emb,cphEmb:cph!=null&&emb?cph/emb:null,enR:c.reduce((a,x)=>a+enR(x),0),reg:c.reduce((a,x)=>a+(x.regalada||0),0)};});
  const fuera=C.filter(x=>turnoReg(x)==='Fuera de turno');if(fuera.length)ts.push({n:'Fuera de turno',txt:'revisa los horarios',cajas:fuera.length,racimos:0,ratio:null,cph:porHora(fuera),emb:new Set(fuera.map(x=>x.empacador)).size,cphEmb:null,enR:fuera.reduce((a,x)=>a+enR(x),0),reg:fuera.reduce((a,x)=>a+(x.regalada||0),0)});
  const grp=(key)=>{const g={};for(const c of C){const k=key(c)||'Sin dato';(g[k]||(g[k]=[])).push(c);}return Object.entries(g).map(([n,cs])=>({n,cajas:cs.length,enR:cs.reduce((a,x)=>a+enR(x),0),pct:cs.reduce((a,x)=>a+enR(x),0)/cs.length*100,cph:porHora(cs),sobre:cs.filter(x=>x.peso>cfg.neto+cfg.tol).length,reg:cs.reduce((a,x)=>a+(x.regalada||0),0)}));};
  const emp=grp(c=>c.empacador).sort((a,b)=>b.enR-a.enR||b.cajas-a.cajas);
  const lin=grp(c=>c.linea).sort((a,b)=>(b.cph||0)-(a.cph||0)||b.cajas-a.cajas);
  const dias={};for(const c of D.cajas.filter(x=>x.sem===semHoy))dias[c.fecha]=(dias[c.fecha]||0)+1;const mejorDia=Object.entries(dias).sort((a,b)=>b[1]-a[1])[0];
  const tMejor=[...ts].filter(t=>t.cajas).sort((a,b)=>(b.cph||0)-(a.cph||0))[0];
  const dest=[['Embalador con más cajas en rango',emp[0]?emp[0].n:'-',emp[0]?emp[0].enR+' de '+emp[0].cajas+' cajas':'sin datos'],
    ['Línea más rápida',lin[0]&&lin[0].cph!=null?lin[0].n:'-',lin[0]&&lin[0].cph!=null?fx(lin[0].cph,1)+' cajas por hora':'sin datos'],
    ['Turno más productivo',tMejor?tMejor.n:'-',tMejor&&tMejor.cph!=null?fx(tMejor.cph,1)+' cajas por hora':'sin datos'],
    ['Mejor día de la semana',mejorDia?mejorDia[0]:'-',mejorDia?mejorDia[1]+' cajas':'sin datos']];
  return{turnos:ts,emp,lin,dest};
}
function vivo(){const t=ultAct?new Date(ultAct):null;const txt=!db?'Sin conexión a la base de datos':enLinea?'En vivo · actualizado '+(t?String(t.getHours()).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0')+':'+String(t.getSeconds()).padStart(2,'0'):'—'):'Conectando…';
  for(const id of['pn-vivo','tr-vivo']){const el=$(id);if(!el)continue;el.classList.toggle('off',!db||!enLinea);el.querySelector('span').textContent=txt;}}

/* ---------- apariencia (se guarda en cada equipo; modelo agentIA RAMIREZ) ---------- */
const AP_KEY='agrobanano_apariencia';
// [nombre, principal, resalte, acento claro, acento oscuro, fondo claro, fondo oscuro, tarjeta oscura, segundo color del degradado, segundo resalte]
const TEMAS={agentia:['agentIA','#0b0f1a','#c8f031','#557a00','#c8f031','#f3f4ef','#090c15','#141a29','#17483f','#7fe08a'],
 banca:['Banca','#0a3d62','#8fd6ff','#0a5c96','#7fcbf7','#edf3f7','#07131c','#112330','#1479a8','#8ff0e0'],
 esmeralda:['Esmeralda','#0b4f45','#93f0cb','#0b6b5c','#7fe3bf','#eff6f3','#071411','#10251f','#12805f','#d2f59a'],
 vino:['Vino','#5b1230','#ffc2b8','#8c1c48','#ff9db5','#f8f2f3','#160910','#28121b','#a3324f','#ffdca0'],
 ultramar:['Ultramar','#1d2bd8','#ffffff','#1d2bd8','#a3aaff','#f1f2f9','#0a0b16','#171a2c','#6a2bd8','#cfd4ff'],
 banano:['AgroBanano','#15201A','#F2C230','#1E6B42','#F2C230','#F4F5EF','#0E1511','#18221C','#1f5a3c','#ffe27a']};
const vecino=(h,g=28)=>{let[r,gg,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);const mx=Math.max(r,gg,b),mn=Math.min(r,gg,b),l=(mx+mn)/2,d=mx-mn;let hh=0,sa=0;
  if(d){sa=d/(1-Math.abs(2*l-1));hh=mx===r?((gg-b)/d)%6:mx===gg?(b-r)/d+2:(r-gg)/d+4;hh*=60;}hh=(hh+g+360)%360;const c=(1-Math.abs(2*l-1))*sa,x=c*(1-Math.abs(hh/60%2-1)),m=l-c/2;
  const[a,bb,cc]=hh<60?[c,x,0]:hh<120?[x,c,0]:hh<180?[0,c,x]:hh<240?[0,x,c]:hh<300?[x,0,c]:[c,0,x];return'#'+[a,bb,cc].map(v=>Math.round((v+m)*255).toString(16).padStart(2,'0')).join('');};
const lum=h=>{const n=parseInt(h.slice(1),16),c=[n>>16,n>>8&255,n&255].map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*c[0]+.7152*c[1]+.0722*c[2];};
let AP={tema:'agentia',color:'#1d2bd8',modo:'auto',tipo:'Moderna',letra:'normal',vista:'normal',relleno:'degradado'};
try{const g=JSON.parse(localStorage.getItem(AP_KEY)||'{}');AP={...AP,...g};}catch{}
if(!TEMAS[AP.tema]&&AP.tema!=='propio'){if(AP.tema==='sol')AP.modo='sol';else if(['noche','grafito','dark'].includes(AP.tema))AP.modo='dark';AP.tema='agentia';}
if(!['degradado','liso'].includes(AP.relleno))AP.relleno='degradado';
if(!['auto','light','dark','sol'].includes(AP.modo))AP.modo='auto';
function aplicarAp(){const r=document.documentElement,st=r.style,co=/^#[0-9a-f]{6}$/i.test(AP.color)?AP.color:'#1d2bd8';
  const T=TEMAS[AP.tema]||['Color propio',co,lum(co)>.4?'#0b0f1a':'#ffffff',co,`color-mix(in srgb,${co} 45%,#fff)`,'#f3f4f6','#0b0d13','#171a23',vecino(co),lum(co)>.4?vecino('#0b0f1a'):'#ffffff'];const liso=AP.relleno==='liso';
  const P={pri:T[1],prii:lum(T[1])>.4?'#0b0f1a':'#ffffff',hi:T[2],hii:lum(T[2])>.4?'#0b0f1a':'#ffffff',acl:T[3],acd:T[4],bgl:T[5],bgd:T[6],cdd:T[7],g2:liso?T[1]:T[8],hi2:liso?T[2]:T[9],tn:liso?'0%':'16%',
    tit:{Moderna:'Manrope,system-ui,sans-serif','Clásica':'Georgia,serif',Sobria:'Inter,system-ui,sans-serif'}[AP.tipo]||'Manrope,system-ui,sans-serif'};
  for(const[k,v]of Object.entries(P))st.setProperty('--'+k,v);
  if(AP.modo==='auto')r.removeAttribute('data-theme');else r.dataset.theme=AP.modo==='dark'?'dark':'light';
  r.dataset.contraste=AP.modo==='sol'?'1':'0';r.dataset.letra=AP.letra;r.dataset.vista=AP.vista;
  const mt=document.querySelector('meta[name=theme-color]');if(mt)mt.content=T[1];}
function guardarAp(){try{localStorage.setItem(AP_KEY,JSON.stringify(AP));}catch{}}
let apPrevFoco=null;
function pintarAp(){const co=/^#[0-9a-f]{6}$/i.test(AP.color)?AP.color:'#1d2bd8';
  const sel=(k,ops)=>`<select data-c="${k}">${ops.map(([v,n])=>`<option value="${v}" ${AP[k]===v?'selected':''}>${esc(n)}</option>`).join('')}</select>`;
  const tiles=[...Object.entries(TEMAS),['propio',['Color propio',co,lum(co)>.4?'#0b0f1a':'#ffffff',co,'','#f3f4f6','','',vecino(co),'#ffffff']]];
  $('ap-panel').innerHTML=`<div class="ap-fondo" data-cerrar="1"></div><div class="ap-hoja" role="dialog" aria-modal="true" aria-labelledby="ap-tit">
   <h2 id="ap-tit">Apariencia</h2><p class="m">El cambio se ve al instante y queda guardado en este equipo.</p>
   <div class="tem">${tiles.map(([k,T])=>`<button type="button" data-tema="${k}" aria-pressed="${AP.tema===k}"><i style="background:${T[5]}"><span style="background:linear-gradient(150deg,${T[1]} 20%,${T[8]||T[1]})"><u style="background:linear-gradient(100deg,${T[2]},${T[9]||T[2]});margin-inline:8px"></u></span><span><u style="background:linear-gradient(100deg,${T[1]},${T[8]||T[3]})"></u><u style="background:${T[3]};opacity:.35;margin-top:0"></u></span></i>${esc(T[0])}</button>`).join('')}</div>
   <div class="ap-f"><label>Color propio<input type="color" data-c="color" value="${co}"></label>
    <label>Modo${sel('modo',[['auto','Automático'],['light','Claro'],['dark','Oscuro'],['sol','Alto contraste (sol)']])}</label>
    <label>Títulos${sel('tipo',[['Moderna','Moderna'],['Clásica','Clásica'],['Sobria','Sobria']])}</label>
    <label>Tamaño de letra${sel('letra',[['normal','Normal'],['grande','Grande'],['muygrande','Muy grande']])}</label>
    <label>Relleno${sel('relleno',[['degradado','Degradado'],['liso','Liso']])}</label>
    <label>Modo de ver${sel('vista',[['normal','Normal'],['compacta','Compacta (ver más en el celular)'],['campo','Campo (botones grandes)']])}</label></div>
   <div class="row"><button type="button" class="btn o" data-cerrar="1">Cerrar</button></div></div>`;}
function abrirAp(){const p=$('ap-panel');apPrevFoco=document.activeElement;pintarAp();p.hidden=false;document.body.classList.add('ap-abierto');$('ap-abrir').setAttribute('aria-expanded','true');requestAnimationFrame(()=>p.querySelector('[aria-pressed=true]')?.focus());}
function cerrarAp(){const p=$('ap-panel');if(p.hidden)return;p.hidden=true;document.body.classList.remove('ap-abierto');$('ap-abrir').setAttribute('aria-expanded','false');apPrevFoco?.focus?.();}
(()=>{const P=$('ap-panel');
  P.addEventListener('click',e=>{const t=e.target.closest('[data-tema]');if(t){AP.tema=t.dataset.tema;aplicarAp();guardarAp();P.querySelectorAll('[data-tema]').forEach(b=>b.setAttribute('aria-pressed',String(b===t)));return;}if(e.target.closest('[data-cerrar]'))cerrarAp();});
  const cambio=e=>{const c=e.target.dataset.c;if(!c)return;AP[c]=e.target.value;if(c==='color'){AP.tema='propio';P.querySelectorAll('[data-tema]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tema==='propio')));}aplicarAp();guardarAp();};
  P.addEventListener('change',cambio);P.addEventListener('input',e=>{if(e.target.dataset.c==='color')cambio(e);});
  P.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();cerrarAp();}
    if(e.key==='Tab'){const f=[...P.querySelectorAll('.ap-hoja button,.ap-hoja select,.ap-hoja input')];const a=f[0],z=f[f.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus();}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus();}}});
  $('ap-abrir').addEventListener('click',()=>P.hidden?abrirAp():cerrarAp());
  aplicarAp();})();

/* ---------- modo prototipo: base en este navegador ---------- */
let LOCAL=false;
function localDb(){
  const KEY='agrobanano_db_v1';let S={};try{S=JSON.parse(localStorage.getItem(KEY)||'{}');}catch{S={};}
  const subs=new Set();const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch{aviso('El navegador ya no tiene espacio para más datos.','bad');}};
  const emit=()=>subs.forEach(f=>f());
  addEventListener('storage',e=>{if(e.key===KEY){try{S=JSON.parse(e.newValue||'{}');}catch{}emit();}});
  const nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
  return{
    reset(){S={};save();emit();},
    collection(name){const q={_l:800,orderBy(){return q;},limit(n){q._l=n;return q;},
      add:async d=>{const id=nid();(S[name]||(S[name]={}))[id]=d;save();emit();return{id};},
      addMany(arr){const c=S[name]||(S[name]={});for(const d of arr)c[nid()]=d;},
      onSnapshot(next){const fn=()=>{const docs=Object.entries(S[name]||{}).sort((a,b)=>(b[1].creado||0)-(a[1].creado||0)).slice(0,q._l).map(([id,d])=>({id,data:()=>d}));next({docs,metadata:{fromCache:false}});};subs.add(fn);fn();return()=>subs.delete(fn);}};return q;},
    doc(path){const [c,id]=path.split('/');return{set:async d=>{(S[c]||(S[c]={}))[id]=d;save();emit();},
      onSnapshot(next){const fn=()=>{const d=S[c]?.[id];next({exists:!!d,data:()=>d,metadata:{fromCache:false}});};subs.add(fn);fn();return()=>subs.delete(fn);}};},
    flush(){save();emit();}
  };
}

/* ---------- datos de ejemplo (finca demo de Ecuador, inventados) ---------- */
function rnd(seed){let x=seed>>>0||1;return()=>{x^=x<<13;x>>>=0;x^=x>>17;x^=x<<5;x>>>=0;return x/4294967296;};}
function fechaMenos(dias){const d=new Date();d.setDate(d.getDate()-dias);return fechaLocal(d);}
function demo(L,seed,fid,primera){
  const r=rnd(seed),pick=a=>a[Math.floor(r()*a.length)],E=cfg.empacadores,LN=cfg.lineas?.length?cfg.lineas:DEFAULT.lineas;
  const out={racimos:[],cajas:[],mermas:[],ordenes:[],calidad:[],enfunde:[],cosecha:[],caidos:[],foliar:[],auditoria:[],sanidad:[],labores:[],liquidaciones:[],etiquetas:[]};
  const base=(f,h,ms)=>{const w=semanaISO(f);return{finca:fid,fecha:f,sem:semKey(w.anio,w.sem),hora:h,creado:ms,demo:true};};
  out.siembras=[];L.forEach((l,i)=>{const w=[64,52,37,88,45][i%5]+Math.floor(r()*4);const f=fechaMenos(w*7);out.siembras.push({...base(f,'08:00',Date.now()-w*6048e5),lote:l,tipo:i===2?'Resiembra':'Siembra nueva',ha:+(4+r()*6).toFixed(1),variedad:'Cavendish'});});
  const hh=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
  // 6 días de empacadora (hoy y 5 anteriores)
  for(let d=5;d>=0;d--){const f=fechaMenos(d);const t0=new Date(f+'T06:30:00').getTime();
    const nr=d===0?Math.min(110,Math.max(12,Math.floor((Date.now()-t0)/6e5))):110;let n=0;
    for(let i=0;i<nr;i++){const m=390+i*6;const lote=L[i%L.length];const peso=+(58+r()*22+(lote===L[2]?-4:0)).toFixed(1);const def=r()<0.28?[pick(DEF.slice(0,12))]:[];const rech=r()<0.035;
      const dec=rech?'rechazo_total':def.length&&r()<0.4?'separar_manos':'pasa';n++;
      out.racimos.push({...base(f,hh(m),t0+i*36e4),turno:turnoDe(hh(m)),lote,tag:`${lote}-${mmdd(f)}-${String(n).padStart(3,'0')}`,qr:r()<0.9,cinta:cintaDe(semMenos(semHoy,12)),convoy:String(1+Math.floor(i/12)),peso,manos:7+Math.floor(r()*3),calibre:39+Math.floor(r()*6),decision:dec,merma:dec==='rechazo_total'?100:def.length?+(4+r()*8).toFixed(1):+(1+r()*2).toFixed(1),defectos:def,ia:{manos:8,decision:dec,defectos:def},corregido:r()<0.12});}
    const nc=Math.round(nr*1.27);
    for(let i=0;i<nc;i++){const m=400+Math.floor(i*6/1.27);const emp=E[i%E.length];const sesgo=emp===E[1]?0.35:emp===E[3]?0.2:0;const p=+(cfg.neto-0.1+r()*0.9+sesgo).toFixed(1);
      out.cajas.push({...base(f,hh(m),t0+i*36e4/1.27+3e5),turno:turnoDe(hh(m)),linea:LN[i%LN.length],peso:p,empacador:emp,estado:semaforo(p)?.t||'',enRango:p>=cfg.neto&&p<=cfg.neto+cfg.tol,regalada:Math.max(0,+(p-cfg.neto).toFixed(1))});}
    for(const lote of L){const fruta=180+r()*60,pinz=fruta*0.095;out.mermas.push({...base(f,'10:15',t0+4e6),tipo:'lote',lote,racimos:3,bruto:+(fruta+pinz).toFixed(1),pinzote:+pinz.toFixed(1),danado:+(fruta*(0.025+r()*0.04)).toFixed(1),pct:0,defecto:pick(DEF.slice(0,6))});
      const m=out.mermas[out.mermas.length-1];m.pct=m.danado/(m.bruto-m.pinzote)*100;}
    out.ordenes.push({...base(f,'06:00',t0-18e5),cliente:'Exportadora Demo S.A.',tipo:'22XU',marca:'Costa Verde',cajas:d===0?160:140});
    out.etiquetas.push({...base(f,'05:40',t0-3e6),fechaCorte:f,lote:L[0],cinta:cintaDe(semMenos(semHoy,12)),desde:1,hasta:60,cantidad:60,tam:'50x30'});
  }
  // campo: 14 semanas de enfunde, cosecha y caídos
  for(let k=0;k<15;k++){const sk=semMenos(semHoy,k);const f=fechaMenos(k*7+1);
    for(const lote of L){const enf=Math.round(380+r()*80);out.enfunde.push({...base(f,'07:00',Date.now()-k*6048e5-1e7),sem:sk,lote,cantidad:enf,cinta:cintaDe(sk),enfundador:pick(['Luis Mero','Carlos Vera','Jaime Tomalá'])});
      if(k>=11){const cs=Math.round(enf*(k===11?0.3:k===12?0.45:0.2));out.cosecha.push({...base(fechaMenos(1),'08:00',Date.now()-864e5),lote,cintaSem:sk%100,racimos:cs,cinta:cintaDe(sk),edad:k,cuadrilla:'Cuadrilla 1'});}
      if(k>=3&&r()<0.6)out.caidos.push({...base(fechaMenos(Math.floor(r()*7)),'09:00',Date.now()-r()*6048e5),lote,cintaSem:sk%100,cantidad:1+Math.floor(r()*5),causa:pick(['Viento','Peso del racimo','Sin apuntalar','Enfermedad'])});}}
  for(const lote of L)for(let pl=1;pl<=3;pl++){const ha=10+Math.floor(r()*3);const hn=ha+(r()<0.2?0:1);out.foliar.push({...base(fechaMenos(2),'09:30',Date.now()-1728e5),lote,planta:pl,hAnt:ha,hAct:hn,dias:7,emision:hn-ha});
    out.sanidad.push({...base(fechaMenos(2),'10:00',Date.now()-1728e5+pl),lote,planta:pl,hf:9+Math.floor(r()*4),grado:Math.floor(r()*4),otras:''});}
  const trab=['Pedro Suárez','Juan Lindao','Miguel Pozo','Ángel Reyes','Byron Quimí'];
  for(let d=6;d>=0;d--)for(const t of trab){const lab=pick(['Deshoje','Deshije','Apuntalamiento','Cosecha','Fumigación','Fertilización','Empaque']);const tar=lab==='Empaque'||lab==='Cosecha'?18:15;
    out.labores.push({...base(fechaMenos(d),'15:00',Date.now()-d*864e5-r()*1e6),trabajador:t,labor:lab,lote:pick(L),cantidad:1,unidad:'jornal',tarifa:tar,valor:tar});}
  out.aplicaciones=[];const prodsQ=[['Fumigación','Mancozeb (ejemplo)',2,'kg/ha',1],['Fumigación','Aceite agrícola (ejemplo)',8,'L/ha',0],['Fertilización','Urea (ejemplo)',150,'kg/ha',0],['Herbicida','Glifosato (ejemplo)',2,'L/ha',3]];
  L.forEach((l,i)=>{for(let k=0;k<3;k++){const q=prodsQ[(i+k)%prodsQ.length];const dd=k===0&&i===1?0:3+k*9+i;const f=fechaMenos(dd);const car=q[4]+(k===0&&i===1?2:0);
    out.aplicaciones.push({...base(f,'07:30',Date.now()-dd*864e5),lote:l,tipo:q[0],producto:q[1],dosis:q[2],unidad:q[3],area:+(3+r()*4).toFixed(1),carencia:car,responsable:pick(['Luis Mero','Carlos Vera']),hasta:fechaLocal(new Date(new Date(f+'T12:00:00').getTime()+car*864e5))});}});
  out.precios=primera?[...Array(8)].map((_,k)=>{const sk=semMenos(semHoy,k);const f=fechaMenos(k*7);return{...base(f,'09:00',Date.now()-k*6048e5),sem:sk,precio:+(6.6+r()*1.2).toFixed(2)};}):[];
  const prods=primera?[['Finca San José',620,598],['Finca La Esperanza',480,471],['Finca El Rosario',350,312]]:[];
  for(const [pr,o,rc] of prods){const bruto=rc*7.25,base2=bruto-rc*0.35-90,ret=base2*0.01;out.liquidaciones.push({...base(fechaMenos(1),'16:00',Date.now()-864e5),semana:SEM.sem,productor:pr,cajasOrden:o,cajasRec:rc,precio:7.25,bonif:0,carton:+(rc*0.35).toFixed(2),transporte:90,anticipo:0,retPct:1,bruto,ret,total:base2-ret,cumple:rc/o*100});}
  return out;
}
async function cargarDemo(){
  if(!db)return;let fs=fincas();
  if(fs.length===1&&fs[0].nombre===DEFAULT.finca){fs=[{id:fs[0].id,nombre:DEFAULT.finca,lotes:['L01','L02','L03']},{id:'F2',nombre:'Finca El Porvenir',lotes:['L01','L02']}];
    const c={...cfg,fincas:fs};delete c.lotes;delete c.lotesBase;try{await db.doc('config/main').set(c);}catch{}}
  const datos={};fs.forEach((f,i)=>{const d=demo(f.lotes,20261220+i*97,f.id,i===0);for(const [k,arr] of Object.entries(d))(datos[k]||(datos[k]=[])).push(...arr);});
  const total=Object.values(datos).reduce((a,x)=>a+x.length,0);
  $('cf-demo-res').textContent='Cargando '+total+' registros de ejemplo…';
  try{if(LOCAL){for(const [c,arr] of Object.entries(datos))db.collection(c).addMany(arr);db.flush();}
    else{for(const [c,arr] of Object.entries(datos))for(const d of arr)await db.collection(c).add(d);}
    $('cf-demo-res').textContent='Listo: '+total+' registros de ejemplo. Recorre las pantallas para verlos.';}
  catch(e){$('cf-demo-res').textContent=e?.code==='quota_exceeded'?'La base de datos se llenó antes de terminar.':'No se pudieron cargar todos los datos.';}
}
(()=>{const s=document.querySelector('section[data-v="config"]');const c=document.createElement('div');c.className='card';
  c.innerHTML=`<h2 style="font-size:20px">Datos de ejemplo</h2><p class="mut" style="margin:0">Carga una semana de una finca demo de Ecuador (racimos, cajas, merma, enfunde, labores, liquidaciones) para mostrar la app llena. Son datos inventados y quedan marcados como demo.</p><div class="row"><button class="btn" type="button" id="cf-demo">Cargar datos de ejemplo</button><button class="btn o" type="button" id="cf-reset" hidden>Borrar todo y empezar de cero</button></div><p class="mut" id="cf-demo-res" style="margin:0"></p>`;
  s.appendChild(c);
  $('cf-demo').addEventListener('click',()=>{if(sellada()){$('cf-demo-res').textContent='La jornada de hoy está sellada.';return;}cargarDemo();});
  $('cf-reset').addEventListener('click',()=>{if(LOCAL&&confirm('Se borran todos los datos guardados en este navegador. ¿Continuar?')){db.reset();$('cf-demo-res').textContent='Datos borrados.';}});})();

/* ---------- arranque ---------- */
let cambiarFinca=v=>{FSEL=v;try{localStorage.setItem(FKEY,v);}catch{}actualizarLotes();llenar();pintar();};
actualizarLotes();
$('finca-sel').addEventListener('change',e=>{if(e.target.value==='__nueva'){e.target.value=todas()?'todas':fActual().id;location.hash='#config';setTimeout(agregarFinca,60);return;}cambiarFinca(e.target.value);});
$('nav-g').addEventListener('click',e=>{const m=e.target.closest('.mas');if(m){const ab=$('nav-g').classList.toggle('abierto');m.setAttribute('aria-expanded',String(ab));}});
document.addEventListener('click',e=>{if(!e.target.closest('#nav-g'))$('nav-g').classList.remove('abierto');});
addEventListener('hashchange',ruta);ruta();llenar();pintar();setInterval(()=>{$('c-turno').textContent='Turno actual: '+turnoDe(ahora())+'. Se guarda solo con cada caja.';},60000);
(async()=>{
  const sinDatos=setTimeout(()=>aviso('No se pudo llegar a la base de datos todavía. Lo que ves puede estar desactualizado.'),10000);
  const enClaude=typeof self.claude!=='undefined'&&typeof self.claude.use==='function';
  if(enClaude){try{db=await claude.use('db');}catch{db=null;}
    try{assets=await claude.use('assets');}catch{assets=null;}
    try{sample=await claude.use('sample');if(sample){const lim=await sample.limits?.();if(lim&&!lim.images)sample=null;}}catch{sample=null;}}
  else{LOCAL=true;db=localDb();$('cf-reset').hidden=false;}
  if(!db){clearTimeout(sinDatos);aviso('Esta vista no tiene base de datos: entra con tu cuenta para guardar.');return;}
  {const col=db.collection.bind(db);db.collection=c=>{const q=col(c);const w=Object.create(q);w.add=d=>{if(todas()&&!d.finca)return Promise.reject({code:'sin_finca'});return q.add({finca:fActual().id,...d});};if(q.addMany)w.addMany=arr=>q.addMany(arr.map(d=>({finca:fActual().id,...d})));return w;};}
  const ok=()=>{clearTimeout(sinDatos);enLinea=true;if(!sellada())aviso(LOCAL?'Versión de prueba: los datos se guardan solo en este equipo. El análisis de fotos con IA se activa en la versión completa.':'',LOCAL?'ok':'warn');};
  const err=()=>{clearTimeout(sinDatos);enLinea=false;vivo();aviso('Se perdió la conexión con los datos. Recarga más tarde.','bad');};
  let pend=0;const repintar=()=>{ultAct=Date.now();if(pend)return;pend=requestAnimationFrame(()=>{pend=0;pintar();});};
  let jUnsub=null,jKey='';const subJornada=()=>{const k=todas()?'':jornadaId();if(k===jKey)return;jKey=k;if(jUnsub)try{jUnsub();}catch{};J=null;jUnsub=k?db.doc('jornadas/'+k).onSnapshot(s=>{J=s.exists?s.data():null;repintar();},err):null;};
  const refiltrar=()=>{actualizarLotes();for(const c of Object.keys(D))filtrar(c);subJornada();llenar();repintar();};
  cambiarFinca=v=>{FSEL=v;try{localStorage.setItem(FKEY,v);}catch{}refiltrar();};
  db.doc('config/main').onSnapshot(s=>{if(s.exists){const d=s.data();cfg={...DEFAULT,...d};if(!d.fincas&&d.lotes)cfg.lotesBase=d.lotes;}refiltrar();if(!s.metadata.fromCache)ok();},err);
  for(const c of Object.keys(D))db.collection(c).orderBy('creado','desc').limit(800).onSnapshot(s=>{RAW[c]=s.docs.map(d=>({id:d.id,...d.data()}));filtrar(c);repintar();if(!s.metadata.fromCache)ok();},err);
  if(foto)$('p-analizar').disabled=!sample;
})();
}
