import { calcularCortocircuitoMT, esquemaCortocircuitoMT } from '../../core/mt/cortocircuito/cortocircuito-mt';
import { Boton, CampoNumero, Campo, Seccion } from '../../components/Campos';
import { PanelResultado } from '../../components/PanelResultado';
import { ErrorGeneral } from '../../components/ErrorGeneral';
import { Pagina } from '../comun/Pagina';
import { num, numU, useCalculo, useFormulario } from '../comun/useCalculo';
import { FilaLista, useLista } from '../comun/Lista';
import { useNavigate } from 'react-router-dom';
import { useEncadenado } from '../../store/encadenado';
import { formatear } from '../../core/comun/formato';

type Tramo = { nombre: string; L: string; R: string; X: string };

export default function PaginaCortocircuitoMT() {
  const navegar = useNavigate();
  const enviar = useEncadenado((s) => s.enviarCortocircuitoMT);
  const { v, set } = useFormulario({ Un: '20', uUn: 'kV', Scc: '500', uScc: 'MVA', rx: '0,1', c: '1,1', Icw: '', uIcw: 'kA' });
  const tr = useLista<Tramo>([], () => ({ nombre: '', L: '', R: '', X: '' }), 'tr');
  const { resultado, errores, errorGeneral, calcular } = useCalculo(esquemaCortocircuitoMT, calcularCortocircuitoMT);

  const ejecutar = () => calcular({
    Un: numU(v.Un, 'tension', v.uUn), SccRed: numU(v.Scc, 'potenciaAparente', v.uScc), RXRed: num(v.rx), c: num(v.c), Icw: numU(v.Icw, 'intensidad', v.uIcw),
    tramos: tr.filas.map((f) => ({ nombre: f.nombre, longitud: num(f.L), R: num(f.R), X: num(f.X) })),
  });

  const r = resultado?.valores;
  return (
    <Pagina titulo="Cortocircuito MT" normativa="UNE-EN 60909-0 (cortocircuito alejado de generadores) · factor c = 1,1">
      <Seccion titulo="Red aguas arriba">
        <CampoNumero etiqueta="Tensión nominal Un" valor={v.Un} onChange={set('Un')} unidades={['kV', 'V']} unidadSel={v.uUn} onUnidad={set('uUn')} error={errores.Un} />
        <CampoNumero etiqueta="Potencia de cortocircuito S″kQ" valor={v.Scc} onChange={set('Scc')} unidades={['MVA', 'kVA']} unidadSel={v.uScc} onUnidad={set('uScc')} error={errores.SccRed} ayuda="Dato de la distribuidora" />
        <CampoNumero etiqueta="Relación R/X de la red" valor={v.rx} onChange={set('rx')} error={errores.RXRed} ayuda="UNE-EN 60909: 0,1 si no se conoce" />
        <CampoNumero etiqueta="Factor de tensión c" valor={v.c} onChange={set('c')} error={errores.c} />
        <CampoNumero etiqueta="Icw de la aparamenta (opcional)" valor={v.Icw} onChange={set('Icw')} unidades={['kA', 'A']} unidadSel={v.uIcw} onUnidad={set('uIcw')} error={errores.Icw} ayuda="Endesa: 16 o 20 kA" />
      </Seccion>
      <Seccion titulo="Líneas hasta el punto de defecto" acciones={<Boton variante="secundario" onClick={tr.anadir}>Añadir tramo</Boton>}>
        {tr.filas.length === 0 && <p className="text-sm text-slate-500 dark:text-slate-400 sm:col-span-2">Sin tramos: cortocircuito en barras de la red.</p>}
        {tr.filas.map((f, i) => (
          <FilaLista key={i} titulo={`Tramo ${i + 1}`} onQuitar={() => tr.quitar(i)}>
            <Campo etiqueta="Nombre" valor={f.nombre} onChange={tr.actualizar(i, 'nombre')} placeholder="Línea…" />
            <CampoNumero etiqueta="Longitud" valor={f.L} onChange={tr.actualizar(i, 'L')} unidad="km" error={errores[`tramos.${i}.longitud`]} />
            <CampoNumero etiqueta="Resistencia R" valor={f.R} onChange={tr.actualizar(i, 'R')} unidad="Ω/km" error={errores[`tramos.${i}.R`]} />
            <CampoNumero etiqueta="Reactancia X" valor={f.X} onChange={tr.actualizar(i, 'X')} unidad="Ω/km" error={errores[`tramos.${i}.X`]} />
          </FilaLista>
        ))}
        <div className="sm:col-span-2"><Boton onClick={ejecutar}>Calcular cortocircuito</Boton></div>
      </Seccion>
      <ErrorGeneral mensaje={errorGeneral} />
      {resultado && r && (
        <PanelResultado resultado={resultado} principales={[
          { etiqueta: 'I″k3', valor: r.Ik3 / 1000, unidad: 'kA', destacado: true },
          { etiqueta: 'Corriente de cresta ip', valor: r.ip / 1000, unidad: 'kA', destacado: true },
          { etiqueta: 'I″k2', valor: r.Ik2 / 1000, unidad: 'kA' },
          { etiqueta: 'Factor κ', valor: r.kappa, unidad: '', decimales: 3 },
          { etiqueta: 'S″k en el punto', valor: r.Sk / 1e6, unidad: 'MVA' },
          { etiqueta: 'Zk = R + jX', valor: Math.hypot(r.R, r.X), unidad: 'Ω' },
        ]} acciones={<>
          {(['/mt/solicitacion-termica', '/mt/transformadores'] as const).map((ruta) => (
            <Boton key={ruta} variante="secundario" onClick={() => {
              const un = numU(v.Un, 'tension', v.uUn)!;
              enviar({ Ik3: r.Ik3, Sk: r.Sk, Un: un, origen: `Cortocircuito MT: I″k3 = ${formatear(r.Ik3 / 1000)} kA, S″k = ${formatear(r.Sk / 1e6)} MVA (${formatear(un / 1000)} kV)` });
              navegar(ruta);
            }}>{ruta === '/mt/transformadores' ? 'Usar en Transformador →' : 'Usar en Solicitación térmica →'}</Boton>
          ))}
        </>} />
      )}
    </Pagina>
  );
}
