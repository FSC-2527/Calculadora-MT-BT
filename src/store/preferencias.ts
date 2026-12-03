import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Tema = 'claro' | 'oscuro' | 'sistema';

interface Preferencias {
  tema: Tema;
  setTema: (t: Tema) => void;
  /** Nombre de proyecto y autor que se imprimen en las memorias exportadas. */
  proyecto: string;
  autor: string;
  setProyecto: (p: string) => void;
  setAutor: (a: string) => void;
  /** Proyecto en el que se guardan los cálculos por defecto. */
  proyectoActivo: string | null;
  setProyectoActivo: (id: string | null) => void;
}

export const usePreferencias = create<Preferencias>()(
  persist((set) => ({
    tema: 'sistema', setTema: (tema) => set({ tema }),
    proyecto: '', autor: '',
    setProyecto: (proyecto) => set({ proyecto }), setAutor: (autor) => set({ autor }),
    proyectoActivo: null, setProyectoActivo: (proyectoActivo) => set({ proyectoActivo }),
  }), { name: 'calc-preferencias' }),
);
