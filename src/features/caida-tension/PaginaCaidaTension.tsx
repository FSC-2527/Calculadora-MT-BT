import { calcularCaidaTension, esquemaCaidaTension } from '../../core/bt/caida-tension/caida-tension';
import type { Aislamiento, Material, Sistema } from '../../core/comun/tipos';
import type { TramoInstalacion } from '../../data/normativa/bt/caida-tension';
import { SECCIONES_NORMALIZADAS } from '../../data/normativa/comun/conductores';
import { aBase } from '../../core/comun/unidades';
import { Boton, CampoNumero, Seccion, Segmentado, Selector } from '../../components/Campos';
import { PanelResultado } from '../../components/PanelResultado';
import { ErrorGeneral } from '../../components/ErrorGeneral';
import { Pagina } from '../comun/Pagina';
import { num, useCalculo, useFormulario } from '../comun/useCalculo';
import { OPC_AISLAMIENTO, OPC_CLASE, OPC_MATERIAL, OPC_SISTEMA, OPC_TRAMO } from '../comun/opciones';
import { useEstado } from '../comun/registro';

type ModoTemp = 'maxima' | 'estimada' | 'fija';
const OPC_SECCION = SECCIONES_NORMALIZADAS.datos.map((s) => ({ valor: String(s), texto: `${String(s).replace('.', ',')} mm²` }));

