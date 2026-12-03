import { calcularReactiva, esquemaReactiva } from '../../core/bt/reactiva/reactiva';
import type { Sistema } from '../../core/comun/tipos';
import { Boton, CampoNumero, Seccion, Segmentado } from '../../components/Campos';
import { PanelResultado } from '../../components/PanelResultado';
import { ErrorGeneral } from '../../components/ErrorGeneral';
import { Pagina } from '../comun/Pagina';
import { num, useCalculo, useFormulario } from '../comun/useCalculo';
import { OPC_SISTEMA } from '../comun/opciones';
import { useEstado } from '../comun/registro';

export default function PaginaReactiva() {
  const [sistema, setSistema] = useEstado<Sistema>('sistema', 'trifasico');
  const [conexion, setConexion] = useEstado<'triangulo' | 'estrella'>('conexion', 'triangulo');
  const { v, set, setValores } = useFormulario({ U: '400', f: '50', P: '', uP: 'kW', cos1: '', cos2: '0,95' });
  const { resultado, errores, errorGeneral, calcular } = useCalculo(esquemaReactiva, calcularReactiva);

  const ejecutar = () => {
    const P = num(v.P);
    calcular({ sistema, U: num(v.U), f: num(v.f), P: P !== undefined && v.uP === 'kW' ? P * 1000 : P, cosPhi1: num(v.cos1), cosPhi2: num(v.cos2), conexion });
  };

  const r = resultado?.valores;
  return (
    <Pagina titulo="Compensación de reactiva" normativa="Qc = P·(tan φ1 − tan φ2) · Facturación de reactiva: Circular CNMC 3/2020">
      <Seccion titulo="Instalación">
        <Segmentado etiqueta="Sistema" valor={sistema} onChange={(s) => { setSistema(s); setValores((x) => ({ ...x, U: s === 'trifasico' ? '400' : '230' })); }} opciones={OPC_SISTEMA} />
        <CampoNumero etiqueta={sistema === 'trifasico' ? 'Tensión de línea U' : 'Tensión U'} valor={v.U} onChange={set('U')} unidad="V" error={errores.U} />
        <CampoNumero etiqueta="Frecuencia" valor={v.f} onChange={set('f')} unidad="Hz" error={errores.f} />
        <CampoNumero etiqueta="Potencia activa P" valor={v.P} onChange={set('P')} unidades={['W', 'kW']} unidadSel={v.uP} onUnidad={set('uP')} error={errores.P} />
        <CampoNumero etiqueta="cos φ inicial" valor={v.cos1} onChange={set('cos1')} error={errores.cosPhi1} />
        <CampoNumero etiqueta="cos φ objetivo" valor={v.cos2} onChange={set('cos2')} error={errores.cosPhi2} />
        {sistema === 'trifasico' && <Segmentado etiqueta="Conexión de los condensadores" valor={conexion} onChange={setConexion}
          opciones={[{ valor: 'triangulo', texto: 'Triángulo' }, { valor: 'estrella', texto: 'Estrella' }]} />}
        <div className="sm:col-span-2"><Boton onClick={ejecutar}>Calcular batería</Boton></div>
      </Seccion>
      <ErrorGeneral mensaje={errorGeneral} />
      {resultado && r && (
        <PanelResultado resultado={resultado} principales={[
          { etiqueta: 'Reactiva a compensar Qc', valor: r.Qc / 1000, unidad: 'kvar', destacado: true },
          { etiqueta: 'Batería comercial', valor: r.bateria !== undefined ? r.bateria / 1000 : undefined, unidad: 'kvar', destacado: true },
          { etiqueta: 'cos φ resultante', valor: r.cosPhiReal, unidad: '', decimales: 3, destacado: true },
          { etiqueta: 'Capacidad por fase', valor: r.C * 1e6, unidad: 'µF' },
          { etiqueta: 'Intensidad de la batería', valor: r.Ic, unidad: 'A' },
          { etiqueta: 'Intensidad antes', valor: r.I1, unidad: 'A' },
          { etiqueta: 'Intensidad después', valor: r.I2, unidad: 'A' },
        ]} />
      )}
    </Pagina>
  );
}
