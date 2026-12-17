import * as db from './store.js';
import { BRAND } from './brand.js';
import { CONFIG } from './config.js';
import { calcular, CALC_VACIO, precioKg, costoInsumo, redondearPrecio, descuentoPorCantidad } from './calc.js';
import { trama, nuevaSemilla } from './trama.js';

// ── Estado ─────────────────────────────────────────────
const S = {
  aj: null, filamentos: [], productos: [], clientes: [], presupuestos: [], pedidos: [], movimientos: [], modelos: [], calcModelo: null,
  doc: null, filtroPre: 'todos', verEntregados: false,
  calc: CALC_VACIO(), calcProd: null, draft: null, cant: 1, cantDesc: null, insumos: [],   // producto que se está editando en la calculadora
  filtroMat: 'todos', busqueda: '',
  semilla: nuevaSemilla(), ajSucio: false, gastosAbierto: false,
};
const app = document.getElementById('app');
const modal = document.getElementById('modal');

// ── Utilidades ─────────────────────────────────────────
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const nf = new Intl.NumberFormat(CONFIG.LOCALE, { style: 'currency', currency: CONFIG.MONEDA, maximumFractionDigits: 0 });
const plata = v => nf.format(Math.round(+v || 0));
const gramos = g => (Math.abs(g) >= 1000 ? (g / 1000).toLocaleString(CONFIG.LOCALE, { maximumFractionDigits: 2 }) + ' kg' : Math.round(g) + ' g');
const fecha = iso => iso ? new Date(iso).toLocaleDateString(CONFIG.LOCALE, { day: 'numeric', month: 'short' }) : '';
const fondo = (o = {}) => `<div class="fondo-trama">${trama({ semilla: S.semilla, ...o })}</div>`;
const cara = (n, cls = '') => `<span class="cara ${cls}" aria-hidden="true">${BRAND[n] || ''}</span>`;

const ICON = {
  inicio: '<path d="M4 11.5 12 5l8 6.5V20a1 1 0 0 1-1 1h-4.5v-5.5h-5V21H5a1 1 0 0 1-1-1z"/>',
  stock: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/><path d="M12 4v3M12 17v3M4 12h3M17 12h3"/>',
  calc: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 7.5h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 15.5h.01M12 15.5h.01M15.5 15.5h.01"/>',
  prod: '<path d="M12 3 4 7.5v9L12 21l8-4.5v-9z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/>',
  ajustes: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M4.2 7.4l2 1.2M17.8 15.4l2 1.2M4.2 16.6l2-1.2M17.8 8.6l2-1.2"/><circle cx="12" cy="12" r="7"/>',
  pedidos: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  presup: '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
  finanzas: '<path d="M4 19h16M7 15v-3M12 15V8M17 15v-6"/>',
  stats: '<path d="M4 20V4M4 20h16"/><path d="m7 15 4-4 3 3 5-6"/>',
  stl: '<path d="M4 6a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/>',
  mas: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  salir: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l4-4-4-4M14 12H4"/>',
  mas2: '<path d="M12 5v14M5 12h14"/>',
  editar: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  basura: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
  balanza: '<path d="M5 20h14M12 4v16M6 8h12M6 8l-3 6a3 3 0 0 0 6 0zM18 8l-3 6a3 3 0 0 0 6 0z"/>',
  menos: '<path d="M5 12h14"/>',
  copiar: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  guardar: '<path d="M5 4h11l3 3v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z"/><path d="M8 4v5h7M8 20v-6h8v6"/>',
  descargar: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  subir: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  usuario: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>',
  flecha: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  imagen: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="m4 18 5-5 4 4 3-3 4 4"/>',
  wa: '<path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a4 4 0 0 1-2-2l.8-1-1-2z"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
  grilla: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  lista: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
  estrella: '<path d="m12 3.8 2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8z"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  clientes: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19a6 6 0 0 1 12 0"/><path d="M15.5 5.2a3.2 3.2 0 0 1 0 5.6M17.5 13.6A6 6 0 0 1 21 19"/>',
};
const ic = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;

function toast(msg, tipo = 'ok') {
  const caras = { ok: 'carita-feliz', guardado: 'carita-amorosa', error: 'carita-triste', alerta: 'carita-ofendida', pendiente: 'carita-rayada' };
  const el = document.createElement('div');
  el.className = 'toast ' + (tipo === 'error' ? 'error' : '');
  el.innerHTML = cara(caras[tipo] || caras.ok) + `<span>${esc(msg)}</span>`;
  document.getElementById('toasts').append(el);
  setTimeout(() => el.remove(), tipo === 'error' ? 6000 : 3200);
}

function fallo(e) {
  console.error(e);
  toast(e?.message?.includes('fetch') ? 'No hay conexión con la base de datos. Revisá internet.' : (e?.message || 'Algo salió mal.'), 'error');
}

// Modal genérico con formulario. onOk recibe FormData; si devuelve false, no cierra.
function abrirModal(html, onOk) {
  modal.innerHTML = `<form method="dialog" class="modal-in">${html}</form>`;
  const form = $('form', modal);
  form.addEventListener('submit', async ev => {
    if (ev.submitter?.value === 'cancelar') return;
    ev.preventDefault();
    try {
      const r = await onOk?.(new FormData(form), form);
      if (r !== false) modal.close();
    } catch (e) { fallo(e); }
  });
  modal.showModal();
  setTimeout(() => $('input:not([type=hidden]),select', form)?.focus(), 30);
}
const pieModal = (ok = 'Guardar', extra = '') => `<div class="fila fin">${extra}<button class="btn fantasma" value="cancelar" formnovalidate>Cancelar</button><button class="btn" value="ok">${ok}</button></div>`;

function confirmar(titulo, texto, ok = 'Eliminar') {
  return new Promise(res => {
    abrirModal(`<div class="fila" style="gap:16px;align-items:flex-start">${cara('carita-ofendida', '').replace('class="cara', 'style="width:64px;height:64px;flex:none" class="cara')}
      <div><h2>${esc(titulo)}</h2><p class="muted">${esc(texto)}</p></div></div>${pieModal(ok)}`, () => res(true));
    modal.addEventListener('close', () => res(false), { once: true });
  });
}

// ── Datos ──────────────────────────────────────────────
async function cargarTodo() {
  const [aj, fil, prod, cli, pre, ped, mov, mod, ins] = await Promise.all([db.leerAjustes(), ...['filamentos', 'productos', 'clientes', 'presupuestos', 'pedidos', 'movimientos', 'modelos', 'insumos'].map(t => db.listar(t))]);
  S.aj = aj; S.filamentos = fil; S.productos = prod.map(normProd); S.insumos = ins; S.clientes = cli; S.presupuestos = pre; S.pedidos = ped; S.movimientos = mov; S.modelos = mod;
  if (!S.calc.impresoraId) S.calc.impresoraId = aj.impresoras[0]?.id || '';
}

const estadoBobina = f => {
  const r = +f.restante || 0;
  if (r <= 0) return { t: 'Agotada', c: 'gris' };
  if (r <= (+f.alerta || 0)) return { t: 'Stock bajo', c: 'naranja' };
  if (r >= (+f.pesoInicial || 0)) return { t: 'Nueva', c: 'ok' };
  return { t: 'En uso', c: '' };
};
const bajas = () => S.filamentos.filter(f => +f.restante > 0 && +f.restante <= +f.alerta);
const nombreFil = f => `${f.material} ${f.color}${f.marca ? ' · ' + f.marca : ''}`;

