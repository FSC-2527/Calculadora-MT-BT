import { useNavigate } from 'react-router-dom';
import { calcularCortocircuitoBT, esquemaCortocircuitoBT } from '../../core/bt/cortocircuito/cortocircuito';
import type { Material } from '../../core/comun/tipos';
import { formatear } from '../../core/comun/formato';
import { aBase } from '../../core/comun/unidades';
import { Boton, CampoNumero, Seccion, Segmentado, Selector } from '../../components/Campos';
import { PanelResultado } from '../../components/PanelResultado';
import { ErrorGeneral } from '../../components/ErrorGeneral';
import { Pagina } from '../comun/Pagina';
import { num, useCalculo, useFormulario } from '../comun/useCalculo';
import { OPC_MATERIAL } from '../comun/opciones';
import { useEncadenado } from '../../store/encadenado';
import { Encadenado, txt } from '../comun/Encadenado';
import { useEstado } from '../comun/registro';

type TipoOrigen = 'red-trafo' | 'icc-conocida';
interface TramoForm { id: number; nombre: string; longitud: string; material: Material; seccion: string; retorno: string; paralelo: string; X: string }

let sig = 1;
const nuevoTramo = (): TramoForm => ({ id: sig++, nombre: '', longitud: '', material: 'Cu', seccion: '', retorno: '', paralelo: '1', X: '0,08' });

