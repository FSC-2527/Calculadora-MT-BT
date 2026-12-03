import { describe, expect, it } from 'vitest';
import { calcularFactores, calcularIntensidadAdmisible, izTabla, seccionesTabuladas } from './intensidad-admisible';

/* Fuente: cálculo manual con las tablas de /src/data/normativa (UNE-HD 60364-5-52 e ITC-BT-07). */
describe('BT-2a Intensidad admisible', () => {
  it('Cu XLPE, 3 cargados, B1, 16 mm², 40 °C: Iz = 88·0,91 = 80,08 A', () => {
    const r = calcularIntensidadAdmisible({ material: 'Cu', aislamiento: 'XLPE', metodo: 'B1', conductoresCargados: 3, seccion: 16, temperaturaAmbiente: 40 });
    expect(r.valores.iz0).toBe(88);
    expect(r.valores.factores.temperatura).toBeCloseTo(0.91, 6);
    expect(r.valores.iz).toBeCloseTo(80.08, 6);
    // tabla UNE-HD pendiente de verificar → aviso
    expect(r.avisos.some((a) => a.nivel === 'verificar')).toBe(true);
  });

  it('agrupamiento de 3 circuitos en haz: × 0,70 → 56,06 A', () => {
    const r = calcularIntensidadAdmisible({
      material: 'Cu', aislamiento: 'XLPE', metodo: 'B1', conductoresCargados: 3, seccion: 16, temperaturaAmbiente: 40,
      agrupamiento: { disposicion: 'empotrados-o-en-haz', circuitos: 3 },
    });
    expect(r.valores.factores.agrupamiento).toBe(0.7);
    expect(r.valores.iz).toBeCloseTo(56.056, 6);
  });

  it('agrupamiento conservador: 10 circuitos en haz → factor de 12 (0,45)', () => {
    const r = calcularFactores({ material: 'Cu', aislamiento: 'PVC', metodo: 'B1', conductoresCargados: 2, temperaturaAmbiente: 30, agrupamiento: { circuitos: 10 } });
    expect(r.valores.agrupamiento).toBe(0.45);
  });

  it('interpola la temperatura: PVC a 42 °C → 0,87 + (0,79−0,87)·2/5 = 0,838', () => {
    const r = calcularFactores({ material: 'Cu', aislamiento: 'PVC', metodo: 'C', conductoresCargados: 2, temperaturaAmbiente: 42 });
    expect(r.valores.temperatura).toBeCloseTo(0.838, 9);
  });

  it('enterrado ITC-BT-07, Al 240 mm², 1,5 K·m/W, 0,8 m, bajo tubo: Iz = 430·0,846·0,99·0,8 = 288,11 A', () => {
    const r = calcularIntensidadAdmisible({
      material: 'Al', aislamiento: 'XLPE', metodo: 'enterrado', conductoresCargados: 3, seccion: 240,
      temperaturaAmbiente: 25, resistividadTermica: 1.5, profundidad: 0.8, tubo: 'mismo-tubo',
    });
    expect(r.valores.iz0).toBe(430);
    expect(r.valores.factores.temperatura).toBeCloseTo(1, 9);
    expect(r.valores.factores.resistividad).toBeCloseTo(0.846, 9);
    expect(r.valores.factores.profundidad).toBeCloseTo(0.99, 9);
    expect(r.valores.factores.bajoTubo).toBe(0.8);
    expect(r.valores.iz).toBeCloseTo(288.11, 2);
  });

  it('enterrado: temperatura del terreno por tabla 6 (XLPE 30 °C → 0,96; PVC 20 °C → 1,05) y por fórmula fuera de tabla', () => {
    const f = (aislamiento: 'XLPE' | 'PVC', temperaturaAmbiente: number) =>
      calcularFactores({ material: 'Cu', aislamiento, metodo: 'enterrado', conductoresCargados: 3, temperaturaAmbiente }).valores.temperatura;
    expect(f('XLPE', 30)).toBe(0.96);
    expect(f('PVC', 20)).toBe(1.05);
    expect(f('XLPE', 60)).toBeCloseTo(Math.sqrt(30 / 65), 9);
  });

  /* ITC-BT-07 tabla 8: 3 ternas, d = 0,10 m → 0,76. Con 0,12 m se toma la separación tabulada inferior (0,10 m). */
  it('enterrado con 3 ternas separadas 0,12 m → 0,76 (tabla 8, separación inferior)', () => {
    const r = calcularFactores({ material: 'Al', aislamiento: 'XLPE', metodo: 'enterrado', conductoresCargados: 3, temperaturaAmbiente: 25, agrupamiento: { circuitos: 3, separacion: 0.12 } });
    expect(r.valores.agrupamiento).toBe(0.76);
    const c = calcularFactores({ material: 'Al', aislamiento: 'XLPE', metodo: 'enterrado', conductoresCargados: 3, temperaturaAmbiente: 25, agrupamiento: { circuitos: 2, separacion: 0 } });
    expect(c.valores.agrupamiento).toBe(0.8);
  });

  it('enterrado: dos unipolares × 1,225; PVC y tripolar según tablas 4 y 5', () => {
    expect(izTabla('Cu', 'XLPE', 'enterrado', 2, 16)).toBeCloseTo(125 * 1.225, 9);
    expect(izTabla('Al', 'PVC', 'enterrado', 3, 150)).toBe(290);
    expect(izTabla('Al', 'XLPE', 'enterrado', 3, 240, 'multipolar')).toBe(405);
    expect(izTabla('Al', 'XLPE', 'enterrado', 3, 500, 'multipolar')).toBeUndefined();
  });

  it('enterrado tripolar: resistividad 2 K·m/W → 0,78 (fila tripolar de la tabla 7)', () => {
    const r = calcularFactores({ material: 'Al', aislamiento: 'XLPE', metodo: 'enterrado', disposicionCable: 'multipolar', conductoresCargados: 3, temperaturaAmbiente: 25, resistividadTermica: 2 });
    expect(r.valores.resistividad).toBe(0.78);
  });

  it('tubo: cuatro unipolares en sendos tubos × 0,9; tubo corto relleno × 1', () => {
    const b = { material: 'Al', aislamiento: 'XLPE', metodo: 'enterrado', conductoresCargados: 3, temperaturaAmbiente: 25 } as const;
    expect(calcularFactores({ ...b, tubo: 'tubos-separados' }).valores.bajoTubo).toBe(0.9);
    expect(calcularFactores({ ...b, tubo: 'corto-relleno' }).valores.bajoTubo).toBe(1);
  });

  /* ITC-BT-07 tabla 11 y 13: Al XLPE 240 mm² terna en galería = 420 A; a 45 °C × 0,95 = 399 A. */
  it('galería ventilada (ITC-BT-07): Al 240 mm² a 45 °C → 420·0,95 = 399 A', () => {
    const r = calcularIntensidadAdmisible({ material: 'Al', aislamiento: 'XLPE', metodo: 'galeria', conductoresCargados: 3, seccion: 240, temperaturaAmbiente: 45 });
    expect(r.valores.iz0).toBe(420);
    expect(r.valores.iz).toBeCloseTo(399, 9);
    expect(r.avisos.some((a) => a.nivel === 'verificar')).toBe(false);
    const g = calcularFactores({ material: 'Al', aislamiento: 'XLPE', metodo: 'galeria', conductoresCargados: 3, temperaturaAmbiente: 40, agrupamiento: { circuitos: 2 } });
    expect(g.avisos.some((a) => a.mensaje.includes('Tablas 14 y 15') || a.mensaje.includes('tablas 14 y 15'))).toBe(true);
  });

  it('factor adicional manual se multiplica y genera aviso', () => {
    const r = calcularFactores({ material: 'Cu', aislamiento: 'XLPE', metodo: 'C', conductoresCargados: 3, temperaturaAmbiente: 30, factorAdicional: 0.86 });
    expect(r.valores.total).toBeCloseTo(0.86, 9);
    expect(r.avisos.some((a) => a.mensaje.includes('manualmente'))).toBe(true);
  });

  it('combinaciones no tabuladas', () => {
    expect(izTabla('Cu', 'PVC', 'enterrado', 3, 4)).toBeUndefined();
    // La tabla resumen A.52-1 no da Al PVC en A1 por encima de 25 mm²
    expect(izTabla('Al', 'PVC', 'A1', 3, 35)).toBeUndefined();
    expect(seccionesTabuladas('Al', 'PVC', 'A1', 3)).toEqual([2.5, 4, 6, 10, 16, 25]);
    expect(() => calcularIntensidadAdmisible({ material: 'Al', aislamiento: 'PVC', metodo: 'A1', conductoresCargados: 3, seccion: 50, temperaturaAmbiente: 40 })).toThrow(/No hay intensidad/);
  });

  /* Aluminio: tabla A.52-1 de la UNE 20460-5-523:2004 (PLC Madrid). Al XLPE3 B1 = columna 8; Al PVC2 C = columna 8. */
  it('aluminio al aire: Al XLPE 3 cargados B1 16 mm² → 66 A; Al PVC 2 cargados C 2,5–240 mm²; aviso VERIFICAR', () => {
    expect(izTabla('Al', 'XLPE', 'B1', 3, 16)).toBe(66);
    expect(izTabla('Al', 'XLPE', 'E', 2, 240)).toBe(470);
    expect(seccionesTabuladas('Al', 'PVC', 'C', 2)).toEqual([2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240]);
    const r = calcularIntensidadAdmisible({ material: 'Al', aislamiento: 'XLPE', metodo: 'C', conductoresCargados: 3, seccion: 16, temperaturaAmbiente: 40 });
    expect(r.valores.iz0).toBe(73);
    expect(r.avisos.some((a) => a.nivel === 'verificar' && a.mensaje.includes('Iz Al'))).toBe(true);
  });

  it('aluminio: Iz crece con la sección y Al < Cu en cada método', () => {
    for (const metodo of ['A1', 'A2', 'B1', 'B2', 'C', 'E'] as const) for (const ais of ['PVC', 'XLPE'] as const) for (const n of [2, 3] as const) {
      const ss = seccionesTabuladas('Al', ais, metodo, n);
      for (let i = 1; i < ss.length; i++) expect(izTabla('Al', ais, metodo, n, ss[i]!)!).toBeGreaterThan(izTabla('Al', ais, metodo, n, ss[i - 1]!)!);
      const comunes = ss.filter((s) => izTabla('Cu', ais, metodo, n, s) !== undefined);
      for (const s of comunes) expect(izTabla('Al', ais, metodo, n, s)!).toBeLessThan(izTabla('Cu', ais, metodo, n, s)!);
    }
  });

  it('coherencia de tablas: Iz crece con la sección y XLPE > PVC en todos los métodos', () => {
    for (const metodo of ['A1', 'A2', 'B1', 'B2', 'C', 'E'] as const) {
      for (const s of seccionesTabuladas('Cu', 'PVC', metodo, 3)) expect(izTabla('Cu', 'PVC', metodo, 3, s)!).toBeLessThan(izTabla('Cu', 'PVC', metodo, 2, s)!);
      for (const n of [2, 3] as const) {
        const ss = seccionesTabuladas('Cu', 'PVC', metodo, n);
        for (let i = 1; i < ss.length; i++) {
          expect(izTabla('Cu', 'PVC', metodo, n, ss[i]!)!).toBeGreaterThan(izTabla('Cu', 'PVC', metodo, n, ss[i - 1]!)!);
          expect(izTabla('Cu', 'XLPE', metodo, n, ss[i]!)!).toBeGreaterThan(izTabla('Cu', 'PVC', metodo, n, ss[i]!)!);
        }
      }
    }
  });
});
