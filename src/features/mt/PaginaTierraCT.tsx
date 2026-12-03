import { calcularTierraCT, esquemaTierraCT } from '../../core/mt/tierra-ct/tierra-ct';
import { Boton, CampoNumero, Casilla, Seccion, Segmentado, Selector } from '../../components/Campos';
import { PanelResultado } from '../../components/PanelResultado';
import { ErrorGeneral } from '../../components/ErrorGeneral';
import { Pagina } from '../comun/Pagina';
import { num, numU, useCalculo, useFormulario } from '../comun/useCalculo';
import { useEstado } from '../comun/registro';

type Neutro = 'imax' | 'impedancia' | 'aislado';
type Curva = 'normal-inversa' | 'muy-inversa' | 'extremadamente-inversa';
const OPC_CURVA = [
  { valor: 'normal-inversa', texto: 'Normal inversa (k 0,13; α 0,02)' },
  { valor: 'muy-inversa', texto: 'Muy inversa (k 13,5; α 1)' },
  { valor: 'extremadamente-inversa', texto: 'Extremadamente inversa (k 96; α 2)' },
] as const;

function DatosRele({ prefijo, tipo, setTipo, curva, setCurva, v, set, errores }: {
  prefijo: 'r1' | 'r2'; tipo: 'independiente' | 'dependiente'; setTipo: (t: 'independiente' | 'dependiente') => void;
  curva: Curva; setCurva: (c: Curva) => void; v: Record<string, string>; set: (k: string) => (x: string) => void; errores: Record<string, string>;
}) {
  const campo = prefijo === 'r1' ? 'rele' : 'reenganche';
  return <>
    <Segmentado etiqueta="Tipo de relé" valor={tipo} onChange={setTipo} opciones={[{ valor: 'independiente', texto: 'Tiempo independiente' }, { valor: 'dependiente', texto: 'Tiempo dependiente' }]} />
    {tipo === 'independiente'
      ? <CampoNumero etiqueta="Tiempo de actuación" valor={v[`${prefijo}t`]!} onChange={set(`${prefijo}t`)} unidad="s" error={errores[`${campo}.t`]} />
      : <>
        <Selector etiqueta="Curva" valor={curva} onChange={setCurva} opciones={OPC_CURVA} />
        <CampoNumero etiqueta="Intensidad de arranque Ia" valor={v[`${prefijo}Ia`]!} onChange={set(`${prefijo}Ia`)} unidad="A" error={errores[`${campo}.Ia`]} />
        <CampoNumero etiqueta="Factor de tiempo kv" valor={v[`${prefijo}kv`]!} onChange={set(`${prefijo}kv`)} error={errores[`${campo}.kv`]} />
      </>}
  </>;
}

