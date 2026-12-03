import { describe, expect, it } from 'vitest';
import { calcularSolicitacion } from './solicitacion-termica';

/*
 * Fuente: ITC-LAT 06 tablas 25/26 (K Al XLPE = 94 A/mm² a 1 s).
 * Contraste: FYZ30000 (e-distribución) tabla 7 — Al XLPE 95 mm²: 28,2 kA (0,1 s), 12,6 kA (0,5 s), 8,9 kA (1 s); 150 mm²: 14,1 kA (1 s).
 */
describe('MT-4 Solicitación térmica', () => {
  it.each([[95, 0.1, 28.2], [95, 0.5, 12.6], [95, 1, 8.9], [150, 1, 14.1]])('Al XLPE %s mm², %s s → %s kA', (S, t, kA) => {
    const r = calcularSolicitacion({ material: 'Al', aislamiento: 'XLPE', seccion: S, t });
    expect(Math.round(r.valores.IccConductor / 100) / 10).toBe(kA);
  });

  it('corrección por temperatura inicial 40 °C (Al, XLPE): k = √(ln(478/268)/ln(478/318)) = 1,1915', () => {
    const r = calcularSolicitacion({ material: 'Al', aislamiento: 'XLPE', seccion: 95, t: 1, thetaInicial: 40 });
    expect(r.pasos.find((p) => p.id === 'ktheta')!.valor).toBeCloseTo(1.191522, 5);
  });

  it('Icc de 16 kA en 0,5 s sobre 95 mm² Al → NO CUMPLE; sección mínima 16000·√0,5/94 = 120,4 mm²', () => {
    const r = calcularSolicitacion({ material: 'Al', aislamiento: 'XLPE', seccion: 95, t: 0.5, Icc: 16000 });
    expect(r.cumple).toBe(false);
    expect(r.valores.seccionMinima).toBeCloseTo(120.36, 2);
  });

  it('pantalla Cu 16 mm², 70 → 180 °C: Kp = 226·√ln(414,5/304,5) = 125,5 → 2 008 A en 1 s ≥ 1 000 A', () => {
    const r = calcularSolicitacion({ seccion: 240, t: 1, pantalla: { material: 'Cu', seccion: 16 } });
    expect(r.pasos.find((p) => p.id === 'Kp')!.valor).toBeCloseTo(125.507, 2);
    expect(r.valores.IccPantalla).toBeCloseTo(2008.1, 0);
    expect(r.comprobaciones.find((c) => c.id === 'pantalla1000')!.cumple).toBe(true);
    expect(r.avisos.some((a) => a.nivel === 'verificar')).toBe(false);
  });
});
