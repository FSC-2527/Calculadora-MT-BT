import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Tema = 'claro' | 'oscuro' | 'sistema';

interface Preferencias {
  tema: Tema;
  setTema: (t: Tema) => void;
}

export const usePreferencias = create<Preferencias>()(
  persist((set) => ({ tema: 'sistema', setTema: (tema) => set({ tema }) }), { name: 'calc-preferencias' }),
);
