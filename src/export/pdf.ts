import type { Column, Content, TDocumentDefinitions } from 'pdfmake/interfaces';
import { formatear } from '../core/comun/formato';
import { AVISO_LEGAL, type FirmaInforme, type Informe, lineasFirma, aplanarEntrada, lineaPaso, nombreArchivo, SIMBOLO_OPERADOR } from './informe';
import { latexATexto } from './texto';

const AZUL = '#1e3a8a';
const VERDE = '#047857';
const ROJO = '#b91c1c';

const h = (texto: string): Content => ({ text: texto, style: 'h2' });
const tabla = (cab: string[], filas: Content[][], anchos: (string | number)[]): Content => ({
  table: { headerRows: 1, widths: anchos, body: [cab.map((c) => ({ text: c, style: 'th' })), ...filas] },
  layout: 'lightHorizontalLines', margin: [0, 0, 0, 8],
});

/** Bloques de contenido de la memoria de un cálculo. `n` numera los apartados (memoria de proyecto). */
function bloquesInforme(inf: Informe, n?: number): Content[] {
  const r = inf.resultado;
  const num = (i: number) => (n === undefined ? `${i}.` : `${n}.${i}`);
  const contenido: Content[] = [];
  if (r.comprobaciones.length) {
    contenido.push({ table: { widths: ['*'], body: [[{ text: r.cumple ? 'RESULTADO GLOBAL: CUMPLE' : 'RESULTADO GLOBAL: NO CUMPLE', bold: true, color: 'white', fillColor: r.cumple ? VERDE : ROJO, alignment: 'center', margin: [0, 3, 0, 3] }]] }, layout: 'noBorders', margin: [0, 4, 0, 8] });
  }

  const entrada = aplanarEntrada(inf.entrada, '', inf.ruta);
  if (entrada.length) {
    contenido.push(h(`${num(1)} Datos de partida`), tabla(['Dato', 'Valor'], entrada.map((e) => [e.campo, { text: e.valor, alignment: 'right' }]), ['*', 'auto']));
  }
  const principales = inf.principales.filter((p) => p.valor !== null && p.valor !== undefined);
  contenido.push(h(`${num(2)} Resultados`), tabla(['Magnitud', 'Valor', 'Unidad'],
    principales.map((p) => [p.etiqueta, { text: formatear(p.valor!, p.decimales), alignment: 'right', bold: true }, p.unidad]), ['*', 'auto', 'auto']));

  if (r.comprobaciones.length) {
    contenido.push(h(`${num(3)} Comprobaciones normativas`), tabla(['Comprobación', 'Condición', 'Valor', 'Resultado', 'Referencia'],
      r.comprobaciones.map((c) => [
        c.descripcion, latexATexto(c.expresion),
        { text: `${formatear(c.valor)} ${SIMBOLO_OPERADOR[c.operador]} ${formatear(c.limite)} ${c.unidad}`.trim(), noWrap: false },
        { text: c.cumple ? 'CUMPLE' : 'NO CUMPLE', bold: true, color: c.cumple ? VERDE : ROJO },
        { text: c.referencia, fontSize: 7 },
      ]), ['*', 'auto', 'auto', 'auto', 90]));
  }
  if (r.avisos.length) {
    contenido.push(h(`${num(4)} Observaciones`), {
      ul: r.avisos.map((a) => ({ text: [{ text: a.nivel === 'verificar' ? 'VERIFICAR: ' : a.nivel === 'advertencia' ? 'Advertencia: ' : '', bold: true }, a.mensaje],
        color: a.nivel === 'verificar' ? '#86198f' : a.nivel === 'advertencia' ? '#92400e' : '#334155' })),
      margin: [0, 0, 0, 8],
    });
  }
  contenido.push(h(`${num(5)} Desarrollo del cálculo`));
  r.pasos.forEach((p, i) => {
    contenido.push({
      stack: [
        { text: `${i + 1}. ${p.titulo}`, bold: true },
        { text: lineaPaso(p), font: 'Roboto', margin: [10, 1, 0, 0] },
        ...(p.referencia || p.nota ? [{ text: [p.referencia, p.nota].filter(Boolean).join(' · '), style: 'ref', margin: [10, 0, 0, 0] } as Content] : []),
      ],
      margin: [0, 0, 0, 5], unbreakable: true,
    });
  });
  contenido.push(h(`${num(6)} Normativa y tablas utilizadas`), { ul: [...r.normativa], fontSize: 8 });
  return contenido;
}

