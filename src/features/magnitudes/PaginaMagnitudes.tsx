import { calcularMagnitudes, esquemaMagnitudes } from '../../core/bt/magnitudes/magnitudes';
import { aBase } from '../../core/comun/unidades';
import type { Sistema } from '../../core/comun/tipos';
import { Boton, CampoNumero, Seccion, Segmentado } from '../../components/Campos';
import { PanelResultado } from '../../components/PanelResultado';
import { ErrorGeneral } from '../../components/ErrorGeneral';
import { Pagina } from '../comun/Pagina';
import { num, useCalculo, useFormulario } from '../comun/useCalculo';
import { useEstado } from '../comun/registro';

const conv = (m: Parameters<typeof aBase>[0], v: number | undefined, u: string) =>
  v === undefined || Number.isNaN(v) ? v : aBase(m, v, u as never);

export default function PaginaMagnitudes() {
  const [sistema, setSistema] = useEstado<Sistema>('sistema', 'trifasico');
  const [caracter, setCaracter] = useEstado<'inductivo' | 'capacitivo'>('caracter', 'inductivo');
  const { v, set, setValores } = useFormulario({ U: '400', P: '', Q: '', S: '', I: '', cos: '', uP: 'kW', uQ: 'kvar', uS: 'kVA', uU: 'V' });
  const { resultado, errores, errorGeneral, calcular } = useCalculo(esquemaMagnitudes, calcularMagnitudes);

  const ejecutar = () => calcular({
    sistema, caracter,
    U: conv('tension', num(v.U), v.uU),
    P: conv('potenciaActiva', num(v.P), v.uP),
    Q: conv('potenciaReactiva', num(v.Q), v.uQ),
    S: conv('potenciaAparente', num(v.S), v.uS),
    I: num(v.I),
    cosPhi: num(v.cos),
  });

  const r = resultado?.valores;
  return (
    <Pagina titulo="Magnitudes básicas" normativa="Relaciones entre potencias, intensidad y factor de potencia en corriente alterna">
      <Seccion titulo="Datos">
        <Segmentado etiqueta="Sistema" valor={sistema} onChange={(s) => { setSistema(s); setValores((x) => ({ ...x, U: s === 'trifasico' ? '400' : '230' })); }}
          opciones={[{ valor: 'trifasico', texto: 'Trifásico' }, { valor: 'monofasico', texto: 'Monofásico' }]} />
        <CampoNumero etiqueta={sistema === 'trifasico' ? 'Tensión de línea U' : 'Tensión fase-neutro U'} valor={v.U} onChange={set('U')}
          unidades={['V', 'kV']} unidadSel={v.uU} onUnidad={set('uU')} error={errores.U} />
        <p className="text-sm text-slate-600 sm:col-span-2 dark:text-slate-400">Rellene <strong>dos</strong> de las siguientes magnitudes y deje vacías las demás:</p>
        <CampoNumero etiqueta="Potencia activa P" valor={v.P} onChange={set('P')} unidades={['W', 'kW', 'MW']} unidadSel={v.uP} onUnidad={set('uP')} error={errores.P} />
        <CampoNumero etiqueta="Potencia reactiva Q" valor={v.Q} onChange={set('Q')} unidades={['var', 'kvar', 'Mvar']} unidadSel={v.uQ} onUnidad={set('uQ')} error={errores.Q} />
        <CampoNumero etiqueta="Potencia aparente S" valor={v.S} onChange={set('S')} unidades={['VA', 'kVA', 'MVA']} unidadSel={v.uS} onUnidad={set('uS')} error={errores.S} />
        <CampoNumero etiqueta="Intensidad I" valor={v.I} onChange={set('I')} unidad="A" error={errores.I} />
        <CampoNumero etiqueta="Factor de potencia cos φ" valor={v.cos} onChange={set('cos')} error={errores.cosPhi} />
        <Segmentado etiqueta="Carácter de la carga" valor={caracter} onChange={setCaracter}
          opciones={[{ valor: 'inductivo', texto: 'Inductiva' }, { valor: 'capacitivo', texto: 'Capacitiva' }]} />
        <div className="flex gap-2 sm:col-span-2">
          <Boton onClick={ejecutar}>Calcular</Boton>
          <Boton variante="secundario" onClick={() => setValores((x) => ({ ...x, P: '', Q: '', S: '', I: '', cos: '' }))}>Limpiar</Boton>
        </div>
      </Seccion>
      <ErrorGeneral mensaje={errorGeneral} />
      {resultado && r && (
        <PanelResultado resultado={resultado} principales={[
          { etiqueta: 'Potencia activa P', valor: r.P / 1000, unidad: 'kW', destacado: true },
          { etiqueta: 'Potencia reactiva Q', valor: r.Q / 1000, unidad: 'kvar', destacado: true },
          { etiqueta: 'Potencia aparente S', valor: r.S / 1000, unidad: 'kVA', destacado: true },
          { etiqueta: 'Intensidad I', valor: r.I, unidad: 'A', destacado: true },
          { etiqueta: 'cos φ', valor: r.cosPhi, unidad: '', decimales: 4 },
          { etiqueta: 'tan φ', valor: r.tanPhi, unidad: '', decimales: 4 },
          { etiqueta: 'Ángulo φ', valor: r.phiGrados, unidad: '°', decimales: 2 },
        ]} />
      )}
    </Pagina>
  );
}
