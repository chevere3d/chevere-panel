// Lógica de costos y precios. Todo en pesos, por unidad vendida.

export const AJUSTES_DEFAULT = {
  tarifaKwh: 150,          // $ por kWh (revisar en la factura de luz)
  valorHora: 5000,         // $ por hora de trabajo propio
  margen: 60,              // % de ganancia sobre el costo
  desperdicio: 5,          // % extra de filamento (purgas, soportes, pruebas)
  fallos: 5,               // % de impresiones que salen mal
  redondeo: 100,           // redondear precios hacia arriba a múltiplos de... (si no se usa vitrina)
  vitrina: true,           // precios que terminan en 90 / 490 / 990
  margenMin: 20,           // % mínimo de ganancia antes de avisar (descuentos, precio a mano)
  tramos: [                // descuento automático por cantidad
    { desde: 5, desc: 5 }, { desde: 10, desc: 10 }, { desde: 25, desc: 15 },
  ],
  impresoras: [
    { id: 'ender3v3se', nombre: 'Ender 3 V3 SE', watts: 120, precio: 350000, vidaUtilHs: 4000, repuestosHora: 15 },
    { id: 'a1combo', nombre: 'Bambu Lab A1 combo', watts: 95, precio: 900000, vidaUtilHs: 5000, repuestosHora: 20 },
  ],
  negocio: {
    whatsapp: '', instagram: '@chevere.3d', email: 'chevere3d@gmail.com', ciudad: '',
    alias: '',                 // alias para transferencias (se muestra en el presupuesto)
    validezDias: 7, plazoDias: 7, senia: 50,
    condiciones: 'Para confirmar el pedido se abona una seña; el saldo se paga al retirar. Los tiempos de producción corren desde la confirmación. Los colores pueden variar levemente según el lote de filamento.',
  },
  canales: [
    { id: 'directo', nombre: 'Instagram / WhatsApp', comision: 0, cargoFijo: 0 },
    { id: 'ml', nombre: 'Mercado Libre', comision: 15, cargoFijo: 0 },
    { id: 'feria', nombre: 'Ferias / local', comision: 0, cargoFijo: 0 },
    { id: 'web', nombre: 'Tienda web', comision: 6, cargoFijo: 0 },
  ],
};

export const CALC_VACIO = () => ({
  impresoraId: '',
  lineas: [{ filamentoId: '', gramos: '', precioKg: '' }],
  horas: '', minutos: '',
  unidades: 1,          // piezas que salen en esa impresión
  disenoHs: 0,          // horas de diseño/modelado
  disenoVentas: 1,      // entre cuántas ventas se reparte el diseño
  postHs: 0,            // horas de postprocesado por pieza
  insumosLst: [],       // [{ insumoId, cant }] insumos guardados, por pieza
  insumos: 0,           // otros gastos por pieza ($ libre)
  packaging: 0,         // (versiones viejas) se suma a "otros gastos"
  margen: '',           // vacío = usar el de ajustes
});

const n = v => (isFinite(+v) ? +v : 0);

export function precioKg(f) {
  if (!f) return 0;
  const kg = n(f.pesoInicial) / 1000;
  return kg > 0 ? n(f.precio) / kg : 0;
}

export function redondear(v, paso) {
  paso = n(paso);
  return paso > 0 ? Math.ceil(v / paso) * paso : Math.round(v);
}

// Precio "de vitrina": sube al próximo precio que termina en 90 / 490 / 990
export function precioVitrina(v) {
  if (v <= 0) return 0;
  if (v < 1000) return Math.ceil(v / 50) * 50;
  if (v < 10000) return Math.ceil((v + 10) / 100) * 100 - 10;
  if (v < 100000) return Math.ceil((v + 10) / 500) * 500 - 10;
  return Math.ceil((v + 100) / 5000) * 5000 - 100;
}
export const redondearPrecio = (v, aj) => (aj.vitrina ? precioVitrina(v) : redondear(v, aj.redondeo));
export const costoInsumo = i => (i ? n(i.precioPack) / Math.max(1, n(i.unidadesPack) || 1) : 0);
export function descuentoPorCantidad(cant, aj) {
  return (aj.tramos || []).filter(t => n(cant) >= n(t.desde)).reduce((a, t) => Math.max(a, n(t.desc)), 0);
}

// opts.precioFijo: precio del primer canal puesto a mano. Los demás canales se ajustan
// para que dejen la misma ganancia que ese precio.
export function calcular(inp, aj, filamentos = [], insumos = [], opts = {}) {
  const imp = aj.impresoras.find(i => i.id === inp.impresoraId) || aj.impresoras[0] || {};
  const horas = n(inp.horas) + n(inp.minutos) / 60;
  const unidades = Math.max(1, n(inp.unidades) || 1);

  let materialTotal = 0, gramosTotal = 0;
  for (const l of inp.lineas || []) {
    const f = filamentos.find(x => x.id === l.filamentoId);
    const pk = f ? precioKg(f) : n(l.precioKg);
    materialTotal += n(l.gramos) / 1000 * pk;
    gramosTotal += n(l.gramos);
  }
  materialTotal *= 1 + n(aj.desperdicio) / 100;

  const luzTotal = horas * n(imp.watts) / 1000 * n(aj.tarifaKwh);
  const desgasteTotal = horas * (n(imp.precio) / Math.max(1, n(imp.vidaUtilHs)) + n(imp.repuestosHora));
  const fallosTotal = (materialTotal + luzTotal + desgasteTotal) * n(aj.fallos) / 100;

  const c = {
    material: materialTotal / unidades,
    luz: luzTotal / unidades,
    desgaste: desgasteTotal / unidades,
    fallos: fallosTotal / unidades,
    manoObra: (n(inp.disenoHs) / Math.max(1, n(inp.disenoVentas) || 1) + n(inp.postHs)) * n(aj.valorHora),
    insumos: n(inp.insumos) + n(inp.packaging) + (inp.insumosLst || []).reduce((a, l) => a + costoInsumo(insumos.find(i => i.id === l.insumoId)) * n(l.cant), 0),
  };
  const costo = Object.values(c).reduce((a, b) => a + b, 0);
  const margen = inp.margen === '' || inp.margen == null ? n(aj.margen) : n(inp.margen);
  const base = costo * (1 + margen / 100);

  const com = ch => Math.min(95, n(ch.comision)) / 100;
  const fijo = n(opts.precioFijo) > 0 ? n(opts.precioFijo) : 0;
  const ch0 = aj.canales[0] || { comision: 0, cargoFijo: 0 };
  const ganRef = fijo ? fijo * (1 - com(ch0)) - n(ch0.cargoFijo) - costo : 0;
  const canales = aj.canales.map((ch, i) => {
    const sugerido = redondearPrecio((base + n(ch.cargoFijo)) / (1 - com(ch)), aj);
    const precio = !fijo ? sugerido : i === 0 ? fijo : redondearPrecio((costo + ganRef + n(ch.cargoFijo)) / (1 - com(ch)), aj);
    const neto = precio * (1 - com(ch)) - n(ch.cargoFijo);
    return { ...ch, precio, sugerido, ganancia: neto - costo, margenReal: costo ? (neto - costo) / costo * 100 : 0 };
  });

  return {
    componentes: c, costo, margen, base, canales, fijo: !!fijo,
    horas, unidades, gramos: gramosTotal / unidades,
    impresora: imp.nombre || '—',
    completo: gramosTotal > 0 && horas > 0,
  };
}