export default function PaginaCortocircuito() {
  const navegar = useNavigate();
  const enviar = useEncadenado((s) => s.enviarCortocircuito);
  const { transformador: tr, limpiar } = useEncadenado();
  const [tipo, setTipo] = useEstado<TipoOrigen>('tipo', 'red-trafo');
  const [tramos, setTramos] = useEstado<TramoForm[]>('tramos', [nuevoTramo()]);
  const { v, set } = useFormulario({
    Un: '400', SkQ: tr?.SkQ ? txt(tr.SkQ / 1e6, 2) : '500', SkQmin: '', Sr: tr ? txt(tr.S / 1000) : '630', ukr: tr ? txt(tr.ucc) : '4',
    Pkr: tr?.Pk ? txt(tr.Pk) : '6500', UrBT: tr ? txt(tr.U2) : '420', nTrafos: '1', Ik3: '', RX: '0,3', thetaE: '145',
  });
  const { resultado, errores, errorGeneral, calcular } = useCalculo(esquemaCortocircuitoBT, calcularCortocircuitoBT);
  const setTramo = (id: number, campo: keyof TramoForm, valor: string) =>
    setTramos((ts) => ts.map((t) => (t.id === id ? { ...t, [campo]: valor } : t)));

  const ejecutar = () => {
    const mva = (x: string) => { const n = num(x); return n === undefined || Number.isNaN(n) ? n : aBase('potenciaAparente', n, 'MVA'); };
    const kva = (x: string) => { const n = num(x); return n === undefined || Number.isNaN(n) ? n : aBase('potenciaAparente', n, 'kVA'); };
    const ka = (x: string) => { const n = num(x); return n === undefined || Number.isNaN(n) ? n : aBase('intensidad', n, 'kA'); };
    calcular({
      Un: num(v.Un),
      temperaturaFinal: num(v.thetaE),
      origen: tipo === 'red-trafo'
        ? { tipo, SkQmax: mva(v.SkQ), SkQmin: mva(v.SkQmin), Sr: kva(v.Sr), ukr: num(v.ukr), Pkr: num(v.Pkr), UrBT: num(v.UrBT), nTrafos: num(v.nTrafos) }
        : { tipo, Ik3: ka(v.Ik3), RX: num(v.RX) },
      tramos: tramos
        .filter((t) => t.longitud.trim() !== '' || t.seccion.trim() !== '')
        .map((t) => ({ nombre: t.nombre, longitud: num(t.longitud), material: t.material, seccion: num(t.seccion), seccionRetorno: num(t.retorno), conductoresParalelo: num(t.paralelo), reactancia: num(t.X) })),
    });
  };

  const r = resultado?.valores;
  const e = (k: string) => errores[k];
  return (
    <Pagina titulo="Cortocircuito en BT" normativa="UNE-EN 60909-0:2016 · ITC-BT-22 · Guía-BT Anexo 3">
      <Seccion titulo="Alimentación">
        {tr && <Encadenado titulo="Desde Transformador" origen={tr.origen} onQuitar={() => limpiar('transformador')} />}
        <Segmentado etiqueta="Definir el origen por" valor={tipo} onChange={setTipo}
          opciones={[{ valor: 'red-trafo', texto: 'Red MT + transformador' }, { valor: 'icc-conocida', texto: 'Icc conocida' }]} />
        <CampoNumero etiqueta="Tensión nominal BT Un" valor={v.Un} onChange={set('Un')} unidad="V" error={e('Un')} />
        {tipo === 'red-trafo' ? <>
          <CampoNumero etiqueta="Scc máxima de la red MT" valor={v.SkQ} onChange={set('SkQ')} unidad="MVA" error={e('origen.SkQmax')} ayuda="Dato de la distribuidora (Endesa)" />
          <CampoNumero etiqueta="Scc mínima de la red MT (opcional)" valor={v.SkQmin} onChange={set('SkQmin')} unidad="MVA" error={e('origen.SkQmin')} />
          <CampoNumero etiqueta="Potencia del transformador" valor={v.Sr} onChange={set('Sr')} unidad="kVA" error={e('origen.Sr')} />
          <CampoNumero etiqueta="Tensión de cortocircuito ucc" valor={v.ukr} onChange={set('ukr')} unidad="%" error={e('origen.ukr')} />
          <CampoNumero etiqueta="Pérdidas en carga Pcc" valor={v.Pkr} onChange={set('Pkr')} unidad="W" error={e('origen.Pkr')} />
          <CampoNumero etiqueta="Tensión secundaria en vacío" valor={v.UrBT} onChange={set('UrBT')} unidad="V" error={e('origen.UrBT')} ayuda="Habitual 420 V (B2)" />
          <CampoNumero etiqueta="Transformadores en paralelo" valor={v.nTrafos} onChange={set('nTrafos')} error={e('origen.nTrafos')} />
        </> : <>
          <CampoNumero etiqueta="Icc trifásica en el origen" valor={v.Ik3} onChange={set('Ik3')} unidad="kA" error={e('origen.Ik3')} ayuda="p. ej. la facilitada por la distribuidora en la CGP" />
          <CampoNumero etiqueta="Relación R/X aguas arriba" valor={v.RX} onChange={set('RX')} error={e('origen.RX')} />
        </>}
        <CampoNumero etiqueta="Temperatura final del conductor (Icc mín.)" valor={v.thetaE} onChange={set('thetaE')} unidad="°C" error={e('temperaturaFinal')} ayuda="145 °C ≡ R × 1,5 (TR 50480)" />
      </Seccion>

      <section className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Tramos de cable (aguas abajo)</h2>
          <Boton variante="secundario" onClick={() => setTramos((t) => [...t, nuevoTramo()])}>+ Añadir tramo</Boton>
        </div>
        {tramos.map((t, i) => (
          <fieldset key={t.id} className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200 p-3 sm:grid-cols-4 dark:border-slate-700">
            <legend className="px-1 text-sm font-medium">Tramo {i + 1}</legend>
            <div className="col-span-2 flex flex-col gap-1">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300" htmlFor={`n${t.id}`}>Nombre</label>
              <input id={`n${t.id}`} className="rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" value={t.nombre}
                placeholder="LGA, DI, circuito…" onChange={(ev) => setTramo(t.id, 'nombre', ev.target.value)} />
            </div>
            <CampoNumero etiqueta="Longitud" valor={t.longitud} onChange={(x) => setTramo(t.id, 'longitud', x)} unidad="m" error={e(`tramos.${i}.longitud`)} />
            <Selector etiqueta="Material" valor={t.material} onChange={(x) => setTramo(t.id, 'material', x)} opciones={OPC_MATERIAL} />
            <CampoNumero etiqueta="Sección fase" valor={t.seccion} onChange={(x) => setTramo(t.id, 'seccion', x)} unidad="mm²" error={e(`tramos.${i}.seccion`)} />
            <CampoNumero etiqueta="Sección neutro/PE" valor={t.retorno} onChange={(x) => setTramo(t.id, 'retorno', x)} unidad="mm²" ayuda="Vacío = fase" />
            <CampoNumero etiqueta="En paralelo" valor={t.paralelo} onChange={(x) => setTramo(t.id, 'paralelo', x)} error={e(`tramos.${i}.conductoresParalelo`)} />
            <CampoNumero etiqueta="X" valor={t.X} onChange={(x) => setTramo(t.id, 'X', x)} unidad="Ω/km" />
            {tramos.length > 1 && <div className="col-span-2 sm:col-span-4"><Boton variante="peligro" onClick={() => setTramos((ts) => ts.filter((x) => x.id !== t.id))}>Eliminar tramo</Boton></div>}
          </fieldset>
        ))}
        <div><Boton onClick={ejecutar}>Calcular cortocircuito</Boton></div>
      </section>

      <ErrorGeneral mensaje={errorGeneral} />
      {resultado && r && (
        <PanelResultado
          resultado={resultado}
          principales={[
            { etiqueta: 'Icc máx. en el punto final', valor: r.IkMax / 1000, unidad: 'kA', destacado: true, decimales: 2 },
            { etiqueta: 'Icc mín. en el punto final', valor: r.IkMin / 1000, unidad: 'kA', destacado: true, decimales: 3 },
            { etiqueta: 'Corriente de cresta ip', valor: r.ip / 1000, unidad: 'kA', destacado: true, decimales: 2 },
          ]}
          extra={
            <div className="overflow-x-auto text-sm">
              <table className="w-full text-right tabular-nums">
                <thead className="text-xs text-slate-500 dark:text-slate-400">
                  <tr><th className="text-left">Punto</th><th>I"k3 máx (kA)</th><th>ip (kA)</th><th>I"k2 mín (kA)</th><th>I"k1 mín (kA)</th></tr>
                </thead>
                <tbody>
                  {r.nodos.map((n, i) => (
                    <tr key={i} className="border-t border-slate-100 dark:border-slate-800">
                      <td className="text-left">{i === 0 ? 'Origen' : `Fin de ${n.nombre}`}</td>
                      <td>{formatear(n.Ik3max / 1000, 2)}</td><td>{formatear(n.ip / 1000, 2)}</td>
                      <td>{formatear(n.Ik2min / 1000, 3)}</td><td>{formatear(n.Ik1min / 1000, 3)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          }
          acciones={r.nodos.length >= 2 ? (
            <Boton variante="secundario" onClick={() => {
              const ini = r.nodos[r.nodos.length - 2]!;
              const fin = r.nodos[r.nodos.length - 1]!;
              enviar({ IkMax: ini.Ik3max, IkMin: Math.min(fin.Ik1min, fin.Ik2min), origen: `Cortocircuito: Icc máx. al inicio y mín. al final de «${fin.nombre}»` });
              navegar('/bt/protecciones');
            }}>Usar en Protecciones (último tramo) →</Boton>
          ) : undefined}
        />
      )}
    </Pagina>
  );
}
