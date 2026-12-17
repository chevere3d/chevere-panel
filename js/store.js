// Capa de datos: Supabase (nube, compartido) o modo demo (localStorage).
import { CONFIG } from './config.js';
import { AJUSTES_DEFAULT } from './calc.js';

export const TABLAS = ['filamentos', 'productos', 'clientes', 'presupuestos', 'pedidos', 'movimientos', 'modelos', 'insumos'];
let sb = null;
export let modo = 'demo';
export let usuario = null;        // { id, nombre, email }
const perfiles = new Map();       // id → nombre

const LS = 'chevere_demo_';
const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(LS + k)) ?? d; } catch { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch {} };
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

export async function init() {
  if (CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY) {
    modo = 'nube';
    await new Promise((ok, mal) => { const sc = document.createElement('script'); sc.src = 'lib/supabase.js'; sc.onload = ok; sc.onerror = () => mal(new Error('No se pudo cargar la conexión con la base de datos.')); document.head.append(sc); });
    sb = window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
    const { data } = await sb.auth.getSession();
    if (data.session) { try { await cargarUsuario(data.session.user); } catch { usuario = null; } }
  } else {
    modo = 'demo';
    sembrarDemo();
    usuario = lsGet('usuario', null);
    for (const p of lsGet('perfiles', [])) perfiles.set(p.id, p.nombre);
  }
}

async function cargarUsuario(u) {
  const { data: ok, error: e1 } = await sb.rpc('es_miembro');
  if (e1 || !ok) {
    await sb.auth.signOut();
    throw new Error(`El mail ${u.email} no está autorizado. Agregalo a la tabla "miembros" en Supabase (paso 6 del README).`);
  }
  let { data: ps } = await sb.from('perfiles').select('id,nombre');
  if (!(ps || []).some(p => p.id === u.id)) {
    const nombre = u.email.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    await sb.from('perfiles').upsert({ id: u.id, nombre });
    ps = [...(ps || []), { id: u.id, nombre }];
  }
  (ps || []).forEach(p => perfiles.set(p.id, p.nombre));
  usuario = { id: u.id, email: u.email, nombre: perfiles.get(u.id) || u.email.split('@')[0] };
}

export const nombreDe = id => perfiles.get(id) || '—';
export const listaPerfiles = () => [...perfiles].map(([id, nombre]) => ({ id, nombre }));

// ── Sesión ─────────────────────────────────────────────
export async function login(email, password) {
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message === 'Invalid login credentials' ? 'Email o contraseña incorrectos.' : error.message);
  await cargarUsuario(data.user);
  return usuario;
}

export function loginDemo(nombre) {
  const ps = lsGet('perfiles', []);
  let p = ps.find(x => x.nombre.toLowerCase() === nombre.toLowerCase());
  if (!p) { p = { id: uid(), nombre }; ps.push(p); lsSet('perfiles', ps); }
  perfiles.set(p.id, p.nombre);
  usuario = { id: p.id, nombre: p.nombre, email: '' };
  lsSet('usuario', usuario);
  return usuario;
}

export async function logout() {
  if (modo === 'nube') await sb.auth.signOut();
  else lsSet('usuario', null);
  usuario = null;
}

export async function cambiarNombre(nombre) {
  if (modo === 'nube') {
    const { error } = await sb.from('perfiles').upsert({ id: usuario.id, nombre });
    if (error) throw error;
  } else {
    const ps = lsGet('perfiles', []).map(p => p.id === usuario.id ? { ...p, nombre } : p);
    lsSet('perfiles', ps); lsSet('usuario', { ...usuario, nombre });
  }
  usuario.nombre = nombre; perfiles.set(usuario.id, nombre);
}

// ── Registros ──────────────────────────────────────────
const desdeFila = r => ({ ...r.data, id: r.id, _meta: { creadoPor: r.created_by, editadoPor: r.updated_by, editado: r.updated_at, creado: r.created_at } });

