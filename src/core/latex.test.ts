import { describe, expect, it } from 'vitest';
import { renderToString } from 'katex';
import type { Resultado } from './comun/tipos';
import { texMiles, unidadTex } from './comun/formato';
import { calcularMagnitudes } from './bt/magnitudes/magnitudes';
import { calcularSeccion } from './bt/seccion/seccion';
import { calcularCaidaTension } from './bt/caida-tension/caida-tension';
import { calcularCortocircuitoBT, calcularIccGuia } from './bt/cortocircuito/cortocircuito';
import { calcularProtecciones } from './bt/protecciones/protecciones';
import { calcularConductorProteccion } from './bt/conductor-proteccion/conductor-proteccion';
import { calcularPrevisionCargas } from './bt/prevision-cargas/prevision-cargas';
import { calcularReactiva } from './bt/reactiva/reactiva';
import { calcularPuestaTierra } from './bt/puesta-tierra/puesta-tierra';
import { calcularTubos } from './bt/tubos/tubos';
import { calcularIntensidadMT } from './mt/intensidad-admisible/intensidad-admisible-mt';
import { calcularSolicitacion } from './mt/solicitacion-termica/solicitacion-termica';
import { calcularCortocircuitoMT } from './mt/cortocircuito/cortocircuito-mt';
import { calcularCaidaMT } from './mt/caida-perdidas/caida-perdidas';
import { calcularTransformador } from './mt/transformadores/transformadores';
import { calcularTierraCT } from './mt/tierra-ct/tierra-ct';
import { calcularPorUnidad } from './mt/por-unidad/por-unidad';

/** Comprueba que todo el LaTeX generado por el motor se renderiza sin errores (como en la interfaz y el PDF). */
function comprobarLatex(r: Resultado<unknown>) {
  for (const p of r.pasos) {
    const t = [p.simbolo, p.formula, p.sustitucion].filter(Boolean).join(' = ') + ` = \\mathbf{${texMiles(p.valor)}}\\ ${unidadTex(p.unidad)}`;
    expect(() => renderToString(t, { throwOnError: true, strict: 'ignore' }), `${p.id}: ${t}`).not.toThrow();
    // «\;» mal escapado en el código fuente llega como « ;» y se pierde el espacio LaTeX
    expect(t, `${p.id}: espacio LaTeX mal escapado`).not.toMatch(/ ;\(/);
  }
  for (const c of r.comprobaciones) {
    expect(() => renderToString(c.expresion, { throwOnError: true, strict: 'ignore' }), c.id).not.toThrow();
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
    ['PE y neutro', () => calcularConductorProteccion({ seccionFase: 95, materialPE: 'Al', instalacion: 'lga', Ik: 5000, t: 0.2, seccionPEProyecto: 50 })],
    ['previsión', () => calcularPrevisionCargas({ viviendas: [{ cantidad: 25, potencia: 5750 }], serviciosGenerales: 1000, locales: [{ superficie: 80 }], garajes: [{ superficie: 300 }], plazasVE: 20 })],
    ['reactiva', () => calcularReactiva({ P: 100_000, cosPhi1: 0.8 })],
    ['tierra BT', () => calcularPuestaTierra({ resistividad: 200, electrodos: [{ tipo: 'pica', dimension: 2, cantidad: 2 }, { tipo: 'placa', dimension: 4 }], IDn: 0.03, IdCT: 300 })],
    ['tubos', () => calcularTubos({ canalizacion: 'empotrada', grupos: [{ seccion: 16, cantidad: 3, diametro: 10 }, { seccion: 10, cantidad: 1, diametro: 8 }] })],
    ['MT Iz', () => calcularIntensidadMT({ seccion: 240, temperatura: 55, resistividadTermica: 2, profundidad: 1.2, ternas: 3, separacion: 0.2, factorAdicional: 0.9, Ib: 200 })],
    ['MT solicitación', () => calcularSolicitacion({ seccion: 150, t: 0.5, Icc: 12000, thetaInicial: 60, pantalla: { seccion: 16, Icc: 1000 } })],
    ['MT Icc', () => calcularCortocircuitoMT({ Un: 20000, SccRed: 350e6, tramos: [{ longitud: 3, R: 0.125, X: 0.11 }], Icw: 16000 })],
    ['MT caída', () => calcularCaidaMT({ U: 20000, P: 2e6, cosPhi: 0.9, L: 10, R: 0.3, DMG: 1.2, radio: 0.007, conductorDesnudo: { material: 'Al', seccion: 116.2, composicion: '30+7' } })],
    ['MT trafo', () => calcularTransformador({ S: 630e3, U1: 20000, U2: 420, ucc: 4, P0: 600, Pk: 6500, C: 0.8, SccRed: 500e6 })],
    ['MT tierra CT', () => calcularTierraCT({ U: 20000, neutro: { tipo: 'imax', Imax: 400 }, resistividad: 150, Kr: 0.1, Kp: 0.02, Kc: 0.05, rele: { tipo: 'dependiente', curva: 'normal-inversa', Ia: 50, kv: 0.2 }, reenganche: { tipo: 'independiente', t: 0.2 }, espesorSuperficial: 0.1, KrNeutro: 0.2, factorReduccion: 0.8 })],
    ['MT tierra aislado', () => calcularTierraCT({ U: 20000, neutro: { tipo: 'aislado', Imax: 50 }, resistividad: 150, Kr: 0.1, Kp: 0.02, Kc: 0.05, rele: { tipo: 'independiente', t: 1 } })],
    ['MT p.u.', () => calcularPorUnidad({ modo: 'cambio-base', Zpu: 0.1, SbV: 100e6, UbV: 20e3, SbN: 10e6, UbN: 22e3 })],
  ])('%s', (_n, f) => comprobarLatex(f()));
});
