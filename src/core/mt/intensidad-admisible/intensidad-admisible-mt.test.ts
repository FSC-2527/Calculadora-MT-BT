import { describe, expect, it } from 'vitest';
import { calcularIntensidadMT } from './intensidad-admisible-mt';

/*
 * Fuente: ITC-LAT 06 tablas 6-14 (RD 223/2008). Contraste: proyecto tipo FYZ30000 de e-distribución,
 * tabla 6 (XLPE Al 95 mm²: 205 A enterrado / 255 A al aire; 150 mm²: 260 / 335 A).
 */
describe('MT-1 Intensidad admisible de cables MT (ITC-LAT 06)', () => {
  it.each([[95, 'enterrado', 205], [95, 'aire', 255], [150, 'enterrado', 260], [150, 'aire', 335]] as const)(
    'XLPE Al %s mm² %s → %s A (coincide con FYZ30000)', (seccion, instalacion, Iz) => {
      expect(calcularIntensidadMT({ material: 'Al', aislamiento: 'XLPE', seccion, instalacion, temperatura: instalacion === 'aire' ? 40 : 25 }).valores.Iz).toBe(Iz);
    });

  it('HEPR Al 240 enterrado, 30 °C, 2 K·m/W, 1,2 m, 2 ternos a 0,2 m → 365·0,97·0,88·0,984·0,82 = 251,4 A', () => {
    const r = calcularIntensidadMT({ material: 'Al', aislamiento: 'HEPR', seccion: 240, temperatura: 30, resistividadTermica: 2, profundidad: 1.2, ternas: 2, separacion: 0.2 });
    expect(r.valores.IzTabla).toBe(365);
    expect(r.pasos.find((p) => p.id === 'Ft')!.valor).toBeCloseTo(0.97, 10);
    expect(r.pasos.find((p) => p.id === 'Fr')!.valor).toBeCloseTo(0.88, 10);
    expect(r.pasos.find((p) => p.id === 'Fh')!.valor).toBeCloseTo(0.984, 10);
    expect(r.pasos.find((p) => p.id === 'Fg')!.valor).toBeCloseTo(0.82, 10);
    expect(r.valores.Iz).toBeCloseTo(251.39, 2);
  });

  it('bajo tubo: XLPE Cu 150 → 315 A (tabla 12); resistividad de tubo (tabla 8) 1,0 → 1,10', () => {
    const r = calcularIntensidadMT({ material: 'Cu', aislamiento: 'XLPE', seccion: 150, instalacion: 'tubo', resistividadTermica: 1 });
    expect(r.valores.Iz).toBeCloseTo(315 * 1.1, 10);
  });

  it('aire a 0 °C (fuera de tabla 14), HEPR: F = √((105−0)/(105−40)) = 1,2710', () => {
    const r = calcularIntensidadMT({ material: 'Al', aislamiento: 'HEPR', seccion: 50, instalacion: 'aire', temperatura: 0 });
    expect(r.valores.factorTotal).toBeCloseTo(1.27098, 4);
  });

  it('comprobación Ib ≤ Iz y sección no tabulada', () => {
    expect(calcularIntensidadMT({ seccion: 95, Ib: 250 }).cumple).toBe(false);
    expect(() => calcularIntensidadMT({ seccion: 16 })).toThrow(/no tabulada/);
  });
});

describe('Agrupamiento al aire (ITC-LAT 06 tablas 15 a 24)', () => {
  // HEPR Al 150 al aire, 40 °C: Iz0 tabla 13 (valor del motor) × factor de tabla.
  const base = calcularIntensidadMT({ material: 'Al', aislamiento: 'HEPR', seccion: 150, instalacion: 'aire', temperatura: 40 }).valores.Iz;
  it('tabla 16: 3 ternos en 2 bandejas perforadas → 0,93', () => {
    const r = calcularIntensidadMT({ material: 'Al', aislamiento: 'HEPR', seccion: 150, instalacion: 'aire', temperatura: 40, ternas: 3, bandejas: 2, disposicionAire: 't16' });
    expect(r.valores.factorTotal).toBeCloseTo(0.93, 10);
    expect(r.valores.Iz).toBeCloseTo(base * 0.93, 9);
  });
  it('tabla 19: 4 ternos (no tabulado) → se toma 6 (0,68), del lado de la seguridad', () => {
    const r = calcularIntensidadMT({ material: 'Al', aislamiento: 'HEPR', seccion: 150, instalacion: 'aire', temperatura: 40, ternas: 4, disposicionAire: 't19' });
    expect(r.valores.factorTotal).toBeCloseTo(0.68, 10);
    expect(r.avisos.some((a) => a.mensaje.includes('6 cables/ternos'))).toBe(true);
  });
  it('tabla 20: 5 cables en 5 bandejas → «> 3» (0,64)', () => {
    const r = calcularIntensidadMT({ material: 'Al', aislamiento: 'HEPR', seccion: 150, instalacion: 'aire', temperatura: 40, ternas: 5, bandejas: 5, disposicionAire: 't20' });
    expect(r.valores.factorTotal).toBeCloseTo(0.64, 10);
  });
  it('tabla 24: 3 ternos unipolares en contacto con la pared → 0,84', () => {
    const r = calcularIntensidadMT({ material: 'Al', aislamiento: 'HEPR', seccion: 150, instalacion: 'aire', temperatura: 40, ternas: 3, disposicionAire: 't24' });
    expect(r.valores.factorTotal).toBeCloseTo(0.84, 10);
  });
  it('tabla 17: 12 ternos (fuera de tabla) → último valor (0,86) con advertencia', () => {
    const r = calcularIntensidadMT({ material: 'Al', aislamiento: 'HEPR', seccion: 150, instalacion: 'aire', temperatura: 40, ternas: 12, disposicionAire: 't17' });
    expect(r.valores.factorTotal).toBeCloseTo(0.86, 10);
    expect(r.avisos.some((a) => a.nivel === 'advertencia')).toBe(true);
  });
});
