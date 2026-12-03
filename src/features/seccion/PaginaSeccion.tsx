import { useNavigate } from 'react-router-dom';
import { calcularSeccion, esquemaSeccion } from '../../core/bt/seccion/seccion';
import { ETIQUETAS_TUBO, TIPOS_TUBO, type MetodoInstalacion } from '../../core/bt/intensidad-admisible/intensidad-admisible';
import type { Aislamiento, Material, Sistema } from '../../core/comun/tipos';
import type { TramoInstalacion } from '../../data/normativa/bt/caida-tension';
import type { DisposicionAgrupamiento } from '../../data/normativa/bt/factores-correccion';
import { aBase } from '../../core/comun/unidades';
import { formatear } from '../../core/comun/formato';
import { Boton, CampoNumero, Seccion, Segmentado, Selector } from '../../components/Campos';
import { PanelResultado } from '../../components/PanelResultado';
import { ErrorGeneral } from '../../components/ErrorGeneral';
import { Pagina } from '../comun/Pagina';
import { num, useCalculo, useFormulario } from '../comun/useCalculo';
import { OPC_AISLAMIENTO, OPC_CLASE, OPC_DISPOSICION, OPC_MATERIAL, OPC_METODO, OPC_SISTEMA, OPC_TRAMO } from '../comun/opciones';
import { useEncadenado } from '../../store/encadenado';
import { useEstado } from '../comun/registro';

