import { z } from 'zod';
import type { Resultado } from '../../core/comun/tipos';
import type { ValorInforme } from '../../export/informe';

/** Proyecto u obra que agrupa cálculos. */
export interface Proyecto {
  id: string;
  nombre: string;
  cliente?: string;
  ubicacion?: string;
  autor?: string;
  descripcion?: string;
  /** Fechas ISO 8601. */
  creado: string;
  modificado: string;
}

/**
 * Cálculo guardado (en un proyecto o en el historial).
 * Contiene el estado del formulario (para reabrirlo y editarlo) y el
 * resultado completo (para mostrarlo y exportarlo sin recalcular).
 */
export interface CalculoGuardado {
  id: string;
  /** null = historial (no pertenece a ningún proyecto). */
  proyectoId: string | null;
  /** Ruta del módulo, p. ej. `/bt/seccion`. */
  ruta: string;
  /** Título del módulo. */
  modulo: string;
  normativa: string;
  /** Nombre que le da el usuario (p. ej. «Derivación individual planta 2»). */
  nombre: string;
  /** Última modificación (ISO 8601). */
  fecha: string;
  /** Fecha de alta: fija el orden dentro del proyecto. */
  creado?: string;
  formulario: Record<string, unknown>;
  entrada: unknown;
  principales: ValorInforme[];
  resultado: Resultado<unknown>;
  /** null si el cálculo no tiene comprobaciones normativas. */
  cumple: boolean | null;
}

export type NuevoProyecto = Pick<Proyecto, 'nombre'> & Partial<Omit<Proyecto, 'id' | 'creado' | 'modificado'>>;

/** Formato del archivo de copia de seguridad de un proyecto. */
export const FORMATO_EXPORTACION = 'calculadora-electrica/proyecto';
export const VERSION_EXPORTACION = 1;

const texto = z.string().max(500).optional();
const esquemaCalculo = z.object({
  ruta: z.string().regex(/^\/[a-z0-9/-]+$/),
  modulo: z.string().max(200),
  normativa: z.string().max(2000),
  nombre: z.string().max(200),
  fecha: z.string(),
  formulario: z.record(z.string(), z.unknown()),
  entrada: z.unknown(),
  principales: z.array(z.object({ etiqueta: z.string(), valor: z.number().nullable().optional(), unidad: z.string(), decimales: z.number().optional() })),
  resultado: z.object({
    valores: z.unknown(), pasos: z.array(z.any()), comprobaciones: z.array(z.any()), avisos: z.array(z.any()),
    cumple: z.boolean(), normativa: z.array(z.string()),
  }),
  cumple: z.boolean().nullable(),
});

export const esquemaExportacion = z.object({
  formato: z.literal(FORMATO_EXPORTACION),
  version: z.number().int().min(1).max(VERSION_EXPORTACION),
  exportado: z.string().optional(),
  proyecto: z.object({ nombre: z.string().min(1).max(200), cliente: texto, ubicacion: texto, autor: texto, descripcion: z.string().max(5000).optional() }),
  calculos: z.array(esquemaCalculo).max(2000),
});
export type Exportacion = z.infer<typeof esquemaExportacion>;
