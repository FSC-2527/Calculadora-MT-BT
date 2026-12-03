import type { Workbook } from 'exceljs';
import { AVISO_LEGAL, type Informe, aplanarEntrada, lineaPaso, nombreArchivo, SIMBOLO_OPERADOR } from './informe';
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
  res.addRow([AVISO_LEGAL]).font = { italic: true, size: 8 };

  const ent = wb.addWorksheet('Datos de partida');
  ent.columns = [{ width: 50 }, { width: 25 }];
  cab(ent, ['Dato', 'Valor']);
  for (const e of aplanarEntrada(inf.entrada)) ent.addRow([e.campo, e.valor]);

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

/** Genera y descarga el .xlsx (carga ExcelJS bajo demanda). */
export async function descargarExcel(inf: Informe): Promise<void> {
  const { default: ExcelJS } = await import('exceljs');
  const wb = new ExcelJS.Workbook();
  rellenarLibro(wb, inf);
  const buf = await wb.xlsx.writeBuffer();
  const url = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nombreArchivo(inf, 'xlsx');
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
