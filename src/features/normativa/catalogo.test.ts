import { describe, expect, it } from 'vitest';
import { CATALOGO } from './catalogo';

describe('Catálogo de tablas normativas', () => {
  it('incluye las tablas de BT y MT con fuente y estado', () => {
    expect(CATALOGO.length).toBeGreaterThan(20);
    expect(CATALOGO.some((t) => t.archivo.startsWith('mt/'))).toBe(true);
    for (const t of CATALOGO) {
      expect(t.fuente.length).toBeGreaterThan(3);
      expect(['confirmado', 'VERIFICAR']).toContain(t.estado);
    }
  });
  it('detecta las tablas pendientes de verificar', () => {
    expect(CATALOGO.filter((t) => t.estado === 'VERIFICAR' || t.entradasVerificar.length).length).toBeGreaterThan(0);
  });
  it('identificadores únicos', () => {
    expect(new Set(CATALOGO.map((t) => t.id)).size).toBe(CATALOGO.length);
  });
});
