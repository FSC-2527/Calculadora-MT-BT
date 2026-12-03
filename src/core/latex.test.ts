import { describe, expect, it } from 'vitest';
import katex from 'katex';
import type { Resultado } from './comun/tipos';
import { texMiles, unidadTex } from './comun/formato';
import { calcularMagnitudes } from './bt/magnitudes/magnitudes';
import { calcularSeccion } from './bt/seccion/seccion';
import { calcularCaidaTension } from './bt/caida-tension/caida-tension';
import { calcularCortocircuitoBT, calcularIccGuia } from './bt/cortocircuito/cortocircuito';
import { calcularProtecciones } from './bt/protecciones/protecciones';

/** Comprueba que todo el LaTeX generado por el motor se renderiza sin errores (como en la interfaz y el PDF). */
function comprobarLatex(r: Resultado<unknown>) {
  for (const p of r.pasos) {
    const t = [p.simbolo, p.formula, p.sustitucion].filter(Boolean).join(' = ') + ` = \\mathbf{${texMiles(p.valor)}}\\ ${unidadTex(p.unidad)}`;
    expect(() => katex.renderToString(t, { throwOnError: true, strict: 'ignore' }), `${p.id}: ${t}`).not.toThrow();
  }
  for (const c of r.comprobaciones) {
    expect(() => katex.renderToString(c.expresion, { throwOnError: true, strict: 'ignore' }), c.id).not.toThrow();
  }
}

describe('LaTeX del motor', () => {
  it.each([
    ['magnitudes', () => calcularMagnitudes({ sistema: 'trifasico', U: 400, P: 10_000, cosPhi: 0.85 })],
    ['magnitudes Q-cos', () => calcularMagnitudes({ sistema: 'monofasico', U: 230, Q: 1000, cosPhi: 0.8 })],
    ['sección aire', () => calcularSeccion({ sistema: 'trifasico', U: 400, P: 30_000, cosPhi: 0.9, L: 200, material: 'Cu', aislamiento: 'XLPE', metodo: 'B1', temperaturaAmbiente: 42, tramo: 'interior-otros', caidaPreviaPct: 1, agrupamiento: { circuitos: 3 }, factorAdicional: 0.9, conductoresParalelo: 2, temperaturaCaida: 'estimada' })],
    ['sección enterrada', () => calcularSeccion({ sistema: 'trifasico', U: 400, P: 150_000, cosPhi: 0.9, L: 300, material: 'Al', aislamiento: 'XLPE', metodo: 'enterrado', temperaturaAmbiente: 25, tramo: 'distribucion', agrupamiento: { circuitos: 2 }, tubo: 'mismo-tubo' })],
    ['caída', () => calcularCaidaTension({ sistema: 'trifasico', U: 400, P: 50_000, cosPhi: 0.85, L: 1100, material: 'Al', seccion: 6, tramo: 'LGA-concentrados', limitePct: 1, caidaPreviaPct: 0.5 })],
    ['cortocircuito', () => calcularCortocircuitoBT({ origen: { tipo: 'red-trafo', SkQmax: 500e6, Sr: 630e3, ukr: 4, Pkr: 6500, nTrafos: 2 }, tramos: [{ longitud: 50, material: 'Cu', seccion: 240, conductoresParalelo: 2 }] })],
    ['cortocircuito Icc', () => calcularCortocircuitoBT({ origen: { tipo: 'icc-conocida', Ik3: 12_000 } })],
    ['guía', () => calcularIccGuia({ tramos: [{ longitud: 20, material: 'Cu', seccion: 16 }, { longitud: 5, material: 'Al', seccion: 95 }] })],
    ['protecciones', () => calcularProtecciones({ tipo: 'IA-industrial', Ib: 180, In: 250, Ir: 200, Iz: 210, Im: 2000, IkMin: 2500, IkMax: 20_000, poderCorte: 25_000, cable: { material: 'Cu', aislamiento: 'XLPE', seccion: 95 }, tiempoDespeje: 0.05 })],
    ['protecciones fusible', () => calcularProtecciones({ tipo: 'fusible-gG', Ib: 50, In: 63, Iz: 80, IkMin: 400, IkMax: 9000, cable: { material: 'Al', aislamiento: 'PVC', seccion: 16 } })],
  ])('%s', (_n, f) => comprobarLatex(f()));
});
