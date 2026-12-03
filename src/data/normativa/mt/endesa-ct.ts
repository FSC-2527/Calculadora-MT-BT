import type { TablaNormativa } from '../esquema';

const REVISION = { por: 'Transcripción del proyecto tipo FYZ30000 de e-distribución (Endesa), ed. 1ª mayo 2019, revisado por LCOE', fecha: '2026-12-03' };

/** Criterios de cálculo de la puesta a tierra de CT en el proyecto tipo de Endesa (método UNESA). */
export const CRITERIOS_ENDESA_CT: TablaNormativa<{
  c: number; RneutroMax: number; Ui: number; tierraUnicaMax: number; CaereaUFkm: number; CsubtUFkm: number;
  curvas: Record<'normal-inversa' | 'muy-inversa' | 'extremadamente-inversa', { k: number; alfa: number }>;
}> = {
  id: 'endesa-fyz30000-tierras',
  titulo: 'Criterios de cálculo de puesta a tierra de CT (Endesa)',
  fuente: 'e-distribución, Proyecto Tipo FYZ30000 (2019)',
  apartado: 'Cálculos justificativos, Instalación de puesta a tierra, ap. 1 a 6',
  estado: 'confirmado',
  revision: REVISION,
  notas: 'Neutro a tierra: Id = c·U/(√3·√(Rt² + Xn²)), Xn = c·U/(√3·Imáx). Neutro aislado: Id = c·√3·U/√((3Rt)² + (1/ωC)²). '
    + 'Neutro de BT < 37 Ω (37 × 0,65 A ≈ 24 V). Separación D = ρ·IE/(2π·1 000). Tierra única si Rt·IE ≤ 1 000 V. '
    + 'Relés: t = k/((Id/Ia)^α − 1)·kv.',
  datos: {
    c: 1.1, RneutroMax: 37, Ui: 1000, tierraUnicaMax: 1000, CaereaUFkm: 0.006, CsubtUFkm: 0.25,
    curvas: { 'normal-inversa': { k: 0.13, alfa: 0.02 }, 'muy-inversa': { k: 13.5, alfa: 1 }, 'extremadamente-inversa': { k: 96, alfa: 2 } },
  },
};
