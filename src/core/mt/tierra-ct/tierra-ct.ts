import { z } from 'zod';
import { Traza } from '../../comun/traza';
import { formatear, tex, texMiles } from '../../comun/formato';
import type { Resultado } from '../../comun/tipos';
import { exigir, noNegativo, positivo } from '../../comun/validacion';
import { interpolar } from '../../comun/tablas';
import { PARAMETROS_ITC_RAT_13, UCA_ITC_RAT_13 } from '../../../data/normativa/mt/itc-rat-13';
import { CRITERIOS_ENDESA_CT } from '../../../data/normativa/mt/endesa-ct';
import { referenciaDe } from '../../../data/normativa/esquema';

/**
 * MÓDULO MT-6 — Puesta a tierra de CT (método UNESA, ITC-RAT 13, criterios del proyecto tipo FYZ30000 de Endesa).
 *
 * Rt = Kr·ρ ; Id (neutro a tierra) = c·U/(√3·√((Rn+Rt)² + Xn²)) ; Id (aislado) = c·√3·U/√((3Rt)² + (1/ωC)²)
 * IE = r·Id ; Ud = Rt·IE ≤ Ubt ; Up' = Kp·ρ·IE ; Up,acc' = Kc·ρ·IE
 * Uc = Uca[1 + (Ra1/2 + 1,5ρs)/1000] ; Up = 10Uca[1 + (2Ra1 + 6ρs)/1000] ; Up,acc = 10Uca[1 + (2Ra1 + 3ρ + 3ρs*)/1000]
 * Neutro BT: Rbt ≤ 37 Ω ; separación D = ρ·IE/(2π·1 000) ; tierra única si Ud ≤ 1 000 V.
 */

const rele = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('independiente'), t: positivo('Tiempo del relé') }),
  z.object({
    tipo: z.literal('dependiente'),
    curva: z.enum(['normal-inversa', 'muy-inversa', 'extremadamente-inversa']),
    Ia: positivo('Intensidad de arranque del relé'),
    kv: positivo('Factor de tiempo kv'),
  }),
]);

export const esquemaTierraCT = z.object({
  U: positivo('Tensión de servicio U'),
  c: positivo('Factor c').default(1.1),
  neutro: z.discriminatedUnion('tipo', [
    z.object({ tipo: z.literal('imax'), Imax: positivo('Intensidad máxima de defecto') }),
    z.object({ tipo: z.literal('impedancia'), Rn: noNegativo('Rn'), Xn: noNegativo('Xn') }),
    z.object({ tipo: z.literal('aislado'), Imax: positivo('Intensidad máxima de defecto (capacitiva)') }),
  ]),
  resistividad: positivo('Resistividad del terreno ρ'),
  Kr: positivo('Kr'),
  Kp: positivo('Kp'),
  Kc: positivo('Kc'),
  factorReduccion: positivo('Factor de reducción r').max(1).default(1),
  Ubt: positivo('Nivel de aislamiento BT').default(10000),
  rele,
  reenganche: rele.optional(),
  /** Capa superficial en el acceso (solera de hormigón). */
  rhoSuperficial: positivo('Resistividad de la capa superficial').default(3000),
  espesorSuperficial: positivo('Espesor de la capa superficial').optional(),
  Ra1: noNegativo('Resistencia del calzado Ra1').default(2000),
  /** Electrodo de neutro (opcional): Kr de la configuración de picas en hilera. */
  KrNeutro: positivo('Kr del electrodo de neutro').optional(),
});

export type EntradaTierraCT = z.input<typeof esquemaTierraCT>;
export interface SalidaTierraCT {
  Rt: number; Id: number; IE: number; Ud: number; t: number; Uca: number;
  UpCalc: number; UpAdm: number; UpAccCalc: number; UpAccAdm: number;
  KrNeutroMax: number; separacion: number; tierraUnica: boolean; Rbt?: number;
}

