import type { TablaNormativa } from '../esquema';

const REVISION = { por: 'Transcripción del texto de la ITC-BT-10 (copia PLC Madrid, versión con recarga de VE)', fecha: '2026-12-03' };

/** Coeficiente de simultaneidad según el número de viviendas (tabla 1). n > 21: 15,3 + (n − 21)·0,5 */
export const SIMULTANEIDAD_VIVIENDAS: TablaNormativa<{ tabla: Record<number, number>; base21: number; incremento: number }> = {
  id: 'itc-bt-10-tabla1',
  titulo: 'Coeficiente de simultaneidad según el número de viviendas',
  fuente: 'ITC-BT-10 (RD 842/2002)',
  apartado: 'Ap. 3.1, Tabla 1',
  estado: 'confirmado',
  revision: REVISION,
  notas: 'Con tarifa nocturna, coeficiente = nº de viviendas.',
  datos: {
    tabla: { 1: 1, 2: 2, 3: 3, 4: 3.8, 5: 4.6, 6: 5.4, 7: 6.2, 8: 7, 9: 7.8, 10: 8.5, 11: 9.2, 12: 9.9, 13: 10.6, 14: 11.3, 15: 11.9, 16: 12.5, 17: 13.1, 18: 13.7, 19: 14.3, 20: 14.8, 21: 15.3 },
    base21: 15.3,
    incremento: 0.5,
  },
};

export const PREVISION_CARGAS: TablaNormativa<{
  viviendaBasica: number;
  viviendaElevada: number;
  superficieElevada: number;
  localesWm2: number;
  localesMinimo: number;
  garajeNaturalWm2: number;
  garajeForzadaWm2: number;
  garajeMinimo: number;
  industriasWm2: number;
  industriasMinimo: number;
  vePotenciaPunto: number;
  veFraccionPlazas: number;
}> = {
  id: 'itc-bt-10-cargas',
  titulo: 'Previsión de cargas mínimas',
  fuente: 'ITC-BT-10 (RD 842/2002)',
  apartado: 'Ap. 2.2, 3.3, 3.4, 4.1, 4.2 y 5.2',
  estado: 'confirmado',
  revision: REVISION,
  notas: 'Potencias a 230 V. Locales/oficinas: 100 W/m² y planta, mín. 3 450 W. Garajes: 10 (natural) o 20 (forzada) W/m², mín. 3 450 W. '
    + 'Industrias: 125 W/m², mín. 10 350 W. VE en aparcamientos colectivos: 3 680 W × 10 % de las plazas.',
  datos: {
    viviendaBasica: 5750,
    viviendaElevada: 9200,
    superficieElevada: 160,
    localesWm2: 100,
    localesMinimo: 3450,
    garajeNaturalWm2: 10,
    garajeForzadaWm2: 20,
    garajeMinimo: 3450,
    industriasWm2: 125,
    industriasMinimo: 10350,
    vePotenciaPunto: 3680,
    veFraccionPlazas: 0.1,
  },
};

/** Factor de simultaneidad de la recarga de VE según el esquema (ITC-BT-52). */
export const SIMULTANEIDAD_VE: TablaNormativa<{ sinSPL: number; conSPL: number }> = {
  id: 'itc-bt-52-simultaneidad',
  titulo: 'Factor de simultaneidad de la recarga de vehículos eléctricos',
  fuente: 'ITC-BT-52 (RD 1053/2014)',
  apartado: 'Ap. 4.1 a 4.3',
  estado: 'confirmado',
  revision: { por: 'Texto consolidado del RD 1053/2014, ITC-BT-52 (boe.es, BOE-A-2014-13681)', fecha: '2026-12-03' },
  notas: 'Esquema colectivo con contador principal común (1a, 1b, 1c): 0,3 si se instala el SPL y 1,0 si no (ap. 4.1). '
    + 'Esquemas individuales (2, 3a, 3b) y esquema 4: 1,0 (ap. 4.2 y 4.3). Entre estaciones de un mismo circuito colectivo: 1,0 salvo sistema de control.',
  datos: { sinSPL: 1, conSPL: 0.3 },
};
