import type { Resultado } from '../core/comun/tipos';
import { formatear } from '../core/comun/formato';
import { latexATexto } from './texto';

export interface ValorInforme {
  etiqueta: string;
  valor: number | null | undefined;
  unidad: string;
  decimales?: number;
}

/** Todo lo necesario para generar la memoria de un cálculo (PDF o Excel). */
export interface Informe {
  titulo: string;
  normativa: string;
  fecha: Date;
  proyecto?: string;
  autor?: string;
  entrada: unknown;
  principales: ValorInforme[];
  resultado: Resultado<unknown>;
}

/** Etiquetas legibles de los campos de entrada más comunes. */
const ETIQUETAS: Record<string, string> = {
  sistema: 'Sistema', U: 'Tensión U (V)', U0: 'Tensión U0 (V)', P: 'Potencia activa P (W)', Q: 'Potencia reactiva Q (var)', S: 'Potencia aparente S (VA)',
  I: 'Intensidad I (A)', Ib: 'Intensidad de diseño Ib (A)', In: 'Intensidad asignada In (A)', Iz: 'Intensidad admisible Iz (A)',
  cosPhi: 'cos φ', cosPhi1: 'cos φ inicial', cosPhi2: 'cos φ objetivo', L: 'Longitud L (m)', longitud: 'Longitud (m)', material: 'Material',
  aislamiento: 'Aislamiento', metodo: 'Método de instalación', seccion: 'Sección (mm²)', seccionFase: 'Sección de fase (mm²)',
  temperaturaAmbiente: 'Temperatura ambiente (°C)', reactancia: 'Reactancia (Ω/km)', conductoresParalelo: 'Conductores en paralelo',
  tramo: 'Tramo', limitePct: 'Límite (%)', caidaPreviaPct: 'Caída previa (%)', f: 'Frecuencia (Hz)', conexion: 'Conexión',
  resistividad: 'Resistividad ρ (Ω·m)', IDn: 'Sensibilidad IΔn (A)', emplazamiento: 'Emplazamiento', canalizacion: 'Canalización',
  cantidad: 'Cantidad', potencia: 'Potencia (W)', superficie: 'Superficie (m²)', diametro: 'Diámetro (mm)', tipo: 'Tipo', dimension: 'Dimensión (m)',
  Ik: 'Intensidad de defecto Ik (A)', t: 'Tiempo t (s)', tipoPE: 'Disposición del PE', materialFase: 'Material de fase', materialPE: 'Material del PE',
  instalacion: 'Instalación', plazasVE: 'Plazas de aparcamiento', conSPL: 'Con SPL', tarifaNocturna: 'Tarifa nocturna', serviciosGenerales: 'Servicios generales (W)',
};

const textoValor = (v: unknown): string =>
  typeof v === 'number' ? formatear(v) : typeof v === 'boolean' ? (v ? 'Sí' : 'No') : String(v);

/** Aplana la entrada (objetos y listas anidados) en filas etiqueta–valor. */
export function aplanarEntrada(obj: unknown, prefijo = ''): { campo: string; valor: string }[] {
  if (obj === null || obj === undefined) return [];
  const con = (p: string, x: string) => (p ? `${p} › ${x}` : x);
  if (typeof obj === 'object' && !Array.isArray(obj)) {
    return Object.entries(obj as Record<string, unknown>)
      .filter(([, v]) => v !== undefined && v !== '')
      .flatMap(([k, v]) => {
        const et = ETIQUETAS[k] ?? k.charAt(0).toUpperCase() + k.slice(1);
        if (Array.isArray(v)) return v.flatMap((x, i) => aplanarEntrada(x, con(prefijo, `${et} ${i + 1}`)));
        if (typeof v === 'object' && v !== null) return aplanarEntrada(v, con(prefijo, et));
        return [{ campo: con(prefijo, et), valor: textoValor(v) }];
      });
  }
  return [{ campo: prefijo, valor: textoValor(obj) }];
}

/** Línea de un paso en texto plano: símbolo = fórmula = sustitución = valor unidad. */
export function lineaPaso(p: Resultado<unknown>['pasos'][number]): string {
  return [p.simbolo, p.formula, p.sustitucion].filter(Boolean).map((x) => latexATexto(x!)).join(' = ')
    + ` = ${formatear(p.valor)} ${p.unidad}`.trimEnd();
}

export const SIMBOLO_OPERADOR = { '<=': '≤', '<': '<', '>=': '≥', '>': '>' } as const;

export function nombreArchivo(inf: Informe, ext: string): string {
  const base = `${inf.proyecto ? inf.proyecto + ' - ' : ''}${inf.titulo}`.normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '_');
  const f = inf.fecha.toISOString().slice(0, 10);
  return `${base}_${f}.${ext}`;
}

export const AVISO_LEGAL = 'Cálculo orientativo generado automáticamente. Debe ser revisado por técnico competente; '
  + 'los valores marcados como VERIFICAR deben contrastarse con la norma original.';
