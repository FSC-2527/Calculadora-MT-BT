import { ETIQUETAS_METODO, METODOS, type MetodoInstalacion } from '../../core/bt/intensidad-admisible/intensidad-admisible';
import { LIMITES_CAIDA_TENSION, type TramoInstalacion } from '../../data/normativa/bt/caida-tension';
import { FACTOR_AGRUPAMIENTO_AIRE, type DisposicionAgrupamiento } from '../../data/normativa/bt/factores-correccion';
import { formatear } from '../../core/comun/formato';

export const OPC_SISTEMA = [{ valor: 'trifasico', texto: 'Trifásico' }, { valor: 'monofasico', texto: 'Monofásico' }] as const;
export const OPC_MATERIAL = [{ valor: 'Cu', texto: 'Cobre (Cu)' }, { valor: 'Al', texto: 'Aluminio (Al)' }] as const;
export const OPC_AISLAMIENTO = [
  { valor: 'XLPE', texto: 'XLPE / EPR — 90 °C (RZ1-K, RV-K, XZ1…)' },
  { valor: 'PVC', texto: 'PVC / termoplástico — 70 °C (H07V-K, ES07Z1-K…)' },
] as const;
export const OPC_METODO = METODOS.map((m) => ({ valor: m, texto: ETIQUETAS_METODO[m] })) as { valor: MetodoInstalacion; texto: string }[];
export const OPC_TRAMO = [
  ...(Object.entries(LIMITES_CAIDA_TENSION.datos) as [TramoInstalacion, { etiqueta: string; limitePct: number }][]).map(([k, l]) => ({
    valor: k as TramoInstalacion | 'libre', texto: `${l.etiqueta} — ${formatear(l.limitePct)} %`,
  })),
  { valor: 'libre' as const, texto: 'Límite libre (introducir %)' },
];
export const OPC_DISPOSICION = (Object.entries(FACTOR_AGRUPAMIENTO_AIRE.datos.etiquetas) as [DisposicionAgrupamiento, string][])
  .map(([valor, texto]) => ({ valor, texto }));
export const OPC_CLASE = [{ valor: 'clase2', texto: 'Clase 2 (rígido)' }, { valor: 'clase5', texto: 'Clase 5 (flexible)' }] as const;
