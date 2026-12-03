import { AISLAMIENTOS_MT, calcularIntensidadMT, esquemaIntensidadMT, ETIQUETAS_INSTALACION_MT, INSTALACIONES_MT } from '../../core/mt/intensidad-admisible/intensidad-admisible-mt';
import { FACTOR_AGRUPAMIENTO_AIRE_MT, IZ_ITC_LAT_06, RESISTIVIDAD_TERMICA_TERRENO, type DisposicionAireMT } from '../../data/normativa/mt/itc-lat-06';
import type { Material } from '../../core/comun/tipos';
import { formatear } from '../../core/comun/formato';
import { Boton, CampoNumero, Seccion, Selector } from '../../components/Campos';
import { PanelResultado } from '../../components/PanelResultado';
import { ErrorGeneral } from '../../components/ErrorGeneral';
import { Pagina } from '../comun/Pagina';
import { num, useCalculo, useFormulario } from '../comun/useCalculo';
import { OPC_MATERIAL } from '../comun/opciones';
import { useEstado } from '../comun/registro';

const SECCIONES = Object.keys(IZ_ITC_LAT_06.datos.enterrado).map((s) => ({ valor: s, texto: `${s} mm²` }));
const OPC_DISP_AIRE = [
  { valor: 'ninguna', texto: 'Una sola terna / sin agrupamiento' },
  ...Object.entries(FACTOR_AGRUPAMIENTO_AIRE_MT.datos).map(([k, t]) => ({ valor: k, texto: `Tabla ${t.tabla}: ${t.descripcion}` })),
] as { valor: DisposicionAireMT | 'ninguna'; texto: string }[];
const AISL = { XLPE: 'XLPE — 90 °C', EPR: 'EPR — 90 °C', HEPR: 'HEPR — 105 °C (≤ 18/30 kV)' } as const;

