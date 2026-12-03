import { calcularPorUnidad, esquemaPorUnidad } from '../../core/mt/por-unidad/por-unidad';
import { Boton, CampoNumero, Seccion, Selector } from '../../components/Campos';
import { PanelResultado } from '../../components/PanelResultado';
import { ErrorGeneral } from '../../components/ErrorGeneral';
import { Pagina } from '../comun/Pagina';
import { num, numU, useCalculo, useFormulario } from '../comun/useCalculo';
import { useEstado } from '../comun/registro';

type Modo = 'cambio-base' | 'ohm-a-pu' | 'pu-a-ohm';

export default function PaginaPorUnidad() {
  const [modo, setModo] = useEstado<Modo>('modo', 'cambio-base');
  const { v, set } = useFormulario({ Z: '', Zpu: '', SbV: '100', UbV: '20', Sb: '100', Ub: '20' });
  const { resultado, errores, errorGeneral, calcular } = useCalculo(esquemaPorUnidad, calcularPorUnidad);

  const ejecutar = () => {
    if (modo === 'cambio-base') calcular({ modo, Zpu: num(v.Zpu), SbV: numU(v.SbV, 'potenciaAparente', 'MVA'), UbV: numU(v.UbV, 'tension', 'kV'), SbN: numU(v.Sb, 'potenciaAparente', 'MVA'), UbN: numU(v.Ub, 'tension', 'kV') });
    else if (modo === 'ohm-a-pu') calcular({ modo, Z: num(v.Z), Sb: numU(v.Sb, 'potenciaAparente', 'MVA'), Ub: numU(v.Ub, 'tension', 'kV') });
    else calcular({ modo, Zpu: num(v.Zpu), Sb: numU(v.Sb, 'potenciaAparente', 'MVA'), Ub: numU(v.Ub, 'tension', 'kV') });
  };

  const r = resultado?.valores;
  return (
    <Pagina titulo="Sistema por unidad" normativa="Zb = Ub²/Sb · Zpu,n = Zpu,v·(Sb,n/Sb,v)·(Ub,v/Ub,n)²">
      <Seccion titulo="Conversión">
        <div className="sm:col-span-2">
          <Selector etiqueta="Operación" valor={modo} onChange={setModo}
            opciones={[{ valor: 'cambio-base', texto: 'Cambio de base (p.u. → p.u.)' }, { valor: 'ohm-a-pu', texto: 'Ohmios → por unidad' }, { valor: 'pu-a-ohm', texto: 'Por unidad → ohmios' }]} />
        </div>
        {modo === 'ohm-a-pu'
          ? <CampoNumero etiqueta="Impedancia Z" valor={v.Z} onChange={set('Z')} unidad="Ω" error={errores.Z} />
          : <CampoNumero etiqueta="Impedancia en p.u." valor={v.Zpu} onChange={set('Zpu')} unidad="p.u." error={errores.Zpu} ayuda="ucc = 6 % → 0,06 p.u." />}
        {modo === 'cambio-base' && <>
          <CampoNumero etiqueta="Potencia base de origen" valor={v.SbV} onChange={set('SbV')} unidad="MVA" error={errores.SbV} />
          <CampoNumero etiqueta="Tensión base de origen" valor={v.UbV} onChange={set('UbV')} unidad="kV" error={errores.UbV} />
        </>}
        <CampoNumero etiqueta={modo === 'cambio-base' ? 'Potencia base nueva' : 'Potencia base Sb'} valor={v.Sb} onChange={set('Sb')} unidad="MVA" error={errores.Sb ?? errores.SbN} />
        <CampoNumero etiqueta={modo === 'cambio-base' ? 'Tensión base nueva' : 'Tensión base Ub'} valor={v.Ub} onChange={set('Ub')} unidad="kV" error={errores.Ub ?? errores.UbN} />
        <div className="sm:col-span-2"><Boton onClick={ejecutar}>Convertir</Boton></div>
      </Seccion>
      <ErrorGeneral mensaje={errorGeneral} />
      {resultado && r && (
        <PanelResultado resultado={resultado} principales={[
          { etiqueta: 'Impedancia', valor: r.Zpu, unidad: 'p.u.', decimales: 5, destacado: true },
          { etiqueta: 'Impedancia', valor: r.Zohm, unidad: 'Ω', decimales: 5, destacado: true },
          { etiqueta: 'Impedancia base Zb', valor: r.Zb, unidad: 'Ω' },
          { etiqueta: 'Intensidad base Ib', valor: r.Ib, unidad: 'A' },
        ]} />
      )}
    </Pagina>
  );
}
