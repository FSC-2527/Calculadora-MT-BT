import type { TablaNormativa } from '../esquema';

/** Datos de un conductor desnudo para el cálculo mecánico. */
export interface ConductorAereo {
  nombre: string;
  designacion: string;
  /** Sección total (mm²). */
  S: number;
  /** Diámetro exterior (mm). */
  d: number;
  /** Peso propio (daN/m). */
  p: number;
  /** Módulo de elasticidad (daN/mm²). */
  E: number;
  /** Coeficiente de dilatación lineal (1/°C). */
  alfa: number;
  /** Carga de rotura (daN). */
  rotura: number;
  /** Alambre único (CS mínimo 3) o cableado (2,5). */
  alambre?: boolean;
}

export const CONDUCTORES_AEREOS: TablaNormativa<Record<string, ConductorAereo>> = {
  id: 'endesa-ayz10000-conductores',
  titulo: 'Conductores desnudos normalizados por e-distribución (Endesa) para líneas aéreas MT',
  fuente: 'e-distribución, GdI AYZ10000 ed. 3 (jun. 2024) — Proyecto tipo de líneas aéreas MT',
  apartado: 'Características de los conductores (UNE-EN 50182)',
  estado: 'VERIFICAR',
  notas: 'Carga de rotura tomada de las tablas de tendido de la guía. La tabla 5 de la misma guía da valores algo distintos '
    + '(LA56 1629, LA110 4317, LA180 6494, LARL56 1707, LARL78 2312, LARL125E 3502, LARL145E 5669, LARL180 6700 daN): contrastar con el fabricante.',
  datos: {
    LA56: { nombre: 'LA-56', designacion: '47-AL1/8-ST1A', S: 54.6, d: 9.5, p: 0.1891, E: 7900, alfa: 19.1e-6, rotura: 1640 },
    LA110: { nombre: 'LA-110', designacion: '94-AL1/22-ST1A', S: 116.2, d: 14, p: 0.433, E: 8000, alfa: 17.8e-6, rotura: 4310 },
    LA180: { nombre: 'LA-180', designacion: '147-AL1/34-ST1A', S: 181.3, d: 17.5, p: 0.676, E: 8000, alfa: 17.8e-6, rotura: 6390 },
    LARL56: { nombre: 'LARL-56', designacion: '47-AL1/8-A20SA', S: 54.6, d: 9.45, p: 0.1795, E: 7500, alfa: 19.3e-6, rotura: 1720 },
    LARL78: { nombre: 'LARL-78', designacion: '67-AL1/11-A20SA', S: 78.6, d: 11.3, p: 0.2585, E: 7500, alfa: 19.3e-6, rotura: 2300 },
    LARL125E: { nombre: 'LARL-125E', designacion: '107-AL1/18-A20SA', S: 125.1, d: 14.31, p: 0.4116, E: 7500, alfa: 19.3e-6, rotura: 3500 },
    LARL145E: { nombre: 'LARL-145E', designacion: '119-AL1/28-A20SA', S: 147.1, d: 15.75, p: 0.5287, E: 8000, alfa: 18.4e-6, rotura: 5810 },
    LARL180: { nombre: 'LARL-180', designacion: '147-AL1/34-A20SA', S: 181.6, d: 17.5, p: 0.6347, E: 8000, alfa: 18.4e-6, rotura: 6630 },
  },
};

export type Zona = 'A' | 'B' | 'C';

const REVISION = { por: 'Transcripción del texto consolidado del RD 223/2008, ITC-LAT 07 (boe.es)', fecha: '2026-12-03' };

/** Cargas y temperaturas de las hipótesis de cálculo mecánico (ITC-LAT 07 ap. 3.1 y 3.2, tabla 4). */
export const HIPOTESIS_LAT_07: TablaNormativa<{
  /** Presión de viento a 120 km/h (daN/m²) según diámetro del conductor. */
  presionViento: { dLimite: number; hasta: number; mayor: number; Vref: number; V: number; Vespecial: number; VhieloViento: number };
  /** Manguito de hielo p_h = k·√d (daN/m, d en mm). */
  kHielo: Record<Zona, number>;
  densidadHielo: number;
  /** Temperaturas de las hipótesis de tracción máxima (°C). */
  tViento: Record<Zona, number>;
  tHielo: Record<Zona, number | null>;
  /** Temperaturas de flecha máxima. */
  tFlechaViento: number; tFlechaHielo: number; tFlechaMin: number; tFlechaMinEspecial: number;
  /** Coeficientes de seguridad mínimos a rotura. */
  csCableado: number; csAlambre: number;
  /** EDS máxima a 15 °C sin y con amortiguadores (% de la rotura). */
  edsSin: number; edsCon: number;
}> = {
  id: 'itc-lat-07-hipotesis',
  titulo: 'Hipótesis de cálculo mecánico de conductores (viento, hielo, temperaturas, coeficientes de seguridad)',
  fuente: 'ITC-LAT 07 (RD 223/2008)',
  apartado: 'Ap. 3.1.2, 3.1.3, 3.2.1, 3.2.2, 3.2.3 y tabla 4',
  estado: 'confirmado',
  revision: REVISION,
  notas: 'Viento: q = 60·(V/120)² daN/m² para d ≤ 16 mm y 50·(V/120)² para d > 16 mm. Hielo: zona A sin hielo; B 0,18·√d; C 0,36·√d daN/m. '
    + 'Hielo + viento (60 km/h) solo para categoría especial o si lo exige el proyecto.',
  datos: {
    presionViento: { dLimite: 16, hasta: 60, mayor: 50, Vref: 120, V: 120, Vespecial: 140, VhieloViento: 60 },
    kHielo: { A: 0, B: 0.18, C: 0.36 },
    densidadHielo: 750,
    tViento: { A: -5, B: -10, C: -15 },
    tHielo: { A: null, B: -15, C: -20 },
    tFlechaViento: 15, tFlechaHielo: 0, tFlechaMin: 50, tFlechaMinEspecial: 85,
    csCableado: 2.5, csAlambre: 3,
    edsSin: 15, edsCon: 22,
  },
};

/** Criterios adicionales de e-distribución (proyecto tipo). */
export const CRITERIOS_ENDESA_AEREAS: TablaNormativa<{ cs: number; eds: number; chs: number; tChs: number }> = {
  id: 'endesa-ayz10000-criterios',
  titulo: 'Criterios de tendido de e-distribución: CS 3, EDS 15 % a 15 °C, CHS 20 % a −5 °C',
  fuente: 'e-distribución, GdI AYZ10000 ed. 3 (jun. 2024)',
  apartado: 'Cálculo mecánico de conductores',
  estado: 'VERIFICAR',
  notas: 'En vanos largos las tablas de la guía limitan la componente horizontal a un valor constante ≈ rotura/3,04 (LA56 539 daN), '
    + 'algo más conservador que el criterio de la ITC (tracción en el amarre ≤ rotura/CS). Aquí se aplica el de la ITC.',
  datos: { cs: 3, eds: 15, chs: 20, tChs: -5 },
};
