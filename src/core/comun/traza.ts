import type { Aviso, Comprobacion, NivelAviso, Operador, Paso, Resultado } from './tipos';
import { type MetaNormativa, referenciaDe } from '../../data/normativa/esquema';

function evaluar(valor: number, op: Operador, limite: number): boolean {
  // pequeña tolerancia relativa para evitar falsos NO CUMPLE por redondeo
  const tol = 1e-9 * Math.max(1, Math.abs(limite));
  switch (op) {
    case '<=': return valor <= limite + tol;
    case '<': return valor < limite;
    case '>=': return valor >= limite - tol;
    case '>': return valor > limite;
  }
}

/**
 * Acumulador de la traza de un cálculo. Se crea dentro de cada función de
 * cálculo y no escapa de ella, por lo que la función sigue siendo pura.
 */
export class Traza {
  private readonly pasos: Paso[] = [];
  private readonly comprobaciones: Comprobacion[] = [];
  private readonly avisos: Aviso[] = [];
  private readonly normas = new Set<string>();
  private readonly tablas = new Set<string>();

  /** Registra un paso y devuelve su valor (para encadenar en expresiones). */
  paso(p: Paso): number {
    this.pasos.push(p);
    if (p.referencia) this.normas.add(p.referencia);
    return p.valor;
  }

  /** Registra una comprobación normativa y devuelve si cumple. */
  comprobar(c: Omit<Comprobacion, 'cumple'>): boolean {
    const cumple = evaluar(c.valor, c.operador, c.limite);
    this.comprobaciones.push({ ...c, cumple });
    this.normas.add(c.referencia);
    return cumple;
  }

  aviso(nivel: NivelAviso, mensaje: string, referencia?: string): void {
    if (this.avisos.some((a) => a.mensaje === mensaje)) return;
    this.avisos.push(referencia ? { nivel, mensaje, referencia } : { nivel, mensaje });
  }

  /** Registra el uso de una tabla normativa; avisa si está pendiente de verificar. */
  usarTabla(meta: MetaNormativa): void {
    if (this.tablas.has(meta.id)) return;
    this.tablas.add(meta.id);
    this.normas.add(referenciaDe(meta));
    if (meta.estado === 'VERIFICAR') {
      this.aviso(
        'verificar',
        `Se han usado valores pendientes de verificar: ${meta.titulo} (${referenciaDe(meta)}).`,
        referenciaDe(meta),
      );
    }
  }

  norma(ref: string): void {
    this.normas.add(ref);
  }

  /** Incorpora la traza de un sub-cálculo (con prefijo opcional en los ids). */
  incorporar<T>(r: Resultado<T>, prefijo = ''): T {
    for (const p of r.pasos) this.pasos.push({ ...p, id: prefijo + p.id });
    for (const c of r.comprobaciones) this.comprobaciones.push({ ...c, id: prefijo + c.id });
    for (const a of r.avisos) this.aviso(a.nivel, a.mensaje, a.referencia);
    for (const n of r.normativa) this.normas.add(n);
    return r.valores;
  }

  resultado<O>(valores: O): Resultado<O> {
    return {
      valores,
      pasos: [...this.pasos],
      comprobaciones: [...this.comprobaciones],
      avisos: [...this.avisos],
      cumple: this.comprobaciones.every((c) => c.cumple),
      normativa: [...this.normas],
    };
  }
}