export default function PaginaTierraCT() {
  const [neutro, setNeutro] = useEstado<Neutro>('neutro', 'imax');
  const [t1, setT1] = useEstado<'independiente' | 'dependiente'>('t1', 'independiente');
  const [c1, setC1] = useEstado<Curva>('c1', 'normal-inversa');
  const [conReenganche, setConReenganche] = useEstado('conReenganche', false);
  const [t2, setT2] = useEstado<'independiente' | 'dependiente'>('t2', 'independiente');
  const [c2, setC2] = useEstado<Curva>('c2', 'normal-inversa');
  const [calzado, setCalzado] = useEstado('calzado', true);
  const [conNeutro, setConNeutro] = useEstado('conNeutro', false);
  const { v, set } = useFormulario({
    U: '20', uU: 'kV', Imax: '', Rn: '', Xn: '', rho: '', Kr: '', Kp: '', Kc: '', r: '1', Ubt: '10', rhoS: '3000', hs: '',
    r1t: '', r1Ia: '', r1kv: '', r2t: '', r2Ia: '', r2kv: '', KrN: '',
  });
  const setS = set as (k: string) => (x: string) => void;
  const { resultado, errores, errorGeneral, calcular } = useCalculo(esquemaTierraCT, calcularTierraCT);

  const rele = (tipo: 'independiente' | 'dependiente', curva: Curva, p: 'r1' | 'r2') => tipo === 'independiente'
    ? { tipo, t: num(v[`${p}t`]) } : { tipo, curva, Ia: num(v[`${p}Ia`]), kv: num(v[`${p}kv`]) };

  const ejecutar = () => calcular({
    U: numU(v.U, 'tension', v.uU),
    neutro: neutro === 'impedancia' ? { tipo: neutro, Rn: num(v.Rn), Xn: num(v.Xn) } : { tipo: neutro, Imax: num(v.Imax) },
    resistividad: num(v.rho), Kr: num(v.Kr), Kp: num(v.Kp), Kc: num(v.Kc), factorReduccion: num(v.r), Ubt: numU(v.Ubt, 'tension', 'kV'),
    rele: rele(t1, c1, 'r1'), ...(conReenganche ? { reenganche: rele(t2, c2, 'r2') } : {}),
    rhoSuperficial: num(v.rhoS), espesorSuperficial: num(v.hs), Ra1: calzado ? 2000 : 0,
    ...(conNeutro ? { KrNeutro: num(v.KrN) } : {}),
  });

  const r = resultado?.valores;
  return (
    <Pagina titulo="Puesta a tierra de CT" normativa="Método UNESA · ITC-RAT 13 (RD 337/2014) · criterios del proyecto tipo FYZ30000 de e-distribución (Endesa)">
      <Seccion titulo="Red de MT">
        <CampoNumero etiqueta="Tensión de servicio U" valor={v.U} onChange={set('U')} unidades={['kV', 'V']} unidadSel={v.uU} onUnidad={set('uU')} error={errores.U} />
        <Selector etiqueta="Conexión del neutro" valor={neutro} onChange={setNeutro}
          opciones={[{ valor: 'imax', texto: 'A tierra — dato Imáx de defecto (Endesa)' }, { valor: 'impedancia', texto: 'A tierra — Rn y Xn conocidas' }, { valor: 'aislado', texto: 'Aislado — Imáx capacitiva' }]} />
        {neutro === 'impedancia'
          ? <>
            <CampoNumero etiqueta="Resistencia de puesta a tierra del neutro Rn" valor={v.Rn} onChange={set('Rn')} unidad="Ω" error={errores['neutro.Rn']} />
            <CampoNumero etiqueta="Reactancia de puesta a tierra del neutro Xn" valor={v.Xn} onChange={set('Xn')} unidad="Ω" error={errores['neutro.Xn']} />
          </>
          : <CampoNumero etiqueta="Intensidad máxima de defecto a tierra" valor={v.Imax} onChange={set('Imax')} unidad="A" error={errores['neutro.Imax']} ayuda="Dato de la distribuidora" />}
        <CampoNumero etiqueta="Nivel de aislamiento BT del CT" valor={v.Ubt} onChange={set('Ubt')} unidad="kV" error={errores.Ubt} />
        <CampoNumero etiqueta="Factor de reducción r" valor={v.r} onChange={set('r')} error={errores.factorReduccion} ayuda="1 del lado de la seguridad" />
      </Seccion>
      <Seccion titulo="Protecciones de la línea MT">
        <DatosRele prefijo="r1" tipo={t1} setTipo={setT1} curva={c1} setCurva={setC1} v={v} set={setS} errores={errores} />
        <div className="sm:col-span-2"><Casilla etiqueta="Reenganche rápido (≤ 0,5 s)" valor={conReenganche} onChange={setConReenganche} /></div>
        {conReenganche && <DatosRele prefijo="r2" tipo={t2} setTipo={setT2} curva={c2} setCurva={setC2} v={v} set={setS} errores={errores} />}
      </Seccion>
      <Seccion titulo="Terreno y electrodo (UNESA)">
        <CampoNumero etiqueta="Resistividad del terreno ρ" valor={v.rho} onChange={set('rho')} unidad="Ω·m" error={errores.resistividad} ayuda="Con Id > 1 000 A y ρ < 200 Ω·m, justificar con medida" />
        <CampoNumero etiqueta="Kr" valor={v.Kr} onChange={set('Kr')} unidad="Ω/(Ω·m)" error={errores.Kr} ayuda="Tablas del Anexo 2 de UNESA" />
        <CampoNumero etiqueta="Kp" valor={v.Kp} onChange={set('Kp')} unidad="V/(Ω·m·A)" error={errores.Kp} />
        <CampoNumero etiqueta="Kc (= Kp acceso)" valor={v.Kc} onChange={set('Kc')} unidad="V/(Ω·m·A)" error={errores.Kc} />
        <CampoNumero etiqueta="Resistividad de la solera ρ*" valor={v.rhoS} onChange={set('rhoS')} unidad="Ω·m" error={errores.rhoSuperficial} ayuda="Hormigón 2 000-3 000 Ω·m" />
        <CampoNumero etiqueta="Espesor de la capa superficial (opcional)" valor={v.hs} onChange={set('hs')} unidad="m" error={errores.espesorSuperficial} ayuda="Aplica el coeficiente Cs" />
        <div className="sm:col-span-2"><Casilla etiqueta="Personas calzadas (Ra1 = 2 000 Ω)" valor={calzado} onChange={setCalzado} /></div>
        <div className="sm:col-span-2"><Casilla etiqueta="Comprobar electrodo de neutro (Kr de picas en hilera)" valor={conNeutro} onChange={setConNeutro} /></div>
        {conNeutro && <CampoNumero etiqueta="Kr del electrodo de neutro" valor={v.KrN} onChange={set('KrN')} unidad="Ω/(Ω·m)" error={errores.KrNeutro} />}
        <div className="sm:col-span-2"><Boton onClick={ejecutar}>Calcular puesta a tierra</Boton></div>
      </Seccion>
      <ErrorGeneral mensaje={errorGeneral} />
      {resultado && r && (
        <PanelResultado resultado={resultado} principales={[
          { etiqueta: 'Resistencia de tierra Rt', valor: r.Rt, unidad: 'Ω', destacado: true },
          { etiqueta: 'Intensidad de defecto Id', valor: r.Id, unidad: 'A', destacado: true },
          { etiqueta: 'Tensión de defecto Ud', valor: r.Ud, unidad: 'V', destacado: true },
          { etiqueta: 'Duración de la falta', valor: r.t, unidad: 's', decimales: 3 },
          { etiqueta: 'Paso exterior calc. / adm.', valor: r.UpCalc, unidad: `/ ${Math.round(r.UpAdm)} V` },
          { etiqueta: 'Paso acceso calc. / adm.', valor: r.UpAccCalc, unidad: `/ ${Math.round(r.UpAccAdm)} V` },
          { etiqueta: 'Kr máx. tierra de neutro', valor: r.KrNeutroMax, unidad: '', decimales: 4 },
          { etiqueta: 'Separación de tierras', valor: r.separacion, unidad: 'm' },
          { etiqueta: 'Resistencia de neutro', valor: r.Rbt, unidad: 'Ω' },
        ]} />
      )}
    </Pagina>
  );
}
