import { describe, expect, it } from 'vitest';
import { calcularTubos } from './tubos';

/* Tablas 2, 5 y 9 de la ITC-BT-21 y método de superficies (factor 3 en empotradas). */
describe('BT-10 Tubos (ITC-BT-21)', () => {
  it.each([
    ['empotrada', 2.5, 3, 20], ['empotrada', 6, 5, 25], ['superficie', 16, 2, 25], ['enterrada', 10, 4, 63], ['enterrada', 1.5, 8, 32], ['aire', 16, 5, 40],
  ] as const)('%s: %s mm² × %s → Ø %s mm', (canalizacion, seccion, cantidad, D) => {
    const r = calcularTubos({ canalizacion, grupos: [{ seccion, cantidad }] });
    expect(r.valores.metodo).toBe('tabla');
    expect(r.valores.diametroExterior).toBe(D);
  });

  it('secciones distintas: 3 cables Ø10 + 1 Ø8 empotrados → d_int ≥ 33,05 mm', () => {
    // Sc = π/4·(3·100 + 64) = 285,88 mm² ; Sint = 3·Sc = 857,65 ; d = √(3·364) = 33,045 mm
    const r = calcularTubos({ canalizacion: 'empotrada', grupos: [{ seccion: 16, cantidad: 3, diametro: 10 }, { seccion: 10, cantidad: 1, diametro: 8 }] });
    expect(r.valores.metodo).toBe('superficie');
    expect(r.valores.diametroInteriorMinimo).toBeCloseTo(33.045, 3);
    expect(r.valores.diametroExterior).toBe(50);
    const r2 = calcularTubos({ canalizacion: 'empotrada', grupos: [{ seccion: 16, cantidad: 3, diametro: 10 }, { seccion: 10, cantidad: 1, diametro: 8 }], diametroInteriorTubo: 30 });
    expect(r2.cumple).toBe(false);
  });

  it('fuera de tabla sin diámetros → error', () => {
    expect(() => calcularTubos({ canalizacion: 'superficie', grupos: [{ seccion: 1.5, cantidad: 7 }] })).toThrow(/diámetro exterior/);
  });
});
