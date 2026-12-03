import { CANALIZACIONES, calcularTubos, esquemaTubos } from '../../core/bt/tubos/tubos';
import { TUBOS_ITC_BT_21 } from '../../data/normativa/bt/itc-bt-21';
import { SECCIONES_NORMALIZADAS } from '../../data/normativa/comun/conductores';
import { Boton, CampoNumero, Seccion, Selector } from '../../components/Campos';
import { PanelResultado } from '../../components/PanelResultado';
import { ErrorGeneral } from '../../components/ErrorGeneral';
import { Pagina } from '../comun/Pagina';
import { num, useCalculo, useFormulario } from '../comun/useCalculo';
import { FilaLista, useLista } from '../comun/Lista';
import { useEstado } from '../comun/registro';

type Grupo = { seccion: string; cantidad: string; diametro: string };
const OPC_SECCION = SECCIONES_NORMALIZADAS.datos.filter((s) => s <= 240).map((s) => ({ valor: String(s), texto: `${String(s).replace('.', ',')} mm²` }));

export default function PaginaTubos() {
  const [canalizacion, setCanalizacion] = useEstado<(typeof CANALIZACIONES)[number]>('canalizacion', 'empotrada');
  const gr = useLista<Grupo>([{ seccion: '2.5', cantidad: '3', diametro: '' }], () => ({ seccion: '1.5', cantidad: '1', diametro: '' }), 'gr');
  const { v, set } = useFormulario({ dint: '' });
  const { resultado, errores, errorGeneral, calcular } = useCalculo(esquemaTubos, calcularTubos);

  const ejecutar = () => calcular({
    canalizacion,
    grupos: gr.filas.map((f) => ({ seccion: Number(f.seccion), cantidad: num(f.cantidad), diametro: num(f.diametro) })),
    diametroInteriorTubo: num(v.dint),
  });

  const r = resultado?.valores;
  return (
    <Pagina titulo="Tubos y canalizaciones" normativa="ITC-BT-21 (tablas 2, 5, 7 y 9; método de superficies)">
      <Seccion titulo="Canalización">
        <div className="sm:col-span-2">
          <Selector etiqueta="Tipo de canalización" valor={canalizacion} onChange={setCanalizacion}
            opciones={CANALIZACIONES.map((c) => ({ valor: c, texto: `${TUBOS_ITC_BT_21.datos[c].etiqueta} (${TUBOS_ITC_BT_21.datos[c].apartado})` }))} />
        </div>
      </Seccion>
      <Seccion titulo="Conductores" acciones={<Boton variante="secundario" onClick={gr.anadir}>Añadir sección</Boton>}>
        {gr.filas.map((f, i) => (
          <FilaLista key={i} titulo={`Grupo ${i + 1}`} {...(gr.filas.length > 1 ? { onQuitar: () => gr.quitar(i) } : {})}>
            <Selector etiqueta="Sección" valor={f.seccion} onChange={gr.actualizar(i, 'seccion')} opciones={OPC_SECCION} />
            <CampoNumero etiqueta="Nº de conductores" valor={f.cantidad} onChange={gr.actualizar(i, 'cantidad')} error={errores[`grupos.${i}.cantidad`]} />
            <CampoNumero etiqueta="Diámetro exterior del cable" valor={f.diametro} onChange={gr.actualizar(i, 'diametro')} unidad="mm" error={errores[`grupos.${i}.diametro`]}
              ayuda="Solo si se sale de tabla (catálogo del fabricante)" />
          </FilaLista>
        ))}
        <CampoNumero etiqueta="Diámetro interior del tubo elegido (opcional)" valor={v.dint} onChange={set('dint')} unidad="mm" error={errores.diametroInteriorTubo} />
        <div className="sm:col-span-2"><Boton onClick={ejecutar}>Calcular tubo</Boton></div>
      </Seccion>
      <ErrorGeneral mensaje={errorGeneral} />
      {resultado && r && (
        <PanelResultado resultado={resultado} principales={[
          { etiqueta: 'Diámetro exterior mínimo', valor: r.diametroExterior, unidad: 'mm', destacado: true },
          { etiqueta: 'Diámetro interior mínimo', valor: r.diametroInteriorMinimo, unidad: 'mm' },
        ]} />
      )}
    </Pagina>
  );
}
