import {
  calcularConductorProteccion, esquemaConductorProteccion, ETIQUETAS_NEUTRO, ETIQUETAS_PE, INSTALACIONES_NEUTRO, TIPOS_PE,
} from '../../core/bt/conductor-proteccion/conductor-proteccion';
import type { Aislamiento, Material } from '../../core/comun/tipos';
import { SECCIONES_NORMALIZADAS } from '../../data/normativa/comun/conductores';
import { Boton, CampoNumero, Seccion, Selector } from '../../components/Campos';
import { PanelResultado } from '../../components/PanelResultado';
import { ErrorGeneral } from '../../components/ErrorGeneral';
import { Pagina } from '../comun/Pagina';
import { num, useCalculo, useFormulario } from '../comun/useCalculo';
import { OPC_AISLAMIENTO, OPC_MATERIAL } from '../comun/opciones';
import { useEstado } from '../comun/registro';

const OPC_SECCION = SECCIONES_NORMALIZADAS.datos.map((s) => ({ valor: String(s), texto: `${String(s).replace('.', ',')} mm²` }));

export default function PaginaConductorProteccion() {
  const [seccion, setSeccion] = useEstado('seccion', '25');
  const [materialFase, setMaterialFase] = useEstado<Material>('materialFase', 'Cu');
  const [materialPE, setMaterialPE] = useEstado<Material>('materialPE', 'Cu');
  const [tipoPE, setTipoPE] = useEstado<(typeof TIPOS_PE)[number]>('tipoPE', 'en-cable');
  const [instalacion, setInstalacion] = useEstado<(typeof INSTALACIONES_NEUTRO)[number]>('instalacion', 'interior');
  const [aislamiento, setAislamiento] = useEstado<Aislamiento>('aislamiento', 'XLPE');
  const { v, set } = useFormulario({ Ik: '', uIk: 'kA', t: '', proyecto: '' });
  const { resultado, errores, errorGeneral, calcular } = useCalculo(esquemaConductorProteccion, calcularConductorProteccion);

  const ejecutar = () => {
    const Ik = num(v.Ik);
    calcular({
      seccionFase: Number(seccion), materialFase, materialPE, tipoPE, instalacion, aislamiento,
      Ik: Ik !== undefined && v.uIk === 'kA' ? Ik * 1000 : Ik, t: num(v.t), seccionPEProyecto: num(v.proyecto),
    });
  };

  const r = resultado?.valores;
  return (
    <Pagina titulo="Conductor de protección y neutro" normativa="ITC-BT-18 ap. 3.4 y 8 · ITC-BT-19 ap. 2.2.2 y 2.3 · ITC-BT-14 tabla 1 · ITC-BT-07 tabla 1">
      <Seccion titulo="Conductores de fase">
        <Selector etiqueta="Sección de fase" valor={seccion} onChange={setSeccion} opciones={OPC_SECCION} />
        <Selector etiqueta="Material de las fases" valor={materialFase} onChange={setMaterialFase} opciones={OPC_MATERIAL} />
        <div className="sm:col-span-2">
          <Selector etiqueta="Tipo de instalación (para el neutro)" valor={instalacion} onChange={setInstalacion}
            opciones={INSTALACIONES_NEUTRO.map((x) => ({ valor: x, texto: ETIQUETAS_NEUTRO[x] }))} />
        </div>
      </Seccion>
      <Seccion titulo="Conductor de protección">
        <Selector etiqueta="Material del PE" valor={materialPE} onChange={setMaterialPE} opciones={OPC_MATERIAL} />
        <Selector etiqueta="Disposición del PE" valor={tipoPE} onChange={setTipoPE} opciones={TIPOS_PE.map((x) => ({ valor: x, texto: ETIQUETAS_PE[x] }))} />
        <CampoNumero etiqueta="Sección de PE prevista (opcional)" valor={v.proyecto} onChange={set('proyecto')} unidad="mm²" error={errores.seccionPEProyecto} />
      </Seccion>
      <Seccion titulo="Comprobación térmica (opcional)">
        <CampoNumero etiqueta="Intensidad de defecto Ik" valor={v.Ik} onChange={set('Ik')} unidades={['A', 'kA']} unidadSel={v.uIk} onUnidad={set('uIk')} error={errores.Ik} />
        <CampoNumero etiqueta="Tiempo de desconexión t" valor={v.t} onChange={set('t')} unidad="s" error={errores.t} />
        <Selector etiqueta="Aislamiento" valor={aislamiento} onChange={setAislamiento} opciones={OPC_AISLAMIENTO} />
        <div className="sm:col-span-2"><Boton onClick={ejecutar}>Calcular secciones</Boton></div>
      </Seccion>
      <ErrorGeneral mensaje={errorGeneral} />
      {resultado && r && (
        <PanelResultado resultado={resultado} principales={[
          { etiqueta: 'Conductor de protección', valor: r.seccionPE, unidad: 'mm²', destacado: true },
          { etiqueta: 'Neutro', valor: r.seccionNeutro, unidad: 'mm²', destacado: true },
          { etiqueta: 'Equipotencial principal', valor: r.seccionEquipotencial, unidad: 'mm²' },
          { etiqueta: 'PE mínimo por solicitación térmica', valor: r.seccionPEAdiabatica, unidad: 'mm²' },
          { etiqueta: 'Tubo de la LGA', valor: r.tuboLGA, unidad: 'mm' },
        ]} />
      )}
    </Pagina>
  );
}
