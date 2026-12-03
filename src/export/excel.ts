import type { Workbook, Worksheet } from 'exceljs';
import type { DatosProyectoInforme } from './pdf';
import { AVISO_LEGAL, type Informe, lineasFirma, aplanarEntrada, lineaPaso, nombreArchivo, SIMBOLO_OPERADOR } from './informe';
import { latexATexto } from './texto';

/** Rellena un libro ExcelJS con el informe (datos numéricos como números). */
export function rellenarLibro(wb: Workbook, inf: Informe): void {
  const r = inf.resultado;
  wb.creator = inf.autor ?? 'Calculadora eléctrica';
  wb.created = inf.fecha;
  const negrita = { bold: true } as const;
  const cab = (ws: import('exceljs').Worksheet, valores: string[]) => {
    const fila = ws.addRow(valores);
    fila.font = negrita;
    fila.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF6FF' } };
  };

  const res = wb.addWorksheet('Resumen');
  res.columns = [{ width: 45 }, { width: 18 }, { width: 12 }];
  res.addRow([inf.titulo]).font = { bold: true, size: 14 };
  res.addRow([inf.normativa]);
  res.addRow(['Proyecto', inf.proyecto ?? '']);
  res.addRow(['Fecha', inf.fecha]);
  res.getCell('B4').numFmt = 'dd/mm/yyyy';
  if (r.comprobaciones.length) {
    const f = res.addRow(['Resultado global', r.cumple ? 'CUMPLE' : 'NO CUMPLE']);
    f.getCell(2).font = { bold: true, color: { argb: r.cumple ? 'FF047857' : 'FFB91C1C' } };
  }
  res.addRow([]);
  cab(res, ['Magnitud', 'Valor', 'Unidad']);
  for (const p of inf.principales) if (p.valor !== null && p.valor !== undefined) res.addRow([p.etiqueta, p.valor, p.unidad]);
  res.addRow([]);
  for (const l of lineasFirma({ ...inf.firma, ...(inf.autor ? { autor: inf.autor } : {}) })) res.addRow([l]);
  res.addRow([AVISO_LEGAL]).font = { italic: true, size: 8 };

  const ent = wb.addWorksheet('Datos de partida');
  ent.columns = [{ width: 50 }, { width: 25 }];
  cab(ent, ['Dato', 'Valor']);
  for (const e of aplanarEntrada(inf.entrada, '', inf.ruta)) ent.addRow([e.campo, e.valor]);

  const com = wb.addWorksheet('Comprobaciones');
  com.columns = [{ width: 45 }, { width: 25 }, { width: 14 }, { width: 6 }, { width: 14 }, { width: 10 }, { width: 14 }, { width: 50 }];
  cab(com, ['Comprobación', 'Condición', 'Valor', 'Op.', 'Límite', 'Unidad', 'Resultado', 'Referencia']);
  for (const c of r.comprobaciones) {
    const f = com.addRow([c.descripcion, latexATexto(c.expresion), c.valor, SIMBOLO_OPERADOR[c.operador], c.limite, c.unidad, c.cumple ? 'CUMPLE' : 'NO CUMPLE', c.referencia]);
    f.getCell(7).font = { bold: true, color: { argb: c.cumple ? 'FF047857' : 'FFB91C1C' } };
  }

  const pas = wb.addWorksheet('Desarrollo');
  pas.columns = [{ width: 5 }, { width: 40 }, { width: 70 }, { width: 16 }, { width: 10 }, { width: 45 }];
  cab(pas, ['Nº', 'Paso', 'Desarrollo', 'Valor', 'Unidad', 'Referencia / nota']);
  r.pasos.forEach((p, i) => pas.addRow([i + 1, p.titulo, lineaPaso(p), p.valor, p.unidad, [p.referencia, p.nota].filter(Boolean).join(' · ')]));

  const obs = wb.addWorksheet('Observaciones y normativa');
  obs.columns = [{ width: 14 }, { width: 110 }];
  cab(obs, ['Tipo', 'Texto']);
  for (const a of r.avisos) obs.addRow([a.nivel === 'verificar' ? 'VERIFICAR' : a.nivel === 'advertencia' ? 'Advertencia' : 'Información', a.mensaje]);
  for (const n of r.normativa) obs.addRow(['Normativa', n]);
}

/** Nombre de hoja válido para Excel (≤ 31 caracteres, sin []:*?/\\, único). */
function nombreHoja(base: string, usados: Set<string>): string {
  const limpio = base.replace(/[[\]:*?/\\]/g, ' ').trim() || 'Hoja';
  let n = limpio.slice(0, 31);
  for (let i = 2; usados.has(n.toLowerCase()); i++) n = `${limpio.slice(0, 31 - String(i).length - 1)} ${i}`;
  usados.add(n.toLowerCase());
  return n;
}

