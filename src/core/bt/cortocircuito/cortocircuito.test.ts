import { describe, expect, it } from 'vitest';
import { calcularCortocircuitoBT, calcularIccGuia } from './cortocircuito';

/*
 * Caso A (cálculo manual según UNE-EN 60909-0): red MT con S"kQ = 500 MVA, transformador
 * 630 kVA, ukr = 4 %, Pkr = 6 500 W, UrT,BT = 420 V, Un = 400 V.
 *   ZQt = 1,1·420²/500·10⁶ = 0,38808 mΩ ; XQ = 0,995·ZQ ; RQ = 0,1·XQ
 *   ZT = 0,04·420²/630 000 = 11,2 mΩ ; RT = 6 500·420²/630 000² = 2,8889 mΩ ; XT = 10,8210 mΩ
 *   xT = XT/(U²/S) = 0,038646 ; KT = 0,95·1,1/(1 + 0,6·0,038646) = 1,02132
 *   Z1 = (0,0386 + 1,02132·2,8889) + j(0,3861 + 1,02132·10,8210) = 2,9891 + j11,4378 mΩ
 *   I"k3 = 1,1·400/(√3·11,8219 mΩ) = 21 488 A ; κ = 1,02 + 0,98·e^(−3·0,26134) = 1,4674 ; ip = 44,59 kA
 * Con un tramo de 50 m de Cu 240 mm² (R20 = 0,0754 Ω/km, X = 0,08 Ω/km):
 *   I"k3,max = 15 074 A
 *   Icc mínima con θe = 145 °C (kθ = 1,5), sin KT, cmin = 0,95 y ZQt calculada con cQ,min = 1,0:
 *   I"k2,min = 10 901 A ; I"k1,min (bucle fase-neutro 240 mm²) = 9 227 A
 */
describe('BT-4 Cortocircuito (UNE-EN 60909)', () => {
  const origen = { tipo: 'red-trafo', SkQmax: 500e6, Sr: 630e3, ukr: 4, Pkr: 6500, UrBT: 420 } as const;

  it('caso A: bornes BT del transformador', () => {
    const r = calcularCortocircuitoBT({ origen });
    const p = (id: string) => r.pasos.find((x) => x.id === id)!.valor;
    expect(p('ZQ')).toBeCloseTo(0.00038808, 8);
    expect(p('ZT')).toBeCloseTo(0.0112, 8);
    expect(p('RT')).toBeCloseTo(0.0028889, 7);
    expect(p('XT')).toBeCloseTo(0.010821, 6);
    expect(p('KT')).toBeCloseTo(1.02132, 5);
    expect(r.valores.IkMax).toBeCloseTo(21_488, 0);
    expect(r.valores.nodos[0]!.kappa).toBeCloseTo(1.4674, 4);
    expect(r.valores.ip).toBeCloseTo(44_594, 0);
  });

  it('caso A con tramo de 50 m Cu 240 mm²: Icc máx. y mín.', () => {
    const r = calcularCortocircuitoBT({ origen, tramos: [{ nombre: 'LGA', longitud: 50, material: 'Cu', seccion: 240, reactancia: 0.08 }] });
    expect(r.valores.nodos).toHaveLength(2);
    expect(r.valores.nodos[1]!.nombre).toBe('LGA');
    expect(r.valores.IkMax).toBeCloseTo(15_074, 0);
    expect(r.valores.nodos[1]!.Ik2min).toBeCloseTo(10_901, 0);
    expect(r.valores.nodos[1]!.Ik1min).toBeCloseTo(9_227, 0);
    expect(r.valores.IkMin).toBeCloseTo(9_227, 0);
  });

  it('la Icc decrece aguas abajo y la mínima es menor que la máxima en todos los nodos', () => {
    const r = calcularCortocircuitoBT({
      origen,
      tramos: [
        { longitud: 30, material: 'Al', seccion: 240 },
        { longitud: 25, material: 'Cu', seccion: 16, seccionRetorno: 16 },
        { longitud: 20, material: 'Cu', seccion: 2.5 },
      ],
    });
    const n = r.valores.nodos;
    for (let i = 1; i < n.length; i++) expect(n[i]!.Ik3max).toBeLessThan(n[i - 1]!.Ik3max);
    for (const x of n) {
      expect(x.Ik1min).toBeLessThan(x.Ik3max);
      expect(x.Ik2min).toBeLessThan(x.Ik3max);
    }
  });

  it('dos transformadores en paralelo aumentan la Icc', () => {
    const uno = calcularCortocircuitoBT({ origen });
    const dos = calcularCortocircuitoBT({ origen: { ...origen, nTrafos: 2 } });
    expect(dos.valores.IkMax).toBeGreaterThan(1.8 * uno.valores.IkMax);
  });

  /*
   * Caso B: Icc conocida en el origen (dato de la distribuidora) = 10 kA.
   *   En el origen I"k3,max = 10 kA ; I"k2,min = (0,95/1,1)·(√3/2)·10 000 = 7 479 A
   */
  it('caso B: origen por Icc conocida', () => {
    const r = calcularCortocircuitoBT({ origen: { tipo: 'icc-conocida', Ik3: 10_000 } });
    expect(r.valores.IkMax).toBeCloseTo(10_000, 6);
    expect(r.valores.nodos[0]!.Ik2min).toBeCloseTo((0.95 / 1.1) * (Math.sqrt(3) / 2) * 10_000, 3);
  });

  it('origen por impedancia', () => {
    const r = calcularCortocircuitoBT({ origen: { tipo: 'impedancia', R: 0.003, X: 0.01 } });
    expect(r.valores.IkMax).toBeCloseTo((1.1 * 400) / (Math.sqrt(3) * Math.hypot(0.003, 0.01)), 6);
  });

  it('valida datos de transformador incoherentes (RT ≥ ZT)', () => {
    expect(() => calcularCortocircuitoBT({ origen: { ...origen, ukr: 1, Pkr: 50_000 } })).toThrow(/incoherentes/);
  });

  /*
   * Caso C — ejemplo resuelto de la Guía Técnica de Aplicación del REBT, Anexo 3 (sep. 2003, rev. 1):
   *   DI de Cu 10 mm², 15 m: R = 0,018·(15·2/10) = 0,054 Ω
   *   LGA de 95 mm², 25 m:   R = 0,018·(25·2/95) = 0,0095 Ω
   *   R = 0,0635 Ω ; Icc = 0,8·230/0,0635 = 2 898 A (la Guía redondea R; sin redondeo 2 898,8 A)
   */
  it('caso C: ejemplo de la Guía-BT Anexo 3 → 2 898 A', () => {
    const r = calcularIccGuia({ tramos: [
      { nombre: 'DI', longitud: 15, material: 'Cu', seccion: 10 },
      { nombre: 'LGA', longitud: 25, material: 'Cu', seccion: 95 },
    ] });
    expect(r.pasos.find((p) => p.id === 'R1')!.valor).toBeCloseTo(0.054, 9);
    expect(r.pasos.find((p) => p.id === 'R2')!.valor).toBeCloseTo(0.0095, 4);
    expect(r.valores.R).toBeCloseTo(0.0635, 4);
    expect(Math.floor(r.valores.Icc)).toBe(2898);
  });

  it('Guía-BT: aluminio con ρ = 0,029 y validación de tramos', () => {
    const r = calcularIccGuia({ tramos: [{ longitud: 10, material: 'Al', seccion: 16 }] });
    expect(r.valores.R).toBeCloseTo((0.029 * 20) / 16, 12);
    expect(() => calcularIccGuia({ tramos: [] })).toThrow(/al menos un tramo/);
  });
});
