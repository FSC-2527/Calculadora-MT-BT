import { z } from 'zod';

/** Error lanzado por el motor cuando la entrada no es válida. */
export class ErrorEntrada extends Error {
  constructor(public readonly errores: Record<string, string>) {
    super('Datos de entrada no válidos: ' + Object.entries(errores).map(([k, v]) => `${k}: ${v}`).join('; '));
    this.name = 'ErrorEntrada';
  }
}

export type Validado<T> = { ok: true; datos: T } | { ok: false; errores: Record<string, string> };

/** Valida sin lanzar: para la interfaz (mensajes por campo). */
export function validar<S extends z.ZodType>(esquema: S, entrada: unknown): Validado<z.infer<S>> {
  const r = esquema.safeParse(entrada);
  if (r.success) return { ok: true, datos: r.data };
  const errores: Record<string, string> = {};
  for (const issue of r.error.issues) {
    const clave = issue.path.join('.') || '_';
    if (!(clave in errores)) errores[clave] = issue.message;
  }
  return { ok: false, errores };
}

/** Valida y lanza `ErrorEntrada`: para el motor. */
export function exigir<S extends z.ZodType>(esquema: S, entrada: unknown): z.infer<S> {
  const r = validar(esquema, entrada);
  if (!r.ok) throw new ErrorEntrada(r.errores);
  return r.datos;
}

// --- Constructores de campos con mensajes en español ---------------------

const num = (campo: string) =>
  z.number({ error: (i) => (i.input === undefined ? `${campo}: obligatorio` : `${campo}: debe ser un número`) })
    .refine(Number.isFinite, { error: `${campo}: debe ser un número finito` });

export const positivo = (campo: string) =>
  num(campo).refine((x) => x > 0, { error: `${campo} debe ser mayor que 0` });

export const noNegativo = (campo: string) =>
  num(campo).refine((x) => x >= 0, { error: `${campo} no puede ser negativo` });

export const enRango = (campo: string, min: number, max: number, unidad = '') =>
  num(campo).refine((x) => x >= min && x <= max, {
    error: `${campo} debe estar entre ${String(min).replace('.', ',')} y ${String(max).replace('.', ',')}${unidad ? ' ' + unidad : ''}`,
  });

export const factorPotencia = (campo = 'cos φ') =>
  num(campo).refine((x) => x > 0 && x <= 1, { error: `${campo} debe estar entre 0 (excluido) y 1` });

export const sistema = z.enum(['monofasico', 'trifasico'], { error: 'Sistema: elija monofásico o trifásico' });
export const material = z.enum(['Cu', 'Al'], { error: 'Material: elija Cu o Al' });
export const aislamiento = z.enum(['PVC', 'XLPE'], { error: 'Aislamiento: elija PVC o XLPE' });