/** Libro con la memoria de un proyecto: hoja de resumen y una hoja por cálculo. */
export function rellenarLibroProyecto(wb: Workbook, p: DatosProyectoInforme, informes: (Informe & { nombre: string })[]): void {
  wb.creator = p.autor ?? 'Calculadora eléctrica';
  wb.created = p.fecha;
  const usados = new Set<string>();
  const verde = 'FF047857', rojo = 'FFB91C1C';
  const cab = (ws: Worksheet, valores: string[]) => {
    const f = ws.addRow(valores);
    f.font = { bold: true };
    f.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF6FF' } };
  };
  const res = wb.addWorksheet(nombreHoja('Resumen', usados));
  res.columns = [{ width: 6 }, { width: 45 }, { width: 40 }, { width: 14 }, { width: 22 }];
  res.addRow([p.nombre]).font = { bold: true, size: 14 };
  for (const [k, v] of [['Cliente', p.cliente], ['Emplazamiento', p.ubicacion], ['Autor', p.autor]] as const) if (v) res.addRow([k, v]);
  res.addRow(['Fecha', p.fecha]).getCell(2).numFmt = 'dd/mm/yyyy';
  res.addRow([]);
  cab(res, ['Nº', 'Cálculo', 'Módulo', 'Resultado', 'Hoja']);
  const hojas = informes.map((inf, i) => nombreHoja(`${i + 1} ${inf.nombre}`, usados));
  informes.forEach((inf, i) => {
    const r = inf.resultado;
    const c = r.comprobaciones.length ? r.cumple : null;
    const f = res.addRow([i + 1, inf.nombre, inf.titulo, c === null ? '—' : c ? 'CUMPLE' : 'NO CUMPLE', { text: hojas[i]!, hyperlink: `#'${hojas[i]!}'!A1` }]);
    if (c !== null) f.getCell(4).font = { bold: true, color: { argb: c ? verde : rojo } };
  });
  res.addRow([]);
  for (const l of lineasFirma({ ...p.firma, ...(p.autor ? { autor: p.autor } : {}) })) res.addRow([l]);
  res.addRow([AVISO_LEGAL]).font = { italic: true, size: 8 };

  informes.forEach((inf, i) => {
    const r = inf.resultado;
    const ws = wb.addWorksheet(hojas[i]!);
    ws.columns = [{ width: 45 }, { width: 50 }, { width: 16 }, { width: 10 }, { width: 14 }, { width: 45 }];
    ws.addRow([`${i + 1}. ${inf.nombre}`]).font = { bold: true, size: 13 };
    ws.addRow([`${inf.titulo} · ${inf.normativa}`]).font = { italic: true, size: 9 };
    if (r.comprobaciones.length) ws.addRow(['Resultado global', r.cumple ? 'CUMPLE' : 'NO CUMPLE']).getCell(2).font = { bold: true, color: { argb: r.cumple ? verde : rojo } };
    ws.addRow([]);
    cab(ws, ['Dato de partida', 'Valor']);
    for (const e of aplanarEntrada(inf.entrada, '', inf.ruta)) ws.addRow([e.campo, e.valor]);
    ws.addRow([]);
    cab(ws, ['Resultado', 'Valor', 'Unidad']);
    for (const pr of inf.principales) if (pr.valor !== null && pr.valor !== undefined) ws.addRow([pr.etiqueta, pr.valor, pr.unidad]);
    if (r.comprobaciones.length) {
      ws.addRow([]);
      cab(ws, ['Comprobación', 'Condición', 'Valor', 'Op.', 'Límite', 'Resultado']);
      for (const c of r.comprobaciones) {
        const f = ws.addRow([c.descripcion, latexATexto(c.expresion), c.valor, SIMBOLO_OPERADOR[c.operador], c.limite, c.cumple ? 'CUMPLE' : 'NO CUMPLE']);
        f.getCell(6).font = { bold: true, color: { argb: c.cumple ? verde : rojo } };
      }
    }
    ws.addRow([]);
    cab(ws, ['Paso', 'Desarrollo', 'Valor', 'Unidad', '', 'Referencia / nota']);
    for (const pa of r.pasos) ws.addRow([pa.titulo, lineaPaso(pa), pa.valor, pa.unidad, '', [pa.referencia, pa.nota].filter(Boolean).join(' · ')]);
    if (r.avisos.length) {
      ws.addRow([]);
      cab(ws, ['Observación']);
      for (const a of r.avisos) ws.addRow([`${a.nivel === 'verificar' ? 'VERIFICAR: ' : ''}${a.mensaje}`]);
    }
  });
}

async function descargarLibro(wb: Workbook, nombre: string) {
  const buf = await wb.xlsx.writeBuffer();
  const url = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function descargarExcelProyecto(p: DatosProyectoInforme, informes: (Informe & { nombre: string })[]): Promise<void> {
  const { default: ExcelJS } = await import('exceljs');
  const wb = new ExcelJS.Workbook();
  rellenarLibroProyecto(wb, p, informes);
  await descargarLibro(wb, nombreArchivo({ titulo: p.nombre, fecha: p.fecha }, 'xlsx'));
}

/** Genera y descarga el .xlsx (carga ExcelJS bajo demanda). */
export async function descargarExcel(inf: Informe): Promise<void> {
  const { default: ExcelJS } = await import('exceljs');
  const wb = new ExcelJS.Workbook();
  rellenarLibro(wb, inf);
  await descargarLibro(wb, nombreArchivo(inf, 'xlsx'));
}
