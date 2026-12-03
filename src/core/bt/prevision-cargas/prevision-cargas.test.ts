import { describe, expect, it } from 'vitest';
import { calcularPrevisionCargas, coeficienteSimultaneidad } from './prevision-cargas';
import { ErrorEntrada } from '../../comun/validacion';

/* Fuente: ITC-BT-10, tabla 1 y apartados 3.1 a 3.4. Cálculo manual. */
describe('BT-7 Previsión de cargas (ITC-BT-10)', () => {
  it('coeficientes de la tabla 1 y fórmula para n > 21', () => {
    expect(coeficienteSimultaneidad(1)).toBe(1);
    expect(coeficienteSimultaneidad(4)).toBe(3.8);
    expect(coeficienteSimultaneidad(10)).toBe(8.5);
    expect(coeficienteSimultaneidad(21)).toBe(15.3);
    expect(coeficienteSimultaneidad(25)).toBeCloseTo(17.3, 10);
    expect(coeficienteSimultaneidad(25, true)).toBe(25);
  });

  it('edificio completo: 25 viv. 5 750 W + SG 15 kW + local 80 m² + garaje 500 m² + 30 plazas VE', () => {
    // 5 750·17,3 = 99 475 ; local max(8 000; 3 450) ; garaje 10·500 = 5 000 ; VE 3 680·3 = 11 040
    const r = calcularPrevisionCargas({
      viviendas: [{ cantidad: 25, potencia: 5750 }], serviciosGenerales: 15000,
      locales: [{ superficie: 80 }], garajes: [{ superficie: 500, ventilacion: 'natural' }], plazasVE: 30,
    });
    expect(r.valores.Pviviendas).toBeCloseTo(99475, 6);
    expect(r.valores.Plocales).toBe(8000);
    expect(r.valores.Pgarajes).toBe(5000);
    expect(r.valores.PVE).toBeCloseTo(11040, 6);
    expect(r.valores.Ptotal).toBeCloseTo(138515, 6);
    expect(r.valores.I).toBeCloseTo(199.93, 2);
  });

  it('grados mixtos: 4×5 750 + 4×9 200 → media 7 475 W × 7 = 52 325 W', () => {
    const r = calcularPrevisionCargas({ viviendas: [{ cantidad: 4, potencia: 5750 }, { cantidad: 4, potencia: 9200 }] });
    expect(r.valores.Pviviendas).toBeCloseTo(52325, 6);
  });

  it('mínimos: local de 20 m² → 3 450 W; garaje forzada 100 m² → 3 450 W; VE con SPL ×0,3', () => {
    const r = calcularPrevisionCargas({ locales: [{ superficie: 20 }], garajes: [{ superficie: 100, ventilacion: 'forzada' }], plazasVE: 20, conSPL: true });
    expect(r.valores.Plocales).toBe(3450);
    expect(r.valores.Pgarajes).toBe(3450);
    expect(r.valores.PVE).toBeCloseTo(3680 * 2 * 0.3, 6);
    expect(r.avisos.some((a) => a.nivel === 'verificar')).toBe(false);
  });

  it('vivienda por debajo de 5 750 W → NO CUMPLE', () => {
    expect(calcularPrevisionCargas({ viviendas: [{ cantidad: 2, potencia: 3450 }] }).cumple).toBe(false);
  });

  it('sin cargas → error de entrada', () => {
    expect(() => calcularPrevisionCargas({})).toThrow(ErrorEntrada);
  });
});
