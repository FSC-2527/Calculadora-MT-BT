import { describe, expect, it } from 'vitest';
import { calcularMagnitudes } from './magnitudes';
import { ErrorEntrada } from '../../comun/validacion';

/*
 * Casos resueltos a mano (fuente: cálculo manual, fórmulas del triángulo de potencias).
 * Caso A — trifásico 400 V, P = 10 kW, cos φ = 0,85:
 *   S = 10 000/0,85 = 11 764,7 VA ; I = 11 764,7/(√3·400) = 16,98 A
 *   tan φ = tan(arccos 0,85) = 0,61974 ; Q = 6 197,4 var
 */
describe('BT-1 Magnitudes básicas', () => {
  it('caso A: trifásico desde P y cos φ (cálculo manual)', () => {
    const r = calcularMagnitudes({ sistema: 'trifasico', U: 400, P: 10_000, cosPhi: 0.85 });
    expect(r.valores.S).toBeCloseTo(11_764.7, 1);
    expect(r.valores.I).toBeCloseTo(16.98, 2);
    expect(r.valores.Q).toBeCloseTo(6_197.4, 1);
    expect(r.valores.phiGrados).toBeCloseTo(31.79, 2);
    expect(r.pasos.map((p) => p.id)).toEqual(['S', 'Q', 'I', 'phi']);
  });

  it('caso B: monofásico 230 V desde I = 10 A y cos φ = 0,9 → S = 2300 VA, P = 2070 W, Q = 1002,5 var', () => {
    const r = calcularMagnitudes({ sistema: 'monofasico', U: 230, I: 10, cosPhi: 0.9 });
    expect(r.valores.S).toBeCloseTo(2300, 6);
    expect(r.valores.P).toBeCloseTo(2070, 6);
    expect(r.valores.Q).toBeCloseTo(1002.55, 1);
  });

  it('desde P y Q (3-4-5): P = 3 kW, Q = 4 kvar → S = 5 kVA, cos φ = 0,6', () => {
    const r = calcularMagnitudes({ sistema: 'trifasico', U: 400, P: 3000, Q: 4000 });
    expect(r.valores.S).toBeCloseTo(5000, 6);
    expect(r.valores.cosPhi).toBeCloseTo(0.6, 9);
    expect(r.valores.I).toBeCloseTo(5000 / (Math.sqrt(3) * 400), 9);
  });

  it.each([
    [{ S: 5000, P: 3000 }],
    [{ S: 5000, Q: 4000 }],
    [{ S: 5000, cosPhi: 0.6 }],
    [{ Q: 4000, cosPhi: 0.6 }],
    [{ I: 5000 / (Math.sqrt(3) * 400), P: 3000 }],
    [{ I: 5000 / (Math.sqrt(3) * 400), Q: 4000 }],
  ])('todas las combinaciones dan el mismo triángulo 3-4-5 (%o)', (datos) => {
    const r = calcularMagnitudes({ sistema: 'trifasico', U: 400, ...datos });
    expect(r.valores.P).toBeCloseTo(3000, 6);
    expect(r.valores.Q).toBeCloseTo(4000, 6);
    expect(r.valores.S).toBeCloseTo(5000, 6);
  });

  it('carga capacitiva: Q y φ negativos', () => {
    const r = calcularMagnitudes({ sistema: 'trifasico', U: 400, P: 3000, Q: 4000, caracter: 'capacitivo' });
    expect(r.valores.Q).toBeCloseTo(-4000, 6);
    expect(r.valores.phiGrados).toBeLessThan(0);
    expect(r.avisos.some((a) => a.nivel === 'info')).toBe(true);
  });

  it('valida: exige exactamente dos magnitudes', () => {
    expect(() => calcularMagnitudes({ sistema: 'trifasico', U: 400, P: 1000 })).toThrow(ErrorEntrada);
    expect(() => calcularMagnitudes({ sistema: 'trifasico', U: 400, P: 1, Q: 1, S: 2 })).toThrow(ErrorEntrada);
  });

  it('valida: S e I no son independientes; P ≤ S; cos φ en (0,1]', () => {
    expect(() => calcularMagnitudes({ sistema: 'trifasico', U: 400, S: 1000, I: 2 })).toThrow(/independientes/);
    expect(() => calcularMagnitudes({ sistema: 'trifasico', U: 400, S: 1000, P: 2000 })).toThrow(/mayor que S/);
    expect(() => calcularMagnitudes({ sistema: 'trifasico', U: 400, P: 1000, cosPhi: 1.2 })).toThrow(/cos φ/);
    expect(() => calcularMagnitudes({ sistema: 'trifasico', U: -400, P: 1000, cosPhi: 0.9 })).toThrow(/mayor que 0/);
  });
});
