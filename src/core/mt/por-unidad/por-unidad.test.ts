import { describe, expect, it } from 'vitest';
import { calcularPorUnidad } from './por-unidad';

describe('MT-7 Sistema por unidad', () => {
  it('cambio de base: 0,1 p.u. (100 MVA, 20 kV) → 0,01 p.u. en 10 MVA; 0,1·(10/100)·(20/22)² con 22 kV', () => {
    expect(calcularPorUnidad({ modo: 'cambio-base', Zpu: 0.1, SbV: 100e6, UbV: 20e3, SbN: 10e6, UbN: 20e3 }).valores.Zpu).toBeCloseTo(0.01, 12);
    expect(calcularPorUnidad({ modo: 'cambio-base', Zpu: 0.1, SbV: 100e6, UbV: 20e3, SbN: 10e6, UbN: 22e3 }).valores.Zpu).toBeCloseTo(0.01 * (20 / 22) ** 2, 12);
  });
  it('Zb = 20 000²/100 MVA = 4 Ω; Ib = 2 886,8 A; 0,4 Ω = 0,1 p.u.', () => {
    const r = calcularPorUnidad({ modo: 'ohm-a-pu', Z: 0.4, Sb: 100e6, Ub: 20e3 });
    expect(r.valores.Zb).toBeCloseTo(4, 12);
    expect(r.valores.Ib).toBeCloseTo(2886.75, 2);
    expect(r.valores.Zpu).toBeCloseTo(0.1, 12);
    expect(calcularPorUnidad({ modo: 'pu-a-ohm', Zpu: 0.1, Sb: 100e6, Ub: 20e3 }).valores.Zohm).toBeCloseTo(0.4, 12);
  });
});