export async function listar(tabla) {
  if (modo === 'nube') {
    const { data, error } = await sb.from(tabla).select('*').order('created_at', { ascending: true });
    if (error) throw error;
    return data.map(desdeFila);
  }
  return lsGet(tabla, []).map(desdeFila);
}

export async function guardar(tabla, obj) {
  const { id, _meta, ...data } = obj;
  if (modo === 'nube') {
    const q = id ? sb.from(tabla).update({ data }).eq('id', id).select().single()
                 : sb.from(tabla).insert({ data }).select().single();
    const { data: r, error } = await q;
    if (error) throw error;
    return desdeFila(r);
  }
  const filas = lsGet(tabla, []);
  const ahora = new Date().toISOString();
  let fila = id && filas.find(f => f.id === id);
  if (fila) Object.assign(fila, { data, updated_by: usuario.id, updated_at: ahora });
  else { fila = { id: uid(), data, created_by: usuario.id, updated_by: usuario.id, created_at: ahora, updated_at: ahora }; filas.push(fila); }
  lsSet(tabla, filas);
  return desdeFila(fila);
}

export async function borrar(tabla, id) {
  if (modo === 'nube') {
    const { error } = await sb.from(tabla).delete().eq('id', id);
    if (error) throw error;
  } else lsSet(tabla, lsGet(tabla, []).filter(f => f.id !== id));
}

// ── Ajustes (una sola fila compartida) ─────────────────
export async function leerAjustes() {
  let a;
  if (modo === 'nube') {
    const { data, error } = await sb.from('ajustes').select('data').eq('id', 'general').maybeSingle();
    if (error) throw error;
    a = data?.data;
  } else a = lsGet('ajustes', null);
  const d = structuredClone(AJUSTES_DEFAULT);
  const neg = { ...d.negocio, ...(a?.negocio || {}) };
  if (neg.instagram === '@chevere3d') neg.instagram = '@chevere.3d';   // corrección de versiones anteriores
  if (!neg.email) neg.email = d.negocio.email;
  return { ...d, ...(a || {}), negocio: neg };
}

export async function guardarAjustes(a) {
  if (modo === 'nube') {
    const { error } = await sb.from('ajustes').upsert({ id: 'general', data: a });
    if (error) throw error;
  } else lsSet('ajustes', a);
}

// ── Backup ─────────────────────────────────────────────
export async function exportar() {
  const out = { app: 'chevere-panel', version: 1, fecha: new Date().toISOString(), ajustes: await leerAjustes() };
  for (const t of TABLAS) out[t] = (await listar(t)).map(({ _meta, ...r }) => r);
  return out;
}

export async function importar(json) {
  if (json.app !== 'chevere-panel') throw new Error('El archivo no es un backup del panel.');
  if (json.ajustes) await guardarAjustes(json.ajustes);
  for (const t of TABLAS) {
    const actuales = new Set((await listar(t)).map(r => r.id));
    for (const r of json[t] || []) {
      if (actuales.has(r.id)) await guardar(t, r);
      else { const { id, ...resto } = r; await guardar(t, resto); }
    }
  }
}

