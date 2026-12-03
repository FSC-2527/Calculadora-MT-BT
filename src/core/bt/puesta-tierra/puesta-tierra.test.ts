import { describe, expect, it } from 'vitest';
import { calcularPuestaTierra } from './puesta-tierra';

/* Fórmulas de la tabla 5 de la ITC-BT-18 y RA·IΔn ≤ UL (ITC-BT-24). Cálculo manual. */
describe('BT-9 Puesta a tierra', () => {
  it('pica de 2 m en ρ = 100 Ω·m → 50 Ω; dos picas → 25 Ω', () => {
    expect(calcularPuestaTierra({ resistividad: 100, electrodos: [{ tipo: 'pica', dimension: 2 }] }).valores.R).toBeCloseTo(50, 10);
    expect(calcularPuestaTierra({ resistividad: 100, electrodos: [{ tipo: 'pica', dimension: 2, cantidad: 2 }] }).valores.R).toBeCloseTo(25, 10);
  });
  it('conductor de 40 m → 2·100/40 = 5 Ω; placa de 4 m de perímetro → 0,8·100/4 = 20 Ω; conjunto 4 Ω', () => {
    const r = calcularPuestaTierra({ resistividad: 100, electrodos: [{ tipo: 'conductor', dimension: 40 }, { tipo: 'placa', dimension: 4 }] });
    expect(r.pasos.find((p) => p.id === 'R1')!.valor).toBeCloseTo(5, 10);
    expect(r.pasos.find((p) => p.id === 'R2')!.valor).toBeCloseTo(20, 10);
    expect(r.valores.R).toBeCloseTo(4, 10);
  });
  it('TT con diferencial 30 mA: Rmax = 50/0,03 = 1 666,7 Ω → CUMPLE; local conductor con 300 mA y 100 Ω → NO CUMPLE', () => {
    const r = calcularPuestaTierra({ resistividad: 100, electrodos: [{ tipo: 'pica', dimension: 2 }], IDn: 0.03 });
    expect(r.valores.Rmax).toBeCloseTo(1666.67, 2);
    expect(r.cumple).toBe(true);
    const r2 = calcularPuestaTierra({ resistividad: 200, electrodos: [{ tipo: 'pica', dimension: 2 }], IDn: 0.3, emplazamiento: 'conductor' });
    expect(r2.valores.Rmax).toBeCloseTo(80, 10);
    expect(r2.cumple).toBe(false);
  });
  it('separación del CT: 200·300/(2π·1 200) = 7,96 m; con ρ = 50 Ω·m → 15 m', () => {
    expect(calcularPuestaTierra({ resistividad: 200, electrodos: [{ tipo: 'pica', dimension: 2 }], IdCT: 300 }).valores.separacionCT).toBeCloseTo(7.958, 3);
    expect(calcularPuestaTierra({ resistividad: 50, electrodos: [{ tipo: 'pica', dimension: 2 }], IdCT: 300 }).valores.separacionCT).toBe(15);
  });
});
