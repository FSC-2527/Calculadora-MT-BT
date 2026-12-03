import { PROPIEDADES_MATERIAL, RESISTENCIA_60228, type ClaseConductor } from '../../../data/normativa/comun/conductores';
import type { Material } from '../../comun/tipos';

export interface DatoResistencia {
  /** Resistencia a 20 °C en Ω/km. */
  r20: number;
  /** Origen del dato. */
  origen: 'UNE-EN 60228' | 'resistividad';
}

/**
 * Resistencia en c.c. a 20 °C (Ω/km) de un conductor. Usa la tabla de
 * UNE-EN 60228; si la sección/clase no figura, la calcula como ρ20/S.
 */
export function resistencia20(material: Material, seccion: number, clase: ClaseConductor = 'clase2'): DatoResistencia {
  const tabla = RESISTENCIA_60228.datos[material][clase] ?? RESISTENCIA_60228.datos[material].clase2;
  const r = tabla?.[seccion];
  if (r !== undefined) return { r20: r, origen: 'UNE-EN 60228' };
  return { r20: (PROPIEDADES_MATERIAL.datos[material].rho20 / seccion) * 1000, origen: 'resistividad' };
}

/** R(θ) = R20·[1 + α20·(θ − 20)] */
export function resistenciaATemperatura(r20: number, material: Material, temperatura: number): number {
  return r20 * (1 + PROPIEDADES_MATERIAL.datos[material].alfa20 * (temperatura - 20));
}

export function alfa20(material: Material): number {
  return PROPIEDADES_MATERIAL.datos[material].alfa20;
}
