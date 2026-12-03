import type { TablaNormativa } from '../esquema';

const REVISION = { por: 'Transcripción del texto consolidado del RD 223/2008, ITC-LAT 07 (boe.es)', fecha: '2026-12-03' };

/** Tabla 11: densidad de corriente máxima en régimen permanente (A/mm²) de conductores desnudos. */
export const DENSIDAD_LAT_07: TablaNormativa<{ tabla: Record<number, { Cu: number | null; Al: number | null; aleacion: number | null }>; coefAluminioAcero: Record<string, number> }> = {
  id: 'itc-lat-07-tabla11',
  titulo: 'Densidad de corriente máxima de los conductores en régimen permanente',
  fuente: 'ITC-LAT 07 (RD 223/2008)',
  apartado: 'Ap. 4.2.1, Tabla 11',
  estado: 'confirmado',
  revision: REVISION,
  notas: 'Aluminio-acero: densidad del Al para la sección total × coeficiente según composición. Interpolar para secciones intermedias.',
  datos: {
    tabla: {
      10: { Cu: 8.75, Al: null, aleacion: null }, 15: { Cu: 7.6, Al: 6, aleacion: 5.6 }, 25: { Cu: 6.35, Al: 5, aleacion: 4.65 },
      35: { Cu: 5.75, Al: 4.55, aleacion: 4.25 }, 50: { Cu: 5.1, Al: 4, aleacion: 3.7 }, 70: { Cu: 4.5, Al: 3.55, aleacion: 3.3 },
      95: { Cu: 4.05, Al: 3.2, aleacion: 3 }, 125: { Cu: 3.7, Al: 2.9, aleacion: 2.7 }, 160: { Cu: 3.4, Al: 2.7, aleacion: 2.5 },
      200: { Cu: 3.2, Al: 2.5, aleacion: 2.3 }, 250: { Cu: 2.9, Al: 2.3, aleacion: 2.15 }, 300: { Cu: 2.75, Al: 2.15, aleacion: 2 },
      400: { Cu: 2.5, Al: 1.95, aleacion: 1.8 }, 500: { Cu: 2.3, Al: 1.8, aleacion: 1.7 }, 600: { Cu: 2.1, Al: 1.65, aleacion: 1.55 },
    },
    coefAluminioAcero: { '30+7': 0.916, '6+1': 0.937, '26+7': 0.937, '54+7': 0.95, '45+7': 0.97 },
  },
};

/** Tabla 1 ITC-LAT 07: tensiones nominales normalizadas (kV) y más elevadas. */
export const TENSIONES_NORMALIZADAS: TablaNormativa<Record<number, number>> = {
  id: 'itc-lat-07-tabla1', titulo: 'Tensiones nominales y más elevadas de la red', fuente: 'ITC-LAT 07 (RD 223/2008)', apartado: 'Tabla 1',
  estado: 'confirmado', revision: REVISION, notas: 'Preferentes en redes de compañía: 20, 66, 132, 220 y 400 kV.',
  datos: { 3: 3.6, 6: 7.2, 10: 12, 15: 17.5, 20: 24, 25: 30, 30: 36, 45: 52, 66: 72.5, 110: 123, 132: 145, 150: 170, 220: 245, 400: 420 },
};
