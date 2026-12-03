import { describe, expect, it } from 'vitest';
import { calcularCaidaMT } from './caida-perdidas';

/* Cálculo manual: 20 kV, 2 MW, cos φ 0,9, 10 km, R = 0,125 Ω/km, X = 0,11 Ω/km. */
describe('MT-2 Caída de tensión y pérdidas MT', () => {
  const r = calcularCaidaMT({ U: 20000, P: 2e6, cosPhi: 0.9, L: 10, R: 0.125, X: 0.11, limitePct: 5 });
  it('I = 64,15 A; ΔU = 178,3 V (0,891 %); pérdidas 15,43 kW (0,772 %)', () => {
    expect(r.valores.I).toBeCloseTo(64.150, 3);
    expect(r.valores.deltaU).toBeCloseTo(178.27, 1);
    expect(r.valores.deltaUPct).toBeCloseTo(0.8914, 3);
    expect(r.valores.perdidas).toBeCloseTo(15432, 0);
    expect(r.valores.perdidasPct).toBeCloseTo(0.7716, 3);
    expect(r.cumple).toBe(true);
  });
  it('X por geometría: DMG 1 m, r 7 mm → 0,3275 Ω/km', () => {
    const g = calcularCaidaMT({ U: 20000, P: 1e6, cosPhi: 0.9, L: 1, R: 0.3, DMG: 1, radio: 0.007 });
    expect(g.valores.X).toBeCloseTo(0.32747, 4);
  });
  it('LA-110 (116,2 mm² Al-acero 30+7): δ = 2,988 A/mm² × 116,2 × 0,916 = 318,0 A (ITC-LAT 07 tabla 11)', () => {
    const l = calcularCaidaMT({ U: 20000, P: 2e6, cosPhi: 0.9, L: 10, R: 0.3, X: 0.4, conductorDesnudo: { material: 'Al', seccion: 116.2, composicion: '30+7' } });
    expect(l.valores.Iadm).toBeCloseTo(318.04, 1);
  });
});
