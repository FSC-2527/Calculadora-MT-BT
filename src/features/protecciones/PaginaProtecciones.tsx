import { calcularProtecciones, esquemaProtecciones, ETIQUETAS_DISPOSITIVO, TIPOS_DISPOSITIVO } from '../../core/bt/protecciones/protecciones';
import type { CurvaPIA, TipoDispositivo } from '../../data/normativa/bt/protecciones';
import type { Aislamiento, Material } from '../../core/comun/tipos';
import { aBase } from '../../core/comun/unidades';
import { formatear } from '../../core/comun/formato';
import { Boton, CampoNumero, Casilla, Seccion, Segmentado, Selector } from '../../components/Campos';
import { PanelResultado } from '../../components/PanelResultado';
import { ErrorGeneral } from '../../components/ErrorGeneral';
import { Pagina } from '../comun/Pagina';
import { num, useCalculo, useFormulario } from '../comun/useCalculo';
import { OPC_AISLAMIENTO, OPC_MATERIAL } from '../comun/opciones';
import { useEncadenado } from '../../store/encadenado';
import { useEstado } from '../comun/registro';

const txt = (x: number | undefined, d?: number) => (x === undefined ? '' : formatear(x, d).replace(/\./g, ''));

function Encadenado({ titulo, origen, onQuitar }: { titulo: string; origen: string; onQuitar: () => void }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-900 sm:col-span-2 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200">
      <span>🔗 <strong>{titulo}:</strong> {origen}</span>
      <button type="button" onClick={onQuitar} className="text-xs underline">Quitar</button>
    </div>
  );
}

