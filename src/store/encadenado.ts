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

interface Encadenado {
  cortocircuito?: DatoCortocircuito;
  seccion?: DatoSeccion;
  enviarCortocircuito: (d: Omit<DatoCortocircuito, 'fecha'>) => void;
  enviarSeccion: (d: Omit<DatoSeccion, 'fecha'>) => void;
  limpiar: (clave: 'cortocircuito' | 'seccion') => void;
}

export const useEncadenado = create<Encadenado>()(
  persist(
    (set) => ({
      enviarCortocircuito: (d) => set({ cortocircuito: { ...d, fecha: new Date().toISOString() } }),
      enviarSeccion: (d) => set({ seccion: { ...d, fecha: new Date().toISOString() } }),
      limpiar: (clave) => set({ [clave]: undefined }),
    }),
    { name: 'calc-encadenado' },
  ),
);
