import type { TablaNormativa } from '../esquema';

/** Escalones comerciales habituales de baterías de condensadores BT (kvar). Orientativo, no normativo. */
export const BATERIAS_COMERCIALES: TablaNormativa<readonly number[]> = {
  id: 'baterias-comerciales',
  titulo: 'Potencias comerciales habituales de baterías de condensadores',
  fuente: 'Catálogos de fabricantes (orientativo)',
  estado: 'confirmado',
  notas: 'Serie orientativa; ajustar al catálogo del fabricante elegido.',
  datos: [2.5, 5, 7.5, 10, 12.5, 15, 17.5, 20, 25, 30, 35, 40, 50, 60, 70, 75, 80, 90, 100, 120, 125, 150, 175, 200, 250, 300, 350, 400, 450, 500, 600],
};

/** Umbral de facturación de energía reactiva. */
export const UMBRAL_REACTIVA: TablaNormativa<{ cosPhi: number }> = {
  id: 'umbral-reactiva',
  titulo: 'Factor de potencia por debajo del cual se factura la energía reactiva',
  fuente: 'Circular CNMC 3/2020 (peajes) y RD 1164/2001',
  apartado: 'Art. 9.5, término de facturación por energía reactiva',
  estado: 'confirmado',
  revision: { por: 'Texto consolidado de la Circular CNMC 3/2020 (boe.es, BOE-A-2020-1066), en vigor desde el 01/04/2025', fecha: '2026-12-03' },
  notas: 'Se factura la energía reactiva que exceda el 33 % de la activa en el periodo de facturación (tg φ > 0,33 → cos φ < 0,9496 ≈ 0,95), '
    + 'en todos los periodos salvo el P6. No se aplica a suministros en BT con potencia contratada ≤ 15 kW en todos los periodos.',
  datos: { cosPhi: 0.95 },
};