export default function PaginaProtecciones() {
  const { cortocircuito: cc, seccion: sc, limpiar } = useEncadenado();
  const [tipo, setTipo] = useEstado<TipoDispositivo>('tipo', 'PIA');
  const [curva, setCurva] = useEstado<CurvaPIA>('curva', 'C');
  const [comprobarCable, setComprobarCable] = useEstado('comprobarCable', !!sc);
  const [material, setMaterial] = useEstado<Material>('material', sc?.material ?? 'Cu');
  const [aislamiento, setAislamiento] = useEstado<Aislamiento>('aislamiento', sc?.aislamiento ?? 'XLPE');
  const { v, set } = useFormulario({
    Ib: txt(sc?.Ib, 2), In: '', Ir: '', Iz: txt(sc?.Iz, 2), Im: '', PdC: '', IkMax: txt(cc ? cc.IkMax / 1000 : undefined, 3),
    IkMin: txt(cc?.IkMin, 0), S: txt(sc?.seccion), t: '', I2t: '',
  });
  const { resultado, errores, errorGeneral, calcular } = useCalculo(esquemaProtecciones, calcularProtecciones);

  const ejecutar = () => {
    const ka = (x: string) => { const n = num(x); return n === undefined || Number.isNaN(n) ? n : aBase('intensidad', n, 'kA'); };
    calcular({
      tipo, Ib: num(v.Ib), In: num(v.In), Iz: num(v.Iz),
      ...(tipo === 'PIA' ? { curva } : {}),
      ...(tipo === 'IA-industrial' ? { Ir: num(v.Ir), Im: num(v.Im) } : {}),
      poderCorte: ka(v.PdC), IkMax: ka(v.IkMax), IkMin: num(v.IkMin),
      ...(comprobarCable ? { cable: { material, aislamiento, seccion: num(v.S) } } : {}),
      tiempoDespeje: num(v.t), energiaPasante: num(v.I2t),
    });
  };

  const r = resultado?.valores;
  return (
    <Pagina titulo="Protecciones contra sobreintensidades" normativa="ITC-BT-22 · UNE-HD 60364-4-43 · UNE-EN 60898-1, 60947-2, 60269">
      <Seccion titulo="Dispositivo">
        {sc && <Encadenado titulo="Desde Sección" origen={sc.origen} onQuitar={() => limpiar('seccion')} />}
        {cc && <Encadenado titulo="Desde Cortocircuito" origen={cc.origen} onQuitar={() => limpiar('cortocircuito')} />}
        <div className="sm:col-span-2">
          <Selector etiqueta="Tipo de dispositivo" valor={tipo} onChange={setTipo} opciones={TIPOS_DISPOSITIVO.map((t) => ({ valor: t, texto: ETIQUETAS_DISPOSITIVO[t] }))} />
        </div>
        {tipo === 'PIA' && <Segmentado etiqueta="Curva" valor={curva} onChange={setCurva} opciones={[{ valor: 'B', texto: 'B' }, { valor: 'C', texto: 'C' }, { valor: 'D', texto: 'D' }]} />}
        <CampoNumero etiqueta="Intensidad asignada In" valor={v.In} onChange={set('In')} unidad="A" error={errores.In} />
        {tipo === 'IA-industrial' && <>
          <CampoNumero etiqueta="Regulación térmica Ir (opcional)" valor={v.Ir} onChange={set('Ir')} unidad="A" error={errores.Ir} />
          <CampoNumero etiqueta="Regulación magnética Im" valor={v.Im} onChange={set('Im')} unidad="A" error={errores.Im} />
        </>}
        <CampoNumero etiqueta="Poder de corte (Icn/Icu)" valor={v.PdC} onChange={set('PdC')} unidad="kA" error={errores.poderCorte} />
      </Seccion>
      <Seccion titulo="Circuito protegido">
        <CampoNumero etiqueta="Intensidad de diseño Ib" valor={v.Ib} onChange={set('Ib')} unidad="A" error={errores.Ib} />
        <CampoNumero etiqueta="Intensidad admisible del cable Iz" valor={v.Iz} onChange={set('Iz')} unidad="A" error={errores.Iz} />
        <CampoNumero etiqueta="Icc máxima en el punto de instalación" valor={v.IkMax} onChange={set('IkMax')} unidad="kA" error={errores.IkMax} />
        <CampoNumero etiqueta="Icc mínima al final de la línea" valor={v.IkMin} onChange={set('IkMin')} unidad="A" error={errores.IkMin} />
        <div className="sm:col-span-2"><Casilla etiqueta="Comprobar solicitación térmica del cable (I²t ≤ k²S²)" valor={comprobarCable} onChange={setComprobarCable} /></div>
        {comprobarCable && <>
          <Selector etiqueta="Material" valor={material} onChange={setMaterial} opciones={OPC_MATERIAL} />
          <Selector etiqueta="Aislamiento" valor={aislamiento} onChange={setAislamiento} opciones={OPC_AISLAMIENTO} />
          <CampoNumero etiqueta="Sección" valor={v.S} onChange={set('S')} unidad="mm²" error={errores['cable.seccion']} />
          <CampoNumero etiqueta="Tiempo de despeje con Icc mín. (opcional)" valor={v.t} onChange={set('t')} unidad="s" error={errores.tiempoDespeje} />
          <CampoNumero etiqueta="I²t pasante del dispositivo (opcional)" valor={v.I2t} onChange={set('I2t')} unidad="A²·s" error={errores.energiaPasante} ayuda="Dato del fabricante para la Icc máxima" />
        </>}
        <div className="sm:col-span-2"><Boton onClick={ejecutar}>Comprobar protección</Boton></div>
      </Seccion>
      <ErrorGeneral mensaje={errorGeneral} />
      {resultado && r && (
        <PanelResultado resultado={resultado} principales={[
          { etiqueta: 'I2 (conv. de funcionamiento)', valor: r.I2, unidad: 'A', destacado: true },
          { etiqueta: '1,45 · Iz', valor: 1.45 * (num(v.Iz) ?? 0), unidad: 'A', destacado: true },
          { etiqueta: 'Disparo asegurado Ia', valor: r.Idisparo, unidad: 'A', destacado: true },
          { etiqueta: 'Calibre mínimo ≥ Ib', valor: r.calibreSugerido, unidad: 'A' },
          { etiqueta: 't adm. cable (Icc mín.)', valor: r.tAdmIkMin, unidad: 's' },
          { etiqueta: 't adm. cable (Icc máx.)', valor: r.tAdmIkMax, unidad: 's' },
        ]} />
      )}
    </Pagina>
  );
}
