import { calcularMecanico, esquemaMecanico, type SalidaMecanico } from '../../core/mt/lineas-aereas/mecanico';
import { CONDUCTORES_AEREOS, type Zona } from '../../data/normativa/mt/conductores-aereos';
import { formatear, parsearNumero } from '../../core/comun/formato';
import { Boton, Campo, CampoNumero, Casilla, Seccion, Selector } from '../../components/Campos';
import { PanelResultado } from '../../components/PanelResultado';
import { ErrorGeneral } from '../../components/ErrorGeneral';
import { Pagina } from '../comun/Pagina';
import { num, useCalculo, useFormulario } from '../comun/useCalculo';
import { useEstado } from '../comun/registro';

const OPC_CONDUCTOR = [
  ...Object.entries(CONDUCTORES_AEREOS.datos).map(([k, c]) => ({ valor: k, texto: `${c.nombre} (${c.designacion}) · ${formatear(c.S)} mm² · rotura ${formatear(c.rotura)} daN` })),
  { valor: 'personalizado', texto: 'Otro conductor (introducir datos)' },
];
const OPC_ZONA: { valor: Zona; texto: string }[] = [
  { valor: 'A', texto: 'Zona A — altitud < 500 m' },
  { valor: 'B', texto: 'Zona B — 500 a 1000 m' },
  { valor: 'C', texto: 'Zona C — > 1000 m' },
];

/** "80; 120; 100" → [80, 120, 100] (admite coma decimal; separadores ; espacio o salto de línea). */
function leerVanos(texto: string): number[] {
  return texto.split(/[;\s]+/).filter(Boolean).map(parsearNumero);
}

const celda = 'px-2 py-1 text-right tabular-nums';
const cab = 'px-2 py-1 text-right font-medium';

