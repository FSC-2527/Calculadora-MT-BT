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
  apartado: 'Término de energía reactiva (consumo reactivo > 33 % del activo)',
  estado: 'VERIFICAR',
  notas: 'Se factura la reactiva que exceda del 33 % de la activa (cos φ < 0,95). Contrastar con los peajes vigentes.',
  datos: { cosPhi: 0.95 },
};
