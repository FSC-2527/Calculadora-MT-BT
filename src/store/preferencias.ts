import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Tema = 'claro' | 'oscuro' | 'sistema';

export interface Firma {
  titulacion: string;
  colegiado: string;
  empresa: string;
  /** Logotipo como data URL (PNG/JPEG reducido a ≤ 400 px). */
  logo: string;
}

interface Preferencias {
  tema: Tema;
  setTema: (t: Tema) => void;
  /** Nombre de proyecto y autor que se imprimen en las memorias exportadas. */
  proyecto: string;
  autor: string;
  setProyecto: (p: string) => void;
  setAutor: (a: string) => void;
  /** Datos del técnico y de la empresa para la firma y cabecera de las memorias. */
  firma: Firma;
  setFirma: (f: Partial<Firma>) => void;
  /** Proyecto en el que se guardan los cálculos por defecto. */
  proyectoActivo: string | null;
  setProyectoActivo: (id: string | null) => void;
}

export const usePreferencias = create<Preferencias>()(
  persist((set) => ({
    tema: 'sistema', setTema: (tema) => set({ tema }),
    proyecto: '', autor: '',
    setProyecto: (proyecto) => set({ proyecto }), setAutor: (autor) => set({ autor }),
    firma: { titulacion: '', colegiado: '', empresa: '', logo: '' },
    setFirma: (f) => set((s) => ({ firma: { ...s.firma, ...f } })),
    proyectoActivo: null, setProyectoActivo: (proyectoActivo) => set({ proyectoActivo }),
  }), { name: 'calc-preferencias' }),
);

/** Firma sin campos vacíos (para las memorias). */
export function limpiarFirma(f: Firma): Partial<Firma> {
  return Object.fromEntries(Object.entries(f).filter(([, v]) => typeof v === 'string' && v.trim() !== '')) as Partial<Firma>;
}
