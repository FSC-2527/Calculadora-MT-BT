/**
 * Persistencia local de proyectos, cálculos e historial en IndexedDB.
 * Todo se guarda en el dispositivo; la copia de seguridad se hace
 * exportando cada proyecto a JSON.
 */
import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import {
  type CalculoGuardado, type Exportacion, type NuevoProyecto, type Proyecto,
  esquemaExportacion, FORMATO_EXPORTACION, VERSION_EXPORTACION,
} from './tipos';

export const NOMBRE_BD = 'calculadora-electrica';
export const MAX_HISTORIAL = 50;

interface Esquema extends DBSchema {
  proyectos: { key: string; value: Proyecto; indexes: { modificado: string } };
  calculos: { key: string; value: CalculoGuardado; indexes: { proyecto: string; fecha: string } };
  historial: { key: string; value: CalculoGuardado; indexes: { fecha: string } };
}

let bd: Promise<IDBPDatabase<Esquema>> | null = null;
function abrir() {
  bd ??= openDB<Esquema>(NOMBRE_BD, 1, {
    upgrade(db) {
      db.createObjectStore('proyectos', { keyPath: 'id' }).createIndex('modificado', 'modificado');
      const c = db.createObjectStore('calculos', { keyPath: 'id' });
      c.createIndex('proyecto', 'proyectoId');
      c.createIndex('fecha', 'fecha');
      db.createObjectStore('historial', { keyPath: 'id' }).createIndex('fecha', 'fecha');
    },
  });
  return bd;
}

/** Cierra la conexión (tests). */
export async function cerrarBD() {
  if (bd) (await bd).close();
  bd = null;
}

export function nuevoId(): string {
  // randomUUID no existe fuera de contextos seguros (p. ej. http://192.168.x.x)
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
const ahora = () => new Date().toISOString();
/** Copia profunda a datos planos (elimina funciones y referencias de React). */
const plano = <T>(x: T): T => JSON.parse(JSON.stringify(x, (_k, v: unknown) => (typeof v === 'number' && !Number.isFinite(v) ? null : v))) as T;

// ---------- Proyectos ----------

export async function listarProyectos(): Promise<Proyecto[]> {
  const todos = await (await abrir()).getAll('proyectos');
  return todos.sort((a, b) => b.modificado.localeCompare(a.modificado));
}

export async function obtenerProyecto(id: string): Promise<Proyecto | undefined> {
  return (await abrir()).get('proyectos', id);
}

export async function crearProyecto(datos: NuevoProyecto): Promise<Proyecto> {
  const nombre = datos.nombre.trim();
  if (!nombre) throw new Error('El proyecto necesita un nombre.');
  const p: Proyecto = { ...limpiar(datos), nombre, id: nuevoId(), creado: ahora(), modificado: ahora() };
  await (await abrir()).put('proyectos', p);
  return p;
}

export async function actualizarProyecto(id: string, cambios: Partial<NuevoProyecto>): Promise<Proyecto> {
  const db = await abrir();
  const p = await db.get('proyectos', id);
  if (!p) throw new Error('El proyecto no existe.');
  const nuevo: Proyecto = { ...p, ...limpiar(cambios), id, modificado: ahora() };
  if (!nuevo.nombre.trim()) throw new Error('El proyecto necesita un nombre.');
  await db.put('proyectos', nuevo);
  return nuevo;
}

/** Elimina el proyecto y todos sus cálculos. */
export async function eliminarProyecto(id: string): Promise<void> {
  const tx = (await abrir()).transaction(['proyectos', 'calculos'], 'readwrite');
  const ids = await tx.objectStore('calculos').index('proyecto').getAllKeys(id);
  await Promise.all([...ids.map((k) => tx.objectStore('calculos').delete(k)), tx.objectStore('proyectos').delete(id), tx.done]);
}

async function tocarProyecto(id: string) {
  const db = await abrir();
  const p = await db.get('proyectos', id);
  if (p) await db.put('proyectos', { ...p, modificado: ahora() });
}

function limpiar<T extends object>(o: T): T {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v])) as T;
}

// ---------- Cálculos de proyecto ----------

export type DatosCalculo = Omit<CalculoGuardado, 'id' | 'proyectoId' | 'fecha' | 'creado'>;

export async function listarCalculos(proyectoId: string): Promise<CalculoGuardado[]> {
  const cs = await (await abrir()).getAllFromIndex('calculos', 'proyecto', proyectoId);
  return cs.sort((a, b) => (a.creado ?? a.fecha).localeCompare(b.creado ?? b.fecha));
}

