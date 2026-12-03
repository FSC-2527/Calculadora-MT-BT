import type { Content, TDocumentDefinitions } from 'pdfmake/interfaces';
import { formatear } from '../core/comun/formato';
import { AVISO_LEGAL, type Informe, aplanarEntrada, lineaPaso, nombreArchivo, SIMBOLO_OPERADOR } from './informe';
import { latexATexto } from './texto';

const AZUL = '#1e3a8a';
const VERDE = '#047857';
const ROJO = '#b91c1c';

const h = (texto: string): Content => ({ text: texto, style: 'h2' });
const tabla = (cab: string[], filas: Content[][], anchos: (string | number)[]): Content => ({
  table: { headerRows: 1, widths: anchos, body: [cab.map((c) => ({ text: c, style: 'th' })), ...filas] },
  layout: 'lightHorizontalLines', margin: [0, 0, 0, 8],
});

/** Definición del documento pdfmake (función pura, testeable). */
export function documentoPdf(inf: Informe): TDocumentDefinitions {
  const r = inf.resultado;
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
  ];
  if (r.comprobaciones.length) {
    contenido.push({ table: { widths: ['*'], body: [[{ text: r.cumple ? 'RESULTADO GLOBAL: CUMPLE' : 'RESULTADO GLOBAL: NO CUMPLE', bold: true, color: 'white', fillColor: r.cumple ? VERDE : ROJO, alignment: 'center', margin: [0, 3, 0, 3] }]] }, layout: 'noBorders', margin: [0, 4, 0, 8] });
  }

  const entrada = aplanarEntrada(inf.entrada);
  if (entrada.length) {
    contenido.push(h('1. Datos de partida'), tabla(['Dato', 'Valor'], entrada.map((e) => [e.campo, { text: e.valor, alignment: 'right' }]), ['*', 'auto']));
  }
  const principales = inf.principales.filter((p) => p.valor !== null && p.valor !== undefined);
  contenido.push(h('2. Resultados'), tabla(['Magnitud', 'Valor', 'Unidad'],
    principales.map((p) => [p.etiqueta, { text: formatear(p.valor!, p.decimales), alignment: 'right', bold: true }, p.unidad]), ['*', 'auto', 'auto']));

  if (r.comprobaciones.length) {
    contenido.push(h('3. Comprobaciones normativas'), tabla(['Comprobación', 'Condición', 'Valor', 'Resultado', 'Referencia'],
      r.comprobaciones.map((c) => [
        c.descripcion, latexATexto(c.expresion),
        { text: `${formatear(c.valor)} ${SIMBOLO_OPERADOR[c.operador]} ${formatear(c.limite)} ${c.unidad}`.trim(), noWrap: false },
        { text: c.cumple ? 'CUMPLE' : 'NO CUMPLE', bold: true, color: c.cumple ? VERDE : ROJO },
        { text: c.referencia, fontSize: 7 },
      ]), ['*', 'auto', 'auto', 'auto', 90]));
  }
  if (r.avisos.length) {
    contenido.push(h('4. Observaciones'), {
      ul: r.avisos.map((a) => ({ text: [{ text: a.nivel === 'verificar' ? 'VERIFICAR: ' : a.nivel === 'advertencia' ? 'Advertencia: ' : '', bold: true }, a.mensaje],
        color: a.nivel === 'verificar' ? '#86198f' : a.nivel === 'advertencia' ? '#92400e' : '#334155' })),
      margin: [0, 0, 0, 8],
    });
  }
  contenido.push(h('5. Desarrollo del cálculo'));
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
  contenido.push(h('6. Normativa y tablas utilizadas'), { ul: r.normativa, fontSize: 8 });

  return {
    info: { title: `${inf.titulo} — Memoria de cálculo`, ...(inf.autor ? { author: inf.autor } : {}), creator: 'Calculadora eléctrica' },
    pageSize: 'A4',
    pageMargins: [40, 40, 40, 50],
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
  await pdfMake.createPdf(documentoPdf(inf)).download(nombreArchivo(inf, 'pdf'));
}
