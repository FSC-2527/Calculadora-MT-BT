import { calcularPuestaTierra, esquemaPuestaTierra, ETIQUETAS_ELECTRODO, TIPOS_ELECTRODO } from '../../core/bt/puesta-tierra/puesta-tierra';
import { RESISTIVIDAD_MEDIA, RESISTIVIDAD_ORIENTATIVA } from '../../data/normativa/bt/puesta-tierra';
import { formatear } from '../../core/comun/formato';
import { Boton, CampoNumero, Casilla, Seccion, Selector } from '../../components/Campos';
import { PanelResultado } from '../../components/PanelResultado';
import { ErrorGeneral } from '../../components/ErrorGeneral';
import { Pagina } from '../comun/Pagina';
import { num, useCalculo, useFormulario } from '../comun/useCalculo';
import { FilaLista, useLista } from '../comun/Lista';
import { useEstado } from '../comun/registro';

type Electrodo = { tipo: string; dimension: string; cantidad: string };
const OPC_TERRENO = [
  { valor: '', texto: 'Introducir manualmente' },
  ...RESISTIVIDAD_MEDIA.datos.map((t) => ({ valor: String(t.valor), texto: `${t.terreno} — ${formatear(t.valor)} Ω·m (tabla 4)` })),
];

export default function PaginaPuestaTierra() {
  const el = useLista<Electrodo>([{ tipo: 'pica', dimension: '2', cantidad: '1' }], () => ({ tipo: 'pica', dimension: '2', cantidad: '1' }), 'el');
  const [conDiferencial, setConDiferencial] = useEstado('conDiferencial', true);
  const [emplazamiento, setEmplazamiento] = useEstado<'general' | 'conductor'>('emplazamiento', 'general');
  const [conCT, setConCT] = useEstado('conCT', false);
  const [despeje, setDespeje] = useEstado<'hasta5s' | 'mas5s'>('despeje', 'hasta5s');
  const [verTabla, setVerTabla] = useEstado('verTabla', false);
  const { v, set } = useFormulario({ rho: '', terreno: '', IDn: '30', idct: '' });
  const { resultado, errores, errorGeneral, calcular } = useCalculo(esquemaPuestaTierra, calcularPuestaTierra);

  const ejecutar = () => {
    const IDn = num(v.IDn);
    calcular({
      resistividad: num(v.rho),
      electrodos: el.filas.map((f) => ({ tipo: f.tipo, dimension: num(f.dimension), cantidad: num(f.cantidad) })),
      ...(conDiferencial ? { IDn: IDn === undefined ? IDn : IDn / 1000, emplazamiento } : {}),
      ...(conCT ? { IdCT: num(v.idct), despejeCT: despeje } : {}),
    });
  };

  const r = resultado?.valores;
  return (
    <Pagina titulo="Puesta a tierra BT" normativa="ITC-BT-18 (tablas 3, 4 y 5; ap. 11) · ITC-BT-24 ap. 4.1.2 (esquema TT)">
      <Seccion titulo="Terreno">
        <Selector etiqueta="Tipo de terreno (estimación)" valor={v.terreno} onChange={(t) => { set('terreno')(t); if (t) set('rho')(t); }} opciones={OPC_TERRENO} />
        <CampoNumero etiqueta="Resistividad ρ" valor={v.rho} onChange={set('rho')} unidad="Ω·m" error={errores.resistividad} ayuda="Preferible medida in situ" />
        <div className="sm:col-span-2">
          <Boton variante="secundario" onClick={() => setVerTabla((x) => !x)}>{verTabla ? 'Ocultar' : 'Ver'} valores orientativos (tabla 3)</Boton>
          {verTabla && (
            <table className="mt-2 w-full text-sm">
              <tbody>
                {RESISTIVIDAD_ORIENTATIVA.datos.map((t) => (
                  <tr key={t.terreno} className="border-b border-slate-100 dark:border-slate-800">
                    <td className="py-1">{t.terreno}</td>
                    <td className="py-1 text-right tabular-nums">{t.min === t.max ? formatear(t.min) : `${formatear(t.min)} – ${formatear(t.max)}`} Ω·m</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Seccion>
      <Seccion titulo="Electrodos" acciones={<Boton variante="secundario" onClick={el.anadir}>Añadir electrodo</Boton>}>
        {el.filas.map((f, i) => (
          <FilaLista key={i} titulo={`Electrodo ${i + 1}`} {...(el.filas.length > 1 ? { onQuitar: () => el.quitar(i) } : {})}>
            <div className="sm:col-span-2">
              <Selector etiqueta="Tipo" valor={f.tipo} onChange={el.actualizar(i, 'tipo')} opciones={TIPOS_ELECTRODO.map((x) => ({ valor: x, texto: ETIQUETAS_ELECTRODO[x] }))} />
            </div>
            <CampoNumero etiqueta={f.tipo === 'placa' ? 'Perímetro P' : 'Longitud L'} valor={f.dimension} onChange={el.actualizar(i, 'dimension')} unidad="m" error={errores[`electrodos.${i}.dimension`]} />
            <CampoNumero etiqueta="Cantidad" valor={f.cantidad} onChange={el.actualizar(i, 'cantidad')} error={errores[`electrodos.${i}.cantidad`]} />
          </FilaLista>
        ))}
      </Seccion>
      <Seccion titulo="Comprobaciones">
        <div className="sm:col-span-2"><Casilla etiqueta="Esquema TT con interruptor diferencial" valor={conDiferencial} onChange={setConDiferencial} /></div>
        {conDiferencial && <>
          <CampoNumero etiqueta="Sensibilidad IΔn" valor={v.IDn} onChange={set('IDn')} unidad="mA" error={errores.IDn} />
          <Selector etiqueta="Emplazamiento" valor={emplazamiento} onChange={setEmplazamiento}
            opciones={[{ valor: 'general', texto: 'General — UL = 50 V' }, { valor: 'conductor', texto: 'Local conductor / húmedo — UL = 24 V' }]} />
        </>}
        <div className="sm:col-span-2"><Casilla etiqueta="Calcular separación con la tierra del CT" valor={conCT} onChange={setConCT} /></div>
        {conCT && <>
          <CampoNumero etiqueta="Intensidad de defecto en AT Id" valor={v.idct} onChange={set('idct')} unidad="A" error={errores.IdCT} ayuda="Dato de la distribuidora" />
          <Selector etiqueta="Despeje del defecto en AT" valor={despeje} onChange={setDespeje}
            opciones={[{ valor: 'hasta5s', texto: '≤ 5 s — U = 1 200 V' }, { valor: 'mas5s', texto: '> 5 s — U = 250 V' }]} />
        </>}
        <div className="sm:col-span-2"><Boton onClick={ejecutar}>Calcular puesta a tierra</Boton></div>
      </Seccion>
      <ErrorGeneral mensaje={errorGeneral} />
      {resultado && r && (
        <PanelResultado resultado={resultado} principales={[
          { etiqueta: 'Resistencia de tierra', valor: r.R, unidad: 'Ω', destacado: true },
          { etiqueta: 'Resistencia máxima admisible', valor: r.Rmax, unidad: 'Ω', destacado: true },
          { etiqueta: 'Separación al CT', valor: r.separacionCT, unidad: 'm' },
        ]} />
      )}
    </Pagina>
  );
}
