/**
 * Formato numérico en español (coma decimal) para pantalla y LaTeX.
 * Funciones puras, sin dependencia del navegador.
 */

/** Número de decimales "de ingeniería": unas 4 cifras significativas. */
export function decimalesAuto(x: number): number {
  const a = Math.abs(x);
  if (a === 0 || !Number.isFinite(a)) return 0;
  if (a >= 1000) return 0;
  if (a >= 100) return 1;
  if (a >= 10) return 2;
  if (a >= 1) return 3;
  // por debajo de 1: 3 cifras significativas
  return Math.min(8, Math.max(3, 2 - Math.floor(Math.log10(a))));
}

/** Formatea con coma decimal y separador de miles (1.234,56). */
export function formatear(x: number, decimales?: number): string {
  if (!Number.isFinite(x)) return x > 0 ? '∞' : x < 0 ? '−∞' : '—';
  const d = decimales ?? decimalesAuto(x);
  return new Intl.NumberFormat('es-ES', {
    minimumFractionDigits: 0,
    maximumFractionDigits: d,
    useGrouping: true,
  }).format(x);
}

/** Número para insertar en LaTeX: coma decimal protegida `{,}` y sin agrupar. */
export function tex(x: number, decimales?: number): string {
  if (!Number.isFinite(x)) return '\\infty';
  const d = decimales ?? decimalesAuto(x);
  const s = new Intl.NumberFormat('es-ES', {
    minimumFractionDigits: 0,
    maximumFractionDigits: d,
    useGrouping: false,
  }).format(x);
  return s.replace(',', '{,}');
}

/**
 * Interpreta un número escrito en español o inglés: admite "1,5", "1.5",
 * "1.234,5" y "1 234,5". Devuelve NaN si no es un número válido.
 */
export function parsearNumero(texto: string): number {
  const t = texto.trim().replace(/\s/g, '');
  if (t === '') return Number.NaN;
  let normal = t;
  if (t.includes(',') && t.includes('.')) {
    // el último separador es el decimal
    normal = t.lastIndexOf(',') > t.lastIndexOf('.')
      ? t.replace(/\./g, '').replace(',', '.')
      : t.replace(/,/g, '');
  } else if (t.includes(',')) {
    normal = t.replace(',', '.');
  }
  if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(normal)) return Number.NaN;
  return Number(normal);
}

/** Redondeo a n decimales (evita 0,1+0,2 = 0,30000000000000004 en pantalla). */
export function redondear(x: number, decimales: number): number {
  const f = 10 ** decimales;
  return Math.round(x * f) / f;
}

/** Unidad de texto → LaTeX (Ω, °, %, ², ·). */
export function unidadTex(u: string): string {
  if (!u) return '';
  const t = u
    .replace(/Ω/g, '\\Omega ')
    .replace(/°/g, '^{\\circ}')
    .replace(/%/g, '\\%')
    .replace(/²/g, '^2')
    .replace(/·/g, '\\cdot ');
  return `\\mathrm{${t}}`;
}

/** Número con formato español para LaTeX, con separador de miles fino. */
export function texMiles(x: number, decimales?: number): string {
  return formatear(x, decimales).replace(',', '{,}').replace(/\./g, '\\,');
}
