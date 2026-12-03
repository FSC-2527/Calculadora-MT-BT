import type { TablaNormativa } from '../esquema';

const REV18 = { por: 'Transcripción del texto de la ITC-BT-18 (copia PLC Madrid)', fecha: '2026-12-03' };

/** Tabla 3 ITC-BT-18: valores orientativos de resistividad (Ω·m). */
export const RESISTIVIDAD_ORIENTATIVA: TablaNormativa<{ terreno: string; min: number; max: number }[]> = {
  id: 'itc-bt-18-tabla3',
  titulo: 'Valores orientativos de la resistividad en función del terreno',
  fuente: 'ITC-BT-18 (RD 842/2002)',
  apartado: 'Ap. 9, Tabla 3',
  estado: 'confirmado',
  revision: REV18,
  notas: '«Suelo pedregoso cubierto de césped» figura como «300 a 5.00» en el texto (errata): se interpreta 300 a 500. Terrenos pantanosos: «de algunas unidades a 30» → 1 a 30.',
  datos: [
    { terreno: 'Terrenos pantanosos', min: 1, max: 30 },
    { terreno: 'Limo', min: 20, max: 100 },
    { terreno: 'Humus', min: 10, max: 150 },
    { terreno: 'Turba húmeda', min: 5, max: 100 },
    { terreno: 'Arcilla plástica', min: 50, max: 50 },
    { terreno: 'Margas y arcillas compactas', min: 100, max: 200 },
    { terreno: 'Margas del Jurásico', min: 30, max: 40 },
    { terreno: 'Arena arcillosa', min: 50, max: 500 },
    { terreno: 'Arena silícea', min: 200, max: 3000 },
    { terreno: 'Suelo pedregoso cubierto de césped', min: 300, max: 500 },
    { terreno: 'Suelo pedregoso desnudo', min: 1500, max: 3000 },
    { terreno: 'Calizas blandas', min: 100, max: 300 },
    { terreno: 'Calizas compactas', min: 1000, max: 5000 },
    { terreno: 'Calizas agrietadas', min: 500, max: 1000 },
    { terreno: 'Pizarras', min: 50, max: 300 },
    { terreno: 'Roca de mica y cuarzo', min: 800, max: 800 },
    { terreno: 'Granitos y gres procedentes de alteración', min: 1500, max: 10000 },
    { terreno: 'Granito y gres muy alterados', min: 100, max: 600 },
  ],
};

/** Tabla 4 ITC-BT-18: valores medios aproximados para una primera estimación (Ω·m). */
export const RESISTIVIDAD_MEDIA: TablaNormativa<{ terreno: string; valor: number }[]> = {
  id: 'itc-bt-18-tabla4',
  titulo: 'Valores medios aproximados de la resistividad en función del terreno',
  fuente: 'ITC-BT-18 (RD 842/2002)',
  apartado: 'Ap. 9, Tabla 4',
  estado: 'confirmado',
  revision: REV18,
  datos: [
    { terreno: 'Terrenos cultivables y fértiles, terraplenes compactos y húmedos', valor: 50 },
    { terreno: 'Terraplenes cultivables poco fértiles y otros terraplenes', valor: 500 },
    { terreno: 'Suelos pedregosos desnudos, arenas secas permeables', valor: 3000 },
  ],
};

/** Tabla 5 ITC-BT-18: fórmulas de estimación de la resistencia de tierra. */
export const FORMULAS_ELECTRODOS: TablaNormativa<{ placa: number; pica: number; conductor: number }> = {
  id: 'itc-bt-18-tabla5',
  titulo: 'Fórmulas para estimar la resistencia de tierra',
  fuente: 'ITC-BT-18 (RD 842/2002)',
  apartado: 'Ap. 9, Tabla 5',
  estado: 'confirmado',
  revision: REV18,
  notas: 'Placa enterrada R = 0,8·ρ/P ; pica vertical R = ρ/L ; conductor enterrado horizontalmente R = 2·ρ/L.',
  datos: { placa: 0.8, pica: 1, conductor: 2 },
};

export const TENSION_CONTACTO_LIMITE: TablaNormativa<{ conductor: number; general: number }> = {
  id: 'itc-bt-18-tension-contacto',
  titulo: 'Tensión de contacto máxima',
  fuente: 'ITC-BT-18 (RD 842/2002)',
  apartado: 'Ap. 9 (y ITC-BT-24 ap. 4.1.2, RA·Ia ≤ U)',
  estado: 'confirmado',
  revision: REV18,
  datos: { conductor: 24, general: 50 },
};

/** Separación entre tierras de utilización y del CT: D = ρ·Id/(2π·U) (ITC-BT-18 ap. 11). */
export const SEPARACION_TIERRAS_CT: TablaNormativa<{ distanciaMinimaBajaResistividad: number; limiteResistividad: number; U_TT_hasta5s: number; U_TT_mas5s: number }> = {
  id: 'itc-bt-18-separacion-ct',
  titulo: 'Separación entre tomas de tierra de la instalación y del CT',
  fuente: 'ITC-BT-18 (RD 842/2002)',
  apartado: 'Ap. 11',
  estado: 'confirmado',
  revision: REV18,
  notas: 'Al menos 15 m si ρ < 100 Ω·m. En otro caso D = ρ·Id/(2πU), con U = 1 200 V (TT, despeje AT ≤ 5 s) o 250 V. '
    + 'En TN, U < 2 veces la tensión de contacto admisible de la ITC-RAT 13 (antes MIE-RAT 13).',
  datos: { distanciaMinimaBajaResistividad: 15, limiteResistividad: 100, U_TT_hasta5s: 1200, U_TT_mas5s: 250 },
};
