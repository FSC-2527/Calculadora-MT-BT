import type { Resultado } from '../core/comun/tipos';
import { formatear } from '../core/comun/formato';
import { latexATexto } from './texto';

export interface ValorInforme {
  etiqueta: string;
  valor: number | null | undefined;
  unidad: string;
  decimales?: number;
}

export interface FirmaInforme {
  autor?: string;
  titulacion?: string;
  colegiado?: string;
  empresa?: string;
  logo?: string;
}

/** Líneas del bloque de firma («Fdo.: …»). Vacío si no hay autor. */
export function lineasFirma(f?: FirmaInforme): string[] {
  if (!f?.autor) return [];
  return [`Fdo.: ${f.autor}`, f.titulacion, f.colegiado ? `Colegiado nº ${f.colegiado}` : undefined, f.empresa].filter((x): x is string => !!x);
}

/** Todo lo necesario para generar la memoria de un cálculo (PDF o Excel). */
export interface Informe {
  titulo: string;
  normativa: string;
  fecha: Date;
  proyecto?: string;
  autor?: string;
  /** Firma y cabecera personalizadas (técnico, empresa, logotipo). */
  firma?: FirmaInforme;
  /** Ruta del módulo (ajusta las etiquetas cuyas unidades dependen del módulo). */
  ruta?: string;
  entrada: unknown;
  principales: ValorInforme[];
  resultado: Resultado<unknown>;
}

