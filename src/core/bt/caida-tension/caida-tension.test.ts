import { describe, expect, it } from 'vitest';
import { calcularCaidaTension } from './caida-tension';

/*
 * Caso A (cálculo manual): trifásico 400 V, I = 50 A, cos φ = 0,85, L = 100 m, Cu 16 mm², XLPE a 90 °C, X = 0,08 Ω/km
 *   R20 = 1,15 Ω/km (UNE-EN 60228) → R90 = 1,15·(1 + 0,00393·70) = 1,466365 Ω/km
 *   sen φ = 0,526783 ; R·cos φ + X·sen φ = 1,246410 + 0,042143 = 1,288553 Ω/km
 *   ΔU = √3·50·0,1·1,288553 = 11,159 V → 2,790 %
 *   Pp = 3·50²·1,466365·0,1 = 1 099,8 W
 */
describe('BT-3 Caída de tensión', () => {
  it('caso A: trifásico con R a 90 °C y reactancia', () => {
    const r = calcularCaidaTension({
      sistema: 'trifasico', U: 400, I: 50, cosPhi: 0.85, L: 100, material: 'Cu', seccion: 16,
      temperatura: { modo: 'maxima', aislamiento: 'XLPE' }, reactancia: 0.08,
    });
    expect(r.valores.rTheta).toBeCloseTo(1.466365, 6);
    expect(r.valores.deltaU).toBeCloseTo(11.159, 3);
    expect(r.valores.deltaUPct).toBeCloseTo(2.7898, 4);
    expect(r.valores.perdidas).toBeCloseTo(1099.77, 1);
  });

  /*
   * Caso B (cálculo manual): monofásico 230 V, 16 A, cos φ = 1, 30 m, Cu 2,5 mm² PVC (70 °C)
   *   R70 = 7,41·(1+0,00393·50) = 8,866065 Ω/km ; ΔU = 2·16·0,03·8,866065 = 8,5114 V → 3,70 %
   *   Contraste con la fórmula simplificada de la Guía-BT Anexo 2 (γ70 = 48 m/Ω·mm²):
   *   ΔU = 2·P·L/(γ·S·U) = 2·3680·30/(48·2,5·230) = 8,0 V. La diferencia (≈6 %) se debe a que
   *   UNE-EN 60228 da la resistencia máxima del conductor cableado (mayor que ρ/S).
   */
  it('caso B: monofásico, interior de vivienda → NO CUMPLE el 3 %', () => {
    const r = calcularCaidaTension({
      sistema: 'monofasico', U: 230, I: 16, cosPhi: 1, L: 30, material: 'Cu', seccion: 2.5,
      temperatura: { modo: 'maxima', aislamiento: 'PVC' }, tramo: 'interior-vivienda',
    });
    expect(r.valores.deltaU).toBeCloseTo(8.5114, 3);
    expect(r.valores.deltaUPct).toBeCloseTo(3.7006, 3);
    expect(r.valores.limitePct).toBe(3);
    expect(r.cumple).toBe(false);
    const c = r.comprobaciones.find((x) => x.id === 'dU')!;
    expect(c.cumple).toBe(false);
    expect(c.referencia).toBe('ITC-BT-19 ap. 2.2.2');
  });

  it('desde potencia: P = 3680 W monofásico equivale a 16 A con cos φ = 1', () => {
    const a = calcularCaidaTension({ sistema: 'monofasico', U: 230, P: 3680, cosPhi: 1, L: 30, material: 'Cu', seccion: 2.5, temperatura: { modo: 'maxima', aislamiento: 'PVC' } });
    expect(a.valores.I).toBeCloseTo(16, 9);
  });

  it('temperatura estimada: θ = 40 + (90−40)·(25/50)² = 52,5 °C', () => {
    const r = calcularCaidaTension({
      sistema: 'trifasico', U: 400, I: 25, cosPhi: 0.9, L: 50, material: 'Cu', seccion: 10,
      temperatura: { modo: 'estimada', aislamiento: 'XLPE', iz: 50, temperaturaAmbiente: 40 },
    });
    expect(r.valores.temperatura).toBeCloseTo(52.5, 9);
    expect(r.valores.rTheta).toBeCloseTo(1.83 * (1 + 0.00393 * 32.5), 9);
  });

  it('conductores en paralelo dividen R y X', () => {
    const base = { sistema: 'trifasico', U: 400, I: 400, cosPhi: 0.9, L: 80, material: 'Al', seccion: 240, temperatura: { modo: 'fija', valor: 90 } } as const;
    const uno = calcularCaidaTension(base);
    const dos = calcularCaidaTension({ ...base, conductoresParalelo: 2 });
    expect(dos.valores.deltaU).toBeCloseTo(uno.valores.deltaU / 2, 9);
    expect(dos.valores.perdidas).toBeCloseTo(uno.valores.perdidas / 2, 9);
  });

  it('caída acumulada: límite referido al origen (interior, 5 %) con 1,2 % previo', () => {
    const r = calcularCaidaTension({
      sistema: 'trifasico', U: 400, I: 50, cosPhi: 0.85, L: 100, material: 'Cu', seccion: 16,
      temperatura: { modo: 'maxima', aislamiento: 'XLPE' }, tramo: 'interior-otros', caidaPreviaPct: 1.2, reactancia: 0.08,
    });
    expect(r.valores.deltaUAcumuladaPct).toBeCloseTo(3.9898, 4);
    expect(r.cumple).toBe(true);
  });

  it('LGA: comprueba sección mínima (Cu 10 mm²) y límite 0,5 %', () => {
    const r = calcularCaidaTension({
      sistema: 'trifasico', U: 400, I: 30, cosPhi: 0.9, L: 10, material: 'Cu', seccion: 6,
      temperatura: { modo: 'maxima', aislamiento: 'XLPE' }, tramo: 'LGA-concentrados',
    });
    expect(r.comprobaciones.find((c) => c.id === 'smin')!.cumple).toBe(false);
    expect(r.valores.limitePct).toBe(0.5);
  });

  it('distribución (criterio Endesa NRZ002): límite 5 % y sección mínima Al 50 mm²', () => {
    const r = calcularCaidaTension({ sistema: 'trifasico', U: 400, I: 100, cosPhi: 0.9, L: 200, material: 'Al', seccion: 150, tramo: 'distribucion' });
    expect(r.valores.limitePct).toBe(5);
    expect(r.avisos.some((a) => a.nivel === 'verificar' && a.mensaje.includes('Endesa'))).toBe(false);
    const s = calcularCaidaTension({ sistema: 'trifasico', U: 400, I: 50, cosPhi: 0.9, L: 50, material: 'Al', seccion: 25, tramo: 'distribucion' });
    expect(s.comprobaciones.find((c) => c.id === 'smin')!.cumple).toBe(false);
  });

  it('sección fuera de UNE-EN 60228 → R por resistividad con aviso', () => {
    const r = calcularCaidaTension({ sistema: 'trifasico', U: 400, I: 10, cosPhi: 1, L: 10, material: 'Al', seccion: 6 });
    expect(r.valores.r20).toBeCloseTo((0.028264 / 6) * 1000, 6);
    expect(r.avisos.some((a) => a.mensaje.includes('ρ20/S'))).toBe(true);
  });

  it('valida I o P (sólo una)', () => {
    expect(() => calcularCaidaTension({ sistema: 'trifasico', U: 400, cosPhi: 1, L: 10, material: 'Cu', seccion: 6 })).toThrow(/intensidad I o la potencia P/);
  });
});