export default function PaginaIntensidadMT() {
  const [material, setMaterial] = useEstado<Material>('material', 'Al');
  const [aislamiento, setAislamiento] = useEstado<(typeof AISLAMIENTOS_MT)[number]>('aislamiento', 'HEPR');
  const [instalacion, setInstalacion] = useEstado<(typeof INSTALACIONES_MT)[number]>('instalacion', 'enterrado');
  const [seccion, setSeccion] = useEstado('seccion', '240');
  const [dispAire, setDispAire] = useEstado<DisposicionAireMT | 'ninguna'>('dispAire', 'ninguna');
  const { v, set, setValores } = useFormulario({ temp: '25', rho: '1,5', h: '1', ternas: '1', sep: '0', fad: '1', Ib: '', bandejas: '1' });
  const { resultado, errores, errorGeneral, calcular } = useCalculo(esquemaIntensidadMT, calcularIntensidadMT);
  const aire = instalacion === 'aire';

  const cambiarInstalacion = (i: (typeof INSTALACIONES_MT)[number]) => {
    setInstalacion(i);
    setValores((x) => ({ ...x, temp: i === 'aire' ? '40' : '25' }));
  };
  const ejecutar = () => calcular({
    material, aislamiento, instalacion, seccion: Number(seccion), temperatura: num(v.temp), resistividadTermica: num(v.rho), profundidad: num(v.h),
    ternas: num(v.ternas), separacion: num(v.sep), factorAdicional: num(v.fad), Ib: num(v.Ib),
    ...(aire && dispAire !== 'ninguna' ? { disposicionAire: dispAire, bandejas: num(v.bandejas) } : {}),
  });

  const r = resultado?.valores;
  return (
    <Pagina titulo="Líneas subterráneas MT — intensidad admisible" normativa="ITC-LAT 06 ap. 6.1 (RD 223/2008), tablas 5 a 14 · cables unipolares hasta 18/30 kV">
      <Seccion titulo="Cable">
        <Selector etiqueta="Material del conductor" valor={material} onChange={setMaterial} opciones={OPC_MATERIAL} />
        <Selector etiqueta="Aislamiento" valor={aislamiento} onChange={setAislamiento} opciones={AISLAMIENTOS_MT.map((a) => ({ valor: a, texto: AISL[a] }))} />
        <Selector etiqueta="Sección" valor={seccion} onChange={setSeccion} opciones={SECCIONES} />
        <CampoNumero etiqueta="Intensidad de servicio Ib (opcional)" valor={v.Ib} onChange={set('Ib')} unidad="A" error={errores.Ib} />
      </Seccion>
      <Seccion titulo="Instalación">
        <div className="sm:col-span-2">
          <Selector etiqueta="Tipo de instalación" valor={instalacion} onChange={cambiarInstalacion} opciones={INSTALACIONES_MT.map((i) => ({ valor: i, texto: ETIQUETAS_INSTALACION_MT[i] }))} />
        </div>
        <CampoNumero etiqueta={aire ? 'Temperatura del aire' : 'Temperatura del terreno'} valor={v.temp} onChange={set('temp')} unidad="°C" error={errores.temperatura}
          ayuda={aire ? 'Referencia 40 °C; en galerías sumar ≈ 15 K' : 'Referencia 25 °C'} />
        {!aire && <>
          <CampoNumero etiqueta="Resistividad térmica del terreno" valor={v.rho} onChange={set('rho')} unidad="K·m/W" error={errores.resistividadTermica}
            ayuda={`Tabla 9: ${RESISTIVIDAD_TERMICA_TERRENO.datos.filter((x) => [0.7, 1, 1.5, 2.5].includes(x.valor)).map((x) => `${x.terreno.toLowerCase()} ${formatear(x.valor)}`).join(' · ')}`} />
          <CampoNumero etiqueta="Profundidad" valor={v.h} onChange={set('h')} unidad="m" error={errores.profundidad} ayuda="Hasta la parte superior del cable; referencia 1 m" />
          <CampoNumero etiqueta="Nº de ternos en la zanja" valor={v.ternas} onChange={set('ternas')} error={errores.ternas} />
          <CampoNumero etiqueta="Separación entre ternos" valor={v.sep} onChange={set('sep')} unidad="m" error={errores.separacion} ayuda="0 = en contacto" />
        </>}
        {aire && <>
          <div className="sm:col-span-2"><Selector etiqueta="Disposición al aire (ITC-LAT 06)" valor={dispAire} onChange={setDispAire} opciones={OPC_DISP_AIRE} /></div>
          {dispAire !== 'ninguna' && <>
            <CampoNumero etiqueta="Nº de cables o ternos agrupados" valor={v.ternas} onChange={set('ternas')} error={errores.ternas} />
            {FACTOR_AGRUPAMIENTO_AIRE_MT.datos[dispAire].bandejas && <CampoNumero etiqueta="Nº de bandejas" valor={v.bandejas} onChange={set('bandejas')} error={errores.bandejas} />}
          </>}
        </>}
        <CampoNumero etiqueta="Factor de corrección adicional" valor={v.fad} onChange={set('fad')} error={errores.factorAdicional} ayuda={aire ? 'Expuesto al sol: 0,9 (ITC-LAT 06 6.1.3.2.4)' : '1 si no aplica'} />
        <div className="sm:col-span-2"><Boton onClick={ejecutar}>Calcular intensidad admisible</Boton></div>
      </Seccion>
      <ErrorGeneral mensaje={errorGeneral} />
      {resultado && r && (
        <PanelResultado resultado={resultado} principales={[
          { etiqueta: 'Intensidad admisible Iz', valor: r.Iz, unidad: 'A', destacado: true },
          { etiqueta: 'Iz de tabla', valor: r.IzTabla, unidad: 'A' },
          { etiqueta: 'Factor total', valor: r.factorTotal, unidad: '', decimales: 3 },
          { etiqueta: 'Temperatura de servicio', valor: r.thetaServicio, unidad: '°C' },
        ]} />
      )}
    </Pagina>
  );
}
