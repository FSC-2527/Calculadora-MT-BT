import { describe, expect, it } from 'vitest';
import { calcularReactiva } from './reactiva';

/*
 * Cálculo manual: P = 100 kW, cos φ 0,80 → 0,95, 400 V, 50 Hz.
 * tan φ1 = 0,75 ; tan φ2 = 0,32868 ; Qc = 42 131,6 var → batería 50 kvar
 * cos φ' = 100/√(100² + 25²) = 0,97014 ; C_Δ = 42 131,6/(3·2π·50·400²) = 279,4 µF
 */
describe('BT-8 Compensación de reactiva', () => {
  const r = calcularReactiva({ P: 100_000, cosPhi1: 0.8, cosPhi2: 0.95 });
  it('Qc y batería', () => {
    expect(r.valores.Qc).toBeCloseTo(42131.6, 0);
    expect(r.valores.bateria).toBe(50_000);
    expect(r.valores.cosPhiReal).toBeCloseTo(0.97014, 4);
    expect(r.cumple).toBe(true);
  });
  it('capacidad e intensidades', () => {
    expect(r.valores.C * 1e6).toBeCloseTo(279.4, 1);
    expect(r.valores.Ic).toBeCloseTo(60.81, 2);
    expect(r.valores.I1).toBeCloseTo(180.42, 2);
    expect(r.valores.I2).toBeCloseTo(151.93, 2);
  });
  it('estrella: C_Y = 3·C_Δ', () => {
    const y = calcularReactiva({ P: 100_000, cosPhi1: 0.8, cosPhi2: 0.95, conexion: 'estrella' });
    expect(y.valores.C).toBeCloseTo(3 * r.valores.C, 12);
  });
  it('objetivo menor que el inicial → error', () => {
    expect(() => calcularReactiva({ P: 1000, cosPhi1: 0.9, cosPhi2: 0.85 })).toThrow();
  });
});