// ── Datos de ejemplo para el modo demo ─────────────────
function sembrarDemo2() {
  if (lsGet('sembrado2', false)) return;
  const ahora = new Date(); const iso = d => d.toISOString();
  const dia = n => { const d = new Date(ahora); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const fila = data => ({ id: uid(), data, created_by: null, updated_by: null, created_at: iso(ahora), updated_at: iso(ahora) });
  const prod = lsGet('productos', [])[0];
  const c1 = fila({ nombre: 'Lucía Fernández', whatsapp: '5492364000000', instagram: '@lu.fernandez', ciudad: 'Junín', notas: 'Le gustan los colores pastel.' });
  const c2 = fila({ nombre: 'Tienda Pixel', whatsapp: '5491100000000', instagram: '@pixel.store', ciudad: 'CABA', notas: 'Revende. Compra por cantidad.' });
  lsSet('clientes', [c1, c2]);
  const it = (desc, cant, precio, productoId = '') => ({ productoId, descripcion: desc, detalle: '', cantidad: cant, precio });
  lsSet('presupuestos', [fila({ numero: 1, clienteId: c2.id, fecha: dia(-2), canal: 'directo', validezDias: 7, plazoDias: 7, senia: 50, descuento: 10, envio: 0, estado: 'enviado', condiciones: 'Para confirmar el pedido se abona una seña; el saldo se paga al retirar. Los colores pueden variar levemente según el lote de filamento.',
    items: [it('Soporte joystick PS5', 6, 11800, prod?.id || ''), it('Llavero personalizado con logo', 20, 1500)], notas: '' })]);
  lsSet('pedidos', [
    fila({ numero: 1, clienteId: c1.id, fecha: dia(-3), entrega: dia(1), canal: 'directo', estado: 'imprimiendo', responsable: '', items: [it('Maceta geométrica M · rosa pastel', 2, 6500)], descuento: 0, envio: 0, pagos: [{ id: uid(), fecha: dia(-3), monto: 6500, medio: 'Transferencia', nota: 'Seña' }], notas: '' }),
    fila({ numero: 2, clienteId: c2.id, fecha: dia(-6), entrega: dia(-1), canal: 'directo', estado: 'listo', responsable: '', items: [it('Soporte joystick PS5', 3, 11800, prod?.id || '')], descuento: 0, envio: 2500, pagos: [], notas: 'Envío por moto.' }),
  ]);
  lsSet('sembrado2', true);
}

function sembrarDemo3() {
  if (lsGet('sembrado3', false)) return;
  const hoy = new Date(); const iso = d => d.toISOString();
  const dia = n => { const d = new Date(hoy); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const fila = (data, n) => ({ id: uid(), data, created_by: null, updated_by: null, created_at: iso(hoy), updated_at: iso(hoy) });
  const clis = lsGet('clientes', []); const prod = lsGet('productos', [])[0];
  const peds = lsGet('pedidos', []);
  let num = Math.max(0, ...peds.map(p => +p.data.numero || 0));
  const hist = [
    [-118, 'Llavero personalizado con logo', 30, 1500, 0, 'web'], [-95, 'Soporte joystick PS5', 2, 11800, 1, 'ml'], [-80, 'Maceta geométrica M', 3, 6500, 0, 'directo'],
    [-62, 'Soporte joystick PS5', 4, 11800, 1, 'directo'], [-48, 'Organizador de escritorio', 1, 14500, 0, 'feria'], [-33, 'Maceta geométrica M', 6, 6500, 1, 'ml'],
    [-20, 'Llavero personalizado con logo', 50, 1300, 1, 'directo'], [-9, 'Soporte joystick PS5', 2, 11800, 0, 'directo'],
  ];
  for (const [d, desc, cant, precio, ci, canal] of hist) {
    const tot = cant * precio;
    peds.push(fila({ numero: ++num, clienteId: clis[ci]?.id || '', fecha: dia(d), entrega: dia(d + 6), entregadoEn: dia(d + 5 + (num % 3 === 0 ? 2 : 0)), canal, estado: 'entregado', responsable: '',
      items: [{ productoId: desc.startsWith('Soporte') ? prod?.id || '' : '', descripcion: desc, detalle: '', cantidad: cant, precio }], descuento: 0, envio: 0, notas: '',
      pagos: [{ id: uid(), fecha: dia(d), monto: Math.round(tot / 2), medio: 'Transferencia', nota: 'Seña' }, { id: uid(), fecha: dia(d + 5), monto: tot - Math.round(tot / 2), medio: d % 2 ? 'Efectivo' : 'Mercado Pago', nota: 'Saldo' }] }));
  }
  lsSet('pedidos', peds);
  const g = (d, monto, categoria, descripcion, medio = 'Transferencia') => fila({ tipo: 'gasto', fecha: dia(d), monto, categoria, descripcion, medio });
  lsSet('movimientos', [
    g(-120, 72000, 'Filamento', '4 bobinas PLA Grilon3'), g(-100, 9800, 'Packaging', 'Cajas y bolsas'), g(-75, 26000, 'Filamento', 'PLA Bambu Lab azul'),
    g(-58, 15500, 'Repuestos', 'Boquillas y PEI'), g(-40, 21000, 'Filamento', 'PETG Printalot'), g(-30, 8500, 'Comisiones', 'Comisión Mercado Libre'),
    g(-15, 12000, 'Publicidad', 'Promoción en Instagram', 'Mercado Pago'), g(-4, 36000, 'Filamento', '2 bobinas PLA Grilon3'),
    fila({ tipo: 'ingreso', fecha: dia(-12), monto: 7800, categoria: 'Modelos digitales (Cults3D)', descripcion: 'Ventas del soporte en Cults3D', medio: 'Otro' }),
  ]);
  lsSet('sembrado3', true);
}

function sembrarDemo4() {
  if (lsGet('sembrado4', false)) return;
  const ahora = new Date().toISOString();
  const fila = data => ({ id: uid(), data, created_by: null, updated_by: null, created_at: ahora, updated_at: ahora });
  const imp = 'a1combo';
  lsSet('modelos', [
    fila({ nombre: 'Soporte joystick PS5 GTA VI', categoria: 'Gaming', etiquetas: 'ps5, gta, cartel', fuente: 'propio', licencia: 'propia', autor: 'ChéVere', url: '', archivo: '', impresoraId: imp, material: 'PLA', capa: 0.2, relleno: 15, soportes: 'Sin soportes', gramos: 80, horas: 3.3, unidades: 1, notas: 'Cartel en un color con pausas de filamento. Encastre solo para PS5.', favorito: true }),
    fila({ nombre: 'Maceta geométrica M', categoria: 'Deco', etiquetas: 'maceta, regalo', fuente: 'printables', licencia: 'atribucion', autor: 'Autor de ejemplo', url: 'https://www.printables.com/', archivo: '', impresoraId: imp, material: 'PLA', capa: 0.2, relleno: 10, soportes: 'Sin soportes', gramos: 95, horas: 4.5, unidades: 1, notas: 'Modo vaso no: queda frágil. Usar 3 perímetros.', favorito: false }),
    fila({ nombre: 'Organizador de cables', categoria: 'Organización', etiquetas: 'escritorio, cables', fuente: 'thingiverse', licencia: 'personal', autor: '', url: 'https://www.thingiverse.com/', archivo: '', impresoraId: 'ender3v3se', material: 'PETG', capa: 0.24, relleno: 20, soportes: 'Árbol', gramos: 40, horas: 1.8, unidades: 4, notas: '', favorito: false }),
    fila({ nombre: 'Llavero flexi dinosaurio', categoria: 'Llaveros', etiquetas: 'flexi, chicos', fuente: 'makerworld', licencia: 'desconocida', autor: '', url: 'https://makerworld.com/', archivo: '', impresoraId: imp, material: 'PLA', capa: 0.16, relleno: 15, soportes: 'Sin soportes', gramos: 12, horas: 0.9, unidades: 6, notas: 'Print-in-place: no mover la placa hasta que enfríe.', favorito: false }),
  ]);
  lsSet('sembrado4', true);
}

function sembrarDemo5() {
  if (lsGet('sembrado5', false)) return;
  const ahora = new Date().toISOString();
  const fila = data => ({ id: uid(), data, created_by: null, updated_by: null, created_at: ahora, updated_at: ahora });
  const ins = [
    fila({ nombre: 'Caja kraft 10×10', categoria: 'Packaging', precioPack: 15000, unidadesPack: 50, stock: 38, alerta: 10, notas: '' }),
    fila({ nombre: 'Bolsa celofán con cierre', categoria: 'Packaging', precioPack: 4000, unidadesPack: 100, stock: 8, alerta: 15, notas: '' }),
    fila({ nombre: 'Imán de neodimio 10×2', categoria: 'Ferretería', precioPack: 9000, unidadesPack: 100, stock: 140, alerta: 20, notas: '' }),
    fila({ nombre: 'Argolla de llavero', categoria: 'Ferretería', precioPack: 3000, unidadesPack: 100, stock: 75, alerta: 20, notas: '' }),
  ];
  lsSet('insumos', ins);
  const fil = lsGet('filamentos', []); const blanco = fil.find(f => f.data.color === 'Blanco')?.id || ''; const azul = fil.find(f => f.data.color === 'Azul')?.id || '';
  const calc = (h, m, g, extra = {}) => ({ impresoraId: 'a1combo', lineas: [{ filamentoId: blanco, gramos: g, precioKg: '' }], horas: h, minutos: m, unidades: 1, disenoHs: 0, disenoVentas: 1, postHs: 0.1, insumos: 0, packaging: 0, margen: 150, insumosLst: [{ insumoId: ins[0].id, cant: 1 }], ...extra });
  const prods = lsGet('productos', []);
  const modelo = lsGet('modelos', []).find(m => m.data.nombre === 'Maceta geométrica M');
  prods.push(fila({ nombre: 'Maceta geométrica', categoria: 'Deco', notas: 'Tres perímetros, sin modo vaso.', colores: ['Blanco', 'Rosa pastel', 'Azul'], fotos: [], stockMin: 3, modeloId: modelo?.id || '', precioFecha: ahora, historial: [],
    variantes: [
      { id: 'mS', nombre: 'S', calc: calc(2, 10, 45), precio: null, guardado: { costo: 1800, fecha: ahora }, stock: { 'Blanco': 2, 'Rosa pastel': 1 } },
      { id: 'mM', nombre: 'M', calc: calc(4, 30, 95), precio: null, guardado: { costo: 3200, fecha: ahora }, stock: { 'Blanco': 1 } },
      { id: 'mL', nombre: 'L', calc: calc(7, 45, 170, { lineas: [{ filamentoId: azul, gramos: 170, precioKg: '' }] }), precio: null, guardado: null, stock: {} },
    ] }));
  lsSet('productos', prods);
  lsSet('sembrado5', true);
}

function sembrarDemo() {
  try { sembrarDemo1(); sembrarDemo2(); sembrarDemo3(); sembrarDemo4(); sembrarDemo5(); } catch (e) { console.warn(e); }
}

function sembrarDemo1() {
  if (lsGet('sembrado', false)) return;
  const ahora = new Date().toISOString();
  const fila = data => ({ id: uid(), data, created_by: null, updated_by: null, created_at: ahora, updated_at: ahora });
  const fil = [
    { material: 'PLA', marca: 'Grilon3', color: 'Blanco', hex: '#f4f4f2', pesoInicial: 1000, restante: 820, tara: 230, precio: 18000, alerta: 150, compra: '2026-11-20' },
    { material: 'PLA', marca: 'Grilon3', color: 'Negro', hex: '#1b1b1b', pesoInicial: 1000, restante: 95, tara: 230, precio: 18000, alerta: 150, compra: '2026-10-02' },
    { material: 'PLA', marca: 'Bambu Lab', color: 'Azul', hex: '#0259dd', pesoInicial: 1000, restante: 1000, tara: 250, precio: 26000, alerta: 150, compra: '2026-12-05' },
    { material: 'PETG', marca: 'Printalot', color: 'Naranja', hex: '#ff6648', pesoInicial: 1000, restante: 430, tara: 240, precio: 21000, alerta: 150, compra: '2026-11-11' },
  ].map(fila);
  lsSet('filamentos', fil);
  const p = fila({
    nombre: 'Soporte joystick PS5', categoria: 'Gaming', notas: 'Cartel en un color con pausas de filamento.',
    calc: { impresoraId: 'a1combo', lineas: [{ filamentoId: fil[1].id, gramos: 68 }, { filamentoId: fil[0].id, gramos: 12 }], horas: 3, minutos: 20, unidades: 1, disenoHs: 0, disenoVentas: 1, postHs: 0.25, insumos: 0, packaging: 600, margen: '' },
  });
  lsSet('productos', [p]);
  lsSet('sembrado', true);
}