function tiempoRele(t: Traza, r: z.infer<typeof rele>, Id: number, id: string, titulo: string): number {
  if (r.tipo === 'independiente') return t.paso({ id, titulo: `${titulo} (tiempo independiente)`, simbolo: id === 't1' ? "t'" : "t''", formula: '', valor: r.t, unidad: 's' });
  const { k, alfa } = CRITERIOS_ENDESA_CT.datos.curvas[r.curva];
  if (Id <= r.Ia) throw new Error(`La intensidad de defecto (${formatear(Id)} A) no supera el arranque del relé (${formatear(r.Ia)} A): el defecto no se despeja`);
  return t.paso({ id, titulo: `${titulo} (curva ${r.curva.replace('-', ' ')})`, simbolo: id === 't1' ? "t'" : "t''", formula: '\\dfrac{k}{(I_d/I_a)^{\\alpha}-1}\\cdot k_v',
    sustitucion: `\\dfrac{${tex(k)}}{(${tex(Id)}/${tex(r.Ia)})^{${tex(alfa)}}-1}\\cdot ${tex(r.kv)}`, valor: (k / ((Id / r.Ia) ** alfa - 1)) * r.kv, unidad: 's',
    referencia: referenciaDe(CRITERIOS_ENDESA_CT) });
}