/** Etiquetas legibles de los campos de entrada más comunes. */
export const ETIQUETAS: Record<string, string> = {
  sistema: 'Sistema', U: 'Tensión U (V)', U0: 'Tensión U0 (V)', P: 'Potencia activa P (W)', Q: 'Potencia reactiva Q (var)', S: 'Potencia aparente S (VA)',
  I: 'Intensidad I (A)', Ib: 'Intensidad de diseño Ib (A)', In: 'Intensidad asignada In (A)', Iz: 'Intensidad admisible Iz (A)',
  cosPhi: 'cos φ', cosPhi1: 'cos φ inicial', cosPhi2: 'cos φ objetivo', L: 'Longitud L (m)', longitud: 'Longitud (m)', material: 'Material',
  aislamiento: 'Aislamiento', metodo: 'Método de instalación', seccion: 'Sección (mm²)', seccionFase: 'Sección de fase (mm²)',
  temperaturaAmbiente: 'Temperatura ambiente (°C)', reactancia: 'Reactancia (Ω/km)', conductoresParalelo: 'Conductores en paralelo',
  tramo: 'Tramo', limitePct: 'Límite (%)', caidaPreviaPct: 'Caída previa (%)', f: 'Frecuencia (Hz)', conexion: 'Conexión',
  resistividad: 'Resistividad ρ (Ω·m)', IDn: 'Sensibilidad IΔn (A)', emplazamiento: 'Emplazamiento', canalizacion: 'Canalización',
  cantidad: 'Cantidad', potencia: 'Potencia (W)', superficie: 'Superficie (m²)', diametro: 'Diámetro (mm)', tipo: 'Tipo', dimension: 'Dimensión (m)',
  Ik: 'Intensidad de defecto Ik (A)', t: 'Tiempo t (s)', tipoPE: 'Disposición del PE', materialFase: 'Material de fase', materialPE: 'Material del PE',
  instalacion: 'Instalación', plazasVE: 'Plazas de aparcamiento', conSPL: 'Con SPL', tarifaNocturna: 'Tarifa nocturna', serviciosGenerales: 'Servicios generales (W)',
  // Ampliación (fases 2–4)
  clase: 'Clase del conductor', resistencia20Manual: 'Resistencia a 20 °C (Ω/km)', temperatura: 'Temperatura (°C)', modo: 'Modo', iz: 'Intensidad admisible (A)',
  valor: 'Valor', seccionPEProyecto: 'Sección PE de proyecto (mm²)', Un: 'Tensión nominal Un (V)', origen: 'Origen', SkQmax: 'S″kQ máxima (VA)', SkQmin: 'S″kQ mínima (VA)',
  Sr: 'Potencia del transformador Sr (VA)', ukr: 'Tensión de cortocircuito ukr (%)', Pkr: 'Pérdidas en carga Pkr (W)', UrBT: 'Tensión secundaria (V)', nTrafos: 'Nº de transformadores',
  Ik3: 'Icc trifásica Ik3 (A)', RX: 'Relación R/X', R: 'Resistencia R (Ω)', X: 'Reactancia X (Ω)', tramos: 'Tramo', nombre: 'Nombre',
  seccionRetorno: 'Sección del retorno (mm²)', temperaturaFinal: 'Temperatura final (°C)', conductoresCargados: 'Conductores cargados', disposicionCable: 'Disposición del cable',
  agrupamiento: 'Agrupamiento', disposicion: 'Disposición', circuitos: 'Nº de circuitos', separacion: 'Separación (m)', resistividadTermica: 'Resistividad térmica del terreno (K·m/W)',
  profundidad: 'Profundidad (m)', tubo: 'Bajo tubo', factorAdicional: 'Factor de corrección adicional', caracter: 'Carácter de la carga', viviendas: 'Viviendas', locales: 'Locales',
  ratio: 'Ratio (W/m²)', garajes: 'Garajes', ventilacion: 'Ventilación', Ir: 'Regulación térmica Ir (A)', curva: 'Curva', Im: 'Disparo magnético Im (A)', poderCorte: 'Poder de corte (A)',
  IkMax: 'Icc máxima (A)', IkMin: 'Icc mínima (A)', cable: 'Cable', tiempoDespeje: 'Tiempo de despeje (s)', energiaPasante: 'Energía pasante I²t (A²s)', electrodos: 'Electrodos',
  IdCT: 'Intensidad de defecto del CT (A)', despejeCT: 'Tiempo de despeje del CT (s)', temperaturaCaida: 'Temperatura para la caída', seccionMinima: 'Sección mínima (mm²)',
  grupos: 'Grupo', diametroInteriorTubo: 'Diámetro interior del tubo (mm)', DMG: 'Distancia media geométrica (m)', radio: 'Radio del conductor (m)',
  conductorDesnudo: 'Conductor desnudo', composicion: 'Composición', SccRed: 'S″k de la red (VA)', RXRed: 'R/X de la red', c: 'Factor de tensión c', Icw: 'Icw de la aparamenta (A)',
  ternas: 'Nº de ternos', Zpu: 'Impedancia (p.u.)', SbV: 'Potencia base de origen (VA)', UbV: 'Tensión base de origen (V)', SbN: 'Potencia base nueva (VA)', UbN: 'Tensión base nueva (V)',
  Z: 'Impedancia (Ω)', Sb: 'Potencia base (VA)', Ub: 'Tensión base (V)', Icc: 'Icc (A)', thetaInicial: 'Temperatura inicial (°C)', pantalla: 'Pantalla', thetaFinal: 'Temperatura final (°C)',
  neutro: 'Neutro', Imax: 'Intensidad máxima de defecto (A)', Rn: 'Resistencia del neutro Rn (Ω)', Xn: 'Reactancia del neutro Xn (Ω)', Kr: 'Kr (Ω/(Ω·m))', Kp: 'Kp (V/(Ω·m·A))',
  Kc: 'Kc (V/(Ω·m·A))', factorReduccion: 'Factor de reducción r', Ubt: 'Nivel de aislamiento BT (V)', rele: 'Relé', Ia: 'Intensidad de arranque Ia (A)', kv: 'Factor de tiempo kv',
  reenganche: 'Reenganche', rhoSuperficial: 'Resistividad superficial ρ* (Ω·m)', espesorSuperficial: 'Espesor de la capa superficial (m)', Ra1: 'Resistencia del calzado Ra1 (Ω)',
  KrNeutro: 'Kr del electrodo de neutro', U1: 'Tensión primaria U1 (V)', U2: 'Tensión secundaria U2 (V)', ucc: 'Tensión de cortocircuito ucc (%)', P0: 'Pérdidas en vacío P0 (W)',
  Pk: 'Pérdidas en carga Pk (W)', C: 'Índice de carga C', disposicionAire: 'Disposición al aire', bandejas: 'Nº de bandejas',
};

