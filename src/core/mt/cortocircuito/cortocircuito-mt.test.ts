import { describe, expect, it } from 'vitest';
import { calcularCortocircuitoMT } from './cortocircuito-mt';

/* Cálculo manual (UNE-EN 60909-0). 20 kV, S"kQ = 500 MVA, c = 1,1, R/X = 0,1. */
describe('MT-3 Cortocircuito MT', () => {
  it('en barras: I"k3 = S"kQ/(√3·Un) = 14 433,8 A; κ = 1,02 + 0,98·e^-0,3 = 1,7460', () => {
    const r = calcularCortocircuitoMT({ Un: 20000, SccRed: 500e6 });
    expect(r.pasos.find((p) => p.id === 'ZQ')!.valor).toBeCloseTo(0.88, 10);
    expect(r.valores.Ik3).toBeCloseTo(14433.76, 1);
    expect(r.valores.kappa).toBeCloseTo(1.746002, 5);
    expect(r.valores.ip).toBeCloseTo(1.746002 * Math.SQRT2 * 14433.76, 0);
    expect(r.valores.Ik2).toBeCloseTo(0.866025 * 14433.76, 0);
  });

  it('con 5 km de cable (0,125 + j0,11 Ω/km): R = 0,7126, X = 1,4256 → Zk = 1,5938 Ω → I"k3 = 7 969,5 A', () => {
    const r = calcularCortocircuitoMT({ Un: 20000, SccRed: 500e6, tramos: [{ longitud: 5, R: 0.125, X: 0.11 }], Icw: 16000 });
    const XQ = 0.88 / Math.sqrt(1.01);
    const Zk = Math.hypot(0.1 * XQ + 0.625, XQ + 0.55);
    expect(r.valores.Ik3).toBeCloseTo((1.1 * 20000) / (Math.sqrt(3) * Zk), 6);
    expect(r.valores.Ik3).toBeCloseTo(7969.5, 0);
    expect(r.cumple).toBe(true);
  });
});
