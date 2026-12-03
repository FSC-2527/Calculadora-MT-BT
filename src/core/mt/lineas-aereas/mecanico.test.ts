import { describe, expect, it } from 'vitest';
import { calcularMecanico, cambioCondiciones, flechaCatenaria, horizontalDesdeApoyo, presionViento, traccionApoyo, vanoRegulacion } from './mecanico';

/*
 * Casos de referencia: tablas de cálculo mecánico y tendido del proyecto tipo
 * de e-distribución, GdI AYZ10000 ed. 3 (jun. 2024). Criterios: CS 3, EDS 15 %,
 * CHS 20 % a −5 °C. Tolerancia ±2 daN en tensiones y ±0,02 m en flechas.
 */
const est = (r: ReturnType<typeof calcularMecanico>, id: string) => r.valores.estados.find((e) => e.id === id)!;
const cerca = (x: number, ref: number, tol: number) => expect(Math.abs(x - ref)).toBeLessThanOrEqual(tol);

describe('Catenaria y cambio de condiciones', () => {
  it('cambio de condiciones reversible e identidad', () => {
    const c = { E: 8000, S: 116.2, alfa: 17.8e-6 };
    expect(cambioCondiciones(100, 600, 0.433, 15, 0.433, 15, c)).toBeCloseTo(600, 6);
    const T2 = cambioCondiciones(150, 600, 0.433, 15, 0.8, -10, c);
    expect(cambioCondiciones(150, T2, 0.8, -10, 0.433, 15, c)).toBeCloseTo(600, 6);
  });
  it('flecha y tracción en el amarre: a 100 m, T 500 daN, p 0,5 daN/m → f 1,2502 m; Tamarre = T + p·f', () => {
    expect(flechaCatenaria(500, 0.5, 100)).toBeCloseTo(1.25026, 4);
    expect(traccionApoyo(500, 0.5, 100)).toBeCloseTo(500 + 0.5 * flechaCatenaria(500, 0.5, 100), 9);
    expect(traccionApoyo(horizontalDesdeApoyo(546.67, 0.3, 300), 0.3, 300)).toBeCloseTo(546.67, 6);
  });
  it('vano de regulación: 100, 200, 300 m → 244,9 m', () => {
    expect(vanoRegulacion([100, 200, 300])).toBeCloseTo(Math.sqrt(36e6 / 600), 6);
  });
  it('presión de viento ITC-LAT 07 3.1.2: 60 daN/m² (d ≤ 16 mm), 50 daN/m² (d > 16), 140 km/h → 81,67', () => {
    expect(presionViento(14, 120)).toBe(60);
    expect(presionViento(17.5, 120)).toBe(50);
    expect(presionViento(9.5, 140)).toBeCloseTo(81.667, 3);
  });
});

describe('MT-8 LA-56 zona A (Endesa)', () => {
  const r = (a: number) => calcularMecanico({ conductor: 'LA56', zona: 'A', vanos: [a], cs: 3, eds: 15, chs: 20 });
  it('vano 10 m: máx 332, CHS 327, EDS 164, 15+V 181, 50 °C 21 daN / 0,11 m', () => {
    const x = r(10);
    cerca(est(x, 'viento').T, 332, 2); cerca(est(x, 'chs').T, 327, 2); cerca(x.valores.T15, 164, 2);
    cerca(est(x, 'fViento').T, 181, 2); cerca(est(x, 'fTemp').T, 21, 2); cerca(est(x, 'fTemp').flecha, 0.11, 0.02);
    expect(x.valores.limitante).toMatch(/CHS/);
    expect(x.cumple).toBe(true);
  });
  it('vano 60 m: máx 430, EDS 199, 15+V 340 / 0,79 m, 50 °C 97 / 0,88 m', () => {
    const x = r(60);
    cerca(est(x, 'viento').T, 430, 2); cerca(x.valores.T15, 199, 2);
    cerca(est(x, 'fViento').T, 340, 2); cerca(est(x, 'fViento').flecha, 0.79, 0.02);
    cerca(est(x, 'fTemp').T, 97, 2); cerca(est(x, 'fTemp').flecha, 0.88, 0.02);
  });
  it('vano 100 m: máx 512, EDS 227, 15+V 438 / 1,71 m, 50 °C 140 / 1,69 m', () => {
    const x = r(100);
    cerca(est(x, 'viento').T, 512, 2); cerca(x.valores.T15, 227, 2);
    cerca(est(x, 'fViento').T, 438, 2); cerca(est(x, 'fViento').flecha, 1.71, 0.02);
    cerca(est(x, 'fTemp').T, 140, 2); cerca(est(x, 'fTemp').flecha, 1.69, 0.02);
  });
  it('vano largo: gobierna la tracción máxima y el amarre queda en rotura/3', () => {
    const x = r(300);
    expect(x.valores.limitante).toMatch(/Tracción máxima/);
    expect(x.valores.TapoyoMax).toBeCloseTo(1640 / 3, 3);
    expect(x.avisos.some((a) => a.nivel === 'verificar' && /3,04/.test(a.mensaje))).toBe(true);
  });
});

