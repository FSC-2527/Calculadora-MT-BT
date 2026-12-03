import { describe, expect, it } from 'vitest';
import { calcularProtecciones, factorI2, fusibleI5s } from './protecciones';

/* Fuente: cálculo manual con los criterios de UNE-HD 60364-4-43 y las tablas de /src/data/normativa. */
describe('BT-5 Protecciones', () => {
  it('PIA C25 sobre cable de Iz = 30 A: cumple sobrecarga (I2 = 36,25 ≤ 43,5 A)', () => {
    const r = calcularProtecciones({ tipo: 'PIA', curva: 'C', Ib: 20, In: 25, Iz: 30 });
    expect(r.valores.I2).toBeCloseTo(36.25, 9);
    expect(r.cumple).toBe(true);
    expect(r.comprobaciones.map((c) => c.id)).toEqual(['IbIn', 'InIz', 'I2']);
  });

  it('In > Iz → NO CUMPLE', () => {
    const r = calcularProtecciones({ tipo: 'PIA', curva: 'C', Ib: 20, In: 32, Iz: 30 });
    expect(r.comprobaciones.find((c) => c.id === 'InIz')!.cumple).toBe(false);
    expect(r.cumple).toBe(false);
  });

  /*
   * Fusible gG 32 A sobre Iz = 34 A: I2 = 1,6·32 = 51,2 A ≤ 1,45·34 = 49,3 A → NO CUMPLE.
   * (Con fusibles gG la condición I2 ≤ 1,45·Iz equivale a In ≤ 0,906·Iz.)
   */
  it('fusible gG: I2 = 1,6·In puede no cumplir aun con In ≤ Iz', () => {
    const r = calcularProtecciones({ tipo: 'fusible-gG', Ib: 28, In: 32, Iz: 34 });
    expect(r.valores.I2).toBeCloseTo(51.2, 9);
    expect(r.comprobaciones.find((c) => c.id === 'InIz')!.cumple).toBe(true);
    expect(r.comprobaciones.find((c) => c.id === 'I2')!.cumple).toBe(false);
  });

  it('factores I2 por tipo y calibre', () => {
    expect(factorI2('PIA', 16)).toBe(1.45);
    expect(factorI2('IA-industrial', 250)).toBe(1.3);
    expect(factorI2('fusible-gG', 4)).toBe(2.1);
    expect(factorI2('fusible-gG', 10)).toBe(1.9);
    expect(factorI2('fusible-gG', 16)).toBe(1.6);
  });

  it('poder de corte: 6 kA frente a Icc 7,5 kA → NO CUMPLE', () => {
    const r = calcularProtecciones({ tipo: 'PIA', curva: 'C', Ib: 10, In: 16, Iz: 20, poderCorte: 6000, IkMax: 7500 });
    expect(r.comprobaciones.find((c) => c.id === 'PdC')!.cumple).toBe(false);
  });

  it('sin poder de corte indicado → aviso con el mínimo exigible', () => {
    const r = calcularProtecciones({ tipo: 'PIA', curva: 'C', Ib: 10, In: 16, Iz: 20, IkMax: 7500 });
    expect(r.avisos.some((a) => a.mensaje.includes('7,5 kA'))).toBe(true);
  });

  /* Icc mínima 150 A con PIA C16: disparo asegurado a 10·16 = 160 A > 150 A → NO CUMPLE; con curva B (80 A) cumple. */
  it('Icc mínima frente a curvas B/C/D', () => {
    const c = calcularProtecciones({ tipo: 'PIA', curva: 'C', Ib: 10, In: 16, Iz: 20, IkMin: 150 });
    expect(c.valores.Idisparo).toBe(160);
    expect(c.comprobaciones.find((x) => x.id === 'IkMin')!.cumple).toBe(false);
    expect(c.avisos.some((a) => a.mensaje.includes('In ≤ 15'))).toBe(true);
    const b = calcularProtecciones({ tipo: 'PIA', curva: 'B', Ib: 10, In: 16, Iz: 20, IkMin: 150 });
    expect(b.valores.Idisparo).toBe(80);
    expect(b.cumple).toBe(true);
    const d = calcularProtecciones({ tipo: 'PIA', curva: 'D', Ib: 10, In: 16, Iz: 20, IkMin: 150 });
    expect(d.valores.Idisparo).toBe(320);
  });

  it('interruptor industrial: Im = 2 000 A ± 20 % → Icc mín. ≥ 2 400 A', () => {
    const r = calcularProtecciones({ tipo: 'IA-industrial', Ib: 180, In: 250, Ir: 200, Iz: 210, Im: 2000, IkMin: 2300 });
    expect(r.valores.Iajuste).toBe(200);
    expect(r.valores.I2).toBeCloseTo(260, 9);
    expect(r.valores.Idisparo).toBeCloseTo(2400, 9);
    expect(r.comprobaciones.find((x) => x.id === 'IkMin')!.cumple).toBe(false);
  });

  it('fusible gG: fusión en 5 s (dato tabulado y calibre superior)', () => {
    expect(fusibleI5s(63)).toBe(320);
    expect(fusibleI5s(70)).toBe(425); // conservador: toma el de 80 A
    expect(fusibleI5s(2000)).toBeUndefined();
    const r = calcularProtecciones({ tipo: 'fusible-gG', Ib: 50, In: 63, Iz: 80, IkMin: 400 });
    expect(r.valores.Idisparo).toBe(320);
    expect(r.comprobaciones.find((x) => x.id === 'IkMin')!.cumple).toBe(true);
    expect(r.avisos.some((a) => a.nivel === 'verificar')).toBe(true);
  });

  /*
   * Solicitación térmica: Cu XLPE 2,5 mm² (k = 143): k²S² = 143²·2,5² = 127 806 A²s
   *   Icc mín. 300 A → t_adm = 127 806/300² = 1,42 s ; Icc máx. 6 000 A → t_adm = 3,55 ms (< 0,1 s → aviso I²t)
   */
  it('solicitación térmica del cable', () => {
    const r = calcularProtecciones({
      tipo: 'PIA', curva: 'C', Ib: 16, In: 20, Iz: 26, IkMin: 300, IkMax: 6000, poderCorte: 6000,
      cable: { material: 'Cu', aislamiento: 'XLPE', seccion: 2.5 },
    });
    expect(r.pasos.find((p) => p.id === 'k2S2')!.valor).toBeCloseTo(127_806.25, 6);
    expect(r.valores.tAdmIkMin).toBeCloseTo(1.42007, 4);
    expect(r.valores.tAdmIkMax).toBeCloseTo(0.0035502, 6);
    expect(r.avisos.some((a) => a.mensaje.includes('I²t'))).toBe(true);
    const conI2t = calcularProtecciones({
      tipo: 'PIA', curva: 'C', Ib: 16, In: 20, Iz: 26, IkMax: 6000, poderCorte: 6000, energiaPasante: 40_000,
      cable: { material: 'Cu', aislamiento: 'XLPE', seccion: 2.5 },
    });
    expect(conI2t.comprobaciones.find((c) => c.id === 'I2t')!.cumple).toBe(true);
    const conT = calcularProtecciones({
      tipo: 'fusible-gG', Ib: 16, In: 20, Iz: 26, IkMin: 300, tiempoDespeje: 2,
      cable: { material: 'Cu', aislamiento: 'XLPE', seccion: 2.5 },
    });
    expect(conT.comprobaciones.find((c) => c.id === 'tDesp')!.cumple).toBe(false);
  });

  it('sugiere el calibre normalizado', () => {
    const r = calcularProtecciones({ tipo: 'PIA', curva: 'C', Ib: 17, In: 25, Iz: 30 });
    expect(r.valores.calibreSugerido).toBe(20);
  });

  it('valida curva del PIA, Im del industrial e Ir ≤ In', () => {
    expect(() => calcularProtecciones({ tipo: 'PIA', Ib: 10, In: 16, Iz: 20 })).toThrow(/curva/);
    expect(() => calcularProtecciones({ tipo: 'IA-industrial', Ib: 10, In: 16, Iz: 20, IkMin: 100 })).toThrow(/Im/);
    expect(() => calcularProtecciones({ tipo: 'IA-industrial', Ib: 10, In: 16, Ir: 20, Iz: 20 })).toThrow(/Ir no puede/);
  });
});
