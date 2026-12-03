import { describe, expect, it } from 'vitest';
import { calcularTransformador } from './transformadores';

/*
 * Contraste de intensidades: FYZ30000 (e-distribución) tablas 5 y 9: 630 kVA → 18,2 A a 20 kV y 910 A a 400 V.
 * Resto: cálculo manual (P0 = 600 W, Pk = 6 500 W, ucc = 4 %, C = 0,75, cos φ = 0,9).
 */
describe('MT-5 Transformadores', () => {
  const r = calcularTransformador({ S: 630e3, U1: 20000, U2: 400, ucc: 4, P0: 600, Pk: 6500, C: 0.75, cosPhi: 0.9 });
  it('intensidades asignadas (FYZ30000)', () => {
    expect(Math.round(r.valores.I1n * 10) / 10).toBe(18.2);
    expect(Math.round(r.valores.I2n)).toBe(909);
    expect(r.valores.Icc2RedInfinita).toBeCloseTo(22733, 0);
  });
  it('pérdidas 4 256 W, rendimiento 99,009 %, caída 1,986 %', () => {
    expect(r.valores.perdidas).toBeCloseTo(4256.25, 6);
    expect(r.valores.rendimiento).toBeCloseTo(99.0090, 3);
    expect(r.valores.caidaPct).toBeCloseTo(1.98564, 4);
    expect(r.valores.Cmax).toBeCloseTo(Math.sqrt(600 / 6500), 10);
  });
  it('con red de 500 MVA: I"k = 1,05·400/(√3·(0,000352 + 0,0101587)) = 23 070 A', () => {
    const x = calcularTransformador({ S: 630e3, U1: 20000, U2: 400, ucc: 4, SccRed: 500e6 });
    expect(x.valores.Icc2).toBeCloseTo(23070, -1);
  });
});
