import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import { calcularPuestaTierra } from '../core/bt/puesta-tierra/puesta-tierra';
import { aplanarEntrada, type Informe, nombreArchivo } from './informe';
import { documentoPdf } from './pdf';
import { rellenarLibro } from './excel';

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
});
