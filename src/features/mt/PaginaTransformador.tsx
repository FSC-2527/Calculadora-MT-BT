import { calcularTransformador, esquemaTransformador } from '../../core/mt/transformadores/transformadores';
import { Boton, CampoNumero, Seccion } from '../../components/Campos';
import { PanelResultado } from '../../components/PanelResultado';
import { ErrorGeneral } from '../../components/ErrorGeneral';
import { Pagina } from '../comun/Pagina';
import { num, numU, useCalculo, useFormulario } from '../comun/useCalculo';
import { useNavigate } from 'react-router-dom';
import { useEncadenado } from '../../store/encadenado';
import { Encadenado, txt } from '../comun/Encadenado';
import { formatear } from '../../core/comun/formato';

export default function PaginaTransformador() {
  const navegar = useNavigate();
  const { cortocircuitoMT: ccMT, limpiar, enviarTransformador } = useEncadenado();
  const { v, set } = useFormulario({ S: '630', uS: 'kVA', U1: ccMT ? txt(ccMT.Un / 1000) : '20', uU1: 'kV', U2: '420', uU2: 'V', ucc: '4', P0: '', Pk: '', C: '100', cos: '0,9', Scc: txt(ccMT ? ccMT.Sk / 1e6 : undefined, 2), uScc: 'MVA' });
  const { resultado, errores, errorGeneral, calcular } = useCalculo(esquemaTransformador, calcularTransformador);

  const ejecutar = () => {
    const C = num(v.C);
    calcular({
      S: numU(v.S, 'potenciaAparente', v.uS), U1: numU(v.U1, 'tension', v.uU1), U2: numU(v.U2, 'tension', v.uU2), ucc: num(v.ucc),
      P0: num(v.P0), Pk: num(v.Pk), C: C === undefined || Number.isNaN(C) ? C : C / 100, cosPhi: num(v.cos), SccRed: numU(v.Scc, 'potenciaAparente', v.uScc),
    });
  };

  const r = resultado?.valores;
  return (
    <Pagina titulo="Transformadores" normativa="UNE-EN 60076-1 · UNE-EN 60909-0 · pérdidas según protocolo o Reglamento (UE) 548/2014">
      <Seccion titulo="Datos de placa">
        {ccMT && <Encadenado titulo="Desde Cortocircuito MT" origen={ccMT.origen} onQuitar={() => limpiar('cortocircuitoMT')} />}
        <CampoNumero etiqueta="Potencia asignada S" valor={v.S} onChange={set('S')} unidades={['kVA', 'MVA']} unidadSel={v.uS} onUnidad={set('uS')} error={errores.S} />
        <CampoNumero etiqueta="Tensión de cortocircuito ucc" valor={v.ucc} onChange={set('ucc')} unidad="%" error={errores.ucc} />
        <CampoNumero etiqueta="Tensión primaria U1" valor={v.U1} onChange={set('U1')} unidades={['kV', 'V']} unidadSel={v.uU1} onUnidad={set('uU1')} error={errores.U1} />
        <CampoNumero etiqueta="Tensión secundaria U2" valor={v.U2} onChange={set('U2')} unidades={['V', 'kV']} unidadSel={v.uU2} onUnidad={set('uU2')} error={errores.U2} ayuda="En vacío: 420 V habitual (B2)" />
        <CampoNumero etiqueta="Pérdidas en vacío P0" valor={v.P0} onChange={set('P0')} unidad="W" error={errores.P0} />
        <CampoNumero etiqueta="Pérdidas en carga Pk" valor={v.Pk} onChange={set('Pk')} unidad="W" error={errores.Pk} />
      </Seccion>
      <Seccion titulo="Servicio">
        <CampoNumero etiqueta="Índice de carga" valor={v.C} onChange={set('C')} unidad="%" error={errores.C} />
        <CampoNumero etiqueta="cos φ de la carga" valor={v.cos} onChange={set('cos')} error={errores.cosPhi} />
        <CampoNumero etiqueta="S″k de la red MT (opcional)" valor={v.Scc} onChange={set('Scc')} unidades={['MVA', 'kVA']} unidadSel={v.uScc} onUnidad={set('uScc')} error={errores.SccRed} ayuda="Vacío: red de potencia infinita" />
        <div className="sm:col-span-2"><Boton onClick={ejecutar}>Calcular transformador</Boton></div>
      </Seccion>
      <ErrorGeneral mensaje={errorGeneral} />
      {resultado && r && (
        <PanelResultado resultado={resultado} principales={[
          { etiqueta: 'I1n', valor: r.I1n, unidad: 'A', destacado: true },
          { etiqueta: 'I2n', valor: r.I2n, unidad: 'A', destacado: true },
          { etiqueta: 'Icc en bornes BT', valor: r.Icc2 / 1000, unidad: 'kA', destacado: true },
          { etiqueta: 'Rendimiento', valor: r.rendimiento, unidad: '%', decimales: 3 },
          { etiqueta: 'Pérdidas totales', valor: r.perdidas, unidad: 'W' },
          { etiqueta: 'Caída de tensión', valor: r.caidaPct, unidad: '%', decimales: 3 },
          { etiqueta: 'Carga de rendimiento máximo', valor: r.Cmax !== undefined ? r.Cmax * 100 : undefined, unidad: '%' },
        ]} acciones={
          <Boton variante="secundario" onClick={() => {
            const S = numU(v.S, 'potenciaAparente', v.uS)!, U2 = numU(v.U2, 'tension', v.uU2)!, Pk = num(v.Pk), SkQ = numU(v.Scc, 'potenciaAparente', v.uScc);
            enviarTransformador({ S, ucc: num(v.ucc)!, U2, ...(Pk ? { Pk } : {}), ...(SkQ ? { SkQ } : {}),
              origen: `Transformador ${formatear(S / 1000)} kVA, ucc ${v.ucc} %, ${formatear(U2)} V${SkQ ? `, red ${formatear(SkQ / 1e6)} MVA` : ''}` });
            navegar('/bt/cortocircuito');
          }}>Usar en Cortocircuito BT →</Boton>
        } />
      )}
    </Pagina>
  );
}