export default function PaginaSeccion() {
  const navegar = useNavigate();
  const enviar = useEncadenado((s) => s.enviarSeccion);
  const [sistema, setSistema] = useEstado<Sistema>('sistema', 'trifasico');
  const [modoCarga, setModoCarga] = useEstado<'P' | 'I'>('modoCarga', 'P');
  const [material, setMaterial] = useEstado<Material>('material', 'Cu');
  const [aislamiento, setAislamiento] = useEstado<Aislamiento>('aislamiento', 'XLPE');
  const [metodo, setMetodo] = useEstado<MetodoInstalacion>('metodo', 'B1');
  const [disposicion, setDisposicion] = useEstado<DisposicionAgrupamiento>('disposicion', 'empotrados-o-en-haz');
  const [tramo, setTramo] = useEstado<TramoInstalacion | 'libre'>('tramo', 'interior-otros');
  const [tubo, setTubo] = useEstado<(typeof TIPOS_TUBO)[number]>('tubo', 'no');
  const [disposicionCable, setDisposicionCable] = useEstado<'unipolares' | 'multipolar'>('disposicionCable', 'unipolares');
  const [tempCaida, setTempCaida] = useEstado<'maxima' | 'estimada'>('tempCaida', 'maxima');
  const [clase, setClase] = useEstado<'clase2' | 'clase5'>('clase', 'clase2');
  const { v, set, setValores } = useFormulario({
    U: '400', P: '', uP: 'kW', Ib: '', cos: '0,9', L: '', uL: 'm', In: '', temp: '40', circuitos: '1', separacion: '0',
    resistividad: '1', profundidad: '0,7', limite: '', previa: '0', X: '0,08', paralelo: '1', smin: '', fad: '1',
  });
  const { resultado, errores, errorGeneral, calcular } = useCalculo(esquemaSeccion, calcularSeccion);

  const cambiarMetodo = (m: MetodoInstalacion) => {
    setMetodo(m);
    if (m === 'enterrado') setValores((x) => ({ ...x, temp: '25' }));
    else if (metodo === 'enterrado') setValores((x) => ({ ...x, temp: '40' }));
  };

  const ejecutar = () => {
    const P = num(v.P);
    const L = num(v.L);
    calcular({
      sistema, U: num(v.U), cosPhi: num(v.cos), material, aislamiento, metodo, clase,
      ...(modoCarga === 'P' ? { P: P === undefined || Number.isNaN(P) ? P : aBase('potenciaActiva', P, v.uP as 'kW') } : { Ib: num(v.Ib) }),
      L: L === undefined || Number.isNaN(L) ? L : aBase('longitud', L, v.uL as 'm'),
      In: num(v.In), temperaturaAmbiente: num(v.temp),
      agrupamiento: { disposicion, circuitos: num(v.circuitos), separacion: num(v.separacion) },
      resistividadTermica: num(v.resistividad), profundidad: num(v.profundidad), tubo, disposicionCable,
      factorAdicional: num(v.fad),
      ...(tramo === 'libre' ? { limitePct: num(v.limite) } : { tramo }),
      caidaPreviaPct: num(v.previa) ?? 0, reactancia: num(v.X), conductoresParalelo: num(v.paralelo),
      temperaturaCaida: tempCaida, seccionMinima: num(v.smin),
    });
  };

  const r = resultado?.valores;
  const enterrado = metodo === 'enterrado';
  const galeria = metodo === 'galeria';
  return (
    <Pagina titulo="Sección de conductores" normativa="ITC-BT-19, ITC-BT-07, UNE-HD 60364-5-52 · ITC-BT-14/15/19 (caída de tensión)">
      <Seccion titulo="Circuito">
        <Segmentado etiqueta="Sistema" valor={sistema} onChange={(s) => { setSistema(s); setValores((x) => ({ ...x, U: s === 'trifasico' ? '400' : '230' })); }} opciones={OPC_SISTEMA} />
        <CampoNumero etiqueta={sistema === 'trifasico' ? 'Tensión de línea U' : 'Tensión fase-neutro U'} valor={v.U} onChange={set('U')} unidad="V" error={errores.U} />
        <Segmentado etiqueta="Dato de carga" valor={modoCarga} onChange={setModoCarga} opciones={[{ valor: 'P', texto: 'Potencia' }, { valor: 'I', texto: 'Intensidad' }]} />
        {modoCarga === 'P'
          ? <CampoNumero etiqueta="Potencia activa P" valor={v.P} onChange={set('P')} unidades={['W', 'kW']} unidadSel={v.uP} onUnidad={set('uP')} error={errores.P ?? errores.Ib} />
          : <CampoNumero etiqueta="Intensidad de diseño Ib" valor={v.Ib} onChange={set('Ib')} unidad="A" error={errores.Ib} />}
        <CampoNumero etiqueta="Factor de potencia cos φ" valor={v.cos} onChange={set('cos')} error={errores.cosPhi} />
        <CampoNumero etiqueta="Longitud L" valor={v.L} onChange={set('L')} unidades={['m', 'km']} unidadSel={v.uL} onUnidad={set('uL')} error={errores.L} />
        <CampoNumero etiqueta="Intensidad de la protección In (opcional)" valor={v.In} onChange={set('In')} unidad="A" error={errores.In} ayuda="Si se indica, se exige Iz ≥ In" />
      </Seccion>

      <Seccion titulo="Conductor e instalación">
        <Selector etiqueta="Material" valor={material} onChange={setMaterial} opciones={OPC_MATERIAL} />
        <Selector etiqueta="Aislamiento" valor={aislamiento} onChange={setAislamiento} opciones={OPC_AISLAMIENTO} />
        <div className="sm:col-span-2"><Selector etiqueta="Método de instalación" valor={metodo} onChange={cambiarMetodo} opciones={OPC_METODO} error={errores.metodo} /></div>
        <CampoNumero etiqueta={enterrado ? 'Temperatura del terreno' : 'Temperatura ambiente'} valor={v.temp} onChange={set('temp')} unidad="°C" error={errores.temperaturaAmbiente}
          ayuda={enterrado ? 'Referencia ITC-BT-07: 25 °C' : 'Referencia ITC-BT-19: 40 °C'} />
        {enterrado ? (
          <>
            <CampoNumero etiqueta="Resistividad térmica del terreno" valor={v.resistividad} onChange={set('resistividad')} unidad="K·m/W" error={errores.resistividadTermica} />
            <CampoNumero etiqueta="Profundidad" valor={v.profundidad} onChange={set('profundidad')} unidad="m" error={errores.profundidad} />
            <CampoNumero etiqueta="Nº de ternas en la zanja" valor={v.circuitos} onChange={set('circuitos')} error={errores['agrupamiento.circuitos']} />
            <CampoNumero etiqueta="Separación entre ternas" valor={v.separacion} onChange={set('separacion')} unidad="m" ayuda="0 = en contacto" />
            <Selector etiqueta="Tubo" valor={tubo} onChange={setTubo} opciones={TIPOS_TUBO.map((x) => ({ valor: x, texto: ETIQUETAS_TUBO[x] }))} />
          </>
        ) : (
          <>
            <Selector etiqueta="Agrupamiento" valor={disposicion} onChange={setDisposicion} opciones={OPC_DISPOSICION} />
            <CampoNumero etiqueta="Nº de circuitos agrupados" valor={v.circuitos} onChange={set('circuitos')} error={errores['agrupamiento.circuitos']} />
          </>
        )}
        {(enterrado || galeria) && (
          <Selector etiqueta="Tipo de cable" valor={disposicionCable} onChange={setDisposicionCable}
            opciones={[{ valor: 'unipolares', texto: 'Terna de unipolares' }, { valor: 'multipolar', texto: 'Cable tripolar / tetrapolar' }]} />
        )}
        <CampoNumero etiqueta="Factor de corrección adicional" valor={v.fad} onChange={set('fad')} error={errores.factorAdicional} ayuda="1 si no aplica (armónicos, sol, etc.)" />
        <CampoNumero etiqueta="Conductores en paralelo por fase" valor={v.paralelo} onChange={set('paralelo')} error={errores.conductoresParalelo} />
      </Seccion>

      <Seccion titulo="Caída de tensión">
        <div className="sm:col-span-2"><Selector etiqueta="Tramo de la instalación" valor={tramo} onChange={setTramo} opciones={OPC_TRAMO} error={errores.tramo} /></div>
        {tramo === 'libre' && <CampoNumero etiqueta="Límite de caída de tensión" valor={v.limite} onChange={set('limite')} unidad="%" error={errores.limitePct ?? errores.tramo} />}
        <CampoNumero etiqueta="Caída acumulada aguas arriba" valor={v.previa} onChange={set('previa')} unidad="%" error={errores.caidaPreviaPct} ayuda="Para límites referidos al origen (ITC-BT-19)" />
        <CampoNumero etiqueta="Reactancia del cable X" valor={v.X} onChange={set('X')} unidad="Ω/km" error={errores.reactancia} />
        <Selector etiqueta="Temperatura para R" valor={tempCaida} onChange={setTempCaida}
          opciones={[{ valor: 'maxima', texto: 'Máxima de servicio (conservador)' }, { valor: 'estimada', texto: 'Estimada según carga (Guía-BT)' }]} />
        <Selector etiqueta="Clase del conductor" valor={clase} onChange={setClase} opciones={OPC_CLASE} />
        <CampoNumero etiqueta="Sección mínima impuesta (opcional)" valor={v.smin} onChange={set('smin')} unidad="mm²" error={errores.seccionMinima} />
        <div className="sm:col-span-2"><Boton onClick={ejecutar}>Calcular sección</Boton></div>
      </Seccion>

      <ErrorGeneral mensaje={errorGeneral} />
      {resultado && r && (
        <PanelResultado
          resultado={resultado}
          principales={[
            { etiqueta: 'Sección adoptada', valor: r.seccion, unidad: r.seccion && v.paralelo !== '1' ? `mm² × ${v.paralelo}` : 'mm²', destacado: true },
            { etiqueta: 'Intensidad admisible Iz', valor: r.iz, unidad: 'A', destacado: true },
            { etiqueta: 'Caída de tensión', valor: r.deltaUAcumuladaPct !== r.deltaUPct ? r.deltaUAcumuladaPct : r.deltaUPct, unidad: r.deltaUAcumuladaPct !== r.deltaUPct ? '% acum.' : '%', decimales: 2, destacado: true },
            { etiqueta: 'Intensidad de diseño Ib', valor: r.Ib, unidad: 'A' },
            { etiqueta: 'Sección por criterio térmico', valor: r.seccionTermica, unidad: 'mm²' },
            { etiqueta: 'Sección por caída de tensión', valor: r.seccionCaida, unidad: 'mm²' },
            { etiqueta: 'Factor de corrección K', valor: r.factorK, unidad: '', decimales: 3 },
            { etiqueta: 'Límite de caída', valor: r.limitePct, unidad: '%' },
          ]}
          extra={
            <details className="text-sm">
              <summary className="cursor-pointer font-medium text-slate-700 dark:text-slate-300">Evaluación de todas las secciones</summary>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full text-right tabular-nums">
                  <thead className="text-xs text-slate-500 dark:text-slate-400"><tr><th className="text-left">S (mm²)</th><th>Iz (A)</th><th>Térmico</th><th>ΔU (%)</th><th>Caída</th></tr></thead>
                  <tbody>
                    {r.evaluacion.map((f) => (
                      <tr key={f.seccion} className={`border-t border-slate-100 dark:border-slate-800 ${f.seccion === r.seccion ? 'bg-blue-50 font-semibold dark:bg-blue-950/40' : ''}`}>
                        <td className="text-left">{formatear(f.seccion)}</td><td>{formatear(f.iz, 1)}</td>
                        <td>{f.cumpleTermico ? '✓' : '✗'}</td><td>{formatear(f.deltaUComparadaPct, 2)}</td><td>{f.cumpleCaida ? '✓' : '✗'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          }
          acciones={r.seccion !== null && r.iz !== null ? (
            <Boton variante="secundario" onClick={() => {
              enviar({ Ib: r.Ib, Iz: r.iz!, seccion: r.seccion!, material, aislamiento, origen: `Sección ${formatear(r.seccion!)} mm² ${material} ${aislamiento}` });
              navegar('/bt/protecciones');
            }}>Usar en Protecciones →</Boton>
          ) : undefined}
        />
      )}
    </Pagina>
  );
}
