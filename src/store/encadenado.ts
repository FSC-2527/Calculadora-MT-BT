import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Aislamiento, Material } from '../core/comun/tipos';

/**
 * Datos que un cálculo deja disponibles para otro (encadenado de cálculos).
 * Cada entrada recuerda de dónde procede y cuándo se generó.
 */
export interface DatoCortocircuito {
  IkMax: number;
  IkMin: number;
  origen: string;
  fecha: string;
}
export interface DatoSeccion {
  Ib: number;
  Iz: number;
  seccion: number;
  material: Material;
  aislamiento: Aislamiento;
  origen: string;
  fecha: string;
}

/** Icc en un punto de la red MT (unidades SI). */
export interface DatoCortocircuitoMT {
  Ik3: number;
  Sk: number;
  Un: number;
  origen: string;
  fecha: string;
}
/** Datos de placa del transformador (unidades SI; ucc en %). */
export interface DatoTransformador {
  S: number;
  ucc: number;
  U2: number;
  Pk?: number;
  SkQ?: number;
  origen: string;
  fecha: string;
}

type Clave = 'cortocircuito' | 'seccion' | 'cortocircuitoMT' | 'transformador';

interface Encadenado {
  cortocircuito?: DatoCortocircuito;
  seccion?: DatoSeccion;
  cortocircuitoMT?: DatoCortocircuitoMT;
  transformador?: DatoTransformador;
  enviarCortocircuito: (d: Omit<DatoCortocircuito, 'fecha'>) => void;
  enviarSeccion: (d: Omit<DatoSeccion, 'fecha'>) => void;
  enviarCortocircuitoMT: (d: Omit<DatoCortocircuitoMT, 'fecha'>) => void;
  enviarTransformador: (d: Omit<DatoTransformador, 'fecha'>) => void;
  limpiar: (clave: Clave) => void;
}

export const useEncadenado = create<Encadenado>()(
  persist(
    (set) => ({
      enviarCortocircuito: (d) => set({ cortocircuito: { ...d, fecha: new Date().toISOString() } }),
      enviarSeccion: (d) => set({ seccion: { ...d, fecha: new Date().toISOString() } }),
      enviarCortocircuitoMT: (d) => set({ cortocircuitoMT: { ...d, fecha: new Date().toISOString() } }),
      enviarTransformador: (d) => set({ transformador: { ...d, fecha: new Date().toISOString() } }),
      limpiar: (clave) => set({ [clave]: undefined }),
    }),
    { name: 'calc-encadenado' },
  ),
);