// ── Rutas ──────────────────────────────────────────────
const RUTAS = {
  inicio: { t: 'Inicio', i: 'inicio', v: vInicio },
  stock: { t: 'Stock', i: 'stock', v: vStock },
  calculadora: { t: 'Calculadora', i: 'calc', v: vCalc },
  productos: { t: 'Productos', i: 'prod', v: vProductos },
  pedidos: { t: 'Pedidos', i: 'pedidos', v: vPedidos },
  pedido: { t: 'Pedido', i: 'pedidos', v: () => vEditor('pedido'), padre: 'pedidos' },
  presupuestos: { t: 'Presupuestos', i: 'presup', v: vPresupuestos },
  presupuesto: { t: 'Presupuesto', i: 'presup', v: () => vEditor('presupuesto'), padre: 'presupuestos' },
  clientes: { t: 'Clientes', i: 'clientes', v: vClientes },
  finanzas: { t: 'Finanzas', i: 'finanzas', v: vFinanzas },
  estadisticas: { t: 'Estadísticas', i: 'stats', v: vEstadisticas },
  stl: { t: 'Biblioteca STL', i: 'stl', v: vBiblioteca },
  lista: { t: 'Lista de precios', i: 'presup', v: vLista, padre: 'productos' },
  ajustes: { t: 'Ajustes', i: 'ajustes', v: vAjustes },
  mas: { t: 'Más', i: 'mas', v: vMas },
};
const rutaActual = () => (location.hash.replace(/^#\/?/, '').split('/')[0] || 'inicio');
const rutaParam = () => location.hash.replace(/^#\/?/, '').split('/')[1] || 'nuevo';

function render() {
  if (!db.usuario) return renderLogin();
  const r = rutaActual(); const R = RUTAS[r] || RUTAS.inicio;
  const link = (k, cls = '') => { const x = RUTAS[k]; return `<a href="#/${k}" class="${cls} ${k === r || R.padre === k ? 'activo' : ''} ${x.pronto ? 'pronto' : ''}">${ic(x.i)}<span>${x.t}</span>${x.pronto ? `<span class="tag">Etapa ${x.pronto}</span>` : ''}</a>`; };
  const nb = bajas().length;
  app.innerHTML = `
  <div class="topbar"><span class="marca">${BRAND.logotipo}</span><button data-act="salir" aria-label="Cerrar sesión">${ic('salir')}</button></div>
  <div class="shell">
    <nav class="nav" aria-label="Secciones">
      ${fondo({ ancho: 300, alto: 1000, densidad: .4, color: '#84affb', opacidad: .22 })}
      <span class="marca" aria-label="ChéVere">${BRAND.logotipo}</span>
      ${['inicio', 'pedidos', 'presupuestos', 'clientes'].map(k => link(k)).join('')}
      <div class="sep">Taller</div>
      ${['stock', 'calculadora', 'productos', 'stl'].map(k => link(k)).join('')}
      <div class="sep">Números</div>
      ${['finanzas', 'estadisticas'].map(k => link(k)).join('')}

      <div class="sep">Negocio</div>
      ${link('ajustes')}
      <div class="pie">${cara('carita-feliz')}<div><b>${esc(db.usuario.nombre)}</b><div style="opacity:.7">${db.modo === 'demo' ? 'Modo demo' : 'Conectado'}</div></div>
        <button data-act="salir" title="Cerrar sesión" aria-label="Cerrar sesión">${ic('salir')}</button></div>
    </nav>
    <main class="main" id="main">${R.pronto ? vPronto(R) : R.v()}</main>
  </div>
  <nav class="tabbar" aria-label="Secciones">
    ${['inicio', 'pedidos', 'calculadora', 'stock', 'mas'].map(k => `<a href="#/${k}" class="${k === r || R.padre === k || (k === 'mas' && (RUTAS[r]?.pronto || ['ajustes', 'productos', 'presupuestos', 'presupuesto', 'clientes', 'finanzas', 'estadisticas', 'stl'].includes(r))) ? 'activo' : ''}">${ic(RUTAS[k].i)}<span>${k === 'calculadora' ? 'Calcular' : RUTAS[k].t}</span></a>`).join('')}
  </nav>`;
  document.title = `${R.t} · ChéVere`;
  if (r === 'calculadora') pintarResultado();
  if (r === 'presupuesto' || r === 'pedido') pintarDoc();
  if (r === 'pedidos') ajustarTablero();
  if (r === 'lista') pintarLista();
  if (nb && r === 'inicio') {} // el aviso ya está en la vista
}

// ── Login ──────────────────────────────────────────────
function renderLogin() {
  const demo = db.modo === 'demo';
  app.innerHTML = `<div class="login">
    <div class="lado">${fondo({ ancho: 900, alto: 1000, densidad: .5, color: '#84affb', opacidad: .35 })}<span class="marca">${BRAND.imagotipo}</span>
      <div><p style="max-width:340px;font-size:18px;margin:0 0 18px">Panel de herramientas del taller. Stock, costos y productos en un solo lugar.</p></div>
      <div class="fila entre" style="align-items:flex-end"><button class="btn peq mezclar" data-act="mezclar" type="button">Mezclar trama</button>${cara('boquita-feliz')}</div></div>
    <div class="form"><div>
      <h1 style="margin-bottom:6px">Hola de nuevo</h1>
      <p class="muted" style="margin:0 0 22px">${demo ? 'Estás en modo demo: los datos quedan guardados solo en este navegador. Elegí con qué nombre entrar.' : 'Entrá con tu cuenta.'}</p>
      <form id="f-login" class="stack">
        ${demo ? `<label class="campo">Tu nombre<input name="nombre" type="text" required autocomplete="name" placeholder="Ramiro"></label>`
               : `<label class="campo">Email<input name="email" type="email" required autocomplete="email"></label>
                  <label class="campo">Contraseña<input name="password" type="password" required autocomplete="current-password"></label>`}
        <div id="login-err" class="error-txt" hidden></div>
        <button class="btn" style="width:100%;justify-content:center">Entrar</button>
      </form></div></div></div>`;
  $('#f-login').addEventListener('submit', async ev => {
    ev.preventDefault();
    const fd = new FormData(ev.target); const err = $('#login-err');
    try {
      if (demo) db.loginDemo(fd.get('nombre').trim());
      else await db.login(fd.get('email').trim(), fd.get('password'));
      app.innerHTML = `<div class="cargando">${cara('boquita-rayado', 'rayado')}<span>Cargando el taller…</span></div>`;
      await cargarTodo(); render();
    } catch (e) { err.hidden = false; err.textContent = /fetch|network/i.test(e.message) ? 'No hay conexión con la base de datos. Revisá internet y probá de nuevo.' : e.message; }
  });
}

// ── Inicio ─────────────────────────────────────────────
function vInicio() {
  const hora = new Date().getHours();
  const saludo = hora < 13 ? 'Buen día' : hora < 20 ? 'Buenas tardes' : 'Buenas noches';
  const totalG = S.filamentos.reduce((a, f) => a + Math.max(0, +f.restante || 0), 0);
  const valor = S.filamentos.reduce((a, f) => a + Math.max(0, +f.restante || 0) / 1000 * precioKg(f), 0);
  const b = bajas();
  const subieron = S.productos.filter(p => desfaseProd(p) >= 5); const insB = insumosBajos();
  const act = activos(); const atr = act.filter(p => p.entrega && diasHasta(p.entrega) < 0);
  const porCobrar = S.pedidos.filter(p => p.estado !== 'cancelado').reduce((a, p) => a + Math.max(0, totales(p).saldo), 0);
  const prox = act.slice().sort((a, b) => (a.entrega || '9').localeCompare(b.entrega || '9')).slice(0, 6);
  const porMat = {};
  S.filamentos.forEach(f => { porMat[f.material] = (porMat[f.material] || 0) + Math.max(0, +f.restante || 0); });
  return `
  <div class="cabecera"><div><h1>${saludo}, ${esc(db.usuario.nombre)}</h1><p class="muted">Esto es lo que pasa hoy en el taller.</p></div>
    <div class="fila"><a class="btn sec" href="#/calculadora">${ic('calc')}Calcular precio</a><button class="btn" data-act="nuevo-presupuesto">${ic('presup')}Nuevo presupuesto</button></div></div>
  ${db.modo === 'demo' ? `<div class="aviso azul" style="margin-bottom:16px">${cara('carita-rayada')}<div><b>Modo demo</b><p class="small muted">Los datos son de ejemplo y quedan solo en este navegador. Cuando conectes Supabase, se sincronizan entre tu PC, tu celular y tu socia.</p></div></div>` : ''}
  ${b.length ? `<div class="aviso" style="margin-bottom:16px">${cara('boquita-ofendido', 'alerta')}<div><b>${b.length === 1 ? 'Hay 1 bobina por acabarse' : `Hay ${b.length} bobinas por acabarse`}</b>
     <p class="small">${b.map(f => `${esc(nombreFil(f))} (${gramos(f.restante)})`).join(' · ')}</p></div><a class="btn peq naranja" style="margin-left:auto" href="#/stock">Ver stock</a></div>` : ''}
  ${insB.length ? `<div class="aviso" style="margin-bottom:16px">${cara('boquita-ofendido', 'alerta')}<div><b>${insB.length === 1 ? 'Hay 1 insumo por acabarse' : `Hay ${insB.length} insumos por acabarse`}</b><p class="small">${insB.map(i => `${esc(i.nombre)} (${+i.stock} u)`).join(' · ')}</p></div><a class="btn peq naranja" style="margin-left:auto" href="#/stock/insumos">Ver insumos</a></div>` : ''}
  ${atr.length ? `<div class="aviso" style="margin-bottom:16px">${cara('carita-ofendida', 'alerta')}<div><b>${atr.length === 1 ? 'Hay 1 pedido atrasado' : `Hay ${atr.length} pedidos atrasados`}</b><p class="small">${atr.map(p => `${numPed(p.numero)} · ${esc(nombreCli(p.clienteId))}`).join(' · ')}</p></div><a class="btn peq naranja" style="margin-left:auto" href="#/pedidos">Ver pedidos</a></div>` : ''}
  <div class="grid g4 mini">
    <div class="card stat"><span class="v num">${act.length}</span><span class="l">Pedidos en curso</span></div>
    <div class="card stat ${porCobrar ? 'alerta' : ''}"><span class="v num">${plata(porCobrar)}</span><span class="l">Por cobrar</span></div>
    <div class="card stat"><span class="v num">${gramos(totalG)}</span><span class="l">Filamento · ${plata(valor)}</span></div>
    <div class="card stat"><span class="v num">${S.presupuestos.filter(p => p.estado === 'enviado').length}</span><span class="l">Presupuestos sin respuesta</span></div>
  </div>
  <div class="card" style="margin-top:16px"><div class="fila entre" style="margin-bottom:8px"><h3 style="margin:0">Próximas entregas</h3><a class="small" href="#/pedidos">Ver tablero</a></div>
    ${prox.length ? `<div class="scroll"><table class="tabla filas-click">${prox.map(p => `<tr data-act="abrir-pedido" data-id="${p.id}"><td><b>${numPed(p.numero)}</b></td><td>${esc(nombreCli(p.clienteId))}<div class="small muted">${(p.items || []).map(i => `${i.cantidad} × ${esc(i.descripcion)}`).join(', ')}</div></td><td>${chipEntrega(p)}</td><td><span class="chip ${ESTADOS_PED.find(e => e.k === p.estado)?.c}">${ESTADOS_PED.find(e => e.k === p.estado)?.t}</span></td><td class="d num">${totales(p).saldo > 0.5 ? `debe ${plata(totales(p).saldo)}` : '<span class="chip ok">Pagado</span>'}</td></tr>`).join('')}</table></div>`
      : `<p class="muted" style="margin:0">No hay pedidos en curso. <a href="#/pedidos" data-act="nuevo-pedido">Cargar uno</a></p>`}
  </div>
  <div class="grid g2" style="margin-top:16px">
    <div class="card"><h3>Stock por material</h3>
      ${Object.keys(porMat).length ? `<table class="tabla">${Object.entries(porMat).sort((a, b) => b[1] - a[1]).map(([m, g]) => `<tr><td>${esc(m)}</td><td class="d num">${gramos(g)}</td></tr>`).join('')}</table>`
        : `<p class="muted">Todavía no cargaste bobinas.</p>`}
    </div>
    <div class="card"><h3>Productos</h3>
      ${subieron.length ? `<div class="aviso" style="margin-bottom:12px">${cara('carita-ofendida', 'alerta')}<div class="small"><b>${subieron.length} producto${subieron.length > 1 ? 's' : ''} con costos más altos</b> que cuando los guardaste. <a href="#/productos">Revisar precios</a></div></div>` : ''}
      ${S.productos.length ? `<table class="tabla">${S.productos.slice(-5).reverse().map(p => `<tr><td><a href="#/productos" data-act="abrir-prod" data-id="${p.id}">${esc(p.nombre)}</a></td><td class="d num">${p.variantes.length > 1 ? '<span class="small muted">desde</span> ' : ''}${plata(desdeProd(p))}</td></tr>`).join('')}</table>`
        : `<p class="muted">Calculá un precio y guardalo como producto para tenerlo a mano.</p>`}
    </div>
  </div>
  ${''}<div hidden><div class="fila" style="gap:16px">${cara('boquita-rayado', 'rayado').replace('class="cara', 'style="width:70px;height:70px" class="cara')}
    <div><h3 style="margin:0">En construcción</h3><p class="muted small" style="margin:4px 0 0">Finanzas, estadísticas y la biblioteca de STL llegan en las próximas etapas.</p></div></div></div>`;
}

// ── Stock ──────────────────────────────────────────────
function vStock() {
  if (rutaParam() === 'insumos') return vInsumos();
  const mats = ['todos', ...new Set(S.filamentos.map(f => f.material))];
  const q = S.busqueda.toLowerCase();
  const lista = S.filamentos
    .filter(f => S.filtroMat === 'todos' || f.material === S.filtroMat)
    .filter(f => !q || `${f.material} ${f.color} ${f.marca}`.toLowerCase().includes(q))
    .sort((a, b) => (+a.restante || 0) / (+a.pesoInicial || 1) - (+b.restante || 0) / (+b.pesoInicial || 1));
  return `
  <div class="cabecera"><div><h1>Stock</h1><p class="muted">${S.filamentos.length} bobinas · ${gramos(S.filamentos.reduce((a, f) => a + Math.max(0, +f.restante || 0), 0))} disponibles</p></div>
    <button class="btn" data-act="nueva-bobina">${ic('mas2')}Nueva bobina</button></div>
  ${tabsStock('fil')}
  ${S.filamentos.length ? `<div class="fila entre" style="margin-bottom:16px">
      <div class="tabs" role="tablist">${mats.map(m => `<button data-act="filtro" data-v="${esc(m)}" class="${S.filtroMat === m ? 'on' : ''}">${m === 'todos' ? 'Todos' : esc(m)}</button>`).join('')}</div>
      <input type="search" id="buscar" placeholder="Buscar color o marca" value="${esc(S.busqueda)}" style="max-width:260px"></div>
    <div class="grid auto">${lista.map(tarjetaBobina).join('') || `<p class="muted">No hay bobinas que coincidan.</p>`}</div>`
  : `<div class="card vacio">${fondo({ ancho: 1000, alto: 420, densidad: .45, opacidad: .25 })}${cara('boquita-feliz')}<h2>Sin bobinas todavía</h2><p>Cargá tus filamentos para saber cuánto te queda de cada color y recibir avisos antes de que se terminen.</p><button class="btn" data-act="nueva-bobina">${ic('mas2')}Cargar la primera</button></div>`}`;
}

function tarjetaBobina(f) {
  const e = estadoBobina(f);
  const pct = Math.max(0, Math.min(100, (+f.restante || 0) / (+f.pesoInicial || 1) * 100));
  const m = f._meta || {};
  return `<div class="card bobina">
    <div class="top"><span class="disco" style="background:${esc(f.hex || '#ccc')}"></span>
      <div style="min-width:0"><h3>${esc(f.color)}</h3><div class="muted small">${esc(f.material)}${f.marca ? ' · ' + esc(f.marca) : ''}</div></div>
      <span class="chip ${e.c}" style="margin-left:auto">${e.t}</span></div>
    <div><div class="fila entre small"><b class="num">${gramos(+f.restante || 0)}</b><span class="muted num">de ${gramos(+f.pesoInicial || 0)}</span></div>
      <div class="barra ${e.c === 'naranja' ? 'baja' : ''}"><i style="width:${pct}%"></i></div></div>
    <div class="fila entre small"><span class="muted">${plata(precioKg(f))}/kg</span><span class="meta">${m.editadoPor ? `Actualizó ${esc(db.nombreDe(m.editadoPor))} · ${fecha(m.editado)}` : ''}</span></div>
    <div class="acciones">
      <button class="btn peq" data-act="pesar" data-id="${f.id}">${ic('balanza')}Pesar</button>
      <button class="btn peq sec" data-act="descontar" data-id="${f.id}">${ic('menos')}Restar</button>
      <span style="margin-left:auto"></span>
      <button class="icono-btn" data-act="editar-bobina" data-id="${f.id}" title="Editar" aria-label="Editar">${ic('editar')}</button>
      <button class="icono-btn" data-act="duplicar-bobina" data-id="${f.id}" title="Cargar otra igual" aria-label="Cargar otra igual">${ic('copiar')}</button>
      <button class="icono-btn" data-act="borrar-bobina" data-id="${f.id}" title="Eliminar" aria-label="Eliminar">${ic('basura')}</button>
    </div></div>`;
}

function formBobina(f = {}, titulo = 'Nueva bobina') {
  const v = k => esc(f[k] ?? '');
  const materiales = ['PLA', 'PLA+', 'PLA Silk', 'PLA Mate', 'PETG', 'ABS', 'ASA', 'TPU', 'Nylon'];
  abrirModal(`<h2 style="margin-bottom:16px">${titulo}</h2>
    <div class="grid g2">
      <label class="campo">Material<input name="material" list="mats" required value="${v('material') || 'PLA'}"><datalist id="mats">${materiales.map(m => `<option value="${m}">`).join('')}</datalist></label>
      <label class="campo">Marca<input name="marca" value="${v('marca')}" placeholder="Grilon3, Bambu Lab…"></label>
      <label class="campo">Color<div class="fila" style="flex-wrap:nowrap"><input name="hex" type="color" value="${v('hex') || '#0259dd'}" aria-label="Muestra de color"><input name="color" required value="${v('color')}" placeholder="Azul"></div></label>
      <label class="campo">Precio de la bobina<div class="prefijo"><span>$</span><input name="precio" type="number" min="0" step="1" required value="${v('precio')}"></div></label>
      <label class="campo">Peso neto del filamento<div class="sufijo"><input name="pesoInicial" type="number" min="1" step="1" required value="${v('pesoInicial') || 1000}"><span>g</span></div></label>
      <label class="campo">Restante<div class="sufijo"><input name="restante" type="number" min="0" step="1" value="${v('restante')}" placeholder="Igual al peso neto"><span>g</span></div></label>
      <label class="campo">Carrete vacío (tara)<div class="sufijo"><input name="tara" type="number" min="0" step="1" value="${v('tara') || 230}"><span>g</span></div><span class="ayuda">Para pesar la bobina entera en la balanza.</span></label>
      <label class="campo">Avisar cuando queden<div class="sufijo"><input name="alerta" type="number" min="0" step="10" value="${v('alerta') || 150}"><span>g</span></div></label>
      <label class="campo">Fecha de compra<input name="compra" type="date" value="${v('compra') || new Date().toISOString().slice(0, 10)}"></label>
      <label class="campo">Notas<input name="notas" value="${v('notas')}" placeholder="Temp., dónde está guardada…"></label>
      ${!f.id ? `<label class="fila small" style="grid-column:1/-1;gap:8px;cursor:pointer"><input type="checkbox" name="_gasto" checked style="width:18px;height:18px">Registrar la compra como gasto en Finanzas</label>` : ''}
    </div>${pieModal()}`, async fd => {
    const o = Object.fromEntries(fd); const comoGasto = o._gasto; delete o._gasto;
    ['precio', 'pesoInicial', 'restante', 'tara', 'alerta'].forEach(k => o[k] = o[k] === '' ? '' : +o[k]);
    if (o.restante === '') o.restante = o.pesoInicial;
    const g = await db.guardar('filamentos', { ...f, ...o });
    const i = S.filamentos.findIndex(x => x.id === g.id);
    i >= 0 ? (S.filamentos[i] = g) : S.filamentos.push(g);
    if (comoGasto && +o.precio > 0) { const m = await db.guardar('movimientos', { tipo: 'gasto', fecha: o.compra || hoyISO(), monto: +o.precio, categoria: 'Filamento', descripcion: `Bobina ${o.material} ${o.color}${o.marca ? ' ' + o.marca : ''}`, medio: 'Transferencia' }); S.movimientos.push(m); }
    toast(f.id ? 'Bobina actualizada' : 'Bobina cargada', 'guardado'); render();
  });
}

function pesar(f) {
  abrirModal(`<h2>Pesar bobina</h2><p class="muted">${esc(nombreFil(f))}. Poné la bobina entera en la balanza.</p>
    <div class="grid g2" style="margin-top:12px">
      <label class="campo">Lectura de la balanza<div class="sufijo"><input name="lectura" type="number" min="0" step="1" required id="lec"><span>g</span></div></label>
      <label class="campo">Carrete vacío<div class="sufijo"><input name="tara" type="number" min="0" step="1" value="${esc(f.tara ?? 0)}" id="tara"><span>g</span></div></label>
    </div><p class="small" id="res-peso" style="margin:12px 0 0">Filamento restante: <b>—</b></p>${pieModal('Actualizar')}`, async fd => {
    const rest = Math.max(0, +fd.get('lectura') - +fd.get('tara'));
    await actualizarBobina(f, { restante: rest, tara: +fd.get('tara') });
  });
  const upd = () => { const r = Math.max(0, +$('#lec').value - +$('#tara').value); $('#res-peso b').textContent = $('#lec').value ? gramos(r) : '—'; };
  $('#lec').addEventListener('input', upd); $('#tara').addEventListener('input', upd);
}

function descontar(f) {
  abrirModal(`<h2>Descontar filamento</h2><p class="muted">${esc(nombreFil(f))} · quedan ${gramos(+f.restante || 0)}</p>
    <label class="campo" style="margin-top:12px">Gramos usados<div class="sufijo"><input name="g" type="number" min="1" step="1" required><span>g</span></div><span class="ayuda">Usá el peso que te da el slicer, con purgas incluidas.</span></label>${pieModal('Descontar')}`, async fd => {
    await actualizarBobina(f, { restante: Math.max(0, (+f.restante || 0) - +fd.get('g')) });
  });
}

async function actualizarBobina(f, cambios) {
  const g = await db.guardar('filamentos', { ...f, ...cambios });
  S.filamentos[S.filamentos.findIndex(x => x.id === g.id)] = g;
  const e = estadoBobina(g);
  if (e.t === 'Stock bajo') toast(`Ojo: quedan ${gramos(g.restante)} de ${g.color}`, 'alerta');
  else if (e.t === 'Agotada') toast(`Se terminó el ${g.material} ${g.color}`, 'error');
  else toast(`Quedan ${gramos(g.restante)} de ${g.color}`, 'ok');
  render();
}

// ── Calculadora ────────────────────────────────────────
const MULTS = [
  { m: 1.5, r: 'Pedidos grandes / mayorista' },
  { m: 2, r: 'Alto volumen, piezas simples' },
  { m: 2.5, r: 'Volumen medio' },
  { m: 3, r: 'Venta minorista' },
  { m: 4, r: 'Piezas personalizadas' },
  { m: 5, r: 'Llaveros y piezas chicas' },
];
const impActual = () => S.aj.impresoras.find(i => i.id === S.calc.impresoraId) || S.aj.impresoras[0];
const margenActual = () => (S.calc.margen === '' || S.calc.margen == null ? +S.aj.margen : +S.calc.margen);
const uidCorto = () => Math.random().toString(36).slice(2, 9);

// ── Modelo de producto: variantes, colores, fotos, stock ──
// Un producto viejo (con "calc" suelto) se convierte en un producto con una sola variante.
function normProd(p) {
  if (Array.isArray(p.variantes) && p.variantes.length) return p;
  const { calc, guardado, ...resto } = p;
  return { ...resto, colores: p.colores || [], fotos: p.fotos || [],
    variantes: [{ id: 'v1', nombre: '', calc: { ...CALC_VACIO(), ...(calc || {}) }, precio: guardado?.precio ?? null, guardado: guardado || null, stock: {} }] };
}
const calcVar = (v, fijo = v.precio) => calcular(v.calc, S.aj, S.filamentos, S.insumos, { precioFijo: fijo });
const precioVig = v => calcVar(v).canales[0]?.precio || 0;
const precioCanal = (v, canalId) => { const r = calcVar(v); return (r.canales.find(c => c.id === canalId) || r.canales[0])?.precio || 0; };
const desfaseVar = v => { if (!v.guardado?.costo) return 0; return (calcVar(v).costo / v.guardado.costo - 1) * 100; };
const desfaseProd = p => Math.max(0, ...p.variantes.map(desfaseVar));
const nombreVar = (p, v) => [p.nombre, v.nombre].filter(Boolean).join(' · ');
const stockVar = v => Object.values(v.stock || {}).reduce((a, x) => a + (+x || 0), 0);
const stockProd = p => p.variantes.reduce((a, v) => a + stockVar(v), 0);
const fotoProd = p => p.fotos?.[0] || S.modelos.find(m => m.id === p.modeloId)?.foto || '';
const desdeProd = p => Math.min(...p.variantes.map(precioVig));
const vendidos = (p, dias = 90) => { const d = sumarDias(hoyISO(), -dias); return S.pedidos.filter(x => x.estado !== 'cancelado' && x.fecha >= d).reduce((a, x) => a + (x.items || []).filter(i => i.productoId === p.id).reduce((b, i) => b + (+i.cantidad || 0), 0), 0); };

// Borrador de la calculadora: el producto (nuevo o existente) con sus variantes.
// S.calc siempre apunta al calc de la variante activa.
function borrador(variantes, prodId = null, modeloId = null) {
  S.draft = { variantes, i: 0 }; S.calcProd = prodId; S.calcModelo = modeloId;
  S.calc = S.draft.variantes[0].calc; S.cant = 1; S.cantDesc = null;
  if (!S.calc.impresoraId) S.calc.impresoraId = S.aj?.impresoras[0]?.id || '';
}
function calcNueva(calc = {}) { borrador([{ id: uidCorto(), nombre: '', calc: { ...CALC_VACIO(), ...calc }, precio: null, guardado: null, stock: {} }]); }
const varActual = () => S.draft.variantes[S.draft.i];

function vCalc() {
  if (!S.draft) calcNueva();
  const c = S.calc; const aj = S.aj; const imp = impActual();
  // insumos y packaging de versiones viejas pasan a "otros gastos"
  if (+c.packaging) { c.insumos = (+c.insumos || 0) + +c.packaging; c.packaging = 0; }
  c.insumosLst ||= [];
  const opcFil = sel => `<option value="">Precio manual por kg</option>` + S.filamentos.map(f => `<option value="${f.id}" ${f.id === sel ? 'selected' : ''}>${esc(nombreFil(f))} · ${plata(precioKg(f))}/kg${+f.restante <= 0 ? ' (agotada)' : ''}</option>`).join('');
  const num = (attr, val, suf, extra = '') => `<div class="${suf === '$' ? 'prefijo' : 'sufijo'}">${suf === '$' ? '<span>$</span>' : ''}<input type="number" ${attr} value="${esc(val)}" min="0" step="any" ${extra}>${suf !== '$' ? `<span>${suf}</span>` : ''}</div>`;
  const editando = S.calcProd && S.productos.find(p => p.id === S.calcProd);
  const vs = S.draft.variantes;
  return `
  <div class="cabecera"><div><h1>Calculadora</h1><p class="muted">${editando ? `Editando <b>${esc(editando.nombre)}</b>` : S.calcModelo && S.modelos.find(x => x.id === S.calcModelo) ? `Desde el modelo <b>${esc(S.modelos.find(x => x.id === S.calcModelo).nombre)}</b>` : 'Calculá el costo real de tus impresiones y el precio sugerido de venta.'}</p></div>
    ${editando || c.lineas.some(l => l.gramos) ? `<button class="btn fantasma" data-act="limpiar-calc">Empezar de cero</button>` : ''}</div>
  <div class="calc">
    <div>
      <div class="card"><div class="fila entre" style="margin-bottom:12px"><h3 style="margin:0">Perfil</h3>${S.ajSucio ? '<span class="chip naranja">Cambios sin guardar</span>' : ''}</div>
        <div class="fila" style="flex-wrap:nowrap">
          <select data-c="impresoraId" aria-label="Impresora">${aj.impresoras.map(i => `<option value="${esc(i.id)}" ${i.id === imp.id ? 'selected' : ''}>${esc(i.nombre)}</option>`).join('')}</select>
          <button class="btn ${S.ajSucio ? '' : 'sec'}" data-act="guardar-perfil" ${S.ajSucio ? '' : 'disabled'}>${ic('guardar')}Actualizar perfil</button>
        </div>
        <details class="gastos" ${S.gastosAbierto ? 'open' : ''}><summary>Gastos fijos <span class="muted small">· luz ${plata(aj.tarifaKwh)}/kWh · ${esc(imp.watts)} W · vida útil ${esc(imp.vidaUtilHs)} h</span></summary>
          <div class="grid g2" style="margin-top:14px">
            <label class="campo">Precio del kWh${num('data-aj="tarifaKwh"', aj.tarifaKwh, '$')}</label>
            <label class="campo">Consumo de la impresora${num('data-impc="watts"', imp.watts, 'W')}<span class="ayuda">Promedio durante la impresión, no el pico.</span></label>
            <label class="campo">Precio de la impresora${num('data-impc="precio"', imp.precio, '$')}</label>
            <label class="campo">Vida útil${num('data-impc="vidaUtilHs"', imp.vidaUtilHs, 'h')}</label>
            <label class="campo">Repuestos${num('data-impc="repuestosHora"', imp.repuestosHora, '$/h')}<span class="ayuda">Boquillas, PEI, correas…</span></label>
            <label class="campo">Valor de tu hora${num('data-aj="valorHora"', aj.valorHora, '$')}</label>
            <label class="campo">Desperdicio de filamento${num('data-aj="desperdicio"', aj.desperdicio, '%')}</label>
            <label class="campo">Margen de error${num('data-aj="fallos"', aj.fallos, '%')}<span class="ayuda">Impresiones que salen mal.</span></label>
          </div></details>
      </div>
      <div class="card"><div class="fila entre" style="margin-bottom:12px;gap:8px">
          <h3 style="margin:0">Pieza</h3>
          <div class="tabs variantes">${vs.map((v, i) => `<button data-act="var-sel" data-i="${i}" class="${i === S.draft.i ? 'on' : ''}">${esc(v.nombre || (vs.length > 1 ? `Variante ${i + 1}` : 'Única'))}${i === S.draft.i ? `<span class="var-edit" data-act="var-editar" data-i="${i}" role="button" aria-label="Renombrar o quitar variante">${ic('editar')}</span>` : ''}</button>`).join('')}
            <button data-act="var-nueva" title="Agregar un tamaño o versión con su propio costo">${ic('mas2')}Variante</button></div>
        </div>
        <div class="grid tiempo-grid" style="grid-template-columns:1.3fr 1fr">
          <label class="campo">Tiempo de impresión<div class="fila" style="flex-wrap:nowrap;gap:6px">${num('data-c="horas"', c.horas, 'h')}${num('data-c="minutos"', c.minutos, 'min')}</div></label>
          <label class="campo">Piezas por impresión${num('data-c="unidades"', c.unidades, 'u', 'min="1" step="1"')}<span class="ayuda">Si sale más de una por placa.</span></label>
        </div>
        <div class="fila entre" style="margin:16px 0 8px"><b class="small">Filamento</b><span class="small muted">+${aj.desperdicio}% de desperdicio</span></div>
        <div class="stack">${c.lineas.map((l, i) => `
          <div class="linea-fil">
            <label class="campo">${i === 0 ? 'Bobina' : `Color ${i + 1}`}<select data-l="${i}" data-k="filamentoId">${opcFil(l.filamentoId)}</select>
              ${!l.filamentoId ? `<div class="prefijo" style="margin-top:6px"><span>$</span><input type="number" min="0" step="any" placeholder="Precio por kg" data-l="${i}" data-k="precioKg" value="${esc(l.precioKg)}"></div>` : ''}</label>
            <label class="campo">Gramos<div class="sufijo"><input type="number" min="0" step="any" data-l="${i}" data-k="gramos" value="${esc(l.gramos)}"><span>g</span></div></label>
            <button class="icono-btn" data-act="quitar-linea" data-i="${i}" aria-label="Quitar color" ${c.lineas.length < 2 ? 'disabled style="visibility:hidden"' : ''}>${ic('x')}</button>
          </div>`).join('')}</div>
        <button class="btn fantasma peq" data-act="agregar-linea" style="margin-top:8px">${ic('mas2')}Agregar otro color (AMS)</button>
      </div>
      <div class="card"><h3>Trabajo y extras <span class="small muted" style="font-family:var(--t-texto);font-style:normal;font-weight:400">· por pieza</span></h3>
        <div class="grid g2">
          <label class="campo">Diseño / modelado${num('data-c="disenoHs"', c.disenoHs, 'h')}</label>
          <label class="campo">Repartir el diseño entre${num('data-c="disenoVentas"', c.disenoVentas, 'ventas', 'min="1" step="1"')}</label>
          <label class="campo">Postprocesado y armado${num('data-c="postHs"', c.postHs, 'h')}</label>
          <label class="campo">Otros gastos${num('data-c="insumos"', c.insumos, '$')}<span class="ayuda">Lo que no está en tus insumos guardados.</span></label>
        </div>
        <div class="fila entre" style="margin:16px 0 8px"><b class="small">Insumos y packaging</b><a class="small" href="#/stock/insumos">Administrar insumos</a></div>
        ${c.insumosLst.length ? `<div class="stack">${c.insumosLst.map((l, i) => { const ins = S.insumos.find(x => x.id === l.insumoId); return `
          <div class="linea-ins">
            <select data-ins="${i}" data-k="insumoId" aria-label="Insumo"><option value="">Elegí un insumo</option>${S.insumos.map(x => `<option value="${x.id}" ${x.id === l.insumoId ? 'selected' : ''}>${esc(x.nombre)} · ${plata(costoInsumo(x))} c/u</option>`).join('')}</select>
            <div class="sufijo"><input type="number" min="0" step="any" data-ins="${i}" data-k="cant" value="${esc(l.cant)}" aria-label="Cantidad por pieza"><span>u</span></div>
            <span class="num small d" data-ins-sub="${i}">${plata(costoInsumo(ins) * (+l.cant || 0))}</span>
            <button class="icono-btn" data-act="quitar-ins" data-i="${i}" aria-label="Quitar insumo">${ic('x')}</button></div>`; }).join('')}</div>` : ''}
        ${S.insumos.length ? `<button class="btn fantasma peq" data-act="agregar-ins" style="margin-top:8px">${ic('mas2')}Agregar insumo</button>`
          : `<p class="small muted" style="margin:0">Todavía no cargaste insumos. <a href="#/stock/insumos">Cargalos en Stock → Insumos</a> (cajas, bolsas, imanes, argollas…) y elegilos acá.</p>`}
      </div>
    </div>
    <div class="resultado" id="panel-res">
      <button class="cerrar-hoja icono-btn" data-act="hoja" aria-label="Cerrar">${ic('x')}</button>
      <div class="card" id="margen"></div>
      <div class="card" id="resultado"></div>
      <div class="card" id="cantidad"></div>
    </div>
  </div>
  <button class="barra-calc" id="barra-calc" data-act="hoja" aria-label="Ver el detalle del precio"></button>`;
}

const COLORES = { material: '#0259dd', luz: '#84affb', desgaste: '#9b9ba3', fallos: '#ffb3a3', manoObra: '#ff6648', insumos: '#ffd2c4' };
const NOMBRES = { material: 'Filamento', luz: 'Electricidad', desgaste: 'Desgaste de máquina', fallos: 'Margen de error', manoObra: 'Mano de obra', insumos: 'Insumos y extras' };

function pintarMargen() {
  const el = $('#margen'); if (!el) return;
  const mult = 1 + margenActual() / 100;
  const activo = document.activeElement?.id === 'mult';
  const v = varActual(); const r = calcVar(v);
  el.innerHTML = `<h3>Margen de ganancia</h3>
    ${v.precio ? `<div class="aviso azul" style="padding:10px 14px;margin-bottom:12px"><span class="small">Pusiste el precio a mano: equivale a <b>×${String(+(1 + r.canales[0].margenReal / 100).toFixed(2)).replace('.', ',')}</b>. Elegí un multiplicador para volver a calcularlo.</span></div>` : ''}
    <div class="small muted" style="margin-bottom:8px">Multiplicador sobre el costo</div>
    <div class="mults">${MULTS.map(x => `<button data-act="mult" data-m="${x.m}" class="${!v.precio && Math.abs(x.m - mult) < .001 ? 'on' : ''}">×${String(x.m).replace('.', ',')}</button>`).join('')}</div>
    <label class="campo" style="margin-top:12px">Personalizado<div class="fila" style="flex-wrap:nowrap"><div class="prefijo" style="flex:1"><span>×</span><input id="mult" type="number" min="1" step="0.1" value="${+mult.toFixed(2)}"></div>
      ${S.calc.margen !== '' && S.calc.margen != null ? `<button class="btn fantasma peq" data-act="mult-default" title="Volver al de Ajustes">Usar el de Ajustes (×${String(+(1 + S.aj.margen / 100).toFixed(2)).replace('.', ',')})</button>` : ''}</div>
      <span class="ayuda">Equivale a ${Math.round(margenActual())}% de ganancia sobre el costo total, que ya incluye tu mano de obra.</span></label>
    <details class="refs"><summary>Referencias</summary><ul>${MULTS.map(x => `<li><b>×${String(x.m).replace('.', ',')}</b> → ${x.r}</li>`).join('')}</ul></details>`;
  if (activo) { const i = $('#mult'); i.focus(); }
}

const soloNum = s => +String(s).replace(/[^\d]/g, '') || 0;

function pintarResultado(sinMargen) {
  if (!sinMargen) pintarMargen();
  const el = $('#resultado'); if (!el) return;
  const v = varActual();
  const r = calcVar(v);
  const barra = $('#barra-calc');
  if (!r.completo) {
    el.innerHTML = `<div class="vacio" style="padding:20px 0">${cara('boquita-rayado', 'rayado')}<h2>Faltan datos</h2><p>Cargá los gramos y el tiempo de impresión que te da el slicer.</p></div>`;
    $('#cantidad').hidden = true;
    if (barra) barra.innerHTML = `<span class="small">Faltan gramos y tiempo de impresión</span>`;
    return;
  }
  const enfocado = document.activeElement?.id === 'precio-vit';
  const entries = Object.entries(r.componentes).filter(([, x]) => x > 0.5);
  const [princ, ...resto] = r.canales;
  const ml = resto.find(ch => /mercado/i.test(ch.nombre));
  const otros = resto.filter(ch => ch !== ml);
  const bajo = princ.margenReal < +S.aj.margenMin;
  const nombreP = S.calcProd ? S.productos.find(p => p.id === S.calcProd)?.nombre : '';
  el.innerHTML = `
    <h3>Resultados${S.draft.variantes.length > 1 ? ` <span class="small muted" style="font-family:var(--t-texto);font-style:normal;font-weight:400">· ${esc(v.nombre || `Variante ${S.draft.i + 1}`)}</span>` : ''}</h3>
    <div class="leyenda">${entries.map(([k, x]) => `<span class="k"><b style="background:${COLORES[k]}"></b>${NOMBRES[k]}</span><span class="num">${plata(x)}</span>`).join('')}</div>
    <div class="desglose" role="img" aria-label="Desglose del costo">${entries.map(([k, x]) => `<i style="width:${x / r.costo * 100}%;background:${COLORES[k]}" title="${NOMBRES[k]}"></i>`).join('')}</div>
    <div class="fila entre"><b>Costo por pieza</b><b class="num">${plata(r.costo)}</b></div>
    <div class="small muted">${gramos(r.gramos)} · ${(r.horas / r.unidades).toLocaleString(CONFIG.LOCALE, { maximumFractionDigits: 1 })} h de máquina · ${esc(r.impresora)}</div>
    <div class="total azul ${princ.ganancia < 0 ? 'perdida' : bajo ? 'justo' : ''}">
      <span>Total a cobrar · ${esc(princ.nombre)} <i class="small" style="font-style:normal;opacity:.75">· tocá el precio para cambiarlo</i></span>
      <input id="precio-vit" class="precio-vit num" inputmode="numeric" autocomplete="off" aria-label="Precio de venta" value="${enfocado ? princ.precio : plata(princ.precio)}">
      ${v.precio ? `<div class="sug small">Sugerido ${plata(princ.sugerido)} · <a href="#" data-act="precio-sugerido">volver al sugerido</a></div>` : ''}
      <small>${princ.ganancia < 0 ? `${cara('carita-triste').replace('class="cara', 'style="width:20px;height:20px;display:inline-block;vertical-align:-5px" class="cara')} Perdés ${plata(-princ.ganancia)} por pieza` : `Te quedan ${plata(princ.ganancia)} · ${Math.round(princ.margenReal)}% sobre el costo${bajo ? ' · por debajo de tu mínimo' : ''}`}</small>
    </div>
    ${ml ? `<div class="total naranja"><span>Precio ${esc(ml.nombre)} · ${ml.comision}% de comisión</span><div class="num">${plata(ml.precio)}</div><small>Te quedan ${plata(ml.ganancia)} después de la comisión</small></div>` : ''}
    ${otros.length ? `<table class="tabla" style="margin-top:6px">${otros.map(ch => `<tr><td>${esc(ch.nombre)}${+ch.comision ? ` <span class="small muted">${ch.comision}%</span>` : ''}</td><td class="d num"><b>${plata(ch.precio)}</b></td><td class="d num small" style="color:${ch.ganancia >= 0 ? 'var(--ok)' : '#c2381e'}">${ch.ganancia >= 0 ? '+' : ''}${plata(ch.ganancia)}</td></tr>`).join('')}</table>` : ''}
    <div class="stack" style="margin-top:16px">
      <button class="btn" style="width:100%;justify-content:center" data-act="guardar-prod">${ic('guardar')}${S.calcProd ? 'Actualizar producto' : 'Guardar como producto'}</button>
      <div class="fila">
        ${S.calcProd ? `<button class="btn sec peq" style="flex:1;justify-content:center" data-act="guardar-prod-nuevo">${ic('copiar')}Guardar como nuevo</button>` : ''}
        <button class="btn sec peq" style="flex:1;justify-content:center" data-act="copiar-precio">${ic('copiar')}Copiar para WhatsApp</button>
      </div>
    </div>`;
  if (enfocado) { const i = $('#precio-vit'); i.focus(); const L = i.value.length; i.setSelectionRange(L, L); }
  pintarCantidad(r);
  if (barra) barra.innerHTML = `<span><small>${esc(princ.nombre)}</small><b class="num">${plata(princ.precio)}</b></span>
    <span><small>Costo</small><span class="num">${plata(r.costo)}</span></span>
    <span><small>Ganancia</small><span class="num" style="color:${princ.ganancia >= 0 ? '#9ff0c8' : '#ffc2b5'}">${plata(princ.ganancia)}</span></span>
    <span class="ver">Detalle ${ic('flecha')}</span>`;
}

// ── Cotizar por cantidad ───────────────────────────────
function pintarCantidad(r) {
  const el = $('#cantidad'); if (!el) return;
  el.hidden = false;
  const cant = Math.max(1, Math.round(+S.cant || 1));
  const auto = descuentoPorCantidad(cant, S.aj);
  const desc = S.cantDesc == null ? auto : +S.cantDesc;
  const unit0 = r.canales[0].precio;
  const unit = redondearPrecio(unit0 * (1 - desc / 100), S.aj) || 0;
  const placas = Math.ceil(cant / r.unidades);
  const horas = placas * r.horas;
  const ganU = unit - r.costo; const margenU = r.costo ? ganU / r.costo * 100 : 0;
  const bajo = margenU < +S.aj.margenMin;
  const desp = 1 + (+S.aj.desperdicio || 0) / 100;
  const consumo = S.calc.lineas.filter(l => l.filamentoId && +l.gramos).map(l => { const f = S.filamentos.find(x => x.id === l.filamentoId); return { f, g: +l.gramos * placas * desp }; }).filter(x => x.f);
  const insCons = (S.calc.insumosLst || []).filter(l => l.insumoId && +l.cant).map(l => ({ i: S.insumos.find(x => x.id === l.insumoId), u: +l.cant * cant })).filter(x => x.i);
  const falta = [...consumo.filter(x => x.g > +x.f.restante).map(x => `${x.f.material} ${x.f.color}`), ...insCons.filter(x => x.u > +x.i.stock).map(x => x.i.nombre)];
  const tramos = (S.aj.tramos || []).slice().sort((a, b) => a.desde - b.desde);
  el.innerHTML = `<div class="fila entre" style="margin-bottom:12px"><h3 style="margin:0">Cotizar por cantidad</h3>
      ${tramos.length ? `<span class="small muted">${tramos.map(t => `${t.desde}+ → ${t.desc}%`).join(' · ')}</span>` : ''}</div>
    <div class="grid g2">
      <label class="campo">Cantidad<div class="sufijo"><input type="number" id="cant" min="1" step="1" value="${cant}"><span>u</span></div></label>
      <label class="campo"><span class="fila" style="gap:6px">Descuento ${S.cantDesc == null ? '<span class="chip gris" style="font-size:11px;padding:1px 7px">automático</span>' : `<a href="#" data-act="desc-auto" class="small">volver a automático (${auto}%)</a>`}</span><div class="sufijo"><input type="number" id="cant-desc" min="0" max="90" step="1" value="${desc}"><span>%</span></div></label>
    </div>
    <div class="cot">
      <div><small>Placas</small><b class="num">${placas}</b><span class="small muted">${r.unidades} por placa</span></div>
      <div><small>Máquina</small><b class="num">${horas.toLocaleString(CONFIG.LOCALE, { maximumFractionDigits: 1 })} h</b><span class="small muted">${horas > 24 ? `≈ ${(horas / 24).toLocaleString(CONFIG.LOCALE, { maximumFractionDigits: 1 })} días seguidos` : 'en total'}</span></div>
      <div><small>Precio unitario</small><b class="num">${plata(unit)}</b><span class="small muted">${desc ? `antes ${plata(unit0)}` : 'sin descuento'}</span></div>
      <div class="tot"><small>Total</small><b class="num">${plata(unit * cant)}</b><span class="small">ganás ${plata(ganU * cant)}</span></div>
    </div>
    ${consumo.length ? `<p class="small muted" style="margin:10px 0 0">Filamento: ${consumo.map(x => `${esc(x.f.color)} ${gramos(x.g)}`).join(' · ')}${insCons.length ? ` · ${insCons.map(x => `${esc(x.i.nombre)} ${Math.ceil(x.u)} u`).join(' · ')}` : ''}</p>` : ''}
    ${falta.length ? `<div class="aviso" style="margin-top:10px;padding:10px 14px">${cara('carita-ofendida', 'alerta').replace('class="cara', 'style="width:34px;height:34px" class="cara')}<span class="small">No te alcanza el stock de ${falta.map(esc).join(', ')} para esta cantidad.</span></div>` : ''}
    ${bajo ? `<div class="aviso" style="margin-top:10px;padding:10px 14px">${cara('carita-triste').replace('class="cara', 'style="width:34px;height:34px" class="cara')}<span class="small">Con este descuento te queda ${Math.round(margenU)}% de ganancia, menos que tu mínimo de ${S.aj.margenMin}%.</span></div>` : ''}
    <button class="btn naranja" style="width:100%;justify-content:center;margin-top:14px" data-act="armar-presupuesto">${ic('presup')}Armar presupuesto con ${cant} u.</button>`;
}

function armarPresupuesto() {
  const r = calcVar(varActual());
  const cant = Math.max(1, Math.round(+S.cant || 1));
  const desc = S.cantDesc == null ? descuentoPorCantidad(cant, S.aj) : +S.cantDesc;
  const unit = redondearPrecio(r.canales[0].precio * (1 - desc / 100), S.aj);
  const p = S.productos.find(x => x.id === S.calcProd); const v = varActual();
  const doc = nuevoDoc('presupuesto');
  doc.items = [{ productoId: p?.id || '', varianteId: p ? v.id : '', color: '', descripcion: p?.nombre || 'Pieza impresa en 3D', detalle: v.nombre || '', cantidad: cant, precio: unit }];
  abrirEditor('presupuesto', doc);
  toast('Presupuesto armado. Elegí el cliente y revisá la descripción.');
}

// ── Guardar desde la calculadora ───────────────────────
function snapshot(variantes, previo) {
  const ahora = new Date().toISOString();
  const hist = [...(previo?.historial || [])];
  const vs = variantes.map(v => {
    const r = calcVar(v);
    const precio = r.canales[0]?.precio || 0;
    const antes = previo?.variantes?.find(x => x.id === v.id);
    const anterior = antes ? precioVig(antes) : null;
    if (anterior != null && anterior !== precio) hist.push({ fecha: ahora, varianteId: v.id, antes: anterior, despues: precio });
    return { ...structuredClone(v), precio, guardado: { costo: r.costo, fecha: ahora } };
  });
  return { variantes: vs, historial: hist.slice(-40), precioFecha: hist.length && hist.at(-1).fecha === ahora ? ahora : previo?.precioFecha || ahora };
}

async function guardarProducto(comoNuevo) {
  const actual = !comoNuevo && S.productos.find(p => p.id === S.calcProd);
  if (actual) {
    const g = await db.guardar('productos', { ...actual, ...snapshot(S.draft.variantes, actual) });
    S.productos[S.productos.findIndex(x => x.id === g.id)] = normProd(g);
    const idx = S.draft.i, cant = S.cant, cantDesc = S.cantDesc;
    borrador(structuredClone(normProd(g).variantes), g.id, S.calcModelo);
    S.draft.i = Math.min(idx, S.draft.variantes.length - 1); S.calc = varActual().calc; S.cant = cant; S.cantDesc = cantDesc;
    toast('Producto actualizado', 'guardado'); render(); return;
  }
  const base = comoNuevo ? S.productos.find(p => p.id === S.calcProd) : null;
  formFicha(base ? { ...base, id: undefined, nombre: base.nombre + ' (copia)', fotos: [...(base.fotos || [])] } : { modeloId: S.calcModelo || '' }, async ficha => {
    const variantes = S.draft.variantes.map(v => ({ ...v, id: comoNuevo ? uidCorto() : v.id, stock: comoNuevo ? {} : v.stock }));
    const obj = { ...ficha, ...snapshot(variantes, null) };
    delete obj.id;
    if (S.calcModelo && !obj.modeloId) obj.modeloId = S.calcModelo;
    const g = normProd(await db.guardar('productos', obj));
    S.productos.push(g);
    borrador(structuredClone(g.variantes), g.id, S.calcModelo);
    toast('Producto guardado', 'guardado'); render();
  }, true);
}

// ── Ficha del producto: nombre, categoría, colores, fotos ──
function formFicha(p = {}, alGuardar, nuevo) {
  const cats = [...new Set(S.productos.map(x => x.categoria).filter(Boolean))];
  let fotos = [...(p.fotos || [])];
  const pintarFotos = () => {
    const el = $('#fotos-prod', modal); if (!el) return;
    el.innerHTML = fotos.map((f, i) => `<div class="foto-p ${i === 0 ? 'principal' : ''}"><img src="${f}" alt="">
      ${i ? `<button type="button" data-foto-ppal="${i}" title="Usar como principal">${ic('estrella')}</button>` : '<span class="tag-ppal">Principal</span>'}
      <button type="button" class="quitar" data-foto-quitar="${i}" aria-label="Quitar foto">${ic('x')}</button></div>`).join('') +
      (fotos.length < 4 ? `<label class="foto-p agregar" tabindex="0">${ic('imagen')}<span class="small">Agregar foto<br><span class="muted">o pegá con Ctrl+V</span></span><input type="file" accept="image/*" multiple hidden id="fotos-input"></label>` : '');
  };
  const mo = S.modelos.find(m => m.id === p.modeloId);
  abrirModal(`<h2 style="margin-bottom:16px">${nuevo ? 'Guardar producto' : 'Ficha del producto'}</h2>
    <div class="grid g2">
      <label class="campo" style="grid-column:1/-1">Nombre<input name="nombre" type="text" required value="${esc(p.nombre || '')}" placeholder="Maceta geométrica"></label>
      <label class="campo">Categoría<input name="categoria" list="cats" value="${esc(p.categoria || '')}" placeholder="Deco, Gaming, Llaveros…"><datalist id="cats">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist></label>
      <label class="campo">Avisar si quedan menos de<div class="sufijo"><input name="stockMin" type="number" min="0" step="1" value="${esc(p.stockMin ?? 0)}"><span>listas</span></div><span class="ayuda">Piezas terminadas. 0 = sin aviso.</span></label>
      <label class="campo" style="grid-column:1/-1">Colores disponibles<input name="colores" type="text" value="${esc((p.colores || []).join(', '))}" placeholder="Blanco, Negro, Azul, Rosa pastel"><span class="ayuda">Separados por coma. No cambian el precio; sirven para presupuestos, stock y la lista de precios.</span></label>
      <label class="campo" style="grid-column:1/-1">Modelo STL<select name="modeloId"><option value="">Sin vincular</option>${S.modelos.map(m => `<option value="${m.id}" ${m.id === p.modeloId ? 'selected' : ''}>${esc(m.nombre)}</option>`).join('')}</select></label>
      <label class="campo" style="grid-column:1/-1">Notas<textarea name="notas" rows="2" placeholder="Configuración del slicer, relleno, cómo se arma…">${esc(p.notas || '')}</textarea></label>
    </div>
    <div class="fila entre" style="margin:16px 0 8px"><b class="small">Fotos (hasta 4)</b>${!fotos.length && mo?.foto ? '<span class="small muted">Mientras no cargues fotos, se usa la del modelo STL.</span>' : ''}</div>
    <div class="fotos-prod" id="fotos-prod"></div>
    ${pieModal(nuevo ? 'Guardar producto' : 'Guardar')}`, async fd => {
    const o = Object.fromEntries(fd);
    o.colores = String(o.colores || '').split(',').map(x => x.trim()).filter(Boolean);
    o.stockMin = +o.stockMin || 0; o.fotos = fotos;
    await alGuardar({ ...p, ...o });
  });
  pintarFotos();
  const sumar = async files => {
    for (const f of [...files].filter(f => f.type.startsWith('image/')).slice(0, 4 - fotos.length)) {
      try { fotos.push(await achicarImagen(f, 720)); } catch { toast('No se pudo leer una imagen', 'error'); }
    }
    pintarFotos();
  };
  const form = $('form', modal);
  form.addEventListener('change', e => { if (e.target.id === 'fotos-input') sumar(e.target.files); });
  form.addEventListener('paste', e => { const fs = [...(e.clipboardData?.items || [])].filter(x => x.type.startsWith('image/')).map(x => x.getAsFile()); if (fs.length) { e.preventDefault(); sumar(fs); } });
  form.addEventListener('dragover', e => { if (e.target.closest('.fotos-prod')) e.preventDefault(); });
  form.addEventListener('drop', e => { if (e.target.closest('.fotos-prod')) { e.preventDefault(); sumar(e.dataTransfer.files); } });
  form.addEventListener('click', e => {
    const q = e.target.closest('[data-foto-quitar]'), pp = e.target.closest('[data-foto-ppal]');
    if (q) { fotos.splice(+q.dataset.fotoQuitar, 1); pintarFotos(); }
    if (pp) { const [f] = fotos.splice(+pp.dataset.fotoPpal, 1); fotos.unshift(f); pintarFotos(); }
  });
}

// ── Productos ──────────────────────────────────────────
const ORDENES = { recientes: 'Más recientes', az: 'Nombre A-Z', precio_asc: 'Precio: menor a mayor', precio_desc: 'Precio: mayor a menor', margen: 'Mayor margen', hora: 'Ganancia por hora', vendidos: 'Más vendidos (90 días)' };
const FILTROS_P = { desact: 'Costo desactualizado', stock: 'Con stock', sinfoto: 'Sin foto', licencia: 'Licencia STL a revisar' };
function prefProd() {
  if (!S.prefProd) { let v = 'grid'; try { v = localStorage.getItem('chevere_prod_vista') || 'grid'; } catch {} S.prefProd = { vista: v, orden: 'recientes', cat: 'todas', filtros: {} }; }
  return S.prefProd;
}
const metricas = p => {
  const rs = p.variantes.map(v => calcVar(v)); const r0 = rs[0];
  const ganH = Math.max(...rs.map(r => r.horas ? r.canales[0].ganancia / (r.horas / r.unidades) : 0));
  return { desde: desdeProd(p), costo: Math.min(...rs.map(r => r.costo)), margen: Math.max(...rs.map(r => r.canales[0].margenReal)), ganH, r0 };
};
const licenciaMal = p => { const mo = S.modelos.find(x => x.id === p.modeloId); return mo && !usoComercial(mo); };
const porRevisar = () => S.productos.filter(p => p.variantes.some(v => Math.abs(desfaseVar(v)) >= 5));

function vProductos() {
  const f = prefProd(); const q = S.busqueda.toLowerCase();
  const cats = [...new Set(S.productos.map(p => p.categoria).filter(Boolean))].sort();
  const M = new Map(S.productos.map(p => [p.id, metricas(p)]));
  let lista = S.productos
    .filter(p => f.cat === 'todas' || p.categoria === f.cat)
    .filter(p => !q || `${p.nombre} ${p.categoria} ${(p.colores || []).join(' ')} ${p.variantes.map(v => v.nombre).join(' ')}`.toLowerCase().includes(q))
    .filter(p => !f.filtros.desact || desfaseProd(p) >= 5)
    .filter(p => !f.filtros.stock || stockProd(p) > 0)
    .filter(p => !f.filtros.sinfoto || !fotoProd(p))
    .filter(p => !f.filtros.licencia || licenciaMal(p));
  const ord = {
    recientes: (a, b) => (b._meta?.editado || '').localeCompare(a._meta?.editado || ''),
    az: (a, b) => a.nombre.localeCompare(b.nombre),
    precio_asc: (a, b) => M.get(a.id).desde - M.get(b.id).desde,
    precio_desc: (a, b) => M.get(b.id).desde - M.get(a.id).desde,
    margen: (a, b) => M.get(b.id).margen - M.get(a.id).margen,
    hora: (a, b) => M.get(b.id).ganH - M.get(a.id).ganH,
    vendidos: (a, b) => vendidos(b) - vendidos(a),
  };
  lista = lista.sort(ord[f.orden] || ord.recientes);
  const revisar = porRevisar().length;
  const piezas = S.productos.reduce((a, p) => a + stockProd(p), 0);
  const valorStock = S.productos.reduce((a, p) => a + p.variantes.reduce((b, v) => b + stockVar(v) * calcVar(v).costo, 0), 0);
  const chips = p => {
    const d = desfaseProd(p); const st = stockProd(p);
    return [p.variantes.length > 1 ? `<span class="chip gris">${p.variantes.length} variantes</span>` : '',
      (p.colores || []).length ? `<span class="chip gris">${p.colores.length} color${p.colores.length > 1 ? 'es' : ''}</span>` : '',
      st > 0 ? `<span class="chip ${p.stockMin && st < p.stockMin ? 'naranja' : 'ok'}">${st} lista${st > 1 ? 's' : ''}</span>` : p.stockMin ? '<span class="chip naranja">Reponer</span>' : '',
      d >= 5 ? `<span class="chip naranja">Costo +${Math.round(d)}%</span>` : '',
      licenciaMal(p) ? '<span class="chip naranja">Licencia STL</span>' : ''].join('');
  };
  const tarjeta = p => { const m = M.get(p.id); const foto = fotoProd(p); return `
    <article class="card prod2" data-act="abrir-prod" data-id="${p.id}" role="button" tabindex="0">
      <div class="foto">${foto ? `<img class="miniatura" src="${esc(foto)}" alt="" loading="lazy">` : miniatura({ id: p.id })}</div>
      <div class="cuerpo">
        ${p.categoria ? `<span class="small muted">${esc(p.categoria)}</span>` : ''}
        <h3>${esc(p.nombre)}</h3>
        <div class="precio num">${p.variantes.length > 1 ? '<small>desde</small> ' : ''}${plata(m.desde)}</div>
        <div class="small muted">Costo ${plata(m.costo)} · ${Math.round(m.margen)}% de ganancia</div>
        <div class="fila chips-p">${chips(p)}</div>
        <div class="fila acciones-p">
          <button class="btn peq sec" data-act="stock-prod" data-id="${p.id}">${ic('prod')}Stock</button>
          <button class="icono-btn" data-act="ficha-prod" data-id="${p.id}" title="Editar ficha" aria-label="Editar ficha">${ic('editar')}</button>
          <button class="icono-btn" data-act="borrar-prod" data-id="${p.id}" title="Eliminar" aria-label="Eliminar">${ic('basura')}</button>
        </div>
      </div></article>`; };
  const fila = p => { const m = M.get(p.id); const foto = fotoProd(p); const st = stockProd(p); return `
    <tr data-act="abrir-prod" data-id="${p.id}">
      <td><div class="fila" style="flex-wrap:nowrap;gap:10px"><span class="thumb">${foto ? `<img src="${esc(foto)}" alt="">` : ''}</span><span><b>${esc(p.nombre)}</b><div class="small muted">${esc(p.categoria || '')}${p.variantes.length > 1 ? ` · ${p.variantes.length} variantes` : ''}</div></span></div></td>
      <td class="d num"><b>${plata(m.desde)}</b></td><td class="d num">${plata(m.costo)}</td>
      <td class="d num">${Math.round(m.margen)}%</td><td class="d num">${plata(m.ganH)}</td>
      <td class="d num">${st ? st : '—'}</td><td class="d num">${vendidos(p) || '—'}</td>
      <td class="d">${desfaseProd(p) >= 5 ? `<span class="chip naranja">+${Math.round(desfaseProd(p))}%</span>` : ''}</td>
      <td class="d"><button class="icono-btn" data-act="stock-prod" data-id="${p.id}" aria-label="Stock">${ic('prod')}</button></td></tr>`; };
  return `<div class="cabecera"><div><h1>Productos</h1><p class="muted">${S.productos.length} productos${piezas ? ` · ${piezas} piezas listas para vender (${plata(valorStock)} a costo)` : ''}</p></div>
    <div class="fila"><a class="btn sec" href="#/lista">${ic('presup')}Lista de precios</a><a class="btn" href="#/calculadora" data-act="nuevo-prod">${ic('mas2')}Nuevo producto</a></div></div>
  ${revisar ? `<div class="aviso" style="margin-bottom:16px">${cara('boquita-ofendido', 'alerta')}<div><b>${revisar === 1 ? '1 producto cambió de costo' : `${revisar} productos cambiaron de costo`}</b><p class="small">Subió (o bajó) más de un 5 % desde que fijaste el precio. Revisalos y actualizalos de una.</p></div><button class="btn peq naranja" style="margin-left:auto" data-act="revisar-precios">Revisar precios</button></div>` : ''}
  ${S.productos.length ? `
  <div class="fila entre" style="margin-bottom:12px">
    <div class="tabs">${['todas', ...cats].map(c => `<button data-act="prod-cat" data-v="${esc(c)}" class="${f.cat === c ? 'on' : ''}">${c === 'todas' ? 'Todas' : esc(c)}</button>`).join('')}</div>
    <div class="fila">
      <input type="search" id="buscar" placeholder="Buscar" value="${esc(S.busqueda)}" style="width:170px">
      <select id="prod-orden" aria-label="Ordenar" style="width:auto">${Object.entries(ORDENES).map(([k, t]) => `<option value="${k}" ${f.orden === k ? 'selected' : ''}>${t}</option>`).join('')}</select>
      <div class="tabs"><button data-act="prod-vista" data-v="grid" class="${f.vista === 'grid' ? 'on' : ''}" aria-label="Cuadrícula">${ic('grilla')}</button><button data-act="prod-vista" data-v="lista" class="${f.vista === 'lista' ? 'on' : ''}" aria-label="Lista">${ic('lista')}</button></div>
    </div></div>
  <div class="fila" style="margin-bottom:16px;gap:6px">${Object.entries(FILTROS_P).map(([k, t]) => `<button class="btn peq ${f.filtros[k] ? '' : 'sec'}" data-act="prod-filtro" data-v="${k}">${t}</button>`).join('')}</div>
  ${!lista.length ? '<p class="muted">No hay productos con esos filtros.</p>' : f.vista === 'lista'
    ? `<div class="card" style="padding:6px 14px"><div class="scroll"><table class="tabla filas-click"><thead><tr><th>Producto</th><th class="d">Precio</th><th class="d">Costo</th><th class="d">Margen</th><th class="d">Por hora</th><th class="d">Listas</th><th class="d">Vendidas 90 d</th><th></th><th></th></tr></thead><tbody>${lista.map(fila).join('')}</tbody></table></div></div>`
    : `<div class="grid prods">${lista.map(tarjeta).join('')}</div>`}`
  : `<div class="card vacio">${fondo({ ancho: 1000, alto: 420, densidad: .45, opacidad: .25 })}${cara('boquita-feliz')}<h2>Todavía no hay productos</h2><p>Usá la calculadora y tocá “Guardar como producto”. Así no tenés que calcular de cero cada vez.</p><a class="btn" href="#/calculadora">${ic('calc')}Ir a la calculadora</a></div>`}`;
}

// ── Stock de piezas terminadas ─────────────────────────
function reservadas(prodId, varId, color) {
  return activos().reduce((a, p) => a + (p.items || []).filter(i => i.deStock && i.productoId === prodId && (i.varianteId || 'v1') === varId && (i.color || '') === color).reduce((b, i) => b + (+i.cantidad || 0), 0), 0);
}
function stockModal(p) {
  const colores = p.colores?.length ? p.colores : [''];
  const filas = p.variantes.flatMap(v => colores.map(c => ({ v, c, q: +(v.stock?.[c]) || 0 })));
  abrirModal(`<h2>Stock · ${esc(p.nombre)}</h2><p class="muted" style="margin-top:4px">Piezas ya impresas y listas para vender. Las que reservaste para pedidos ya están descontadas.</p>
    <div class="scroll"><table class="tabla" style="margin-top:8px"><thead><tr><th>${p.variantes.length > 1 ? 'Variante' : ''}${p.colores?.length ? `${p.variantes.length > 1 ? ' · ' : ''}Color` : ''}</th><th class="d">Listas</th><th class="d">En pedidos</th><th></th></tr></thead><tbody>
    ${filas.map(({ v, c, q }) => `<tr><td>${esc([v.nombre, c].filter(Boolean).join(' · ') || 'Única')}</td>
      <td class="d num"><b style="color:${q < 0 ? '#c2381e' : 'inherit'}">${q}</b></td><td class="d num muted">${reservadas(p.id, v.id, c) || '—'}</td>
      <td class="d"><div class="fila" style="justify-content:flex-end;flex-wrap:nowrap"><button type="button" class="btn peq sec" data-imprimi="${v.id}|${esc(c)}">${ic('mas2')}Imprimí</button><button type="button" class="btn peq" data-vender="${v.id}|${esc(c)}" ${q > 0 ? '' : 'disabled'}>Vender</button></div></td></tr>`).join('')}
    </tbody></table></div>
    ${p.stockMin ? `<p class="small muted">Aviso cuando quedan menos de ${p.stockMin} en total.</p>` : ''}
    <div class="fila fin"><button class="btn" value="cancelar">Listo</button></div>`);
  $('form', modal).addEventListener('click', e => {
    const a = e.target.closest('[data-imprimi]'), b = e.target.closest('[data-vender]');
    if (!a && !b) return; e.preventDefault();
    const [vid, c] = (a || b).dataset[a ? 'imprimi' : 'vender'].split('|');
    const v = p.variantes.find(x => x.id === vid);
    modal.close();
    setTimeout(() => (a ? formImprimi : formVender)(p, v, c), 60);
  });
}

function consumoPieza(v, cant) {
  const c = v.calc; const u = Math.max(1, +c.unidades || 1); const desp = 1 + (+S.aj.desperdicio || 0) / 100;
  const fil = (c.lineas || []).filter(l => l.filamentoId && +l.gramos).map(l => ({ f: S.filamentos.find(x => x.id === l.filamentoId), g: Math.round(+l.gramos / u * cant * desp) })).filter(x => x.f);
  const ins = (c.insumosLst || []).filter(l => l.insumoId && +l.cant).map(l => ({ i: S.insumos.find(x => x.id === l.insumoId), u: +l.cant * cant })).filter(x => x.i);
  return { fil, ins };
}

async function descontarConsumo({ fil, ins }) {
  for (const x of fil) { const f = S.filamentos.find(y => y.id === x.f.id); const g = await db.guardar('filamentos', { ...f, restante: Math.max(0, (+f.restante || 0) - x.g) }); S.filamentos[S.filamentos.findIndex(y => y.id === g.id)] = g; }
  for (const x of ins) { const i = S.insumos.find(y => y.id === x.i.id); const g = await db.guardar('insumos', { ...i, stock: (+i.stock || 0) - x.u }); S.insumos[S.insumos.findIndex(y => y.id === g.id)] = g; }
}

async function cambiarStock(p, vid, c, delta) {
  const prod = S.productos.find(x => x.id === p.id) || p;
  const variantes = prod.variantes.map(v => v.id === vid ? { ...v, stock: { ...(v.stock || {}), [c]: (+(v.stock?.[c]) || 0) + delta } } : v);
  const g = normProd(await db.guardar('productos', { ...prod, variantes }));
  S.productos[S.productos.findIndex(x => x.id === g.id)] = g;
  if (S.calcProd === g.id && S.draft) S.draft.variantes.forEach(v => { v.stock = g.variantes.find(x => x.id === v.id)?.stock || v.stock; });
  return g;
}

function formImprimi(p, v, c) {
  const nom = [p.nombre, v.nombre, c].filter(Boolean).join(' · ');
  abrirModal(`<h2>Sumar piezas listas</h2><p class="muted">${esc(nom)}</p>
    <label class="campo" style="margin-top:12px">¿Cuántas imprimiste?<div class="sufijo"><input name="q" type="number" min="1" step="1" required value="${Math.max(1, +v.calc.unidades || 1)}" id="q-imp"><span>u</span></div></label>
    <label class="fila small" style="gap:8px;margin-top:12px;cursor:pointer"><input type="checkbox" name="descontar" checked style="width:18px;height:18px">Descontar filamento e insumos del stock</label>
    <p class="small muted" id="cons-imp" style="margin:6px 0 0"></p>${pieModal('Sumar al stock')}`, async fd => {
    const q = +fd.get('q');
    if (fd.get('descontar')) await descontarConsumo(consumoPieza(v, q));
    await cambiarStock(p, v.id, c, q);
    toast(`+${q} ${nom}`, 'guardado'); render();
  });
  const upd = () => { const { fil, ins } = consumoPieza(v, +$('#q-imp').value || 0); $('#cons-imp').textContent = [...fil.map(x => `${x.f.color} ${gramos(x.g)}`), ...ins.map(x => `${x.i.nombre} ${x.u} u`)].join(' · ') || 'El producto no tiene bobinas ni insumos vinculados.'; };
  $('#q-imp').addEventListener('input', upd); upd();
}

function formVender(p, v, c) {
  const nom = [p.nombre, v.nombre, c].filter(Boolean).join(' · ');
  const q0 = +(v.stock?.[c]) || 0;
  abrirModal(`<h2>Venta rápida</h2><p class="muted">${esc(nom)} · ${q0} listas</p>
    <div class="grid g2" style="margin-top:12px">
      <label class="campo">Cantidad<div class="sufijo"><input name="q" type="number" min="1" max="${q0}" step="1" required value="1"><span>u</span></div></label>
      <label class="campo">Precio por unidad<div class="prefijo"><span>$</span><input name="precio" type="number" min="0" step="any" required value="${precioVig(v)}"></div></label>
      <label class="campo">Medio de pago<select name="medio">${MEDIOS.map(m => `<option>${m}</option>`).join('')}</select></label>
      <label class="campo">Fecha<input name="fecha" type="date" value="${hoyISO()}"></label>
    </div><p class="small muted" style="margin:10px 0 0">Se registra como ingreso en Finanzas (“Venta sin pedido”) y se resta del stock.</p>${pieModal('Registrar venta')}`, async fd => {
    const q = +fd.get('q'); const pr = +fd.get('precio');
    await cambiarStock(p, v.id, c, -q);
    const m = await db.guardar('movimientos', { tipo: 'ingreso', fecha: fd.get('fecha'), monto: q * pr, categoria: 'Venta sin pedido', descripcion: `${q} × ${nom}`, medio: fd.get('medio') });
    S.movimientos.push(m);
    toast(`Venta de ${plata(q * pr)} registrada`, 'guardado'); render();
  });
}

// Reservas: los ítems de pedidos marcados "de stock" descuentan piezas al crearse el pedido
function mapaReservas(ped) {
  const m = new Map();
  if (!ped || ped.estado === 'cancelado') return m;
  for (const i of ped.items || []) if (i.deStock && i.productoId) { const k = `${i.productoId}|${i.varianteId || 'v1'}|${i.color || ''}`; m.set(k, (m.get(k) || 0) + (+i.cantidad || 0)); }
  return m;
}
async function sincronizarReservas(antes, despues) {
  const a = mapaReservas(antes), d = mapaReservas(despues);
  const claves = new Set([...a.keys(), ...d.keys()]);
  const faltan = [];
  for (const k of claves) {
    const delta = (d.get(k) || 0) - (a.get(k) || 0); if (!delta) continue;
    const [pid, vid, c] = k.split('|'); const p = S.productos.find(x => x.id === pid); if (!p) continue;
    const g = await cambiarStock(p, vid, c, -delta);
    const q = +(g.variantes.find(x => x.id === vid)?.stock?.[c]) || 0;
    if (q < 0) faltan.push(`${[g.nombre, g.variantes.find(x => x.id === vid)?.nombre, c].filter(Boolean).join(' · ')} (faltan ${-q})`);
  }
  if (faltan.length) toast(`Reservado, pero no alcanza el stock: ${faltan.join(', ')}`, 'alerta');
}

// Elegir variante / color al agregar un producto a un presupuesto o pedido
function elegirVariante(p, alElegir) {
  const esPed = S.doc?.tipo === 'pedido';
  const colores = p.colores?.length ? p.colores : [''];
  const precioDe = v => precioCanal(v, S.doc.obj.canal);
  if (p.variantes.length === 1 && colores.length === 1 && !(esPed && stockProd(p) > 0)) return alElegir(p.variantes[0], '', 1, false);
  abrirModal(`<h2>${esc(p.nombre)}</h2>
    <div class="grid g2" style="margin-top:12px">
      ${p.variantes.length > 1 ? `<label class="campo">Variante<select name="v">${p.variantes.map(v => `<option value="${v.id}">${esc(v.nombre || 'Sin nombre')} · ${plata(precioDe(v))}</option>`).join('')}</select></label>` : `<input type="hidden" name="v" value="${p.variantes[0].id}">`}
      ${p.colores?.length ? `<label class="campo">Color<select name="c">${p.colores.map(c => `<option>${esc(c)}</option>`).join('')}</select></label>` : '<input type="hidden" name="c" value="">'}
      <label class="campo">Cantidad<div class="sufijo"><input name="q" type="number" min="1" step="1" value="1"><span>u</span></div></label>
    </div>
    ${esPed ? `<label class="fila small" style="gap:8px;margin-top:12px;cursor:pointer"><input type="checkbox" name="deStock" style="width:18px;height:18px">Sale del stock de piezas listas <span class="muted" id="disp-st"></span></label>` : ''}
    ${pieModal('Agregar')}`, fd => alElegir(p.variantes.find(v => v.id === fd.get('v')), fd.get('c') || '', +fd.get('q') || 1, !!fd.get('deStock')));
  if (esPed) {
    const form = $('form', modal);
    const upd = () => { const v = p.variantes.find(x => x.id === form.elements.v.value); const q = +(v?.stock?.[form.elements.c.value || '']) || 0; $('#disp-st').textContent = `(${q} disponibles)`; form.elements.deStock.checked = q > 0 && form.elements.deStock.checked; };
    form.addEventListener('change', upd); upd();
  }
}

// ── Revisar precios en bloque ──────────────────────────
function revisarPrecios() {
  const filas = porRevisar().flatMap(p => p.variantes.filter(v => Math.abs(desfaseVar(v)) >= 5).map(v => {
    const ahora = calcVar(v).costo; const antes = v.guardado.costo; const act = precioVig(v);
    return { p, v, antes, ahora, act, nuevo: redondearPrecio(act * ahora / antes, S.aj), d: (ahora / antes - 1) * 100 };
  }));
  if (!filas.length) return toast('No hay productos con cambios de costo');
  abrirModal(`<h2>Revisar precios</h2><p class="muted" style="margin-top:4px">El precio nuevo mantiene el mismo margen que tenía cada producto. Podés corregirlo antes de aplicar.</p>
    <div class="scroll"><table class="tabla rev"><thead><tr><th></th><th>Producto</th><th class="d">Costo</th><th class="d">Precio actual</th><th class="d">Precio nuevo</th></tr></thead><tbody>
    ${filas.map((x, i) => `<tr><td><input type="checkbox" name="ok${i}" ${x.d > 0 ? 'checked' : ''} style="width:18px;height:18px" aria-label="Actualizar"></td>
      <td><b>${esc(nombreVar(x.p, x.v))}</b>${x.p.precioFecha ? `<div class="small muted">Último cambio ${fecha(x.p.precioFecha)}</div>` : ''}</td>
      <td class="d num small">${plata(x.antes)} → <b>${plata(x.ahora)}</b><div class="${x.d > 0 ? 'rojo' : 'verde'}">${x.d > 0 ? '+' : ''}${Math.round(x.d)}%</div></td>
      <td class="d num">${plata(x.act)}</td>
      <td class="d"><div class="prefijo" style="width:120px;margin-left:auto"><span>$</span><input type="number" name="p${i}" min="0" value="${x.nuevo}"></div></td></tr>`).join('')}
    </tbody></table></div>${pieModal('Aplicar a los marcados')}`, async fd => {
    const ahora = new Date().toISOString(); const cambios = new Map();
    filas.forEach((x, i) => {
      if (!fd.get('ok' + i)) return;
      const p = cambios.get(x.p.id) || structuredClone(x.p);
      const v = p.variantes.find(y => y.id === x.v.id);
      const nuevo = +fd.get('p' + i) || x.nuevo;
      p.historial = [...(p.historial || []), { fecha: ahora, varianteId: v.id, antes: x.act, despues: nuevo }].slice(-40);
      v.precio = nuevo; v.guardado = { costo: x.ahora, fecha: ahora }; p.precioFecha = ahora;
      cambios.set(p.id, p);
    });
    for (const p of cambios.values()) { const g = normProd(await db.guardar('productos', p)); S.productos[S.productos.findIndex(x => x.id === g.id)] = g; }
    toast(`${cambios.size} producto${cambios.size === 1 ? '' : 's'} actualizado${cambios.size === 1 ? '' : 's'}`, 'guardado'); render();
  });
  $('form', modal).closest('dialog').classList.add('ancho');
}

// ── Lista de precios (PDF A4) ──────────────────────────
function prefLista() {
  S.lista ||= { titulo: 'Lista de precios', validez: sumarDias(hoyISO(), 30), canal: S.aj.canales[0]?.id || '', mayorista: false, descMay: 20, minMay: 10, fotos: true, agrupar: true, excluidos: [], notas: '' };
  return S.lista;
}
function itemsLista() {
  const L = prefLista();
  const prods = S.productos.filter(p => !L.excluidos.includes(p.id)).sort((a, b) => (a.categoria || 'zzz').localeCompare(b.categoria || 'zzz') || a.nombre.localeCompare(b.nombre));
  const pr = v => { const base = precioCanal(v, L.canal); return L.mayorista ? redondearPrecio(base * (1 - (+L.descMay || 0) / 100), S.aj) : base; };
  return prods.map(p => ({ p, foto: fotoProd(p), vars: p.variantes.map(v => ({ n: v.nombre, precio: pr(v) })) }));
}
function paginasLista() {
  const L = prefLista(); const items = itemsLista();
  const porPag = L.fotos ? 8 : 16;
  const pags = []; for (let i = 0; i < items.length; i += porPag) pags.push(items.slice(i, i + porPag));
  return pags.length ? pags : [[]];
}
function paginaListaHTML(items, n, total) {
  const L = prefLista(); const neg = S.aj.negocio; const canal = S.aj.canales.find(c => c.id === L.canal);
  const contacto = [neg.whatsapp && `WhatsApp ${esc(neg.whatsapp)}`, neg.instagram && esc(neg.instagram), neg.email && esc(neg.email)].filter(Boolean);
  let catPrev = null;
  const card = x => {
    let h = '';
    if (L.agrupar && (x.p.categoria || 'Otros') !== catPrev) { catPrev = x.p.categoria || 'Otros'; h += `<div class="lp-cat">${esc(catPrev)}</div>`; }
    return h + `<div class="lp-item ${L.fotos ? 'con-foto' : ''}">
      ${L.fotos ? `<div class="lp-foto">${x.foto ? `<img src="${esc(x.foto)}" alt="">` : svgFijo('carita-feliz', { base: '#84affb' })}</div>` : ''}
      <div class="lp-txt"><b>${esc(x.p.nombre)}</b>${x.p.colores?.length ? `<small>${x.p.colores.map(esc).join(' · ')}</small>` : ''}
        <div class="lp-precios">${x.vars.slice(0, 4).map(v => `<span>${v.n ? `<i>${esc(v.n)}</i>` : ''}<b>${plata(v.precio)}</b></span>`).join('')}${x.vars.length > 4 ? `<span><i>y ${x.vars.length - 4} más</i></span>` : ''}</div></div></div>`;
  };
  return `<div class="doc a4 lp">
    <header class="doc-cab lp-cab">${trama({ ancho: 794, alto: 130, densidad: 1.6, color: '#84affb', opacidad: .45, semilla: 4242 + n })}
      <div class="doc-logo">${svgFijo('logotipo', { base: '#ffffff' })}</div>
      <div class="doc-tit"><div class="doc-tipo">${esc(L.titulo || 'Lista de precios')}</div><div>${L.mayorista ? `Mayorista · desde ${esc(L.minMay)} unidades` : esc(canal?.nombre || '')}${L.validez ? ` · válida hasta el ${fechaLarga(L.validez)}` : ''}</div></div>
    </header>
    <section class="lp-grid ${L.fotos ? 'dos' : 'una'}">${items.map(card).join('') || '<p style="padding:2em">Elegí al menos un producto.</p>'}</section>
    ${n === total - 1 && L.notas ? `<p class="doc-cond">${esc(L.notas)}</p>` : ''}
    <footer class="doc-fin"><div class="doc-cara">${svgFijo('carita-feliz', { base: '#0259dd' })}</div>
      <div><b>ChéVere · impresión 3D</b><div>Precios en pesos argentinos${total > 1 ? ` · página ${n + 1} de ${total}` : ''}</div></div>
      <div class="doc-contacto">${contacto.join('<br>')}</div></footer>
  </div>`;
}
function vLista() {
  const L = prefLista(); const cats = [...new Set(S.productos.map(p => p.categoria || 'Otros'))].sort();
  const pags = paginasLista();
  return `<div class="cabecera"><div><a href="#/productos" class="small" style="text-decoration:none">← Productos</a><h1 style="margin-top:6px">Lista de precios</h1><p class="muted">Armá un PDF con tu marca para mandar a revendedores o publicar.</p></div>
    <button class="btn" data-act="lista-pdf" ${S.productos.length ? '' : 'disabled'}>${ic('descargar')}Descargar PDF</button></div>
  <div class="editor">
    <div>
      <div class="card"><h3>Datos</h3><div class="grid g2">
        <label class="campo" style="grid-column:1/-1">Título<input type="text" data-lista="titulo" value="${esc(L.titulo)}"></label>
        <label class="campo">Precios de<select data-lista="canal">${S.aj.canales.map(c => `<option value="${esc(c.id)}" ${c.id === L.canal ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('')}</select></label>
        <label class="campo">Válida hasta<input type="date" data-lista="validez" value="${esc(L.validez)}"></label>
        <label class="fila small" style="gap:8px;cursor:pointer;grid-column:1/-1"><input type="checkbox" data-lista="mayorista" ${L.mayorista ? 'checked' : ''} style="width:18px;height:18px">Lista mayorista (precio con descuento y compra mínima)</label>
        ${L.mayorista ? `<label class="campo">Descuento mayorista<div class="sufijo"><input type="number" min="0" max="90" data-lista="descMay" value="${esc(L.descMay)}"><span>%</span></div></label>
          <label class="campo">Compra mínima<div class="sufijo"><input type="number" min="1" data-lista="minMay" value="${esc(L.minMay)}"><span>u</span></div></label>` : ''}
        <label class="fila small" style="gap:8px;cursor:pointer"><input type="checkbox" data-lista="fotos" ${L.fotos ? 'checked' : ''} style="width:18px;height:18px">Con fotos</label>
        <label class="fila small" style="gap:8px;cursor:pointer"><input type="checkbox" data-lista="agrupar" ${L.agrupar ? 'checked' : ''} style="width:18px;height:18px">Agrupar por categoría</label>
        <label class="campo" style="grid-column:1/-1">Notas al pie<textarea rows="2" data-lista="notas" placeholder="Envíos a todo el país. Pedidos por WhatsApp.">${esc(L.notas)}</textarea></label>
      </div></div>
      <div class="card"><div class="fila entre" style="margin-bottom:10px"><h3 style="margin:0">Productos</h3><span class="small muted">${S.productos.length - L.excluidos.length} de ${S.productos.length}</span></div>
        ${cats.map(c => { const ps = S.productos.filter(p => (p.categoria || 'Otros') === c); const todos = ps.every(p => !L.excluidos.includes(p.id)); return `
          <div class="lp-sel"><label class="fila" style="gap:8px;cursor:pointer"><input type="checkbox" data-lista-cat="${esc(c)}" ${todos ? 'checked' : ''} style="width:18px;height:18px"><b>${esc(c)}</b></label>
          ${ps.map(p => `<label class="fila small" style="gap:8px;cursor:pointer;margin-left:26px"><input type="checkbox" data-lista-prod="${p.id}" ${L.excluidos.includes(p.id) ? '' : 'checked'} style="width:16px;height:16px">${esc(p.nombre)}${p.variantes.length > 1 ? ` <span class="muted">(${p.variantes.length})</span>` : ''}</label>`).join('')}</div>`; }).join('')}
      </div>
    </div>
    <div class="lateral"><div class="card"><div class="fila entre" style="margin-bottom:10px"><h3 style="margin:0">Vista previa</h3><span class="small muted">${pags.length} página${pags.length > 1 ? 's' : ''} A4</span></div>
      <div class="doc-marco" id="doc-marco"><div class="doc-escala" id="doc-escala"></div></div></div></div>
  </div>`;
}
function pintarLista() {
  const e = $('#doc-escala'), m = $('#doc-marco'); if (!e) return;
  const pags = paginasLista();
  e.innerHTML = paginaListaHTML(pags[0], 0, pags.length);
  const k = m.clientWidth / 794; e.style.transform = `scale(${k})`; m.style.height = e.firstElementChild.offsetHeight * k + 'px';
}
async function listaPDF() {
  toast('Armando la lista…', 'pendiente');
  await cargarScript('lib/html2canvas.min.js'); await cargarScript('lib/jspdf.umd.min.js'); await document.fonts?.ready;
  const pags = paginasLista(); const pdf = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
  for (let i = 0; i < pags.length; i++) {
    const tmp = document.createElement('div'); tmp.className = 'doc-render'; tmp.innerHTML = paginaListaHTML(pags[i], i, pags.length); document.body.append(tmp);
    try { const cv = await window.html2canvas(tmp.firstElementChild, { scale: 2.2, backgroundColor: '#ffffff', logging: false }); if (i) pdf.addPage(); pdf.addImage(cv.toDataURL('image/jpeg', .9), 'JPEG', 0, 0, 210, Math.min(297, cv.height * 210 / cv.width)); }
    finally { tmp.remove(); }
  }
  const L = prefLista();
  bajar(pdf.output('blob'), `ChéVere ${L.titulo || 'Lista de precios'} ${hoyISO()}.pdf`.replace(/[\\/:*?"<>|#]/g, ''));
}

// ── Stock de insumos (cajas, bolsas, imanes, argollas…) ──
const CAT_INS = ['Packaging', 'Ferretería', 'Pintura y terminación', 'Electrónica', 'Otros'];
const insumosBajos = () => S.insumos.filter(i => +i.alerta > 0 && +i.stock <= +i.alerta);

function tabsStock(v) {
  return `<div class="tabs" style="margin-bottom:16px"><button data-act="ir" data-v="#/stock" class="${v === 'fil' ? 'on' : ''}">Filamento <span class="muted">${S.filamentos.length}</span></button><button data-act="ir" data-v="#/stock/insumos" class="${v === 'ins' ? 'on' : ''}">Insumos <span class="muted">${S.insumos.length}</span></button></div>`;
}

function vInsumos() {
  const q = S.busqueda.toLowerCase();
  const lista = S.insumos.filter(i => !q || `${i.nombre} ${i.categoria}`.toLowerCase().includes(q))
    .sort((a, b) => ((+a.stock <= +a.alerta) ? 0 : 1) - ((+b.stock <= +b.alerta) ? 0 : 1) || a.nombre.localeCompare(b.nombre));
  const valor = S.insumos.reduce((a, i) => a + Math.max(0, +i.stock || 0) * costoInsumo(i), 0);
  const b = insumosBajos();
  return `<div class="cabecera"><div><h1>Stock</h1><p class="muted">${S.insumos.length} insumos · ${plata(valor)} en stock</p></div>
    <button class="btn" data-act="nuevo-insumo">${ic('mas2')}Nuevo insumo</button></div>
  ${tabsStock('ins')}
  ${b.length ? `<div class="aviso" style="margin-bottom:16px">${cara('boquita-ofendido', 'alerta')}<div><b>${b.length === 1 ? 'Hay 1 insumo por acabarse' : `Hay ${b.length} insumos por acabarse`}</b><p class="small">${b.map(i => `${esc(i.nombre)} (${+i.stock} u)`).join(' · ')}</p></div></div>` : ''}
  ${S.insumos.length ? `<input type="search" id="buscar" placeholder="Buscar insumo" value="${esc(S.busqueda)}" style="max-width:280px;margin-bottom:16px">
    <div class="grid auto">${lista.map(tarjetaInsumo).join('') || '<p class="muted">No hay insumos que coincidan.</p>'}</div>`
  : `<div class="card vacio">${fondo({ ancho: 1000, alto: 420, densidad: .45, opacidad: .25 })}${cara('boquita-feliz')}<h2>Sin insumos todavía</h2><p>Cargá cajas, bolsas, imanes, tornillos, argollas… con lo que te cuesta cada pack. Después los elegís en la calculadora y se descuentan solos al imprimir.</p><button class="btn" data-act="nuevo-insumo">${ic('mas2')}Cargar el primero</button></div>`}`;
}

function tarjetaInsumo(i) {
  const st = +i.stock || 0; const bajo = +i.alerta > 0 && st <= +i.alerta;
  const usan = S.productos.filter(p => p.variantes.some(v => (v.calc.insumosLst || []).some(l => l.insumoId === i.id))).length;
  return `<div class="card bobina">
    <div class="top"><div style="min-width:0"><h3>${esc(i.nombre)}</h3><div class="muted small">${esc(i.categoria || 'Sin categoría')}${usan ? ` · en ${usan} producto${usan > 1 ? 's' : ''}` : ''}</div></div>
      <span class="chip ${st <= 0 ? 'gris' : bajo ? 'naranja' : 'ok'}" style="margin-left:auto">${st <= 0 ? 'Sin stock' : bajo ? 'Stock bajo' : 'OK'}</span></div>
    <div class="fila entre"><span class="stat"><span class="v num" style="font-size:26px;${bajo ? 'color:var(--naranja)' : ''}">${st}</span><span class="l">unidades${+i.alerta ? ` · aviso en ${+i.alerta}` : ''}</span></span>
      <span class="small muted" style="text-align:right">${plata(costoInsumo(i))} c/u<br>${plata(i.precioPack)} × ${+i.unidadesPack || 1}</span></div>
    <div class="acciones">
      <button class="btn peq" data-act="ins-compre" data-id="${i.id}">${ic('mas2')}Compré</button>
      <button class="btn peq sec" data-act="ins-use" data-id="${i.id}">${ic('menos')}Usé</button>
      <span style="margin-left:auto"></span>
      <button class="icono-btn" data-act="editar-insumo" data-id="${i.id}" aria-label="Editar">${ic('editar')}</button>
      <button class="icono-btn" data-act="borrar-insumo" data-id="${i.id}" aria-label="Eliminar">${ic('basura')}</button>
    </div></div>`;
}

function formInsumo(i = {}) {
  const v = k => esc(i[k] ?? '');
  abrirModal(`<h2 style="margin-bottom:16px">${i.id ? 'Editar insumo' : 'Nuevo insumo'}</h2>
    <div class="grid g2">
      <label class="campo" style="grid-column:1/-1">Nombre<input name="nombre" type="text" required value="${v('nombre')}" placeholder="Caja kraft 10×10"></label>
      <label class="campo">Categoría<select name="categoria">${CAT_INS.map(c => `<option ${c === i.categoria ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
      <label class="campo">Avisar cuando queden<div class="sufijo"><input name="alerta" type="number" min="0" step="1" value="${v('alerta') || 10}"><span>u</span></div></label>
      <label class="campo">Precio del pack<div class="prefijo"><span>$</span><input name="precioPack" type="number" min="0" step="any" required value="${v('precioPack')}" id="pp"></div></label>
      <label class="campo">Unidades por pack<div class="sufijo"><input name="unidadesPack" type="number" min="1" step="1" required value="${v('unidadesPack') || 1}" id="up"><span>u</span></div><span class="ayuda" id="cu"></span></label>
      ${!i.id ? `<label class="campo">Stock actual<div class="sufijo"><input name="stock" type="number" step="1" value="0"><span>u</span></div></label>
        <label class="fila small" style="gap:8px;cursor:pointer;align-self:end;padding-bottom:10px"><input type="checkbox" name="_gasto" style="width:18px;height:18px">Registrar la compra como gasto</label>` : ''}
      <label class="campo" style="grid-column:1/-1">Notas<input name="notas" type="text" value="${v('notas')}" placeholder="Dónde se compra, medidas…"></label>
    </div>${pieModal()}`, async fd => {
    const o = Object.fromEntries(fd); const gasto = o._gasto; delete o._gasto;
    ['precioPack', 'unidadesPack', 'alerta', 'stock'].forEach(k => { if (o[k] != null) o[k] = +o[k] || 0; });
    const g = await db.guardar('insumos', { ...i, ...o });
    const x = S.insumos.findIndex(y => y.id === g.id); x >= 0 ? (S.insumos[x] = g) : S.insumos.push(g);
    if (gasto && +o.precioPack) { const m = await db.guardar('movimientos', { tipo: 'gasto', fecha: hoyISO(), monto: +o.precioPack, categoria: o.categoria === 'Packaging' ? 'Packaging' : 'Insumos', descripcion: `${o.nombre} (pack ×${o.unidadesPack})`, medio: 'Transferencia' }); S.movimientos.push(m); }
    toast(i.id ? 'Insumo actualizado' : 'Insumo cargado', 'guardado'); render();
  });
  const upd = () => { $('#cu', modal).textContent = `${plata((+$('#pp', modal).value || 0) / Math.max(1, +$('#up', modal).value || 1))} por unidad`; };
  $('#pp', modal).addEventListener('input', upd); $('#up', modal).addEventListener('input', upd); upd();
}

function insCompre(i) {
  abrirModal(`<h2>Compré ${esc(i.nombre)}</h2><p class="muted">Hoy hay ${+i.stock || 0} unidades.</p>
    <div class="grid g2" style="margin-top:12px">
      <label class="campo">Packs<div class="sufijo"><input name="packs" type="number" min="1" step="1" required value="1" id="pk"><span>× ${+i.unidadesPack || 1} u</span></div></label>
      <label class="campo">Precio por pack<div class="prefijo"><span>$</span><input name="precio" type="number" min="0" step="any" value="${+i.precioPack || 0}"></div><span class="ayuda">Si cambió, se actualiza el costo en todos los productos.</span></label>
    </div>
    <label class="fila small" style="gap:8px;margin-top:12px;cursor:pointer"><input type="checkbox" name="gasto" checked style="width:18px;height:18px">Registrar como gasto en Finanzas</label>${pieModal('Sumar al stock')}`, async fd => {
    const packs = +fd.get('packs'); const precio = +fd.get('precio');
    const g = await db.guardar('insumos', { ...i, precioPack: precio, stock: (+i.stock || 0) + packs * (+i.unidadesPack || 1) });
    S.insumos[S.insumos.findIndex(y => y.id === g.id)] = g;
    if (fd.get('gasto') && precio) { const m = await db.guardar('movimientos', { tipo: 'gasto', fecha: hoyISO(), monto: packs * precio, categoria: i.categoria === 'Packaging' ? 'Packaging' : 'Insumos', descripcion: `${packs} pack${packs > 1 ? 's' : ''} de ${i.nombre}`, medio: 'Transferencia' }); S.movimientos.push(m); }
    toast(`Ahora hay ${g.stock} ${i.nombre}`, 'guardado'); render();
  });
}

function insUse(i) {
  abrirModal(`<h2>Usé ${esc(i.nombre)}</h2><p class="muted">Hay ${+i.stock || 0} unidades.</p>
    <label class="campo" style="margin-top:12px">Unidades usadas<div class="sufijo"><input name="u" type="number" min="1" step="1" required><span>u</span></div></label>${pieModal('Descontar')}`, async fd => {
    const g = await db.guardar('insumos', { ...i, stock: (+i.stock || 0) - +fd.get('u') });
    S.insumos[S.insumos.findIndex(y => y.id === g.id)] = g;
    toast(+g.stock <= +g.alerta ? `Ojo: quedan ${g.stock} ${g.nombre}` : `Quedan ${g.stock} ${g.nombre}`, +g.stock <= +g.alerta ? 'alerta' : 'ok'); render();
  });
}

// ── Ajustes ────────────────────────────────────────────
function vAjustes() {
  const a = S.aj;
  const n = (k, suf, ayuda = '') => `<label class="campo">${{ tarifaKwh: 'Tarifa de luz', valorHora: 'Valor de tu hora', margen: 'Ganancia por defecto', desperdicio: 'Desperdicio de filamento', fallos: 'Tasa de fallos', redondeo: 'Redondear precios a', margenMin: 'Ganancia mínima' }[k]}
    <div class="${suf === '$' ? 'prefijo' : 'sufijo'}">${suf === '$' ? '<span>$</span>' : ''}<input type="number" min="0" step="any" data-aj="${k}" value="${esc(a[k])}">${suf !== '$' ? `<span>${suf}</span>` : ''}</div>${ayuda ? `<span class="ayuda">${ayuda}</span>` : ''}</label>`;
  return `<div class="cabecera"><div><h1>Ajustes</h1><p class="muted">Los valores que usa la calculadora. Son compartidos entre los dos usuarios.</p></div>
    <button class="btn" data-act="guardar-ajustes">${ic('guardar')}Guardar cambios</button></div>
  <div class="aviso azul" style="margin-bottom:16px">${cara('carita-rayada')}<div class="small">Los números que vienen cargados son de ejemplo. Revisá la tarifa en tu factura de luz, el precio de cada impresora y las comisiones actuales de cada canal.</div></div>
  <div class="card"><h3>Costos del negocio</h3><div class="grid g3">
    ${n('tarifaKwh', '$/kWh', 'Total de la factura ÷ kWh consumidos.')}${n('valorHora', '$/h')}${n('margen', '%', 'Sobre el costo.')}
    ${n('desperdicio', '%', 'Purgas, soportes, pruebas.')}${n('fallos', '%', 'De cada 100, cuántas salen mal.')}${n('margenMin', '%', 'Avisa si un descuento o un precio a mano te deja por debajo.')}
  </div>
  <hr class="sep">
  <div class="grid g2">
    <div><label class="fila" style="gap:10px;cursor:pointer"><input type="checkbox" data-ajchk="vitrina" ${a.vitrina ? 'checked' : ''} style="width:20px;height:20px"><b>Precios de vitrina</b></label>
      <p class="small muted" style="margin:6px 0 0 30px">Los precios suben al próximo que termina en 90, 490 o 990: $6.540 → $6.590 · $11.800 → $11.990.</p>
      ${!a.vitrina ? `<div style="margin:10px 0 0 30px;max-width:220px">${n('redondeo', '$', 'Si no usás vitrina: 100 → $4.380 pasa a $4.400.')}</div>` : ''}</div>
    <div><b>Descuentos por cantidad</b><p class="small muted" style="margin:4px 0 8px">Se aplican solos al cotizar varias unidades. Los podés cambiar en cada cotización.</p>
      <table class="tabla tramos">${(a.tramos || []).map((t, i) => `<tr><td>Desde</td><td><div class="sufijo"><input type="number" min="2" step="1" data-tramo="${i}" data-k="desde" value="${esc(t.desde)}"><span>u</span></div></td><td>→</td><td><div class="sufijo"><input type="number" min="0" max="90" step="1" data-tramo="${i}" data-k="desc" value="${esc(t.desc)}"><span>%</span></div></td><td><button class="icono-btn" data-act="borrar-tramo" data-i="${i}" aria-label="Quitar tramo">${ic('x')}</button></td></tr>`).join('')}</table>
      <button class="btn fantasma peq" data-act="nuevo-tramo">${ic('mas2')}Agregar tramo</button></div>
  </div></div>
  <div class="card"><div class="fila entre" style="margin-bottom:12px"><h3 style="margin:0">Impresoras</h3><button class="btn peq sec" data-act="nueva-imp">${ic('mas2')}Agregar</button></div>
    <div style="overflow-x:auto"><table class="tabla"><thead><tr><th>Nombre</th><th>Consumo medio</th><th>Precio de compra</th><th>Vida útil</th><th>Repuestos</th><th></th></tr></thead><tbody>
    ${a.impresoras.map((i, x) => `<tr>
      <td><input data-imp="${x}" data-k="nombre" value="${esc(i.nombre)}"></td>
      <td><div class="sufijo"><input type="number" min="0" data-imp="${x}" data-k="watts" value="${esc(i.watts)}"><span>W</span></div></td>
      <td><div class="prefijo"><span>$</span><input type="number" min="0" data-imp="${x}" data-k="precio" value="${esc(i.precio)}"></div></td>
      <td><div class="sufijo"><input type="number" min="1" data-imp="${x}" data-k="vidaUtilHs" value="${esc(i.vidaUtilHs)}"><span>h</span></div></td>
      <td><div class="sufijo"><input type="number" min="0" data-imp="${x}" data-k="repuestosHora" value="${esc(i.repuestosHora)}"><span>$/h</span></div></td>
      <td><button class="icono-btn" data-act="borrar-imp" data-i="${x}" aria-label="Quitar">${ic('basura')}</button></td></tr>`).join('')}
    </tbody></table></div>
    <p class="small muted" style="margin:10px 0 0">El consumo medio real suele estar entre 80 y 150 W (la cama caliente consume más al arrancar). Repuestos: boquillas, PEI, correas… repartido por hora.</p></div>
  <div class="card"><div class="fila entre" style="margin-bottom:12px"><h3 style="margin:0">Canales de venta</h3><button class="btn peq sec" data-act="nuevo-canal">${ic('mas2')}Agregar</button></div>
    <div style="overflow-x:auto"><table class="tabla"><thead><tr><th>Canal</th><th>Comisión</th><th>Cargo fijo por venta</th><th></th></tr></thead><tbody>
    ${a.canales.map((c, x) => `<tr>
      <td><input data-can="${x}" data-k="nombre" value="${esc(c.nombre)}"></td>
      <td><div class="sufijo"><input type="number" min="0" max="95" step="any" data-can="${x}" data-k="comision" value="${esc(c.comision)}"><span>%</span></div></td>
      <td><div class="prefijo"><span>$</span><input type="number" min="0" data-can="${x}" data-k="cargoFijo" value="${esc(c.cargoFijo)}"></div></td>
      <td><button class="icono-btn" data-act="borrar-canal" data-i="${x}" aria-label="Quitar">${ic('basura')}</button></td></tr>`).join('')}
    </tbody></table></div></div>
  <div class="card"><h3>Datos del negocio <span class="small muted" style="font-family:var(--t-texto);font-style:normal;font-weight:400">· salen en presupuestos y comprobantes</span></h3>
    <div class="grid g3">
      ${[['whatsapp', 'WhatsApp del negocio', 'tel'], ['instagram', 'Instagram', 'text'], ['email', 'Email', 'email'], ['ciudad', 'Ciudad', 'text'], ['alias', 'Alias para transferencias', 'text']].map(([k, l, ty]) => `<label class="campo">${l}<input type="${ty}" data-neg="${k}" value="${esc(a.negocio[k] || '')}"></label>`).join('')}
      <label class="campo">Seña por defecto<div class="sufijo"><input type="number" min="0" max="100" data-neg="senia" value="${esc(a.negocio.senia)}"><span>%</span></div></label>
      <label class="campo">Validez del presupuesto<div class="sufijo"><input type="number" min="1" data-neg="validezDias" value="${esc(a.negocio.validezDias)}"><span>días</span></div></label>
      <label class="campo">Plazo de entrega habitual<div class="sufijo"><input type="number" min="0" data-neg="plazoDias" value="${esc(a.negocio.plazoDias)}"><span>días</span></div></label>
      <label class="campo" style="grid-column:1/-1">Condiciones por defecto<textarea rows="3" data-neg="condiciones">${esc(a.negocio.condiciones)}</textarea></label>
    </div></div>
  <div class="grid g2" style="margin-top:16px">
    <div class="card"><h3>Tu usuario</h3>
      <label class="campo">Nombre que ve tu socia<div class="fila" style="flex-wrap:nowrap"><input id="mi-nombre" value="${esc(db.usuario.nombre)}"><button class="btn peq" data-act="guardar-nombre">Guardar</button></div></label>
      <p class="small muted">${db.modo === 'nube' ? `Sesión: ${esc(db.usuario.email)}` : 'Modo demo: sin cuenta en la nube.'}</p></div>
    <div class="card"><h3>Copia de seguridad</h3><p class="small muted" style="margin-top:0">Descargá todo en un archivo. Hacelo una vez por semana: el plan gratuito de la base de datos no incluye backups automáticos.</p>
      <div class="fila"><button class="btn peq" data-act="exportar">${ic('descargar')}Descargar backup</button>
        <label class="btn peq sec" style="cursor:pointer">${ic('subir')}Restaurar<input type="file" accept="application/json" id="importar" hidden></label></div></div>
  </div>`;
}

// ═══ ETAPA 2 · Clientes, presupuestos y pedidos ═══════════════════════
const ESTADOS_PED = [
  { k: 'pendiente', t: 'Pendiente', c: 'gris' },
  { k: 'imprimiendo', t: 'Imprimiendo', c: '' },
  { k: 'terminando', t: 'Postprocesado', c: '' },
  { k: 'listo', t: 'Listo para entregar', c: 'ok' },
  { k: 'entregado', t: 'Entregado', c: 'ok' },
];
const ESTADOS_PRE = { borrador: { t: 'Borrador', c: 'gris' }, enviado: { t: 'Enviado', c: '' }, aceptado: { t: 'Aceptado', c: 'ok' }, rechazado: { t: 'Rechazado', c: 'naranja' } };
const MEDIOS = ['Transferencia', 'Efectivo', 'Mercado Pago', 'Otro'];
const hoyISO = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const sumarDias = (iso, n) => { const d = new Date(iso + 'T12:00'); d.setDate(d.getDate() + (+n || 0)); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const fechaLarga = iso => iso ? new Date(iso + 'T12:00').toLocaleDateString(CONFIG.LOCALE, { day: 'numeric', month: 'long', year: 'numeric' }) : '—';
const diasHasta = iso => Math.round((new Date(iso + 'T12:00') - new Date(hoyISO() + 'T12:00')) / 864e5);
const numPre = n => 'P-' + String(n || 0).padStart(4, '0');
const numPed = n => '#' + String(n || 0).padStart(4, '0');
const cliente = id => S.clientes.find(c => c.id === id);
const nombreCli = id => cliente(id)?.nombre || 'Sin cliente';
const telWa = t => { let d = String(t || '').replace(/\D/g, ''); if (!d) return ''; d = d.replace(/^0+/, ''); if (!d.startsWith('54')) d = '549' + d; return d; };
const siguiente = lista => Math.max(0, ...lista.map(x => +x.numero || 0)) + 1;

function totales(o) {
  const sub = (o.items || []).reduce((a, i) => a + (+i.cantidad || 0) * (+i.precio || 0), 0);
  const desc = sub * (+o.descuento || 0) / 100;
  const total = Math.max(0, sub - desc + (+o.envio || 0));
  const pagado = (o.pagos || []).reduce((a, p) => a + (+p.monto || 0), 0);
  const senia = Math.ceil(total * (+o.senia || 0) / 100 / (+S.aj.redondeo || 1)) * (+S.aj.redondeo || 1);
  return { sub, desc, total, pagado, saldo: total - pagado, senia };
}
const activos = () => S.pedidos.filter(p => !['entregado', 'cancelado'].includes(p.estado));

// Precio de un producto guardado para un canal
function precioProducto(p, canalId) {
  return Math.min(...p.variantes.map(v => precioCanal(v, canalId)));
}

// ── Clientes ───────────────────────────────────────────
function vClientes() {
  const q = S.busqueda.toLowerCase();
  const lista = S.clientes.filter(c => !q || `${c.nombre} ${c.instagram} ${c.ciudad}`.toLowerCase().includes(q)).sort((a, b) => a.nombre.localeCompare(b.nombre));
  const stats = id => { const ps = S.pedidos.filter(p => p.clienteId === id && p.estado !== 'cancelado'); return { n: ps.length, total: ps.reduce((a, p) => a + totales(p).total, 0), ult: ps.map(p => p.fecha).sort().pop() }; };
  return `<div class="cabecera"><div><h1>Clientes</h1><p class="muted">${S.clientes.length} clientes</p></div>
    <button class="btn" data-act="nuevo-cliente">${ic('mas2')}Nuevo cliente</button></div>
  ${S.clientes.length ? `<input type="search" id="buscar" placeholder="Buscar por nombre, Instagram o ciudad" value="${esc(S.busqueda)}" style="max-width:340px;margin-bottom:16px">
  <div class="card" style="padding:6px 14px"><div class="scroll"><table class="tabla filas-click">
    <thead><tr><th>Cliente</th><th>Contacto</th><th class="d">Pedidos</th><th class="d">Compró</th><th class="d">Último</th></tr></thead><tbody>
    ${lista.map(c => { const s = stats(c.id); return `<tr data-act="abrir-cliente" data-id="${c.id}">
      <td><b>${esc(c.nombre)}</b><div class="small muted">${esc(c.ciudad || '')}</div></td>
      <td class="small">${c.whatsapp ? `<a href="https://wa.me/${telWa(c.whatsapp)}" target="_blank" rel="noopener" data-noabrir>WhatsApp</a>` : ''}${c.instagram ? ` <span class="muted">${esc(c.instagram)}</span>` : ''}</td>
      <td class="d num">${s.n}</td><td class="d num">${plata(s.total)}</td><td class="d small muted">${s.ult ? fecha(s.ult) : '—'}</td></tr>`; }).join('')}
    </tbody></table></div></div>`
  : `<div class="card vacio">${fondo({ ancho: 1000, alto: 420, densidad: .45, opacidad: .25 })}${cara('boquita-feliz')}<h2>Sin clientes todavía</h2><p>Cargá a tus clientes para armarles presupuestos y ver todo lo que te compraron.</p><button class="btn" data-act="nuevo-cliente">${ic('mas2')}Cargar el primero</button></div>`}`;
}

function formCliente(c = {}, alGuardar) {
  const v = k => esc(c[k] ?? '');
  const hist = c.id ? [
    ...S.pedidos.filter(p => p.clienteId === c.id).map(p => `<tr><td><a href="#/pedido/${p.id}">${numPed(p.numero)}</a></td><td>${fecha(p.fecha)}</td><td><span class="chip ${ESTADOS_PED.find(e => e.k === p.estado)?.c || 'gris'}">${esc(ESTADOS_PED.find(e => e.k === p.estado)?.t || 'Cancelado')}</span></td><td class="d num">${plata(totales(p).total)}</td></tr>`),
    ...S.presupuestos.filter(p => p.clienteId === c.id).map(p => `<tr><td><a href="#/presupuesto/${p.id}">${numPre(p.numero)}</a></td><td>${fecha(p.fecha)}</td><td><span class="chip ${ESTADOS_PRE[p.estado]?.c}">${ESTADOS_PRE[p.estado]?.t}</span></td><td class="d num">${plata(totales(p).total)}</td></tr>`)] : [];
  abrirModal(`<h2 style="margin-bottom:16px">${c.id ? esc(c.nombre) : 'Nuevo cliente'}</h2>
    <div class="grid g2">
      <label class="campo" style="grid-column:1/-1">Nombre<input name="nombre" type="text" required value="${v('nombre')}" placeholder="Nombre y apellido o negocio"></label>
      <label class="campo">WhatsApp<input name="whatsapp" type="tel" value="${v('whatsapp')}" placeholder="2364 123456"><span class="ayuda">Con código de área, sin 0 ni 15. Ej.: 2364 123456.</span></label>
      <label class="campo">Instagram<input name="instagram" type="text" value="${v('instagram')}" placeholder="@usuario"></label>
      <label class="campo">Email<input name="email" type="email" value="${v('email')}"></label>
      <label class="campo">Ciudad<input name="ciudad" type="text" value="${v('ciudad')}"></label>
      <label class="campo" style="grid-column:1/-1">Notas<textarea name="notas" rows="2" placeholder="Preferencias, dirección de envío…">${v('notas')}</textarea></label>
    </div>
    ${hist.length ? `<h3 style="margin:20px 0 6px">Historial</h3><div class="scroll"><table class="tabla">${hist.join('')}</table></div>` : ''}
    ${pieModal('Guardar', c.id ? `<button class="btn fantasma" value="cancelar" data-borrar-cliente="${c.id}" formnovalidate style="margin-right:auto;color:#c2381e">Eliminar</button>` : '')}`, async fd => {
    const o = Object.fromEntries(fd);
    const g = await db.guardar('clientes', { ...c, ...o });
    const i = S.clientes.findIndex(x => x.id === g.id); i >= 0 ? (S.clientes[i] = g) : S.clientes.push(g);
    toast(c.id ? 'Cliente actualizado' : 'Cliente cargado', 'guardado');
    alGuardar ? alGuardar(g) : render();
  });
  $('[data-borrar-cliente]', modal)?.addEventListener('click', async ev => {
    ev.preventDefault(); modal.close();
    const tiene = S.pedidos.some(p => p.clienteId === c.id);
    if (await confirmar('¿Eliminar cliente?', tiene ? `${c.nombre} tiene pedidos cargados. Los pedidos quedan, pero sin cliente.` : `${c.nombre} se borra para los dos usuarios.`)) {
      await db.borrar('clientes', c.id); S.clientes = S.clientes.filter(x => x.id !== c.id); toast('Cliente eliminado'); render();
    }
  });
}

// ── Listado de presupuestos ────────────────────────────
function vPresupuestos() {
  const f = S.filtroPre || 'todos';
  const q = S.busqueda.toLowerCase();
  const vencido = p => p.estado === 'enviado' && diasHasta(sumarDias(p.fecha, p.validezDias)) < 0;
  const lista = S.presupuestos.filter(p => f === 'todos' || p.estado === f)
    .filter(p => !q || `${numPre(p.numero)} ${nombreCli(p.clienteId)}`.toLowerCase().includes(q))
    .sort((a, b) => b.numero - a.numero);
  return `<div class="cabecera"><div><h1>Presupuestos</h1><p class="muted">${S.presupuestos.filter(p => p.estado === 'enviado').length} esperando respuesta</p></div>
    <button class="btn" data-act="nuevo-presupuesto">${ic('mas2')}Nuevo presupuesto</button></div>
  ${S.presupuestos.length ? `<div class="fila entre" style="margin-bottom:16px">
      <div class="tabs">${['todos', ...Object.keys(ESTADOS_PRE)].map(k => `<button data-act="filtro-pre" data-v="${k}" class="${f === k ? 'on' : ''}">${k === 'todos' ? 'Todos' : ESTADOS_PRE[k].t}</button>`).join('')}</div>
      <input type="search" id="buscar" placeholder="Buscar número o cliente" value="${esc(S.busqueda)}" style="max-width:260px"></div>
    <div class="card" style="padding:6px 14px"><div class="scroll"><table class="tabla filas-click">
      <thead><tr><th>Número</th><th>Cliente</th><th>Fecha</th><th>Estado</th><th class="d">Total</th></tr></thead><tbody>
      ${lista.map(p => `<tr data-act="abrir-presupuesto" data-id="${p.id}"><td><b>${numPre(p.numero)}</b></td><td>${esc(nombreCli(p.clienteId))}</td><td class="small">${fecha(p.fecha)}</td>
        <td><span class="chip ${vencido(p) ? 'naranja' : ESTADOS_PRE[p.estado]?.c}">${vencido(p) ? 'Vencido' : ESTADOS_PRE[p.estado]?.t}</span>${p.pedidoId ? ' <span class="small muted">→ pedido</span>' : ''}</td>
        <td class="d num"><b>${plata(totales(p).total)}</b></td></tr>`).join('') || '<tr><td colspan="5" class="muted">No hay presupuestos con ese filtro.</td></tr>'}
      </tbody></table></div></div>`
  : `<div class="card vacio">${fondo({ ancho: 1000, alto: 420, densidad: .45, opacidad: .25 })}${cara('boquita-feliz')}<h2>Sin presupuestos</h2><p>Armá presupuestos con tus productos guardados y mandalos en PDF o como imagen por WhatsApp.</p><button class="btn" data-act="nuevo-presupuesto">${ic('mas2')}Armar el primero</button></div>`}`;
}

// ── Tablero de pedidos ─────────────────────────────────
function chipEntrega(p) {
  if (!p.entrega || p.estado === 'entregado') return '';
  const d = diasHasta(p.entrega);
  if (d < 0) return `<span class="chip naranja">Atrasado ${-d} día${d < -1 ? 's' : ''}</span>`;
  if (d === 0) return `<span class="chip naranja">Entrega hoy</span>`;
  if (d === 1) return `<span class="chip">Mañana</span>`;
  return `<span class="chip gris">${fecha(p.entrega)}</span>`;
}

function vPedidos() {
  const q = S.busqueda.toLowerCase();
  const filtra = p => !q || `${numPed(p.numero)} ${nombreCli(p.clienteId)} ${(p.items || []).map(i => i.descripcion).join(' ')}`.toLowerCase().includes(q);
  const act = activos();
  const porCobrar = S.pedidos.filter(p => p.estado !== 'cancelado').reduce((a, p) => a + Math.max(0, totales(p).saldo), 0);
  const atrasados = act.filter(p => p.entrega && diasHasta(p.entrega) < 0).length;
  const semana = act.filter(p => p.entrega && diasHasta(p.entrega) >= 0 && diasHasta(p.entrega) <= 7).length;
  const col = e => {
    let ps = S.pedidos.filter(p => p.estado === e.k && filtra(p)).sort((a, b) => (a.entrega || '9').localeCompare(b.entrega || '9'));
    let extra = '';
    if (e.k === 'entregado') { ps = ps.sort((a, b) => b.numero - a.numero); if (ps.length > 6 && !S.verEntregados) { extra = `<button class="btn fantasma peq" data-act="ver-entregados">Ver ${ps.length - 6} más</button>`; ps = ps.slice(0, 6); } }
    return `<section class="columna" data-estado="${e.k}"><header><b>${e.t}</b><span class="chip gris">${S.pedidos.filter(p => p.estado === e.k).length}</span></header>
      <div class="lista-ped">${ps.map(tarjetaPedido).join('') || `<p class="small muted vacia">Nada por acá</p>`}${extra}</div></section>`;
  };
  const colMovil = S.colMovil || (ESTADOS_PED.slice(0, 4).find(e => S.pedidos.some(p => p.estado === e.k)) || ESTADOS_PED[0]).k;
  const cuenta = k => S.pedidos.filter(p => p.estado === k).length;
  const esCal = rutaParam() === 'calendario';
  return `<div class="cabecera ped-cab"><h1>Pedidos</h1>
    <div class="fila"><input type="search" id="buscar" placeholder="Buscar pedido" value="${esc(S.busqueda)}" style="width:190px"><button class="btn" data-act="nuevo-pedido">${ic('mas2')}Nuevo pedido</button></div></div>
  <div class="barra-ped">
    ${vistaPedidos()}
    <div class="resumen-ped">
      <span class="chip">${act.length} en curso</span>
      <span class="chip gris">${semana} para esta semana</span>
      ${atrasados ? `<span class="chip naranja">${atrasados} atrasado${atrasados > 1 ? 's' : ''}</span>` : ''}
      ${porCobrar ? `<span class="chip naranja">Por cobrar ${plata(porCobrar)}</span>` : '<span class="chip ok">Todo cobrado</span>'}
    </div>
  </div>
  ${esCal ? vCalendario() : `
  <div class="tablero" id="tablero">${ESTADOS_PED.map(col).join('')}</div>
  <div class="tablero-movil">
    <div class="tabs estados-movil">${ESTADOS_PED.map(e => `<button data-act="col-movil" data-v="${e.k}" class="${colMovil === e.k ? 'on' : ''}">${e.t} <span class="num">${cuenta(e.k)}</span></button>`).join('')}</div>
    <div class="lista-ped">${(() => { let ps = S.pedidos.filter(p => p.estado === colMovil && filtra(p)); ps = colMovil === 'entregado' ? ps.sort((a, b) => b.numero - a.numero) : ps.sort((a, b) => (a.entrega || '9').localeCompare(b.entrega || '9')); return ps.map(tarjetaPedido).join('') || `<div class="vacio" style="padding:24px">${cara('carita-feliz').replace('class="cara', 'style="width:64px;height:64px" class="cara')}<p>No hay pedidos en “${ESTADOS_PED.find(e => e.k === colMovil).t}”.</p></div>`; })()}</div>
  </div>
  <p class="small muted pista-ped">Arrastrá las tarjetas entre columnas para cambiar el estado, o usá la flecha de cada una.${S.pedidos.some(p => p.estado === 'cancelado') ? ` · ${S.pedidos.filter(p => p.estado === 'cancelado').length} cancelado(s), se ven en la ficha de cada cliente.` : ''}</p>`}`;
}

function ajustarTablero() {
  const t = document.getElementById('tablero'); if (!t || !t.offsetParent) return;
  const top = t.getBoundingClientRect().top + window.scrollY;
  t.style.height = Math.max(380, window.innerHeight - top - 44) + 'px';
  const sobra = document.documentElement.scrollHeight - window.innerHeight;   // lo que todavía empuja la página
  if (sobra > 0) t.style.height = Math.max(380, t.offsetHeight - sobra) + 'px';
}

function tarjetaPedido(p) {
  const t = totales(p); const i = ESTADOS_PED.findIndex(e => e.k === p.estado);
  const items = p.items || [];
  const resp = p.responsable ? db.nombreDe(p.responsable) : '';
  return `<article class="ped card" draggable="true" data-id="${p.id}" data-act="abrir-pedido">
    <div class="fila entre"><b class="num">${numPed(p.numero)}</b>${chipEntrega(p)}</div>
    <div class="cli">${esc(nombreCli(p.clienteId))}</div>
    <div class="small muted">${items.slice(0, 2).map(x => `${x.cantidad} × ${esc(x.descripcion)}`).join('<br>')}${items.length > 2 ? `<br>+${items.length - 2} más` : ''}</div>
    <div class="fila entre" style="margin-top:4px">
      <span class="num"><b>${plata(t.total)}</b></span>
      ${t.saldo > 0.5 ? `<span class="chip naranja">Debe ${plata(t.saldo)}</span>` : `<span class="chip ok">Pagado</span>`}
    </div>
    <div class="fila entre pie-ped">
      <span class="small muted">${resp ? `${ic('usuario')}${esc(resp)}` : ''}</span>
      ${i < ESTADOS_PED.length - 1 ? `<button class="icono-btn avanzar" data-act="avanzar" data-id="${p.id}" title="Pasar a ${ESTADOS_PED[i + 1].t}" aria-label="Pasar a ${ESTADOS_PED[i + 1].t}">${ic('flecha')}</button>` : ''}
    </div></article>`;
}

async function moverPedido(p, estado) {
  if (p.estado === estado) return;
  const antes = p.estado;
  const g = await db.guardar('pedidos', { ...p, estado, ...(estado === 'entregado' && !p.entregadoEn ? { entregadoEn: hoyISO() } : {}) });
  S.pedidos[S.pedidos.findIndex(x => x.id === g.id)] = g;
  if (S.doc?.obj.id === g.id) S.doc.obj.estado = estado;
  render();
  const e = ESTADOS_PED.find(x => x.k === estado);
  if (estado === 'entregado') {
    toast(`${numPed(g.numero)} entregado`, 'guardado');
    if (totales(g).saldo > 0.5) registrarPago(g, true);
  } else if (estado === 'imprimiendo' && antes === 'pendiente' && !g.stockDescontado && consumoPedido(g).length) {
    descontarPedido(g, true);
  } else toast(`${numPed(g.numero)} → ${e.t}`);
}

// Filamento e insumos que consume un pedido (ítems con producto guardado que no salen del stock de piezas)
function consumoPedido(p) {
  const fil = new Map(), ins = new Map();
  for (const it of p.items || []) {
    if (it.deStock) continue;
    const prod = S.productos.find(x => x.id === it.productoId); if (!prod) continue;
    const v = prod.variantes.find(x => x.id === (it.varianteId || 'v1')) || prod.variantes[0];
    const c = consumoPieza(v, +it.cantidad || 0);
    c.fil.forEach(x => fil.set(x.f.id, (fil.get(x.f.id) || 0) + x.g));
    c.ins.forEach(x => ins.set(x.i.id, (ins.get(x.i.id) || 0) + x.u));
  }
  return [...[...fil].map(([id, g]) => ({ f: S.filamentos.find(x => x.id === id), g: Math.round(g) })).filter(x => x.f),
          ...[...ins].map(([id, u]) => ({ i: S.insumos.find(x => x.id === id), u })).filter(x => x.i)];
}

function descontarPedido(p, alArrancar) {
  const cons = consumoPedido(p);
  if (!cons.length) return toast('Ningún ítem está vinculado a un producto guardado', 'alerta');
  abrirModal(`<h2>${alArrancar ? '¿Descontamos el filamento?' : 'Descontar filamento'}</h2>
    <p class="muted">${alArrancar ? `${numPed(p.numero)} pasó a Imprimiendo. ` : ''}Según los productos guardados, este pedido usa:</p>
    <table class="tabla">${cons.map(c => c.f ? `<tr><td><span class="fila"><span class="swatch" style="background:${esc(c.f.hex)}"></span>${esc(nombreFil(c.f))}</span></td><td class="d num"><b>${gramos(c.g)}</b></td><td class="d small ${c.g > +c.f.restante ? '' : 'muted'}" style="${c.g > +c.f.restante ? 'color:#c2381e' : ''}">quedan ${gramos(+c.f.restante || 0)}</td></tr>`
      : `<tr><td>${esc(c.i.nombre)}</td><td class="d num"><b>${c.u} u</b></td><td class="d small" style="${c.u > +c.i.stock ? 'color:#c2381e' : ''}">quedan ${+c.i.stock || 0}</td></tr>`).join('')}</table>
    ${pieModal('Descontar', '')}`, async () => {
    await descontarConsumo({ fil: cons.filter(c => c.f), ins: cons.filter(c => c.i) });
    const g = await db.guardar('pedidos', { ...p, stockDescontado: true });
    S.pedidos[S.pedidos.findIndex(x => x.id === g.id)] = g;
    if (S.doc?.obj.id === g.id) S.doc.obj.stockDescontado = true;
    const bajas2 = [...cons.filter(c => c.f && (x => +x.restante <= +x.alerta)(S.filamentos.find(x => x.id === c.f.id))).map(c => c.f.color), ...cons.filter(c => c.i && (x => +x.stock <= +x.alerta)(S.insumos.find(x => x.id === c.i.id))).map(c => c.i.nombre)];
    toast(bajas2.length ? `Descontado. Ojo: queda poco ${bajas2.join(', ')}` : 'Filamento descontado', bajas2.length ? 'alerta' : 'ok');
    render();
  });
}

function registrarPago(p, alEntregar, sugerido) {
  const t = totales(p);
  abrirModal(`<h2>${alEntregar ? '¿Cobraste el saldo?' : 'Registrar pago'}</h2>
    <p class="muted">${numPed(p.numero)} · ${esc(nombreCli(p.clienteId))} · ${t.saldo > 0 ? `debe ${plata(t.saldo)}` : 'ya está pagado'}</p>
    <div class="grid g2" style="margin-top:12px">
      <label class="campo">Monto<div class="prefijo"><span>$</span><input name="monto" type="number" min="1" step="any" required value="${Math.round(sugerido ?? Math.max(0, t.saldo))}"></div></label>
      <label class="campo">Medio<select name="medio">${MEDIOS.map(m => `<option>${m}</option>`).join('')}</select></label>
      <label class="campo">Fecha<input name="fecha" type="date" value="${hoyISO()}"></label>
      <label class="campo">Nota<input name="nota" type="text" placeholder="${t.pagado ? 'Saldo' : 'Seña'}"></label>
    </div>${pieModal(alEntregar ? 'Sí, registrar' : 'Registrar', '')}`, async fd => {
    const o = Object.fromEntries(fd); o.monto = +o.monto; o.id = Date.now().toString(36); o.por = db.usuario.id;
    if (!o.nota) o.nota = t.pagado ? 'Saldo' : 'Seña';
    const base = S.doc?.obj.id === p.id ? S.doc.obj : p;
    const g = await db.guardar('pedidos', { ...base, pagos: [...(base.pagos || []), o] });
    S.pedidos[S.pedidos.findIndex(x => x.id === g.id)] = g;
    if (S.doc?.obj.id === g.id) S.doc.obj = structuredClone(g);
    toast(`Pago de ${plata(o.monto)} registrado`, 'guardado'); render();
  });
}

// ── Editor (presupuesto o pedido) ──────────────────────
function nuevoDoc(tipo) {
  const n = S.aj.negocio;
  const base = { clienteId: '', fecha: hoyISO(), canal: S.aj.canales[0]?.id || '', items: [], descuento: 0, envio: 0, notas: '' };
  return tipo === 'presupuesto'
    ? { ...base, numero: siguiente(S.presupuestos), estado: 'borrador', validezDias: n.validezDias, plazoDias: n.plazoDias, senia: n.senia, condiciones: n.condiciones }
    : { ...base, numero: siguiente(S.pedidos), estado: 'pendiente', entrega: sumarDias(hoyISO(), n.plazoDias), responsable: db.usuario.id, pagos: [] };
}

function abrirEditor(tipo, obj) {
  S.doc = { tipo, obj: structuredClone(obj), sucio: !obj.id };
  location.hash = `#/${tipo}/${obj.id || 'nuevo'}`;
}

function vEditor(tipo) {
  const id = rutaParam();
  if (!S.doc || S.doc.tipo !== tipo || (S.doc.obj.id || 'nuevo') !== id) {
    const lista = tipo === 'presupuesto' ? S.presupuestos : S.pedidos;
    const o = lista.find(x => x.id === id);
    S.doc = { tipo, obj: structuredClone(o || nuevoDoc(tipo)), sucio: !o };
  }
  const o = S.doc.obj; const esPre = tipo === 'presupuesto';
  const cli = cliente(o.clienteId);
  const num = (attr, val, suf, extra = '') => `<div class="${suf === '$' ? 'prefijo' : 'sufijo'}">${suf === '$' ? '<span>$</span>' : ''}<input type="number" ${attr} value="${esc(val)}" min="0" step="any" ${extra}>${suf !== '$' ? `<span>${suf}</span>` : ''}</div>`;
  return `<div class="cabecera"><div><a href="#/${esPre ? 'presupuestos' : 'pedidos'}" class="small" style="text-decoration:none">← ${esPre ? 'Presupuestos' : 'Pedidos'}</a>
      <h1 style="margin-top:6px">${esPre ? 'Presupuesto' : 'Pedido'} ${esPre ? numPre(o.numero) : numPed(o.numero)}</h1>
      <p class="muted" id="doc-estado">${S.doc.sucio ? '<span class="chip naranja">Sin guardar</span>' : `Guardado${o._meta?.editadoPor ? ` por ${esc(db.nombreDe(o._meta.editadoPor))}` : ''}`}</p></div>
    <div class="fila">${o.id ? `<button class="btn fantasma" data-act="borrar-doc">${ic('basura')}Eliminar</button>` : ''}<button class="btn" data-act="guardar-doc">${ic('guardar')}Guardar</button></div></div>
  <div class="editor">
    <div>
      <div class="card"><h3>Cliente</h3>
        <div class="fila" style="flex-wrap:nowrap"><select data-d="clienteId"><option value="">Elegí un cliente</option>${S.clientes.slice().sort((a, b) => a.nombre.localeCompare(b.nombre)).map(c => `<option value="${c.id}" ${c.id === o.clienteId ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('')}</select>
          <button class="btn sec peq" data-act="cliente-rapido">${ic('mas2')}Nuevo</button></div>
        ${cli ? `<p class="small muted" style="margin:8px 0 0">${[cli.whatsapp && 'WhatsApp ' + esc(cli.whatsapp), esc(cli.instagram || ''), esc(cli.ciudad || '')].filter(Boolean).join(' · ')}${cli.notas ? `<br><i>${esc(cli.notas)}</i>` : ''}</p>` : ''}
      </div>
      <div class="card"><h3>Datos</h3><div class="grid g3">
        <label class="campo">Fecha<input type="date" data-d="fecha" value="${esc(o.fecha)}"></label>
        <label class="campo">Canal<select data-d="canal">${S.aj.canales.map(c => `<option value="${esc(c.id)}" ${c.id === o.canal ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('')}</select></label>
        ${esPre ? `
          <label class="campo">Estado<select data-d="estado">${Object.entries(ESTADOS_PRE).map(([k, e]) => `<option value="${k}" ${k === o.estado ? 'selected' : ''}>${e.t}</option>`).join('')}</select></label>
          <label class="campo">Válido por${num('data-d="validezDias"', o.validezDias, 'días')}</label>
          <label class="campo">Plazo de entrega${num('data-d="plazoDias"', o.plazoDias, 'días')}</label>
          <label class="campo">Seña${num('data-d="senia"', o.senia, '%')}</label>`
        : `
          <label class="campo">Estado<select data-d="estado">${[...ESTADOS_PED, { k: 'cancelado', t: 'Cancelado' }].map(e => `<option value="${e.k}" ${e.k === o.estado ? 'selected' : ''}>${e.t}</option>`).join('')}</select></label>
          <label class="campo">Fecha de entrega<input type="date" data-d="entrega" value="${esc(o.entrega || '')}"></label>
          <label class="campo">Se encarga<select data-d="responsable"><option value="">Sin asignar</option>${db.listaPerfiles().map(u => `<option value="${u.id}" ${u.id === o.responsable ? 'selected' : ''}>${esc(u.nombre)}</option>`).join('')}</select></label>`}
      </div></div>
      <div class="card"><div class="fila entre" style="margin-bottom:10px"><h3 style="margin:0">Ítems</h3>
        <div class="fila"><select id="agregar-prod" aria-label="Agregar producto guardado" style="width:auto;max-width:230px"><option value="">+ Producto guardado</option>${S.productos.map(p => `<option value="${p.id}">${esc(p.nombre)} · ${p.variantes.length > 1 ? 'desde ' : ''}${plata(precioProducto(p, o.canal))}${stockProd(p) > 0 ? ` · ${stockProd(p)} listas` : ''}</option>`).join('')}</select>
        <button class="btn sec peq" data-act="item-libre">${ic('mas2')}Ítem libre</button></div></div>
        <div id="items">${itemsHTML(o)}</div>
        <div class="grid g2" style="margin-top:14px">
          <label class="campo">Descuento${num('data-d="descuento"', o.descuento, '%')}</label>
          <label class="campo">Envío${num('data-d="envio"', o.envio, '$')}</label>
        </div>
        <div class="totales" id="totales"></div>
      </div>
      ${!esPre ? `<div class="card"><div class="fila entre" style="margin-bottom:10px"><h3 style="margin:0">Pagos</h3><button class="btn sec peq" data-act="registrar-pago" ${o.id ? '' : 'disabled title="Guardá el pedido primero"'}>${ic('mas2')}Registrar pago</button></div>
        ${(o.pagos || []).length ? `<table class="tabla">${o.pagos.map(pg => `<tr><td class="small">${fecha(pg.fecha)}</td><td>${esc(pg.nota || '')} <span class="small muted">${esc(pg.medio)}</span></td><td class="d num">${plata(pg.monto)}</td><td class="d"><button class="icono-btn" data-act="borrar-pago" data-id="${esc(pg.id)}" aria-label="Quitar pago">${ic('x')}</button></td></tr>`).join('')}</table>` : '<p class="small muted" style="margin:0">Todavía no hay pagos registrados.</p>'}
        <hr class="sep"><div class="fila entre"><div><b>Filamento e insumos</b><div class="small muted">${o.stockDescontado ? 'Ya se descontó del stock.' : consumoPedido(o).length ? 'Filamento e insumos según los productos guardados.' : 'Ningún ítem está vinculado a un producto guardado.'}</div></div>
          ${!o.stockDescontado && consumoPedido(o).length ? `<button class="btn sec peq" data-act="descontar-pedido" ${o.id ? '' : 'disabled'}>${ic('menos')}Descontar</button>` : o.stockDescontado ? '<span class="chip ok">Descontado</span>' : ''}</div>
      </div>` : ''}
      <div class="card"><h3>Notas</h3>
        ${esPre ? `<label class="campo">Condiciones (salen en el presupuesto)<textarea data-d="condiciones" rows="3">${esc(o.condiciones || '')}</textarea></label>` : ''}
        <label class="campo" style="margin-top:10px">${esPre ? 'Aclaraciones para el cliente' : 'Notas internas'}<textarea data-d="notas" rows="2">${esc(o.notas || '')}</textarea></label>
      </div>
    </div>
    <div class="lateral">
      ${esPre ? accionesPre(o) : accionesPed(o)}
      <div class="card"><div class="fila entre" style="margin-bottom:10px"><h3 style="margin:0">${esPre ? 'Vista previa' : 'Comprobante'}</h3><span class="small muted">A4</span></div>
        <div class="doc-marco" id="doc-marco"><div class="doc-escala" id="doc-escala"></div></div>
        <div class="fila" style="margin-top:12px">
          <button class="btn peq" data-act="exportar-pdf">${ic('descargar')}PDF</button>
          <button class="btn peq sec" data-act="exportar-img">${ic('imagen')}Imagen</button>
          ${cli?.whatsapp ? `<button class="btn peq sec" data-act="whatsapp">${ic('wa')}WhatsApp</button>` : ''}
        </div>
        <p class="small muted" style="margin:8px 0 0">En el celular, “Imagen” abre el menú para compartir directo a WhatsApp.</p>
      </div>
    </div>
  </div>`;
}

function accionesPre(o) {
  const t = totales(o);
  return `<div class="card resumen-doc">
    <div class="small muted">Total</div><div class="grande num" id="res-total">${plata(t.total)}</div>
    <div class="small muted" id="res-senia">Seña ${o.senia}%: <b>${plata(t.senia)}</b></div>
    <div class="stack" style="margin-top:14px">
      ${o.pedidoId ? `<a class="btn sec" href="#/pedido/${o.pedidoId}" style="justify-content:center">Ver el pedido</a>`
      : `<button class="btn naranja" data-act="aceptar-pre" style="justify-content:center" ${o.items?.length ? '' : 'disabled'}>${ic('check')}Aceptado: crear pedido</button>`}
    </div></div>`;
}

function accionesPed(o) {
  const t = totales(o); const i = ESTADOS_PED.findIndex(e => e.k === o.estado);
  return `<div class="card resumen-doc">
    <div class="pasos">${ESTADOS_PED.map((e, x) => `<span class="${x <= i ? 'on' : ''}" title="${e.t}"></span>`).join('')}</div>
    <div class="small muted" style="margin-top:10px">${o.estado === 'cancelado' ? 'Cancelado' : ESTADOS_PED[i]?.t}</div>
    <div class="fila entre" style="margin-top:10px"><div><div class="small muted">Total</div><div class="grande num" id="res-total">${plata(t.total)}</div></div>
      <div style="text-align:right"><div class="small muted">Saldo</div><div class="num" id="res-saldo" style="font-weight:700;font-size:20px;color:${t.saldo > 0.5 ? '#e0482b' : 'var(--ok)'}">${t.saldo > 0.5 ? plata(t.saldo) : 'Pagado'}</div></div></div>
    ${o.id && i >= 0 && i < ESTADOS_PED.length - 1 ? `<button class="btn" style="width:100%;justify-content:center;margin-top:14px" data-act="avanzar" data-id="${o.id}">Pasar a ${ESTADOS_PED[i + 1].t} ${ic('flecha')}</button>` : ''}
    ${o.presupuestoId ? `<p class="small" style="margin:10px 0 0"><a href="#/presupuesto/${o.presupuestoId}">Ver presupuesto de origen</a></p>` : ''}
  </div>`;
}

function itemsHTML(o) {
  if (!o.items.length) return `<div class="vacio" style="padding:18px">${cara('carita-rayada').replace('class="cara', 'style="width:60px;height:60px" class="cara')}<p class="small">Agregá un producto guardado o un ítem libre.</p></div>`;
  return `<div class="items-cab small muted"><span>Descripción</span><span>Cant.</span><span>Precio unit.</span><span class="d">Subtotal</span><span></span></div>` +
    o.items.map((it, i) => `<div class="item">
      <div><input type="text" data-it="${i}" data-k="descripcion" value="${esc(it.descripcion)}" placeholder="Descripción" aria-label="Descripción">
        <input type="text" class="detalle" data-it="${i}" data-k="detalle" value="${esc(it.detalle || '')}" placeholder="Color, medida, variante…" aria-label="Detalle">
        ${S.doc?.tipo === 'pedido' && it.productoId && S.productos.some(p => p.id === it.productoId) ? `<label class="fila small de-stock"><input type="checkbox" data-it="${i}" data-k="deStock" ${it.deStock ? 'checked' : ''}>Sale del stock de piezas listas</label>` : ''}</div>
      <input type="number" min="1" step="1" data-it="${i}" data-k="cantidad" value="${esc(it.cantidad)}" aria-label="Cantidad">
      <div class="prefijo"><span>$</span><input type="number" min="0" step="any" data-it="${i}" data-k="precio" value="${esc(it.precio)}" aria-label="Precio unitario"></div>
      <span class="d num sub" data-sub="${i}">${plata((+it.cantidad || 0) * (+it.precio || 0))}</span>
      <button class="icono-btn" data-act="quitar-item" data-i="${i}" aria-label="Quitar">${ic('x')}</button></div>`).join('');
}

function pintarDoc() {
  const o = S.doc?.obj; if (!o) return;
  const t = totales(o); const esPre = S.doc.tipo === 'presupuesto';
  const el = $('#totales');
  if (el) el.innerHTML = `<div class="fila entre"><span class="muted">Subtotal</span><span class="num">${plata(t.sub)}</span></div>
    ${t.desc ? `<div class="fila entre"><span class="muted">Descuento ${o.descuento}%</span><span class="num">−${plata(t.desc)}</span></div>` : ''}
    ${+o.envio ? `<div class="fila entre"><span class="muted">Envío</span><span class="num">${plata(o.envio)}</span></div>` : ''}
    <div class="fila entre total-l"><b>Total</b><b class="num">${plata(t.total)}</b></div>`;
  $$('[data-sub]').forEach(s => { const it = o.items[+s.dataset.sub]; if (it) s.textContent = plata((+it.cantidad || 0) * (+it.precio || 0)); });
  if ($('#res-total')) $('#res-total').textContent = plata(t.total);
  if ($('#res-senia')) $('#res-senia').innerHTML = `Seña ${esc(o.senia)}%: <b>${plata(t.senia)}</b>`;
  const esc2 = $('#doc-escala'), marco = $('#doc-marco');
  if (esc2) {
    esc2.innerHTML = docHTML(S.doc.tipo, o, 'a4');
    const k = marco.clientWidth / 794;
    esc2.style.transform = `scale(${k})`;
    marco.style.height = esc2.firstElementChild.offsetHeight * k + 'px';
  }
}

function marcarDocSucio() {
  if (!S.doc.sucio) { S.doc.sucio = true; const e = $('#doc-estado'); if (e) e.innerHTML = '<span class="chip naranja">Sin guardar</span>'; }
  pintarDoc();
}

async function guardarDoc(silencioso) {
  const { tipo, obj } = S.doc; const t = tipo === 'presupuesto' ? 'presupuestos' : 'pedidos';
  if (!obj.items.length && !silencioso) { toast('Agregá al menos un ítem', 'alerta'); return null; }
  const antes = tipo === 'pedido' ? S.pedidos.find(x => x.id === obj.id) : null;
  const g = await db.guardar(t, obj);
  const lista = S[t]; const i = lista.findIndex(x => x.id === g.id); i >= 0 ? (lista[i] = g) : lista.push(g);
  if (tipo === 'pedido') await sincronizarReservas(antes, g);
  const eraNuevo = !obj.id;
  S.doc = { tipo, obj: structuredClone(g), sucio: false };
  if (!silencioso) toast(tipo === 'presupuesto' ? 'Presupuesto guardado' : 'Pedido guardado', 'guardado');
  if (eraNuevo) { history.replaceState(null, '', `#/${tipo}/${g.id}`); }
  render();
  return g;
}

async function aceptarPresupuesto() {
  let pre = S.doc.sucio || !S.doc.obj.id ? await guardarDoc(true) : S.doc.obj;
  if (!pre) return;
  const n = S.aj.negocio;
  const ped = { ...nuevoDoc('pedido'), clienteId: pre.clienteId, canal: pre.canal, items: structuredClone(pre.items), descuento: pre.descuento, envio: pre.envio,
    entrega: sumarDias(hoyISO(), pre.plazoDias ?? n.plazoDias), presupuestoId: pre.id, notas: pre.notas || '' };
  const gp = await db.guardar('pedidos', ped); S.pedidos.push(gp);
  const gpre = await db.guardar('presupuestos', { ...pre, estado: 'aceptado', pedidoId: gp.id });
  S.presupuestos[S.presupuestos.findIndex(x => x.id === gpre.id)] = gpre;
  toast(`Se creó el pedido ${numPed(gp.numero)}`, 'guardado');
  S.doc = { tipo: 'pedido', obj: structuredClone(gp), sucio: false };
  location.hash = `#/pedido/${gp.id}`;
  setTimeout(() => registrarPago(gp, false, totales(pre).senia || undefined), 350);
}

// ── Documento con la marca (A4 / imagen) ───────────────
const svgFijo = (n, { base = '#121212', c1 = '#84affb', c2 = '#0259dd' } = {}) =>
  (BRAND[n] || '').replace('<svg ', `<svg fill="${base}" `).replaceAll('class="c1"', `fill="${c1}"`).replaceAll('class="c2"', `fill="${c2}"`).replaceAll('class="f"', '');

function docHTML(tipo, o, formato) {
  const t = totales(o); const n = S.aj.negocio; const cli = cliente(o.clienteId) || {};
  const esPre = tipo === 'presupuesto';
  const contacto = [n.whatsapp && `WhatsApp ${esc(n.whatsapp)}`, n.instagram && esc(n.instagram), n.email && esc(n.email), n.ciudad && esc(n.ciudad)].filter(Boolean);
  return `<div class="doc ${formato}">
    <header class="doc-cab">${trama({ ancho: 794, alto: 170, densidad: 1.6, color: '#84affb', opacidad: .45, semilla: (o.numero || 1) * 7919 })}
      <div class="doc-logo">${svgFijo('logotipo', { base: '#ffffff' })}</div>
      <div class="doc-tit"><div class="doc-tipo">${esPre ? 'Presupuesto' : 'Orden de pedido'}</div><div>${esPre ? numPre(o.numero) : numPed(o.numero)} · ${fechaLarga(o.fecha)}</div></div>
    </header>
    <section class="doc-datos">
      <div><span>Para</span><b>${esc(cli.nombre || '—')}</b>${[cli.whatsapp, cli.instagram, cli.ciudad].filter(Boolean).map(esc).join(' · ')}</div>
      ${esPre ? `<div><span>Válido hasta</span><b>${fechaLarga(sumarDias(o.fecha, o.validezDias))}</b>Entrega estimada: ${esc(o.plazoDias)} días desde la seña</div>`
        : `<div><span>Entrega</span><b>${o.entrega ? fechaLarga(o.entrega) : 'A confirmar'}</b>Estado: ${esc(ESTADOS_PED.find(e => e.k === o.estado)?.t || 'Cancelado')}</div>`}
    </section>
    <table class="doc-items"><thead><tr><th>Cant.</th><th>Descripción</th><th class="d">Precio unit.</th><th class="d">Subtotal</th></tr></thead><tbody>
      ${(o.items || []).map(i => `<tr><td class="c">${esc(i.cantidad)}</td><td><b>${esc(i.descripcion)}</b>${i.detalle ? `<small>${esc(i.detalle)}</small>` : ''}</td><td class="d">${plata(i.precio)}</td><td class="d">${plata((+i.cantidad || 0) * (+i.precio || 0))}</td></tr>`).join('') || '<tr><td colspan="4" class="c">Sin ítems</td></tr>'}
    </tbody></table>
    <section class="doc-pie">
      <div class="doc-pago">
        ${n.alias ? `<span>Cómo pagar</span><b>Transferencia al alias ${esc(n.alias)}</b>` : ''}
        ${o.notas && esPre ? `<span>Aclaraciones</span><p>${esc(o.notas)}</p>` : ''}
        ${!esPre && (o.pagos || []).length ? `<span>Pagos</span>${o.pagos.map(p => `<p>${fecha(p.fecha)} · ${esc(p.nota || '')} (${esc(p.medio)}): ${plata(p.monto)}</p>`).join('')}` : ''}
      </div>
      <div class="doc-totales">
        <div><span>Subtotal</span><span>${plata(t.sub)}</span></div>
        ${t.desc ? `<div><span>Descuento ${esc(o.descuento)}%</span><span>−${plata(t.desc)}</span></div>` : ''}
        ${+o.envio ? `<div><span>Envío</span><span>${plata(o.envio)}</span></div>` : ''}
        <div class="doc-total"><span>Total</span><span>${plata(t.total)}</span></div>
        ${esPre && +o.senia ? `<div class="doc-senia"><span>Seña para confirmar (${esc(o.senia)}%)</span><span>${plata(t.senia)}</span></div>` : ''}
        ${!esPre ? `<div class="doc-senia"><span>${t.saldo > 0.5 ? 'Saldo pendiente' : 'Pagado'}</span><span>${t.saldo > 0.5 ? plata(t.saldo) : '✓'}</span></div>` : ''}
      </div>
    </section>
    ${esPre && o.condiciones ? `<p class="doc-cond">${esc(o.condiciones)}</p>` : ''}
    <footer class="doc-fin">
      <div class="doc-cara">${svgFijo('carita-feliz', { base: '#0259dd' })}</div>
      <div><b>Gracias por confiar en ChéVere</b><div>Tu servicio de impresión 3D</div></div>
      <div class="doc-contacto">${contacto.join('<br>')}</div>
    </footer>
  </div>`;
}

// Carga perezosa de las librerías de exportación (están en /lib)
const cargarScript = src => new Promise((ok, mal) => { if (document.querySelector(`script[src="${src}"]`)) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => mal(new Error('No se pudo cargar ' + src)); document.head.append(s); });

async function renderizarDoc(formato) {
  await cargarScript('lib/html2canvas.min.js');
  await document.fonts?.ready;
  const tmp = document.createElement('div');
  tmp.className = 'doc-render';
  tmp.innerHTML = docHTML(S.doc.tipo, S.doc.obj, formato);
  document.body.append(tmp);
  try {
    return await window.html2canvas(tmp.firstElementChild, { scale: formato === 'a4' ? 2.5 : 1.36, backgroundColor: '#ffffff', useCORS: true, logging: false });
  } finally { tmp.remove(); }
}

const nombreArchivo = ext => {
  const o = S.doc.obj; const cli = (nombreCli(o.clienteId) || '').normalize('NFD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-');
  return `ChéVere ${S.doc.tipo === 'presupuesto' ? numPre(o.numero) : 'Pedido ' + String(o.numero).padStart(4, '0')} ${cli}.${ext}`.replace(/[#]/g, '');
};

function bajar(blob, nombre) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

async function exportarPDF() {
  if (S.doc.sucio && S.doc.obj.items.length) await guardarDoc(true);
  toast('Armando el PDF…', 'pendiente');
  await cargarScript('lib/jspdf.umd.min.js');
  const cv = await renderizarDoc('a4');
  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
  const pagH = Math.round(cv.width * 297 / 210);
  for (let y = 0, p = 0; y < cv.height - 4; y += pagH, p++) {
    const c = document.createElement('canvas'); c.width = cv.width; c.height = Math.min(pagH, cv.height - y);
    c.getContext('2d').drawImage(cv, 0, -y);
    if (p) pdf.addPage();
    pdf.addImage(c.toDataURL('image/jpeg', .92), 'JPEG', 0, 0, 210, c.height * 210 / cv.width);
  }
  bajar(pdf.output('blob'), nombreArchivo('pdf'));
  if (S.doc.tipo === 'presupuesto' && S.doc.obj.estado === 'borrador') marcarEnviado();
}

async function exportarImagen() {
  if (S.doc.sucio && S.doc.obj.items.length) await guardarDoc(true);
  toast('Armando la imagen…', 'pendiente');
  const cv = await renderizarDoc('img');
  const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
  const archivo = new File([blob], nombreArchivo('png'), { type: 'image/png' });
  if (navigator.canShare?.({ files: [archivo] }) && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ files: [archivo], title: archivo.name }); } catch (e) { if (e.name !== 'AbortError') bajar(blob, archivo.name); }
  } else bajar(blob, archivo.name);
  if (S.doc.tipo === 'presupuesto' && S.doc.obj.estado === 'borrador') marcarEnviado();
}

async function marcarEnviado() {
  S.doc.obj.estado = 'enviado'; await guardarDoc(true); toast('Marcado como enviado');
}

function mensajeWa() {
  const o = S.doc.obj; const t = totales(o); const cli = cliente(o.clienteId) || {};
  const nombre = (cli.nombre || '').split(' ')[0];
  const items = o.items.map(i => `• ${i.cantidad} × ${i.descripcion}${i.detalle ? ` (${i.detalle})` : ''}: ${plata(i.cantidad * i.precio)}`).join('\n');
  if (S.doc.tipo === 'presupuesto') return `¡Hola${nombre ? ' ' + nombre : ''}! Te paso el presupuesto ${numPre(o.numero)} de ChéVere:\n\n${items}${+o.envio ? `\n• Envío: ${plata(o.envio)}` : ''}${t.desc ? `\n• Descuento ${o.descuento}%: −${plata(t.desc)}` : ''}\n\n*Total: ${plata(t.total)}*${+o.senia ? `\nSeña para confirmar: ${plata(t.senia)}` : ''}${S.aj.negocio.alias ? `\nAlias: ${S.aj.negocio.alias}` : ''}\n\nVálido hasta el ${fechaLarga(sumarDias(o.fecha, o.validezDias))}. ¡Cualquier duda, avisame!`;
  const listo = ['listo', 'entregado'].includes(o.estado);
  return `¡Hola${nombre ? ' ' + nombre : ''}! ${listo ? `Tu pedido ${numPed(o.numero)} ya está listo 🙌` : `Te escribo por tu pedido ${numPed(o.numero)}.`}\n\n${items}\n\nTotal: ${plata(t.total)}${t.saldo > 0.5 ? `\nSaldo a pagar: ${plata(t.saldo)}` : '\nYa está todo pago, ¡gracias!'}`;
}

// ═══ Calendario de entregas ═══════════════════════════════════════════
const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const mesTxt = ym => { const [y, m] = ym.split('-').map(Number); const t = new Date(y, m - 1, 1).toLocaleDateString(CONFIG.LOCALE, { month: 'long', year: 'numeric' }); return t[0].toUpperCase() + t.slice(1); };
const mesMas = (ym, n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const ymHoy = () => hoyISO().slice(0, 7);

function vistaPedidos() {
  const v = rutaParam() === 'calendario' ? 'calendario' : 'tablero';
  return `<div class="tabs"><button data-act="vista-ped" data-v="tablero" class="${v === 'tablero' ? 'on' : ''}">Tablero</button><button data-act="vista-ped" data-v="calendario" class="${v === 'calendario' ? 'on' : ''}">Calendario</button></div>`;
}

function vCalendario() {
  const ym = S.mesCal || ymHoy();
  const [y, m] = ym.split('-').map(Number);
  const primero = new Date(y, m - 1, 1);
  const offset = (primero.getDay() + 6) % 7;                 // lunes primero
  const diasMes = new Date(y, m, 0).getDate();
  const celdas = Math.ceil((offset + diasMes) / 7) * 7;
  const hoy = hoyISO();
  const porDia = {};
  S.pedidos.filter(p => p.entrega && p.estado !== 'cancelado').forEach(p => (porDia[p.entrega] ||= []).push(p));
  const sinFecha = activos().filter(p => !p.entrega);
  const chip = p => {
    const atr = p.estado !== 'entregado' && diasHasta(p.entrega) < 0;
    return `<div class="ev ${p.estado} ${atr ? 'atrasado' : ''}" role="link" tabindex="0" data-act="abrir-pedido" data-id="${p.id}" ${p.estado === 'entregado' ? '' : `draggable="true" data-ped="${p.id}"`} title="${esc(nombreCli(p.clienteId))} · ${esc(ESTADOS_PED.find(e => e.k === p.estado)?.t || '')}">
      <b>${numPed(p.numero)}</b> ${esc(nombreCli(p.clienteId).split(' ')[0])}</div>`;
  };
  let grid = '';
  for (let i = 0; i < celdas; i++) {
    const n = i - offset + 1;
    if (n < 1 || n > diasMes) { grid += '<div class="dia fuera"></div>'; continue; }
    const iso = `${ym}-${String(n).padStart(2, '0')}`;
    const ps = (porDia[iso] || []).sort((a, b) => a.numero - b.numero);
    grid += `<div class="dia ${iso === hoy ? 'hoy' : ''} ${iso < hoy ? 'pasado' : ''}" data-fecha="${iso}"><span class="n">${n}</span>${ps.map(chip).join('')}</div>`;
  }
  // Agenda (para celular): solo días con entregas
  const agenda = Object.keys(porDia).filter(d => d.startsWith(ym)).sort().map(d => `
    <div class="agenda-dia ${d === hoy ? 'hoy' : ''}"><div class="agenda-f"><b>${new Date(d + 'T12:00').getDate()}</b><span>${DIAS[(new Date(d + 'T12:00').getDay() + 6) % 7]}</span></div>
      <div class="stack" style="flex:1">${porDia[d].map(p => `<a class="ped-mini" href="#/pedido/${p.id}"><span><b>${numPed(p.numero)}</b> · ${esc(nombreCli(p.clienteId))}<br><span class="small muted">${(p.items || []).map(i => `${i.cantidad} × ${esc(i.descripcion)}`).join(', ')}</span></span>${chipEstado(p)}</a>`).join('')}</div></div>`).join('');
  return `<div class="card cal">
    <div class="fila entre" style="margin-bottom:12px">
      <div class="fila"><button class="icono-btn" data-act="mes-cal" data-n="-1" aria-label="Mes anterior">${ic('flecha').replace('<svg', '<svg style="transform:scaleX(-1)"')}</button>
        <h2 style="min-width:210px;text-align:center">${mesTxt(ym)}</h2>
        <button class="icono-btn" data-act="mes-cal" data-n="1" aria-label="Mes siguiente">${ic('flecha')}</button></div>
      <div class="fila small muted">${ym !== ymHoy() ? `<button class="btn peq sec" data-act="mes-cal" data-n="0">Hoy</button>` : ''}<span class="desk">Arrastrá un pedido a otro día para cambiar la entrega.</span></div>
    </div>
    <div class="cal-grid">${DIAS.map(d => `<div class="cab">${d}</div>`).join('')}${grid}</div>
    <div class="agenda">${agenda || `<div class="vacio" style="padding:24px">${cara('carita-feliz').replace('class="cara', 'style="width:64px;height:64px" class="cara')}<p>No hay entregas este mes.</p></div>`}</div>
    <div class="leyenda-cal small">${ESTADOS_PED.map(e => `<span><i class="ev ${e.k}"></i>${e.t}</span>`).join('')}<span><i class="ev atrasado"></i>Atrasado</span></div>
  </div>
  ${sinFecha.length ? `<div class="card" style="margin-top:16px"><h3>Sin fecha de entrega</h3><div class="fila">${sinFecha.map(p => `<div class="ev ${p.estado}" role="link" tabindex="0" data-act="abrir-pedido" data-id="${p.id}" draggable="true" data-ped="${p.id}"><b>${numPed(p.numero)}</b> ${esc(nombreCli(p.clienteId))}</div>`).join('')}</div><p class="small muted" style="margin:8px 0 0">Arrastralos a un día del calendario.</p></div>` : ''}`;
}
const chipEstado = p => { const e = ESTADOS_PED.find(x => x.k === p.estado); const atr = p.estado !== 'entregado' && p.entrega && diasHasta(p.entrega) < 0; return `<span class="chip ${atr ? 'naranja' : e?.c || 'gris'}">${atr ? 'Atrasado' : e?.t || 'Cancelado'}</span>`; };

async function reprogramar(id, fecha) {
  const p = S.pedidos.find(x => x.id === id); if (!p || p.entrega === fecha) return;
  const g = await db.guardar('pedidos', { ...p, entrega: fecha });
  S.pedidos[S.pedidos.findIndex(x => x.id === id)] = g;
  toast(`${numPed(g.numero)} → entrega el ${fechaLarga(fecha)}`); render();
}

// ═══ ETAPA 3 · Finanzas ═══════════════════════════════════════════════
const CAT_GASTO = ['Filamento', 'Repuestos', 'Packaging', 'Envíos', 'Insumos', 'Comisiones', 'Publicidad', 'Herramientas y equipos', 'Servicios (luz, internet)', 'Otros'];
const CAT_INGRESO = ['Venta sin pedido', 'Modelos digitales (Cults3D)', 'Otros'];
const COL_CAT = ['#0259dd', '#ff6648', '#84affb', '#ffb3a3', '#5f5f66', '#1d8a5c', '#b07cf0', '#f2b33d', '#9b9ba3', '#c9c9cf'];

// Todos los movimientos: los pagos de pedidos + los cargados a mano
function movimientos() {
  const dePedidos = S.pedidos.filter(p => p.estado !== 'cancelado').flatMap(p => (p.pagos || []).map(pg => ({
    id: 'pg-' + p.id + pg.id, auto: true, pedidoId: p.id, tipo: 'ingreso', fecha: pg.fecha, monto: +pg.monto || 0, medio: pg.medio,
    categoria: 'Ventas', descripcion: `${numPed(p.numero)} · ${nombreCli(p.clienteId)} · ${pg.nota || 'Pago'}`, canal: p.canal })));
  return [...dePedidos, ...S.movimientos.map(m => ({ ...m, monto: +m.monto || 0 }))].sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
}

function rango(per) {           // per: 'YYYY-MM' o 'YYYY'
  if (per.length === 4) return [`${per}-01-01`, `${per}-12-31`];
  const [y, m] = per.split('-').map(Number);
  return [`${per}-01`, `${per}-${String(new Date(y, m, 0).getDate()).padStart(2, '0')}`];
}
const enRango = (f, [a, b]) => f >= a && f <= b;
const sumaPor = (lista, k) => lista.reduce((o, x) => (o[x[k] || 'Otros'] = (o[x[k] || 'Otros'] || 0) + x.monto, o), {});

function barras(obj, colores, total) {
  const ent = Object.entries(obj).sort((a, b) => b[1] - a[1]);
  const max = Math.max(...ent.map(e => e[1]), 1);
  return ent.length ? `<div class="barras">${ent.map(([k, v], i) => `<div class="b-fila"><span class="b-k">${esc(k)}</span><span class="b-barra"><i style="width:${v / max * 100}%;background:${Array.isArray(colores) ? colores[i % colores.length] : colores}"></i></span><span class="b-v num">${plata(v)}${total ? `<small>${Math.round(v / total * 100)}%</small>` : ''}</span></div>`).join('')}</div>` : '<p class="muted small">Sin datos en este período.</p>';
}

function vFinanzas() {
  const modo = S.modoFin || 'mes';
  const per = modo === 'mes' ? (S.mesFin || ymHoy()) : (S.anioFin || hoyISO().slice(0, 4));
  const r = rango(per);
  const todos = movimientos();
  const mov = todos.filter(x => enRango(x.fecha, r));
  const ing = mov.filter(x => x.tipo === 'ingreso'), gas = mov.filter(x => x.tipo === 'gasto');
  const tIng = ing.reduce((a, x) => a + x.monto, 0), tGas = gas.reduce((a, x) => a + x.monto, 0), res = tIng - tGas;
  const porCobrar = S.pedidos.filter(p => p.estado !== 'cancelado').reduce((a, p) => a + Math.max(0, totales(p).saldo), 0);
  const n = modo === 'mes' ? 6 : 12;
  const base = modo === 'mes' ? per : `${per}-12`;
  const meses = Array.from({ length: n }, (_, i) => mesMas(base, i - n + 1));
  const serie = meses.map(ym => { const rr = rango(ym); const ms = todos.filter(x => enRango(x.fecha, rr)); return { ym, i: ms.filter(x => x.tipo === 'ingreso').reduce((a, x) => a + x.monto, 0), g: ms.filter(x => x.tipo === 'gasto').reduce((a, x) => a + x.monto, 0) }; });
  const maxS = Math.max(...serie.flatMap(s => [s.i, s.g]), 1);
  const filtro = S.filtroMov || 'todos';
  const lista = mov.filter(x => filtro === 'todos' || x.tipo === filtro);
  const etiqueta = modo === 'mes' ? mesTxt(per) : per;
  return `<div class="cabecera"><div><h1>Finanzas</h1><p class="muted">Los cobros de pedidos entran solos. Los gastos y otros ingresos se cargan acá.</p></div>
    <div class="fila"><button class="btn sec" data-act="nuevo-mov" data-tipo="ingreso">${ic('mas2')}Ingreso</button><button class="btn" data-act="nuevo-mov" data-tipo="gasto">${ic('mas2')}Gasto</button></div></div>
  <div class="fila entre" style="margin-bottom:16px">
    <div class="fila"><button class="icono-btn" data-act="per-fin" data-n="-1" aria-label="Anterior">${ic('flecha').replace('<svg', '<svg style="transform:scaleX(-1)"')}</button>
      <h2 style="min-width:200px;text-align:center">${etiqueta}</h2><button class="icono-btn" data-act="per-fin" data-n="1" aria-label="Siguiente">${ic('flecha')}</button></div>
    <div class="tabs"><button data-act="modo-fin" data-v="mes" class="${modo === 'mes' ? 'on' : ''}">Mes</button><button data-act="modo-fin" data-v="anio" class="${modo === 'anio' ? 'on' : ''}">Año</button></div>
  </div>
  ${res < 0 && tGas > 0 ? `<div class="aviso" style="margin-bottom:16px">${cara('carita-triste')}<div><b>Este período cerró en negativo</b><p class="small">Gastaste ${plata(-res)} más de lo que cobraste. Puede ser normal si compraste mucho filamento de golpe.</p></div></div>` : ''}
  <div class="grid g4 mini">
    <div class="card stat"><span class="v num">${plata(tIng)}</span><span class="l">Cobrado</span></div>
    <div class="card stat alerta"><span class="v num">${plata(tGas)}</span><span class="l">Gastado</span></div>
    <div class="card stat"><span class="v num" style="color:${res >= 0 ? 'var(--ok)' : '#c2381e'}">${plata(res)}</span><span class="l">Resultado${tIng ? ` · ${Math.round(res / tIng * 100)}% de margen` : ''}</span></div>
    <div class="card stat"><span class="v num">${plata(porCobrar)}</span><span class="l">Por cobrar (todos los pedidos)</span></div>
  </div>
  <div class="card" style="margin-top:16px"><div class="fila entre"><h3 style="margin:0">Últimos ${n} meses</h3><div class="leyenda-cal small" style="margin:0"><span><i style="background:var(--azul)"></i>Cobrado</span><span><i style="background:var(--naranja)"></i>Gastado</span></div></div>
    <div class="columnas">${serie.map(s => `<div class="col-mes ${s.ym === per ? 'actual' : ''}" title="${mesTxt(s.ym)}: cobrado ${plata(s.i)}, gastado ${plata(s.g)}">
      <div class="par"><i style="height:${s.i / maxS * 100}%;background:var(--azul)"></i><i style="height:${s.g / maxS * 100}%;background:var(--naranja)"></i></div>
      <span class="small num" style="color:${s.i - s.g >= 0 ? 'var(--ok)' : '#c2381e'}">${plata(s.i - s.g)}</span><span class="small muted">${mesTxt(s.ym).slice(0, 3)}</span></div>`).join('')}</div></div>
  <div class="grid g2" style="margin-top:16px">
    <div class="card"><h3>Gastos por categoría</h3>${barras(sumaPor(gas, 'categoria'), COL_CAT, tGas)}</div>
    <div class="card"><h3>Cobros por medio de pago</h3>${barras(sumaPor(ing, 'medio'), ['#0259dd', '#84affb', '#1d8a5c', '#9b9ba3'], tIng)}</div>
  </div>
  <div class="card" style="margin-top:16px"><div class="fila entre" style="margin-bottom:10px"><h3 style="margin:0">Movimientos · ${etiqueta}</h3>
    <div class="tabs">${[['todos', 'Todos'], ['ingreso', 'Ingresos'], ['gasto', 'Gastos']].map(([k, t]) => `<button data-act="filtro-mov" data-v="${k}" class="${filtro === k ? 'on' : ''}">${t}</button>`).join('')}</div></div>
    ${lista.length ? `<div class="scroll"><table class="tabla filas-click">${lista.map(x => `<tr ${x.auto ? `data-act="abrir-pedido" data-id="${x.pedidoId}"` : `data-act="editar-mov" data-id="${x.id}"`}>
      <td class="small muted" style="white-space:nowrap">${fecha(x.fecha)}</td>
      <td>${esc(x.descripcion || x.categoria)}<div class="small muted">${esc(x.categoria)}${x.medio ? ' · ' + esc(x.medio) : ''}${x.auto ? ' · automático' : ''}</div></td>
      <td class="d num" style="color:${x.tipo === 'ingreso' ? 'var(--ok)' : '#c2381e'};white-space:nowrap"><b>${x.tipo === 'ingreso' ? '+' : '−'}${plata(x.monto)}</b></td></tr>`).join('')}</table></div>`
    : `<div class="vacio" style="padding:20px">${cara('carita-rayada').replace('class="cara', 'style="width:64px;height:64px" class="cara')}<p>No hay movimientos en este período.</p></div>`}
  </div>`;
}

function formMov(m = {}, tipo) {
  tipo = m.tipo || tipo;
  const cats = tipo === 'gasto' ? CAT_GASTO : CAT_INGRESO;
  abrirModal(`<h2 style="margin-bottom:16px">${m.id ? 'Editar' : 'Nuevo'} ${tipo}</h2>
    <div class="grid g2">
      <label class="campo">Monto<div class="prefijo"><span>$</span><input name="monto" type="number" min="1" step="any" required value="${esc(m.monto ?? '')}"></div></label>
      <label class="campo">Fecha<input name="fecha" type="date" required value="${esc(m.fecha || hoyISO())}"></label>
      <label class="campo">Categoría<select name="categoria">${cats.map(c => `<option ${c === m.categoria ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
      <label class="campo">Medio<select name="medio">${MEDIOS.map(x => `<option ${x === m.medio ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <label class="campo" style="grid-column:1/-1">Descripción<input name="descripcion" type="text" value="${esc(m.descripcion || '')}" placeholder="${tipo === 'gasto' ? 'Ej.: 3 bobinas PLA Grilon3' : 'Ej.: venta en la feria del sábado'}"></label>
    </div>${pieModal('Guardar', m.id ? `<button class="btn fantasma" value="cancelar" data-borrar-mov formnovalidate style="margin-right:auto;color:#c2381e">Eliminar</button>` : '')}`, async fd => {
    const o = { ...m, ...Object.fromEntries(fd), tipo }; o.monto = +o.monto;
    const g = await db.guardar('movimientos', o);
    const i = S.movimientos.findIndex(x => x.id === g.id); i >= 0 ? (S.movimientos[i] = g) : S.movimientos.push(g);
    toast(m.id ? 'Movimiento actualizado' : `${tipo === 'gasto' ? 'Gasto' : 'Ingreso'} registrado`, 'guardado'); render();
  });
  $('[data-borrar-mov]', modal)?.addEventListener('click', async ev => {
    ev.preventDefault(); modal.close();
    await db.borrar('movimientos', m.id); S.movimientos = S.movimientos.filter(x => x.id !== m.id); toast('Movimiento eliminado'); render();
  });
}

// ═══ ETAPA 3 · Estadísticas ═══════════════════════════════════════════
function vEstadisticas() {
  const per = S.perEst || '90';
  const desde = per === 'todo' ? '0000' : sumarDias(hoyISO(), -(+per));
  const peds = S.pedidos.filter(p => p.estado !== 'cancelado' && (p.fecha || '') >= desde);
  const fact = peds.reduce((a, p) => a + totales(p).total, 0);
  const clis = new Set(peds.map(p => p.clienteId).filter(Boolean));
  const primeraCompra = {}; S.pedidos.filter(p => p.estado !== 'cancelado').forEach(p => { if (p.clienteId && (!primeraCompra[p.clienteId] || p.fecha < primeraCompra[p.clienteId])) primeraCompra[p.clienteId] = p.fecha; });
  const nuevos = [...clis].filter(c => primeraCompra[c] >= desde).length;
  const prods = {};
  peds.forEach(p => (p.items || []).forEach(i => { const k = i.productoId ? (S.productos.find(x => x.id === i.productoId)?.nombre || i.descripcion) : i.descripcion; const o = (prods[k] ||= { u: 0, $: 0 }); o.u += +i.cantidad || 0; o.$ += (+i.cantidad || 0) * (+i.precio || 0); }));
  const topProd = Object.entries(prods).sort((a, b) => b[1].$ - a[1].$).slice(0, 8);
  const maxP = Math.max(...topProd.map(x => x[1].$), 1);
  const porCanal = {}; peds.forEach(p => { const n = S.aj.canales.find(c => c.id === p.canal)?.nombre || 'Otro'; porCanal[n] = (porCanal[n] || 0) + totales(p).total; });
  const porCli = {}; peds.forEach(p => { if (!p.clienteId) return; porCli[nombreCli(p.clienteId)] = (porCli[nombreCli(p.clienteId)] || 0) + totales(p).total; });
  const topCli = Object.fromEntries(Object.entries(porCli).sort((a, b) => b[1] - a[1]).slice(0, 6));
  const pres = S.presupuestos.filter(p => (p.fecha || '') >= desde && p.estado !== 'borrador');
  const acept = pres.filter(p => p.estado === 'aceptado').length;
  const resp = pres.filter(p => ['aceptado', 'rechazado'].includes(p.estado)).length;
  const entregados = peds.filter(p => p.estado === 'entregado' && p.entregadoEn && p.entrega);
  const aTiempo = entregados.filter(p => p.entregadoEn <= p.entrega).length;
  const rent = S.productos.flatMap(p => p.variantes.map(vr => { const r = calcVar(vr); const v = r.canales[0]; return { n: nombreVar(p, vr), precio: v?.precio || 0, gan: v?.ganancia || 0, porHora: r.horas ? (v?.ganancia || 0) / (r.horas / r.unidades) : 0 }; })).sort((a, b) => b.porHora - a.porHora);
  const atrasadosAhora = activos().filter(p => p.entrega && diasHasta(p.entrega) < 0).length;
  return `<div class="cabecera"><div><h1>Estadísticas</h1><p class="muted">Cómo viene el negocio. Se calcula con los pedidos (sin los cancelados).</p></div>
    <div class="tabs">${[['30', '30 días'], ['90', '3 meses'], ['365', '12 meses'], ['todo', 'Todo']].map(([k, t]) => `<button data-act="per-est" data-v="${k}" class="${per === k ? 'on' : ''}">${t}</button>`).join('')}</div></div>
  ${peds.length ? `
  <div class="grid g4 mini">
    <div class="card stat"><span class="v num">${plata(fact)}</span><span class="l">Vendido · ${peds.length} pedidos</span></div>
    <div class="card stat"><span class="v num">${plata(fact / peds.length)}</span><span class="l">Ticket promedio</span></div>
    <div class="card stat"><span class="v num">${clis.size}</span><span class="l">Clientes · ${nuevos} nuevos</span></div>
    <div class="card stat"><span class="v num">${resp ? Math.round(acept / resp * 100) + '%' : '—'}</span><span class="l">Presupuestos aceptados${resp ? ` (${acept} de ${resp})` : ''}</span></div>
  </div>
  <div class="grid g2" style="margin-top:16px">
    <div class="card"><h3>Lo que más se vende</h3>
      <div class="barras">${topProd.map(([k, v], i) => `<div class="b-fila"><span class="b-k">${esc(k)}<small>${v.u} u.</small></span><span class="b-barra"><i style="width:${v.$ / maxP * 100}%;background:${i ? 'var(--celeste)' : 'var(--azul)'}"></i></span><span class="b-v num">${plata(v.$)}</span></div>`).join('')}</div></div>
    <div class="card"><h3>Ventas por canal</h3>${barras(porCanal, ['#0259dd', '#ff6648', '#84affb', '#1d8a5c'], fact)}
      <h3 style="margin-top:20px">Mejores clientes</h3>${barras(topCli, 'var(--celeste)')}</div>
  </div>` : `<div class="card vacio">${fondo({ ancho: 1000, alto: 420, densidad: .45, opacidad: .25 })}${cara('boquita-rayado', 'rayado')}<h2>Todavía no hay datos</h2><p>Cuando cargues pedidos en este período vas a ver acá qué se vende más, por qué canal y quiénes son tus mejores clientes.</p></div>`}
  <div class="grid g2" style="margin-top:16px">
    <div class="card"><h3>Productos que más rinden por hora de máquina</h3>
      ${rent.length ? `<div class="scroll"><table class="tabla"><thead><tr><th>Producto</th><th class="d">Precio</th><th class="d">Ganancia</th><th class="d">Por hora</th></tr></thead><tbody>${rent.slice(0, 8).map((x, i) => `<tr><td>${i === 0 ? '<span class="chip ok">Top</span> ' : ''}${esc(x.n)}</td><td class="d num">${plata(x.precio)}</td><td class="d num">${plata(x.gan)}</td><td class="d num"><b>${plata(x.porHora)}</b></td></tr>`).join('')}</tbody></table></div>
        <p class="small muted" style="margin:8px 0 0">Ganancia de venta directa dividida por las horas de impresión de cada pieza. Sirve para saber qué conviene imprimir cuando las máquinas están ocupadas.</p>` : '<p class="muted small">Guardá productos desde la calculadora para ver esto.</p>'}
    </div>
    <div class="card"><h3>Entregas</h3>
      ${entregados.length ? `<div class="stat"><span class="v num">${Math.round(aTiempo / entregados.length * 100)}%</span><span class="l">Entregados a tiempo (${aTiempo} de ${entregados.length})</span></div>` : '<p class="muted small">Se mide desde ahora: cada pedido que marques como entregado guarda la fecha real.</p>'}
      <hr class="sep"><div class="fila entre"><span class="muted">Pedidos en curso</span><b>${activos().length}</b></div>
      <div class="fila entre" style="margin-top:6px"><span class="muted">Atrasados ahora</span><b style="color:${atrasadosAhora ? '#c2381e' : 'inherit'}">${atrasadosAhora}</b></div>
    </div>
  </div>`;
}

// ═══ ETAPA 4 · Biblioteca de STL ══════════════════════════════════════
const FUENTES = [
  { k: 'printables', t: 'Printables', d: 'printables.com' }, { k: 'makerworld', t: 'MakerWorld', d: 'makerworld.com' },
  { k: 'thingiverse', t: 'Thingiverse', d: 'thingiverse.com' }, { k: 'cults', t: 'Cults3D', d: 'cults3d.com' },
  { k: 'thangs', t: 'Thangs', d: 'thangs.com' }, { k: 'propio', t: 'Diseño propio', d: '' }, { k: 'otro', t: 'Otro', d: '' },
];
const LICENCIAS = {
  comercial: { t: 'Uso comercial permitido', c: 'ok' },
  atribucion: { t: 'Comercial con atribución', c: 'ok' },
  personal: { t: 'Solo uso personal', c: 'naranja' },
  pagado: { t: 'Licencia comercial comprada', c: 'ok' },
  propia: { t: 'Diseño propio', c: '' },
  desconocida: { t: 'Licencia sin revisar', c: 'gris' },
};
const SOPORTES = ['Sin soportes', 'Normales', 'Árbol', 'Solo en la cama'];
const fuenteDe = url => { try { const h = new URL(url).hostname.replace(/^www\./, ''); return FUENTES.find(f => f.d && h.endsWith(f.d))?.k || 'otro'; } catch { return ''; } };
const nombreDesdeUrl = url => {
  try {
    const partes = new URL(url).pathname.split('/').filter(Boolean);
    const p = partes.reverse().find(x => /[a-z]{3,}/i.test(x) && !/^(model|models|thing|files?|es|en|3d-model|download)$/i.test(x)) || '';
    const t = decodeURIComponent(p).replace(/^\d+[-_]?/, '').replace(/[-_]+/g, ' ').replace(/\.(stl|3mf|zip)$/i, '').trim();
    return t ? t[0].toUpperCase() + t.slice(1) : '';
  } catch { return ''; }
};
const usoComercial = m => ['comercial', 'atribucion', 'pagado', 'propia'].includes(m.licencia);

function miniatura(m, cls = '') {
  if (m.foto) return `<img class="miniatura ${cls}" src="${esc(m.foto)}" alt="" loading="lazy">`;
  let h = 0; for (const c of m.id || m.nombre || 'x') h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `<div class="miniatura vacia ${cls}">${trama({ ancho: 400, alto: 300, densidad: .9, color: '#84affb', opacidad: .55, semilla: h })}${cara('carita-feliz')}</div>`;
}

function vBiblioteca() {
  const q = S.busqueda.toLowerCase();
  const f = S.filtroStl || { cat: 'todas', fuente: '', comercial: false, fav: false };
  S.filtroStl = f;
  const cats = [...new Set(S.modelos.map(m => m.categoria).filter(Boolean))].sort();
  const lista = S.modelos
    .filter(m => f.cat === 'todas' || m.categoria === f.cat)
    .filter(m => !f.fuente || m.fuente === f.fuente)
    .filter(m => !f.comercial || usoComercial(m))
    .filter(m => !f.fav || m.favorito)
    .filter(m => !q || `${m.nombre} ${m.categoria} ${m.etiquetas} ${m.autor}`.toLowerCase().includes(q))
    .sort((a, b) => (b.favorito ? 1 : 0) - (a.favorito ? 1 : 0) || (b._meta?.editado || '').localeCompare(a._meta?.editado || ''));
  const sinLic = S.modelos.filter(m => !m.licencia || m.licencia === 'desconocida').length;
  return `<div class="cabecera"><div><h1>Biblioteca STL</h1><p class="muted">${S.modelos.length} modelos guardados. Tenés a mano dónde está cada archivo y cómo se imprime.</p></div>
    <button class="btn" data-act="nuevo-modelo">${ic('mas2')}Agregar modelo</button></div>
  ${S.modelos.length ? `
  <form class="pegar card" id="pegar-link"><div class="fila" style="flex-wrap:nowrap">${ic('link').replace('<svg', '<svg style="width:22px;height:22px;color:var(--azul);flex:none"')}
    <input type="url" name="url" placeholder="Pegá el link de Printables, MakerWorld, Thingiverse, Cults3D o Drive…" aria-label="Link del modelo" required>
    <button class="btn peq">Agregar</button></div></form>
  ${sinLic ? `<div class="aviso" style="margin:16px 0">${cara('carita-ofendida', 'alerta')}<div><b>${sinLic === 1 ? 'Hay 1 modelo' : `Hay ${sinLic} modelos`} sin licencia revisada</b><p class="small">Antes de vender una impresión, chequeá que el autor permita el uso comercial.</p></div></div>` : ''}
  <div class="fila entre" style="margin:16px 0">
    <div class="tabs">${['todas', ...cats].map(c => `<button data-act="filtro-stl" data-k="cat" data-v="${esc(c)}" class="${f.cat === c ? 'on' : ''}">${c === 'todas' ? 'Todas' : esc(c)}</button>`).join('')}</div>
    <div class="fila">
      <select data-fstl="fuente" style="width:auto"><option value="">Todas las fuentes</option>${FUENTES.map(x => `<option value="${x.k}" ${f.fuente === x.k ? 'selected' : ''}>${x.t}</option>`).join('')}</select>
      <button class="btn peq ${f.comercial ? '' : 'sec'}" data-act="filtro-stl" data-k="comercial">Vendibles</button>
      <button class="btn peq ${f.fav ? '' : 'sec'}" data-act="filtro-stl" data-k="fav">${ic('estrella')}Favoritos</button>
      <input type="search" id="buscar" placeholder="Buscar" value="${esc(S.busqueda)}" style="width:170px">
    </div></div>
  <div class="grid modelos">${lista.map(tarjetaModelo).join('') || '<p class="muted">No hay modelos con esos filtros.</p>'}</div>`
  : `<div class="card vacio">${fondo({ ancho: 1000, alto: 420, densidad: .45, opacidad: .25 })}${cara('boquita-feliz')}<h2>Tu biblioteca está vacía</h2><p>Guardá acá los modelos que imprimís seguido: el link al archivo, la licencia y la configuración que te funcionó. Así no los volvés a buscar y descargar cada vez.</p>
    <form class="pegar" id="pegar-link" style="width:min(520px,100%)"><div class="fila" style="flex-wrap:nowrap"><input type="url" name="url" placeholder="Pegá el link de un modelo" aria-label="Link del modelo" required><button class="btn">Agregar</button></div></form></div>`}`;
}

function tarjetaModelo(m) {
  const lic = LICENCIAS[m.licencia || 'desconocida'];
  const fu = FUENTES.find(x => x.k === m.fuente);
  const prods = S.productos.filter(p => p.modeloId === m.id).length;
  return `<article class="card modelo" data-act="editar-modelo" data-id="${m.id}" tabindex="0" role="button">
    <div class="foto">${miniatura(m)}<button class="fav ${m.favorito ? 'on' : ''}" data-act="fav-modelo" data-id="${m.id}" aria-label="${m.favorito ? 'Quitar de favoritos' : 'Marcar favorito'}">${ic('estrella')}</button></div>
    <div class="cuerpo">
      <div class="fila" style="gap:6px">${fu && fu.k !== 'propio' ? `<span class="chip gris">${fu.t}</span>` : ''}<span class="chip ${lic.c}">${lic.t}</span></div>
      <h3>${esc(m.nombre)}</h3>
      <div class="small muted">${[m.material, m.capa && m.capa + ' mm', m.relleno && m.relleno + '% relleno', m.soportes].filter(Boolean).map(esc).join(' · ') || 'Sin configuración cargada'}</div>
      ${m.gramos || m.horas ? `<div class="small"><b>${m.gramos ? gramos(+m.gramos) : ''}</b>${m.gramos && m.horas ? ' · ' : ''}${m.horas ? `<b>${esc(m.horas)} h</b>` : ''}${prods ? ` · <span class="muted">${prods} producto${prods > 1 ? 's' : ''}</span>` : ''}</div>` : ''}
      <div class="fila acciones">
        ${m.archivo ? `<a class="btn peq" href="${esc(m.archivo)}" target="_blank" rel="noopener" data-noabrir>${ic('descargar')}Archivo</a>` : ''}
        ${m.url ? `<a class="btn peq sec" href="${esc(m.url)}" target="_blank" rel="noopener" data-noabrir>${ic('link')}Origen</a>` : ''}
        <button class="icono-btn" style="margin-left:auto" data-act="modelo-a-calc" data-id="${m.id}" title="Calcular precio" aria-label="Calcular precio">${ic('calc')}</button>
      </div>
    </div></article>`;
}

function formModelo(m = {}) {
  const v = k => esc(m[k] ?? '');
  const cats = [...new Set(S.modelos.map(x => x.categoria).filter(Boolean))];
  const mats = [...new Set(['PLA', 'PETG', 'TPU', 'ABS', ...S.filamentos.map(f => f.material)])];
  let foto = m.foto || '';
  abrirModal(`<h2 style="margin-bottom:16px">${m.id ? esc(m.nombre) : 'Nuevo modelo'}</h2>
    <div class="form-modelo">
      <div><div class="foto-drop" id="foto-drop" tabindex="0">${foto ? `<img src="${esc(foto)}" alt="">` : `<span class="small muted">${ic('imagen')}<br>Arrastrá, pegá (Ctrl+V)<br>o elegí una captura</span>`}</div>
        <label class="btn peq sec" style="margin-top:8px;width:100%;justify-content:center;cursor:pointer">Elegir imagen<input type="file" accept="image/*" id="foto-input" hidden></label>
        ${foto ? `<button class="btn fantasma peq" style="width:100%;justify-content:center" data-quitar-foto formnovalidate value="cancelar">Quitar imagen</button>` : ''}
      </div>
      <div class="grid g2">
        <label class="campo" style="grid-column:1/-1">Nombre<input name="nombre" type="text" required value="${v('nombre')}"></label>
        <label class="campo">Categoría<input name="categoria" list="cats-stl" value="${v('categoria')}" placeholder="Deco, Gaming, Organización…"><datalist id="cats-stl">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist></label>
        <label class="campo">Etiquetas<input name="etiquetas" type="text" value="${v('etiquetas')}" placeholder="maceta, regalo, multicolor"></label>
        <label class="campo">Link de origen<input name="url" type="url" value="${v('url')}" placeholder="https://www.printables.com/…" id="url-modelo"></label>
        <label class="campo">Fuente<select name="fuente" id="fuente-modelo">${FUENTES.map(x => `<option value="${x.k}" ${(m.fuente || 'otro') === x.k ? 'selected' : ''}>${x.t}</option>`).join('')}</select></label>
        <label class="campo" style="grid-column:1/-1">Dónde está el archivo<input name="archivo" type="url" value="${v('archivo')}" placeholder="Link de Google Drive, Dropbox o descarga directa"><span class="ayuda">Así lo abrís desde el celular o la PC sin volver a buscarlo.</span></label>
        <label class="campo">Autor<input name="autor" type="text" value="${v('autor')}"></label>
        <label class="campo">Licencia<select name="licencia">${Object.entries(LICENCIAS).map(([k, l]) => `<option value="${k}" ${(m.licencia || 'desconocida') === k ? 'selected' : ''}>${l.t}</option>`).join('')}</select></label>
      </div>
    </div>
    <h3 style="margin:20px 0 10px">Configuración que funcionó</h3>
    <div class="grid g4">
      <label class="campo">Impresora<select name="impresoraId"><option value="">—</option>${S.aj.impresoras.map(i => `<option value="${esc(i.id)}" ${i.id === m.impresoraId ? 'selected' : ''}>${esc(i.nombre)}</option>`).join('')}</select></label>
      <label class="campo">Material<input name="material" list="mats-stl" value="${v('material')}"><datalist id="mats-stl">${mats.map(x => `<option value="${esc(x)}">`).join('')}</datalist></label>
      <label class="campo">Altura de capa<div class="sufijo"><input name="capa" type="number" step="0.01" min="0" value="${v('capa')}" placeholder="0.2"><span>mm</span></div></label>
      <label class="campo">Relleno<div class="sufijo"><input name="relleno" type="number" min="0" max="100" value="${v('relleno')}" placeholder="15"><span>%</span></div></label>
      <label class="campo">Soportes<select name="soportes"><option value="">—</option>${SOPORTES.map(x => `<option ${x === m.soportes ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <label class="campo">Gramos<div class="sufijo"><input name="gramos" type="number" min="0" step="any" value="${v('gramos')}"><span>g</span></div></label>
      <label class="campo">Tiempo<div class="sufijo"><input name="horas" type="number" min="0" step="0.1" value="${v('horas')}"><span>h</span></div></label>
      <label class="campo">Piezas por placa<div class="sufijo"><input name="unidades" type="number" min="1" step="1" value="${v('unidades') || 1}"><span>u</span></div></label>
      <label class="campo" style="grid-column:1/-1">Notas<textarea name="notas" rows="2" placeholder="Orientación, temperatura, perfil del slicer, qué falló la primera vez…">${v('notas')}</textarea></label>
    </div>
    ${m.id ? `<div class="fila" style="margin-top:14px"><button class="btn sec peq" data-modelo-calc formnovalidate value="cancelar">${ic('calc')}Calcular precio con este modelo</button>
      ${S.productos.filter(p => p.modeloId === m.id).map(p => `<span class="chip">${esc(p.nombre)}</span>`).join('')}</div>` : ''}
    ${pieModal('Guardar', m.id ? `<button class="btn fantasma" value="cancelar" data-borrar-modelo formnovalidate style="margin-right:auto;color:#c2381e">Eliminar</button>` : '')}`, async fd => {
    const o = { ...m, ...Object.fromEntries(fd), foto };
    ['capa', 'relleno', 'gramos', 'horas', 'unidades'].forEach(k => o[k] = o[k] === '' ? '' : +o[k]);
    const g = await db.guardar('modelos', o);
    const i = S.modelos.findIndex(x => x.id === g.id); i >= 0 ? (S.modelos[i] = g) : S.modelos.push(g);
    toast(m.id ? 'Modelo actualizado' : 'Modelo guardado en la biblioteca', 'guardado'); render();
  });
  const form = $('form', modal);
  const ponerFoto = async file => {
    if (!file || !file.type.startsWith('image/')) return;
    try { foto = await achicarImagen(file); $('#foto-drop', modal).innerHTML = `<img src="${foto}" alt="">`; }
    catch { toast('No se pudo leer la imagen', 'error'); }
  };
  $('#foto-input', modal).addEventListener('change', e => ponerFoto(e.target.files[0]));
  const drop = $('#foto-drop', modal);
  drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('sobre'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('sobre'));
  drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('sobre'); ponerFoto(e.dataTransfer.files[0]); });
  form.addEventListener('paste', e => { const it = [...(e.clipboardData?.items || [])].find(x => x.type.startsWith('image/')); if (it) { e.preventDefault(); ponerFoto(it.getAsFile()); } });
  $('#url-modelo', modal).addEventListener('change', e => {
    const fu = fuenteDe(e.target.value); if (fu) $('#fuente-modelo', modal).value = fu;
    const n = form.elements.nombre; if (!n.value) n.value = nombreDesdeUrl(e.target.value);
  });
  $('[data-quitar-foto]', modal)?.addEventListener('click', e => { e.preventDefault(); foto = ''; drop.innerHTML = `<span class="small muted">${ic('imagen')}<br>Sin imagen</span>`; e.target.remove(); });
  $('[data-modelo-calc]', modal)?.addEventListener('click', e => { e.preventDefault(); modal.close(); modeloACalc(m); });
  $('[data-borrar-modelo]', modal)?.addEventListener('click', async e => {
    e.preventDefault(); modal.close();
    if (await confirmar('¿Eliminar modelo?', `“${m.nombre}” se borra de la biblioteca para los dos usuarios. El archivo original no se toca.`)) {
      await db.borrar('modelos', m.id); S.modelos = S.modelos.filter(x => x.id !== m.id); toast('Modelo eliminado'); render();
    }
  });
}

// Reduce la captura a 560 px de ancho en JPEG para no llenar la base de datos
function achicarImagen(file, max = 560) {
  return new Promise((ok, mal) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', .78));
    };
    img.onerror = mal; img.src = url;
  });
}

function modeloACalc(m) {
  const h = +m.horas || 0;
  const fil = S.filamentos.find(f => f.material === m.material && +f.restante > 0);
  calcNueva({ impresoraId: m.impresoraId || S.aj.impresoras[0]?.id || '', horas: Math.floor(h) || '', minutos: Math.round((h % 1) * 60) || '',
    unidades: +m.unidades || 1, lineas: [{ filamentoId: fil?.id || '', gramos: m.gramos || '', precioKg: '' }] });
  S.calcModelo = m.id;
  location.hash = '#/calculadora';
  toast(`Datos de “${m.nombre}” cargados en la calculadora`);
}

// ── Móvil: "Más" y secciones futuras ───────────────────
function vMas() {
  return `<div class="cabecera"><h1>Más</h1></div>
  <div class="grid g2">${['presupuestos', 'clientes', 'productos', 'stl', 'finanzas', 'estadisticas', 'ajustes'].map(k => { const x = RUTAS[k]; return `<a class="card fila" href="#/${k}" style="text-decoration:none;color:inherit">${ic(x.i).replace('<svg', '<svg style="width:24px;height:24px;color:var(--azul)"')}<b>${x.t}</b>${x.pronto ? `<span class="chip gris" style="margin-left:auto">Etapa ${x.pronto}</span>` : ''}</a>`; }).join('')}</div>
  <button class="btn sec" style="margin-top:20px" data-act="salir">${ic('salir')}Cerrar sesión</button>`;
}

function vPronto(R) {
  return `<div class="cabecera"><h1>${R.t}</h1></div><div class="card vacio">${fondo({ ancho: 1000, alto: 420, densidad: .45, opacidad: .25 })}${cara('boquita-rayado', 'rayado')}<h2>Todavía se está imprimiendo</h2><p>Esta sección llega en la etapa ${R.pronto}. Mientras tanto, la calculadora y el stock ya están listos para usar.</p></div>`;
}

// ── Eventos ────────────────────────────────────────────
function marcarSucio() {
  pintarResultado();
  if (!S.ajSucio && $('#main') && rutaActual() === 'calculadora') {
    S.ajSucio = true;
    const b = $('[data-act="guardar-perfil"]'); if (b) { b.disabled = false; b.classList.remove('sec'); }
    const h = b?.closest('.card').querySelector('.fila.entre'); if (h) h.insertAdjacentHTML('beforeend', '<span class="chip naranja">Cambios sin guardar</span>');
  } else if (rutaActual() !== 'calculadora') S.ajSucio = true;
}

const porId = (lista, id) => lista.find(x => x.id === id);

app.addEventListener('click', async ev => {
  const t = ev.target.closest('[data-act]'); if (!t) return;
  const act = t.dataset.act, id = t.dataset.id;
  if (t.tagName === 'BUTTON' || act === 'abrir-prod') ev.preventDefault();
  try {
    switch (act) {
      case 'salir': await db.logout(); location.hash = ''; render(); break;
      case 'nuevo-cliente': formCliente(); break;
      case 'ir': location.hash = t.dataset.v; break;
      case 'nuevo-tramo': (S.aj.tramos ||= []).push({ desde: ((S.aj.tramos.at(-1)?.desde) || 0) + 10, desc: ((S.aj.tramos.at(-1)?.desc) || 0) + 5 }); S.ajSucio = true; render(); break;
      case 'borrar-tramo': S.aj.tramos.splice(+t.dataset.i, 1); S.ajSucio = true; render(); break;
      case 'var-sel': S.draft.i = +t.dataset.i; S.calc = varActual().calc; render(); break;
      case 'var-nueva': abrirModal(`<h2>Nueva variante</h2><p class="muted">Un tamaño o versión con su propio costo. Arranca como copia de la variante actual.</p>
          <label class="campo" style="margin-top:12px">Nombre<input name="n" type="text" required placeholder="S, M, L, Doble, Con base…"></label>${pieModal('Agregar')}`, fd => {
          if (S.draft.variantes.length === 1 && !S.draft.variantes[0].nombre) S.draft.variantes[0].nombre = 'Original';
          S.draft.variantes.push({ id: uidCorto(), nombre: fd.get('n').trim(), calc: structuredClone(S.calc), precio: null, guardado: null, stock: {} });
          S.draft.i = S.draft.variantes.length - 1; S.calc = varActual().calc; render(); }); break;
      case 'var-editar': { ev.stopPropagation(); const v = S.draft.variantes[+t.dataset.i];
        abrirModal(`<h2>Variante</h2><label class="campo" style="margin-top:12px">Nombre<input name="n" type="text" value="${esc(v.nombre)}" placeholder="S, M, L…"></label>
          ${pieModal('Guardar', S.draft.variantes.length > 1 ? `<button class="btn fantasma" value="cancelar" data-quitar-var formnovalidate style="margin-right:auto;color:#c2381e">Quitar variante</button>` : '')}`, fd => { v.nombre = fd.get('n').trim(); render(); });
        $('[data-quitar-var]', modal)?.addEventListener('click', e => { e.preventDefault(); modal.close(); S.draft.variantes.splice(+t.dataset.i, 1); S.draft.i = 0; S.calc = varActual().calc; toast('Variante quitada. Guardá el producto para confirmarlo.'); render(); });
        break; }
      case 'agregar-ins': (S.calc.insumosLst ||= []).push({ insumoId: '', cant: 1 }); render(); break;
      case 'quitar-ins': S.calc.insumosLst.splice(+t.dataset.i, 1); render(); break;
      case 'precio-sugerido': ev.preventDefault(); varActual().precio = null; pintarResultado(); break;
      case 'hoja': { const pr = $('#panel-res'); const ab = !pr.classList.contains('abierta'); pr.classList.toggle('abierta', ab); document.body.classList.toggle('hoja-abierta', ab); break; }
      case 'desc-auto': ev.preventDefault(); S.cantDesc = null; pintarResultado(true); break;
      case 'armar-presupuesto': armarPresupuesto(); break;
      case 'ficha-prod': { ev.stopPropagation(); const p = S.productos.find(x => x.id === id);
        formFicha(p, async o => { const g = normProd(await db.guardar('productos', o)); S.productos[S.productos.findIndex(x => x.id === g.id)] = g; toast('Ficha actualizada', 'guardado'); render(); }); break; }
      case 'stock-prod': ev.stopPropagation(); stockModal(S.productos.find(x => x.id === id)); break;
      case 'prod-cat': prefProd().cat = t.dataset.v; render(); break;
      case 'prod-vista': prefProd().vista = t.dataset.v; try { localStorage.setItem('chevere_prod_vista', t.dataset.v); } catch {} render(); break;
      case 'prod-filtro': { const f = prefProd().filtros; f[t.dataset.v] = !f[t.dataset.v]; render(); break; }
      case 'revisar-precios': revisarPrecios(); break;
      case 'lista-pdf': await listaPDF(); break;
      case 'nuevo-insumo': formInsumo(); break;
      case 'editar-insumo': formInsumo(S.insumos.find(x => x.id === id)); break;
      case 'ins-compre': insCompre(S.insumos.find(x => x.id === id)); break;
      case 'ins-use': insUse(S.insumos.find(x => x.id === id)); break;
      case 'borrar-insumo': { const i = S.insumos.find(x => x.id === id);
        if (await confirmar('¿Eliminar insumo?', `${i.nombre} se borra para los dos usuarios. Los productos que lo usan dejan de sumarlo al costo.`)) { await db.borrar('insumos', id); S.insumos = S.insumos.filter(x => x.id !== id); toast('Insumo eliminado'); render(); } break; }
      case 'nuevo-modelo': formModelo(); break;
      case 'editar-modelo': if (ev.target.closest('[data-noabrir]')) return; formModelo(S.modelos.find(x => x.id === id)); break;
      case 'fav-modelo': { ev.stopPropagation(); const m = S.modelos.find(x => x.id === id); const g = await db.guardar('modelos', { ...m, favorito: !m.favorito }); S.modelos[S.modelos.findIndex(x => x.id === id)] = g; render(); break; }
      case 'filtro-stl': { const k = t.dataset.k; if (k === 'cat') S.filtroStl.cat = t.dataset.v; else S.filtroStl[k] = !S.filtroStl[k]; render(); break; }
      case 'modelo-a-calc': ev.stopPropagation(); modeloACalc(S.modelos.find(x => x.id === id)); break;
      case 'vista-ped': location.hash = t.dataset.v === 'calendario' ? '#/pedidos/calendario' : '#/pedidos'; break;
      case 'mes-cal': S.mesCal = +t.dataset.n ? mesMas(S.mesCal || ymHoy(), +t.dataset.n) : ymHoy(); render(); break;
      case 'per-fin': if ((S.modoFin || 'mes') === 'mes') S.mesFin = mesMas(S.mesFin || ymHoy(), +t.dataset.n); else S.anioFin = String(+(S.anioFin || hoyISO().slice(0, 4)) + +t.dataset.n); render(); break;
      case 'modo-fin': S.modoFin = t.dataset.v; render(); break;
      case 'filtro-mov': S.filtroMov = t.dataset.v; render(); break;
      case 'nuevo-mov': formMov({}, t.dataset.tipo); break;
      case 'editar-mov': formMov(S.movimientos.find(x => x.id === id)); break;
      case 'per-est': S.perEst = t.dataset.v; render(); break;
      case 'abrir-cliente': if (ev.target.closest('[data-noabrir]')) return; formCliente(cliente(id)); break;
      case 'nuevo-presupuesto': abrirEditor('presupuesto', nuevoDoc('presupuesto')); break;
      case 'abrir-presupuesto': location.hash = `#/presupuesto/${id}`; break;
      case 'nuevo-pedido': abrirEditor('pedido', nuevoDoc('pedido')); break;
      case 'abrir-pedido': if (S.arrastrando) break; location.hash = `#/pedido/${id}`; break;
      case 'filtro-pre': S.filtroPre = t.dataset.v; render(); break;
      case 'ver-entregados': S.verEntregados = true; render(); break;
      case 'col-movil': S.colMovil = t.dataset.v; render(); break;
      case 'avanzar': { ev.stopPropagation();
        if (S.doc?.obj.id === id && S.doc.sucio) await guardarDoc(true);
        const p = S.pedidos.find(x => x.id === id); const i = ESTADOS_PED.findIndex(e => e.k === p.estado);
        if (ESTADOS_PED[i + 1]) await moverPedido(p, ESTADOS_PED[i + 1].k); break; }
      case 'cliente-rapido': formCliente({}, g => { S.doc.obj.clienteId = g.id; S.doc.sucio = true; render(); }); break;
      case 'item-libre': S.doc.obj.items.push({ productoId: '', descripcion: '', detalle: '', cantidad: 1, precio: '' }); $('#items').innerHTML = itemsHTML(S.doc.obj); marcarDocSucio(); $$('#items [data-k="descripcion"]').pop()?.focus(); break;
      case 'quitar-item': S.doc.obj.items.splice(+t.dataset.i, 1); $('#items').innerHTML = itemsHTML(S.doc.obj); marcarDocSucio(); break;
      case 'guardar-doc': await guardarDoc(); break;
      case 'borrar-doc': { const { tipo, obj } = S.doc; const nom = tipo === 'presupuesto' ? numPre(obj.numero) : numPed(obj.numero);
        if (await confirmar(`¿Eliminar ${tipo} ${nom}?`, 'Se borra para los dos usuarios. No se puede deshacer.')) {
          const tabla = tipo === 'presupuesto' ? 'presupuestos' : 'pedidos';
          if (tipo === 'pedido') await sincronizarReservas(S.pedidos.find(x => x.id === obj.id), null);
          await db.borrar(tabla, obj.id); S[tabla] = S[tabla].filter(x => x.id !== obj.id); S.doc = null; toast(`${nom} eliminado`); location.hash = `#/${tabla}`; } break; }
      case 'registrar-pago': if (S.doc.sucio) await guardarDoc(true); registrarPago(S.doc.obj); break;
      case 'borrar-pago': S.doc.obj.pagos = S.doc.obj.pagos.filter(x => x.id !== id); await guardarDoc(true); toast('Pago quitado'); break;
      case 'descontar-pedido': if (S.doc.sucio) await guardarDoc(true); descontarPedido(S.doc.obj); break;
      case 'aceptar-pre': await aceptarPresupuesto(); break;
      case 'exportar-pdf': await exportarPDF(); break;
      case 'exportar-img': await exportarImagen(); break;
      case 'whatsapp': { const a = document.createElement('a'); a.href = `https://wa.me/${telWa(cliente(S.doc.obj.clienteId)?.whatsapp)}?text=${encodeURIComponent(mensajeWa())}`; a.target = '_blank'; a.rel = 'noopener'; a.click();
        if (S.doc.tipo === 'presupuesto' && S.doc.obj.estado === 'borrador' && S.doc.obj.items.length) await marcarEnviado(); break; }
      case 'nueva-bobina': formBobina(); break;
      case 'editar-bobina': formBobina(porId(S.filamentos, id), 'Editar bobina'); break;
      case 'duplicar-bobina': { const { id: _, _meta, ...f } = porId(S.filamentos, id); formBobina({ ...f, restante: f.pesoInicial, compra: '' }, 'Otra bobina igual'); break; }
      case 'borrar-bobina': { const f = porId(S.filamentos, id);
        if (await confirmar('¿Eliminar bobina?', `${nombreFil(f)} se borra para los dos usuarios.`)) { await db.borrar('filamentos', id); S.filamentos = S.filamentos.filter(x => x.id !== id); toast('Bobina eliminada'); render(); } break; }
      case 'pesar': pesar(porId(S.filamentos, id)); break;
      case 'descontar': descontar(porId(S.filamentos, id)); break;
      case 'filtro': S.filtroMat = t.dataset.v; render(); break;
      case 'agregar-linea': S.calc.lineas.push({ filamentoId: '', gramos: '', precioKg: '' }); render(); break;
      case 'quitar-linea': S.calc.lineas.splice(+t.dataset.i, 1); render(); break;
      case 'limpiar-calc': calcNueva(); render(); break;
      case 'guardar-prod': guardarProducto(false); break;
      case 'guardar-prod-nuevo': guardarProducto(true); break;
      case 'nuevo-prod': calcNueva(); location.hash = '#/calculadora'; render(); break;
      case 'abrir-prod': { if (ev.target.closest('[data-act="borrar-prod"]')) break; const p = porId(S.productos, id);
        borrador(structuredClone(p.variantes).map(v => ({ ...v, calc: { ...CALC_VACIO(), ...v.calc } })), p.id, p.modeloId || null); location.hash = '#/calculadora'; break; }
      case 'borrar-prod': { ev.stopPropagation(); const p = porId(S.productos, id);
        if (await confirmar('¿Eliminar producto?', `“${p.nombre}” se borra para los dos usuarios.`)) { await db.borrar('productos', id); S.productos = S.productos.filter(x => x.id !== id); if (S.calcProd === id) calcNueva(); toast('Producto eliminado'); render(); } break; }
      case 'guardar-ajustes': await db.guardarAjustes(S.aj); S.ajSucio = false; render(); toast('Ajustes guardados', 'guardado'); break;
      case 'guardar-perfil': await db.guardarAjustes(S.aj); S.ajSucio = false; toast('Perfil actualizado', 'guardado'); render(); break;
      case 'mult': S.calc.margen = Math.round((+t.dataset.m - 1) * 10000) / 100; varActual().precio = null; pintarResultado(); break;
      case 'mult-default': S.calc.margen = ''; varActual().precio = null; pintarResultado(); break;
      case 'mezclar': S.semilla = nuevaSemilla(); render(); break;
      case 'copiar-precio': {
        const r = calcVar(varActual()); const p = S.productos.find(x => x.id === S.calcProd);
        const txt = `${p ? p.nombre + '\n' : ''}Precio: ${plata(r.canales[0].precio)}\nImpreso en 3D por ChéVere`;
        try { await navigator.clipboard.writeText(txt); toast('Copiado, listo para pegar'); } catch { toast('No se pudo copiar desde acá', 'error'); }
        break; }
      case 'nueva-imp': S.aj.impresoras.push({ id: 'imp' + Date.now().toString(36), nombre: 'Nueva impresora', watts: 100, precio: 0, vidaUtilHs: 4000, repuestosHora: 0 }); render(); break;
      case 'borrar-imp': if (S.aj.impresoras.length > 1) { S.aj.impresoras.splice(+t.dataset.i, 1); render(); } else toast('Tiene que quedar al menos una impresora', 'alerta'); break;
      case 'nuevo-canal': S.aj.canales.push({ id: 'can' + Date.now().toString(36), nombre: 'Nuevo canal', comision: 0, cargoFijo: 0 }); render(); break;
      case 'borrar-canal': if (S.aj.canales.length > 1) { S.aj.canales.splice(+t.dataset.i, 1); render(); } else toast('Tiene que quedar al menos un canal', 'alerta'); break;
      case 'guardar-nombre': { const v = $('#mi-nombre').value.trim(); if (v) { await db.cambiarNombre(v); toast('Nombre actualizado', 'guardado'); render(); } break; }
      case 'exportar': { const data = await db.exportar(); const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
        a.download = `chevere-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click(); toast('Backup descargado'); break; }
    }
  } catch (e) { fallo(e); }
});

app.addEventListener('dragstart', ev => { const c = ev.target.closest?.('.ped, [data-ped]'); if (!c) return; S.arrastrando = true; ev.dataTransfer.setData('text/plain', c.dataset.id || c.dataset.ped); ev.dataTransfer.effectAllowed = 'move'; c.classList.add('arrastrando'); });
app.addEventListener('dragend', ev => { ev.target.closest?.('.ped, [data-ped]')?.classList.remove('arrastrando'); setTimeout(() => S.arrastrando = false, 50); $$('.sobre').forEach(x => x.classList.remove('sobre')); });
app.addEventListener('dragover', ev => { const col = ev.target.closest('.columna, .dia[data-fecha]'); if (!col) return; ev.preventDefault(); $$('.sobre').forEach(x => x !== col && x.classList.remove('sobre')); col.classList.add('sobre'); });
app.addEventListener('drop', async ev => { const dia = ev.target.closest('.dia[data-fecha]'); if (dia) { ev.preventDefault(); try { await reprogramar(ev.dataTransfer.getData('text/plain'), dia.dataset.fecha); } catch (e) { fallo(e); } return; }
  const col = ev.target.closest('.columna'); if (!col) return; ev.preventDefault();
  const p = S.pedidos.find(x => x.id === ev.dataTransfer.getData('text/plain')); if (p) try { await moverPedido(p, col.dataset.estado); } catch (e) { fallo(e); } });
let _rz; window.addEventListener('resize', () => { clearTimeout(_rz); _rz = setTimeout(() => { if (['presupuesto', 'pedido'].includes(rutaActual())) pintarDoc(); if (rutaActual() === 'pedidos') ajustarTablero(); if (rutaActual() === 'lista') pintarLista(); }, 120); });

app.addEventListener('toggle', ev => { if (ev.target.matches('details.gastos')) S.gastosAbierto = ev.target.open; }, true);

app.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.matches('.prod[data-act], .ev[data-act], .modelo[data-act]')) ev.target.click(); });
app.addEventListener('submit', ev => {
  if (ev.target.id !== 'pegar-link') return;
  ev.preventDefault();
  const url = ev.target.elements.url.value.trim(); if (!url) return;
  const esArchivo = /drive\.google|dropbox|onedrive|\.(stl|3mf|zip)(\?|$)/i.test(url);
  formModelo(esArchivo ? { archivo: url, fuente: 'otro', nombre: nombreDesdeUrl(url) } : { url, fuente: fuenteDe(url) || 'otro', nombre: nombreDesdeUrl(url), licencia: 'desconocida' });
});

app.addEventListener('input', ev => {
  const t = ev.target;
  if (t.id === 'buscar') { S.busqueda = t.value; const pos = t.selectionStart; render(); const nb = $('#buscar'); nb.focus(); nb.setSelectionRange(pos, pos); return; }
  if (t.dataset.d && S.doc) { S.doc.obj[t.dataset.d] = t.type === 'number' ? (t.value === '' ? '' : +t.value) : t.value; marcarDocSucio(); return; }
  if (t.dataset.it != null && S.doc) { const it = S.doc.obj.items[+t.dataset.it]; it[t.dataset.k] = t.type === 'checkbox' ? t.checked : t.type === 'number' ? (t.value === '' ? '' : +t.value) : t.value; marcarDocSucio(); return; }
  if (t.id === 'precio-vit') { if (!t.value.trim()) return; const v = soloNum(t.value); varActual().precio = v || null; pintarResultado(); return; }
  if (t.id === 'cant') { S.cant = +t.value || 1; pintarResultado(true); const i = $('#cant'); i.focus(); const L = i.value.length; try { i.setSelectionRange(L, L); } catch {} return; }
  if (t.id === 'cant-desc') { S.cantDesc = t.value === '' ? null : +t.value; pintarResultado(true); const i = $('#cant-desc'); i.focus(); return; }
  if (t.dataset.ins != null && t.dataset.k === 'cant') { S.calc.insumosLst[+t.dataset.ins].cant = t.value; pintarResultado(); const ins = S.insumos.find(x => x.id === S.calc.insumosLst[+t.dataset.ins].insumoId); const sub = $(`[data-ins-sub="${t.dataset.ins}"]`); if (sub) sub.textContent = plata(costoInsumo(ins) * (+t.value || 0)); return; }
  if (t.dataset.lista) { const L = prefLista(); L[t.dataset.lista] = t.type === 'checkbox' ? t.checked : t.type === 'number' ? +t.value : t.value; if (t.type === 'checkbox') render(); else pintarLista(); return; }
  if (t.dataset.ajchk) { S.aj[t.dataset.ajchk] = t.checked; S.ajSucio = true; return; }
  if (t.dataset.tramo != null) { S.aj.tramos[+t.dataset.tramo][t.dataset.k] = +t.value; S.ajSucio = true; return; }
  if (t.dataset.neg) { S.aj.negocio[t.dataset.neg] = t.type === 'number' ? +t.value : t.value; S.ajSucio = true; return; }
  if (t.dataset.c) { S.calc[t.dataset.c] = t.value; pintarResultado(); return; }
  if (t.dataset.l != null && t.dataset.k !== 'filamentoId') { S.calc.lineas[+t.dataset.l][t.dataset.k] = t.value; pintarResultado(); return; }
  if (t.id === 'mult') { const m = +t.value; if (m >= 1) { S.calc.margen = Math.round((m - 1) * 10000) / 100; $$('.mults button').forEach(b => b.classList.toggle('on', Math.abs(+b.dataset.m - m) < .001)); pintarResultado(true); } return; }
  if (t.dataset.aj) { S.aj[t.dataset.aj] = t.value === '' ? '' : +t.value; marcarSucio(); return; }
  if (t.dataset.impc) { impActual()[t.dataset.impc] = t.value === '' ? '' : +t.value; marcarSucio(); return; }
  if (t.dataset.imp != null) { const v = t.type === 'number' ? +t.value : t.value; S.aj.impresoras[+t.dataset.imp][t.dataset.k] = v; return; }
  if (t.dataset.can != null) { const v = t.type === 'number' ? +t.value : t.value; S.aj.canales[+t.dataset.can][t.dataset.k] = v; return; }
});

app.addEventListener('change', async ev => {
  const t = ev.target;
  if (t.dataset.c === 'impresoraId') { S.calc.impresoraId = t.value; render(); }
  if (t.dataset.d === 'clienteId') render();
  if (t.dataset.ins != null && t.dataset.k === 'insumoId') { S.calc.insumosLst[+t.dataset.ins].insumoId = t.value; render(); }
  if (t.id === 'prod-orden') { prefProd().orden = t.value; render(); }
  if (t.id === 'precio-vit') { if (!t.value.trim()) varActual().precio = null; pintarResultado(); }
  if (t.dataset.listaProd) { const L = prefLista(); L.excluidos = t.checked ? L.excluidos.filter(x => x !== t.dataset.listaProd) : [...L.excluidos, t.dataset.listaProd]; render(); }
  if (t.dataset.listaCat) { const L = prefLista(); const ids = S.productos.filter(p => (p.categoria || 'Otros') === t.dataset.listaCat).map(p => p.id); L.excluidos = t.checked ? L.excluidos.filter(x => !ids.includes(x)) : [...new Set([...L.excluidos, ...ids])]; render(); }
  if (t.dataset.fstl) { S.filtroStl[t.dataset.fstl] = t.value; render(); }
  if (t.id === 'agregar-prod' && t.value) {
    const p = S.productos.find(x => x.id === t.value); t.value = '';
    elegirVariante(p, (v, color, q, deStock) => {
      S.doc.obj.items.push({ productoId: p.id, varianteId: v.id, color, deStock, descripcion: p.nombre, detalle: [v.nombre, color].filter(Boolean).join(' · '), cantidad: q, precio: precioCanal(v, S.doc.obj.canal) });
      $('#items').innerHTML = itemsHTML(S.doc.obj); marcarDocSucio();
    });
  }
  if (t.dataset.k === 'filamentoId') { S.calc.lineas[+t.dataset.l].filamentoId = t.value; render(); }
  if (t.id === 'importar' && t.files[0]) {
    try { await db.importar(JSON.parse(await t.files[0].text())); await cargarTodo(); toast('Backup restaurado', 'guardado'); render(); }
    catch (e) { fallo(e); }
  }
});

window.addEventListener('hashchange', () => { document.body.classList.remove('hoja-abierta'); S.busqueda = ''; S.semilla = nuevaSemilla(); render(); window.scrollTo(0, 0); });

// Si la otra persona cambió algo, refrescar al volver a la pestaña.
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState === 'visible' && db.usuario && db.modo === 'nube' && !modal.open) {
    try { await cargarTodo(); render(); } catch {}
  }
});

// ── Arranque ───────────────────────────────────────────
(async () => {
  app.innerHTML = `<div class="cargando">${cara('boquita-rayado', 'rayado')}<span>Cargando el taller…</span></div>`;
  try {
    await db.init();
    if (db.usuario) await cargarTodo();
    render();
  } catch (e) {
    console.error(e);
    app.innerHTML = `<div class="cargando">${cara('boquita-roto', 'error')}<h2>Se rompió algo</h2><p class="muted" style="max-width:420px;text-align:center">${esc(e.message || e)}</p><button class="btn" onclick="location.reload()">Reintentar</button></div>`;
  }
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
