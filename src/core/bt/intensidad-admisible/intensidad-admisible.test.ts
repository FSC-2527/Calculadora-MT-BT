import { describe, expect, it } from 'vitest';
import { calcularFactores, calcularIntensidadAdmisible, izTabla, seccionesTabuladas } from './intensidad-admisible';

/* Fuente: cálculo manual con las tablas de /src/data/normativa (UNE-HD 60364-5-52 e ITC-BT-07). */
describe('BT-2a Intensidad admisible', () => {
  it('Cu XLPE, 3 cargados, B1, 16 mm², 40 °C: Iz = 88·0,91 = 80,08 A', () => {
    const r = calcularIntensidadAdmisible({ material: 'Cu', aislamiento: 'XLPE', metodo: 'B1', conductoresCargados: 3, seccion: 16, temperaturaAmbiente: 40 });
    expect(r.valores.iz0).toBe(88);
    expect(r.valores.factores.temperatura).toBeCloseTo(0.91, 6);
    expect(r.valores.iz).toBeCloseTo(80.08, 6);
    // tabla pendiente de verificar → aviso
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
      temperaturaAmbiente: 25, resistividadTermica: 1.5, profundidad: 0.8, bajoTubo: true,
    });
    expect(r.valores.iz0).toBe(430);
    expect(r.valores.factores.temperatura).toBeCloseTo(1, 9);
    expect(r.valores.factores.resistividad).toBeCloseTo(0.846, 9);
    expect(r.valores.factores.profundidad).toBeCloseTo(0.99, 9);
    expect(r.valores.factores.bajoTubo).toBe(0.8);
    expect(r.valores.iz).toBeCloseTo(288.11, 2);
  });

  it('enterrado: factor de temperatura del terreno a 30 °C (XLPE) = √(60/65) = 0,9608', () => {
    const r = calcularFactores({ material: 'Cu', aislamiento: 'XLPE', metodo: 'enterrado', conductoresCargados: 3, temperaturaAmbiente: 30 });
    expect(r.valores.temperatura).toBeCloseTo(Math.sqrt(60 / 65), 9);
  });

  it('enterrado con 3 ternas separadas 0,12 m → se toma la separación tabulada inferior (0,10 m): 0,71', () => {
    const r = calcularFactores({ material: 'Al', aislamiento: 'XLPE', metodo: 'enterrado', conductoresCargados: 3, temperaturaAmbiente: 25, agrupamiento: { circuitos: 3, separacion: 0.12 } });
    expect(r.valores.agrupamiento).toBe(0.71);
  });

  it('factor adicional manual se multiplica y genera aviso', () => {
    const r = calcularFactores({ material: 'Cu', aislamiento: 'XLPE', metodo: 'C', conductoresCargados: 3, temperaturaAmbiente: 30, factorAdicional: 0.86 });
    expect(r.valores.total).toBeCloseTo(0.86, 9);
    expect(r.avisos.some((a) => a.mensaje.includes('manualmente'))).toBe(true);
  });

  it('combinaciones no tabuladas', () => {
    expect(izTabla('Al', 'XLPE', 'B1', 3, 16)).toBeUndefined();
    expect(izTabla('Cu', 'PVC', 'enterrado', 3, 16)).toBeUndefined();
    expect(seccionesTabuladas('Al', 'PVC', 'C', 2)).toEqual([]);
    expect(() => calcularIntensidadAdmisible({ material: 'Al', aislamiento: 'XLPE', metodo: 'C', conductoresCargados: 3, seccion: 16, temperaturaAmbiente: 40 })).toThrow(/No hay intensidad/);
  });

  it('coherencia de tablas: Iz crece con la sección y XLPE > PVC en todos los métodos', () => {
    for (const metodo of ['A1', 'A2', 'B1', 'B2', 'C', 'E'] as const) {
      for (const n of [2, 3] as const) {
        const ss = seccionesTabuladas('Cu', 'PVC', metodo, n);
        for (let i = 1; i < ss.length; i++) {
          expect(izTabla('Cu', 'PVC', metodo, n, ss[i]!)!).toBeGreaterThan(izTabla('Cu', 'PVC', metodo, n, ss[i - 1]!)!);
          expect(izTabla('Cu', 'XLPE', metodo, n, ss[i]!)!).toBeGreaterThan(izTabla('Cu', 'PVC', metodo, n, ss[i]!)!);
        }
        if (n === 3) for (const s of ss) expect(izTabla('Cu', 'PVC', metodo, 3, s)!).toBeLessThan(izTabla('Cu', 'PVC', metodo, 2, s)!);
      }
    }
  });
});
