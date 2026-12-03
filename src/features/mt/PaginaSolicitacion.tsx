import { calcularSolicitacion, esquemaSolicitacion } from '../../core/mt/solicitacion-termica/solicitacion-termica';
import type { Material } from '../../core/comun/tipos';
import { Boton, CampoNumero, Casilla, Seccion, Selector } from '../../components/Campos';
import { PanelResultado } from '../../components/PanelResultado';
import { ErrorGeneral } from '../../components/ErrorGeneral';
import { Pagina } from '../comun/Pagina';
import { num, numU, useCalculo, useFormulario } from '../comun/useCalculo';
import { useEncadenado } from '../../store/encadenado';
import { Encadenado, txt } from '../comun/Encadenado';
import { OPC_MATERIAL } from '../comun/opciones';
import { useEstado } from '../comun/registro';

export default function PaginaSolicitacion() {
  const [material, setMaterial] = useEstado<Material>('material', 'Al');
  const [aislamiento, setAislamiento] = useEstado<'XLPE' | 'EPR' | 'HEPR'>('aislamiento', 'HEPR');
  const [conPantalla, setConPantalla] = useEstado('conPantalla', true);
  const [matPantalla, setMatPantalla] = useEstado<Material>('matPantalla', 'Cu');
  const { cortocircuitoMT: ccMT, limpiar } = useEncadenado();
  const { v, set } = useFormulario({ S: '240', t: '0,5', Icc: txt(ccMT ? ccMT.Ik3 / 1000 : undefined, 3), uIcc: 'kA', ti: '', Sp: '16', Ip: '', uIp: 'kA', pti: '70', ptf: '180' });
  const { resultado, errores, errorGeneral, calcular } = useCalculo(esquemaSolicitacion, calcularSolicitacion);

  const ejecutar = () => calcular({
    material, aislamiento, seccion: num(v.S), t: num(v.t), Icc: numU(v.Icc, 'intensidad', v.uIcc), thetaInicial: num(v.ti),
    ...(conPantalla ? { pantalla: { material: matPantalla, seccion: num(v.Sp), Icc: numU(v.Ip, 'intensidad', v.uIp), thetaInicial: num(v.pti), thetaFinal: num(v.ptf) } } : {}),
  });

  const r = resultado?.valores;
  return (
    <Pagina titulo="Solicitación térmica en cortocircuito" normativa="ITC-LAT 06 ap. 6.2 (tablas 25 y 26) y 6.3 (pantallas) · UNE 21192">
      <Seccion titulo="Conductor">
        {ccMT && <Encadenado titulo="Desde Cortocircuito MT" origen={ccMT.origen} onQuitar={() => limpiar('cortocircuitoMT')} />}
        <Selector etiqueta="Material" valor={material} onChange={setMaterial} opciones={OPC_MATERIAL} />
        <Selector etiqueta="Aislamiento" valor={aislamiento} onChange={setAislamiento}
          opciones={[{ valor: 'HEPR', texto: 'HEPR ≤ 18/30 kV (105 → 250 °C)' }, { valor: 'XLPE', texto: 'XLPE (90 → 250 °C)' }, { valor: 'EPR', texto: 'EPR (90 → 250 °C)' }]} />
        <CampoNumero etiqueta="Sección del conductor" valor={v.S} onChange={set('S')} unidad="mm²" error={errores.seccion} />
        <CampoNumero etiqueta="Duración del cortocircuito t" valor={v.t} onChange={set('t')} unidad="s" error={errores.t} ayuda="Tiempo de despeje de la protección" />
        <CampoNumero etiqueta="Icc a comprobar (opcional)" valor={v.Icc} onChange={set('Icc')} unidades={['A', 'kA']} unidadSel={v.uIcc} onUnidad={set('uIcc')} error={errores.Icc} />
        <CampoNumero etiqueta="Temperatura inicial (opcional)" valor={v.ti} onChange={set('ti')} unidad="°C" error={errores.thetaInicial} ayuda="Vacío: la de servicio permanente" />
      </Seccion>
      <Seccion titulo="Pantalla">
        <div className="sm:col-span-2"><Casilla etiqueta="Comprobar la pantalla" valor={conPantalla} onChange={setConPantalla} /></div>
        {conPantalla && <>
          <Selector etiqueta="Material de la pantalla" valor={matPantalla} onChange={setMatPantalla} opciones={OPC_MATERIAL} />
          <CampoNumero etiqueta="Sección de la pantalla" valor={v.Sp} onChange={set('Sp')} unidad="mm²" error={errores['pantalla.seccion']} />
          <CampoNumero etiqueta="Corriente de defecto por la pantalla (opcional)" valor={v.Ip} onChange={set('Ip')} unidades={['A', 'kA']} unidadSel={v.uIp} onUnidad={set('uIp')} error={errores['pantalla.Icc']} />
          <CampoNumero etiqueta="Temperatura inicial de la pantalla" valor={v.pti} onChange={set('pti')} unidad="°C" />
          <CampoNumero etiqueta="Temperatura final admisible" valor={v.ptf} onChange={set('ptf')} unidad="°C" ayuda="Según la cubierta del cable" />
        </>}
        <div className="sm:col-span-2"><Boton onClick={ejecutar}>Calcular solicitación térmica</Boton></div>
      </Seccion>
      <ErrorGeneral mensaje={errorGeneral} />
      {resultado && r && (
        <PanelResultado resultado={resultado} principales={[
          { etiqueta: 'Icc admisible del conductor', valor: r.IccConductor / 1000, unidad: 'kA', destacado: true },
          { etiqueta: 'Icc admisible de la pantalla', valor: r.IccPantalla !== undefined ? r.IccPantalla / 1000 : undefined, unidad: 'kA', destacado: true },
          { etiqueta: 'Densidad K', valor: r.K, unidad: 'A/mm²' },
          { etiqueta: 'Sección mínima', valor: r.seccionMinima, unidad: 'mm²' },
        ]} />
      )}
    </Pagina>
  );
}