/** Definición del documento pdfmake (función pura, testeable). */
export function documentoPdf(inf: Informe): TDocumentDefinitions {
  const contenido: Content[] = [
    { text: 'MEMORIA DE CÁLCULO', style: 'pre' },
    { text: inf.titulo, style: 'h1' },
    { text: inf.normativa, style: 'sub' },
    {
      columns: [
        { text: [{ text: 'Proyecto: ', bold: true }, inf.proyecto ?? '—'] },
        { text: [{ text: 'Fecha: ', bold: true }, inf.fecha.toLocaleDateString('es-ES')], alignment: 'right' },
      ], margin: [0, 6, 0, 4],
    },
    ...bloquesInforme(inf),
  ];
  return envolver(contenido, `${inf.titulo} — Memoria de cálculo`, { ...inf.firma, ...(inf.autor ? { autor: inf.autor } : {}) }, inf.fecha);
}

/** Datos de cabecera de la memoria de un proyecto. */
export interface DatosProyectoInforme {
  nombre: string;
  cliente?: string;
  ubicacion?: string;
  autor?: string;
  descripcion?: string;
  fecha: Date;
  firma?: FirmaInforme;
}

/** Memoria conjunta de un proyecto: portada, índice-resumen y un capítulo por cálculo. */
export function documentoProyectoPdf(p: DatosProyectoInforme, informes: (Informe & { nombre: string })[]): TDocumentDefinitions {
  const fila = (k: string, v?: string): Content[] => [{ text: k, bold: true }, v || '—'];
  const contenido: Content[] = [
    { text: 'MEMORIA DE CÁLCULOS ELÉCTRICOS', style: 'pre', margin: [0, 120, 0, 6] },
    { text: p.nombre, fontSize: 24, bold: true, color: AZUL, margin: [0, 0, 0, 20] },
    { table: { widths: [90, '*'], body: [fila('Cliente', p.cliente), fila('Emplazamiento', p.ubicacion), fila('Autor', p.autor), fila('Fecha', p.fecha.toLocaleDateString('es-ES')), fila('Nº de cálculos', String(informes.length))] }, layout: 'lightHorizontalLines' },
    ...(p.descripcion ? [{ text: p.descripcion, margin: [0, 16, 0, 0] } as Content] : []),
    { text: 'ÍNDICE Y RESUMEN DE RESULTADOS', style: 'h2', pageBreak: 'before' },
    tabla(['Nº', 'Cálculo', 'Módulo', 'Resultado'], informes.map((inf, i) => {
      const c = inf.resultado.comprobaciones.length ? inf.resultado.cumple : null;
      return [String(i + 1), inf.nombre, { text: inf.titulo, fontSize: 8 },
        c === null ? { text: '—', color: '#64748b' } : { text: c ? 'CUMPLE' : 'NO CUMPLE', bold: true, color: c ? VERDE : ROJO }];
    }), [20, '*', 'auto', 'auto']),
  ];
  const incumplen = informes.filter((i) => i.resultado.comprobaciones.length && !i.resultado.cumple).length;
  const verificar = informes.filter((i) => i.resultado.avisos.some((a) => a.nivel === 'verificar')).length;
  contenido.push({ ul: [
    incumplen ? { text: `${incumplen} cálculo(s) NO CUMPLEN alguna comprobación.`, color: ROJO, bold: true } : { text: 'Todos los cálculos con comprobaciones normativas CUMPLEN.', color: VERDE },
    ...(verificar ? [{ text: `${verificar} cálculo(s) utilizan valores marcados VERIFICAR (ver observaciones de cada uno).`, color: '#86198f' }] : []),
  ], margin: [0, 4, 0, 0] });
  informes.forEach((inf, i) => {
    contenido.push(
      { text: `${i + 1}. ${inf.nombre}`, style: 'h1', pageBreak: 'before' },
      { text: `${inf.titulo} · ${inf.normativa}`, style: 'sub', margin: [0, 0, 0, 4] },
      ...bloquesInforme(inf, i + 1),
    );
  });
  return envolver(contenido, `${p.nombre} — Memoria de cálculos`, { ...p.firma, ...(p.autor ? { autor: p.autor } : {}) }, p.fecha);
}