function Tablas({ r }: { r: SalidaMecanico }) {
  const varios = r.vanos.length > 1;
  return (
    <div className="flex flex-col gap-4">
      <div className="overflow-x-auto">
        <h3 className="mb-1 text-sm font-semibold text-slate-700 dark:text-slate-300">Hipótesis (vano de regulación {formatear(r.ar, 1)} m)</h3>
        <table className="w-full min-w-[36rem] text-sm">
          <thead className="border-b border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300">
            <tr><th className="px-2 py-1 text-left font-medium">Hipótesis</th><th className={cab}>p (daN/m)</th><th className={cab}>T<sub>h</sub> (daN)</th>
              <th className={cab}>Amarre (daN)</th><th className={cab}>% rotura</th><th className={cab}>CS</th><th className={cab}>Flecha (m)</th></tr>
          </thead>
          <tbody>
            {r.estados.map((e) => (
              <tr key={e.id} className={`border-b border-slate-100 dark:border-slate-800 ${r.limitante === e.nombre ? 'font-semibold' : ''}`}>
                <td className="px-2 py-1">{e.nombre}{r.limitante === e.nombre ? ' ★' : ''}</td>
                <td className={celda}>{formatear(e.p, 4)}</td><td className={celda}>{formatear(e.T, 1)}</td><td className={celda}>{formatear(e.Tapoyo, 1)}</td>
                <td className={celda}>{formatear(e.pct, 1)}</td><td className={celda}>{formatear(e.cs, 2)}</td><td className={celda}>{formatear(e.flecha, 2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">★ Hipótesis que fija la tensión de tendido.</p>
      </div>
      <div className="overflow-x-auto">
        <h3 className="mb-1 text-sm font-semibold text-slate-700 dark:text-slate-300">Tabla de tendido (sin sobrecarga)</h3>
        <table className="w-full text-sm">
          <thead className="border-b border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300">
            <tr><th className="px-2 py-1 text-left font-medium">θ (°C)</th><th className={cab}>T<sub>h</sub> (daN)</th>
              {r.vanos.map((a, i) => <th key={i} className={cab}>f {varios ? `${formatear(a)} m` : ''} (m)</th>)}</tr>
          </thead>
          <tbody>
            {r.tendido.map((f) => (
              <tr key={f.theta} className="border-b border-slate-100 dark:border-slate-800">
                <td className="px-2 py-1">{f.theta}</td><td className={celda}>{formatear(f.T, 1)}</td>
                {f.flechas.map((x, i) => <td key={i} className={celda}>{formatear(x, 2)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function PaginaLineasAereas() {
  const [conductor, setConductor] = useEstado('conductor', 'LA56');
  const [zona, setZona] = useEstado<Zona>('zona', 'A');
  const [conChs, setConChs] = useEstado('conChs', true);
  const [amort, setAmort] = useEstado('amortiguadores', false);
  const [especial, setEspecial] = useEstado('especial', false);
  const [hv, setHv] = useEstado('hieloViento', false);
  const { v, set } = useFormulario({
    vanos: '100', cs: '3', eds: '15', chs: '20', tFlecha: '', S: '', d: '', p: '', E: '', alfa: '', rotura: '',
  });
  const { resultado, errores, errorGeneral, calcular } = useCalculo(esquemaMecanico, calcularMecanico);
  const libre = conductor === 'personalizado';
  const errVanos = errores.vanos ?? Object.entries(errores).find(([k]) => k.startsWith('vanos'))?.[1];
  const errLibre = (k: string) => errores[`personalizado.${k}`] ?? (k === 'S' ? errores.personalizado : undefined);

  const ejecutar = () => {
    const alfa = num(v.alfa);
    calcular({
      conductor, zona, vanos: leerVanos(v.vanos), cs: num(v.cs), eds: num(v.eds), amortiguadores: amort, categoriaEspecial: especial, hieloViento: hv,
      ...(conChs ? { chs: num(v.chs) } : {}), ...(num(v.tFlecha) !== undefined ? { tFlecha: num(v.tFlecha) } : {}),
      ...(libre ? { personalizado: { S: num(v.S), d: num(v.d), p: num(v.p), E: num(v.E), alfa: alfa === undefined ? undefined : alfa * 1e-6, rotura: num(v.rotura) } } : {}),
    });
  };

  const r = resultado?.valores;
  return (
    <Pagina titulo="Líneas aéreas MT — cálculo mecánico de conductores" normativa="ITC-LAT 07 ap. 3 (RD 223/2008) · proyecto tipo e-distribución GdI AYZ10000">
      <Seccion titulo="Conductor">
        <div className="sm:col-span-2"><Selector etiqueta="Conductor" valor={conductor} onChange={setConductor} opciones={OPC_CONDUCTOR} /></div>
        {libre && <>
          <CampoNumero etiqueta="Sección total" valor={v.S} onChange={set('S')} unidad="mm²" error={errLibre('S')} />
          <CampoNumero etiqueta="Diámetro" valor={v.d} onChange={set('d')} unidad="mm" error={errLibre('d')} />
          <CampoNumero etiqueta="Peso propio" valor={v.p} onChange={set('p')} unidad="daN/m" error={errLibre('p')} />
          <CampoNumero etiqueta="Módulo de elasticidad" valor={v.E} onChange={set('E')} unidad="daN/mm²" error={errLibre('E')} />
          <CampoNumero etiqueta="Coeficiente de dilatación" valor={v.alfa} onChange={set('alfa')} unidad="·10⁻⁶ /°C" error={errLibre('alfa')} />
          <CampoNumero etiqueta="Carga de rotura" valor={v.rotura} onChange={set('rotura')} unidad="daN" error={errLibre('rotura')} />
        </>}
      </Seccion>
      <Seccion titulo="Trazado e hipótesis">
        <Selector etiqueta="Zona (ITC-LAT 07 ap. 3.1.3)" valor={zona} onChange={setZona} opciones={OPC_ZONA} />
        <div className="flex flex-col gap-1">
          <Campo etiqueta="Vanos del cantón (m)" valor={v.vanos} onChange={set('vanos')} placeholder="80; 120; 100" />
          {errVanos ? <p className="text-sm text-red-600 dark:text-red-400">{errVanos}</p>
            : <p className="text-xs text-slate-500 dark:text-slate-400">Separados por «;». Con varios vanos se usa el vano ideal de regulación.</p>}
        </div>
        <CampoNumero etiqueta="Coeficiente de seguridad a rotura" valor={v.cs} onChange={set('cs')} error={errores.cs} ayuda="ITC: ≥ 2,5 (cable) · e-distribución: 3" />
        <CampoNumero etiqueta="EDS a 15 °C" valor={v.eds} onChange={set('eds')} unidad="%" error={errores.eds} ayuda="ITC: ≤ 15 % sin amortiguadores, 22 % con ellos" />
        <Casilla etiqueta="Limitar CHS a −5 °C (criterio e-distribución)" valor={conChs} onChange={setConChs} />
        {conChs && <CampoNumero etiqueta="CHS a −5 °C" valor={v.chs} onChange={set('chs')} unidad="%" error={errores.chs} ayuda="e-distribución: 20 %" />}
        <Casilla etiqueta="Con amortiguadores" valor={amort} onChange={setAmort} />
        <Casilla etiqueta="Línea de categoría especial (viento 140 km/h, 85 °C)" valor={especial} onChange={setEspecial} />
        {zona !== 'A' && <Casilla etiqueta="Hipótesis de hielo + viento (60 km/h)" valor={hv} onChange={setHv} />}
        <CampoNumero etiqueta="Temperatura de flecha máxima" valor={v.tFlecha} onChange={set('tFlecha')} unidad="°C" error={errores.tFlecha}
          placeholder={especial ? '85' : '50'} ayuda="Vacío = mínimo de la ITC (50 °C; 85 °C en categoría especial)" />
        <div className="sm:col-span-2"><Boton onClick={ejecutar}>Calcular tendido</Boton></div>
      </Seccion>
      <ErrorGeneral mensaje={errorGeneral} />
      {resultado && r && (
        <PanelResultado resultado={resultado} extra={<Tablas r={r} />} principales={[
          { etiqueta: 'Tensión de tendido a 15 °C', valor: r.T15, unidad: 'daN', destacado: true, decimales: 0 },
          { etiqueta: 'EDS', valor: r.edsPct, unidad: '%', decimales: 1 },
          { etiqueta: 'Flecha máxima (vano de regulación)', valor: r.flechaMax, unidad: 'm', destacado: true, decimales: 2 },
          ...(r.vanos.length > 1 ? [{ etiqueta: 'Flecha máxima (vano mayor)', valor: r.flechaMaxVanoMayor, unidad: 'm', decimales: 2 }, { etiqueta: 'Vano de regulación', valor: r.ar, unidad: 'm', decimales: 1 }] : []),
          { etiqueta: 'Tracción máxima en el amarre', valor: r.TapoyoMax, unidad: 'daN', decimales: 0 },
          { etiqueta: 'Coeficiente de seguridad mínimo', valor: r.csMin, unidad: '', decimales: 2 },
        ]} />
      )}
    </Pagina>
  );
}