export default function PaginaCaidaTension() {
  const [sistema, setSistema] = useEstado<Sistema>('sistema', 'trifasico');
  const [modoCarga, setModoCarga] = useEstado<'P' | 'I'>('modoCarga', 'I');
  const [material, setMaterial] = useEstado<Material>('material', 'Cu');
  const [aislamiento, setAislamiento] = useEstado<Aislamiento>('aislamiento', 'XLPE');
  const [seccion, setSeccion] = useEstado('seccion', '16');
  const [modoTemp, setModoTemp] = useEstado<ModoTemp>('modoTemp', 'maxima');
  const [tramo, setTramo] = useEstado<TramoInstalacion | 'libre'>('tramo', 'interior-otros');
  const [clase, setClase] = useEstado<'clase2' | 'clase5'>('clase', 'clase2');
  const { v, set, setValores } = useFormulario({
    U: '400', I: '', P: '', uP: 'kW', cos: '0,9', L: '', uL: 'm', X: '0,08', paralelo: '1', R20: '',
    iz: '', tamb: '40', tfija: '70', limite: '', previa: '0',
  });
  const { resultado, errores, errorGeneral, calcular } = useCalculo(esquemaCaidaTension, calcularCaidaTension);

  const ejecutar = () => {
    const P = num(v.P);
    const L = num(v.L);
    calcular({
      sistema, U: num(v.U), cosPhi: num(v.cos), material, seccion: Number(seccion), clase,
      ...(modoCarga === 'P' ? { P: P === undefined || Number.isNaN(P) ? P : aBase('potenciaActiva', P, v.uP as 'kW') } : { I: num(v.I) }),
      L: L === undefined || Number.isNaN(L) ? L : aBase('longitud', L, v.uL as 'm'),
      reactancia: num(v.X), conductoresParalelo: num(v.paralelo), resistencia20Manual: num(v.R20),
      temperatura: modoTemp === 'maxima' ? { modo: 'maxima', aislamiento }
        : modoTemp === 'estimada' ? { modo: 'estimada', aislamiento, iz: num(v.iz), temperaturaAmbiente: num(v.tamb) }
          : { modo: 'fija', valor: num(v.tfija) },
      ...(tramo === 'libre' ? { limitePct: num(v.limite) } : { tramo }),
      caidaPreviaPct: num(v.previa) ?? 0,
    });
  };

  const r = resultado?.valores;
  return (
    <Pagina titulo="Caída de tensión" normativa="ITC-BT-14, ITC-BT-15, ITC-BT-19 ap. 2.2.2 · Guía-BT Anexo 2">
      <Seccion titulo="Circuito">
        <Segmentado etiqueta="Sistema" valor={sistema} onChange={(s) => { setSistema(s); setValores((x) => ({ ...x, U: s === 'trifasico' ? '400' : '230' })); }} opciones={OPC_SISTEMA} />
        <CampoNumero etiqueta={sistema === 'trifasico' ? 'Tensión de línea U' : 'Tensión fase-neutro U'} valor={v.U} onChange={set('U')} unidad="V" error={errores.U} />
        <Segmentado etiqueta="Dato de carga" valor={modoCarga} onChange={setModoCarga} opciones={[{ valor: 'I', texto: 'Intensidad' }, { valor: 'P', texto: 'Potencia' }]} />
        {modoCarga === 'P'
          ? <CampoNumero etiqueta="Potencia activa P" valor={v.P} onChange={set('P')} unidades={['W', 'kW']} unidadSel={v.uP} onUnidad={set('uP')} error={errores.P ?? errores.I} />
          : <CampoNumero etiqueta="Intensidad I" valor={v.I} onChange={set('I')} unidad="A" error={errores.I} />}
        <CampoNumero etiqueta="Factor de potencia cos φ" valor={v.cos} onChange={set('cos')} error={errores.cosPhi} />
        <CampoNumero etiqueta="Longitud L" valor={v.L} onChange={set('L')} unidades={['m', 'km']} unidadSel={v.uL} onUnidad={set('uL')} error={errores.L} />
      </Seccion>
      <Seccion titulo="Conductor">
        <Selector etiqueta="Material" valor={material} onChange={setMaterial} opciones={OPC_MATERIAL} />
        <Selector etiqueta="Sección" valor={seccion} onChange={setSeccion} opciones={OPC_SECCION} />
        <Selector etiqueta="Clase del conductor" valor={clase} onChange={setClase} opciones={OPC_CLASE} />
        <CampoNumero etiqueta="Conductores en paralelo por fase" valor={v.paralelo} onChange={set('paralelo')} error={errores.conductoresParalelo} />
        <CampoNumero etiqueta="Reactancia X" valor={v.X} onChange={set('X')} unidad="Ω/km" error={errores.reactancia} />
        <CampoNumero etiqueta="R a 20 °C (opcional, fabricante)" valor={v.R20} onChange={set('R20')} unidad="Ω/km" error={errores.resistencia20Manual} ayuda="Vacío: UNE-EN 60228" />
        <Selector etiqueta="Temperatura del conductor" valor={modoTemp} onChange={setModoTemp}
          opciones={[{ valor: 'maxima', texto: 'Máxima de servicio' }, { valor: 'estimada', texto: 'Estimada según carga' }, { valor: 'fija', texto: 'Fijada por el usuario' }]} />
        {modoTemp !== 'fija' && <Selector etiqueta="Aislamiento" valor={aislamiento} onChange={setAislamiento} opciones={OPC_AISLAMIENTO} />}
        {modoTemp === 'estimada' && <>
          <CampoNumero etiqueta="Intensidad admisible Iz" valor={v.iz} onChange={set('iz')} unidad="A" error={errores['temperatura.iz']} />
          <CampoNumero etiqueta="Temperatura ambiente" valor={v.tamb} onChange={set('tamb')} unidad="°C" error={errores['temperatura.temperaturaAmbiente']} />
        </>}
        {modoTemp === 'fija' && <CampoNumero etiqueta="Temperatura del conductor" valor={v.tfija} onChange={set('tfija')} unidad="°C" error={errores['temperatura.valor']} />}
      </Seccion>
      <Seccion titulo="Límite normativo">
        <div className="sm:col-span-2"><Selector etiqueta="Tramo de la instalación" valor={tramo} onChange={setTramo} opciones={OPC_TRAMO} /></div>
        {tramo === 'libre' && <CampoNumero etiqueta="Límite" valor={v.limite} onChange={set('limite')} unidad="%" error={errores.limitePct} />}
        <CampoNumero etiqueta="Caída acumulada aguas arriba" valor={v.previa} onChange={set('previa')} unidad="%" error={errores.caidaPreviaPct} />
        <div className="sm:col-span-2"><Boton onClick={ejecutar}>Calcular caída de tensión</Boton></div>
      </Seccion>
      <ErrorGeneral mensaje={errorGeneral} />
      {resultado && r && (
        <PanelResultado resultado={resultado} principales={[
          { etiqueta: 'Caída de tensión ΔU', valor: r.deltaU, unidad: 'V', destacado: true },
          { etiqueta: 'Caída de tensión', valor: r.deltaUPct, unidad: '%', decimales: 3, destacado: true },
          { etiqueta: 'Caída acumulada', valor: r.deltaUAcumuladaPct, unidad: '%', decimales: 3, destacado: true },
          { etiqueta: 'Intensidad I', valor: r.I, unidad: 'A' },
          { etiqueta: 'Temperatura del conductor', valor: r.temperatura, unidad: '°C', decimales: 1 },
          { etiqueta: 'R a θ', valor: r.rTheta, unidad: 'Ω/km' },
          { etiqueta: 'Pérdidas', valor: r.perdidas, unidad: 'W' },
          { etiqueta: 'Límite', valor: r.limitePct, unidad: '%' },
        ]} />
      )}
    </Pagina>
  );
}
