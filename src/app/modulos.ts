import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

export interface Modulo {
  ruta: string;
  titulo: string;
  descripcion: string;
  grupo: 'Baja tensión' | 'Media / Alta tensión';
  fase: number;
  componente?: LazyExoticComponent<ComponentType>;
}

export const MODULOS: Modulo[] = [
  { ruta: '/bt/magnitudes', titulo: 'Magnitudes básicas', descripcion: 'P, Q, S, I y cos φ en mono y trifásico', grupo: 'Baja tensión', fase: 1,
    componente: lazy(() => import('../features/magnitudes/PaginaMagnitudes')) },
  { ruta: '/bt/seccion', titulo: 'Sección de conductores', descripcion: 'Por intensidad admisible y caída de tensión', grupo: 'Baja tensión', fase: 1,
    componente: lazy(() => import('../features/seccion/PaginaSeccion')) },
  { ruta: '/bt/caida-tension', titulo: 'Caída de tensión', descripcion: 'R a temperatura de servicio y reactancia', grupo: 'Baja tensión', fase: 1,
    componente: lazy(() => import('../features/caida-tension/PaginaCaidaTension')) },
  { ruta: '/bt/cortocircuito', titulo: 'Cortocircuito BT', descripcion: 'Icc máx. y mín. según UNE-EN 60909', grupo: 'Baja tensión', fase: 1,
    componente: lazy(() => import('../features/cortocircuito/PaginaCortocircuito')) },
  { ruta: '/bt/protecciones', titulo: 'Protecciones', descripcion: 'Sobrecarga, poder de corte e Icc mínima', grupo: 'Baja tensión', fase: 1,
    componente: lazy(() => import('../features/protecciones/PaginaProtecciones')) },
  { ruta: '/bt/conductor-proteccion', titulo: 'Conductor de protección y neutro', descripcion: 'Sección mínima (ITC-BT-18/19)', grupo: 'Baja tensión', fase: 2,
    componente: lazy(() => import('../features/conductor-proteccion/PaginaConductorProteccion')) },
  { ruta: '/bt/prevision-cargas', titulo: 'Previsión de cargas', descripcion: 'ITC-BT-10: viviendas, locales, garajes', grupo: 'Baja tensión', fase: 2,
    componente: lazy(() => import('../features/prevision-cargas/PaginaPrevisionCargas')) },
  { ruta: '/bt/reactiva', titulo: 'Compensación de reactiva', descripcion: 'Batería de condensadores', grupo: 'Baja tensión', fase: 2,
    componente: lazy(() => import('../features/reactiva/PaginaReactiva')) },
  { ruta: '/bt/puesta-tierra', titulo: 'Puesta a tierra BT', descripcion: 'Picas, conductor enterrado, placas', grupo: 'Baja tensión', fase: 2,
    componente: lazy(() => import('../features/puesta-tierra/PaginaPuestaTierra')) },
  { ruta: '/bt/tubos', titulo: 'Tubos y canalizaciones', descripcion: 'Diámetro mínimo (ITC-BT-21)', grupo: 'Baja tensión', fase: 2,
    componente: lazy(() => import('../features/tubos/PaginaTubos')) },
  { ruta: '/mt/lineas-subterraneas', titulo: 'Líneas subterráneas MT', descripcion: 'Intensidad admisible (ITC-LAT 06)', grupo: 'Media / Alta tensión', fase: 3,
    componente: lazy(() => import('../features/mt/PaginaIntensidadMT')) },
  { ruta: '/mt/caida-perdidas', titulo: 'Caída de tensión y pérdidas MT', descripcion: 'Líneas aéreas y subterráneas', grupo: 'Media / Alta tensión', fase: 3,
    componente: lazy(() => import('../features/mt/PaginaCaidaMT')) },
  { ruta: '/mt/cortocircuito', titulo: 'Cortocircuito MT', descripcion: 'Icc trifásica y corriente de cresta', grupo: 'Media / Alta tensión', fase: 3,
    componente: lazy(() => import('../features/mt/PaginaCortocircuitoMT')) },
  { ruta: '/mt/solicitacion-termica', titulo: 'Solicitación térmica', descripcion: 'Conductor y pantalla', grupo: 'Media / Alta tensión', fase: 3,
    componente: lazy(() => import('../features/mt/PaginaSolicitacion')) },
  { ruta: '/mt/transformadores', titulo: 'Transformadores', descripcion: 'In, Icc, pérdidas y rendimiento', grupo: 'Media / Alta tensión', fase: 3,
    componente: lazy(() => import('../features/mt/PaginaTransformador')) },
  { ruta: '/mt/tierra-ct', titulo: 'Puesta a tierra de CT', descripcion: 'Método UNESA / ITC-RAT 13', grupo: 'Media / Alta tensión', fase: 3,
    componente: lazy(() => import('../features/mt/PaginaTierraCT')) },
  { ruta: '/mt/lineas-aereas', titulo: 'Líneas aéreas: cálculo mecánico', descripcion: 'Flechas y tensiones, cambio de condiciones', grupo: 'Media / Alta tensión', fase: 5,
    componente: lazy(() => import('../features/mt/PaginaLineasAereas')) },
  { ruta: '/mt/por-unidad', titulo: 'Sistema por unidad', descripcion: 'Cambio de bases', grupo: 'Media / Alta tensión', fase: 3,
    componente: lazy(() => import('../features/mt/PaginaPorUnidad')) },
];
