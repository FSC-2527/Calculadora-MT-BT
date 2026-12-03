import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import { calcularPuestaTierra } from '../core/bt/puesta-tierra/puesta-tierra';
import { aplanarEntrada, type Informe, nombreArchivo } from './informe';
import { documentoPdf, documentoProyectoPdf } from './pdf';
import { rellenarLibro, rellenarLibroProyecto } from './excel';

const entrada = { resistividad: 200, electrodos: [{ tipo: 'pica' as const, dimension: 2, cantidad: 1 }], IDn: 0.3, emplazamiento: 'conductor' as const };
const informe: Informe = {
  titulo: 'Puesta a tierra BT', normativa: 'ITC-BT-18', fecha: new Date('2026-12-03T10:00:00Z'), proyecto: 'Nave Ejemplo',
  entrada, principales: [{ etiqueta: 'Resistencia de tierra', valor: 100, unidad: 'Ω' }],
  resultado: calcularPuestaTierra(entrada),
};

describe('Exportación', () => {
  it('aplana la entrada con etiquetas y listas numeradas', () => {
    const f = aplanarEntrada(entrada);
    expect(f).toContainEqual({ campo: 'Resistividad ρ (Ω·m)', valor: '200' });
    expect(f).toContainEqual({ campo: 'Electrodos 1 › Dimensión (m)', valor: '2' });
  });

  it('nombre de archivo sin acentos ni caracteres raros', () => {
    expect(nombreArchivo(informe, 'pdf')).toBe('Nave_Ejemplo_-_Puesta_a_tierra_BT_2026-12-03.pdf');
  });

  it('PDF: incluye resultado global, comprobaciones y desarrollo en texto plano', () => {
    const json = JSON.stringify(documentoPdf(informe).content);
    expect(json).toContain('RESULTADO GLOBAL: NO CUMPLE');
    expect(json).toContain('RT·IΔn ≤ UL');
    expect(json).toContain('R1 = ρ/L = 200/2 = 100 Ω');
    expect(json).not.toMatch(/\\\\(cdot|dfrac|sqrt)/);
  });

  it('Excel: genera un .xlsx legible con los valores numéricos', async () => {
    const wb = new ExcelJS.Workbook();
    rellenarLibro(wb, informe);
    const buf = await wb.xlsx.writeBuffer();
    const leido = new ExcelJS.Workbook();
    await leido.xlsx.load(buf as ArrayBuffer);
    expect(leido.worksheets.map((w) => w.name)).toEqual(['Resumen', 'Datos de partida', 'Comprobaciones', 'Desarrollo', 'Observaciones y normativa']);
    const com = leido.getWorksheet('Comprobaciones')!;
    expect(com.getRow(2).getCell(3).value).toBeCloseTo(30, 10);
    expect(com.getRow(2).getCell(7).value).toBe('NO CUMPLE');
  });

  const proyecto = { nombre: 'Nave Ejemplo', cliente: 'Cliente S.L.', fecha: new Date('2026-12-03T10:00:00Z') };
  const informes = [
    { ...informe, nombre: 'Tierra del edificio' },
    { ...informe, nombre: 'Tierra del edificio [nave]: ampliación con un nombre largo' },
  ];

  it('PDF de proyecto: portada, índice con CUMPLE/NO CUMPLE y apartados numerados por cálculo', () => {
    const json = JSON.stringify(documentoProyectoPdf(proyecto, informes).content);
    expect(json).toContain('ÍNDICE Y RESUMEN DE RESULTADOS');
    expect(json).toContain('2 cálculo(s) NO CUMPLEN');
    expect(json).toContain('2. Tierra del edificio [nave]');
    expect(json).toContain('2.5 Desarrollo del cálculo');
  });

  it('Excel de proyecto: hoja resumen y una hoja por cálculo con nombres válidos y únicos', async () => {
    const wb = new ExcelJS.Workbook();
    rellenarLibroProyecto(wb, proyecto, informes);
    const leido = new ExcelJS.Workbook();
    await leido.xlsx.load((await wb.xlsx.writeBuffer()) as ArrayBuffer);
    const nombres = leido.worksheets.map((w) => w.name);
    expect(nombres).toHaveLength(3);
    expect(nombres[0]).toBe('Resumen');
    for (const n of nombres) expect(n.length).toBeLessThanOrEqual(31);
    expect(nombres[2]).not.toMatch(/[[\]]/);
  });

  it('etiquetas con unidades propias del módulo MT', () => {
    const e = { tramos: [{ nombre: 'L1', longitud: 5, R: 0.125, X: 0.11 }] };
    expect(aplanarEntrada(e, '', '/mt/cortocircuito')).toContainEqual({ campo: 'Tramo 1 › Longitud (km)', valor: '5' });
    expect(aplanarEntrada({ neutro: { tipo: 'imax' } })).toContainEqual({ campo: 'Neutro › Tipo', valor: 'A tierra (Imáx de la distribuidora)' });
  });

  it('firma: bloque «Fdo.:» con titulación y colegiado, y cabecera con la empresa', () => {
    const doc = documentoPdf({ ...informe, autor: 'Ana Pérez', firma: { titulacion: 'Ingeniera Industrial', colegiado: '1234', empresa: 'Ingeniería X' } });
    const json = JSON.stringify(doc.content);
    expect(json).toContain('Fdo.: Ana Pérez');
    expect(json).toContain('Colegiado nº 1234');
    expect(typeof doc.header).toBe('function');
    expect(JSON.stringify(documentoPdf(informe).content)).not.toContain('Fdo.:');
  });

  it('el documento PDF no comparte arrays con el resultado (pdfmake los modifica en su sitio)', () => {
    const doc = documentoPdf(informe);
    const listas = JSON.stringify(doc.content) && (doc.content as { ul?: unknown }[]).filter((c) => c && typeof c === 'object' && 'ul' in c).map((c) => c.ul);
    for (const l of listas) {
      expect(l).not.toBe(informe.resultado.normativa);
      expect(l).not.toBe(informe.resultado.avisos);
    }
  });
});