/** Etiquetas que cambian de unidad según el módulo (el motor MT trabaja en km y Ω/km). */
const ETIQUETAS_MODULO: Record<string, Record<string, string>> = {
  '/mt/caida-perdidas': { L: 'Longitud L (km)', R: 'Resistencia R (Ω/km)', X: 'Reactancia X (Ω/km)' },
  '/mt/cortocircuito': { longitud: 'Longitud (km)', R: 'Resistencia R (Ω/km)', X: 'Reactancia X (Ω/km)' },
  '/mt/lineas-aereas': {
    conductor: 'Conductor', personalizado: 'Conductor', zona: 'Zona (ITC-LAT 07)', vanos: 'Vano (m)', cs: 'Coeficiente de seguridad', eds: 'EDS a 15 °C (%)',
    chs: 'CHS a −5 °C (%)', amortiguadores: 'Con amortiguadores', categoriaEspecial: 'Categoría especial', hieloViento: 'Hielo + viento',
    tFlecha: 'Temperatura de flecha máxima (°C)', S: 'Sección (mm²)', d: 'Diámetro (mm)', p: 'Peso propio (daN/m)', E: 'Módulo de elasticidad (daN/mm²)',
    alfa: 'Coeficiente de dilatación (1/°C)', rotura: 'Carga de rotura (daN)',
  },
};

/** Valores codificados que se muestran con texto legible. */
const VALORES: Record<string, string> = {
  trifasico: 'Trifásico', monofasico: 'Monofásico', personalizado: 'Definido por el usuario', imax: 'A tierra (Imáx de la distribuidora)', impedancia: 'A tierra (Rn, Xn)', aislado: 'Aislado',
  independiente: 'Tiempo independiente', dependiente: 'Tiempo dependiente', 'normal-inversa': 'Normal inversa', 'muy-inversa': 'Muy inversa',
  'extremadamente-inversa': 'Extremadamente inversa', enterrado: 'Directamente enterrado', aire: 'Al aire', inductivo: 'Inductivo', capacitivo: 'Capacitivo',
  t15: 'Tabla 15', t16: 'Tabla 16', t17: 'Tabla 17', t18: 'Tabla 18', t19: 'Tabla 19', t20: 'Tabla 20', t21: 'Tabla 21', t22: 'Tabla 22', t23: 'Tabla 23', t24: 'Tabla 24',
  'cambio-base': 'Cambio de base', 'ohm-a-pu': 'Ω → p.u.', 'pu-a-ohm': 'p.u. → Ω', aleacion: 'Aleación de aluminio',
};

const textoValor = (v: unknown): string =>
  typeof v === 'number' ? formatear(v) : typeof v === 'boolean' ? (v ? 'Sí' : 'No') : VALORES[String(v)] ?? String(v);

/** Aplana la entrada (objetos y listas anidados) en filas etiqueta–valor. */
export function aplanarEntrada(obj: unknown, prefijo = '', ruta?: string): { campo: string; valor: string }[] {
  if (obj === null || obj === undefined) return [];
  const propias = ruta ? ETIQUETAS_MODULO[ruta] ?? {} : {};
  const con = (p: string, x: string) => (p ? `${p} › ${x}` : x);
  if (typeof obj === 'object' && !Array.isArray(obj)) {
    return Object.entries(obj as Record<string, unknown>)
      .filter(([, v]) => v !== undefined && v !== '')
      .flatMap(([k, v]) => {
        const et = propias[k] ?? ETIQUETAS[k] ?? k.charAt(0).toUpperCase() + k.slice(1);
        if (Array.isArray(v)) return v.flatMap((x, i) => aplanarEntrada(x, con(prefijo, `${et} ${i + 1}`), ruta));
        if (typeof v === 'object' && v !== null) return aplanarEntrada(v, con(prefijo, et), ruta);
        return [{ campo: con(prefijo, et), valor: textoValor(v) }];
      });
  }
  return [{ campo: prefijo, valor: textoValor(obj) }];
}

/** Línea de un paso en texto plano: símbolo = fórmula = sustitución = valor unidad. */
export function lineaPaso(p: Resultado<unknown>['pasos'][number]): string {
  return [p.simbolo, p.formula, p.sustitucion].filter(Boolean).map((x) => latexATexto(x!)).join(' = ')
    + ` = ${formatear(p.valor)} ${p.unidad}`.trimEnd();
}

export const SIMBOLO_OPERADOR = { '<=': '≤', '<': '<', '>=': '≥', '>': '>' } as const;

export function nombreArchivo(inf: Pick<Informe, 'titulo' | 'fecha' | 'proyecto'>, ext: string): string {
  const base = `${inf.proyecto ? inf.proyecto + ' - ' : ''}${inf.titulo}`.normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '_');
  const f = inf.fecha.toISOString().slice(0, 10);
  return `${base}_${f}.${ext}`;
}

export const AVISO_LEGAL = 'Cálculo orientativo generado automáticamente. Debe ser revisado por técnico competente; '
  + 'los valores marcados como VERIFICAR deben contrastarse con la norma original.';
