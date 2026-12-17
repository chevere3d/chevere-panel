// Trama generativa: reacomoda los trazos de la marca en una composición nueva.
// Los trazos no se escalan, así el grosor queda siempre homogéneo (como pide el manual).
import { TRAMA, TRAMA_GROSOR } from './brand.js';

function rng(seed) {           // mulberry32: misma semilla → misma composición
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

export const nuevaSemilla = () => Math.floor(Math.random() * 1e9);

/**
 * @param {object} o
 *  ancho/alto: proporción del área (en unidades del SVG, ~1 unidad = 1 px a 1200 de ancho)
 *  densidad: 0–1, cuántos trazos entran
 *  color, opacidad, semilla
 */
export function trama({ ancho = 1200, alto = 800, densidad = .55, color = 'var(--celeste)', opacidad = 1, semilla = nuevaSemilla(), clase = '' } = {}) {
  const r = rng(semilla);
  const puestos = [];
  const intentos = Math.round((ancho * alto) / 9000 * densidad);
  for (let i = 0; i < intentos; i++) {
    const t = TRAMA[Math.floor(r() * TRAMA.length)];
    const [bx, by, bw, bh] = t.b;
    const rad = Math.max(bw, bh) / 2 * .78;
    const x = -60 + r() * (ancho + 120), y = -60 + r() * (alto + 120);
    // evitar amontonar: deja que se toquen apenas
    if (puestos.some(p => Math.hypot(p.x - x, p.y - y) < (p.rad + rad) * .82)) continue;
    puestos.push({ x, y, rad, t, rot: Math.round(r() * 360), flip: r() < .5 ? -1 : 1 });
  }
  const g = puestos.map(({ x, y, t, rot, flip }) => {
    const [bx, by, bw, bh] = t.b;
    return `<path d="${t.d}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot}) scale(${flip} 1) translate(${-(bx + bw / 2).toFixed(1)} ${-(by + bh / 2).toFixed(1)})"/>`;
  }).join('');
  return `<svg class="trama ${clase}" viewBox="0 0 ${ancho} ${alto}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style="fill:none;stroke:${color};stroke-width:${TRAMA_GROSOR};opacity:${opacidad}">${g}</svg>`;
}