export function calcularTierraCT(entrada: EntradaTierraCT): Resultado<SalidaTierraCT> {
  const d = exigir(esquemaTierraCT, entrada);
  const t = new Traza();
  const rho = d.resistividad;
  const refE = referenciaDe(CRITERIOS_ENDESA_CT);
  const refR = 'ITC-RAT 13 ap. 1.1';
  t.usarTabla(CRITERIOS_ENDESA_CT);
  t.norma('Método UNESA de cálculo de puesta a tierra de CT de 3ª categoría');
  t.aviso('verificar', 'Kr, Kp y Kc deben tomarse de las tablas del Anexo 2 del método UNESA para la configuración elegida (no incluidas en la aplicación).', 'Método UNESA, Anexo 2');

  const Rt = t.paso({ id: 'Rt', titulo: 'Resistencia de la tierra de protección', simbolo: "R_t'", formula: 'K_r\\cdot\\rho', sustitucion: `${tex(d.Kr, 4)}\\cdot ${tex(rho)}`, valor: d.Kr * rho, unidad: 'Ω', referencia: 'Método UNESA' });

  let Id: number;
  const cU = d.c * d.U;
  if (d.neutro.tipo === 'aislado') {
    const w = 2 * Math.PI * 50;
    const C = t.paso({ id: 'C', titulo: 'Capacidad fase-tierra de la red', simbolo: 'C', formula: 'I_{max}/(c\\cdot\\sqrt{3}\\cdot U\\cdot\\omega)', sustitucion: `${tex(d.neutro.Imax)}/(${tex(d.c)}\\cdot\\sqrt{3}\\cdot ${texMiles(d.U)}\\cdot 314{,}16)`,
      valor: d.neutro.Imax / (d.c * Math.sqrt(3) * d.U * w), unidad: 'F', referencia: refE });
    Id = t.paso({ id: 'Id', titulo: 'Intensidad de defecto a tierra (neutro aislado)', simbolo: 'I_d', formula: '\\dfrac{c\\cdot\\sqrt{3}\\cdot U}{\\sqrt{(3R_t)^2+(1/\\omega C)^2}}',
      sustitucion: `\\dfrac{${tex(d.c)}\\cdot\\sqrt{3}\\cdot ${texMiles(d.U)}}{\\sqrt{(3\\cdot ${tex(Rt)})^2+(1/(314{,}16\\cdot ${tex(C * 1e6, 4)}\\cdot 10^{-6}))^2}}`,
      valor: (d.c * Math.sqrt(3) * d.U) / Math.hypot(3 * Rt, 1 / (w * C)), unidad: 'A', referencia: refE });
  } else {
    let Rn = 0;
    let Xn: number;
    if (d.neutro.tipo === 'imax') {
      Xn = t.paso({ id: 'Xn', titulo: 'Impedancia equivalente de la red (a partir de Imáx)', simbolo: 'X_{LTH}', formula: 'c\\cdot U/(\\sqrt{3}\\cdot I_{max})',
        sustitucion: `${tex(d.c)}\\cdot ${texMiles(d.U)}/(\\sqrt{3}\\cdot ${tex(d.neutro.Imax)})`, valor: cU / (Math.sqrt(3) * d.neutro.Imax), unidad: 'Ω', referencia: refE });
    } else {
      Rn = d.neutro.Rn;
      Xn = d.neutro.Xn;
      if (Rn === 0 && Xn === 0) throw new Error('Rn y Xn no pueden ser ambas nulas');
    }
    Id = t.paso({ id: 'Id', titulo: 'Intensidad de defecto a tierra (neutro a tierra)', simbolo: 'I_d', formula: '\\dfrac{c\\cdot U}{\\sqrt{3}\\cdot\\sqrt{(R_n+R_t)^2+X_n^2}}',
      sustitucion: `\\dfrac{${tex(d.c)}\\cdot ${texMiles(d.U)}}{\\sqrt{3}\\cdot\\sqrt{(${tex(Rn)}+${tex(Rt)})^2+${tex(Xn)}^2}}`,
      valor: cU / (Math.sqrt(3) * Math.hypot(Rn + Rt, Xn)), unidad: 'A', referencia: refE });
  }
  const IE = d.factorReduccion !== 1
    ? t.paso({ id: 'IE', titulo: 'Intensidad de puesta a tierra', simbolo: 'I_E', formula: 'r\\cdot I_d', sustitucion: `${tex(d.factorReduccion)}\\cdot ${tex(Id)}`, valor: d.factorReduccion * Id, unidad: 'A', referencia: 'ITC-RAT 13 ap. 5' })
    : Id;
  const Ud = t.paso({ id: 'Ud', titulo: 'Tensión de defecto', simbolo: "U_d'", formula: "R_t'\\cdot I_E", sustitucion: `${tex(Rt)}\\cdot ${tex(IE)}`, valor: Rt * IE, unidad: 'V', referencia: refE });
  t.comprobar({ id: 'Ubt', descripcion: 'Tensión de defecto no superior al aislamiento de BT del CT', expresion: "U_d' \\le U_{bt}", valor: Ud, operador: '<=', limite: d.Ubt, unidad: 'V', referencia: refE });

  // Protecciones
  const t1 = tiempoRele(t, d.rele, Id, 't1', 'Tiempo de desconexión inicial');
  const t2 = d.reenganche ? tiempoRele(t, d.reenganche, Id, 't2', 'Tiempo tras el reenganche rápido') : 0;
  if (d.rele.tipo === 'dependiente') t.comprobar({ id: 'arranque', descripcion: 'El relé detecta el defecto', expresion: "I_d > I_a'", valor: Id, operador: '>', limite: d.rele.Ia, unidad: 'A', referencia: refE });
  const tF = d.reenganche
    ? t.paso({ id: 'tF', titulo: 'Duración total de la falta', simbolo: 't_F', formula: "t'+t''", sustitucion: `${tex(t1, 3)}+${tex(t2, 3)}`, valor: t1 + t2, unidad: 's', referencia: 'ITC-RAT 13 ap. 1.1 (reenganche ≤ 0,5 s)' })
    : t1;

  // Tensiones admisibles
  t.usarTabla(UCA_ITC_RAT_13);
  t.usarTabla(PARAMETROS_ITC_RAT_13);
  const U = UCA_ITC_RAT_13.datos;
  if (tF < U.tiempoMinimo) t.aviso('advertencia', 'La ITC-RAT 13 no considera, salvo justificación, tiempos de falta inferiores a 0,1 s.', referenciaDe(UCA_ITC_RAT_13));
  const tabulado = Object.keys(U.tabla).map(Number).includes(tF);
  const Uca = t.paso({ id: 'Uca', titulo: `Tensión de contacto aplicada admisible (tF = ${formatear(tF, 3)} s)`, simbolo: 'U_{ca}', formula: tabulado || tF > 10 ? '\\text{tabla 1}' : '\\text{tabla 1, interpolada}',
    valor: tF > 10 ? U.masDe10s : interpolar(U.tabla, Math.max(tF, 0.05)).valor, unidad: 'V', referencia: referenciaDe(UCA_ITC_RAT_13) });
  if (!tabulado && tF <= 10) t.aviso('verificar', 'Tiempo de falta no tabulado: Uca interpolada linealmente entre puntos de la tabla 1; contrastar con la curva de la figura 1 de la ITC-RAT 13.', referenciaDe(UCA_ITC_RAT_13));

  let rhoS = d.rhoSuperficial;
  if (d.espesorSuperficial !== undefined) {
    const Cs = t.paso({ id: 'Cs', titulo: 'Coeficiente reductor de la capa superficial', simbolo: 'C_s', formula: '1-0{,}106\\cdot\\dfrac{1-\\rho/\\rho^*}{2h_s+0{,}106}',
      sustitucion: `1-0{,}106\\cdot\\dfrac{1-${tex(rho)}/${tex(d.rhoSuperficial)}}{2\\cdot ${tex(d.espesorSuperficial)}+0{,}106}`,
      valor: 1 - 0.106 * ((1 - rho / d.rhoSuperficial) / (2 * d.espesorSuperficial + 0.106)), unidad: '', referencia: 'ITC-RAT 13 ap. 1.1 (3)' });
    rhoS = t.paso({ id: 'rhoS', titulo: 'Resistividad superficial aparente del acceso', simbolo: '\\rho_s^*', formula: 'C_s\\cdot\\rho^*', sustitucion: `${tex(Cs, 4)}\\cdot ${tex(d.rhoSuperficial)}`, valor: Cs * d.rhoSuperficial, unidad: 'Ω·m' });
  }

  const UpAdm = t.paso({ id: 'Up', titulo: 'Tensión de paso admisible en el exterior', simbolo: 'U_p', formula: '10\\cdot U_{ca}\\left[1+\\dfrac{2R_{a1}+6\\rho}{1000}\\right]',
    sustitucion: `10\\cdot ${tex(Uca)}\\left[1+\\dfrac{2\\cdot ${tex(d.Ra1)}+6\\cdot ${tex(rho)}}{1000}\\right]`, valor: 10 * Uca * (1 + (2 * d.Ra1 + 6 * rho) / 1000), unidad: 'V', referencia: `${refR} (2)` });
  const UpAccAdm = t.paso({ id: 'UpAcc', titulo: 'Tensión de paso admisible en el acceso (un pie en terreno y otro en solera)', simbolo: 'U_{p,acc}',
    formula: '10\\cdot U_{ca}\\left[1+\\dfrac{2R_{a1}+3\\rho+3\\rho_s^*}{1000}\\right]', sustitucion: `10\\cdot ${tex(Uca)}\\left[1+\\dfrac{2\\cdot ${tex(d.Ra1)}+3\\cdot ${tex(rho)}+3\\cdot ${tex(rhoS)}}{1000}\\right]`,
    valor: 10 * Uca * (1 + (2 * d.Ra1 + 3 * rho + 3 * rhoS) / 1000), unidad: 'V', referencia: `${refR} (2), Ra2 distinta en cada pie`,
    nota: 'Aplicación de la fórmula (2) con Ra2 = 3ρ en un pie y 3ρs* en el otro (planteamiento UNESA).' });

  const UpCalc = t.paso({ id: 'UpCalc', titulo: 'Tensión de paso máxima en el exterior', simbolo: "U_p'", formula: 'K_p\\cdot\\rho\\cdot I_E', sustitucion: `${tex(d.Kp, 4)}\\cdot ${tex(rho)}\\cdot ${tex(IE)}`, valor: d.Kp * rho * IE, unidad: 'V', referencia: 'Método UNESA' });
  const UpAccCalc = t.paso({ id: 'UpAccCalc', titulo: 'Tensión de paso máxima en el acceso', simbolo: "U_{p,acc}'", formula: 'K_c\\cdot\\rho\\cdot I_E', sustitucion: `${tex(d.Kc, 4)}\\cdot ${tex(rho)}\\cdot ${tex(IE)}`, valor: d.Kc * rho * IE, unidad: 'V',
    referencia: refE, nota: 'Con mallazo equipotencial en la solera, igual a la tensión de contacto exterior.' });
  t.comprobar({ id: 'paso', descripcion: 'Tensión de paso en el exterior', expresion: "U_p' \\le U_p", valor: UpCalc, operador: '<=', limite: UpAdm, unidad: 'V', referencia: refR });
  t.comprobar({ id: 'acceso', descripcion: 'Tensión de paso en el acceso', expresion: "U_{p,acc}' \\le U_{p,acc}", valor: UpAccCalc, operador: '<=', limite: UpAccAdm, unidad: 'V', referencia: refR });
  t.aviso('info', 'Interior del CT con mallazo equipotencial conectado a la tierra de protección: tensiones de paso y contacto interiores prácticamente nulas (FYZ30000).', refE);

  // Neutro y separación
  const C = CRITERIOS_ENDESA_CT.datos;
  const KrN = t.paso({ id: 'KrN', titulo: 'Kr máximo del electrodo de neutro (Rbt ≤ 37 Ω)', simbolo: "K_r'", formula: '37/\\rho', sustitucion: `37/${tex(rho)}`, valor: C.RneutroMax / rho, unidad: 'Ω/(Ω·m)', referencia: refE });
  let Rbt: number | undefined;
  if (d.KrNeutro !== undefined) {
    Rbt = t.paso({ id: 'Rbt', titulo: 'Resistencia de la tierra de neutro', simbolo: "R_{bt}'", formula: "K_r''\\cdot\\rho", sustitucion: `${tex(d.KrNeutro, 4)}\\cdot ${tex(rho)}`, valor: d.KrNeutro * rho, unidad: 'Ω' });
    t.comprobar({ id: 'Rbt', descripcion: 'Resistencia de la tierra de neutro', expresion: "R_{bt}' \\le 37", valor: Rbt, operador: '<=', limite: C.RneutroMax, unidad: 'Ω', referencia: refE });
  }
  const D = t.paso({ id: 'D', titulo: 'Separación mínima entre tierras de protección y de neutro', simbolo: 'D', formula: '\\rho\\cdot I_E/(2\\pi\\cdot U_i)', sustitucion: `${tex(rho)}\\cdot ${tex(IE)}/(2\\pi\\cdot ${texMiles(C.Ui)})`,
    valor: (rho * IE) / (2 * Math.PI * C.Ui), unidad: 'm', referencia: refE });
  const unica = Ud <= C.tierraUnicaMax;
  t.aviso('info', unica
    ? `Ud = ${formatear(Ud)} V ≤ 1 000 V: se puede usar tierra única (protección y neutro unidos).`
    : `Ud = ${formatear(Ud)} V > 1 000 V: tierras de protección y de neutro separadas al menos ${formatear(D)} m.`, refE);

  return t.resultado({ Rt, Id, IE, Ud, t: tF, Uca, UpCalc, UpAdm, UpAccCalc, UpAccAdm, KrNeutroMax: KrN, separacion: D, tierraUnica: unica, ...(Rbt !== undefined ? { Rbt } : {}) });
}
