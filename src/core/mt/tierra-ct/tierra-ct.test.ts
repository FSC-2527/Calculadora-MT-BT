import { describe, expect, it } from 'vitest';
import { calcularTierraCT } from './tierra-ct';

/*
 * Cálculo manual con las fórmulas del proyecto tipo FYZ30000 (Endesa) y de la ITC-RAT 13:
 * 20 kV, neutro a tierra con Imáx = 400 A, ρ = 150 Ω·m, Kr = 0,1, Kp = 0,02, Kc = 0,05 (coeficientes supuestos),
 * relé de tiempo independiente 0,5 s, solera ρ* = 3 000 Ω·m.
 *   XLTH = 1,1·20 000/(√3·400) = 31,754 Ω ; Rt = 15 Ω ; Id = 22 000/(√3·√(15² + 31,754²)) = 361,68 A
 *   Ud = 5 425 V ; Uca(0,5 s) = 204 V ; Up = 2 040·(1 + (4 000 + 900)/1 000) = 12 036 V
 *   Up,acc = 2 040·(1 + (4 000 + 450 + 9 000)/1 000) = 29 478 V ; Up' = 1 085 V ; Up,acc' = 2 712,6 V ; D = 8,634 m
 */
describe('MT-6 Puesta a tierra de CT (UNESA / ITC-RAT 13)', () => {
  const base = { U: 20000, neutro: { tipo: 'imax' as const, Imax: 400 }, resistividad: 150, Kr: 0.1, Kp: 0.02, Kc: 0.05, rele: { tipo: 'independiente' as const, t: 0.5 } };
  const r = calcularTierraCT(base);
  it('intensidad y tensión de defecto', () => {
    expect(r.pasos.find((p) => p.id === 'Xn')!.valor).toBeCloseTo(31.7543, 3);
    expect(r.valores.Rt).toBeCloseTo(15, 10);
    expect(r.valores.Id).toBeCloseTo(361.68, 1);
    expect(r.valores.Ud).toBeCloseTo(5425.2, 0);
  });
  it('tensiones admisibles y calculadas', () => {
    expect(r.valores.Uca).toBe(204);
    expect(r.valores.UpAdm).toBeCloseTo(12036, 6);
    expect(r.valores.UpAccAdm).toBeCloseTo(29478, 6);
    expect(r.valores.UpCalc).toBeCloseTo(1085.0, 0);
    expect(r.valores.UpAccCalc).toBeCloseTo(2712.6, 0);
    expect(r.cumple).toBe(true);
  });
  it('neutro: Kr′ = 37/150 = 0,2467; separación 8,63 m; sin tierra única', () => {
    expect(r.valores.KrNeutroMax).toBeCloseTo(0.24667, 4);
    expect(r.valores.separacion).toBeCloseTo(8.634, 2);
    expect(r.valores.tierraUnica).toBe(false);
  });
  it('relé muy inverso (k 13,5, α 1, Ia 50 A, kv 0,1) en reenganche: t″ = 13,5/(361,68/50 − 1)·0,1 = 0,2166 s', () => {
    const x = calcularTierraCT({ ...base, reenganche: { tipo: 'dependiente', curva: 'muy-inversa', Ia: 50, kv: 0.1 } });
    expect(x.pasos.find((p) => p.id === 't2')!.valor).toBeCloseTo(0.21657, 4);
    expect(x.valores.t).toBeCloseTo(0.71657, 4);
    expect(x.avisos.some((a) => a.mensaje.includes('interpolada'))).toBe(true);
  });
  it('neutro aislado, Imáx capacitiva 50 A: Id ≈ 49,91 A', () => {
    const x = calcularTierraCT({ ...base, neutro: { tipo: 'aislado', Imax: 50 } });
    expect(x.valores.Id).toBeCloseTo(49.913, 2);
  });
  it('capa de hormigón 0,1 m: Cs = 1 − 0,106·(1 − 150/3 000)/(0,306) = 0,6709', () => {
    const x = calcularTierraCT({ ...base, espesorSuperficial: 0.1 });
    expect(x.pasos.find((p) => p.id === 'Cs')!.valor).toBeCloseTo(1 - 0.106 * (0.95 / 0.306), 10);
  });
  it('electrodo de neutro con Kr″ = 0,3 → Rbt = 45 Ω > 37 → NO CUMPLE', () => {
    expect(calcularTierraCT({ ...base, KrNeutro: 0.3 }).cumple).toBe(false);
  });
});