/** Bloque final de firma. */
function bloqueFirma(f: FirmaInforme, fecha: Date): Content[] {
  const lineas = lineasFirma(f);
  if (!lineas.length) return [];
  return [{
    unbreakable: true, margin: [0, 30, 0, 0], alignment: 'right',
    stack: [
      { text: `En ________________, a ${fecha.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}`, margin: [0, 0, 0, 40] },
      ...lineas.map((l, i) => ({ text: l, bold: i === 0 })),
    ],
  }];
}

function envolver(contenido: Content[], titulo: string, firma: FirmaInforme = {}, fecha = new Date()): TDocumentDefinitions {
  const autor = firma.autor;
  const conCabecera = !!(firma.logo || firma.empresa);
  contenido = [...contenido, ...bloqueFirma(firma, fecha)];
  return {
    info: { title: titulo, ...(autor ? { author: autor } : {}), creator: 'Calculadora eléctrica' },
    pageSize: 'A4',
    pageMargins: [40, conCabecera ? 62 : 40, 40, 50],
    ...(conCabecera ? {
      header: (): Content => ({
        margin: [40, 16, 40, 0],
        columns: [
          (firma.logo ? { image: firma.logo, fit: [110, 32], width: 'auto' } : { text: '', width: 'auto' }) as Column,
          { text: firma.empresa ?? '', alignment: 'right', fontSize: 8, color: '#475569', margin: [0, 10, 0, 0] } as Column,
        ],
      }),
    } : {}),
    content: contenido,
    footer: (pag, total) => ({
      margin: [40, 10, 40, 0], fontSize: 7, color: '#64748b',
      columns: [{ text: AVISO_LEGAL, width: '*' }, { text: `${pag} / ${total}`, width: 'auto', alignment: 'right' }],
    }),
    defaultStyle: { fontSize: 9, font: 'Roboto' },
    styles: {
      pre: { fontSize: 8, color: '#64748b', characterSpacing: 1 },
      h1: { fontSize: 16, bold: true, color: AZUL },
      sub: { fontSize: 8, color: '#475569' },
      h2: { fontSize: 11, bold: true, color: AZUL, margin: [0, 8, 0, 4] },
      th: { bold: true, fillColor: '#eff6ff' },
      ref: { fontSize: 7, color: '#64748b' },
    },
  };
}

/** Genera y descarga el PDF (carga pdfmake bajo demanda). */
export async function descargarPdf(inf: Informe): Promise<void> {
  const [{ default: pdfMake }, { default: vfs }] = await Promise.all([import('pdfmake/build/pdfmake'), import('pdfmake/build/vfs_fonts')]);
  pdfMake.addVirtualFileSystem(vfs);
  // pdfmake modifica en su sitio los objetos que recibe: se le pasa una copia para no alterar el resultado mostrado.
  await pdfMake.createPdf(documentoPdf(structuredClone(inf))).download(nombreArchivo(inf, 'pdf'));
}

/** Genera y descarga la memoria completa de un proyecto. */
export async function descargarPdfProyecto(p: DatosProyectoInforme, informes: (Informe & { nombre: string })[]): Promise<void> {
  const [{ default: pdfMake }, { default: vfs }] = await Promise.all([import('pdfmake/build/pdfmake'), import('pdfmake/build/vfs_fonts')]);
  pdfMake.addVirtualFileSystem(vfs);
  await pdfMake.createPdf(documentoProyectoPdf(structuredClone(p), structuredClone(informes))).download(nombreArchivo({ titulo: p.nombre, fecha: p.fecha }, 'pdf'));
}
