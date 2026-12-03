import { describe, expect, it } from 'vitest';
import { calcularSeccion } from './seccion';

/*
 * Casos con X = 0,08 Ω/km explícita.
 * Caso A (cálculo manual): circuito trifásico 400 V, P = 30 kW, cos φ = 0,9, L = 50 m,
 * Cu XLPE, método B1, 40 °C, instalación interior (no vivienda) — demás usos (5 %), caída previa 1 %.
 *   Ib = 30 000/(√3·400·0,9) = 48,11 A
 *   Térmico: 6 mm² → 48·0,91 = 43,68 A < 48,11 ; 10 mm² → 66·0,91 = 60,06 A ≥ 48,11 → S_term = 10 mm²
 *   Caída (10 mm², 90 °C): R90 = 1,83·1,2751 = 2,33343 Ω/km ; R·cos+X·sen = 2,10009 + 0,03487 = 2,13496
 *   ΔU = √3·48,11·0,05·2,13496 = 8,8957 V → 2,224 % ; acumulada 3,224 % ≤ 5 % → S = 10 mm²
 */
describe('BT-2 Sección de conductores', () => {
  const base = {
    sistema: 'trifasico', U: 400, P: 30_000, cosPhi: 0.9, material: 'Cu', aislamiento: 'XLPE',
    metodo: 'B1', temperaturaAmbiente: 40, tramo: 'interior-otros', caidaPreviaPct: 1, reactancia: 0.08,
  } as const;

  it('caso A: gobierna el criterio térmico', () => {
    const r = calcularSeccion({ ...base, L: 50 });
    expect(r.valores.Ib).toBeCloseTo(48.1125, 3);
    expect(r.valores.seccionTermica).toBe(10);
    expect(r.valores.seccionCaida).toBeLessThanOrEqual(10);
    expect(r.valores.seccion).toBe(10);
    expect(r.valores.iz).toBeCloseTo(60.06, 6);
    expect(r.valores.deltaUPct).toBeCloseTo(2.2239, 3);
    expect(r.valores.deltaUAcumuladaPct).toBeCloseTo(3.2239, 3);
    expect(r.cumple).toBe(true);
  });

  /*
   * Caso B: igual con L = 200 m. ΔU acumulada admisible = 5 − 1 = 4 %.
   *   16 mm²: R90 = 1,466365 → (1,31973 + 0,03487)·83,333·0,2 = 22,577 V → 5,64 % + 1 > 5 ✗
   *   25 mm²: R90 = 0,927008 → (0,83431 + 0,03487)·83,333·0,2 = 14,486 V → 3,62 % + 1 = 4,62 ≤ 5 ✓
   */
  it('caso B: gobierna la caída de tensión', () => {
    const r = calcularSeccion({ ...base, L: 200 });
    expect(r.valores.seccionTermica).toBe(10);
    expect(r.valores.seccionCaida).toBe(25);
    expect(r.valores.seccion).toBe(25);
    expect(r.valores.deltaUPct).toBeCloseTo(3.6216, 3);
  });

  it('con protección In = 63 A exige Iz ≥ In → 16 mm² (88·0,91 = 80,08 A)', () => {
    const r = calcularSeccion({ ...base, L: 50, In: 63 });
    expect(r.valores.seccionTermica).toBe(16);
    expect(r.valores.seccion).toBe(16);
  });

  it('respeta la sección mínima del tramo (LGA Cu 10 mm²)', () => {
    const r = calcularSeccion({ ...base, P: 5000, L: 5, tramo: 'LGA-concentrados', caidaPreviaPct: 0 });
    expect(r.valores.seccion).toBe(10);
    expect(r.valores.evaluacion[0]!.seccion).toBe(10);
  });

  it('sin solución con las secciones tabuladas: NO CUMPLE y aviso', () => {
    const r = calcularSeccion({ ...base, P: 400_000, L: 50 });
    expect(r.valores.seccion).toBeNull();
    expect(r.cumple).toBe(false);
    expect(r.avisos.some((a) => a.mensaje.includes('paralelo'))).toBe(true);
  });

  it('enterrado Al (red de distribución): 150 kW a 300 m', () => {
    const r = calcularSeccion({
      sistema: 'trifasico', U: 400, P: 150_000, cosPhi: 0.9, L: 300, material: 'Al', aislamiento: 'XLPE',
      metodo: 'enterrado', temperaturaAmbiente: 25, tramo: 'distribucion',
    });
    // Ib = 240,6 A → térmico: 95 mm² (260 A); caída 5 % → requiere más sección
    expect(r.valores.seccionTermica).toBe(95);
    expect(r.valores.seccion).not.toBeNull();
    expect(r.valores.seccion!).toBeGreaterThan(95);
    expect(r.valores.deltaUPct!).toBeLessThanOrEqual(5);
  });

  it('aluminio al aire (tabla resumen A.52-1): Al XLPE B1, Ib 48,1 A → 16 mm² (66·0,91 = 60,06 A)', () => {
    const r = calcularSeccion({ ...base, material: 'Al', L: 10 });
    expect(r.valores.seccionTermica).toBe(16);
    expect(r.valores.iz).toBeCloseTo(60.06, 6);
  });

  it('valida: exige tramo o límite, e In ≥ Ib', () => {
    expect(() => calcularSeccion({ ...base, tramo: undefined, L: 10 })).toThrow(/tramo/);
    expect(() => calcularSeccion({ ...base, Ib: 50, P: undefined, In: 40, L: 10 })).toThrow(/In debe ser/);
  });
});
