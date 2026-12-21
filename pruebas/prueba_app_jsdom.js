// Prueba de la app en un navegador simulado (jsdom) con una base de datos falsa en memoria.
const { JSDOM } = require('jsdom');
const fs = require('fs');
const dir = __dirname + '/../app/';
let html = fs.readFileSync(dir + 'index.html', 'utf8')
  .replace('<script src="qr.js"></script>', () => '<script>' + fs.readFileSync(dir + 'qr.js', 'utf8') + '</script>')
  .replace('<script src="app.js"></script>', () => '<script>' + fs.readFileSync(dir + 'app.js', 'utf8') + '</script>')
  .replace(/<script type="module">[\s\S]*?<\/script>/, '');

// base de datos falsa
const store = {}; const subs = [];
function emit() { for (const s of subs) s(); }
function col(name) {
  const q = { _limit: 1000,
    orderBy() { return q; }, limit() { return q; }, where(f, op, v) { const q2 = Object.create(q); q2._f = [f, v]; return q2; },
    add: async (d) => { const id = 'id' + Math.random().toString(36).slice(2, 8); (store[name] ||= {})[id] = d; emit(); return { id }; },
    onSnapshot(next) { const fn = () => { const docs = Object.entries(store[name] || {}).sort((a, b) => b[1].creado - a[1].creado).map(([id, d]) => ({ id, exists: true, data: () => d, metadata: { fromCache: false } })); next({ docs, size: docs.length, empty: !docs.length, metadata: { fromCache: false } }); }; subs.push(fn); fn(); return () => {}; },
  };
  return q;
}
const db = {
  collection: col,
  doc(path) { const [c, id] = path.split('/'); return {
    set: async (d) => { (store[c] ||= {})[id] = d; emit(); },
    onSnapshot(next) { const fn = () => { const d = store[c]?.[id]; next({ id, exists: !!d, data: () => d, metadata: { fromCache: false } }); }; subs.push(fn); fn(); return () => {}; } }; }
};
const errores = [];
const dom = new JSDOM(html, { runScripts: 'dangerously', url: 'https://ejemplo.test/#patio', beforeParse(w) {
  w.claude = { use: async (n) => n === 'db' ? db : null };
  w.requestAnimationFrame = (f) => setTimeout(f, 0); w.print = () => { w.__printed = (w.__printed||0)+1; };
  w.BarcodeDetector = class { async detect() { return [{ rawValue: 'BIA1|L02-1220-007|L02|azul|2026-12-20' }]; } }; w.createImageBitmap = async () => ({}); w.URL.createObjectURL = () => 'blob:x'; w.HTMLCanvasElement.prototype.getContext = () => null;
  w.addEventListener('error', e => errores.push(e.message));
} });
const w = dom.window, $ = id => w.document.getElementById(id);
const espera = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  await espera(200);
  // datos de ejemplo
  const hoy = (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
  const add = (c, d) => db.collection(c).add({ fecha: hoy, creado: Date.now() + Math.random(), ...d });
  // semana actual
  const semHoy = (() => { const t = new Date(); const dn = t.getDay() || 7; t.setDate(t.getDate() + 4 - dn); const y0 = new Date(t.getFullYear(), 0, 1); return t.getFullYear() * 100 + Math.ceil(((t - y0) / 864e5 + 1) / 7); })();
  for (let i = 0; i < 30; i++) await add('racimos', { sem: semHoy, lote: ['L01', 'L02', 'L03'][i % 3], peso: 60 + i % 15, manos: 8, decision: i % 15 === 0 ? 'rechazo_total' : 'pasa', merma: i % 3 === 2 ? 9 : 2, defectos: i % 3 === 2 ? ['Daño de trips'] : [], ia: { manos: 8, decision: 'pasa', defectos: [] }, corregido: i % 7 === 0, tag: 'X' });
  const T0 = Date.now() - 6*36e5; for (let i = 0; i < 36; i++) await add('cajas', { creado: T0 + i*6e5, hora: String(8 + Math.floor(i/6) + (i>=24?6:0)).padStart(2,'0')+':'+String((i%6)*10).padStart(2,'0'), linea: i%2?'Línea 1':'Línea 2', sem: semHoy, peso: 41.6 + (i % 5) * 0.2, empacador: 'EMP-' + (i % 3 + 1), regalada: 0.1 + (i % 5) * 0.2, enRango: i % 5 < 3 });
  await add('labores', { sem: semHoy, trabajador: 'Juan', labor: 'Deshoje', lote: 'L01', cantidad: 2, unidad: 'jornal', tarifa: 15, valor: 30 });
  // enfunde hace 12 semanas (semana relativa)
  let s = semHoy % 100 - 12, a = Math.floor(semHoy / 100); if (s < 1) { s += 52; a--; }
  await add('enfunde', { sem: a * 100 + s, lote: 'L02', cantidad: 400, cinta: 'x' });
  await add('caidos', { lote: 'L02', cintaSem: s, cantidad: 12, causa: 'Viento' });
  await add('cosecha', { lote: 'L02', cintaSem: s, racimos: 100 });
  await add('ordenes', { cliente: 'Exportadora', tipo: '22XU', marca: 'A', cajas: 50 });
  await espera(300);

  // patio: foto con QR
  w.location.hash = '#patio'; await espera(100);
  const f = new w.File(['x'], 'r.jpg', { type: 'image/jpeg' }); Object.defineProperty($('p-file'), 'files', { value: [f], configurable: true });
  $('p-file').dispatchEvent(new w.Event('change')); await espera(300);
  console.log('Patio tras foto:', $('p-estado').textContent, '| lote:', $('p-lote').value, '| cinta:', $('p-cinta').value);
  $('p-peso').value = '72'; $('p-guardar').click(); await espera(300);
  const ult = Object.values(store.racimos).sort((a,b)=>b.creado-a.creado)[0];
  console.log('Racimo guardado:', ult.tag, ult.lote, ult.cinta, 'qr=' + ult.qr, 'turno=' + ult.turno, '|', $('p-estado').textContent);
  // probar formulario por esquema (labores)
  w.location.hash = '#labores'; await espera(100);
  $('f-labores-trabajador').value = 'Pedro'; $('f-labores-cantidad').value = '3'; $('f-labores-tarifa').value = '12';
  $('form-labores').dispatchEvent(new w.Event('submit', { cancelable: true })); await espera(200);

  const txt = id => $(id).textContent.replace(/\s+/g, ' ').trim();
  console.log('ERRORES:', errores.length ? errores : 'ninguno');
  console.log('Subtítulo:', txt('subt'));
  console.log('Panel KPI:', txt('pn-kpi').slice(0, 400));
  console.log('Tabla lote L03:', [...$('pn-tab').querySelectorAll('tr')].map(r => r.textContent.replace(/\s+/g, ' ')).find(t => t.includes('L03')));
  console.log('Inventario:', txt('inv-kpi'));
  console.log('Fila inventario:', [...$('inv-tab').querySelectorAll('tbody tr')].map(r => r.textContent.replace(/\s+/g, ' ')).join(' | '));
  console.log('Semana actual:', [...$('sm-tab').querySelectorAll('tbody tr')][0].textContent.replace(/\s+/g, ' '));
  console.log('Labores guardadas:', Object.values(store.labores).map(l => l.trabajador + ' $' + l.valor).join(', '));
  console.log('Orden:', txt('lista-orden'));
  console.log('Áreas nav:', txt('nav-g'), '| Sub:', txt('nav-s'));
  // sellar jornada
  w.location.hash = '#panel'; await espera(100);
  $('ac-tec').value = 'Técnico demo'; $('ac-form').dispatchEvent(new w.Event('submit', { cancelable: true })); await espera(200);
  console.log('Acta:', txt('pn-acta').slice(0, 200));
  console.log('Botón guardar racimo bloqueado:', $('p-guardar').disabled, '| aviso:', txt('aviso'));
  // turnos y ranking
  w.location.hash = '#turnos'; await espera(100);
  console.log('Turnos:', txt('tr-turnos'));
  console.log('Destacados:', txt('tr-dest'));
  console.log('Ranking:', [...$('tr-emp').querySelectorAll('tbody tr')].map(r => r.textContent.replace(/\s+/g, ' ')).join(' | '));
  console.log('Líneas:', txt('tr-lin'));
  console.log('En vivo:', txt('tr-vivo'));
  // etiquetas
  w.location.hash = '#etiquetas'; await espera(100);
  $('e-lote').value = 'L02'; $('e-cant').value = '5'; $('e-form').dispatchEvent(new w.Event('submit', { cancelable: true })); await espera(400);
  console.log('Etiquetas:', txt('e-res'), '| svg en impresión:', $('print-area').querySelectorAll('svg').length, '| print llamado:', w.__printed, '| css:', $('print-css').textContent.slice(0,80));
  console.log('Siguiente:', txt('e-sig'), '| lista:', txt('e-lista'));
  console.log('ERRORES FINALES:', errores.length ? errores : 'ninguno');
  process.exit(0);
})();
