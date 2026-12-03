import { calcularPrevisionCargas, esquemaPrevisionCargas } from '../../core/bt/prevision-cargas/prevision-cargas';
import { Boton, Casilla, CampoNumero, Seccion, Selector } from '../../components/Campos';
import { PanelResultado } from '../../components/PanelResultado';
import { ErrorGeneral } from '../../components/ErrorGeneral';
import { Pagina } from '../comun/Pagina';
import { num, useCalculo, useFormulario } from '../comun/useCalculo';
import { FilaLista, useLista } from '../comun/Lista';
import { useEstado } from '../comun/registro';

const GRADOS = [{ valor: '5750', texto: 'Básica — 5 750 W' }, { valor: '9200', texto: 'Elevada — 9 200 W' }, { valor: 'otra', texto: 'Otra potencia' }];
type Vivienda = { cantidad: string; grado: string; potencia: string };
type Local = { superficie: string; ratio: string };
type Garaje = { superficie: string; ventilacion: string };

export default function PaginaPrevisionCargas() {
  const viv = useLista<Vivienda>([{ cantidad: '', grado: '5750', potencia: '' }], () => ({ cantidad: '', grado: '9200', potencia: '' }), 'viv');
  const loc = useLista<Local>([], () => ({ superficie: '', ratio: '100' }), 'loc');
  const gar = useLista<Garaje>([], () => ({ superficie: '', ventilacion: 'natural' }), 'gar');
  const [tarifaNocturna, setTarifaNocturna] = useEstado('tarifaNocturna', false);
  const [conSPL, setConSPL] = useEstado('conSPL', false);
  const { v, set } = useFormulario({ sg: '', uSg: 'kW', plazas: '', U: '400', cos: '1' });
  const { resultado, errores, errorGeneral, calcular } = useCalculo(esquemaPrevisionCargas, calcularPrevisionCargas);

  const ejecutar = () => {
    const sg = num(v.sg);
    calcular({
      viviendas: viv.filas.filter((f) => f.cantidad.trim() !== '').map((f) => ({ cantidad: num(f.cantidad), potencia: f.grado === 'otra' ? num(f.potencia) : Number(f.grado) })),
      tarifaNocturna,
      serviciosGenerales: sg === undefined ? 0 : v.uSg === 'kW' ? sg * 1000 : sg,
      locales: loc.filas.map((f) => ({ superficie: num(f.superficie), ratio: num(f.ratio) })),
      garajes: gar.filas.map((f) => ({ superficie: num(f.superficie), ventilacion: f.ventilacion })),
      plazasVE: num(v.plazas) ?? 0, conSPL, U: num(v.U), cosPhi: num(v.cos),
    });
  };

  const r = resultado?.valores;
  return (
    <Pagina titulo="Previsión de cargas" normativa="ITC-BT-10 (edificios de viviendas, locales, garajes) · ITC-BT-52 (recarga de VE)">
      <Seccion titulo="Viviendas" acciones={<Boton variante="secundario" onClick={viv.anadir}>Añadir grupo</Boton>}>
        {viv.filas.map((f, i) => (
          <FilaLista key={i} titulo={`Grupo ${i + 1}`} {...(viv.filas.length > 1 ? { onQuitar: () => viv.quitar(i) } : {})}>
            <CampoNumero etiqueta="Nº de viviendas" valor={f.cantidad} onChange={viv.actualizar(i, 'cantidad')} error={errores[`viviendas.${i}.cantidad`]} />
            <Selector etiqueta="Grado de electrificación" valor={f.grado} onChange={viv.actualizar(i, 'grado')} opciones={GRADOS} />
            {f.grado === 'otra' && <CampoNumero etiqueta="Potencia por vivienda" valor={f.potencia} onChange={viv.actualizar(i, 'potencia')} unidad="W" error={errores[`viviendas.${i}.potencia`]} />}
          </FilaLista>
        ))}
        <Casilla etiqueta="Tarifa nocturna (coeficiente = nº de viviendas)" valor={tarifaNocturna} onChange={setTarifaNocturna} />
      </Seccion>
      <Seccion titulo="Servicios generales">
        <CampoNumero etiqueta="Potencia de servicios generales" valor={v.sg} onChange={set('sg')} unidades={['W', 'kW']} unidadSel={v.uSg} onUnidad={set('uSg')}
          error={errores.serviciosGenerales} ayuda="Ascensores, alumbrado, bombas… (simultaneidad 1)" />
      </Seccion>
      <Seccion titulo="Locales y oficinas" acciones={<Boton variante="secundario" onClick={loc.anadir}>Añadir local</Boton>}>
        {loc.filas.length === 0 && <p className="text-sm text-slate-500 dark:text-slate-400 sm:col-span-2">Sin locales.</p>}
        {loc.filas.map((f, i) => (
          <FilaLista key={i} titulo={`Local ${i + 1}`} onQuitar={() => loc.quitar(i)}>
            <CampoNumero etiqueta="Superficie" valor={f.superficie} onChange={loc.actualizar(i, 'superficie')} unidad="m²" error={errores[`locales.${i}.superficie`]} />
            <CampoNumero etiqueta="Ratio" valor={f.ratio} onChange={loc.actualizar(i, 'ratio')} unidad="W/m²" error={errores[`locales.${i}.ratio`]} ayuda="Mínimo 100 W/m² y 3 450 W" />
          </FilaLista>
        ))}
      </Seccion>
      <Seccion titulo="Garajes" acciones={<Boton variante="secundario" onClick={gar.anadir}>Añadir garaje</Boton>}>
        {gar.filas.length === 0 && <p className="text-sm text-slate-500 dark:text-slate-400 sm:col-span-2">Sin garajes.</p>}
        {gar.filas.map((f, i) => (
          <FilaLista key={i} titulo={`Garaje ${i + 1}`} onQuitar={() => gar.quitar(i)}>
            <CampoNumero etiqueta="Superficie" valor={f.superficie} onChange={gar.actualizar(i, 'superficie')} unidad="m²" error={errores[`garajes.${i}.superficie`]} />
            <Selector etiqueta="Ventilación" valor={f.ventilacion} onChange={gar.actualizar(i, 'ventilacion')}
              opciones={[{ valor: 'natural', texto: 'Natural — 10 W/m²' }, { valor: 'forzada', texto: 'Forzada — 20 W/m²' }]} />
          </FilaLista>
        ))}
      </Seccion>
      <Seccion titulo="Recarga de vehículo eléctrico">
        <CampoNumero etiqueta="Plazas de aparcamiento" valor={v.plazas} onChange={set('plazas')} error={errores.plazasVE} />
        <Casilla etiqueta="Con sistema de protección de la LGA (SPL)" valor={conSPL} onChange={setConSPL} />
      </Seccion>
      <Seccion titulo="Intensidad de cálculo">
        <CampoNumero etiqueta="Tensión de línea" valor={v.U} onChange={set('U')} unidad="V" error={errores.U} />
        <CampoNumero etiqueta="cos φ" valor={v.cos} onChange={set('cos')} error={errores.cosPhi} />
        <div className="sm:col-span-2"><Boton onClick={ejecutar}>Calcular previsión</Boton></div>
      </Seccion>
      <ErrorGeneral mensaje={errorGeneral} />
      {resultado && r && (
        <PanelResultado resultado={resultado} principales={[
          { etiqueta: 'Potencia total prevista', valor: r.Ptotal / 1000, unidad: 'kW', destacado: true },
          { etiqueta: 'Intensidad', valor: r.I, unidad: 'A', destacado: true },
          { etiqueta: 'Viviendas', valor: r.Pviviendas / 1000, unidad: 'kW' },
          { etiqueta: 'Coeficiente de simultaneidad', valor: r.coeficiente, unidad: '' },
          { etiqueta: 'Servicios generales', valor: r.PserviciosGenerales / 1000, unidad: 'kW' },
          { etiqueta: 'Locales', valor: r.Plocales / 1000, unidad: 'kW' },
          { etiqueta: 'Garajes', valor: r.Pgarajes / 1000, unidad: 'kW' },
          { etiqueta: 'Recarga VE', valor: r.PVE / 1000, unidad: 'kW' },
        ]} />
      )}
    </Pagina>
  );
}
