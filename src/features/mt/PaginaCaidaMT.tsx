import { calcularCaidaMT, esquemaCaidaMT } from '../../core/mt/caida-perdidas/caida-perdidas';
import { Boton, CampoNumero, Casilla, Seccion, Segmentado, Selector } from '../../components/Campos';
import { PanelResultado } from '../../components/PanelResultado';
import { ErrorGeneral } from '../../components/ErrorGeneral';
import { Pagina } from '../comun/Pagina';
import { num, numU, useCalculo, useFormulario } from '../comun/useCalculo';
import { useEstado } from '../comun/registro';

type Composicion = '' | '30+7' | '6+1' | '26+7' | '54+7' | '45+7';

export default function PaginaCaidaMT() {
  const [modoX, setModoX] = useEstado<'dato' | 'geometria'>('modoX', 'dato');
  const [aerea, setAerea] = useEstado('aerea', false);
  const [matDesnudo, setMatDesnudo] = useEstado<'Cu' | 'Al' | 'aleacion'>('matDesnudo', 'Al');
  const [composicion, setComposicion] = useEstado<Composicion>('composicion', '30+7');
  const { v, set } = useFormulario({ U: '20', uU: 'kV', P: '', uP: 'kW', cos: '0,9', L: '', R: '', X: '', dmg: '', radio: '', lim: '', Sd: '' });
  const { resultado, errores, errorGeneral, calcular } = useCalculo(esquemaCaidaMT, calcularCaidaMT);

  const ejecutar = () => calcular({
    U: numU(v.U, 'tension', v.uU), P: numU(v.P, 'potenciaActiva', v.uP), cosPhi: num(v.cos), L: num(v.L), R: num(v.R),
    ...(modoX === 'dato' ? { X: num(v.X) } : { DMG: num(v.dmg), radio: (() => { const r = num(v.radio); return r === undefined ? r : r / 1000; })() }),
    limitePct: num(v.lim),
    ...(aerea ? { conductorDesnudo: { material: matDesnudo, seccion: num(v.Sd), composicion: matDesnudo === 'Cu' ? '' : composicion } } : {}),
  });

  const r = resultado?.valores;
  return (
    <Pagina titulo="Caída de tensión y pérdidas MT" normativa="Líneas trifásicas aéreas y subterráneas · ITC-LAT 07 ap. 4 (densidad de corriente, tabla 11)">
      <Seccion titulo="Carga">
        <CampoNumero etiqueta="Tensión de línea U" valor={v.U} onChange={set('U')} unidades={['kV', 'V']} unidadSel={v.uU} onUnidad={set('uU')} error={errores.U} />
        <CampoNumero etiqueta="Potencia activa P" valor={v.P} onChange={set('P')} unidades={['kW', 'MW', 'W']} unidadSel={v.uP} onUnidad={set('uP')} error={errores.P} />
        <CampoNumero etiqueta="cos φ" valor={v.cos} onChange={set('cos')} error={errores.cosPhi} />
        <CampoNumero etiqueta="Límite de caída (opcional)" valor={v.lim} onChange={set('lim')} unidad="%" error={errores.limitePct} ayuda="Criterio de la distribuidora o del proyecto" />
      </Seccion>
      <Seccion titulo="Línea">
        <CampoNumero etiqueta="Longitud L" valor={v.L} onChange={set('L')} unidad="km" error={errores.L} />
        <CampoNumero etiqueta="Resistencia R" valor={v.R} onChange={set('R')} unidad="Ω/km" error={errores.R} ayuda="A la temperatura de servicio (fabricante)" />
        <Segmentado etiqueta="Reactancia" valor={modoX} onChange={setModoX} opciones={[{ valor: 'dato', texto: 'Dato' }, { valor: 'geometria', texto: 'Por geometría' }]} />
        {modoX === 'dato'
          ? <CampoNumero etiqueta="Reactancia X" valor={v.X} onChange={set('X')} unidad="Ω/km" error={errores.X} />
          : <>
            <CampoNumero etiqueta="Distancia media geométrica DMG" valor={v.dmg} onChange={set('dmg')} unidad="m" error={errores.DMG ?? errores.X} ayuda="∛(d12·d23·d31)" />
            <CampoNumero etiqueta="Radio del conductor" valor={v.radio} onChange={set('radio')} unidad="mm" error={errores.radio} />
          </>}
        <div className="sm:col-span-2"><Casilla etiqueta="Línea aérea con conductor desnudo: comprobar densidad de corriente" valor={aerea} onChange={setAerea} /></div>
        {aerea && <>
          <Selector etiqueta="Material" valor={matDesnudo} onChange={setMatDesnudo}
            opciones={[{ valor: 'Al', texto: 'Aluminio / aluminio-acero' }, { valor: 'aleacion', texto: 'Aleación de aluminio' }, { valor: 'Cu', texto: 'Cobre' }]} />
          <CampoNumero etiqueta="Sección total" valor={v.Sd} onChange={set('Sd')} unidad="mm²" error={errores['conductorDesnudo.seccion']} ayuda="LA-56: 54,6 · LA-110: 116,2 · LA-180: 181,6" />
          {matDesnudo !== 'Cu' && <Selector etiqueta="Composición (con alma de acero)" valor={composicion} onChange={setComposicion}
            opciones={[{ valor: '', texto: 'Sin acero' }, { valor: '6+1', texto: '6+1 (× 0,937)' }, { valor: '26+7', texto: '26+7 (× 0,937)' }, { valor: '30+7', texto: '30+7 (× 0,916)' }, { valor: '45+7', texto: '45+7 (× 0,97)' }, { valor: '54+7', texto: '54+7 (× 0,95)' }]} />}
        </>}
        <div className="sm:col-span-2"><Boton onClick={ejecutar}>Calcular caída y pérdidas</Boton></div>
      </Seccion>
      <ErrorGeneral mensaje={errorGeneral} />
      {resultado && r && (
        <PanelResultado resultado={resultado} principales={[
          { etiqueta: 'Caída de tensión', valor: r.deltaUPct, unidad: '%', decimales: 3, destacado: true },
          { etiqueta: 'Pérdidas', valor: r.perdidas / 1000, unidad: 'kW', destacado: true },
          { etiqueta: 'ΔU', valor: r.deltaU, unidad: 'V' },
          { etiqueta: 'Pérdidas', valor: r.perdidasPct, unidad: '%', decimales: 3 },
          { etiqueta: 'Intensidad', valor: r.I, unidad: 'A' },
          { etiqueta: 'Reactancia', valor: r.X, unidad: 'Ω/km', decimales: 4 },
          { etiqueta: 'Intensidad admisible', valor: r.Iadm, unidad: 'A' },
        ]} />
      )}
    </Pagina>
  );
}