describe('MT-8 LA-110 zona B (Endesa)', () => {
  const r = (a: number) => calcularMecanico({ conductor: 'LA110', zona: 'B', vanos: [a], cs: 3, eds: 15, chs: 20 });
  it('vano 100 m: −10+V 1121, −15+H 1238, EDS 621, 15+V 879 / 1,34, 50 °C 374 / 1,45, 0+H 1084 / 1,28', () => {
    const x = r(100);
    cerca(est(x, 'viento').T, 1121, 2); cerca(est(x, 'hielo').T, 1238, 2); cerca(x.valores.T15, 621, 2);
    cerca(est(x, 'fViento').T, 879, 2); cerca(est(x, 'fViento').flecha, 1.34, 0.02);
    cerca(est(x, 'fTemp').T, 374, 2); cerca(est(x, 'fTemp').flecha, 1.45, 0.02);
    cerca(est(x, 'fHielo').T, 1084, 2); cerca(est(x, 'fHielo').flecha, 1.28, 0.02);
  });
  it('vano 200 m: −15+H 1405, CHS 769, EDS 645 (límite), 15+V 1097 / 4,31, 50 °C 505 / 4,29, 0+H 1306 / 4,24', () => {
    const x = r(200);
    cerca(est(x, 'hielo').T, 1405, 2); cerca(est(x, 'chs').T, 769, 2.5); cerca(x.valores.T15, 645, 2);
    expect(x.valores.limitante).toMatch(/EDS/);
    cerca(est(x, 'fViento').T, 1097, 2); cerca(est(x, 'fViento').flecha, 4.31, 0.02);
    cerca(est(x, 'fTemp').T, 505, 2); cerca(est(x, 'fTemp').flecha, 4.29, 0.02);
    cerca(est(x, 'fHielo').T, 1306, 2.5); cerca(est(x, 'fHielo').flecha, 4.24, 0.02);
    expect(x.valores.flechaMax).toBeCloseTo(est(x, 'fViento').flecha, 9);
  });
});

describe('MT-8 opciones', () => {
  it('EDS 18 % sin amortiguadores → NO CUMPLE (máx. 15 %); con amortiguadores → CUMPLE (22 %)', () => {
    const base = { conductor: 'LA110', zona: 'A' as const, vanos: [150], eds: 18 };
    expect(calcularMecanico(base).comprobaciones.find((c) => c.id === 'eds')!.cumple).toBe(false);
    expect(calcularMecanico({ ...base, amortiguadores: true }).comprobaciones.find((c) => c.id === 'eds')!.cumple).toBe(true);
  });
  it('varios vanos: flechas proporcionales a (a/ar)² y tabla de tendido', () => {
    const x = calcularMecanico({ conductor: 'LA56', zona: 'A', vanos: [80, 120, 100], chs: 20 });
    const ar = vanoRegulacion([80, 120, 100]);
    expect(x.valores.ar).toBeCloseTo(ar, 9);
    const f = x.valores.tendido.find((fila) => fila.theta === 15)!;
    expect(f.flechas[1]! / f.flechas[0]!).toBeCloseTo((120 / 80) ** 2, 9);
    expect(f.T).toBeCloseTo(x.valores.T15, 6);
  });
  it('hielo + viento en zona C añade la hipótesis y aviso VERIFICAR; CS < 2,5 → NO CUMPLE', () => {
    const x = calcularMecanico({ conductor: 'LA180', zona: 'C', vanos: [150], hieloViento: true, cs: 2.4 });
    expect(x.valores.estados.some((e) => e.id === 'hieloViento')).toBe(true);
    expect(x.valores.phv!).toBeGreaterThan(x.valores.ph!);
    expect(x.comprobaciones.find((c) => c.id === 'csNorma')!.cumple).toBe(false);
  });
  it('conductor personalizado obligatorio con sus datos', () => {
    expect(() => calcularMecanico({ conductor: 'personalizado', zona: 'A', vanos: [100] })).toThrow();
    const x = calcularMecanico({ conductor: 'personalizado', zona: 'A', vanos: [100], personalizado: { S: 54.6, d: 9.5, p: 0.1891, E: 7900, alfa: 19.1e-6, rotura: 1640 }, chs: 20 });
    cerca(x.valores.T15, 227, 2);
  });
});
