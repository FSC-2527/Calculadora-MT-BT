import { describe, expect, it } from 'vitest';
import { calcularConductorProteccion } from './conductor-proteccion';

/*
 * Casos resueltos a mano con la tabla 2 de la ITC-BT-18 (S ≤ 16 → S; ≤ 35 → 16; > 35 → S/2),
 * tabla 1 de la ITC-BT-14, tabla 1 de la ITC-BT-07 y S = √(I²t)/k (UNE-HD 60364-5-54 543.1.2).
 */
describe('BT-6 Conductor de protección y neutro', () => {
  it.each([[1.5, 1.5], [10, 10], [16, 16], [25, 16], [35, 16], [50, 25], [70, 35], [95, 50], [240, 120]])(
    'fase %s mm² Cu → PE %s mm² (tabla 2, S/2 redondeado a normalizada)', (S, pe) => {
      expect(calcularConductorProteccion({ seccionFase: S }).valores.seccionPE).toBe(pe);
    });

  it('PE de Al con fases de Cu: 16·0,028264/0,017241 = 26,2 → 35 mm²', () => {
    const r = calcularConductorProteccion({ seccionFase: 25, materialPE: 'Al' });
    expect(r.pasos.find((p) => p.id === 'SpEquiv')!.valor).toBeCloseTo(26.23, 2);
    expect(r.valores.seccionPE).toBe(35);
  });

  it('PE separado sin protección mecánica: mínimo 4 mm² Cu (ITC-BT-18 ap. 3.4)', () => {
    expect(calcularConductorProteccion({ seccionFase: 1.5, tipoPE: 'separado-sin-proteccion' }).valores.seccionPE).toBe(4);
    expect(calcularConductorProteccion({ seccionFase: 1.5, tipoPE: 'separado-protegido' }).valores.seccionPE).toBe(2.5);
  });

  it('adiabática: √(1000²·0,4)/143 = 4,42 mm² ≤ 6 mm² → CUMPLE; con 0,2 s y 2 kA en 2,5 mm² NO CUMPLE', () => {
    const r = calcularConductorProteccion({ seccionFase: 6, Ik: 1000, t: 0.4 });
    expect(r.valores.seccionPEAdiabatica).toBeCloseTo(4.423, 3);
    expect(r.cumple).toBe(true);
    const r2 = calcularConductorProteccion({ seccionFase: 2.5, Ik: 2000, t: 0.2 });
    expect(r2.valores.seccionPEAdiabatica).toBeCloseTo(6.255, 3);
    expect(r2.cumple).toBe(false);
  });

  it('LGA 95 mm² Cu → neutro 50 mm², tubo 140 mm (ITC-BT-14 tabla 1)', () => {
    const r = calcularConductorProteccion({ seccionFase: 95, instalacion: 'lga' });
    expect(r.valores.seccionNeutro).toBe(50);
    expect(r.valores.tuboLGA).toBe(140);
  });

  it('LGA 6 mm² Cu → NO CUMPLE sección mínima de 10 mm²', () => {
    expect(calcularConductorProteccion({ seccionFase: 6, instalacion: 'lga' }).cumple).toBe(false);
  });

  it('red subterránea 150 mm² Al → neutro 70 mm² (ITC-BT-07 tabla 1)', () => {
    expect(calcularConductorProteccion({ seccionFase: 150, materialFase: 'Al', materialPE: 'Al', instalacion: 'distribucion' }).valores.seccionNeutro).toBe(70);
  });

  it('equipotencial: max(PE/2; 6) → fase 95 (PE 50) → 25 mm²; fase 10 → 6 mm²', () => {
    expect(calcularConductorProteccion({ seccionFase: 95 }).valores.seccionEquipotencial).toBe(25);
    expect(calcularConductorProteccion({ seccionFase: 10 }).valores.seccionEquipotencial).toBe(6);
  });
});