export async function contarCalculos(proyectoId: string): Promise<number> {
  return (await abrir()).countFromIndex('calculos', 'proyecto', proyectoId);
}

export async function obtenerCalculo(id: string): Promise<CalculoGuardado | undefined> {
  return (await abrir()).get('calculos', id);
}

export async function guardarCalculo(proyectoId: string, datos: DatosCalculo): Promise<CalculoGuardado> {
  if (!(await obtenerProyecto(proyectoId))) throw new Error('El proyecto no existe.');
  const c: CalculoGuardado = { ...plano(datos), id: nuevoId(), proyectoId, fecha: ahora(), creado: ahora() };
  await (await abrir()).put('calculos', c);
  await tocarProyecto(proyectoId);
  return c;
}

/** Sustituye los datos de un cálculo existente (mantiene id y proyecto). */
export async function actualizarCalculo(id: string, datos: Partial<DatosCalculo>): Promise<CalculoGuardado> {
  const db = await abrir();
  const c = await db.get('calculos', id);
  if (!c) throw new Error('El cálculo no existe.');
  const nuevo: CalculoGuardado = { ...c, ...plano(datos), id, proyectoId: c.proyectoId, fecha: ahora() };
  await db.put('calculos', nuevo);
  if (c.proyectoId) await tocarProyecto(c.proyectoId);
  return nuevo;
}

export async function duplicarCalculo(id: string): Promise<CalculoGuardado> {
  const c = await obtenerCalculo(id);
  if (!c?.proyectoId) throw new Error('El cálculo no existe.');
  const { id: _i, proyectoId, fecha: _f, creado: _c, ...datos } = c;
  return guardarCalculo(proyectoId, { ...datos, nombre: `${c.nombre} (copia)` });
}

export async function eliminarCalculo(id: string): Promise<void> {
  const c = await obtenerCalculo(id);
  await (await abrir()).delete('calculos', id);
  if (c?.proyectoId) await tocarProyecto(c.proyectoId);
}

// ---------- Historial ----------

export async function anadirHistorial(datos: DatosCalculo): Promise<CalculoGuardado> {
  const db = await abrir();
  const c: CalculoGuardado = { ...plano(datos), id: nuevoId(), proyectoId: null, fecha: ahora() };
  const tx = db.transaction('historial', 'readwrite');
  await tx.store.put(c);
  const claves = await tx.store.index('fecha').getAllKeys();
  const sobran = claves.length - MAX_HISTORIAL;
  for (let i = 0; i < sobran; i++) await tx.store.delete(claves[i]!);
  await tx.done;
  return c;
}

export async function listarHistorial(): Promise<CalculoGuardado[]> {
  return (await (await abrir()).getAllFromIndex('historial', 'fecha')).reverse();
}

export async function obtenerHistorial(id: string): Promise<CalculoGuardado | undefined> {
  return (await abrir()).get('historial', id);
}

export async function eliminarHistorial(id: string): Promise<void> {
  await (await abrir()).delete('historial', id);
}

export async function vaciarHistorial(): Promise<void> {
  await (await abrir()).clear('historial');
}

// ---------- Copia de seguridad ----------

export async function exportarProyecto(id: string): Promise<Exportacion> {
  const p = await obtenerProyecto(id);
  if (!p) throw new Error('El proyecto no existe.');
  const { id: _i, creado: _cr, modificado: _m, ...proyecto } = p;
  const calculos = (await listarCalculos(id)).map(({ id: _id, proyectoId: _p, creado: _c, ...c }) => c);
  return plano({ formato: FORMATO_EXPORTACION, version: VERSION_EXPORTACION, exportado: ahora(), proyecto, calculos });
}

/** Importa una copia de seguridad como proyecto nuevo (ids nuevos). */
export async function importarProyecto(json: unknown): Promise<Proyecto> {
  const r = esquemaExportacion.safeParse(json);
  if (!r.success) throw new Error('El archivo no es una copia de seguridad válida de la calculadora.');
  const { proyecto, calculos } = r.data;
  const p = await crearProyecto(proyecto);
  const tx = (await abrir()).transaction('calculos', 'readwrite');
  for (const [i, c] of calculos.entries()) {
    // conserva el orden del archivo
    const creado = new Date(Date.now() + i).toISOString();
    await tx.store.put({ ...(c as Omit<CalculoGuardado, 'id' | 'proyectoId'>), id: nuevoId(), proyectoId: p.id, creado });
  }
  await tx.done;
  return p;
}
