import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as repo from './repositorio';
import { calcularMagnitudes } from '../../core/bt/magnitudes/magnitudes';
import type { DatosCalculo } from './repositorio';

const resultado = calcularMagnitudes({ sistema: 'trifasico', U: 400, P: 10000, cosPhi: 0.9 } as never);
const datos = (nombre = 'Magnitudes CGP'): DatosCalculo => ({
  ruta: '/bt/magnitudes', modulo: 'Magnitudes básicas', normativa: 'REBT', nombre,
  formulario: { form: { U: '400', P: '10' }, sistema: 'trifasico' },
  entrada: { sistema: 'trifasico', U: 400, P: 10000, cosPhi: 0.9 },
  principales: [{ etiqueta: 'I', valor: 16.04, unidad: 'A' }],
  resultado: resultado as never, cumple: null,
});

beforeEach(async () => {
  await repo.cerrarBD();
  indexedDB.deleteDatabase(repo.NOMBRE_BD);
});
afterEach(() => repo.cerrarBD());

describe('Repositorio de proyectos (IndexedDB)', () => {
  it('crea, lista ordenado por modificación, actualiza y elimina', async () => {
    const a = await repo.crearProyecto({ nombre: '  Nave A ', cliente: 'X' });
    expect(a.nombre).toBe('Nave A');
    await new Promise((r) => setTimeout(r, 5));
    const b = await repo.crearProyecto({ nombre: 'CT 630' });
    expect((await repo.listarProyectos()).map((p) => p.nombre)).toEqual(['CT 630', 'Nave A']);
    await new Promise((r) => setTimeout(r, 5));
    await repo.actualizarProyecto(a.id, { ubicacion: 'Sevilla' });
    expect((await repo.listarProyectos())[0]!.ubicacion).toBe('Sevilla');
    await repo.eliminarProyecto(b.id);
    expect(await repo.listarProyectos()).toHaveLength(1);
  });

  it('rechaza proyectos sin nombre', async () => {
    await expect(repo.crearProyecto({ nombre: '   ' })).rejects.toThrow(/nombre/);
  });

  it('guarda, actualiza, duplica y borra cálculos; borrar proyecto borra sus cálculos', async () => {
    const p = await repo.crearProyecto({ nombre: 'Edificio' });
    const c = await repo.guardarCalculo(p.id, datos());
    expect(c.proyectoId).toBe(p.id);
    expect((await repo.obtenerCalculo(c.id))!.resultado.pasos.length).toBeGreaterThan(0);
    const c2 = await repo.guardarCalculo(p.id, datos('segundo'));
    await new Promise((r) => setTimeout(r, 5));
    await repo.actualizarCalculo(c.id, { nombre: 'Renombrado' });
    // actualizar no cambia el orden dentro del proyecto
    expect((await repo.listarCalculos(p.id)).map((x) => x.nombre)).toEqual(['Renombrado', 'segundo']);
    await repo.eliminarCalculo(c2.id);
    const d = await repo.duplicarCalculo(c.id);
    expect(d.nombre).toBe('Renombrado (copia)');
    expect(await repo.contarCalculos(p.id)).toBe(2);
    await repo.eliminarCalculo(d.id);
    expect(await repo.listarCalculos(p.id)).toHaveLength(1);
    await repo.eliminarProyecto(p.id);
    expect(await repo.obtenerCalculo(c.id)).toBeUndefined();
  });

  it('no guarda cálculos en proyectos inexistentes', async () => {
    await expect(repo.guardarCalculo('no-existe', datos())).rejects.toThrow(/no existe/);
  });

  it('el historial conserva solo los últimos MAX_HISTORIAL, del más reciente al más antiguo', async () => {
    for (let i = 0; i < repo.MAX_HISTORIAL + 5; i++) {
      await repo.anadirHistorial(datos(`c${i}`));
      await new Promise((r) => setTimeout(r, 1));
    }
    const h = await repo.listarHistorial();
    expect(h).toHaveLength(repo.MAX_HISTORIAL);
    expect(h[0]!.nombre).toBe(`c${repo.MAX_HISTORIAL + 4}`);
    expect(h.at(-1)!.nombre).toBe('c5');
    await repo.vaciarHistorial();
    expect(await repo.listarHistorial()).toHaveLength(0);
  });

  it('exporta e importa un proyecto (ida y vuelta a JSON)', async () => {
    const p = await repo.crearProyecto({ nombre: 'Obra', autor: 'Ing.' });
    await repo.guardarCalculo(p.id, datos('uno'));
    await repo.guardarCalculo(p.id, datos('dos'));
    const json = JSON.parse(JSON.stringify(await repo.exportarProyecto(p.id))) as unknown;
    const q = await repo.importarProyecto(json);
    expect(q.id).not.toBe(p.id);
    expect(q.autor).toBe('Ing.');
    expect((await repo.listarCalculos(q.id)).map((c) => c.nombre).sort()).toEqual(['dos', 'uno']);
  });

  it('rechaza archivos de importación no válidos', async () => {
    await expect(repo.importarProyecto({ formato: 'otro' })).rejects.toThrow(/no es una copia/);
    await expect(repo.importarProyecto({ formato: 'calculadora-electrica/proyecto', version: 99, proyecto: { nombre: 'x' }, calculos: [] })).rejects.toThrow();
  });
});
