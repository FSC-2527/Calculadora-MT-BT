import { describe, expect, it } from 'vitest';
import { decimalesAuto, formatear, parsearNumero, redondear, tex } from './formato';
import { aBase, deBase, unidadesDe } from './unidades';
import { escalonSuperior, interpolar, normalizadoSuperior, claveInferiorOIgual } from './tablas';
import { Traza } from './traza';
import { validar } from './validacion';
import { z } from 'zod';

describe('formato', () => {
  it('formatea en español', () => {
    expect(formatear(1234.567, 2)).toBe('1234,57'.replace('1234', '1.234'));
    expect(formatear(0.0123)).toBe('0,0123');
    expect(formatear(Infinity)).toBe('∞');
    expect(formatear(Number.NaN)).toBe('—');
  });
  it('LaTeX con coma protegida y sin agrupación', () => {
    expect(tex(1234.5, 1)).toBe('1234{,}5');
    expect(tex(Infinity)).toBe('\\infty');
  });
  it('decimales automáticos', () => {
    expect(decimalesAuto(0)).toBe(0);
    expect(decimalesAuto(1500)).toBe(0);
    expect(decimalesAuto(150)).toBe(1);
    expect(decimalesAuto(15)).toBe(2);
    expect(decimalesAuto(1.5)).toBe(3);
    expect(decimalesAuto(0.015)).toBe(4);
  });
  it('parsea números en formato español e inglés', () => {
    expect(parsearNumero('1,5')).toBe(1.5);
    expect(parsearNumero('1.5')).toBe(1.5);
    expect(parsearNumero('1.234,5')).toBe(1234.5);
    expect(parsearNumero('1,234.5')).toBe(1234.5);
    expect(parsearNumero('1 234,5')).toBe(1234.5);
    expect(parsearNumero('2e3')).toBe(2000);
    expect(parsearNumero('')).toBeNaN();
    expect(parsearNumero('abc')).toBeNaN();
  });
  it('redondea', () => expect(redondear(0.1 + 0.2, 2)).toBe(0.3));
});

describe('unidades', () => {
  it('convierte a base y desde base', () => {
    expect(aBase('potenciaActiva', 15, 'kW')).toBe(15000);
    expect(aBase('tension', 20, 'kV')).toBe(20000);
    expect(deBase('impedanciaLineal', 0.00008, 'Ω/km')).toBeCloseTo(0.08, 12);
    expect(aBase('impedanciaLineal', 0.08, 'mΩ/m')).toBeCloseTo(0.00008, 12);
    expect(unidadesDe('longitud')).toEqual(['m', 'km']);
  });
  it('rechaza unidades desconocidas', () => {
    // @ts-expect-error unidad inválida
    expect(() => aBase('tension', 1, 'MV')).toThrow(/Unidad desconocida/);
    // @ts-expect-error unidad inválida
    expect(() => deBase('tension', 1, 'MV')).toThrow(/Unidad desconocida/);
  });
});

describe('tablas', () => {
  const t = { 10: 1, 20: 2, 40: 4 };
  it('interpola y avisa fuera de rango', () => {
    expect(interpolar(t, 15)).toEqual({ valor: 1.5, interpolado: true, fueraDeRango: false });
    expect(interpolar(t, 20)).toEqual({ valor: 2, interpolado: false, fueraDeRango: false });
    expect(interpolar(t, 5).fueraDeRango).toBe(true);
    expect(interpolar(t, 50)).toEqual({ valor: 4, interpolado: false, fueraDeRango: true });
    expect(() => interpolar({}, 1)).toThrow();
  });
  it('escalón superior conservador', () => {
    expect(escalonSuperior(t, 15).valor).toBe(2);
    expect(escalonSuperior(t, 50)).toEqual({ valor: 4, interpolado: false, fueraDeRango: true });
  });
  it('series normalizadas', () => {
    expect(normalizadoSuperior([6, 10, 16], 10.5)).toBe(16);
    expect(normalizadoSuperior([6, 10, 16], 17)).toBeUndefined();
    expect(claveInferiorOIgual([0, 0.1, 0.2], 0.15)).toBe(0.1);
  });
});

describe('traza y validación', () => {
  it('acumula pasos, comprobaciones y avisos sin duplicados', () => {
    const t = new Traza();
    t.paso({ id: 'a', titulo: 'A', simbolo: 'a', formula: '', valor: 1, unidad: '', referencia: 'X' });
    t.comprobar({ id: 'c', descripcion: '', expresion: '', valor: 1, operador: '<', limite: 2, unidad: '', referencia: 'Y' });
    t.comprobar({ id: 'd', descripcion: '', expresion: '', valor: 3, operador: '>', limite: 2, unidad: '', referencia: 'Y' });
    t.aviso('info', 'm');
    t.aviso('info', 'm');
    const r = t.resultado({});
    expect(r.cumple).toBe(true);
    expect(r.avisos).toHaveLength(1);
    expect(r.normativa).toEqual(['X', 'Y']);
  });
  it('tolerancia numérica en comprobaciones ≤', () => {
    const t = new Traza();
    expect(t.comprobar({ id: 'c', descripcion: '', expresion: '', valor: 5 + 1e-12, operador: '<=', limite: 5, unidad: '', referencia: '' })).toBe(true);
  });
  it('validar devuelve errores por campo', () => {
    const r = validar(z.object({ a: z.number({ error: 'a obligatorio' }) }), {});
    expect(r).toEqual({ ok: false, errores: { a: 'a obligatorio' } });
  });
});

import { unidadTex, texMiles } from './formato';
describe('formato LaTeX de unidades', () => {
  it('convierte símbolos', () => {
    expect(unidadTex('Ω/km')).toBe('\\mathrm{\\Omega /km}');
    expect(unidadTex('A²·s')).toBe('\\mathrm{A^2\\cdot s}');
    expect(unidadTex('°C')).toBe('\\mathrm{^{\\circ}C}');
    expect(unidadTex('')).toBe('');
    expect(texMiles(21488.3, 0)).toBe('21\\,488');
    expect(texMiles(1099.77, 1)).toBe('1\\,099{,}8');
  });
});
