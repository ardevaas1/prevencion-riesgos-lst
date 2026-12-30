// ============================================
// PREVENCIÓN DE RIESGOS — Constructora LST
// ============================================

const SHEETS_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';
const DRIVE_UP    = 'https://www.googleapis.com/upload/drive/v3';

// ── Catálogos ────────────────────────────────────────────────
const TEMAS_CHARLA = [
  'Orden y limpieza', 'Trabajo en altura', 'Uso correcto de EPP',
  'Manejo de herramientas y equipos', 'Riesgo eléctrico', 'Espacios confinados',
  'Izaje de cargas', 'Excavaciones y zanjas', 'Manejo manual de materiales',
  'Extintores y emergencias', 'Señalización y demarcación', 'Vehículos y maquinaria', 'Otro'
];
// Frecuencia esperada de cada actividad del Programa Personalizado — define
// cuántas veces al mes debería marcarse (ver ocurrenciasEsperadas).
const PROGRAMA_FRECUENCIAS = ['Diaria', 'Semanal', 'Quincenal', 'Mensual'];
// Charlas ya escritas por el cliente (formato oficial "CHARLA DE SEGURIDAD",
// distinto del genérico charla_5min.pdf usado en "Escribir desde cero") —
// empaquetadas como archivos del proyecto en vez de subirse desde la app:
// el cliente decidió mandarlas directamente y que esta lista se actualice
// acá cada vez, en vez de dejar que cualquiera suba charlas nuevas desde el
// celular. Para agregar una nueva: copiar el PDF a plantillas/charlas/ y
// agregar su fila acá (y a la lista de cacheo de sw.js).
const CHARLAS_BIBLIOTECA = [
  { codigo: 'SGSST-RG-001', nombre: 'Maquinaria Pesada', archivo: 'plantillas/charlas/SGSST-RG-001_Maquinaria_Pesada.pdf' },
  { codigo: 'SGSST-RG-002', nombre: 'Pausas Activas', archivo: 'plantillas/charlas/SGSST-RG-002_Pausas_Activas.pdf' },
  { codigo: 'SGSST-RG-003', nombre: 'Trabajo en Equipo', archivo: 'plantillas/charlas/SGSST-RG-003_Trabajo_en_Equipo.pdf' },
  { codigo: 'SGSST-RG-004', nombre: 'Actos Inseguros', archivo: 'plantillas/charlas/SGSST-RG-004_Actos_Inseguros.pdf' },
  { codigo: 'SGSST-RG-005', nombre: 'Alcohol y Drogas', archivo: 'plantillas/charlas/SGSST-RG-005_Alcohol_y_Drogas.pdf' },
  { codigo: 'SGSST-RG-006', nombre: 'Uso de los EPP', archivo: 'plantillas/charlas/SGSST-RG-006_Uso_de_los_EPP.pdf' },
  { codigo: 'SGSST-RG-007', nombre: 'Herramientas y Partes en Movimiento', archivo: 'plantillas/charlas/SGSST-RG-007_Herramientas_y_Partes_en_Movimiento.pdf' },
  { codigo: 'SGSST-RG-008', nombre: 'Manejo Manual de Carga', archivo: 'plantillas/charlas/SGSST-RG-008_Manejo_Manual_de_Carga.pdf' },
  { codigo: 'SGSST-RG-009', nombre: 'Protección Respiratoria', archivo: 'plantillas/charlas/SGSST-RG-009_Proteccion_Respiratoria.pdf' },
  { codigo: 'SGSST-RG-010', nombre: 'Radiación UV', archivo: 'plantillas/charlas/SGSST-RG-010_Radiacion_UV.pdf' },
  { codigo: 'SGSST-RG-011', nombre: 'Ruido', archivo: 'plantillas/charlas/SGSST-RG-011_Ruido.pdf' },
  { codigo: 'SGSST-RG-012', nombre: 'Sílice', archivo: 'plantillas/charlas/SGSST-RG-012_Silice.pdf' },
  { codigo: 'SGSST-RG-013', nombre: 'Accidente de Trayecto', archivo: 'plantillas/charlas/SGSST-RG-013_Accidente_de_Trayecto.pdf' },
  { codigo: 'SGSST-RG-014', nombre: 'Arnés de Seguridad', archivo: 'plantillas/charlas/SGSST-RG-014_Arnes_de_Seguridad.pdf' },
  { codigo: 'SGSST-RG-015', nombre: 'Calzado de Seguridad', archivo: 'plantillas/charlas/SGSST-RG-015_Calzado_de_Seguridad.pdf' },
  { codigo: 'SGSST-RG-016', nombre: 'Extintor', archivo: 'plantillas/charlas/SGSST-RG-016_Extintor.pdf' },
  { codigo: 'SGSST-RG-017', nombre: 'Incidente', archivo: 'plantillas/charlas/SGSST-RG-017_Incidente.pdf' },
  { codigo: 'SGSST-RG-018', nombre: 'Orden y Aseo', archivo: 'plantillas/charlas/SGSST-RG-018_Orden_y_Aseo.pdf' },
  { codigo: 'SGSST-RG-019', nombre: 'Músculos de Espalda y Huesos', archivo: 'plantillas/charlas/SGSST-RG-019_Musculos_de_Espalda_y_Huesos.pdf' },
  { codigo: 'SGSST-RG-020', nombre: 'Prevención de Caídas', archivo: 'plantillas/charlas/SGSST-RG-020_Prevencion_de_Caidas.pdf' },
];
// Formatos/programas personalizados de LST (formularios en blanco: pautas de
// inspección, autorizaciones, registro de asistencia, etc.) que el cliente
// quiere disponibles para que cualquier subcontratista los pueda descargar
// — mismo patrón que CHARLAS_BIBLIOTECA: catálogo estático empaquetado en el
// repo (plantillas/programas/), sin pasar por Sheets/Drive. Para agregar uno
// nuevo: copiar el PDF a esa carpeta, agregar su fila acá y a la lista de
// cacheo de sw.js.
// "tipo" liga cada formato a su motor de llenado digital (ver
// formatoDeActividad/abrirLlenarFormatoPrograma):
//  - 'checklist_generico': tabla fija de ítems SI/NO/N/A + firmas — un solo
//    motor (generarPdfChecklistGenerico + CHECKLIST_GENERICO_CONFIG) sirve
//    para los 4 formatos que comparten esa estructura.
//  - 'cubierto_charla'/'cubierto_hcr': el documento real ya lo generan los
//    módulos Charlas ("Escribir desde cero") y HCR — no se duplica un motor
//    nuevo, "hacer" esta actividad manda directo a esos módulos.
//  - sin tipo (o tipo aún no implementado): la actividad sigue con el
//    marcado manual de días de siempre (checkbox simple, sin PDF).
const PROGRAMAS_PERSONALIZADOS = [
  { codigo: 'SGSST-PER-001', nombre: 'Inspección - Observación', archivo: 'plantillas/programas/SGSST-PER-001_Inspeccion_Observacion.pdf', tipo: 'inspeccion_observacion' },
  { codigo: 'SGSST-PER-002', nombre: 'Check List Orden y Aseo', archivo: 'plantillas/programas/SGSST-PER-002_Check_List_Orden_y_Aseo.pdf', tipo: 'checklist_mensual' },
  { codigo: 'SGSST-PER-003', nombre: 'Observación de Conducta', archivo: 'plantillas/programas/SGSST-PER-003_Observacion_de_Conducta.pdf', tipo: 'observacion_conducta' },
  { codigo: 'SGSST-PER-004', nombre: 'Inspección de Seguridad — Andamios', archivo: 'plantillas/programas/SGSST-PER-004_Inspeccion_Seguridad_Andamios.pdf', tipo: 'checklist_generico' },
  { codigo: 'SGSST-PER-005', nombre: 'Inspección de EPP', archivo: 'plantillas/programas/SGSST-PER-005_Inspeccion_de_EPP.pdf', tipo: 'inspeccion_epp' },
  { codigo: 'SGSST-PER-006', nombre: 'Autorización de Trabajos en Altura', archivo: 'plantillas/programas/SGSST-PER-006_Autorizacion_Trabajos_en_Altura.pdf', tipo: 'autorizacion_altura' },
  { codigo: 'SGSST-PER-007', nombre: 'Inspección de Elementos de Izaje', archivo: 'plantillas/programas/SGSST-PER-007_Inspeccion_Elementos_de_Izaje.pdf', tipo: 'checklist_generico' },
  { codigo: 'SGSST-PER-008', nombre: 'Inspección de Seguridad — Excavación', archivo: 'plantillas/programas/SGSST-PER-008_Inspeccion_Seguridad_Excavacion.pdf', tipo: 'checklist_generico' },
  { codigo: 'SGSST-PER-009', nombre: 'Inspección de Seguridad — Esmeril Angular', archivo: 'plantillas/programas/SGSST-PER-009_Inspeccion_Seguridad_Esmeril_Angular.pdf', tipo: 'checklist_generico' },
  { codigo: 'SGSST-PER-010', nombre: 'Charla de Seguridad', archivo: 'plantillas/programas/SGSST-PER-010_Charla_de_Seguridad.pdf', tipo: 'cubierto_charla' },
  { codigo: 'SGSST-PER-011', nombre: 'Hoja de Control de Riesgos (HCR)', archivo: 'plantillas/programas/SGSST-PER-011_Hoja_de_Control_de_Riesgos_HCR.pdf', tipo: 'cubierto_hcr' },
];

// Coordenadas medidas directamente sobre cada PDF real (pypdfium2, puntos
// PDF con origen abajo-izquierda — mismo sistema que pdf-lib, se usan tal
// cual sin conversión). Motor compartido: generarPdfChecklistGenerico.
const CHECKLIST_GENERICO_CONFIG = {
  'SGSST-PER-004': {
    campos: [
      { key: 'empresa', label: 'Empresa', x: 95, y: 619, w: 250 },
      { key: 'obra', label: 'Obra', x: 385, y: 619, w: 185 },
      { key: 'representante', label: 'Representante en la obra', x: 168, y: 602, w: 175 },
      { key: 'cargoRepresentante', label: 'Cargo', x: 390, y: 602, w: 180 },
      { key: 'etapaObra', label: 'Etapa de la obra', x: 133, y: 585, w: 210 },
      { key: 'fechaInspeccion', label: 'Fecha de inspección', x: 457, y: 585, w: 110, tipo: 'fecha' },
      { key: 'manzanaTorre', label: 'Manzana o torre', x: 136, y: 570, w: 208 },
      { key: 'nVivienda', label: 'N° Vivienda', x: 413, y: 570, w: 155 },
    ],
    tabla: {
      xItem: 46, xSI: 224, xNO: 251, xNA: 279, xObs: 298, xResp: 460, xFecha: 526, xFin: 576.6, xIni: 42.4,
      filas: [
        { y0: 415.1, y1: 395.1, texto: 'La base de apoyo se encuentra nivelada y sobre un apoyo firme (tablón, solera)' },
        { y0: 395.1, y1: 375.9, texto: 'La estructura se encuentra aplomada y alineada.' },
        { y0: 375.9, y1: 356.5, texto: 'Posee todas las piezas indicadas por el proveedor o fabricante.' },
        { y0: 356.5, y1: 337.3, texto: 'Las plataformas de trabajo son de 70 cm. como mínimo y antideslizantes' },
        { y0: 337.3, y1: 318.1, texto: 'Las plataformas poseen baranda superior e intermedia y rodapiés.' },
        { y0: 318.1, y1: 289.9, texto: 'El andamio se encuentra amarrado a la estructura en la forma y condiciones dadas por el proveedor.' },
        { y0: 289.9, y1: 270.7, texto: 'Las plataformas están ordenadas, sin sobrepeso y limpias.' },
        { y0: 270.7, y1: 251.5, texto: 'Los trabajadores acceden al andamio por un sistema específico o por el edificio.' },
        { y0: 251.5, y1: 232.2, texto: 'Se encuentra libre de extensiones eléctricas' },
        { y0: 232.2, y1: 204.2, texto: 'Los trabajadores utilizan casco, zapatos de seguridad, guantes y arnés de seguridad.' },
        { y0: 204.2, y1: 185.1, texto: 'Se conoce la resistencia del andamio.' },
        { y0: 185.1, y1: 165.9, texto: 'Diagonales completas (crucetas)' },
      ],
    },
    firmas: [
      { key: 'realiza', label: 'Profesional que realiza la evaluación', xNombre: 195, yNombre: 124, xCargo: 76, yCargo: 109, xProfesion: 127, yProfesion: 96, xFirma: 48, yFirma: 60, wFirma: 260, hFirma: 42 },
      { key: 'revisa', label: 'Profesional que revisa la evaluación', xNombre: 495, yNombre: 125, xCargo: 376, yCargo: 109, xFecha: 375, yFecha: 96, xFirma: 348, yFirma: 60, wFirma: 220, hFirma: 42 },
    ],
  },
  'SGSST-PER-007': {
    campos: [
      { key: 'obra', label: 'Obra', x: 70, y: 683, w: 200 },
      { key: 'ubicacion', label: 'Ubicación', x: 92, y: 669, w: 175 },
      { key: 'sector', label: 'Sector', x: 316, y: 669, w: 200 },
      { key: 'empresa', label: 'Empresa', x: 86, y: 653, w: 350 },
    ],
    // Sin columnas Responsable/Fecha por ítem (a diferencia de 004/008/009)
    // — el motor las omite solo con no traer xResp/xFecha acá.
    tabla: {
      xItem: 80, xSI: 361.8, xNO: 383.5, xNA: 410, xObs: 428, xFin: 567,
      filas: [
        { y0: 623.5, y1: 596.2, seccion: '1. Estrobos', texto: 'El estrobo es adecuado para la carga a soportar (Según fabricante)' },
        { y0: 596.2, y1: 582.3, texto: 'Los estrobos presentan picaduras en hebras.' },
        { y0: 582.3, y1: 568.3, texto: 'Tienen dispositivos de acoplamiento sueltos.' },
        { y0: 568.3, y1: 554.3, texto: 'Se han inspeccionado prensas. Están bien sujetas.' },
        { y0: 554.3, y1: 540.5, texto: 'No tienen partes destorcidas' },
        { y0: 540.5, y1: 526.5, texto: 'Los estrobos dados de baja son destruidos.' },
        { y0: 499.1, y1: 471.9, seccion: '2. Eslingas (si la respuesta es negativa, retire la eslinga y reemplace)', texto: 'No contiene sustancias abrasivas que lo puedan dañar (solventes, pinturas, aceites, etc)' },
        { y0: 471.9, y1: 457.9, texto: 'No tiene roturas en más de 3 hilos' },
        { y0: 457.9, y1: 443.9, texto: 'No presentan ningún nudo' },
        { y0: 443.9, y1: 430.1, texto: 'No cuentan con picaduras de soldadura' },
        { y0: 430.1, y1: 416.0, texto: 'Costuras no se presentan rotas o desgastadas' },
        { y0: 402.1, y1: 388.3, seccion: '3. Cadenas', texto: 'No cuenta con eslabones soldados o sometidos a calor' },
        { y0: 388.3, y1: 374.3, texto: 'Eslabones totalmente cerrados y sin deformaciones.' },
        { y0: 374.3, y1: 333.5, texto: 'Ganchos terminales cuentan con seguros en buen estado, sin aseguramientos hechizos por medio de clavos doblados o alambres' },
        { y0: 333.5, y1: 306.1, texto: 'Cuenta con etiqueta que indica claramente la capacidad de levante, (legible)' },
        { y0: 306.1, y1: 278.9, texto: 'Se usan separadores entre la carga y el piso para depositar la carga' },
        { y0: 278.9, y1: 251.5, texto: 'El ángulo de carga está entre 30° y 60° (respecto a la horizontal)' },
      ],
    },
    firmas: [
      { key: 'realiza', label: 'Realizó', xNombre: 97, yNombre: 212, xCargo: 100, yCargo: 198, xFecha: 94, yFecha: 186, xFirma: 45, yFirma: 150, wFirma: 260, hFirma: 30 },
      { key: 'revisa', label: 'Revisó', xNombre: 387, yNombre: 212, xCargo: 378, yCargo: 198, xFecha: 382, yFecha: 186, xFirma: 340, yFirma: 150, wFirma: 220, hFirma: 30 },
    ],
  },
  'SGSST-PER-008': {
    // "Empresa" viene pre-impresa en la plantilla (no es un campo en
    // blanco) — el único dato de encabezado editable acá es Supervisor.
    campos: [
      { key: 'supervisor', label: 'Supervisor', x: 400, y: 630, w: 165 },
      { key: 'obra', label: 'Obra', x: 76, y: 616, w: 260 },
      { key: 'fecha', label: 'Fecha', x: 380, y: 616, w: 190, tipo: 'fecha' },
      { key: 'etapaObra', label: 'Etapa de la obra', x: 130, y: 600, w: 210 },
    ],
    tabla: {
      xItem: 46, xSI: 222.5, xNO: 249.5, xNA: 279.5, xObs: 298, xResp: 460, xFecha: 529, xFin: 576.6,
      filas: [
        { y0: 446.3, y1: 410.3, texto: 'El acopio de material y tránsito, se encuentra a una distancia del borde mínimo de 1 m.' },
        { y0: 410.3, y1: 386.7, texto: 'Está señalizado o protegido el borde' },
        { y0: 386.7, y1: 363.3, texto: 'Las redes de servicios están señalizadas' },
        { y0: 363.3, y1: 348.5, texto: 'El talud es el natural del terreno' },
        { y0: 348.5, y1: 325.1, texto: 'Las entibaciones están construidas de acuerdo a cálculo' },
        { y0: 325.1, y1: 297.7, texto: 'Las paredes se observan sin presencia de humedad' },
        { y0: 297.7, y1: 271.3, texto: 'Se observan socavamientos o fallas en las paredes' },
        { y0: 271.3, y1: 244.5, texto: 'Existen escalas y pasarelas para el acceso y tránsito del personal' },
        { y0: 244.5, y1: 209.4, texto: 'Los trabajadores utilizan sus Elementos de Protección Personal' },
        { y0: 209.4, y1: 182.4, texto: 'Barandas en zonas de tránsito al borde de la excavación.' },
      ],
    },
    firmas: [
      // Los títulos "Profesional que realiza/revisa la evaluación:" ocupan
      // casi todo el ancho de su franja azul (terminan en x≈225/523) — el
      // nombre se escribe pegado al final, con letra chica para que quepa.
      { key: 'realiza', label: 'Profesional que realiza la evaluación', xNombre: 229, yNombre: 141, sizeNombre: 7, xCargo: 76, yCargo: 127, xFirma: 48, yFirma: 40, wFirma: 260, hFirma: 45 },
      { key: 'revisa', label: 'Profesional que revisa la evaluación', xNombre: 527, yNombre: 141, sizeNombre: 6, xCargo: 376, yCargo: 127, xFecha: 375, yFecha: 112, xFirma: 348, yFirma: 40, wFirma: 220, hFirma: 40 },
    ],
  },
  'SGSST-PER-009': {
    // "Empresa" viene pre-impresa ("LUIS SAEZ THIELEMANN") — igual que 008,
    // no es un campo en blanco.
    campos: [
      { key: 'nombreTrabajador', label: 'Nombre del trabajador', x: 380, y: 644, w: 185 },
      { key: 'obra', label: 'Obra', x: 74, y: 619, w: 195 },
      { key: 'fecha', label: 'Fecha', x: 312, y: 619, w: 250, tipo: 'fecha' },
    ],
    // Responsable y Fecha de Cumplimiento vienen fusionados en una sola
    // columna angosta acá (a diferencia de 004/008) — solo se define
    // xResp, sin xFecha (ver generarPdfChecklistGenerico).
    tabla: {
      xItem: 38, xSI: 243.7, xNO: 275.6, xNA: 311.0, xObs: 332, xResp: 502, xFin: 577.0,
      filas: [
        { y0: 548.5, y1: 513.1, texto: '¿El esmeril cuenta con una cubierta o casquete de protección del disco y se encuentra bien instalada?' },
        { y0: 513.1, y1: 477.5, texto: '¿Se mantiene una adecuada presión sobre la herramienta, evitando golpes y torsiones?' },
        { y0: 477.5, y1: 453.7, texto: '¿La velocidad máxima indicada en el disco en r.p.m es igual al esmeril angular?' },
        { y0: 453.7, y1: 429.9, texto: '¿Esmeril queda guardado en la bodega en un lugar limpio y seco?' },
        { y0: 429.9, y1: 406.1, texto: '¿El tipo de disco es el adecuado?: Corte o desbaste' },
        { y0: 406.1, y1: 382.1, texto: '¿El montaje del disco es el correcto para evitar trizaduras y destrucciones bruscas?' },
        { y0: 382.1, y1: 346.7, texto: '¿El cable de alimentación se mantiene en buenas condiciones eléctricas que protejan la vida del trabajador?' },
        { y0: 346.7, y1: 299.5, texto: '¿El operador usa ropa ajustada y adecuada, evitando empleo de mangas largas, ropa suelta, pelo largo, anillos, aros etc?' },
        { y0: 299.5, y1: 275.7, texto: '¿El operador utiliza todos los EPP?' },
        { y0: 275.7, y1: 251.9, texto: '¿El operador para la máquina antes de posarla?' },
        { y0: 251.9, y1: 228.1, texto: '¿Al momento de cambiar el disco, se corta el suministro de energía?' },
        { y0: 228.1, y1: 204.1, texto: '¿El operador está entrenado y capacitado para utilizar la herramienta?' },
        { y0: 204.1, y1: 180.2, texto: '¿La herramienta es revisada en mantención mensualmente?' },
      ],
    },
    firmas: [
      { key: 'realiza', label: 'Profesional que realiza la evaluación', xNombre: 205, yNombre: 145, xCargo: 70, yCargo: 130, xProfesion: 132, yProfesion: 117, xFirma: 35, yFirma: 50, wFirma: 245, hFirma: 40 },
      { key: 'revisa', label: 'Profesional que revisa la evaluación', xNombre: 475, yNombre: 145, xCargo: 340, yCargo: 130, xFecha: 338, yFecha: 117, xFirma: 306, yFirma: 50, wFirma: 255, hFirma: 40 },
    ],
  },
};
// Devuelve el catálogo (PROGRAMAS_PERSONALIZADOS) que coincide con el
// nombre de una actividad del Programa Personalizado (comparación
// tolerante — sin tildes/mayúsculas — porque el campo sigue siendo texto
// libre con un datalist de sugerencias, no un select estricto).
function formatoDeActividad(actividad) {
  const norm = sinTildes((actividad || '').trim().toLowerCase());
  return PROGRAMAS_PERSONALIZADOS.find(p => sinTildes(p.nombre.toLowerCase()) === norm) || null;
}
// Checklist fijo de documentos del módulo Subcontratistas — mismo listado
// para todas las empresas (definido por el cliente, ver carpetas reales de
// Drive que usan hoy). "Carpeta de Empresa" se sube una sola vez; "Control
// Mensual" se repite mes a mes (mismo ítem, distinto Período "AAAA-MM").
// "Control de Herramientas" no tiene checklist: es una carpeta libre.
const SUBCONT_CARPETA_EMPRESA = [
  'Reglamento', 'Política SSO', 'Programa trabajo preventivo',
  'Certificados mutualidad', 'Miper',
  'Procedimientos de trabajo seguro actividades específicas a realizar',
  'Protocolo Ley Karin', 'Procedimiento investigación Ley Karin',
  'Cronograma de implementación protocolos Minsal',
  'Plan de gestión del riesgo y desastres', 'Recepción del reglamento especial',
  'Certificados EPP', 'Resolución del Experto en Prevención de Riesgos (SEREMI)',
  'Miper Ley Karin',
  'Procedimiento de investigación de incidentes, accidentes y cuasi accidentes con registro estadístico según DS44',
  'Cronograma de actividades de supervisor a cargo',
  'Carta conductora protocolos MINSAL, SEREMI y DT',
  'Correo de solicitud de evaluación cualitativa de protocolos MINSAL (OAL) 30 días desde el ingreso a la obra',
  'Programa preventivo máquinas, equipos y herramientas motrices (PPSMEHM)',
  'Cartas Conductoras del reglamento interno a SEREMI de salud y DT',
];
// Nombre exacto del ítem de Control mensual cuyo archivo además se intenta
// LEER para dar de alta automáticamente a los trabajadores que trae (ver
// importarListadoTrabajadores más abajo) — constante aparte para no repetir
// el string literal en los dos lugares que lo necesitan.
const ITEM_LISTADO_TRABAJADORES = 'Listado de trabajadores';
const SUBCONT_CONTROL_MENSUAL = [
  'Capacitaciones específicas', 'Charlas diarias', 'Recambio EPP', 'Inspecciones',
  'AST', 'Cronograma', 'Certificados', 'Exámenes ocupacionales',
  'Informe Mensual', ITEM_LISTADO_TRABAJADORES,
];
// Subconjunto de SUBCONT_CONTROL_MENSUAL para el Área "terreno" (ver
// editarAreaCorreoSubcontratista/renderSubcontratistaTerrenoHTML) — a pedido
// del cliente, para un contacto (ej. un capataz) que solo debe subir estos 3
// ítems del mes, sin ver el resto de Control mensual ni ningún otro
// contenido del módulo Subcontratistas (Carpeta de empresa, Documentación
// laboral, trabajadores, correos). Mismos ítems/categoría "mensual" de
// siempre — nada nuevo que guardar en el Sheet, solo una vista más acotada.
const SUBCONT_TERRENO_ITEMS = ['Charlas diarias', 'AST', 'Inspecciones'];

// ── Módulo "Documentación laboral" — aparte de Prevención (ver
// renderDocumentacionLaboralHTML/cambiarPestanaSubcontratista), con su
// propio checklist a pedido del cliente: documentación administrativa y de
// RRHH de la empresa subcontratista, no de prevención de riesgos. Reusa la
// misma hoja SUBCONTRATISTAS_DOCS (categorías propias, "laboral_..." —
// nunca chocan con las de Prevención) y el mismo mecanismo de
// aprobar/rechazar/nota que el resto del módulo Subcontratistas.
// A. Documentación de ingreso — se sube una sola vez (sin período), igual
// criterio que SUBCONT_CARPETA_EMPRESA. "Contabilidad y administración" y
// el único ítem de RRHH que es a nivel empresa (no por trabajador) van
// juntos en la misma categoría "laboral_empresa" — no hace falta separarlos
// en el Sheet, cada ítem ya se distingue por su propio nombre.
const LABORAL_INGRESO_CONTABILIDAD = [
  'Escritura de constitución, modificaciones y certificado de vigencia, con poderes del representante legal',
  'RUT de la empresa, inicio de actividades en el SII y cédula del representante legal',
  'Certificado F30 de la Dirección del Trabajo, vigente',
  'Certificado de adhesión a la mutualidad (ACHS, IST, Mutual) o ISL, sin deudas',
];
const LABORAL_INGRESO_RRHH_EMPRESA = [
  'Nómina completa del personal (nombre, cargo y RUT) que ingresará a la obra',
];
// RRHH de ingreso que SÍ es por cada trabajador (ver
// categoriaLaboralTrabajador/bloqueDocLaboralTrabajador) — mismo criterio
// que DOCS_TRABAJADOR, pero en su propia categoría ("laboraltrab_...") para
// no mezclarse con el checklist de Prevención de cada trabajador.
const LABORAL_DOCS_TRABAJADOR = [
  'Certificado de antecedentes vigentes',
  'Cédula de identidad (si es extranjero, visa o permiso de trabajo vigente)',
  'Contrato de trabajo y anexos firmados',
];
// B. Documentación mensual — se repite mes a mes (mismo ítem, distinto
// Período "AAAA-MM"), igual criterio que SUBCONT_CONTROL_MENSUAL. Comparte
// el mes elegido con el Control Mensual de Prevención (mesControlSubcontratista)
// para no duplicar el selector de mes en la pantalla.
const LABORAL_MENSUAL = [
  'Certificado F30-1 de cumplimiento de obligaciones laborales y previsionales, junto con el F30 vigente',
  'Liquidaciones de sueldo del mes, firmadas por los trabajadores',
  'Control de asistencia del período',
  'Altas y bajas (contratos nuevos y finiquitos firmados y ratificados)',
  'Nómina actualizada del personal en obra',
  'Planillas de pago de cotizaciones (Previred) del mes anterior',
  'Libro de remuneraciones electrónico o planilla de remuneraciones',
];
// Checklist fijo de documentos por CADA trabajador de una empresa
// subcontratista (ver bloqueDocTrabajador) — mismo listado para todos los
// trabajadores, igual criterio que SUBCONT_CARPETA_EMPRESA. "Documentación
// trabajadores" también deja subir archivos sueltos fuera de estos ítems
// (ver docsRespaldoTrabajador) para lo que no encaje en ninguno en
// particular o para lo que ya se subió cuando este checklist no existía.
// Nombre exacto del ítem del checklist que, a diferencia del resto (un solo
// archivo vigente por ítem), funciona como una carpeta: el subcontratista
// puede subir varios protocolos distintos (Radiación UV, MMC, PLANESI,
// etc.), cada uno con su propio nombre — ver bloqueProtocolosMinsalTrabajador
// más abajo. Constante aparte para no repetir el string literal.
const ITEM_PROTOCOLOS_MINSAL_TRABAJADOR = 'Registro de difusión Protocolos Minsal';
// Protocolos MINSAL más comunes — se ofrecen como sugerencia (datalist) al
// agregar uno nuevo, pero no son una lista cerrada: el subcontratista puede
// escribir cualquier otro nombre si corresponde.
const PROTOCOLOS_MINSAL_SUGERIDOS = ['Radiación UV', 'MMC', 'PLANESI', 'TMRT', 'PREXOR', 'Vibraciones', 'Psicosocial'];
// Nombre exacto del ítem de IRL (Informe de Riesgos Laborales) — constante
// aparte para no repetir el string literal (ver IRL_POR_CARGO más abajo).
const ITEM_IRL_ACTIVIDADES_TRABAJADOR = 'IRL — Actividades a desarrollar';
const DOCS_TRABAJADOR = [
  'Exámenes ocupacionales (altura física sobre 1,8 m o espacios confinados, según corresponda)',
  'Registro difusión Plan de gestión del riesgo y desastre',
  'Difusión Política SSO',
  'Registro entrega de EPP',
  'Registro de capacitación uso, mantención y almacenamiento de EPP',
  ITEM_IRL_ACTIVIDADES_TRABAJADOR,
  'Recepción de Reglamento Interno',
  'Difusión Miper',
  'Difusión Procedimientos de trabajo seguro — riesgos críticos',
  'Difusión Procedimientos de trabajo seguro — actividad específica a realizar',
  'Difusión Procedimiento de investigación de acoso sexual laboral y violencia en el trabajo',
  'Capacitación uso y manejo de extintores',
  'Registro recambio de EPP',
  'Difusión de actualización Miper',
  'Certificado curso Orientación en Prevención de Riesgos (DS44 — 8 hrs)',
  'Curso OS10 exclusivo para guardias',
  ITEM_PROTOCOLOS_MINSAL_TRABAJADOR,
  'Informativo Canal de denuncias Ley Karin',
  'Re-instrucciones (según se soliciten)',
];

// Plantillas de IRL (Informe de Riesgos Laborales) en blanco, una por
// cargo — ver plantillas/irl/. Al ítem "IRL — Actividades a desarrollar"
// de cada trabajador (ver filaIrlTrabajador) se le agrega automáticamente
// el link de descarga de la plantilla que corresponde a SU Cargo (ej. un
// carpintero ve la de Carpintero), para que la empresa no tenga que andar
// buscando cuál usar. Si el Cargo no calza con ninguna de esta lista,
// simplemente no se muestra ninguna sugerencia — el checklist sigue
// funcionando igual (solo sin el atajo), nunca bloquea nada.
const IRL_POR_CARGO = [
  { cargo: 'Gerente General', archivo: 'plantillas/irl/IRL_01_Gerente_General.docx' },
  // "Administrativa Entidad Patrocinante LST" es el mismo rol de oficina,
  // solo con el nombre de la entidad pegado al cargo — ver el listado real
  // de cargos que mandó el usuario.
  { cargo: 'Administrativo', alias: ['Administrativa Entidad Patrocinante LST'], archivo: 'plantillas/irl/IRL_02_Administrativo.docx' },
  // "Constructor Residente" es el mismo rol con otro nombre — así está
  // escrito en la base de datos real de un trabajador (LST_-_Prevención_de_
  // Riesgos_Base_de_Datos) — se agrega como alias en vez de una entrada
  // aparte, para no duplicar la plantilla.
  { cargo: 'Residente de Obra', alias: ['Constructor Residente'], archivo: 'plantillas/irl/IRL_03_Residente_de_Obra.docx' },
  { cargo: 'Jefe de Obra', archivo: 'plantillas/irl/IRL_04_Jefe_de_Obra.docx' },
  { cargo: 'Capataz', archivo: 'plantillas/irl/IRL_05_Capataz.docx' },
  // "Asesor de Prevención de Riesgos" es el mismo rol profesional, término
  // más común en el listado real que "Prevencionista de Riesgos".
  { cargo: 'Prevencionista de Riesgos', alias: ['Asesor de Prevención de Riesgos'], archivo: 'plantillas/irl/IRL_06_Prevencionista_de_Riesgos.docx' },
  { cargo: 'Bodeguero', archivo: 'plantillas/irl/IRL_07_Bodeguero.docx' },
  { cargo: 'Jornal', archivo: 'plantillas/irl/IRL_08_Jornal.docx' },
  { cargo: 'Carpintero', archivo: 'plantillas/irl/IRL_09_Carpintero.docx' },
  { cargo: 'Albañil', archivo: 'plantillas/irl/IRL_10_Albanil.docx' },
  { cargo: 'Enfierrador', archivo: 'plantillas/irl/IRL_11_Enfierrador.docx' },
  { cargo: 'Concretero', archivo: 'plantillas/irl/IRL_12_Concretero.docx' },
  { cargo: 'Pintor', archivo: 'plantillas/irl/IRL_13_Pintor.docx' },
  { cargo: 'Ceramista', archivo: 'plantillas/irl/IRL_14_Ceramista.docx' },
  // "Eléctrico" es la misma forma corta/coloquial de "Electricista" en el
  // listado real.
  { cargo: 'Electricista', alias: ['Eléctrico'], archivo: 'plantillas/irl/IRL_15_Electricista.docx' },
  { cargo: 'Gasfiter', archivo: 'plantillas/irl/IRL_16_Gasfiter.docx' },
  { cargo: 'Soldador', archivo: 'plantillas/irl/IRL_17_Soldador.docx' },
  // "Operador Retroexcavadora"/"Operador de Retroexcavadora" son un tipo
  // específico de maquinaria dentro de la categoría general.
  { cargo: 'Operador de Maquinaria', alias: ['Operador Retroexcavadora', 'Operador de Retroexcavadora'], archivo: 'plantillas/irl/IRL_18_Operador_de_Maquinaria.docx' },
  // "Chofer de Camión" es el mismo rol de manejo que "Conductor", término
  // más usado en el listado real.
  { cargo: 'Conductor', alias: ['Chofer de Camión'], archivo: 'plantillas/irl/IRL_19_Conductor.docx' },
  { cargo: 'Techador Hojalatero', archivo: 'plantillas/irl/IRL_20_Techador_Hojalatero.docx' },
  // "Guardia de Seguridad" es el mismo rol de vigilancia que "Guardia
  // Nochero" (la plantilla no distingue turno día/noche).
  { cargo: 'Guardia Nochero', alias: ['Guardia de Seguridad'], archivo: 'plantillas/irl/IRL_21_Guardia_Nochero.docx' },
  // Cargos de oficina/administración y profesionales que no tenían
  // plantilla al principio — agregados a pedido, a partir del listado real
  // de cargos de la nómina ("IRL_Cargos_Pendientes_en_blanco").
  { cargo: 'Gerente de Desarrollo Social', archivo: 'plantillas/irl/IRL_22_Gerente_Desarrollo_Social.docx' },
  { cargo: 'Arquitecto', alias: ['Arquitecta'], archivo: 'plantillas/irl/IRL_23_Arquitecto_a.docx' },
  { cargo: 'Asistente Social', archivo: 'plantillas/irl/IRL_24_Asistente_Social.docx' },
  { cargo: 'Constructor Civil', archivo: 'plantillas/irl/IRL_25_Constructor_Civil.docx' },
  { cargo: 'Constructor Civil Presupuesto', archivo: 'plantillas/irl/IRL_26_Constructor_Civil_Presupuesto.docx' },
  { cargo: 'Encargado de Departamento de RRHH', archivo: 'plantillas/irl/IRL_27_Encargado_RR_HH.docx' },
  // "Mantención" a secas (así aparece suelto en la nómina real) se trata
  // como alias de este — es el cargo más cercano de los 41 conocidos.
  { cargo: 'Encargado de Mantención y Reparación de Maquinaria, Vehículos, Camionetas y Camiones', alias: ['Mantención'], archivo: 'plantillas/irl/IRL_28_Encargado_Mantencion_Maquinaria.docx' },
  { cargo: 'Ayudante de Bodega', archivo: 'plantillas/irl/IRL_29_Ayudante_de_Bodega.docx' },
  { cargo: 'Coordinador Técnico de Ejecución de Obras Habitacionales', archivo: 'plantillas/irl/IRL_30_Coordinador_Tecnico_Obras.docx' },
  { cargo: 'Jefe de Terreno', archivo: 'plantillas/irl/IRL_31_Jefe_de_Terreno.docx' },
  // "Supervisor", "Supervisor de Obra" y "Supervisor de Obra, Maquinaria y
  // Vehículos" son TRES plantillas distintas a propósito (así vinieron) —
  // no se alias entre ellas, aunque suenen parecidas.
  { cargo: 'Supervisor', archivo: 'plantillas/irl/IRL_32_Supervisor.docx' },
  { cargo: 'Supervisor de Obra', archivo: 'plantillas/irl/IRL_33_Supervisor_de_Obra.docx' },
  { cargo: 'Supervisor de Obra, Maquinaria y Vehículos', archivo: 'plantillas/irl/IRL_34_Supervisor_Obra_Maq_y_Veh.docx' },
  { cargo: 'Autocontrol', archivo: 'plantillas/irl/IRL_35_Autocontrol.docx' },
  { cargo: 'Asistente de Oficina Técnica', archivo: 'plantillas/irl/IRL_36_Asistente_Oficina_Tecnica.docx' },
  { cargo: 'Ejecutiva de Administración y Adquisiciones', archivo: 'plantillas/irl/IRL_37_Ejecutiva_Adm_y_Adquisiciones.docx' },
  { cargo: 'Ingeniero Civil', archivo: 'plantillas/irl/IRL_38_Ingeniero_Civil.docx' },
  { cargo: 'Contador', archivo: 'plantillas/irl/IRL_39_Contador.docx' },
  { cargo: 'Ingeniero Constructor área Postventa', alias: ['Ingeniero Constructor Area Postventa y Ejecutivo de Administracion y Adquisiciones'], archivo: 'plantillas/irl/IRL_40_Ing_Constructor_Postventa.docx' },
  { cargo: 'Directora de Finanzas', archivo: 'plantillas/irl/IRL_41_Directora_de_Finanzas.docx' },
];
// Compara el Cargo de un trabajador contra IRL_POR_CARGO tolerando
// mayúsculas/acentos/espacios de más — mismo criterio que normalizarEmpresa,
// para que "carpintero", "Carpintero " o "CARPINTERO" calcen igual.
function normalizarCargo(c) {
  return (c || '').toString().trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ');
}
function plantillaIrlParaCargo(cargo) {
  const buscado = normalizarCargo(cargo);
  if (!buscado) return null;
  return IRL_POR_CARGO.find(p => normalizarCargo(p.cargo) === buscado || (p.alias || []).some(a => normalizarCargo(a) === buscado)) || null;
}

const NIVELES_RIESGO = [
  { value: 'Bajo',  color: 'green' },
  { value: 'Medio', color: 'amber' },
  { value: 'Alto',  color: 'red'   },
];
const TIPOS_EVENTO_INC = ['Cuasiaccidente', 'Incidente', 'Accidente Leve', 'Accidente Grave', 'Accidente Fatal'];
// Catálogo completo entregado por el cliente (reemplaza la lista plana que
// había antes). Cada ítem puede tener `tipos` (detalle/variante — se elige
// de una lista fija, ej. color del casco o tipo de guante) y/o `talla`
// (talla o N°, se escribe a mano porque varía por trabajador). Ninguno de
// los dos es obligatorio para entregar el ítem — se puede marcar solo el
// ítem sin elegir tipo ni escribir talla si no corresponde detallarlo.
const EPP_ITEMS = [
  { nombre: 'Casco de seguridad', tipoLabel: 'Color', tipos: ['Amarillo', 'Rojo', 'Azul', 'Blanco', 'Naranjo', 'Verde', 'Gris'] },
  { nombre: 'Protector auditivo', tipoLabel: 'Tipo', tipos: ['Tapón auditivo', 'Fono auditivo para casco', 'Fono auditivo tipo cintillo'] },
  { nombre: 'Guantes', tipoLabel: 'Tipo', tipos: ['Guante Multiflex', 'Guante Cabritilla', 'Guante PU', 'Guante de Albañil', 'Guante Antivibración', 'Guante de Aseo', 'Guante Quirúrgico', 'Guante de Soldador', 'Guante Hycrom'] },
  { nombre: 'Calzado de seguridad', tipoLabel: 'Tipo', tipos: ['Zapatos básicos', 'Zapatos de supervisor'], talla: true, tallaLabel: 'N°' },
  { nombre: 'Barbiquejo' },
  { nombre: 'Antiparras de seguridad', tipoLabel: 'Tipo', tipos: ['Lente claro', 'Lente oscuro', 'Cubre lentes claro', 'Cubre lentes oscuro', 'Antiparra con goma negra', 'Antiparra con goma blanca'] },
  { nombre: 'Mascarilla', tipoLabel: 'Tipo', tipos: ['Mascarilla desechable 3 pliegues', 'Mascarilla KN95', 'Mascarilla doble filtro'] },
  { nombre: 'Filtros', tipoLabel: 'Tipo', tipos: ['Rosado (polvo)', 'Amarillo (gases y vapores)'] },
  { nombre: 'Traje de agua', tipoLabel: 'Tipo', tipos: ['PVC', 'Ejecutivo'], talla: true, tallaLabel: 'Talla' },
  { nombre: 'Botas', tipoLabel: 'Tipo', tipos: ['Básica', 'Supervisor'] },
  { nombre: 'Chaleco reflectante' },
  { nombre: 'Geólogo', tipoLabel: 'Color', tipos: ['Azul', 'Rojo', 'Naranjo', 'Verde flúor'] },
  { nombre: 'Arnés de seguridad', talla: true, tallaLabel: 'Talla' },
  { nombre: 'Cabos de vida', tipoLabel: 'Tipo', tipos: ['Tipo Y', 'Simple'] },
  { nombre: 'Legionario' },
  { nombre: 'Rodilleras' },
  { nombre: 'Careta facial' },
  { nombre: 'Traje Tyvek' },
  { nombre: 'Bloqueador solar factor 50+' },
];

// ── Sugerencia automática de charla según el texto del incidente ──────
// Motor de palabras clave (no llama a una IA externa: conectar una API de
// IA real desde el navegador expondría la clave a cualquiera que abra el
// código fuente de la página). Detecta el tema de charla más relacionado
// analizando la descripción y las causas del incidente.
const REGLAS_SUGERENCIA_CHARLA = [
  { tema: 'Orden y limpieza', palabras: ['orden', 'desorden', 'limpieza', 'desorganiz', 'obstru', 'objetos en el paso', 'suciedad'] },
  { tema: 'Trabajo en altura', palabras: ['altura', 'andamio', 'caida de altura', 'caída de altura', 'escalera', 'techumbre', 'borde', 'baranda'] },
  { tema: 'Uso correcto de EPP', palabras: ['epp', 'proteccion personal', 'protección personal', 'casco', 'guantes', 'lentes de seguridad', 'sin proteccion', 'sin protección'] },
  { tema: 'Manejo de herramientas y equipos', palabras: ['herramienta', 'equipo defectuoso', 'maquina', 'máquina', 'corte', 'sierra', 'esmeril', 'taladro'] },
  { tema: 'Riesgo eléctrico', palabras: ['electric', 'eléctric', 'cortocircuito', 'cable', 'enchufe', 'tablero electrico', 'tablero eléctrico'] },
  { tema: 'Espacios confinados', palabras: ['espacio confinado', 'confinado', 'ventilacion', 'ventilación', 'pozo', 'camara', 'cámara'] },
  { tema: 'Izaje de cargas', palabras: ['izaje', 'grua', 'grúa', 'carga suspendida', 'eslinga', 'gancho', 'polipasto'] },
  { tema: 'Excavaciones y zanjas', palabras: ['excavacion', 'excavación', 'zanja', 'derrumbe', 'entibacion', 'entibación'] },
  { tema: 'Manejo manual de materiales', palabras: ['manejo manual', 'levant', 'sobreesfuerzo', 'peso', 'postura', 'espalda', 'carga manual'] },
  { tema: 'Extintores y emergencias', palabras: ['incendio', 'fuego', 'extintor', 'emergencia', 'humo', 'quemadura'] },
  { tema: 'Señalización y demarcación', palabras: ['señal', 'demarcacion', 'demarcación', 'cinta de seguridad', 'letrero'] },
  { tema: 'Vehículos y maquinaria', palabras: ['vehiculo', 'vehículo', 'camion', 'camión', 'atropell', 'retroceso', 'maquinaria pesada'] },
];
function sugerirTemaCharla(texto) {
  const t = (texto || '').toLowerCase();
  for (const regla of REGLAS_SUGERENCIA_CHARLA) {
    if (regla.palabras.some(p => t.includes(p))) return regla.tema;
  }
  return null;
}

// ── Sugerencia ampliada de plan de acción (Incidentes) ─────────────────
// Mismo motor de palabras clave: antes de caer en "sugerir una charla" se
// revisa si el incidente es más bien un tema de EPP dañado/faltante
// (reponer EPP), de herramienta/equipo en mal estado (mantención), o si
// existe un Procedimiento de Trabajo Seguro vigente para esa área (revisarlo).
const REGLAS_SUGERENCIA_EPP = [
  { item: 'Casco de seguridad', palabras: ['sin casco', 'casco dañado', 'casco roto', 'no tenia casco', 'no tenía casco', 'falta casco', 'casco malo'] },
  { item: 'Antiparras de seguridad', palabras: ['sin lentes', 'lentes rayados', 'lentes rotos', 'lentes dañados', 'falta lentes'] },
  { item: 'Guantes', palabras: ['sin guantes', 'guantes rotos', 'guantes dañados', 'falta guantes', 'guantes en mal estado'] },
  { item: 'Calzado de seguridad', palabras: ['sin zapatos de seguridad', 'zapatos dañados', 'zapatos rotos', 'zapatos en mal estado'] },
  { item: 'Chaleco reflectante', palabras: ['sin chaleco', 'chaleco roto', 'chaleco dañado'] },
  { item: 'Protector auditivo', palabras: ['sin proteccion auditiva', 'sin protección auditiva', 'tapones dañados'] },
  { item: 'Arnés de seguridad', palabras: ['sin arnes', 'sin arnés', 'arnes dañado', 'arnés dañado', 'arnes roto', 'arnés roto', 'arnes en mal estado'] },
  { item: 'Mascarilla', palabras: ['sin mascarilla', 'mascarilla rota', 'sin respirador', 'respirador dañado'] },
  { item: 'Careta facial', palabras: ['sin careta', 'careta rota', 'careta dañada'] },
];
function sugerirReposicionEpp(texto) {
  const t = (texto || '').toLowerCase();
  for (const regla of REGLAS_SUGERENCIA_EPP) {
    if (regla.palabras.some(p => t.includes(p))) return regla.item;
  }
  if (t.includes('epp') && /(sin |falta|dañad|roto|rota|perdio|perdió|no tenia|no tenía)/.test(t)) return 'EPP';
  return null;
}
const PALABRAS_MANTENCION = [
  'herramienta dañada', 'herramienta en mal estado', 'equipo defectuoso', 'equipo dañado',
  'equipo en mal estado', 'maquina dañada', 'máquina dañada', 'maquina defectuosa', 'máquina defectuosa',
  'no funciona', 'esmeril malo', 'esmeril dañado', 'taladro dañado', 'sierra dañada', 'cable pelado',
];
function sugerirMantencion(texto) {
  const t = (texto || '').toLowerCase();
  return PALABRAS_MANTENCION.some(p => t.includes(p)) ? 'Revisar y dar mantención al equipo/herramienta involucrada' : null;
}
function sugerirPlanAccion(descripcion, causas) {
  const texto = `${descripcion || ''} ${causas || ''}`;
  const itemEpp = sugerirReposicionEpp(texto);
  if (itemEpp) return { tipo: 'epp', valor: itemEpp };
  const mantencion = sugerirMantencion(texto);
  if (mantencion) return { tipo: 'mantencion', valor: mantencion };
  const tema = sugerirTemaCharla(texto);
  if (tema) return { tipo: 'charla', valor: tema };
  return null;
}

let userEmail = null;
// admin (acceso completo — solo cuentas con una fila explícita Rol="admin"
// en USUARIOS) | viewer (solo lectura en toda la app — no ve ningún botón de
// agregar/editar/subir/borrar; es el default: cualquier cuenta sin fila en
// USUARIOS, o con un Rol que no sea "admin" ni "subcontratista", cae acá) |
// subcontratista (cuenta externa restringida a su propia empresa, ver
// miEmpresaSubcontratista).
let userRole  = null;
// Solo-lectura para todo lo que no sea navegar/ver — ni agregar, editar,
// subir ni borrar nada. Se usa en dos lugares: para decidir qué botones
// mostrar (ver toggle de esViewer() en el render de cada pantalla) y como
// última barrera dentro de cada función que efectivamente escribe datos
// (bloquearSiViewer), por si algún botón quedara visible por error.
// "rrhh" cuenta como solo-lectura PARA TODO ESTO (igual que "viewer"): su
// único permiso de escritura es aprobar/rechazar/anotar la Documentación
// laboral de Subcontratistas, que no pasa por acá — ver
// puedeRevisarDocSubcontratista más abajo, que es un chequeo aparte.
// "rrhh_viewer" es la variante de solo-lectura de "rrhh" — ve exactamente
// lo mismo (la Documentación laboral de cualquier empresa subcontratista,
// nada más de la app) pero sin poder aprobar/rechazar/anotar/eliminar nada
// (ver esRolRrhh y puedeRevisarDocSubcontratista, que a propósito NO
// incluye "rrhh_viewer").
function esViewer() { return userRole === 'viewer' || userRole === 'rrhh' || userRole === 'rrhh_viewer'; }
// Cualquier variante del rol RRHH (ver mostrarModoRrhh/arrancarApp): ambas
// quedan fijas a la pantalla de Documentación laboral, nada más de la app
// — la diferencia entre ellas es solo si puede o no escribir (ver
// puedeRevisarDocSubcontratista).
function esRolRrhh() { return userRole === 'rrhh' || userRole === 'rrhh_viewer'; }
function bloquearSiViewer() {
  if (!esViewer()) return false;
  toast('Tu cuenta es de solo lectura', 'error');
  return true;
}
// "superadmin" (el dueño de la cuenta) puede todo lo que puede "admin" —
// ver puedeRevisarDocSubcontratista para el único permiso que SÍ distingue
// entre ambos (aprobar/rechazar Documentación laboral, reservado a
// rrhh/superadmin).
function esAdminCompleto() { return userRole === 'admin' || userRole === 'superadmin'; }
// Categorías del módulo "Documentación laboral" (ver
// LABORAL_INGRESO_CONTABILIDAD/LABORAL_INGRESO_RRHH_EMPRESA/LABORAL_MENSUAL/
// categoriaLaboralTrabajador) — nunca empiezan igual que las de Prevención,
// así que alcanza con el prefijo para distinguir el "dominio" de un
// documento.
function esCategoriaLaboral(categoria) {
  categoria = categoria || '';
  return categoria === 'laboral_empresa' || categoria === 'laboral_mensual' || categoria.indexOf('laboraltrab_') === 0;
}
// Quién puede aprobar/rechazar/anotar un documento de Subcontratistas — a
// pedido del cliente, separado por "dominio" desde que existen dos equipos
// distintos revisando: Prevención (rol "admin", ve todo MENOS Documentación
// laboral) y RRHH (rol "rrhh", ve SOLO Documentación laboral) —
// "superadmin" ve y revisa ambos dominios, es la única cuenta sin esta
// restricción.
function puedeRevisarDocSubcontratista(doc) {
  if (!doc) return false;
  if (userRole === 'superadmin') return true;
  if (userRole === 'rrhh') return esCategoriaLaboral(doc.categoria);
  if (userRole === 'admin') return !esCategoriaLaboral(doc.categoria);
  return false;
}

// Si el correo logueado aparece en USUARIOS con Rol="subcontratista", queda
// aquí el nombre de la empresa que está viendo AHORA (no null) — eso activa
// el modo restringido: la app muestra únicamente la pantalla fija de esa
// empresa (mostrarModoSubcontratista), sin sidebar, sin Inicio y sin acceso
// a ningún otro módulo (ver arrancarApp). Si misEmpresasSubcontratista
// tiene más de una empresa, esto queda en null hasta que el usuario elige
// una desde el listado — con una sola, se fija de entrada, sin listado de
// por medio (comportamiento de siempre).
let miEmpresaSubcontratista = null;
// Todas las empresas en las que este correo está autorizado como
// "subcontratista" (ver cargarTodo) — normalmente una sola, pero desde que
// onAgregarCorreoSubcontratista deja de bloquear el mismo correo en más de
// una empresa, puede traer varias. Cada entrada es {fila, empresa, area}
// (acceso directo) o {empresa, area} (proxy, sin número de fila real).
let misEmpresasSubcontratista = [];
// Área de ESTE contacto en concreto dentro de su propia empresa (columna F
// de USUARIOS) — vacío ve Prevención Y Documentación laboral (como
// siempre), "prevencion"/"administracion" lo deja fijo a esa única pestaña
// (ver mostrarModoSubcontratista/tabsSubcontratista) — a pedido del
// cliente, para separar dentro de una misma empresa subcontratista a
// quienes ven Prevención de quienes ven solo la parte administrativa.
let miAreaSubcontratista = '';
// Fila (1-based) de la cuenta subcontratista actual en USUARIOS — solo se
// usa para registrarActividadSubcontratista (acceso directo). Ver
// cargarTodo, donde queda asignada junto con miEmpresaSubcontratista.
let miFilaEnUsuarios = null;
// true cuando esta cuenta no tiene acceso directo de Editor al Sheet/Drive
// y en vez de eso se está usando la Web App de Apps Script como proxy
// (ver llamarWebAppSubcontratista) — se detecta solo, no hay que
// configurar nada aparte de SUBCONTRATISTAS_WEBAPP_URL en config.js.
let subcontratistaUsaProxy = false;
// Se pone en true SOLO cuando cargarTodo() logra determinar con certeza el
// rol de la cuenta (admin/viewer/subcontratista) contra USUARIOS o contra
// la Web App de Subcontratistas. Es la bandera que arrancarApp() exige
// antes de revelar CUALQUIER pantalla — si cargarTodo() falla a mitad de
// camino (ej. un error de red al verificar contra la Web App, como el
// "Failed to fetch"/CORS intermitente de llamarWebAppSubcontratista) sin
// esto, miEmpresaSubcontratista se queda en null (su valor inicial) y
// arrancarApp() terminaba revelando la app COMPLETA (Inicio, todos los
// módulos) como si la cuenta fuera admin/viewer, aunque en realidad fuera
// una cuenta subcontratista restringida cuya verificación simplemente no
// se pudo completar — un hueco de seguridad real, no solo un error visual.
let accesoDeterminado = false;
// Si el correo logueado coincide con el Correo de un trabajador marcado
// "Es Supervisor" (Activo), queda acá su ficha completa — activa el modo
// restringido de supervisor: solo ve lo de su propia obra y, dentro de los
// módulos con datos de trabajadores, solo lo relacionado a su equipo
// asignado (Trabajador.Supervisor Asignado) — ver
// detectarModoSupervisor()/miEquipoActual() y los render* de cada módulo.
// A diferencia de Subcontratistas, SÍ ve el resto de la UI (sidebar,
// Inicio, etc.), solo cambia qué datos le llegan filtrados.
let miSupervisorPerfil = null;

// ── OAuth / Google Identity Services ───────────────────────────
let tokenClient = null;
let accessToken = null;
let tokenExpiry = 0;
const TOKEN_KEY   = 'lst_pr_token';
const EXPIRY_KEY  = 'lst_pr_expiry';
const EMAIL_KEY   = 'lst_pr_email';
const HADLOGIN_KEY = 'lst_pr_had_login'; // se mantiene aunque el token expire; solo se borra al Cerrar sesión
// Recuerda, de una carga a otra, que esta cuenta no tiene acceso directo al
// Sheet y usa el proxy de Apps Script (ver subcontratistaUsaProxy) — sin
// esto, cada recarga de página repetía un intento de acceso directo
// destinado a fallar siempre (un viaje de red entero perdido) antes de caer
// recién ahí al proxy. Guarda el CORREO (no solo true/false) para no
// arrastrar el atajo a otra cuenta que inicie sesión después en el mismo
// navegador (ej. una PC compartida) — solo se confía en el valor guardado
// si coincide con userEmail. Se borra junto con el resto de la sesión en
// forzarCierreSesion.
const PROXY_SUBCONTRATISTA_KEY = 'lst_pr_proxy_subcontratista';

function saveToken(token, expiresIn) {
  accessToken = token;
  tokenExpiry = Date.now() + ((expiresIn - 60) * 1000); // 60s de margen
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(EXPIRY_KEY, String(tokenExpiry));
}
function loadStoredToken() {
  const t = localStorage.getItem(TOKEN_KEY);
  const e = parseInt(localStorage.getItem(EXPIRY_KEY) || '0', 10);
  const em = localStorage.getItem(EMAIL_KEY);
  if (t && e > Date.now()) { accessToken = t; tokenExpiry = e; userEmail = em; return true; }
  return false;
}
function clearToken() {
  accessToken = null; tokenExpiry = 0;
  localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(EXPIRY_KEY);
}
function tokenValido() { return accessToken && tokenExpiry > Date.now(); }

function initOAuth() {
  if (typeof google === 'undefined') { setTimeout(initOAuth, 300); return; }
  tokenClient = google.accounts.oauth2.initTokenClient({
    client_id: CONFIG.CLIENT_ID,
    scope: CONFIG.SCOPES + ' https://www.googleapis.com/auth/userinfo.email',
    callback: async (resp) => {
      if (resp.error) { mostrarLogin('Error: ' + resp.error); return; }
      saveToken(resp.access_token, resp.expires_in || 3600);
      localStorage.setItem(HADLOGIN_KEY, '1');
      await obtenerEmailUsuario();
      arrancarApp();
    },
  });
}

async function obtenerEmailUsuario() {
  try {
    const res = await fetch('https://www.googleapis.com/oauth2/v3/tokeninfo?access_token=' + encodeURIComponent(accessToken));
    if (res.ok) {
      const d = await res.json();
      userEmail = (d.email || '').toLowerCase();
      localStorage.setItem(EMAIL_KEY, userEmail);
    }
  } catch (e) { console.warn('No se pudo obtener email', e); }
}

// Botón "Iniciar sesión con Google": si ya inició sesión antes en este
// dispositivo, reutiliza esa misma cuenta en silencio (sin mostrar el
// selector de cuentas). El selector de cuentas solo aparece la primera
// vez, o después de tocar "Cerrar sesión".
function signIn() {
  mostrarLogin('Conectando...', true);
  if (!tokenClient) { initOAuth(); setTimeout(signIn, 500); return; }
  const hadLogin   = localStorage.getItem(HADLOGIN_KEY);
  const savedEmail = localStorage.getItem(EMAIL_KEY) || '';
  const opts = hadLogin
    ? { prompt: '', login_hint: savedEmail }
    : { prompt: 'select_account' };

  if (hadLogin) {
    // Si el intento silencioso no responde en unos segundos (puede pasar
    // en Safari/iOS), se reintenta pidiendo elegir cuenta para no dejar
    // a la persona con el botón pegado en "Conectando...".
    let resuelto = false;
    const prevCb = tokenClient.callback;
    const watchdog = setTimeout(() => {
      if (resuelto) return;
      resuelto = true;
      tokenClient.callback = prevCb;
      tokenClient.requestAccessToken({ prompt: 'select_account' });
    }, 6000);
    tokenClient.callback = (resp) => {
      if (resuelto) return;
      resuelto = true;
      clearTimeout(watchdog);
      tokenClient.callback = prevCb;
      prevCb(resp);
    };
  }
  tokenClient.requestAccessToken(opts);
}

function mostrarLogin(hint, conectando) {
  document.getElementById('login-hint').textContent = hint || 'Usa tu cuenta corporativa autorizada';
  document.getElementById('login-btn').classList.toggle('hidden', !!conectando);
  document.getElementById('login-spinner').classList.toggle('hidden', !conectando);
  document.getElementById('login-screen').classList.remove('hidden');
}

function signOut() {
  if (!confirm('¿Cerrar sesión? Vas a tener que elegir tu cuenta de Google de nuevo para volver a entrar.')) return;
  forzarCierreSesion('Usa tu cuenta corporativa autorizada');
}
// Cierra la sesión sin pedir confirmación — se usa cuando la cuenta logueada
// no (o ya no) está autorizada para usar la app (ver "cuenta no encontrada
// en USUARIOS" en cargarTodo), a diferencia de signOut() que es la persona
// misma eligiendo salir. Deja la pantalla de login visible con el motivo.
// noAutorizada=true oculta el botón "Iniciar sesión con Google" (esa cuenta
// ya inició sesión, mostrarlo de nuevo es confuso) y en su lugar deja un
// botón "Cerrar sesión" que solo reconoce el aviso y recién ahí vuelve a
// habilitar el login normal (ver reconocerCierreForzado) — "Firmar
// documentos" sigue disponible en todo momento, es un flujo aparte.
function forzarCierreSesion(mensaje, noAutorizada) {
  if (accessToken && typeof google !== 'undefined' && google.accounts?.oauth2) {
    google.accounts.oauth2.revoke(accessToken, () => {});
  }
  clearToken();
  localStorage.removeItem(HADLOGIN_KEY);
  localStorage.removeItem(EMAIL_KEY);
  localStorage.removeItem(OBRA_ACTIVA_KEY);
  localStorage.removeItem(PROXY_SUBCONTRATISTA_KEY);
  userEmail = null; userRole = null; miEmpresaSubcontratista = null; misEmpresasSubcontratista = []; miAreaSubcontratista = ''; subcontratistaUsaProxy = false; empresaRrhhActual = null;
  obraActiva = null;
  document.getElementById('main').classList.add('hidden');
  document.getElementById('desktop-sidebar').classList.add('dt-oculto');
  document.getElementById('desktop-main').classList.add('dt-oculto');
  document.getElementById('subcontratista-root').classList.add('hidden');
  document.getElementById('rrhh-root').classList.add('hidden');
  document.getElementById('splash').classList.add('hidden');
  mostrarLogin(mensaje, false);
  document.getElementById('login-btn').classList.toggle('hidden', !!noAutorizada);
  document.getElementById('login-btn-cerrar-sesion').classList.toggle('hidden', !noAutorizada);
}
// Botón "Cerrar sesión" que reemplaza a "Iniciar sesión con Google" tras un
// cierre forzado por cuenta no autorizada (ver forzarCierreSesion) — solo
// reconoce el aviso y deja la pantalla de login lista para intentar de
// nuevo (con otra cuenta de Google, si corresponde).
function reconocerCierreForzado() {
  document.getElementById('login-btn-cerrar-sesion').classList.add('hidden');
  document.getElementById('login-btn').classList.remove('hidden');
  mostrarLogin('Usa tu cuenta corporativa autorizada', false);
}

// ── Login por RUT (trabajadores, sin cuenta de Google) ─────────────────
// Entrada aparte y mucho más chica que el resto de la app: un trabajador
// que entra así SOLO puede ver y firmar sus Charlas pendientes (ver
// APPS_SCRIPT_WEBAPP_SUBCONTRATISTAS.js → misPendientesFirmar/
// firmarPendiente) — nunca ve el dashboard, los módulos ni nada del resto
// de la app. A propósito no hay contraseña ni token, es el mismo nivel de
// fricción mínimo que pidió el cliente.
//
// Dos formas de llegar acá:
// 1. Desde la pantalla de login (nadie inició sesión con Google todavía) —
//    ver abrirLoginRut(). La sesión se guarda en sessionStorage (se pierde
//    al cerrar la pestaña) para que un refresh de la página no la borre.
// 2. Desde DENTRO de la app, con una cuenta de Google ya conectada (ver
//    abrirLoginRutDesdeApp) — pasa cuando alguien le presta su celular/
//    tablet a un trabajador para que firme sin tener que cerrar sesión de
//    Google. Acá NO se toca sessionStorage (rutFlowDesdeApp=true): la
//    sesión de RUT queda solo en memoria y, al salir, se vuelve a mostrar
//    la app tal cual estaba, en vez de ir a la pantalla de login.
const RUT_SESION_KEY = 'rutTrabajadorSesion';
const RUT_SESION_NOMBRE_KEY = 'rutTrabajadorNombre';
let rutSesionActual = null;
let rutNombreActual = null;
let rutFlowDesdeApp = false;
let estadoAppAntesDeRut = null;
let rutPendientesActuales = [];
let pendienteFirmandoId = null;

function abrirLoginRut() {
  document.getElementById('login-screen').classList.add('hidden');
  // El botón "Continuar" es type="submit" — el listener genérico anti-doble-
  // clic (ver más arriba) lo deja "Guardando..." y deshabilitado después de
  // cada intento, y como esta pantalla no se abre con openPanel() nadie lo
  // reactivaba: al querer entrar con OTRO RUT después, el botón quedaba
  // pegado. Se reactiva acá, cada vez que se vuelve a mostrar esta pantalla.
  reactivarBotonesGuardar(document.getElementById('rut-login-screen'));
  document.getElementById('rut-login-screen').classList.remove('hidden');
}
// Botón "Firmar documentos" dentro de la app ya logueada (menú de Sesión,
// junto a "Cerrar sesión") — oculta la app sin cerrar la sesión de Google,
// y la deja lista para restaurar tal cual al terminar.
function abrirLoginRutDesdeApp() {
  reactivarBotonesGuardar(document.getElementById('rut-login-screen'));
  rutFlowDesdeApp = true;
  estadoAppAntesDeRut = {
    main: !document.getElementById('main').classList.contains('hidden'),
    desktopSidebar: !document.getElementById('desktop-sidebar').classList.contains('dt-oculto'),
    desktopMain: !document.getElementById('desktop-main').classList.contains('dt-oculto'),
    subcontratistaRoot: !document.getElementById('subcontratista-root').classList.contains('hidden'),
  };
  document.getElementById('main').classList.add('hidden');
  document.getElementById('desktop-sidebar').classList.add('dt-oculto');
  document.getElementById('desktop-main').classList.add('dt-oculto');
  document.getElementById('subcontratista-root').classList.add('hidden');
  document.getElementById('rut-login-screen').classList.remove('hidden');
}
function restaurarAppTrasRut() {
  if (estadoAppAntesDeRut) {
    document.getElementById('main').classList.toggle('hidden', !estadoAppAntesDeRut.main);
    document.getElementById('desktop-sidebar').classList.toggle('dt-oculto', !estadoAppAntesDeRut.desktopSidebar);
    document.getElementById('desktop-main').classList.toggle('dt-oculto', !estadoAppAntesDeRut.desktopMain);
    document.getElementById('subcontratista-root').classList.toggle('hidden', !estadoAppAntesDeRut.subcontratistaRoot);
  }
  rutFlowDesdeApp = false;
  estadoAppAntesDeRut = null;
}
function cerrarLoginRut() {
  document.getElementById('rut-login-screen').classList.add('hidden');
  if (rutFlowDesdeApp) { restaurarAppTrasRut(); return; }
  document.getElementById('login-screen').classList.remove('hidden');
}

// ============================================================
// PORTAL DE FISCALIZACIÓN DT (Ordinario 767/2023, Pilar 3) — acceso
// público, sin cuenta en la app, por RUT de la empresa inspeccionada. Ver
// buscarDocumentosFiscalizacion/ratificarComoFiscalizador en
// APPS_SCRIPT_WEBAPP_SUBCONTRATISTAS.js para el detalle de cómo se
// resuelven los 5 requisitos del Ordinario.
// ============================================================
let fiscalizacionRutActual = null; // el propio RUT del fiscalizador — se reusa al ratificar, sin pedirlo de nuevo
let fiscalizacionDocActual = null; // {tipo, idDocumento, titulo} del documento que se está ratificando
let fiscalizacionTienePinActual = false; // si ese RUT de fiscalizador ya tiene un PIN creado (de la última búsqueda)
// El toast de éxito dura unos segundos y, si justo coincide con la vuelta a
// esta pantalla, es fácil no alcanzar a verlo — sin ninguna marca
// persistente, ratificar se sentía como que "no hacía nada" aunque sí
// quedaba guardado (confirmado por el cliente revisando el Sheet). Se deja
// un check visible en la tarjeta de cada documento ya ratificado EN ESTA
// BÚSQUEDA (se resetea en cada búsqueda nueva — no hace falta pedirle al
// servidor el historial completo de ratificaciones para esto).
let fiscalizacionEmpresaActual = '';
let fiscalizacionDocumentosActuales = [];
let fiscalizacionRatificadosSet = new Set();
function abrirFiscalizacion() {
  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('fiscalizacion-hint').textContent = ' ';
  // Mismo caso que abrirLoginRut/mostrarConsentimientoRut: el botón de
  // submit puede haber quedado "Guardando..." de un intento anterior.
  reactivarBotonesGuardar(document.getElementById('fiscalizacion-screen'));
  document.getElementById('fiscalizacion-screen').classList.remove('hidden');
}
function cerrarFiscalizacion() {
  document.getElementById('fiscalizacion-screen').classList.add('hidden');
  document.getElementById('login-screen').classList.remove('hidden');
}
async function onBuscarFiscalizacion(ev) {
  ev.preventDefault();
  const f = ev.target;
  const hint = document.getElementById('fiscalizacion-hint');
  hint.textContent = '';
  f.querySelector('button[type="submit"]').classList.add('hidden');
  document.getElementById('fiscalizacion-spinner').classList.remove('hidden');
  try {
    fiscalizacionRutActual = f.rutFiscalizador.value.trim();
    const resp = await llamarWebAppSubcontratista('buscarDocumentosFiscalizacion', {
      rutFiscalizador: fiscalizacionRutActual,
      rutEmpresa: f.rutEmpresa.value.trim(),
      fechaDesde: f.fechaDesde.value || '',
      fechaHasta: f.fechaHasta.value || '',
    });
    if (!resp.empresaEncontrada) {
      hint.textContent = 'No se encontró ninguna empresa con ese RUT.';
      return;
    }
    fiscalizacionTienePinActual = !!resp.tienePin;
    fiscalizacionEmpresaActual = resp.empresaEncontrada;
    fiscalizacionDocumentosActuales = resp.documentos || [];
    fiscalizacionRatificadosSet = new Set();
    document.getElementById('fiscalizacion-screen').classList.add('hidden');
    renderFiscalizacionResultados(fiscalizacionEmpresaActual, fiscalizacionDocumentosActuales);
    document.getElementById('fiscalizacion-resultados-screen').classList.remove('hidden');
  } catch (e) {
    hint.textContent = e.message;
  } finally {
    f.querySelector('button[type="submit"]').classList.remove('hidden');
    reactivarBotonesGuardar(f);
    document.getElementById('fiscalizacion-spinner').classList.add('hidden');
  }
}
function renderFiscalizacionResultados(empresa, documentos) {
  document.getElementById('fiscalizacion-empresa-titulo').textContent = empresa;
  document.getElementById('fiscalizacion-resultados-sub').textContent =
    documentos.length ? documentos.length + ' documento(s) encontrado(s)' : 'Sin documentos en ese rango';
  document.getElementById('fiscalizacion-resultados-lista').innerHTML = documentos.length ? documentos.map(d => {
    const yaRatificado = fiscalizacionRatificadosSet.has(d.idDocumento);
    return `
    <div class="rut-pendiente-card">
      <div class="rut-pendiente-tema">${esc(d.titulo)}</div>
      <div class="rut-pendiente-sub">${esc(d.fecha)}</div>
      ${d.hash ? `<div class="rut-pendiente-sub" style="font-family:monospace; font-size:11px; word-break:break-all;" title="${esc(d.hash)}">SHA-256: ${esc(d.hash.slice(0,16))}…</div>` : ''}
      <div style="display:flex; gap:8px; margin-top:8px;">
        ${d.pdfLink ? `<a href="${esc(d.pdfLink)}" target="_blank" rel="noopener" class="rut-pendiente-btn" style="text-decoration:none; text-align:center; display:block;">Ver / Imprimir</a>` : ''}
        ${yaRatificado
          ? '<span class="badge green" style="align-self:center;">✓ Ratificado por ti</span>'
          : `<button type="button" class="rut-pendiente-btn" style="background:transparent; box-shadow:none; border:1.5px solid var(--accent); color:var(--accent);" onclick="abrirRatificarFiscalizacion('${esc(d.tipo)}','${esc(d.idDocumento)}','${esc(d.titulo)}')">Ratificar</button>`}
      </div>
    </div>`;
  }).join('') : '<div class="rut-pendientes-vacio">No hay documentos de esta empresa en ese rango de fechas.</div>';
}
function volverABusquedaFiscalizacion() {
  document.getElementById('fiscalizacion-resultados-screen').classList.add('hidden');
  abrirFiscalizacion();
}
function abrirRatificarFiscalizacion(tipo, idDocumento, titulo) {
  fiscalizacionDocActual = { tipo, idDocumento, titulo };
  document.getElementById('fiscalizacion-firmar-titulo').textContent = titulo;
  document.getElementById('fiscalizacion-firmar-nombre').value = '';
  document.getElementById('fiscalizacion-pin-nuevo').value = '';
  document.getElementById('fiscalizacion-pin-nuevo-confirmar').value = '';
  document.getElementById('fiscalizacion-pin-ingresar').value = '';
  document.getElementById('fiscalizacion-firmar-hint').textContent = ' ';
  document.getElementById('fiscalizacion-pin-crear-wrap').classList.toggle('hidden', fiscalizacionTienePinActual);
  document.getElementById('fiscalizacion-pin-ingresar-wrap').classList.toggle('hidden', !fiscalizacionTienePinActual);
  document.getElementById('fiscalizacion-resultados-screen').classList.add('hidden');
  document.getElementById('fiscalizacion-firmar-screen').classList.remove('hidden');
  const btn = document.querySelector('#fiscalizacion-firmar-screen .login-btn');
  btn.disabled = false; btn.textContent = 'Ratificar y firmar';
}
function cerrarFiscalizacionFirmar() {
  document.getElementById('fiscalizacion-firmar-screen').classList.add('hidden');
  document.getElementById('fiscalizacion-resultados-screen').classList.remove('hidden');
}
async function onRatificarFiscalizacion() {
  const hint = document.getElementById('fiscalizacion-firmar-hint');
  hint.textContent = '';
  const btn = document.querySelector('#fiscalizacion-firmar-screen .login-btn');
  const restaurar = marcarBotonCargando(btn, 'Enviando...');
  try {
    const nombre = document.getElementById('fiscalizacion-firmar-nombre').value.trim();
    let pin;
    if (!fiscalizacionTienePinActual) {
      const nuevo = document.getElementById('fiscalizacion-pin-nuevo').value.trim();
      const confirmarPin = document.getElementById('fiscalizacion-pin-nuevo-confirmar').value.trim();
      if (!/^[0-9]{4,6}$/.test(nuevo)) { hint.textContent = 'El PIN debe tener entre 4 y 6 números'; return; }
      if (nuevo !== confirmarPin) { hint.textContent = 'Los dos PIN no coinciden'; return; }
      await llamarWebAppSubcontratista('crearPinFiscalizador', { rutFiscalizador: fiscalizacionRutActual, nombreFiscalizador: nombre, pin: nuevo });
      fiscalizacionTienePinActual = true;
      pin = nuevo;
    } else {
      pin = document.getElementById('fiscalizacion-pin-ingresar').value.trim();
      if (!/^[0-9]{4,6}$/.test(pin)) { hint.textContent = 'Ingresa tu PIN'; return; }
    }
    await llamarWebAppSubcontratista('ratificarComoFiscalizador', {
      rutFiscalizador: fiscalizacionRutActual,
      nombreFiscalizador: nombre,
      tipoDocumento: fiscalizacionDocActual.tipo,
      idDocumento: fiscalizacionDocActual.idDocumento,
      tituloDocumento: fiscalizacionDocActual.titulo,
      pin,
    });
    fiscalizacionRatificadosSet.add(fiscalizacionDocActual.idDocumento);
    renderFiscalizacionResultados(fiscalizacionEmpresaActual, fiscalizacionDocumentosActuales);
    toast('Documento ratificado ✓', 'ok');
    cerrarFiscalizacionFirmar();
  } catch (e) {
    hint.textContent = e.message;
  } finally { restaurar(); }
}

async function onLoginRut(ev) {
  ev.preventDefault();
  const f = ev.target;
  const rut = f.rut.value.trim();
  const hint = document.getElementById('login-rut-hint');
  hint.textContent = '';
  f.querySelector('button[type="submit"]').classList.add('hidden');
  document.getElementById('login-rut-spinner').classList.remove('hidden');
  try {
    const resp = await llamarWebAppSubcontratista('verificarTrabajadorPorRut', { rut });
    if (!resp.encontrado) {
      hint.textContent = 'No encontramos ese RUT. Revisa que esté bien escrito.';
      return;
    }
    rutSesionActual = rut;
    rutNombreActual = resp.nombre;
    if (!rutFlowDesdeApp) {
      sessionStorage.setItem(RUT_SESION_KEY, rut);
      sessionStorage.setItem(RUT_SESION_NOMBRE_KEY, resp.nombre);
    }
    if (!resp.consentimiento) { mostrarConsentimientoRut(); return; }
    await continuarTrasConsentimiento(resp);
  } catch (e) {
    hint.textContent = e.message;
  } finally {
    f.querySelector('button[type="submit"]').classList.remove('hidden');
    // El listener genérico anti-doble-clic deja el botón deshabilitado y
    // con texto "Guardando..." apenas se envía el form — si el RUT no se
    // encontró (o cualquier otro error) y la persona se queda en esta
    // misma pantalla para corregirlo, hay que reactivarlo acá mismo.
    // abrirLoginRut() solo lo reactivaba al volver a ABRIR la pantalla,
    // no cuando el error pasa sin salir de ella — por eso quedaba pegado.
    reactivarBotonesGuardar(f);
    document.getElementById('login-rut-spinner').classList.add('hidden');
  }
}
function cerrarSesionRut() {
  sessionStorage.removeItem(RUT_SESION_KEY);
  sessionStorage.removeItem(RUT_SESION_NOMBRE_KEY);
  rutSesionActual = null;
  rutNombreActual = null;
  document.getElementById('rut-pendientes-screen').classList.add('hidden');
  document.getElementById('rut-consentimiento-screen').classList.add('hidden');
  document.getElementById('rut-correo-screen').classList.add('hidden');
  document.getElementById('rut-crear-pin-screen').classList.add('hidden');
  if (rutFlowDesdeApp) { restaurarAppTrasRut(); return; }
  document.getElementById('login-screen').classList.remove('hidden');
}
function mostrarConsentimientoRut() {
  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('rut-login-screen').classList.add('hidden');
  const chk = document.getElementById('chk-consentimiento-rut');
  if (chk) chk.checked = false;
  document.getElementById('consentimiento-rut-hint').textContent = ' ';
  // El botón "Aceptar y continuar" es type="submit" — el listener genérico
  // anti-doble-clic (ver más arriba) lo deja "Guardando..." y deshabilitado
  // después de cada intento, y como esta pantalla no se abre con openPanel()
  // nadie lo reactivaba (mismo caso ya resuelto en abrirLoginRut). Se
  // reactiva acá, cada vez que se vuelve a mostrar esta pantalla.
  reactivarBotonesGuardar(document.getElementById('rut-consentimiento-screen'));
  document.getElementById('rut-consentimiento-screen').classList.remove('hidden');
}
// Después del consentimiento (recién aceptado o ya dado antes), decide cuál
// de las 2 pantallas que faltan mostrar — correo personal (si no tiene ni
// declaró "sin correo": exigencia DT Fase 1, para el envío automático del
// comprobante) o crear PIN — o, si ya tiene todo, los pendientes directo.
async function continuarTrasConsentimiento(resp) {
  if (!resp.correo && !resp.sinCorreo) { mostrarCorreoRut(); return; }
  if (!resp.tienePin) { await mostrarCodigoPinRut(); return; }
  await mostrarPendientesRut();
}
async function onAceptarConsentimientoRut(ev) {
  ev.preventDefault();
  const hint = document.getElementById('consentimiento-rut-hint');
  hint.textContent = '';
  const f = ev.target;
  f.querySelector('button[type="submit"]').classList.add('hidden');
  document.getElementById('consentimiento-rut-spinner').classList.remove('hidden');
  try {
    await llamarWebAppSubcontratista('registrarConsentimientoRut', { rut: rutSesionActual });
    document.getElementById('rut-consentimiento-screen').classList.add('hidden');
    // Se vuelve a consultar fresco si ya tiene correo/PIN — no basta con lo
    // que trajo la verificación de RUT original, porque esta misma pantalla
    // de consentimiento puede haberse mostrado minutos después.
    const resp = await llamarWebAppSubcontratista('verificarTrabajadorPorRut', { rut: rutSesionActual });
    await continuarTrasConsentimiento(resp);
  } catch (e) {
    hint.textContent = e.message;
  } finally {
    f.querySelector('button[type="submit"]').classList.remove('hidden');
    // El listener genérico anti-doble-clic deja el botón deshabilitado y
    // con texto "Guardando..." apenas se envía el form (antes de que corra
    // este handler) — si hubo un error, hay que reactivarlo acá mismo para
    // que se pueda reintentar sin salir y volver a entrar. Antes quedaba
    // pegado en "Guardando..." para siempre.
    reactivarBotonesGuardar(f);
    document.getElementById('consentimiento-rut-spinner').classList.add('hidden');
  }
}
// Correo personal: se pide una sola vez, entre el consentimiento y crear el
// PIN, si el trabajador no tiene uno registrado ni declaró "sin correo"
// (exigencia DT Fase 1 — sin esto nunca le llegaría el comprobante firmado).
function mostrarCorreoRut() {
  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('rut-login-screen').classList.add('hidden');
  document.getElementById('rut-consentimiento-screen').classList.add('hidden');
  document.getElementById('correo-rut-nuevo').value = '';
  document.getElementById('correo-rut-nuevo').disabled = false;
  document.getElementById('chk-sin-correo-rut').checked = false;
  document.getElementById('correo-rut-hint').textContent = ' ';
  reactivarBotonesGuardar(document.getElementById('rut-correo-screen'));
  document.getElementById('rut-correo-screen').classList.remove('hidden');
}
async function onGuardarCorreoRut(ev) {
  ev.preventDefault();
  const hint = document.getElementById('correo-rut-hint');
  hint.textContent = '';
  const f = ev.target;
  f.querySelector('button[type="submit"]').classList.add('hidden');
  document.getElementById('correo-rut-spinner').classList.remove('hidden');
  try {
    const correo = document.getElementById('correo-rut-nuevo').value.trim();
    const sinCorreo = document.getElementById('chk-sin-correo-rut').checked;
    if (!sinCorreo && !correo) { hint.textContent = 'Ingresa tu correo (o marca que no tienes)'; return; }
    await llamarWebAppSubcontratista('registrarCorreoTrabajador', { rut: rutSesionActual, correo, sinCorreo });
    document.getElementById('rut-correo-screen').classList.add('hidden');
    const resp = await llamarWebAppSubcontratista('verificarTrabajadorPorRut', { rut: rutSesionActual });
    if (!resp.tienePin) { await mostrarCodigoPinRut(); return; }
    await mostrarPendientesRut();
  } catch (e) {
    hint.textContent = e.message;
  } finally {
    f.querySelector('button[type="submit"]').classList.remove('hidden');
    reactivarBotonesGuardar(f);
    document.getElementById('correo-rut-spinner').classList.add('hidden');
  }
}
// Código de verificación por correo, entre el correo y crear el PIN —
// exigencia del Ordinario 767/2023 DT (ver enviarCodigoPin/verificarCodigoPin
// en Apps Script): sin esto, cualquiera que supiera el RUT de un trabajador
// podría "enrolarlo" (crearle un PIN a su nombre) sin que esa persona esté
// de verdad ahí.
async function mostrarCodigoPinRut() {
  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('rut-login-screen').classList.add('hidden');
  document.getElementById('rut-consentimiento-screen').classList.add('hidden');
  document.getElementById('rut-correo-screen').classList.add('hidden');
  document.getElementById('codigo-pin-rut').value = '';
  document.getElementById('codigo-pin-rut-hint').textContent = ' ';
  reactivarBotonesGuardar(document.getElementById('codigo-pin-rut-screen'));
  document.getElementById('codigo-pin-rut-screen').classList.remove('hidden');
  await reenviarCodigoPinRut();
}
async function reenviarCodigoPinRut() {
  const hint = document.getElementById('codigo-pin-rut-hint');
  hint.textContent = 'Enviando código...';
  try {
    const resp = await llamarWebAppSubcontratista('enviarCodigoPin', { rut: rutSesionActual });
    hint.textContent = 'Te enviamos un código a ' + resp.correo;
  } catch (e) {
    hint.textContent = e.message === 'SIN_CORREO'
      ? 'No tienes un correo registrado — vuelve a entrar con tu RUT para registrarlo.'
      : e.message;
  }
}
async function onVerificarCodigoPinRut(ev) {
  ev.preventDefault();
  const hint = document.getElementById('codigo-pin-rut-hint');
  const f = ev.target;
  f.querySelector('button[type="submit"]').classList.add('hidden');
  document.getElementById('codigo-pin-rut-spinner').classList.remove('hidden');
  try {
    const codigo = document.getElementById('codigo-pin-rut').value.trim();
    await llamarWebAppSubcontratista('verificarCodigoPin', { rut: rutSesionActual, codigo });
    document.getElementById('codigo-pin-rut-screen').classList.add('hidden');
    mostrarCrearPinRut();
  } catch (e) {
    hint.textContent = e.message;
  } finally {
    f.querySelector('button[type="submit"]').classList.remove('hidden');
    reactivarBotonesGuardar(f);
    document.getElementById('codigo-pin-rut-spinner').classList.add('hidden');
  }
}
// Reemplaza el dibujo a mano por un PIN de 4-6 dígitos (a pedido del
// cliente, mismo enfoque que la app de referencia que mandó) — se crea
// una sola vez, acá, entre el consentimiento y ver los pendientes.
function mostrarCrearPinRut() {
  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('rut-login-screen').classList.add('hidden');
  document.getElementById('rut-consentimiento-screen').classList.add('hidden');
  document.getElementById('rut-correo-screen').classList.add('hidden');
  document.getElementById('pin-rut-nuevo').value = '';
  document.getElementById('pin-rut-nuevo-confirmar').value = '';
  document.getElementById('crear-pin-rut-hint').textContent = ' ';
  reactivarBotonesGuardar(document.getElementById('rut-crear-pin-screen'));
  document.getElementById('rut-crear-pin-screen').classList.remove('hidden');
}
async function onCrearPinRut(ev) {
  ev.preventDefault();
  const hint = document.getElementById('crear-pin-rut-hint');
  hint.textContent = '';
  const f = ev.target;
  // Las validaciones van DENTRO del try/finally (no antes, con un return
  // suelto) — el listener genérico anti-doble-clic ya dejó el botón
  // deshabilitado/"Guardando..." apenas se envió el form, y un return
  // antes del finally lo habría dejado pegado así para siempre (mismo bug
  // ya resuelto una vez en el consentimiento — ver reactivarBotonesGuardar).
  f.querySelector('button[type="submit"]').classList.add('hidden');
  document.getElementById('crear-pin-rut-spinner').classList.remove('hidden');
  try {
    const pin = document.getElementById('pin-rut-nuevo').value.trim();
    const confirmar = document.getElementById('pin-rut-nuevo-confirmar').value.trim();
    if (!/^[0-9]{4,6}$/.test(pin)) { hint.textContent = 'El PIN debe tener entre 4 y 6 números'; return; }
    if (pin !== confirmar) { hint.textContent = 'Los dos PIN no coinciden'; return; }
    await llamarWebAppSubcontratista('crearPinTrabajador', { rut: rutSesionActual, pin });
    document.getElementById('rut-crear-pin-screen').classList.add('hidden');
    await mostrarPendientesRut();
  } catch (e) {
    hint.textContent = e.message;
  } finally {
    f.querySelector('button[type="submit"]').classList.remove('hidden');
    reactivarBotonesGuardar(f);
    document.getElementById('crear-pin-rut-spinner').classList.add('hidden');
  }
}
async function mostrarPendientesRut() {
  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('rut-login-screen').classList.add('hidden');
  document.getElementById('rut-consentimiento-screen').classList.add('hidden');
  document.getElementById('rut-correo-screen').classList.add('hidden');
  document.getElementById('rut-crear-pin-screen').classList.add('hidden');
  const nombre = rutNombreActual || '';
  document.getElementById('rut-pendientes-saludo').textContent = 'Hola, ' + (nombre.split(' ')[0] || nombre);
  document.getElementById('rut-pendientes-screen').classList.remove('hidden');
  await cargarPendientesRut();
}
async function cargarPendientesRut() {
  const rut = rutSesionActual;
  const lista = document.getElementById('rut-pendientes-lista');
  lista.innerHTML = '<div class="rut-pendientes-vacio">Cargando...</div>';
  try {
    const { pendientes } = await llamarWebAppSubcontratista('misPendientesFirmar', { rut });
    rutPendientesActuales = pendientes;
    if (pendientes.length === 0) {
      lista.innerHTML = '<div class="rut-pendientes-vacio">No tienes documentos pendientes por firmar 🎉</div>';
      return;
    }
    lista.innerHTML = pendientes.map(p => `
      <div class="rut-pendiente-card">
        <div class="rut-pendiente-tema">${TIPOS_DOCUMENTO_PENDIENTE[p.tipo] ? esc(TIPOS_DOCUMENTO_PENDIENTE[p.tipo]) + ': ' : ''}${esc(p.titulo)}</div>
        <div class="rut-pendiente-sub">${esc(p.obra)}${p.fecha ? ' · ' + esc(p.fecha) : ''}${p.responsable ? ' · ' + esc(p.responsable) : ''}</div>
        <button type="button" class="rut-pendiente-btn" onclick="abrirFirmarPendiente('${esc(p.idDocumento)}')">Firmar</button>
      </div>`).join('');
  } catch (e) {
    lista.innerHTML = `<div class="rut-pendientes-vacio">${esc(e.message)}</div>`;
  }
}
function abrirFirmarPendiente(idDocumento) {
  const p = rutPendientesActuales.find(x => x.idDocumento === idDocumento);
  if (!p) return;
  pendienteFirmandoId = idDocumento;
  document.getElementById('firmar-pendiente-info').innerHTML =
    `<strong>${esc(p.titulo)}</strong><br>${esc(p.obra)}${p.fecha ? ' · ' + esc(p.fecha) : ''}`;
  document.getElementById('pin-firmar-pendiente').value = '';
  openPanel('panel-firmar-pendiente');
}
// Marca un botón suelto (type="button", no pasa por el listener genérico
// anti-doble-clic de los submit — ver más arriba) como "cargando" mientras
// dura una operación async, para que quede claro que el clic sí se
// registró en vez de no mostrar nada. Devuelve una función para
// restaurarlo (llamarla siempre, éxito o error).
function marcarBotonCargando(btn, textoCargando) {
  const original = btn.textContent;
  btn.disabled = true;
  btn.textContent = textoCargando;
  return () => { btn.disabled = false; btn.textContent = original; };
}
async function onFirmarPendiente() {
  const pin = document.getElementById('pin-firmar-pendiente').value.trim();
  if (!/^[0-9]{4,6}$/.test(pin)) { toast('Ingresa tu PIN', 'error'); return; }
  const rut = rutSesionActual;
  const restaurar = marcarBotonCargando(document.querySelector('#panel-firmar-pendiente .btn-add'), 'Enviando...');
  try {
    await llamarWebAppSubcontratista('firmarPendiente', { idDocumento: pendienteFirmandoId, rut, pin });
    toast('Firma enviada ✓', 'ok');
    document.getElementById('pin-firmar-pendiente').value = '';
    closePanel('panel-firmar-pendiente');
    await cargarPendientesRut();
  } catch (e) { toast(e.message, 'error'); }
  finally { restaurar(); }
}

// pdf-lib.min.js (≈525KB) solo hace falta al generar un PDF (Charla, DIAT,
// Investigación, HCR) — antes se cargaba en un <script> bloqueante en TODA
// carga de la app. Se carga bajo demanda, una sola vez, justo antes del
// primer uso real.
let pdfLibPromise = null;
function cargarPdfLib() {
  if (window.PDFLib) return Promise.resolve(window.PDFLib);
  if (!pdfLibPromise) {
    pdfLibPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'vendor/pdf-lib.min.js';
      s.onload = () => resolve(window.PDFLib);
      s.onerror = () => { pdfLibPromise = null; reject(new Error('No se pudo cargar pdf-lib')); };
      document.head.appendChild(s);
    });
  }
  return pdfLibPromise;
}
// Si dos operaciones piden token casi al mismo tiempo con el token vencido
// (típico al subir varios documentos seguidos: cada subida llama
// ensureToken por su cuenta), un segundo llamado ANTES de que el primero
// termine pisaba tokenClient.callback del primero — Google solo guarda un
// callback a la vez, así que la promesa del primer llamado nunca se
// resolvía y esa subida quedaba pegada para siempre. Ahora, si ya hay un
// refresh en curso, todos los llamados esperan esa MISMA promesa en vez de
// pedir uno nuevo cada uno.
let ensureTokenPromise = null;
async function ensureToken() {
  if (tokenValido()) return;
  if (ensureTokenPromise) return ensureTokenPromise;
  ensureTokenPromise = new Promise((resolve, reject) => {
    if (!tokenClient) { reject(new Error('Sesión no iniciada')); return; }
    // Si Google nunca llama al callback (ej. cookies de terceros bloqueadas,
    // o el refresh silencioso falla sin avisar) la promesa quedaba pegada
    // para siempre y cualquier acción que dependiera de ella (como subir un
    // documento) se veía "cargando" sin parar, sin ningún error — recién al
    // recargar la página se notaba que no se había guardado nada. Un timeout
    // de resguardo convierte ese cuelgue silencioso en un error explícito.
    const timeoutId = setTimeout(() => {
      reject(new Error('No se pudo renovar la sesión. Vuelve a cargar la página e inicia sesión de nuevo.'));
    }, 15000);
    const prevCb = tokenClient.callback;
    tokenClient.callback = (resp) => {
      clearTimeout(timeoutId);
      tokenClient.callback = prevCb;
      if (resp.error) { reject(new Error(resp.error)); return; }
      saveToken(resp.access_token, resp.expires_in || 3600);
      resolve();
    };
    const savedEmail = localStorage.getItem(EMAIL_KEY) || '';
    tokenClient.requestAccessToken({ prompt: '', login_hint: savedEmail });
  }).finally(() => { ensureTokenPromise = null; });
  return ensureTokenPromise;
}
function authHeader() { return { Authorization: 'Bearer ' + accessToken }; }

// ── Sheets API ───────────────────────────────────────────────
function friendlyErr(status, body) {
  let msg = ''; try { msg = JSON.parse(body).error.message; } catch (e) {}
  if (status === 403) return 'Sin permiso sobre el Sheet/Drive. Verifica que tu cuenta tenga acceso de Editor.';
  if (status === 401) return 'Sesión expirada. Vuelve a iniciar sesión.';
  if (status === 404) return 'No se encontró la hoja o carpeta (revisa los IDs en config.js).';
  return `Error ${status} de Google${msg ? ': ' + msg : ''}`;
}
async function fetchSheet(range) {
  await ensureToken();
  const url = `${SHEETS_BASE}/${CONFIG.SHEET_ID}/values/${encodeURIComponent(range)}`;
  const res = await fetch(url, { headers: authHeader() });
  if (!res.ok) throw new Error(friendlyErr(res.status, await res.text()));
  return (await res.json()).values || [];
}
// Trae varios rangos en una sola llamada HTTP (values:batchGet) en vez de
// una request por hoja — cargarTodo() pedía hasta 11 hojas por separado;
// agrupadas así el arranque de la app pasa de ~11 round-trips a 1 sola.
async function fetchSheetsBatch(ranges) {
  await ensureToken();
  const query = ranges.map(r => `ranges=${encodeURIComponent(r)}`).join('&');
  const url = `${SHEETS_BASE}/${CONFIG.SHEET_ID}/values:batchGet?${query}`;
  const res = await fetch(url, { headers: authHeader() });
  if (!res.ok) throw new Error(friendlyErr(res.status, await res.text()));
  const data = await res.json();
  return ranges.map((r, i) => (data.valueRanges[i] && data.valueRanges[i].values) || []);
}
async function appendSheet(range, values) {
  await ensureToken();
  const url = `${SHEETS_BASE}/${CONFIG.SHEET_ID}/values/${encodeURIComponent(range)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeader() },
    body: JSON.stringify({ range, majorDimension: 'ROWS', values }),
  });
  if (!res.ok) throw new Error(friendlyErr(res.status, await res.text()));
  const data = await res.json();
  // Google Sheets le pega el formato del encabezado (verde/negrita) a
  // cualquier fila nueva agregada por la API — no es algo de una sola vez
  // (crearHoja en APPS_SCRIPT_INIT.js limpia lo ya existente, pero cada
  // fila NUEVA sale igual verde). Se limpia acá, en cada append, sin
  // esperar la respuesta (es solo estética — no debe demorar el guardado
  // ni bloquear si falla).
  if (data.updates && data.updates.updatedRange) limpiarFormatoFilaNueva(data.updates.updatedRange);
  return data;
}

// Alternativa a appendSheet para hojas donde una fila corrida de columna
// sale particularmente cara (ej. USUARIOS: una fila corrida deja a esa
// cuenta sin acceso, o peor, filtrando datos de otra empresa). appendSheet
// le pide a la API que ADIVINE en qué fila/columna insertar según el
// contenido de la hoja — visto en la práctica, esa adivinanza a veces
// falla y la fila nueva queda corrida varias columnas (caso real: filas de
// USUARIOS con el Email en la columna D en vez de A). Acá, en cambio, se
// calcula la fila exacta leyendo solo la columna A (rápido, una sola
// columna) y se escribe ahí con actualizarRangoSheet (PUT a un rango
// explícito, sin nada que adivinar).
async function appendSheetDeterministico(hoja, columnaFinalLetra, filas) {
  const colA = await fetchSheet(`'${hoja}'!A:A`);
  const filaInicio = colA.length + 1;
  const filaFin = filaInicio + filas.length - 1;
  await actualizarRangoSheet(`'${hoja}'!A${filaInicio}:${columnaFinalLetra}${filaFin}`, filas);
}

// Actualiza un rango ya existente en el lugar (en vez de agregar una fila
// nueva) — para datos donde solo debe quedar UN registro vigente por algo
// (ej. la matriz IPER vigente de una obra, ver guardarArchivoMatrizIper),
// a diferencia de appendSheet que siempre suma una fila más.
async function actualizarRangoSheet(range, values) {
  await ensureToken();
  const url = `${SHEETS_BASE}/${CONFIG.SHEET_ID}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`;
  const res = await fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeader() },
    body: JSON.stringify({ range, majorDimension: 'ROWS', values }),
  });
  if (!res.ok) throw new Error(friendlyErr(res.status, await res.text()));
}

// Borra una fila completa de una hoja (usado por Subcontratistas para
// eliminar un documento — ver onEliminarDocSubcontratista). Nada más en la
// app borra filas hoy: todo lo demás es agregar filas nuevas o editar una
// celda existente, así que esto queda genérico por si otro módulo necesita
// lo mismo más adelante.
async function eliminarFilaSheet(nombreHoja, fila) {
  await ensureToken();
  const ids = await obtenerSheetIds();
  const sheetId = ids[nombreHoja];
  if (sheetId == null) throw new Error('No se encontró la hoja ' + nombreHoja);
  const res = await fetch(`${SHEETS_BASE}/${CONFIG.SHEET_ID}:batchUpdate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeader() },
    body: JSON.stringify({
      requests: [{ deleteDimension: { range: { sheetId, dimension: 'ROWS', startIndex: fila - 1, endIndex: fila } } }],
    }),
  });
  if (!res.ok) throw new Error(friendlyErr(res.status, await res.text()));
}

// Mapa nombre-de-hoja → sheetId numérico (la API de formato lo pide por
// ID, no por nombre) — se pide una sola vez y se reutiliza.
let sheetIdsCache = null;
async function obtenerSheetIds() {
  if (sheetIdsCache) return sheetIdsCache;
  await ensureToken();
  const url = `${SHEETS_BASE}/${CONFIG.SHEET_ID}?fields=sheets.properties(sheetId,title)`;
  const res = await fetch(url, { headers: authHeader() });
  if (!res.ok) throw new Error(friendlyErr(res.status, await res.text()));
  const data = await res.json();
  sheetIdsCache = {};
  data.sheets.forEach(s => { sheetIdsCache[s.properties.title] = s.properties.sheetId; });
  return sheetIdsCache;
}
async function limpiarFormatoFilaNueva(updatedRange) {
  try {
    const m = /^'?([^'!]+)'?!([A-Za-z]+)(\d+)(?::([A-Za-z]+)(\d+))?$/.exec(updatedRange);
    if (!m) return;
    const nombreHoja = m[1], filaInicio = m[3], filaFin = m[5] || m[3];
    const ids = await obtenerSheetIds();
    const sheetId = ids[nombreHoja];
    if (sheetId == null) return;
    await ensureToken();
    await fetch(`${SHEETS_BASE}/${CONFIG.SHEET_ID}:batchUpdate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeader() },
      body: JSON.stringify({
        requests: [{
          repeatCell: {
            range: { sheetId, startRowIndex: parseInt(filaInicio, 10) - 1, endRowIndex: parseInt(filaFin, 10) },
            cell: { userEnteredFormat: {
              backgroundColor: { red: 1, green: 1, blue: 1 },
              textFormat: { foregroundColor: { red: 0, green: 0, blue: 0 }, bold: false },
            } },
            fields: 'userEnteredFormat(backgroundColor,textFormat)',
          },
        }],
      }),
    });
  } catch (e) { console.warn('No se pudo limpiar el formato de la fila nueva', e); }
}

// ── Drive API — carpetas y subida de archivos ──────────────────
// Guarda la PROMESA (no el id ya resuelto) apenas se pide una carpeta —
// así, si dos subidas piden la misma carpeta nueva casi al mismo tiempo
// (ej. las dos primeras subidas de una empresa recién creada), la segunda
// espera el mismo resultado en vez de buscar/crear la carpeta por su
// cuenta, lo que antes podía terminar en dos carpetas duplicadas con el
// mismo nombre.
let driveFolderCache = {};

function findOrCreateFolder(name, parentId) {
  const key = parentId + '/' + name;
  if (driveFolderCache[key]) return driveFolderCache[key];
  const promesa = (async () => {
    await ensureToken();
    const q = encodeURIComponent(`'${parentId}' in parents and name='${name}' and mimeType='application/vnd.google-apps.folder' and trashed=false`);
    const searchRes = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)`, { headers: authHeader() });
    if (!searchRes.ok) throw new Error(friendlyErr(searchRes.status, await searchRes.text()));
    const data = await searchRes.json();
    if (data.files && data.files.length > 0) return data.files[0].id;

    const boundary = 'lstpr_' + Date.now();
    const metadata = JSON.stringify({ name, mimeType: 'application/vnd.google-apps.folder', parents: [parentId] });
    const body = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n--${boundary}--`;
    const createRes = await fetch(`${DRIVE_UP}/files?uploadType=multipart`, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + accessToken, 'Content-Type': 'multipart/related; boundary=' + boundary },
      body,
    });
    if (!createRes.ok) throw new Error(friendlyErr(createRes.status, await createRes.text()));
    const folder = await createRes.json();
    return folder.id;
  })();
  driveFolderCache[key] = promesa;
  promesa.catch(() => { delete driveFolderCache[key]; });
  return promesa;
}

async function getModuloFolder(nombreModulo) {
  return findOrCreateFolder(nombreModulo, CONFIG.DRIVE_ROOT_FOLDER);
}
// Carpeta personal del trabajador (Trabajadores/{nombre}/) — ahí quedan juntos
// todos sus archivos (foto, contrato, examen de altura, firmas de EPP, etc.)
// en vez de mezclados con los de todos los demás en carpetas por tipo de dato.
async function getTrabajadorFolder(nombreTrabajador) {
  const raiz = await getModuloFolder('Trabajadores');
  return findOrCreateFolder(nombreTrabajador, raiz);
}
// Carpeta de un trabajador dentro de OTRO módulo cualquiera (Root/{modulo}/{nombre}/)
// — ej. Root/Entrega de EPP/{nombre}/, para módulos que quieren su propia
// carpeta de primer nivel en vez de compartir Root/Trabajadores/.
async function getCarpetaTrabajadorEnModulo(nombreModulo, nombreTrabajador) {
  const raiz = await getModuloFolder(nombreModulo);
  return findOrCreateFolder(nombreTrabajador, raiz);
}

// Sube un archivo (File o Blob) a una carpeta de Drive ya resuelta, con el
// nombre exacto indicado. Devuelve {id, name, link}
async function subirBytesADrive(fileOrBlob, folderId, fileName) {
  await ensureToken();
  toast('Subiendo archivo...');
  const mimeType = fileOrBlob.type || 'application/octet-stream';

  const b64 = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(fileOrBlob);
  });

  const boundary = 'lstpr_' + Date.now();
  const metadata = JSON.stringify({ name: fileName, parents: [folderId] });
  const body = [
    '--' + boundary, 'Content-Type: application/json; charset=UTF-8', '', metadata,
    '--' + boundary, 'Content-Type: ' + mimeType, 'Content-Transfer-Encoding: base64', '', b64,
    '--' + boundary + '--'
  ].join('\r\n');

  const res = await fetch(`${DRIVE_UP}/files?uploadType=multipart`, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + accessToken, 'Content-Type': 'multipart/related; boundary=' + boundary },
    body,
  });
  if (!res.ok) throw new Error(friendlyErr(res.status, await res.text()));
  const result = await res.json();
  toast('Archivo subido ✓', 'ok');
  return { id: result.id, name: result.name, link: `https://drive.google.com/file/d/${result.id}/view` };
}
// Sube un archivo (File o Blob) a una carpeta de Drive ya resuelta, con un
// nombre generado a partir de un prefijo + fecha/hora. Devuelve {id, name, link}
async function uploadFileToFolder(fileOrBlob, folderId, prefixName, ext) {
  const fecha = new Date().toLocaleDateString('es-CL').replace(/\//g, '-');
  const hora = new Date().toTimeString().slice(0,5).replace(':','');
  const extension = ext || (fileOrBlob.name ? fileOrBlob.name.split('.').pop() : 'jpg');
  const fileName = `${prefixName}_${fecha}_${hora}.${extension}`;
  return subirBytesADrive(fileOrBlob, folderId, fileName);
}
// Manda un archivo a la papelera de Drive a partir del link guardado en el
// Sheet (".../file/d/ID/view") — se usa recién movido, no borrado
// permanente, para poder recuperarlo desde Drive si alguien se equivoca al
// eliminar (ver onEliminarDocSubcontratista).
async function trashArchivoDrive(link) {
  const m = /\/d\/([a-zA-Z0-9_-]+)/.exec(link || '');
  if (!m) return;
  await ensureToken();
  await fetch(`https://www.googleapis.com/drive/v3/files/${m[1]}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...authHeader() },
    body: JSON.stringify({ trashed: true }),
  });
}
// Sube un archivo a una subcarpeta del módulo (Root/{nombreModulo}/)
async function uploadFile(fileOrBlob, nombreModulo, prefixName, ext) {
  const folderId = await getModuloFolder(nombreModulo);
  return uploadFileToFolder(fileOrBlob, folderId, prefixName, ext);
}
// Sube un archivo a la carpeta personal del trabajador (Root/Trabajadores/{nombre}/)
async function uploadFileTrabajador(fileOrBlob, nombreTrabajador, prefixName, ext) {
  const folderId = await getTrabajadorFolder(nombreTrabajador);
  return uploadFileToFolder(fileOrBlob, folderId, prefixName, ext);
}
// Sube un archivo a la carpeta de un trabajador dentro de OTRO módulo
// (Root/{modulo}/{nombre}/) — ver getCarpetaTrabajadorEnModulo.
async function uploadFileTrabajadorEnModulo(fileOrBlob, nombreModulo, nombreTrabajador, prefixName, ext) {
  const folderId = await getCarpetaTrabajadorEnModulo(nombreModulo, nombreTrabajador);
  return uploadFileToFolder(fileOrBlob, folderId, prefixName, ext);
}
// Carpeta de cada subcontratista (Root/Subcontratistas/{empresa}/) — mismo
// Drive que usa el resto de la app (así lo pidió el cliente); el
// aislamiento entre empresas es a nivel de la interfaz y de a quién se le
// entrega el correo/USUARIOS, igual que ya funciona hoy el resto de la app.
// Adentro, una subcarpeta por cada documento del checklist (ej. "Política
// SSO", "Miper", "Exámenes ocupacionales...") — antes todo quedaba suelto
// directo en la carpeta de la empresa, mezclado, y era difícil separar
// después. `subcarpeta` es opcional (Control de herramientas, que no tiene
// un ítem fijo, sube directo a la carpeta de la empresa).
async function getSubcontratistaFolder(empresa, subcarpeta) {
  const raiz = await getModuloFolder('Subcontratistas');
  const carpetaEmpresa = await findOrCreateFolder(empresa, raiz);
  if (!subcarpeta) return carpetaEmpresa;
  return findOrCreateFolder(subcarpeta, carpetaEmpresa);
}
async function uploadFileSubcontratista(fileOrBlob, empresa, prefixName, subcarpeta) {
  const folderId = await getSubcontratistaFolder(empresa, subcarpeta);
  const up = await uploadFileToFolder(fileOrBlob, folderId, prefixName);
  // Best-effort: si por lo que sea falla compartir no se aborta la subida
  // (el archivo ya quedó subido y el admin igual lo puede ver) — ver
  // compartirArchivoConEmpresa más abajo.
  compartirArchivoConEmpresa(up.id, empresa).catch(() => {});
  return up;
}
// Carpeta propia de cada trabajador DENTRO de la carpeta del subcontratista
// (Root/Subcontratistas/{empresa}/Trabajadores/{nombre}/) — a diferencia de
// getSubcontratistaFolder (una subcarpeta por ÍTEM del checklist,
// compartida entre todos los trabajadores), esto agrupa por TRABAJADOR, para
// los archivos sueltos que un subcontratista quiera subir por cada uno,
// sin ningún ítem obligatorio (ver docsRespaldoTrabajador/
// onSubirRespaldoTrabajador más abajo).
async function getSubcontratistaTrabajadorFolder(empresa, nombreTrabajador) {
  const carpetaEmpresa = await getSubcontratistaFolder(empresa);
  const carpetaTrabajadores = await findOrCreateFolder('Trabajadores', carpetaEmpresa);
  return findOrCreateFolder(nombreTrabajador, carpetaTrabajadores);
}
async function uploadFileSubcontratistaTrabajador(fileOrBlob, empresa, nombreTrabajador, prefixName) {
  const folderId = await getSubcontratistaTrabajadorFolder(empresa, nombreTrabajador);
  const up = await uploadFileToFolder(fileOrBlob, folderId, prefixName);
  compartirArchivoConEmpresa(up.id, empresa).catch(() => {});
  return up;
}
// Una subcarpeta más por ÍTEM, DENTRO de la carpeta propia del trabajador
// (Trabajadores/{nombre}/{ítem}/) — la usa el checklist fijo por
// trabajador (ver DOCS_TRABAJADOR, filaChecklistSubcontratista/bloqueDocTrabajador), a
// pedido explícito del cliente para que esos documentos no queden
// mezclados con los de otros trabajadores (que es lo que pasaba antes, al
// reusar getSubcontratistaFolder sin más: una carpeta por ítem compartida
// entre toda la empresa).
async function getSubcontratistaTrabajadorItemFolder(empresa, nombreTrabajador, item) {
  const carpetaTrabajador = await getSubcontratistaTrabajadorFolder(empresa, nombreTrabajador);
  return findOrCreateFolder(item, carpetaTrabajador);
}
async function uploadFileSubcontratistaTrabajadorItem(fileOrBlob, empresa, nombreTrabajador, item, prefixName) {
  const folderId = await getSubcontratistaTrabajadorItemFolder(empresa, nombreTrabajador, item);
  const up = await uploadFileToFolder(fileOrBlob, folderId, prefixName);
  compartirArchivoConEmpresa(up.id, empresa).catch(() => {});
  return up;
}
// Comparte un archivo recién subido en Subcontratistas — SOLO lectura —
// con las cuentas de esa empresa dadas de alta como subcontratista. Antes
// el "Ver" de un documento era un link de Drive que solo abría si la
// cuenta tenía permiso sobre TODA la carpeta (lo cual, si era permiso de
// Editor, también le permitía borrar el archivo directo desde Drive —
// ver onEliminarDocSubcontratista); compartiendo el archivo puntual como
// lector alcanza para abrirlo sin necesitar (ni poder abusar de) acceso a
// la carpeta entera. El Reglamento global (__GLOBAL__) se comparte con
// TODAS las cuentas subcontratista, de cualquier empresa.
async function compartirArchivoConEmpresa(fileId, empresa) {
  const correos = [...new Set(
    (empresa === '__GLOBAL__'
      ? allUsuarios.filter(u => u.rol === 'subcontratista')
      : allUsuarios.filter(u => normalizarEmpresa(u.empresa) === normalizarEmpresa(empresa) && u.rol === 'subcontratista')
    ).map(u => u.correo).filter(Boolean)
  )];
  if (!correos.length) return;
  await ensureToken();
  for (const correo of correos) {
    try {
      await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}/permissions?sendNotificationEmail=false`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeader() },
        body: JSON.stringify({ type: 'user', role: 'reader', emailAddress: correo }),
      });
    } catch (e) { console.warn('No se pudo compartir el archivo con ' + correo, e); }
  }
}

// Normaliza un nombre de empresa SOLO para compararlo (nunca para guardarlo
// ni mostrarlo) — quita espacios de más al inicio/final, junta espacios
// dobles y pasa a minúscula. Mismo criterio que normalizarEmpresa en
// APPS_SCRIPT_WEBAPP_SUBCONTRATISTAS.js — un caso real: dos cuentas
// subcontratista con "SEJEM" en USUARIOS que a simple vista se veían
// idénticas, pero una de las dos celdas tenía un espacio de más, así que
// esa cuenta veía "Sin trabajadores" aunque los datos sí existían.
function normalizarEmpresa(e) { return (e || '').toString().trim().replace(/\s+/g, ' ').toLowerCase(); }
// ── Importar trabajadores desde el Excel de "Listado de trabajadores" ──
// Deja el RUT solo con dígitos y el dígito verificador (sin puntos, guión
// ni espacios, en mayúscula) para poder comparar dos RUT escritos distinto
// — mismo criterio que normalizarRut en APPS_SCRIPT_WEBAPP_SUBCONTRATISTAS.js.
function normalizarRutCliente(rut) { return (rut || '').toString().toUpperCase().replace(/[^0-9K]/g, ''); }
// Quita tildes/mayúsculas/espacios de un encabezado de columna para poder
// reconocerlo aunque la planilla real lo haya escrito distinto (ej. "Rut"
// vs "RUT", "Fecha Ingreso" vs "Fecha de ingreso").
function normalizarHeaderExcel(s) {
  return (s || '').toString().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
}
function indiceColumnaExcel(headers, candidatos) {
  const normalizados = headers.map(normalizarHeaderExcel);
  for (const c of candidatos) {
    const idx = normalizados.indexOf(normalizarHeaderExcel(c));
    if (idx !== -1) return idx;
  }
  return -1;
}
// Muchas planillas reales no empiezan con la fila de encabezados: traen
// antes 2-3 filas de título/metadata (ej. "LISTADO DE TRABAJADORES",
// "Empresa: ...", "Obra: ..."). Se busca entre las primeras `maxFilas` la
// primera fila que tenga tanto "Nombre" como "RUT" reconocibles, en vez de
// asumir siempre que es la fila 0 — devuelve su índice, o -1 si ninguna
// de esas primeras filas calza.
function buscarFilaEncabezadosExcel(filas, maxFilas) {
  const limite = Math.min(filas.length, maxFilas || 10);
  for (let i = 0; i < limite; i++) {
    const headers = filas[i];
    if (indiceColumnaExcel(headers, ['Nombre', 'Nombre completo', 'Nombre trabajador']) !== -1
      && indiceColumnaExcel(headers, ['RUT', 'Rut']) !== -1) return i;
  }
  return -1;
}
// xlsx.full.min.js (SheetJS, ≈860KB) solo hace falta para leer el Excel de
// "Listado de trabajadores" — se carga bajo demanda, una sola vez, justo
// antes del primer uso real (mismo criterio que cargarPdfLib más arriba).
// Antes esto se hacía subiendo el archivo a Drive pidiéndole que lo
// convirtiera a una Hoja de Google y leyendo esa hoja con la API de Sheets
// (3 llamadas de red de más, encima de la subida real del documento) —
// además de no llegar a confirmarse funcionando, esa vuelta extra hacía la
// subida notablemente más lenta y "pegada", lo que invitaba a reintentar de
// más (la causa más probable de ver el mismo documento subido varias
// veces). Parsearlo directo en el navegador no necesita Drive para nada.
let xlsxLibPromise = null;
function cargarXlsxLib() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  if (!xlsxLibPromise) {
    xlsxLibPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'vendor/xlsx.full.min.js';
      s.onload = () => resolve(window.XLSX);
      s.onerror = () => { xlsxLibPromise = null; reject(new Error('No se pudo cargar la librería de lectura de Excel')); };
      document.head.appendChild(s);
    });
  }
  return xlsxLibPromise;
}
// Lee un archivo Excel (o CSV — XLSX.read detecta el formato solo con el
// contenido, sin importar la extensión) y devuelve sus filas como array de
// arrays (fila 0 = encabezados) — mismo formato que antes devolvía la API
// de Sheets.
async function leerFilasExcel(fileOrBlob) {
  const XLSX = await cargarXlsxLib();
  const buffer = await fileOrBlob.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const primeraHoja = wb.SheetNames[0];
  if (!primeraHoja) return [];
  return XLSX.utils.sheet_to_json(wb.Sheets[primeraHoja], { header: 1, defval: '', blankrows: false });
}
// Patrón de RUT chileno (con o sin puntos, con guión antes del dígito
// verificador) — se usa para reconocer trabajadores en archivos que no
// traen una tabla real para XLSX.read (ej. un PDF), buscando el patrón
// directamente en el texto en vez de depender de columnas/encabezados.
const PATRON_RUT = /\b(\d{1,2}(?:\.?\d{3}){2}-[\dkK])\b/;
// Agrupa los fragmentos de texto de una página de PDF (ya vienen ordenados
// de arriba hacia abajo, izquierda a derecha — ver extraerTextoPdfJs) en
// "renglones" (misma fila visual, aunque el PDF la haya partido en varios
// fragmentos de texto) y arma el texto completo de cada uno, para poder
// buscar el RUT línea por línea igual que se leería la tabla a simple
// vista.
function agruparRenglonesPdf(items) {
  const renglones = [];
  for (const it of items) {
    const anterior = renglones[renglones.length - 1];
    if (anterior && Math.abs(anterior.y - it.y) < 3) anterior.items.push(it);
    else renglones.push({ y: it.y, items: [it] });
  }
  return renglones.map(r => r.items.sort((a, b) => a.x - b.x).map(it => it.texto).join(' '));
}
// Último recurso cuando el archivo de "Listado de trabajadores" no es un
// Excel/CSV legible — cada subcontratista entrega esto en el formato que
// tiene a mano, no siempre el mismo, a veces un PDF. Busca el patrón de
// RUT chileno en cada línea de texto extraída del PDF (ver
// extraerTextoPdfJs, ya usado en otras partes de la app) y, si lo
// encuentra, toma el texto que viene ANTES en esa misma línea como el
// nombre. Solo cuenta una coincidencia si ese texto "antes del RUT" tiene
// pinta real de nombre (al menos 2 palabras, solo letras) — mejor omitir
// un trabajador que crear uno con datos basura. No sirve para PDFs
// escaneados (una imagen, sin texto real seleccionable) — eso necesitaría
// reconocimiento óptico (OCR), que esta app no hace.
async function leerFilasPdfListado(fileOrBlob) {
  const bytes = new Uint8Array(await fileOrBlob.arrayBuffer());
  const paginas = await extraerTextoPdfJs(bytes);
  const filas = [['Nombre', 'RUT']];
  for (const items of paginas) {
    for (const linea of agruparRenglonesPdf(items)) {
      const m = PATRON_RUT.exec(linea);
      if (!m) continue;
      const nombre = linea.slice(0, m.index)
        .replace(/^\s*\d+[.)]?\s*/, '') // quita un número de orden al inicio ("1.", "3", etc.)
        .replace(/\s+/g, ' ').trim();
      const palabras = nombre.split(' ').filter(Boolean);
      if (palabras.length < 2 || !/^[a-zA-ZÀ-ÿ\s.'-]+$/.test(nombre)) continue;
      filas.push([nombre, m[1]]);
    }
  }
  return filas;
}
// Punto de entrada único: intenta leer el archivo del ítem "Listado de
// trabajadores" sea cual sea su formato, en vez de exigir una extensión en
// particular — las empresas subcontratistas no siempre entregan el mismo
// tipo de archivo. Primero como planilla (Excel/CSV, que es lo más común);
// si eso no encuentra nada reconocible y el archivo es un PDF, se
// reintenta con el método de texto (ver leerFilasPdfListado). Cualquier
// archivo que no calce con ninguno de los dos (ej. una imagen, un Word)
// simplemente no deja nada para leer — el documento igual queda guardado
// aparte, esto solo afecta el alta automática.
async function leerFilasListado(fileOrBlob) {
  try {
    const filas = await leerFilasExcel(fileOrBlob);
    if (buscarFilaEncabezadosExcel(filas, 10) !== -1) return filas;
  } catch (e) { /* no es una planilla legible — se intenta como PDF abajo */ }
  const esPdf = fileOrBlob.type === 'application/pdf' || /\.pdf$/i.test(fileOrBlob.name || '');
  if (esPdf) {
    try { return await leerFilasPdfListado(fileOrBlob); }
    catch (e) { console.warn('No se pudo leer el PDF de "Listado de trabajadores"', e); }
  }
  return [];
}
// Da de alta en TRABAJADORES a cada fila del Excel que traiga al menos
// Nombre y RUT, saltándose los que ya existen para esa empresa (comparando
// por RUT normalizado) para no duplicar si se vuelve a subir el mismo
// listado o uno con gente repetida. Columnas reconocidas por el NOMBRE del
// encabezado (no por posición, ver indiceColumnaExcel) — si el archivo no
// se puede leer, o no trae ni "Nombre" ni "RUT" como encabezado, no se da
// de alta a nadie (el archivo igual queda guardado como documento, esto
// solo afecta el alta automática) y se avisa con sinLeer:true; el motivo
// real queda en la consola del navegador para poder diagnosticarlo.
async function importarListadoTrabajadores(fileOrBlob, empresa) {
  let filas;
  try { filas = await leerFilasListado(fileOrBlob); }
  catch (e) { console.warn('No se pudo leer el archivo de "Listado de trabajadores"', e); return { creados: 0, omitidos: 0, sinLeer: true }; }
  if (!filas.length) return { creados: 0, omitidos: 0, sinLeer: true };

  const filaEncabezados = buscarFilaEncabezadosExcel(filas, 10);
  if (filaEncabezados === -1) {
    console.warn('El archivo de "Listado de trabajadores" no trae columnas "Nombre" y "RUT" reconocibles en sus primeras 10 filas. Primeras filas leídas:', filas.slice(0, 10));
    return { creados: 0, omitidos: 0, sinLeer: true };
  }
  const headers = filas[filaEncabezados];
  const iNombre = indiceColumnaExcel(headers, ['Nombre', 'Nombre completo', 'Nombre trabajador']);
  const iRut = indiceColumnaExcel(headers, ['RUT', 'Rut']);
  const iCargo = indiceColumnaExcel(headers, ['Cargo']);
  const iObra = indiceColumnaExcel(headers, ['Obra']);
  const iFechaIngreso = indiceColumnaExcel(headers, ['Fecha de ingreso', 'Fecha ingreso']);
  const iCorreo = indiceColumnaExcel(headers, ['Correo', 'Email', 'Correo electrónico']);

  const existentes = new Set(allTrabajadores.filter(t => normalizarEmpresa(t.empresa) === normalizarEmpresa(empresa)).map(t => normalizarRutCliente(t.rut)));
  let n = allTrabajadores.length + 1;
  const nuevas = [];
  let omitidos = 0;
  for (const fila of filas.slice(filaEncabezados + 1)) {
    const nombre = (fila[iNombre] || '').toString().trim();
    const rut = (fila[iRut] || '').toString().trim();
    if (!nombre || !rut) continue;
    const rutNorm = normalizarRutCliente(rut);
    if (existentes.has(rutNorm)) { omitidos++; continue; }
    existentes.add(rutNorm);
    nuevas.push([
      n++, nombre, rut, iCargo !== -1 ? (fila[iCargo] || '').toString().trim() : '', empresa,
      iFechaIngreso !== -1 ? (fila[iFechaIngreso] || '').toString().trim() : '', 'Activo', '', new Date().toLocaleString('es-CL'),
      iObra !== -1 ? (fila[iObra] || '').toString().trim() : '', '', '', '', '', '', '',
      '', '', '', '', '', '', '', '', '', '',
      iCorreo !== -1 ? (fila[iCorreo] || '').toString().trim() : '', '', ''
    ]);
  }
  if (nuevas.length) await appendSheet(`'${CONFIG.SHEET_TRABAJADORES}'!A:AC`, nuevas);
  return { creados: nuevas.length, omitidos, sinLeer: false };
}

// Llama a la Web App de Apps Script (ver APPS_SCRIPT_WEBAPP_SUBCONTRATISTAS.js)
// para cuentas subcontratistas SIN acceso directo al Sheet/Drive — el
// script corre siempre con los permisos de quien lo desplegó, así que esta
// llamada no necesita ningún token ni scope de Google por parte de quien
// la hace. Content-Type "text/plain" a propósito (no "application/json"):
// Apps Script no responde al preflight OPTIONS que el navegador manda
// para JSON, así que hay que mandarlo como "simple request" para evitar
// el error de CORS.
async function llamarWebAppSubcontratista(accion, datos, _esReintento) {
  if (!CONFIG.SUBCONTRATISTAS_WEBAPP_URL) throw new Error('Falta configurar SUBCONTRATISTAS_WEBAPP_URL en config.js');
  // Clave de idempotencia: se genera UNA sola vez por llamada (si el
  // reintento de abajo se dispara, "datos" es el MISMO objeto, así que
  // viaja la misma clave) — permite que el servidor reconozca "esto ya lo
  // procesé" si el corte de conexión pasó DESPUÉS de que el archivo/fila
  // ya había quedado guardado, evitando que el reintento automático lo
  // suba/agregue por segunda vez. Ver yaProcesado en
  // APPS_SCRIPT_WEBAPP_SUBCONTRATISTAS.js.
  if (!datos.idemKey) {
    datos.idemKey = (crypto.randomUUID ? crypto.randomUUID() : (Date.now() + '_' + Math.random().toString(36).slice(2)));
  }
  // Sin timeout, un archivo grande (ej. el Excel de "Listado de
  // trabajadores") o un cold-start lento de Apps Script podían dejar este
  // fetch colgado indefinidamente: no hay error, el botón se queda en
  // "Subiendo..." para siempre y recién al recargar la página se nota que
  // nunca se guardó nada. 90s de margen (la subida en sí puede tardar con
  // archivos grandes en base64) antes de abortar con un error explícito.
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 90000);
  let res;
  try {
    res = await fetch(CONFIG.SUBCONTRATISTAS_WEBAPP_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ accion, correo: userEmail, ...datos }),
      signal: controller.signal,
    });
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('La solicitud tardó demasiado y se canceló. Si el archivo es muy pesado, prueba con uno más liviano o revisa tu conexión.');
    // Un "Failed to fetch" acá (reportado en consola como bloqueado por
    // CORS) no es casi nunca un problema real de configuración — es Apps
    // Script respondiendo de forma rara justo cuando se le pide una
    // llamada a los pocos milisegundos de la anterior (típico al cargar
    // la app: primero verificarAcceso, enseguida listarDocumentos). Un
    // reintento único, con un respiro breve, resuelve esto casi siempre;
    // si vuelve a fallar ahí sí es un problema de conexión real.
    if (!_esReintento) {
      await new Promise((r) => setTimeout(r, 1500));
      return llamarWebAppSubcontratista(accion, datos, true);
    }
    throw new Error('No se pudo conectar con el servidor de Subcontratistas. Revisa tu conexión e inténtalo de nuevo en un momento.');
  } finally {
    clearTimeout(timeoutId);
  }
  if (!res.ok) throw new Error('Error ' + res.status + ' llamando a la Web App de Subcontratistas');
  const data = await res.json();
  if (data.error) throw new Error(data.error);
  return data;
}

// Trae todo lo necesario para mostrar la pantalla de una cuenta
// subcontratista por proxy en UN solo viaje de red en vez de tres seguidos
// (verificarAcceso → listarDocumentos → listarTrabajadores) — cada viaje a
// Apps Script tiene un costo fijo de varios cientos de ms (a veces más de
// 1s) aparte de lo que tarde en sí, así que tres uno detrás de otro se
// notaban mucho en el tiempo de carga. Intenta primero la acción combinada
// "cargarInicial" (ver APPS_SCRIPT_WEBAPP_SUBCONTRATISTAS.js); si el
// despliegue activo todavía es una versión vieja que no la reconoce
// ("Acción desconocida"), cae sola al camino anterior — pero con las dos
// llamadas de datos en PARALELO (no dependen una de la otra) en vez de
// seguidas, así igual mejora mientras no se redespliegue el script.
// Reconstruye las filas de SUBCONTRATISTAS que le competen a una cuenta
// proxy (no tiene acceso directo al Sheet para traerlas todas) — una por
// cada empresa de misEmpresasSubcontratista (normalmente una sola, pero un
// mismo correo puede estar autorizado en más de una — ver
// onAgregarCorreoSubcontratista). "fila" queda null a propósito: nada en el
// camino proxy escribe por número de fila (ver actualizarContactoLaboral,
// que resuelve la fila del lado del servidor por nombre de empresa), a
// diferencia del camino directo (ver rowToSubcontratista) donde sí hace
// falta para editarRutSubcontratista.
function allSubcontratistasDesdeProxy(empresas, subInfoPorEmpresa) {
  return (empresas || []).map(u => {
    const info = (subInfoPorEmpresa && subInfoPorEmpresa[u.empresa]) || null;
    return { fila: null, empresa: u.empresa, fechaAlta: '', rut: (info && info.rut) || '',
      correoContacto: (info && info.correoContacto) || '', telefonoContacto: (info && info.telefonoContacto) || '',
      tipo: (info && info.tipo) || '' };
  });
}
async function cargarDatosProxySubcontratista() {
  try {
    const r = await llamarWebAppSubcontratista('cargarInicial', {});
    // Cuenta "rrhh" sin acceso directo al Sheet (ver buscarUsuarioRrhh en
    // APPS_SCRIPT_WEBAPP_SUBCONTRATISTAS.js) — a diferencia de
    // subcontratista, trae TODAS las empresas y SOLO los documentos de
    // Documentación laboral de cualquiera de ellas, cada uno con su número
    // de fila real del Sheet ya incluido (ver rowToSubDocProxyRrhh).
    if (r.modo === 'rrhh') {
      return { modo: 'rrhh', soloLectura: !!r.soloLectura, subcontratistasFilas: r.subcontratistas || [], documentosFilas: r.documentos || [], trabajadoresFilas: r.trabajadores || [] };
    }
    if (!r.subcontratista) return { subcontratista: false };
    // "empresas" (plural, ver cargarInicial) es la forma nueva — soporta un
    // mismo correo autorizado en más de una empresa (ver
    // onAgregarCorreoSubcontratista). Si la Web App redesplegada todavía
    // devuelve la forma vieja (singular "empresa"/"area"/"subInfo", de
    // antes de esa función), se envuelve acá mismo para que el resto del
    // código (cargarTodo) solo tenga que conocer la forma plural.
    const empresas = r.empresas || [{ empresa: r.empresa, area: r.area || '' }];
    const subInfoPorEmpresa = r.subInfoPorEmpresa || (r.subInfo ? { [r.empresa]: r.subInfo } : {});
    return { subcontratista: true, modo: 'subcontratista', empresas, documentosFilas: r.documentos || [], trabajadoresFilas: r.trabajadores || [], subInfoPorEmpresa };
  } catch (e) {
    if (!/Acci[oó]n desconocida/i.test(e.message || '')) throw e;
  }
  // Camino viejo de respaldo (Web App sin redesplegar todavía): solo
  // soporta cuentas subcontratista en UNA empresa, no rrhh ni varias
  // empresas por correo — una cuenta rrhh, o un correo en más de una
  // empresa, que lleguen hasta acá simplemente no encuentran acceso
  // completo hasta que se redespliegue.
  const chequeo = await llamarWebAppSubcontratista('verificarAcceso', {});
  if (!chequeo.subcontratista) return { subcontratista: false };
  const [docs, trab] = await Promise.all([
    llamarWebAppSubcontratista('listarDocumentos', { empresa: chequeo.empresa }),
    llamarWebAppSubcontratista('listarTrabajadores', { empresa: chequeo.empresa }),
  ]);
  // Versión vieja de la Web App (sin redesplegar todavía), sin "subInfo": el
  // contacto laboral simplemente queda "Sin registrar" hasta que se
  // redespliegue — no bloquea el resto.
  return { subcontratista: true, modo: 'subcontratista', empresas: [{ empresa: chequeo.empresa, area: chequeo.area || '' }], documentosFilas: docs.filas, trabajadoresFilas: trab.filas, subInfoPorEmpresa: {} };
}

// Registra "actividad" de una cuenta subcontratista — a pedido del cliente,
// que quiere que la "Última conexión" que ve el admin (ver
// renderSubcontratistaDetalleHTML) sea lo más fiel posible a uso real, no
// solo al momento exacto de iniciar sesión. Se llama tanto al cargar datos
// (cargarTodo) como con CUALQUIER clic dentro de la app mientras la cuenta
// esté en modo subcontratista (ver el listener global más abajo), con un
// mínimo de 5 minutos entre registros para no escribir en el Sheet en cada
// toque de pantalla. Nunca usa await desde quien la llama ni bloquea nada
// si falla — es puramente informativo.
let ultimaActividadSubcontratistaRegistrada = 0;
function registrarActividadSubcontratista() {
  if (!miEmpresaSubcontratista) return;
  const ahora = Date.now();
  if (ahora - ultimaActividadSubcontratistaRegistrada < 5 * 60 * 1000) return;
  ultimaActividadSubcontratistaRegistrada = ahora;
  if (subcontratistaUsaProxy) {
    llamarWebAppSubcontratista('registrarConexion', { empresa: miEmpresaSubcontratista }).catch(() => {});
  } else if (miFilaEnUsuarios) {
    actualizarRangoSheet(`'${CONFIG.SHEET_USUARIOS}'!E${miFilaEnUsuarios}`, [[new Date().toLocaleString('es-CL')]]).catch(() => {});
  }
}
document.addEventListener('click', registrarActividadSubcontratista, { capture: true });

// ── UI helpers ───────────────────────────────────────────────
function splash(pct, hint) {
  const fill = document.getElementById('splash-progress');
  if (!fill) return;
  if (pct > 0) fill.classList.remove('splash-waiting');
  fill.style.width = pct + '%';
  if (hint) document.getElementById('splash-hint').textContent = hint;
}

function toast(msg, type) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = 'toast' + (type ? ' ' + type : '');
  el.classList.remove('hidden');
  clearTimeout(el._t);
  clearTimeout(el._t2);
  // Entra con un fadeup (ver @keyframes); antes se iba de golpe (display:none
  // directo) — ahora también se despide con un fundido simétrico
  // (".cerrando", ver style.css) antes de ocultarse de verdad.
  el._t = setTimeout(() => {
    el.classList.add('cerrando');
    el._t2 = setTimeout(() => { el.classList.add('hidden'); el.classList.remove('cerrando'); }, 220);
  }, 2600);
  // Si el guardado falló, el botón "Guardando..." (ver el listener de
  // submit más arriba) se reactiva para que el usuario pueda reintentar.
  if (type === 'error') reactivarBotonesGuardar();
}
// ── Íconos SVG minimalistas (mismo estilo de línea que la app de Flota) ──
const ICONS = {
  inspecciones: '<svg viewBox="0 0 24 24" fill="none"><rect x="6" y="4" width="12" height="17" rx="2" stroke="currentColor" stroke-width="1.7"/><path d="M9 4V3.5A1.5 1.5 0 0 1 10.5 2h3A1.5 1.5 0 0 1 15 3.5V4" stroke="currentColor" stroke-width="1.7"/><path d="M9 12.5l1.8 1.8L15 10.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 17h6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  incidentes: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 3 2 20h20L12 3Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 9.5v4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="17" r="1" fill="currentColor"/></svg>',
  procedimientos: '<svg viewBox="0 0 24 24" fill="none"><path d="M7 3h7l4 4v14H7Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M14 3v4h4" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M9.5 12h6M9.5 15.5h6M9.5 8.5h2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  epp: '<svg viewBox="0 0 24 24" fill="none"><path d="M4 16.5a8 8 0 0 1 16 0" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M12 6.5v3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><rect x="2" y="16.5" width="20" height="3" rx="1.3" stroke="currentColor" stroke-width="1.7"/></svg>',
  trabajadores: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="7.5" r="3.5" stroke="currentColor" stroke-width="1.8"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  charlas: '<svg viewBox="0 0 24 24" fill="none"><path d="M4 5h16v11H9l-4 4v-4H4Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M8 9h8M8 12.3h5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  hcr: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 3 2 20h20L12 3Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M9.5 16h5M12 9v4.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  camara: '<svg viewBox="0 0 24 24" fill="none"><path d="M4 8a1 1 0 0 1 1-1h2l1.2-2h7.6L17 7h2a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.4" stroke="currentColor" stroke-width="1.7"/></svg>',
  documento: '<svg viewBox="0 0 24 24" fill="none"><path d="M7 3h7l4 4v14H7Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M14 3v4h4" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  firma: '<svg viewBox="0 0 24 24" fill="none"><path d="M4 17c2.5-1 4.5-1 6.5 0s4.5 1 6.5 0" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M6 13.5 15 4.5a1.7 1.7 0 0 1 2.4 2.4L8.4 15.9l-3 0.7.6-3.1Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/></svg>',
  obra: '<svg viewBox="0 0 24 24" fill="none"><path d="M4 21V8l6-4 6 4v13" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M14 21v-7h6v7" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M8 10h.01M12 10h.01M8 14h.01M12 14h.01M8 18h.01M12 18h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  lupa: '<svg viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="1.8"/><path d="M21 21l-4.3-4.3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  carpeta: '<svg viewBox="0 0 24 24" fill="none"><path d="M3 6.5a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v9.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
  hoja: '<svg viewBox="0 0 24 24" fill="none"><rect x="4" y="3.5" width="16" height="17" rx="2" stroke="currentColor" stroke-width="1.7"/><path d="M4 9h16M4 14.5h16M9.5 9v11.5" stroke="currentColor" stroke-width="1.5"/></svg>',
  subcontratistas: '<svg viewBox="0 0 24 24" fill="none"><path d="M4 21V6a1 1 0 0 1 1-1h6v16" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M11 10.5h8a1 1 0 0 1 1 1V21h-9" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M7 8h.01M7 11h.01M7 14h.01M7 17h.01M14.5 13.5h.01M14.5 16.5h.01M17.5 13.5h.01M17.5 16.5h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  refrescar: '<svg viewBox="0 0 24 24" fill="none"><path d="M4 12a8 8 0 0 1 13.66-5.66M20 12a8 8 0 0 1-13.66 5.66" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M17 3v4h-4M7 21v-4h4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  salir: '<svg viewBox="0 0 24 24" fill="none"><path d="M9 21H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 17l5-5-5-5M21 12H9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  programapersonalizado: '<svg viewBox="0 0 24 24" fill="none"><rect x="4" y="4" width="16" height="17" rx="2" stroke="currentColor" stroke-width="1.7"/><path d="M8 2.5v3M16 2.5v3" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M4 9.5h16" stroke="currentColor" stroke-width="1.5"/><path d="M8 13.5l2 2 4-4.2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  miper: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 2 3 6.5v6C3 17 6.9 20.7 12 22c5.1-1.3 9-5 9-9.5v-6L12 2Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 8v5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="16" r="1" fill="currentColor"/></svg>',
  capacitacion: '<svg viewBox="0 0 24 24" fill="none"><path d="M2 8l10-4 10 4-10 4L2 8Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M6 10.5V16c0 1.4 2.7 3 6 3s6-1.6 6-3v-5.5" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M21 8v6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.7"/><path d="M8 12.3l2.5 2.5L16 9.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  alerta: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 3 2 20h20L12 3Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 9.5v4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="17" r="1" fill="currentColor"/></svg>',
  correo: '<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" stroke-width="1.7"/><path d="m4 7 8 6 8-6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  cumpleanos: '<svg viewBox="0 0 24 24" fill="none"><rect x="4" y="13" width="16" height="7" rx="1.5" stroke="currentColor" stroke-width="1.7"/><path d="M4 16.5c1.3.9 2.2-.8 3.5 0s2.2-.8 3.5 0 2.2-.8 3.5 0 2.2-.8 3.5 0" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 13V9.5M12 13V8M16 13V9.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M8 9.5c-.9-.5-.9-1.4 0-2M12 8c-.9-.5-.9-1.4 0-2M16 9.5c-.9-.5-.9-1.4 0-2" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>',
};
// La tarjeta de Capacitación DS44 en el home usa la misma clave que su
// color (`capacitacionds44`, ver MODULOS_COLOR) — nunca se le había
// agregado un ícono propio a ICONS, así que la tarjeta mostraba el texto
// "undefined" en vez de un ícono. Reusa el birrete de ICONS.capacitacion.
ICONS.capacitacionds44 = ICONS.capacitacion;
function ic(name, size) { return ICONS[name].replace('<svg ', `<svg style="width:${size||14}px;height:${size||14}px;vertical-align:-3px;flex-shrink:0" `); }

// Color de cada módulo — se usa tanto para las tarjetas de Inicio como
// para el header del sidebar de escritorio (cambia de color según el
// módulo activo, igual que en Flota).
// Vuelto a los 5 colores originales (se repiten entre módulos) a pedido
// explícito del cliente — probamos darle un color propio a cada uno de
// los 11 módulos, pero terminó prefiriendo los colores de siempre. En
// escritorio esto ya no se nota (el listado de módulos ahí usa íconos en
// tinta, sin color de fondo) — el color solo se ve en la grilla móvil.
const MODULOS_COLOR = {
  inspecciones: 'flota', incidentes: 'and', procedimientos: 'cont',
  epp: 'mov', trabajadores: 'inv', charlas: 'flota', hcr: 'and',
  subcontratistas: 'cont', programapersonalizado: 'mov', miper: 'and',
  capacitacionds44: 'inv',
};
// Descripción corta de cada módulo — fuente única compartida por la
// grilla de Inicio (renderModulosHome) y el hero del sidebar de
// escritorio (ver irPagina en index.html), para no repetir el mismo
// texto en dos lugares.
const MODULOS_DESC = {
  inspecciones: 'Con foto y alerta de charla automática',
  incidentes: 'Registro con evidencia fotográfica',
  procedimientos: 'PTS vigentes de la obra',
  epp: 'Con firma digital del trabajador',
  trabajadores: 'Nómina de la obra',
  charlas: 'Alertas generadas por inspecciones',
  hcr: 'Registro diario por cuadrilla, antes de ejecutar el trabajo',
  subcontratistas: 'Documentación y control por empresa',
  programapersonalizado: 'Cumplimiento mensual por supervisor',
  miper: 'Sube la Matriz de Riesgos (IPER DS44) de cada obra',
  capacitacionds44: 'Curso obligatorio art.16 — vigencia 2 años',
};
// Nombre legible de cada rol interno (ver ROLES_VALIDOS) — para el listado
// de "Usuarios de la app" en Inicio (ver renderUsuariosApp) y el selector
// de "Invitar". No incluye "subcontratista": esas cuentas se gestionan
// aparte, desde "Correos autorizados" dentro de cada empresa.
const ETIQUETAS_ROL = {
  admin: 'Admin (Prevención)', viewer: 'Viewer (solo lectura)',
  rrhh: 'RRHH (aprueba Documentación laboral)', rrhh_viewer: 'RRHH (solo lectura)',
  superadmin: 'Superadmin (todo)',
};
// Apartado en Inicio, solo para admin/superadmin (ver esAdminCompleto):
// lista los usuarios internos ya dados de alta (todos salvo
// "subcontratista", que se gestiona por empresa) y deja invitar a uno
// nuevo sin tener que editar USUARIOS a mano — ver onInvitarUsuarioApp.
function renderUsuariosApp() {
  // Por clase, no por id: la sección está repetida en la versión celular
  // (#page-inicio) y de escritorio (#dt-page-inicio) de Inicio, que son
  // bloques de DOM distintos — ver el comentario en index.html.
  document.querySelectorAll('.seccion-usuarios-app').forEach(el => el.classList.toggle('hidden', !esAdminCompleto()));
  if (!esAdminCompleto()) return;
  // Un admin (no superadmin) puede invitar a cualquier rol interno salvo
  // "superadmin" — esa opción solo la ve/usa quien ya es superadmin (ver
  // también el chequeo del lado de onInvitarUsuarioApp).
  document.querySelectorAll('.opt-superadmin').forEach(el => el.hidden = userRole !== 'superadmin');
  const internos = allUsuarios.filter(u => u.rol !== 'subcontratista');
  setListHTML('usuarios-app', internos.length ? internos.map(u => `
    <div class="doc-row" style="display:block;"><span>${esc(u.correo)}</span>
      <div style="font-size:11px;color:var(--ink-soft);margin-top:2px;">${esc(ETIQUETAS_ROL[u.rol] || u.rol)}</div>
    </div>`).join('') : '<div class="empty-sub">Sin usuarios internos todavía</div>');
}
async function onInvitarUsuarioApp(ev) {
  ev.preventDefault();
  if (!esAdminCompleto()) { toast('Solo un administrador puede invitar usuarios', 'error'); return; }
  const f = ev.target;
  const correo = f.correo.value.trim().toLowerCase();
  const rol = f.rol.value;
  if (!correo || !rol) return;
  if (rol === 'superadmin' && userRole !== 'superadmin') { toast('Solo un superadmin puede invitar a otro superadmin', 'error'); return; }
  if (allUsuarios.some(u => u.correo === correo)) { toast('Ese correo ya está registrado', 'error'); return; }
  try {
    await appendSheetDeterministico(CONFIG.SHEET_USUARIOS, 'D', [[correo, rol, '', '']]);
    toast('Usuario agregado ✓', 'ok');
    f.reset();
    await cargarTodo(true);
  } catch (e) { toast(e.message, 'error'); }
}
// Mismas 3 categorías y mismo orden que el sidebar de escritorio (ver
// .desktop-nav-group-label en index.html) — así Inicio (celular y, desde
// este pulido, también escritorio) se organiza igual que la navegación
// completa, en vez de ser una lista plana de 11 módulos sin agrupar.
function renderModulosHome() {
  const modulos = [
    { key: 'inspecciones', nombre: 'Inspecciones', categoria: 'Prevención' },
    { key: 'incidentes', nombre: 'Incidentes y Accidentes', categoria: 'Prevención' },
    { key: 'charlas', nombre: 'Charlas de Seguridad', categoria: 'Prevención' },
    { key: 'hcr', nombre: 'Hoja de Control de Riesgos (HCR)', categoria: 'Prevención' },
    { key: 'procedimientos', nombre: 'Procedimientos de Trabajo Seguro', categoria: 'Prevención' },
    { key: 'trabajadores', nombre: 'Trabajadores', categoria: 'Personal' },
    { key: 'epp', nombre: 'Entrega de EPP', categoria: 'Personal' },
    { key: 'capacitacionds44', nombre: 'Capacitación DS44 (8 hrs)', categoria: 'Personal' },
    { key: 'subcontratistas', nombre: 'Subcontratistas', categoria: 'Gestión' },
    { key: 'programapersonalizado', nombre: 'Programa Personalizado', categoria: 'Gestión' },
    { key: 'miper', nombre: 'Matriz de Riesgos (IPER)', categoria: 'Gestión' },
  ]
    // Un supervisor logueado (ver miSupervisorPerfil) no ve Entrega de EPP
    // en absoluto — a pedido explícito, ese módulo queda fuera de su vista.
    .filter(m => !(miSupervisorPerfil && m.key === 'epp'))
    .map(m => ({ ...m, desc: MODULOS_DESC[m.key] }));
  // Total de documentos "Sin revisar" de TODOS los subcontratistas — se
  // muestra como alerta en la tarjeta de Inicio para que un admin la vea
  // sin tener que entrar al módulo (ver también el conteo por empresa en
  // renderSubcontratistas).
  const porRevisarTotal = docsPorRevisarSubcontratista();
  const categorias = ['Prevención', 'Personal', 'Gestión'];
  const html = categorias.map(cat => {
    const items = modulos.filter(m => m.categoria === cat);
    if (!items.length) return '';
    return `
      <div class="sec-label" style="margin-top:20px;">${cat}</div>
      <div class="modulos-lista">${items.map(m => `
        <div class="modulo-card" onclick="irPagina('${m.key}')">
          <div class="modulo-icon">${ICONS[m.key]}</div>
          <div class="modulo-info"><div class="modulo-nombre">${m.nombre}${m.key === 'subcontratistas' ? ` ${htmlPorRevisarSubcontratista(porRevisarTotal)}` : ''}</div><div class="modulo-desc">${m.desc}</div></div>
        </div>`).join('')}</div>`;
  }).join('');
  setListHTML('modulos-home', html);
  // Mismo criterio en el ítem de EPP del nav completo de escritorio.
  const dtNavEpp = document.getElementById('dt-nav-epp');
  if (dtNavEpp) dtNavEpp.classList.toggle('hidden', !!miSupervisorPerfil);
}
// Enlaces directos a la carpeta de Drive y al Google Sheet que usa la app
// (Inicio, móvil y escritorio) — útiles para revisar archivos/datos crudos
// sin tener que pasar por la app.
function configurarAccesosDirectos() {
  const driveUrl = `https://drive.google.com/drive/folders/${CONFIG.DRIVE_ROOT_FOLDER}`;
  const sheetsUrl = `https://docs.google.com/spreadsheets/d/${CONFIG.SHEET_ID}/edit`;
  const drive = `${ic('carpeta', 14)} Abrir carpeta de Drive`;
  const sheets = `${ic('hoja', 14)} Abrir Google Sheet`;
  ['link-drive', 'dt-link-drive'].forEach(id => {
    const el = document.getElementById(id);
    el.href = driveUrl; el.innerHTML = drive;
  });
  ['link-sheets', 'dt-link-sheets'].forEach(id => {
    const el = document.getElementById(id);
    el.href = sheetsUrl; el.innerHTML = sheets;
  });
}

function setListHTML(name, html) {
  document.querySelectorAll(`[data-list="${name}"]`).forEach(el => el.innerHTML = html);
}
function setStat(name, value) {
  document.querySelectorAll(`[data-stat="${name}"]`).forEach(el => el.textContent = value);
}

// Los botones de "Subir archivo"/"Tomar / subir foto" son un <label> que
// envuelve un <input type="file"> oculto — antes no daban ninguna señal
// visual de que el archivo sí quedó elegido (el <input> lo tiene, pero se ve
// exactamente igual que antes de tocarlo), así que parecía que la app "no
// cargaba" el archivo. Esto muestra el nombre elegido y resalta el botón.
function marcarArchivoElegido(inputEl) {
  const label = inputEl.closest('.upload-label');
  if (!label) return;
  const textoEl = label.querySelector('.upload-label-text');
  if (textoEl && textoEl.dataset.textoOriginal === undefined) textoEl.dataset.textoOriginal = textoEl.textContent;
  const archivos = inputEl.files;
  label.classList.toggle('selected', !!(archivos && archivos.length));
  if (!textoEl) return;
  if (!archivos || !archivos.length) textoEl.textContent = textoEl.dataset.textoOriginal;
  // input con "multiple" (ej. archivos de respaldo al crear un trabajador): si
  // se elige más de uno, muestra la cantidad en vez del nombre de un solo
  // archivo (que sería engañoso, da la impresión de que solo se eligió ese).
  else textoEl.textContent = archivos.length === 1 ? archivos[0].name : archivos.length + ' archivos seleccionados';
}
// Evita subidas duplicadas en los botones "+ Subir archivo" de
// Subcontratistas (ver onSubirDocSubcontratista/onSubirDocGlobalSubcontratista/
// onSubirRespaldoTrabajador) — a diferencia del resto de la app, estos NO son
// un <form> con botón submit, así que el mecanismo genérico de ahí arriba
// ("Evita guardados duplicados por doble clic") no los cubre. Son
// subidas que pueden tardar varios segundos (sobre todo la ruta con proxy:
// lee el archivo a base64 y lo manda a la Web App) sin más feedback que un
// toast que pasa rápido — si el usuario no lo nota, vuelve a tocar "+ Subir"
// y elige el mismo archivo de nuevo, duplicando la fila. Se desactiva el
// <input> (un input disabled no abre el selector de archivos al tocar su
// <label>, así que un segundo toque mientras la subida está en curso no
// hace nada) y se cambia el texto a "Subiendo..." para que quede claro que
// sí se registró el primer toque.
function marcarSubiendoArchivo(inputEl, subiendo) {
  const label = inputEl.closest('.upload-label');
  if (!label) return;
  inputEl.disabled = subiendo;
  label.classList.toggle('subiendo', subiendo);
  const textoEl = label.querySelector('.upload-label-text');
  if (textoEl) {
    if (subiendo) {
      if (textoEl.dataset.textoOriginal === undefined) textoEl.dataset.textoOriginal = textoEl.textContent;
      textoEl.textContent = 'Subiendo...';
    } else if (textoEl.dataset.textoOriginal !== undefined) {
      textoEl.textContent = textoEl.dataset.textoOriginal;
      delete textoEl.dataset.textoOriginal;
    }
    return;
  }
  // Labels de Subcontratistas: el texto es un nodo de texto plano, hermano
  // del <input>, sin un <span class="upload-label-text"> que envolverlo.
  const textNode = [...label.childNodes].find(n => n.nodeType === Node.TEXT_NODE && n.nodeValue.trim());
  if (!textNode) return;
  if (subiendo) {
    label.dataset.textoOriginal = textNode.nodeValue;
    textNode.nodeValue = 'Subiendo...';
  } else if (label.dataset.textoOriginal !== undefined) {
    textNode.nodeValue = label.dataset.textoOriginal;
    delete label.dataset.textoOriginal;
  }
}
// form.reset() (se usa al abrir de nuevo varios paneles, ej. abrirEditarAltura)
// vacía el <input type="file"> pero no toca el <label> a mano — sin esto, al
// reabrir un panel quedaba mostrando el nombre del archivo de la vez
// anterior aunque el input ya estuviera vacío.
document.addEventListener('reset', (ev) => {
  if (!(ev.target instanceof HTMLFormElement)) return;
  ev.target.querySelectorAll('.upload-label.selected').forEach(label => {
    label.classList.remove('selected');
    const textoEl = label.querySelector('.upload-label-text');
    if (textoEl && textoEl.dataset.textoOriginal !== undefined) textoEl.textContent = textoEl.dataset.textoOriginal;
  });
});

// ── Arrastrar y soltar archivos — solo en la versión de escritorio ─────
// A pedido explícito: en mobile no aplica (no existe "arrastrar un archivo
// desde el sistema operativo" en un teléfono), así que esto se limita al
// mismo quiebre de ancho que el resto de la UI de escritorio (ver
// @media (min-width: 900px) en style.css). Un solo listener delegado en
// document cubre los 8 botones "Subir archivo"/"Tomar o subir foto" de la
// app, presentes o futuros, sin tener que engancharlo uno por uno.
function esVistaEscritorio() { return window.matchMedia('(min-width: 900px)').matches; }
['dragenter', 'dragover', 'dragleave', 'drop'].forEach(evento => {
  document.addEventListener(evento, (ev) => {
    const label = ev.target.closest && ev.target.closest('.upload-label');
    if (!label || !esVistaEscritorio()) return;
    ev.preventDefault();
    if (evento === 'dragenter' || evento === 'dragover') {
      label.classList.add('dragover');
    } else if (evento === 'dragleave') {
      // dragleave también dispara al pasar por encima de los hijos del
      // label (el ícono, el texto) — sin este chequeo, el resaltado
      // parpadeaba en vez de mantenerse fijo mientras se arrastra encima.
      if (!label.contains(ev.relatedTarget)) label.classList.remove('dragover');
    } else if (evento === 'drop') {
      label.classList.remove('dragover');
      const input = label.querySelector('input[type="file"]');
      const archivo = ev.dataTransfer.files[0];
      if (input && archivo) {
        const dt = new DataTransfer();
        dt.items.add(archivo);
        input.files = dt.files;
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
  });
});

// ── Evita guardados duplicados por doble clic ───────────────────────────
// A pedido explícito: algunos usuarios aprietan varias veces "Guardar"
// porque no ven feedback inmediato, y terminan creando filas duplicadas.
// Solución genérica para TODA la app (no solo un formulario): apenas se
// envía cualquier <form>, se desactiva su botón de submit al vuelo (con
// texto "Guardando..." para que quede claro que el clic sí se registró) —
// así un segundo/tercer clic mientras la llamada a Sheets está en curso
// no dispara otro guardado. No hace falta tocar cada guardarXxx() para
// esto: se reactiva solo (ver reactivarBotonesGuardar) si el guardado
// falla (toast de error) o si el panel se vuelve a abrir — los casos de
// éxito no necesitan reactivarlo porque el panel se cierra o la vista se
// refresca. Captura en fase de "capture" para desactivar el botón ANTES
// de que corra el onsubmit="guardarXxx(event)" del formulario.
document.addEventListener('submit', (ev) => {
  const form = ev.target;
  if (!(form instanceof HTMLFormElement)) return;
  const btn = form.querySelector('button[type="submit"]');
  if (!btn || btn.disabled) return;
  btn.dataset.textoOriginal = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Guardando...';
}, true);
function reactivarBotonesGuardar(scope) {
  (scope || document).querySelectorAll('button[type="submit"]:disabled').forEach(btn => {
    btn.disabled = false;
    if (btn.dataset.textoOriginal !== undefined) { btn.textContent = btn.dataset.textoOriginal; delete btn.dataset.textoOriginal; }
  });
}
// Pinta la barra superior de un panel (formulario, ficha, sub-lista) con el
// color + ícono del módulo en el que se está ahora mismo (ver "paginaActiva"
// en index.html) — sin esto, un panel que muestra algo puntual (ej. la
// ficha de "Juan Pérez") no dice en ningún lado que seguís dentro de
// Trabajadores, a diferencia de la página principal, que sí cambia de
// color por módulo (ver aplicarColorHeader). Solo toca la barra: los
// botones de acción (.pnl-action, "‹ Volver") siguen siempre en el naranjo
// de marca de siempre, para no perder esa consistencia.
function pintarBarraPanelConModulo(el) {
  if (!el) return;
  const barra = el.querySelector(':scope > .panel-bar');
  if (!barra) return;
  const color = (typeof paginaActiva !== 'undefined' && MODULOS_COLOR[paginaActiva]) || '';
  barra.className = 'panel-bar' + (color ? ' panel-bar--' + color : '');
  // El chip se mete DENTRO de .pnl-title (primer hijo), no como hermano
  // suelto en la barra — así no altera el balance de 3 columnas
  // (Volver / título / acción) que arma el space-between de .panel-bar.
  const titleEl = barra.querySelector('.pnl-title');
  let chip = titleEl && titleEl.querySelector('.panel-bar-mod-icon');
  if (color && titleEl) {
    if (!chip) {
      chip = document.createElement('span');
      chip.className = 'panel-bar-mod-icon';
      titleEl.insertAdjacentElement('afterbegin', chip);
    }
    chip.innerHTML = ic(paginaActiva, 13);
  } else if (chip) {
    chip.remove();
  }
}
function openPanel(id) {
  const el = document.getElementById(id);
  // Si el panel no existe en el HTML servido (típico: el navegador quedó
  // con una versión del HTML más vieja que la del JS, por una caché
  // intermedia o una recarga interrumpida), antes esto rompía en
  // silencio — el click no hacía nada y no quedaba ningún aviso de por
  // qué. Ahora avisa y sugiere recargar en vez de fallar callado.
  if (!el) { console.error('openPanel: no existe #' + id); toast('No se pudo abrir esa pantalla — prueba recargar la página', 'error'); return; }
  pintarBarraPanelConModulo(el);
  // Red de seguridad extra contra el botón "Guardando..." que pudiera
  // quedar pegado (ver listener de submit más arriba): cada vez que se
  // abre un panel, sus botones de guardar quedan frescos y listos.
  reactivarBotonesGuardar(el);
  // Fuerza la posición inicial ANTES de mostrar el panel, para que el
  // navegador tenga un punto de partida real desde el cual animar
  // (si no, la primera apertura no se desliza: aparece de golpe).
  // En escritorio el panel es un modal centrado (no un cajón que entra
  // desde el borde) — un translateX ahí se ve como un salto/"pegado" en
  // vez de una entrada suave, así que ahí anima con un fundido + achique
  // sutil en vez de desplazamiento lateral.
  const esEscritorio = window.innerWidth >= 900;
  el.style.transform = esEscritorio ? 'scale(0.96) translateY(10px)' : 'translateX(100%)';
  el.style.opacity = '0';
  el.classList.remove('hidden');
  requestAnimationFrame(() => requestAnimationFrame(() => {
    el.style.transform = esEscritorio ? 'scale(1) translateY(0)' : 'translateX(0)';
    el.style.opacity = '1';
  }));

  if (window.innerWidth >= 900 && !document.getElementById('panel-overlay')) {
    const ov = document.createElement('div');
    ov.id = 'panel-overlay';
    ov.className = 'panel-overlay';
    ov.onclick = () => {
      const visible = [...document.querySelectorAll('.panel:not(.hidden)')].pop();
      if (visible) closePanel(visible.id);
    };
    document.getElementById('app').appendChild(ov);
  }
}
function closePanel(id) {
  const el = document.getElementById(id);
  const esEscritorio = window.innerWidth >= 900;
  el.style.transform = esEscritorio ? 'scale(0.96) translateY(10px)' : 'translateX(100%)';
  el.style.opacity = '0';
  let cerrado = false;
  function onEnd() {
    if (cerrado) return;
    cerrado = true;
    el.removeEventListener('transitionend', onEnd);
    el.classList.add('hidden');
    if (window.innerWidth >= 900) {
      const quedan = document.querySelectorAll('.panel:not(.hidden)').length;
      if (!quedan) { const ov = document.getElementById('panel-overlay'); if (ov) ov.remove(); }
    }
  }
  el.addEventListener('transitionend', onEnd, { once: true });
  setTimeout(onEnd, 320);
}
// Reemplaza prompt() del navegador (la ventanita fea "ardevaas1.github.io
// dice...") por el mismo panel deslizable que usa el resto de la app — a
// pedido del cliente. Devuelve una Promise, igual que prompt(): el texto
// escrito si se confirma, o null si se cancela (ver
// aceptarTextoGenerico/cancelarTextoGenerico) — así los callers (ej.
// rechazarDocSubcontratista) no necesitan cambiar su lógica de
// "if (motivo === null) return;", solo agregar un await.
let _resolverTextoGenerico = null;
function pedirTexto(titulo, valorInicial) {
  return new Promise(resolve => {
    _resolverTextoGenerico = resolve;
    const panel = document.getElementById('panel-texto-generico');
    // Todos los .panel comparten el mismo z-index — cuál queda ARRIBA lo
    // decide el orden en el DOM (el que está más abajo en el HTML pinta
    // encima), no cuál se abrió último. "Nota"/"Editar motivo" se piden
    // desde ADENTRO de otro panel ya abierto (ej. panel-detalle-
    // subcontratista, que en el HTML está MÁS ABAJO que este panel), así
    // que sin esto quedaba tapado y no se veía. Reubicarlo como el ÚLTIMO
    // hijo de <body> justo antes de abrirlo garantiza que siempre quede
    // por encima de cualquier otro panel ya abierto, sin importar dónde
    // esté definido en el HTML.
    document.body.appendChild(panel);
    document.getElementById('texto-generico-titulo').textContent = titulo;
    const input = document.getElementById('texto-generico-input');
    input.value = valorInicial || '';
    openPanel('panel-texto-generico');
    setTimeout(() => input.focus(), 350);
  });
}
function aceptarTextoGenerico(ev) {
  ev.preventDefault();
  const valor = document.getElementById('texto-generico-input').value;
  closePanel('panel-texto-generico');
  if (_resolverTextoGenerico) { _resolverTextoGenerico(valor); _resolverTextoGenerico = null; }
}
function cancelarTextoGenerico() {
  closePanel('panel-texto-generico');
  if (_resolverTextoGenerico) { _resolverTextoGenerico(null); _resolverTextoGenerico = null; }
}
// Escala una firma para su casillero en un PDF, priorizando aprovechar el
// ANCHO completo del casillero en vez de ajustarla entera adentro
// (img.scaleToFit clásico): la mayoría de los casilleros de firma son
// mucho más anchos que altos, pero el trazo de una firma real suele ser
// más parecido a un cuadrado — ajustarla solo por alto dejaba mucho ancho
// sin usar y se veía chica, aunque el trazo ya viniera recortado al área
// real de tinta (ver recortarFirma). Se permite pasarse del alto del
// casillero hasta 1.8x (a pedido explícito: mejor que se note un poco
// más grande, aunque se pase un poco hacia arriba/abajo de la línea, en
// vez de verse diminuta) — sigue centrada en la línea por quien la dibuja.
function escalarFirmaCasillero(img, w, h) {
  const porAncho = w / img.width;
  const alturaConAncho = img.height * porAncho;
  const alturaMaxima = h * 1.8;
  if (alturaConAncho <= alturaMaxima) return { width: w, height: alturaConAncho };
  const escala = alturaMaxima / img.height;
  return { width: img.width * escala, height: alturaMaxima };
}
function fmtFecha(d) { return new Date(d).toLocaleDateString('es-CL'); }
function hoyISO() { return new Date().toISOString().slice(0,10); }
function horaActual() { return new Date().toTimeString().slice(0,5); }
// Formatea un RUT mientras se escribe: "123456789" → "12.345.678-9" — se
// usa en cualquier <input> de RUT con oninput="formatearRutInput(this)".
function formatearRutInput(el) {
  let limpio = el.value.replace(/[^0-9kK]/g, '').toUpperCase();
  if (limpio.length > 9) limpio = limpio.slice(0, 9);
  let formateado;
  if (limpio.length <= 1) {
    formateado = limpio;
  } else {
    const cuerpo = limpio.slice(0, -1);
    const dv = limpio.slice(-1);
    let cuerpoFormateado = '';
    for (let i = 0; i < cuerpo.length; i++) {
      if (i > 0 && (cuerpo.length - i) % 3 === 0) cuerpoFormateado += '.';
      cuerpoFormateado += cuerpo[i];
    }
    formateado = cuerpoFormateado + '-' + dv;
  }
  // En celulares (sobre todo Android con predicción de texto activa),
  // reescribir el value en CADA tecleo pisa el estado interno del teclado
  // y hace que letras se salten, se dupliquen o el cursor salte al medio
  // del texto — quedaba "ilegible" mientras se escribía. Esto evita tocar
  // el campo si el valor no cambia realmente, y mantiene el cursor al
  // final cuando la persona estaba escribiendo ahí (el caso normal).
  if (el.value === formateado) return;
  const cursorAlFinal = el.selectionEnd === el.value.length;
  el.value = formateado;
  if (cursorAlFinal) el.setSelectionRange(formateado.length, formateado.length);
}

// Edad y antigüedad calculadas al vuelo a partir de los datos estáticos del
// trabajador (fecha de nacimiento / fecha de ingreso), en vez de pedirlas de
// nuevo cada vez que se llena un documento (DIAT, Investigación, etc.).
function calcularEdad(fechaNacimiento, fechaRef) {
  if (!fechaNacimiento) return '';
  const nac = new Date(fechaNacimiento + 'T00:00:00');
  const ref = new Date((fechaRef || hoyISO()) + 'T00:00:00');
  let edad = ref.getFullYear() - nac.getFullYear();
  const m = ref.getMonth() - nac.getMonth();
  if (m < 0 || (m === 0 && ref.getDate() < nac.getDate())) edad--;
  return edad >= 0 ? edad : '';
}
function calcularAntiguedad(fechaInicio, fechaRef) {
  if (!fechaInicio) return null;
  const d1 = new Date(fechaInicio + 'T00:00:00');
  const d2 = new Date((fechaRef || hoyISO()) + 'T00:00:00');
  const dias = Math.round((d2 - d1) / 86400000);
  if (dias < 0) return null;
  if (dias >= 365) return { valor: Math.floor(dias / 365), unidad: 'Años' };
  if (dias >= 30) return { valor: Math.floor(dias / 30), unidad: 'Meses' };
  return { valor: dias, unidad: 'Días' };
}

// ============================================================
// DATOS EN MEMORIA
// ============================================================
let allTrabajadores = [];
let allInspecciones = [];
let allIncidentes = [];
let allProcedimientos = [];
let allEpp = [];
let allCharlas = [];
let allDocumentosPendientes = [];
let allInvestigaciones = [];
let allHcr = [];
let allDiat = [];
let allUsuarios = [];
let allSubcontratistas = [];
let allSubDocs = [];
let allProgramaPersonalizado = [];
let allMiperArchivo = [];
let allCapacitacionDs44 = [];

// Renderiza todos los módulos "principales" de una sola vez — se llama tanto
// al terminar de cargar datos como al elegir/cambiar la Obra activa (ver
// "Selector de Obra activa" más abajo), para no repetir esta lista en los
// dos lugares. Subcontratistas y Procedimientos NO se filtran por obra (ver
// esos render*): Subcontratistas es por diseño un módulo aparte, ajeno a la
// Obra; Procedimientos es una biblioteca general de documentos que hoy no
// tiene ese campo en el modelo de datos.
function renderModulosPrincipales() {
  renderModulosHome();
  renderUsuariosApp();
  renderDashboard();
  renderTrabajadores(); renderInspecciones(); renderIncidentes(); renderProcedimientos(); renderEpp(); renderCharlas(); renderHcr();
  renderSubcontratistas();
  renderProgramaPersonalizado();
  renderMiper();
  renderCapacitacionDs44();
}

async function cargarTodo(silencioso) {
  if (!silencioso) { splash(15, 'Verificando acceso...'); }
  else { toast('Actualizando datos...'); }
  try {
    // Si en una carga anterior ya detectamos que esta cuenta no tiene
    // acceso directo al Sheet (ver más abajo), no hace falta repetir ese
    // intento fallido cada vez — se va derecho por la Web App.
    if (subcontratistaUsaProxy) {
      let r = await cargarDatosProxySubcontratista();
      // Antes de cerrarle la sesión a una cuenta que en USUARIOS SÍ está
      // bien dada de alta (caso real: moldajesatrista@... reportó este
      // error sin que nadie hubiera tocado su fila), se reintenta una vez
      // más — un cold-start de Apps Script, o una lectura rara justo en
      // ese instante, puede devolver "no encontrado" una sola vez aunque
      // la fila esté perfecta; este mismo correo, segundos después, SÍ
      // cargaba bien. forzarCierreSesion además revoca el login de
      // Google, así que vale la pena este segundo intento antes de llegar
      // a algo tan tajante.
      if (r.modo !== 'rrhh' && !r.subcontratista) {
        await new Promise(res => setTimeout(res, 1500));
        r = await cargarDatosProxySubcontratista();
      }
      if (r.modo === 'rrhh') {
        userRole = r.soloLectura ? 'rrhh_viewer' : 'rrhh';
        miEmpresaSubcontratista = null;
        allSubcontratistas = r.subcontratistasFilas.map((fila,i) => rowToSubcontratista(fila,i));
        allSubDocs = r.documentosFilas.map(rowToSubDocProxyRrhh);
        allTrabajadores = r.trabajadoresFilas.map((fila,i) => rowToTrabajador(fila,i));
        accesoDeterminado = true;
        if (!silencioso) splash(100, '¡Listo!'); else toast('Datos actualizados ✓', 'ok');
        return;
      }
      if (!r.subcontratista) {
        forzarCierreSesion('Tu cuenta (' + userEmail + ') ya no está autorizada para usar esta aplicación.', true);
        return;
      }
      // misEmpresasSubcontratista: un mismo correo puede estar autorizado
      // como "subcontratista" en más de una empresa (ver
      // onAgregarCorreoSubcontratista) — con una sola, miEmpresaSubcontratista
      // queda fijo de una vez igual que siempre; con varias, queda en null
      // hasta que elija una desde el listado (ver mostrarModoSubcontratista).
      misEmpresasSubcontratista = r.empresas;
      miEmpresaSubcontratista = r.empresas.length === 1 ? r.empresas[0].empresa : null;
      userRole = 'subcontratista';
      allSubDocs = r.documentosFilas.map((fila,i) => rowToSubDoc(fila,i));
      // Trabajadores de SUS empresas (todas las de misEmpresasSubcontratista)
      // — el proxy ya filtra server-side, así que esta cuenta nunca recibe
      // datos de otras empresas ajenas.
      allTrabajadores = r.trabajadoresFilas.map((fila,i) => rowToTrabajador(fila,i));
      allSubcontratistas = allSubcontratistasDesdeProxy(r.empresas, r.subInfoPorEmpresa);
      accesoDeterminado = true;
      if (!silencioso) splash(100, '¡Listo!'); else toast('Datos actualizados ✓', 'ok');
      return;
    }

    // USUARIOS se lee primero y aparte: determina si esta cuenta es un
    // subcontratista restringido, ANTES de decidir qué más hace falta
    // cargar (a una cuenta restringida no le pedimos el resto de las hojas
    // de la operación de LST — más rápido y evita traer al navegador datos
    // que esa cuenta de todas formas nunca va a ver en la interfaz).
    let usuarios;
    try {
      usuarios = await fetchSheet(`'${CONFIG.SHEET_USUARIOS}'!A2:F20000`);
    } catch (errAccesoDirecto) {
      // Sin acceso directo al Sheet: si hay una Web App configurada
      // (ver config.js SUBCONTRATISTAS_WEBAPP_URL), puede que esta cuenta
      // sea justo un subcontratista al que a propósito no se le dio acceso
      // de Editor — se verifica por ahí antes de darnos por vencidos.
      if (!CONFIG.SUBCONTRATISTAS_WEBAPP_URL) throw errAccesoDirecto;
      const r = await cargarDatosProxySubcontratista();
      if (r.modo !== 'rrhh' && !r.subcontratista) throw errAccesoDirecto;
      subcontratistaUsaProxy = true;
      // Para que la PRÓXIMA carga de esta misma cuenta se salte el intento
      // de acceso directo (ver el inicio de arrancarApp) — guarda el correo,
      // no solo true/false, para no arrastrar el atajo a otra cuenta que
      // inicie sesión después en el mismo navegador.
      localStorage.setItem(PROXY_SUBCONTRATISTA_KEY, userEmail);
      if (r.modo === 'rrhh') {
        userRole = r.soloLectura ? 'rrhh_viewer' : 'rrhh';
        miEmpresaSubcontratista = null;
        allSubcontratistas = r.subcontratistasFilas.map((fila,i) => rowToSubcontratista(fila,i));
        allSubDocs = r.documentosFilas.map(rowToSubDocProxyRrhh);
        allTrabajadores = r.trabajadoresFilas.map((fila,i) => rowToTrabajador(fila,i));
        accesoDeterminado = true;
        if (!silencioso) splash(100, '¡Listo!'); else toast('Datos actualizados ✓', 'ok');
        return;
      }
      misEmpresasSubcontratista = r.empresas;
      miEmpresaSubcontratista = r.empresas.length === 1 ? r.empresas[0].empresa : null;
      userRole = 'subcontratista';
      allSubDocs = r.documentosFilas.map((fila,i) => rowToSubDoc(fila,i));
      allTrabajadores = r.trabajadoresFilas.map((fila,i) => rowToTrabajador(fila,i));
      allSubcontratistas = allSubcontratistasDesdeProxy(r.empresas, r.subInfoPorEmpresa);
      accesoDeterminado = true;
      if (!silencioso) splash(100, '¡Listo!'); else toast('Datos actualizados ✓', 'ok');
      return;
    }
    allUsuarios = usuarios.map((r,i) => rowToUsuario(r,i));
    const cuenta = allUsuarios.find(u => u.correo === (userEmail||'').toLowerCase());
    // Sin fila en USUARIOS, o con una fila cuyo Rol no es ninguno de los tres
    // reconocidos (admin/viewer/subcontratista/rrhh/superadmin) → ni siquiera
    // entra. Un Rol vacío o mal escrito NO cae a viewer por defecto: se trata
    // igual que no estar en la lista, porque el acceso (a cualquier nivel,
    // incluido solo lectura) siempre tiene que ser una decisión a propósito,
    // nunca algo que se herede por estar la fila ahí sin completar. Esto
    // también aplica a un supervisor (Trabajadores.Es Supervisor) sin su
    // propia fila acá — el filtro por obra no reemplaza estar en la lista de
    // USUARIOS.
    // "rrhh" (ej. Hugo), "rrhh_viewer" y "superadmin" son roles nuevos — ver
    // esViewer, esRolRrhh, esAdminCompleto y puedeRevisarDocSubcontratista:
    // "rrhh" solo puede aprobar/rechazar la Documentación laboral de
    // Subcontratistas (el resto de la app le queda de solo lectura, igual
    // que "viewer"); "rrhh_viewer" ve exactamente lo mismo que "rrhh" pero
    // sin poder aprobar/rechazar/anotar/eliminar nada; "superadmin" puede
    // todo lo que puede "admin" más lo que puede "rrhh".
    const ROLES_VALIDOS = ['admin', 'viewer', 'subcontratista', 'rrhh', 'rrhh_viewer', 'superadmin'];
    if (!cuenta || !ROLES_VALIDOS.includes(cuenta.rol)) {
      forzarCierreSesion('Tu cuenta (' + userEmail + ') no está autorizada para usar esta aplicación.', true);
      return;
    }
    // misEmpresasSubcontratista: TODAS las filas de USUARIOS con este
    // correo y Rol="subcontratista" — normalmente una sola, pero un mismo
    // correo puede estar autorizado en más de una empresa (ver
    // onAgregarCorreoSubcontratista, que ya no bloquea esto). Con una sola,
    // miEmpresaSubcontratista queda fijo de una vez, igual que siempre; con
    // varias, queda en null hasta que elija una desde el listado (ver
    // mostrarModoSubcontratista).
    misEmpresasSubcontratista = (cuenta.rol === 'subcontratista')
      ? allUsuarios.filter(u => u.correo === cuenta.correo && u.rol === 'subcontratista')
      : [];
    miEmpresaSubcontratista = misEmpresasSubcontratista.length === 1 ? misEmpresasSubcontratista[0].empresa : null;
    miAreaSubcontratista = '';
    miFilaEnUsuarios = cuenta.fila;
    userRole = cuenta.rol;
    // "Última conexión" (ver registrarActividadSubcontratista más abajo) se
    // registra en cada carga de datos Y además con cualquier clic dentro de
    // la app (ver el listener global al final del archivo) — así queda lo
    // más fiel posible a actividad real, no solo al instante de iniciar
    // sesión. Acá se deja un primer registro inmediato para no depender de
    // que la cuenta llegue a hacer clic en algo.
    if (miEmpresaSubcontratista) registrarActividadSubcontratista();

    if (!silencioso) splash(40, 'Cargando información...');

    if (cuenta.rol === 'subcontratista') {
      const [subs, docs, trab] = await fetchSheetsBatch([
        `'${CONFIG.SHEET_SUBCONTRATISTAS}'!A2:F20000`,
        `'${CONFIG.SHEET_SUBCONTRATISTAS_DOCS}'!A2:O20000`,
        `'${CONFIG.SHEET_TRABAJADORES}'!A2:AG20000`,
      ]);
      allSubcontratistas = subs.map((r,i) => rowToSubcontratista(r,i));
      allSubDocs = docs.map((r,i) => rowToSubDoc(r,i));
      // Solo los de SUS empresas (todas las de misEmpresasSubcontratista) —
      // el resto de la nómina no se le muestra a una cuenta subcontratista
      // restringida (ver comentario más arriba), aunque técnicamente tenga
      // acceso de Editor al Sheet.
      const misEmpresasNombres = misEmpresasSubcontratista.map(u => normalizarEmpresa(u.empresa));
      allTrabajadores = trab.map((r,i) => rowToTrabajador(r,i)).filter(t => misEmpresasNombres.includes(normalizarEmpresa(t.empresa)));
      accesoDeterminado = true;
      if (!silencioso) splash(100, '¡Listo!');
      else toast('Datos actualizados ✓', 'ok');
      return;
    }

    const [trab, insp, inc, proc, epp, charlas, docsPend, invest, hcr, diat, subs, docs, prog, miperArchivo, capDs44] = await fetchSheetsBatch([
      `'${CONFIG.SHEET_TRABAJADORES}'!A2:AG20000`,
      `'${CONFIG.SHEET_INSPECCIONES}'!A2:M20000`,
      `'${CONFIG.SHEET_INCIDENTES}'!A2:V20000`,
      `'${CONFIG.SHEET_PROCEDIMIENTOS}'!A2:I20000`,
      `'${CONFIG.SHEET_EPP}'!A2:K20000`,
      `'${CONFIG.SHEET_CHARLAS}'!A2:N20000`,
      `'${CONFIG.SHEET_DOCUMENTOS_PENDIENTES}'!A2:K40000`,
      `'${CONFIG.SHEET_INVESTIGACIONES}'!A2:AT20000`,
      `'${CONFIG.SHEET_HCR}'!A2:V20000`,
      `'${CONFIG.SHEET_DIAT}'!A2:BA20000`,
      `'${CONFIG.SHEET_SUBCONTRATISTAS}'!A2:F20000`,
      `'${CONFIG.SHEET_SUBCONTRATISTAS_DOCS}'!A2:O20000`,
      `'${CONFIG.SHEET_PROGRAMA_PERSONALIZADO}'!A2:L40000`,
      `'${CONFIG.SHEET_MIPER_ARCHIVO}'!A2:F5000`,
      `'${CONFIG.SHEET_CAPACITACION_DS44}'!A2:M30000`,
    ]);
    if (!silencioso) splash(85, 'Preparando la app...');
    allTrabajadores = trab.map((r,i) => rowToTrabajador(r,i));
    detectarModoSupervisor();
    allInspecciones = insp.map((r,i) => rowToInspeccion(r,i));
    allIncidentes = inc.map((r,i) => rowToIncidente(r,i));
    allProcedimientos = proc.map((r,i) => rowToProcedimiento(r,i));
    allEpp = epp.map((r,i) => rowToEpp(r,i));
    allCharlas = charlas.map((r,i) => rowToCharla(r,i));
    allDocumentosPendientes = docsPend.map((r,i) => rowToDocumentoPendiente(r,i));
    allInvestigaciones = invest.map((r,i) => ({ fila: i+2, n: r[0]||'' }));
    allHcr = hcr.map((r,i) => ({ fila: i+2, n: r[0]||'', fecha: r[1]||'', obra: r[2]||'', actividad: r[3]||'', area: r[4]||'', supervisor: r[15]||'', pdf: r[19]||'' }));
    allDiat = diat.map((r,i) => ({ fila: i+2, n: r[0]||'' }));
    allSubcontratistas = subs.map((r,i) => rowToSubcontratista(r,i));
    allSubDocs = docs.map((r,i) => rowToSubDoc(r,i));
    allProgramaPersonalizado = prog.map((r,i) => rowToProgramaPersonalizado(r,i));
    allMiperArchivo = miperArchivo.map((r,i) => rowToMiperArchivo(r,i));
    allCapacitacionDs44 = capDs44.map((r,i) => rowToCapacitacionDs44(r,i));
    renderModulosPrincipales();
    accesoDeterminado = true;
    if (!silencioso) splash(100, '¡Listo!');
    else toast('Datos actualizados ✓', 'ok');
  } catch (e) {
    console.error(e);
    if (!silencioso) splash(100, 'Hubo un problema al cargar');
    toast(e.message, 'error');
  }
}

// ── Mapeo de filas ───────────────────────────────────────────
function rowToTrabajador(r, i) {
  return { fila: i+2, n: r[0]||'', nombre: r[1]||'', rut: r[2]||'', cargo: r[3]||'', empresa: r[4]||'',
    fechaIngreso: r[5]||'', estado: r[6]||'Activo', foto: r[7]||'', fechaRegistro: r[8]||'',
    obra: r[9]||'', contratoInicio: r[10]||'', contratoTermino: r[11]||'', contratoArchivo: r[12]||'',
    alturaVigencia: r[13]||'', alturaArchivo: r[14]||'', esSupervisor: r[15]==='Sí',
    // Datos personales estáticos — no cambian entre incidentes, se usan para
    // prellenar documentos legales (DIAT, Investigación de Accidente, etc.)
    fechaNacimiento: r[16]||'', sexo: r[17]||'', nacionalidad: r[18]||'', direccion: r[19]||'',
    comuna: r[20]||'', telefono: r[21]||'', puebloOriginario: r[22]||'', tipoContrato: r[23]||'',
    tipoIngreso: r[24]||'', categoriaOcupacional: r[25]||'', correo: r[26]||'',
    especialidadesSupervisor: (r[27]||'').split(';').map(x=>x.trim()).filter(Boolean),
    supervisorAsignado: r[28]||'',
    sinCorreo: r[29]==='Sí', consentimientoFirma: r[30]==='Sí', fechaConsentimiento: r[31]||'',
    tienePin: !!(r[32]||'') };
}
// Especialidades que puede cubrir un supervisor (mismo catálogo que Temas de
// Charla/Inspección, para poder cruzarlas directamente). "Otro" no aplica
// como especialidad puntual, se excluye.
const ESPECIALIDADES_SUPERVISOR = TEMAS_CHARLA.filter(t => t !== 'Otro');
// Un trabajador es "supervisor de obra" de todos los demás trabajadores
// activos de su misma Obra (no hay asignación individual: se sigue el
// mismo patrón simple de "Obra" ya usado en el resto de la app). Si se pasa
// un "tema" (especialidad), se prioriza al supervisor de esa obra cuyas
// especialidades lo incluyan; si nadie calza se cae a un supervisor
// "general" (sin especialidades marcadas, cubre cualquier tema) y, si
// tampoco hay, al primer supervisor activo de la obra.
function supervisorDeObra(obra, tema) {
  if (!obra) return null;
  const sups = allTrabajadores.filter(t => t.esSupervisor && t.obra === obra && t.estado === 'Activo');
  if (sups.length === 0) return null;
  if (tema) {
    const porEspecialidad = sups.find(t => t.especialidadesSupervisor.includes(tema));
    if (porEspecialidad) return porEspecialidad;
  }
  return sups.find(t => t.especialidadesSupervisor.length === 0) || sups[0];
}
// "A cargo" ahora es una asignación manual real (Trabajador.Supervisor
// Asignado, ver abrirAsignarSupervisor/abrirEditarEquipoSupervisor) — antes
// era simplemente "todos los demás activos de la misma Obra", lo que hacía
// que dos supervisores de una misma obra compartieran exactamente el mismo
// equipo y las mismas métricas de EPP/personal nuevo duplicadas.
function trabajadoresACargoDe(supervisor) {
  return allTrabajadores.filter(t => t.estado === 'Activo' && t.supervisorAsignado === supervisor.nombre);
}
// Detecta si la cuenta logueada es un supervisor (correo coincide con el
// de un trabajador "Es Supervisor" Activo) — ver miSupervisorPerfil.
function detectarModoSupervisor() {
  const correo = (userEmail || '').trim().toLowerCase();
  miSupervisorPerfil = correo
    ? allTrabajadores.find(t => t.esSupervisor && t.estado === 'Activo' && (t.correo||'').trim().toLowerCase() === correo) || null
    : null;
}
// Set con los nombres del equipo del supervisor logueado, o null si esta
// cuenta no está en modo supervisor — usarlo así: `equipo && equipo.has(nombre)`.
function miEquipoActual() {
  return miSupervisorPerfil ? new Set(trabajadoresACargoDe(miSupervisorPerfil).map(t => t.nombre)) : null;
}
function rowToInspeccion(r, i) {
  return { fila: i+2, n: r[0]||'', fecha: r[1]||'', tipo: r[2]||'', area: r[3]||'', inspector: r[4]||'',
    tema: r[5]||'', hallazgos: r[6]||'', riesgo: r[7]||'Bajo', foto: r[8]||'', accion: r[9]||'',
    estado: r[10]||'Abierta', fechaRegistro: r[11]||'', obra: r[12]||'' };
}
function rowToIncidente(r, i) {
  return { fila: i+2, n: r[0]||'', fecha: r[1]||'', tipo: r[2]||'', trabajador: r[3]||'', area: r[4]||'',
    descripcion: r[5]||'', causas: r[6]||'', gravedad: r[7]||'', foto: r[8]||'', accion: r[9]||'',
    estado: r[10]||'Abierto', fechaRegistro: r[11]||'', reportadoPor: r[12]||'', respaldo: r[13]||'',
    obra: r[14]||'', diasPerdidos: parseInt(r[15],10) || 0,
    investigacionEstado: r[16]||'', investigacionResponsable: r[17]||'', investigacionFecha: r[18]||'', investigacionPdf: r[19]||'',
    atencionMedicaEstado: r[20]||'', atencionMedicaPdf: r[21]||'' };
}
// Se abre investigación formal (y se pregunta por atención médica) solo
// para accidentes reales (no Cuasiaccidente/Incidente)
function requiereInvestigacion(tipoIncidente) {
  return tipoIncidente === 'Accidente Leve' || tipoIncidente === 'Accidente Grave' || tipoIncidente === 'Accidente Fatal';
}
function rowToProcedimiento(r, i) {
  return { fila: i+2, n: r[0]||'', codigo: r[1]||'', nombre: r[2]||'', area: r[3]||'', version: r[4]||'',
    fechaEmision: r[5]||'', archivo: r[6]||'', estado: r[7]||'Vigente', fechaRegistro: r[8]||'' };
}
function rowToEpp(r, i) {
  return { fila: i+2, n: r[0]||'', fecha: r[1]||'', trabajador: r[2]||'', rut: r[3]||'', epp: r[4]||'',
    cantidad: r[5]||'', firma: r[6]||'', responsable: r[7]||'', fechaRegistro: r[8]||'', documento: r[9]||'',
    fotos: r[10]||'' };
}
function rowToUsuario(r, i) {
  return { fila: i+2, correo: (r[0]||'').trim().toLowerCase(), rol: (r[1]||'').trim().toLowerCase(),
    nombre: r[2]||'', empresa: r[3]||'', conexion: r[4]||'', area: (r[5]||'').trim().toLowerCase() };
}
function rowToSubcontratista(r, i) {
  return { fila: i+2, empresa: r[0]||'', fechaAlta: r[1]||'', rut: r[2]||'',
    correoContacto: r[3]||'', telefonoContacto: r[4]||'', tipo: (r[5]||'').toString().trim().toLowerCase() };
}
// Columnas L/M (RechazadoPor/FechaRechazo, índices 11/12) — ver
// rechazarDocSubcontratista/renderResumenRechazadosSubcontratista: "quién
// rechazó" solo se le muestra a admin/superadmin (a pedido del cliente), por
// eso el servidor ya la manda vacía para las cuentas subcontratista/rrhh que
// pasan por el proxy (ver cargarInicial/listarDocumentos en
// APPS_SCRIPT_WEBAPP_SUBCONTRATISTAS.js) — acá solo se lee tal cual llegue.
function rowToSubDoc(r, i) {
  return { fila: i+2, empresa: r[0]||'', categoria: r[1]||'', item: r[2]||'', periodo: r[3]||'',
    archivo: r[4]||'', link: r[5]||'', fecha: r[6]||'', subidoPor: r[7]||'',
    estado: r[8]||'', motivoRechazo: r[9]||'', nota: r[10]||'',
    rechazadoPor: r[11]||'', fechaRechazo: r[12]||'',
    aprobadoPor: r[13]||'', fechaAprobacion: r[14]||'' };
}
// Mismo mapeo que rowToSubDoc, pero para los documentos que trae una cuenta
// rrhh por el proxy (ver cargarInicial → modo "rrhh" en
// APPS_SCRIPT_WEBAPP_SUBCONTRATISTAS.js): como ahí se filtra por categoría
// (solo Documentación laboral), la posición DENTRO de este array ya no
// coincide con la fila real del Sheet, así que el servidor manda esa fila
// real como ÚLTIMO elemento de cada fila (después de L/M) — acá sí hace
// falta que sea exacta, porque aprobar/rechazar/eliminar (ver
// aprobarDocSubcontratista y las demás) la usan para identificar qué fila
// escribir. Se lee con r.length-1 (no un índice fijo) justo porque es lo
// último que el servidor agrega, sea cual sea el ancho real de la fila.
function rowToSubDocProxyRrhh(r) {
  return { fila: r[r.length-1], empresa: r[0]||'', categoria: r[1]||'', item: r[2]||'', periodo: r[3]||'',
    archivo: r[4]||'', link: r[5]||'', fecha: r[6]||'', subidoPor: r[7]||'',
    estado: r[8]||'', motivoRechazo: r[9]||'', nota: r[10]||'',
    rechazadoPor: r[11]||'', fechaRechazo: r[12]||'',
    aprobadoPor: r[13]||'', fechaAprobacion: r[14]||'' };
}
// Una fila = una actividad del "Programa Personalizado" de UN supervisor en
// UN mes (ej. "Charla 5 minutos", frecuencia Diaria) — Dias Marcados guarda
// los días del mes en que se cumplió, separados por coma ("1,2,5,9,...").
// "Registros PDF" (columna K): un registro por día llenado digitalmente
// sobre uno de los formatos de PROGRAMAS_PERSONALIZADOS (ver
// abrirLlenarFormatoPrograma) — "dia:link" separados por "|". A diferencia
// de diasMarcados (que un supervisor puede tildar a mano sin respaldo), un
// día con registro acá SIEMPRE tiene un PDF real generado y subido a Drive.
function parseRegistrosPdfPrograma(str) {
  const map = {};
  (str || '').split('|').filter(Boolean).forEach(par => {
    const i = par.indexOf(':');
    if (i === -1) return;
    const dia = parseInt(par.slice(0, i), 10);
    if (!isNaN(dia)) map[dia] = par.slice(i + 1);
  });
  return map;
}
// Columna L ("Datos Checklist Mensual"): solo usada por SGSST-PER-002 (tipo
// checklist_mensual) — JSON con el estado completo del documento mensual
// (sector, firmas, EPP, observaciones y la grilla de 23 ítems × 31 días),
// ver generarPdfChecklistOrdenAseo. El resto de las actividades deja esta
// columna vacía.
function parseDatosChecklistMensual(str) {
  if (!str) return null;
  try { return JSON.parse(str); } catch (e) { return null; }
}
// Matriz IPER (DS44) — la matriz ya NO se arma dentro de la app (se arma en
// una app externa aparte); acá solo se sube el Excel ya hecho y se guarda
// como la matriz vigente de esa obra. Una fila por obra: subir una matriz
// nueva para una obra que ya tenía una ACTUALIZA esa misma fila (no agrega
// una fila nueva) — ver guardarArchivoMatrizIper, que decide entre
// appendSheet (primera vez) o actualizarRangoSheet (reemplazo).
function rowToMiperArchivo(r, i) {
  return { fila: i+2, n: r[0]||'', obra: r[1]||'', archivo: r[2]||'', nombreArchivo: r[3]||'',
    fechaSubida: r[4]||'', subidoPor: r[5]||'' };
}
function rowToCapacitacionDs44(r, i) {
  return { fila: i+2, n: r[0]||'', trabajador: r[1]||'', rut: r[2]||'', obra: r[3]||'',
    fechaInicio: r[4]||'',
    modulosCompletados: (() => { try { return JSON.parse(r[5]||'[]'); } catch(e) { return []; } })(),
    fechaCompletado: r[6]||'', fechaVencimiento: r[7]||'',
    facilitadorSincronico: r[8]||'', fechaSincronico: r[9]||'',
    certificado: r[10]||'', fechaRegistro: r[11]||'', registradoPor: r[12]||'' };
}
function rowToProgramaPersonalizado(r, i) {
  return { fila: i+2, n: r[0]||'', obra: r[1]||'', mes: r[2]||'', supervisor: r[3]||'', cargo: r[4]||'',
    actividad: r[5]||'', frecuencia: r[6]||'',
    diasMarcados: (r[7]||'').split(',').map(x => parseInt(x.trim(), 10)).filter(n => !isNaN(n)),
    fechaRegistro: r[8]||'', registradoPor: r[9]||'', registrosPdf: parseRegistrosPdfPrograma(r[10]),
    datosChecklistMensual: parseDatosChecklistMensual(r[11]) };
}
// Una entrega de EPP es UNA fila con todos los ítems juntos en la columna
// "EPP Entregado" (ej. "Casco (1); Guantes (2)"), igual que "Asistentes"
// en Charlas — antes cada ítem quedaba en su propia fila (misma fecha/
// trabajador/firma repetidos), lo que hacía ver una sola entrega como
// varias filas/entregas duplicadas en el Sheet. Esta función separa esa
// celda combinada en ítems individuales; también entiende filas antiguas
// (antes del cambio), donde el ítem y la cantidad iban en columnas propias.
function itemsDeFilaEpp(e) {
  if (e.cantidad) return [{ item: e.epp, cantidad: e.cantidad }];
  return (e.epp || '').split(';').map(s => s.trim()).filter(Boolean).map(s => {
    const m = s.match(/^(.*)\((\d+)\)$/);
    return m ? { item: m[1].trim(), cantidad: m[2] } : { item: s, cantidad: '' };
  });
}
function rowToCharla(r, i) {
  return { fila: i+2, n: r[0]||'', fecha: r[1]||'', tema: r[2]||'', origen: r[3]||'', estado: r[4]||'Pendiente',
    fechaRealizada: r[5]||'', responsable: r[6]||'', relator: r[7]||'', obra: r[8]||'', hora: r[9]||'',
    riesgos: r[10]||'', medidas: r[11]||'', asistentes: r[12]||'', pdf: r[13]||'' };
}
// Una fila = un trabajador de un documento "en curso" esperando su firma
// (ver DOCUMENTOS_PENDIENTES en APPS_SCRIPT_INIT.js) — genérico para
// Charlas, HCR, Entrega de EPP, etc. (ver tipo). Varias filas comparten el
// mismo idDocumento. firmado/firma quedan vacíos hasta que esa persona
// firma, desde su celular (RUT) o desde el dispositivo de quien está a
// cargo (ver abrirFirmarAquiPendiente en app.js).
function rowToDocumentoPendiente(r, i) {
  return { fila: i+2, idDocumento: (r[0]||'').toString(), tipo: r[1]||'', obra: r[2]||'', fecha: r[3]||'',
    titulo: r[4]||'', responsable: r[5]||'', rut: r[6]||'', nombre: r[7]||'',
    firmado: r[8]||'', firma: r[9]||'', fechaFirma: r[10]||'' };
}
// ============================================================
// DASHBOARD
// ============================================================
function renderDashboard() {
  const obraSel = obraFiltroActivo();
  let trab = obraSel ? allTrabajadores.filter(t => t.obra === obraSel) : allTrabajadores;
  let insp = obraSel ? allInspecciones.filter(i => i.obra === obraSel) : allInspecciones;
  let inc = obraSel ? allIncidentes.filter(i => i.obra === obraSel) : allIncidentes;
  let cha = obraSel ? allCharlas.filter(c => c.obra === obraSel) : allCharlas;
  // Los números de Inicio también quedan acotados a lo que le compete a un
  // supervisor logueado, para que no digan "15 trabajadores" cuando su
  // propio módulo Trabajadores solo lista a los 5 de su equipo.
  const equipo = miEquipoActual();
  if (equipo) {
    trab = trab.filter(t => equipo.has(t.nombre));
    insp = insp.filter(i => i.inspector === miSupervisorPerfil.nombre);
    inc = inc.filter(i => equipo.has(i.trabajador));
    cha = cha.filter(c => c.relator === miSupervisorPerfil.nombre);
  }
  setStat('trabajadores', trab.filter(t=>t.estado==='Activo').length);
  setStat('inspecciones', insp.filter(i => i.estado !== 'Cerrada').length);
  setStat('incidentes', inc.filter(i => i.estado !== 'Cerrado').length);
  setStat('charlas', cha.filter(c => c.estado === 'Pendiente').length);
  renderEstadisticasSeguridad();
  renderAlertaCumpleanos(trab);
}

// Alerta de cumpleaños: discreta (no interrumpe con un popup, no aparece
// si no hay nadie de cumpleaños hoy — el contenedor queda vacío y sin
// ocupar espacio) pero funcional (compara día y mes reales de
// fechaNacimiento contra hoy, sobre los mismos trabajadores ya acotados
// por Obra activa/equipo del supervisor que el resto de Inicio).
function renderAlertaCumpleanos(trabajadores) {
  const hoy = new Date();
  const mesHoy = hoy.getMonth(), diaHoy = hoy.getDate();
  const cumpleaneros = trabajadores
    .filter(t => t.estado === 'Activo' && t.fechaNacimiento)
    .filter(t => {
      const nac = parsearFechaNacimiento(t.fechaNacimiento);
      return nac && nac.getMonth() === mesHoy && nac.getDate() === diaHoy;
    })
    .map(t => t.nombre);
  if (cumpleaneros.length === 0) { setListHTML('alerta-cumpleanos', ''); return; }
  const texto = cumpleaneros.length === 1
    ? `Hoy cumple años <strong>${esc(cumpleaneros[0])}</strong>`
    : `Hoy cumplen años: <strong>${esc(cumpleaneros.join(', '))}</strong>`;
  setListHTML('alerta-cumpleanos', `<div class="alerta-cumple"><span class="alerta-cumple-ic">${ic('cumpleanos',16)}</span><span>${texto}</span></div>`);
}

// ── Obras (catálogo dinámico, mismo patrón que "Otro" en EPP) ──────────
function opcionesObrasDisponibles() {
  const obras = new Set([
    ...allTrabajadores.map(t => t.obra),
    ...allInspecciones.map(i => i.obra),
    ...allIncidentes.map(i => i.obra),
  ].filter(Boolean));
  return [...obras].sort((a, b) => a.localeCompare(b, 'es'));
}
function opcionesObraSelectHTML(actual) {
  return opcionesObrasDisponibles().map(o => `<option ${o===actual?'selected':''}>${esc(o)}</option>`).join('')
    + '<option value="__otra__">+ Escribir otra obra...</option>';
}
function onCambioObraSelect(selEl, otroId) {
  document.getElementById(otroId).classList.toggle('hidden', selEl.value !== '__otra__');
}

// ── Obra activa (filtro global de toda la app) ─────────────────────────
// Al entrar (cuenta interna, no subcontratista) se elige una Obra una sola
// vez — renderSelectorObraActiva() desde arrancarApp() — y desde ahí TODOS los
// módulos muestran solo lo de esa Obra, salvo Subcontratistas (módulo aparte
// por diseño) y Procedimientos (biblioteca general, sin campo Obra en el
// modelo de datos). Queda guardada en localStorage para no volver a
// preguntar la próxima vez; se puede cambiar después desde "Cambiar obra"
// en la sección Sesión. 'todas' = sin filtro (ve todo, como antes de esta
// función existir).
const OBRA_ACTIVA_KEY = 'obraActiva';
let obraActiva = localStorage.getItem(OBRA_ACTIVA_KEY) || null;
// Devuelve la obra por la que hay que filtrar, o null si no corresponde
// filtrar (todavía no se eligió ninguna, o se eligió "todas").
function obraFiltroActivo() {
  return (obraActiva && obraActiva !== 'todas') ? obraActiva : null;
}
// Para preseleccionar el <select> de Obra en los formularios de "Nuevo/a X"
// cuando ya hay una Obra activa — así no hay que volver a elegirla a mano.
function obraPreseleccionada() { return obraFiltroActivo() || ''; }
function actualizarChipObraActiva() {
  const texto = obraFiltroActivo() || 'Todas las obras';
  // Franja "Obra: ..." con acción "Cambiar obra ›" — vive arriba (móvil,
  // sidebar de escritorio e Inicio de escritorio), siempre visible en
  // cualquier módulo, para que se note y quede claro qué se puede hacer
  // (antes era un botón de solo ícono, difícil de notar).
  document.querySelectorAll('.obra-bar-nombre-actual').forEach(el => { el.textContent = texto; });
  // Un supervisor logueado está fijo a su propia obra — se oculta la acción
  // "Cambiar ›" (abrirSelectorObraActiva también la bloquea, por si acaso).
  document.querySelectorAll('.btn-obra-activa').forEach(el => { el.classList.toggle('obra-bar--fijo', !!miSupervisorPerfil); });
}
// permiteCancelar=true cuando se reabre después (botón "Cambiar obra" con
// la app ya visible) — muestra un botón para cerrar sin cambiar nada. En la
// elección inicial (justo después de cargarTodo(), #main todavía oculto) no
// hay nada que cancelar: hay que elegir sí o sí para poder seguir.
function renderSelectorObraActiva(permiteCancelar) {
  document.getElementById('btn-cerrar-elegir-obra').classList.toggle('hidden', !permiteCancelar);
  const obras = opcionesObrasDisponibles();
  // "Todas las obras" queda fijo arriba (con su propio color, para
  // distinguirla del resto) en vez de al final de la lista — si hay muchas
  // obras, antes había que scrollear toda la lista para llegar a ella.
  document.getElementById('lista-elegir-obra').innerHTML = `
    <button type="button" class="elegir-obra-item elegir-obra-item--todas" data-obra="todas" onclick="seleccionarObraActiva(this.dataset.obra)">
      <div class="elegir-obra-icon elegir-obra-icon--todas">${ic('obra',18)}</div>
      <div class="elegir-obra-nombre">Todas las obras</div>
      <div class="card-arrow">›</div>
    </button>
    ${obras.length ? '<div class="elegir-obra-divider"></div>' : ''}
    ${obras.map(o => `
    <button type="button" class="elegir-obra-item" data-obra="${esc(o)}" onclick="seleccionarObraActiva(this.dataset.obra)">
      <div class="elegir-obra-icon">${ic('obra',18)}</div>
      <div class="elegir-obra-nombre">${esc(o)}</div>
      <div class="card-arrow">›</div>
    </button>`).join('')}
  `;
  // La caja de búsqueda solo vale la pena si hay varias obras — con 1 o 2
  // solo ocuparía espacio sin ayudar en nada.
  const buscarWrap = document.getElementById('elegir-obra-buscar-wrap');
  buscarWrap.classList.toggle('hidden', obras.length <= 6);
  document.getElementById('input-filtro-obra').value = '';
  const pantalla = document.getElementById('pantalla-elegir-obra');
  pantalla.classList.remove('hidden');
  pantalla.classList.add('app-enter');
  setTimeout(() => pantalla.classList.remove('app-enter'), 500);
}
// Filtro en vivo de la lista de obras (solo se muestra cuando hay varias —
// ver renderSelectorObraActiva). Oculta/muestra ítems ya renderizados en
// vez de volver a pedir los datos: es solo texto visible, no hace falta
// tocar el servidor para esto.
function onFiltrarListaObra(valor) {
  const q = sinTildes((valor || '').trim().toLowerCase());
  document.querySelectorAll('#lista-elegir-obra .elegir-obra-item:not(.elegir-obra-item--todas)').forEach(item => {
    const nombre = sinTildes(item.querySelector('.elegir-obra-nombre').textContent.toLowerCase());
    item.classList.toggle('hidden', !!q && !nombre.includes(q));
  });
}
function abrirSelectorObraActiva() {
  if (miSupervisorPerfil) { toast('Tu cuenta está fija a la obra ' + miSupervisorPerfil.obra, 'ok'); return; }
  renderSelectorObraActiva(true);
}
function cerrarSelectorObraActiva() { document.getElementById('pantalla-elegir-obra').classList.add('hidden'); }
function seleccionarObraActiva(obra) {
  obraActiva = obra;
  localStorage.setItem(OBRA_ACTIVA_KEY, obra);
  actualizarChipObraActiva();
  renderModulosPrincipales();
  cerrarSelectorObraActiva();
  // Siempre se entra (o se vuelve a entrar) por Inicio, scrolleado arriba
  // del todo — tanto la primera vez (recién ahora se revela la app) como en
  // un cambio posterior (ya se estaba viendo otro módulo). Con animación de
  // aparición en los dos casos, para que se sienta como un "entrar" y no un
  // simple refresco silencioso de datos.
  const main = document.getElementById('main');
  const dtSidebar = document.getElementById('desktop-sidebar');
  const dtMain = document.getElementById('desktop-main');
  irPagina('inicio');
  main.classList.remove('hidden');
  [main, dtSidebar, dtMain].forEach(el => el.classList.add('app-enter'));
  setTimeout(() => [main, dtSidebar, dtMain].forEach(el => el.classList.remove('app-enter')), 500);
}
// Al elegir la Obra en el formulario de Charla, si esa obra tiene un
// supervisor asignado se sugiere su nombre como Relator (solo si el campo
// todavía está vacío, para no pisar algo ya escrito a mano).
function onCambioObraCharla(selEl) {
  onCambioObraSelect(selEl, 'input-charla-obra-otra');
  const f = selEl.form;
  if (f && !f.relator.value) {
    const sup = supervisorDeObra(selEl.value);
    if (sup) f.relator.value = sup.nombre;
  }
}
function valorObra(selEl, otroId) {
  if (selEl.value === '__otra__') return document.getElementById(otroId).value.trim();
  return selEl.value;
}

// Versión genérica del patrón select+"otro" (usado en Obra) para cualquier
// otro campo con lista sugerida + opción de escribir libre (ver Proceso/
// Tarea del Levantamiento MIPER cuando la obra tiene Programa Edificio
// importado).
function onCambioSelectConOtro(selEl, otroId) {
  document.getElementById(otroId).classList.toggle('hidden', selEl.value !== '__otro__');
}
function valorConOtro(selEl, otroId) {
  if (selEl.value === '__otro__') return document.getElementById(otroId).value.trim();
  return selEl.value;
}

// ── Índices de seguridad (fórmulas DS40 / Mutualidad) ──────────────────
// Horas Hombre Trabajadas: se estima desde la vigencia del contrato de cada
// trabajador (fecha inicio/término) × jornada diaria estándar, porque la app
// no registra asistencia real. Ajustar HORAS_JORNADA_DIARIA si la jornada
// real de la obra es distinta.
const HORAS_JORNADA_DIARIA = 8;
let obraDashboardSel = 'todas';

function onCambioObraDashboard() {
  obraDashboardSel = document.getElementById('sel-obra-dashboard').value;
  renderEstadisticasSeguridad();
}
function esAccidenteConTiempoPerdido(inc) {
  return inc.tipo === 'Accidente Leve' || inc.tipo === 'Accidente Grave' || inc.tipo === 'Accidente Fatal';
}
function fechaISO(d) { return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
// offsetAnios permite calcular el mismo período (1 de enero → hoy) de un año anterior,
// para comparar el año actual contra el mismo punto del año pasado (año vs año).
function calcularEstadisticasSeguridad(obraSel, offsetAnios = 0) {
  const hoyReal = new Date();
  const anio = hoyReal.getFullYear() - offsetAnios;
  const hoy = new Date(anio, hoyReal.getMonth(), hoyReal.getDate());
  const inicioPeriodo = new Date(anio, 0, 1);
  const inicioPeriodoStr = `${anio}-01-01`;
  const hoyStr = fechaISO(hoy);

  const trabajadoresObra = allTrabajadores.filter(t => obraSel === 'todas' || t.obra === obraSel);
  let horasHombre = 0, sinContrato = 0;
  trabajadoresObra.forEach(t => {
    if (!t.contratoInicio) { sinContrato++; return; }
    const ini = new Date(t.contratoInicio + 'T00:00:00');
    const fin = t.contratoTermino ? new Date(t.contratoTermino + 'T00:00:00') : hoy;
    const desde = ini > inicioPeriodo ? ini : inicioPeriodo;
    const hasta = fin < hoy ? fin : hoy;
    if (hasta >= desde) {
      const dias = Math.floor((hasta - desde) / 86400000) + 1;
      horasHombre += dias * HORAS_JORNADA_DIARIA;
    }
  });

  const incidentesPeriodo = allIncidentes.filter(i =>
    (obraSel === 'todas' || i.obra === obraSel) && esAccidenteConTiempoPerdido(i) &&
    i.fecha >= inicioPeriodoStr && i.fecha <= hoyStr);
  const nAccidentes = incidentesPeriodo.length;
  const diasPerdidos = incidentesPeriodo.reduce((s, i) => s + (i.diasPerdidos || 0), 0);
  const nTrabajadoresActivos = trabajadoresObra.filter(t => t.estado === 'Activo').length;

  return {
    anio: hoy.getFullYear(), nAccidentes, diasPerdidos, horasHombre, sinContrato,
    tasaAccidentabilidad: nTrabajadoresActivos > 0 ? (nAccidentes / nTrabajadoresActivos) * 100 : 0,
    indiceFrecuencia: horasHombre > 0 ? (nAccidentes / horasHombre) * 1000000 : 0,
    indiceGravedad: horasHombre > 0 ? (diasPerdidos / horasHombre) * 1000000 : 0,
  };
}
// Tarjeta de índice con gráfico de barras comparando el mismo período del
// año anterior contra el año actual (en vez de solo mostrar el número).
function graficoIndice(nombre, color, valorActual, valorPrev, anioActual, formato) {
  const max = Math.max(valorActual, valorPrev, 0.0001);
  const hActual = Math.max(6, Math.round((valorActual / max) * 100));
  const hPrev = Math.max(6, Math.round((valorPrev / max) * 100));
  return `
    <div class="indice-card">
      <div class="indice-nombre">${nombre}</div>
      <div class="indice-valor ${color}">${formato(valorActual)}</div>
      <div class="indice-chart">
        <div class="indice-bar-col">
          <div class="indice-bar-track"><div class="indice-bar ${color}" style="height:${hPrev}%"></div></div>
          <span class="indice-bar-y">${anioActual - 1}</span>
        </div>
        <div class="indice-bar-col">
          <div class="indice-bar-track"><div class="indice-bar ${color} indice-bar--actual" style="height:${hActual}%"></div></div>
          <span class="indice-bar-y">${anioActual}</span>
        </div>
      </div>
    </div>`;
}
function renderEstadisticasSeguridad() {
  // Si hay una Obra activa global, los índices quedan fijos en esa obra —
  // el selector propio de este panel (para comparar obras entre sí) solo
  // tiene sentido cuando se está viendo "Todas las obras".
  const obraGlobal = obraFiltroActivo();
  if (obraGlobal) obraDashboardSel = obraGlobal;
  const obras = opcionesObrasDisponibles();
  if (obraDashboardSel !== 'todas' && !obras.includes(obraDashboardSel)) obraDashboardSel = 'todas';
  const st = calcularEstadisticasSeguridad(obraDashboardSel, 0);
  const stPrev = calcularEstadisticasSeguridad(obraDashboardSel, 1);

  setListHTML('stats-seguridad', `
    ${obraGlobal ? '' : `
    <div class="stats-obra-bar">${ic('obra',16)}
      <select id="sel-obra-dashboard" class="obra-selector" onchange="onCambioObraDashboard()">
        <option value="todas" ${obraDashboardSel==='todas'?'selected':''}>Todas las obras</option>
        ${obras.map(o => `<option ${o===obraDashboardSel?'selected':''}>${esc(o)}</option>`).join('')}
      </select>
    </div>`}
    <div class="indices-grid">
      ${graficoIndice('Tasa Accidentabilidad', 'blue', st.tasaAccidentabilidad, stPrev.tasaAccidentabilidad, st.anio, v => v.toFixed(1)+'%')}
      ${graficoIndice('Índice Frecuencia', 'amber', st.indiceFrecuencia, stPrev.indiceFrecuencia, st.anio, v => Math.round(v))}
      ${graficoIndice('Índice Gravedad', 'red', st.indiceGravedad, stPrev.indiceGravedad, st.anio, v => Math.round(v))}
    </div>
    <div class="stats-caption">Acumulado ${st.anio} vs. mismo período ${st.anio-1} · ${st.nAccidentes} accidente(s) con tiempo perdido · ${Math.round(st.horasHombre).toLocaleString('es-CL')} HH trabajadas (estimadas)</div>
    ${st.sinContrato > 0 ? `<div class="stats-aviso">${st.sinContrato} trabajador(es) sin fecha de contrato registrada — sus horas no se cuentan en los índices.</div>` : ''}
  `);
}

// ============================================================
// MÓDULO: TRABAJADORES
// ============================================================
let filtroTrabajadores = '';
// Sin tildes/diacríticos, para que buscar "gonzalez" encuentre "González"
// (en un teclado de celular es más natural escribir sin tilde).
function sinTildes(s) { return (s || '').normalize('NFD').replace(/[̀-ͯ]/g, ''); }
function onBuscarTrabajadores(v) {
  filtroTrabajadores = sinTildes((v || '').trim().toLowerCase());
  renderTrabajadores();
}
// A-Z de las 26 letras del abecedario (sin Ñ aparte — se agrupa con N,
// como ordena localeCompare('es')) para el índice lateral de Trabajadores.
const LETRAS_INDICE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const MESES_LARGOS = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
// Interpreta fechaNacimiento de forma tolerante al formato. El <input
// type="date"> del formulario siempre guarda ISO (AAAA-MM-DD), pero un
// valor cargado a mano directo en el Sheet puede quedar en formato
// regional chileno (DD-MM-AAAA o DD/MM/AAAA) — new Date() de JS no
// entiende ese formato y da una fecha inválida EN SILENCIO (NaN en
// vez de un error), que recién explotaba más abajo al armar el
// encabezado del mes ("Cannot read properties of undefined (reading
// 'toUpperCase')", reportado por un usuario real). Devuelve null si de
// verdad no se puede leer, para descartar esa fila en vez de romper
// toda la lista.
function parsearFechaNacimiento(valor) {
  if (!valor) return null;
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(valor);
  if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
  m = /^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})/.exec(valor);
  if (m) return new Date(+m[3], +m[2] - 1, +m[1]);
  const generico = new Date(valor);
  return isNaN(generico) ? null : generico;
}
function abrirCumpleanosTrabajadores() {
  // El usuario reportó que el botón "no hace nada" al tocarlo — un
  // onclick="..." inline que tira una excepción no muestra NADA en
  // pantalla por defecto, solo queda en la consola, invisible para
  // cualquiera que no esté con las herramientas de desarrollador
  // abiertas. Este try/catch convierte eso en un aviso real.
  try {
    renderCumpleanosTrabajadores();
    openPanel('panel-cumpleanos-trabajadores');
  } catch (e) {
    console.error('abrirCumpleanosTrabajadores:', e);
    toast('No se pudo abrir Cumpleaños: ' + e.message, 'error');
  }
}
// Resumen de cumpleaños del equipo ("igual es interesante tenerlo", a
// pedido del cliente) — mismo alcance de Obra activa/equipo del
// supervisor que el resto de Trabajadores, ordenado por el próximo en
// llegar (hoy primero), dando la vuelta a enero si ya pasó en el año.
function renderCumpleanosTrabajadores() {
  const obraSel = obraFiltroActivo();
  let lista = obraSel ? allTrabajadores.filter(t => t.obra === obraSel) : [...allTrabajadores];
  const equipo = miEquipoActual();
  if (equipo) lista = lista.filter(t => equipo.has(t.nombre) || t.nombre === miSupervisorPerfil.nombre);
  lista = lista.filter(t => t.estado === 'Activo' && t.fechaNacimiento);

  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  const filas = lista.map(t => {
    const nac = parsearFechaNacimiento(t.fechaNacimiento);
    if (!nac) return null;
    let proximo = new Date(hoy.getFullYear(), nac.getMonth(), nac.getDate());
    if (proximo < hoy) proximo = new Date(hoy.getFullYear() + 1, nac.getMonth(), nac.getDate());
    return {
      nombre: t.nombre, cargo: t.cargo, mes: nac.getMonth(), dia: nac.getDate(),
      distancia: Math.round((proximo - hoy) / 86400000),
      edadQueCumple: proximo.getFullYear() - nac.getFullYear(),
    };
  }).filter(Boolean).sort((a, b) => a.distancia - b.distancia);

  const el = document.getElementById('lista-cumpleanos-trabajadores');
  if (filas.length === 0) {
    el.innerHTML = emptyState('Sin fechas de nacimiento registradas', 'Agrégalas desde la ficha de cada trabajador');
    return;
  }

  // Destacado del próximo en llegar — con pocos trabajadores la lista de
  // abajo se veía muy vacía (solo texto chico, mucho espacio en blanco),
  // así que arriba va una tarjeta grande en degradé, mismo lenguaje
  // visual que .ficha-hero, con el nombre de quien cumple antes.
  const prox = filas[0];
  const proxEsHoy = prox.distancia === 0;
  const destacado = `
    <div class="cumple-destacado">
      <div class="cumple-destacado-ic">${ic('cumpleanos',30)}</div>
      <div class="cumple-destacado-info">
        <div class="cumple-destacado-label">${proxEsHoy ? 'Cumple hoy' : 'Próximo cumpleaños'}</div>
        <div class="cumple-destacado-nombre">${esc(prox.nombre)}</div>
        <div class="cumple-destacado-fecha">${proxEsHoy ? `Cumple ${prox.edadQueCumple} años` : `${prox.dia} de ${MESES_LARGOS[prox.mes]} · en ${prox.distancia} día${prox.distancia===1?'':'s'} · cumple ${prox.edadQueCumple}`}</div>
      </div>
    </div>`;

  let mesAnterior = null;
  el.innerHTML = destacado + filas.map(f => {
    const header = f.mes !== mesAnterior ? `<div class="letra-header">${MESES_LARGOS[f.mes].toUpperCase()}</div>` : '';
    mesAnterior = f.mes;
    const esHoy = f.distancia === 0;
    return header + `
      <div class="card card--default" onclick="abrirFichaTrabajador('${escJsAttr(f.nombre)}')">
        <div class="card-icon modulo-icon--inv">${ic('cumpleanos',17)}</div>
        <div class="card-body">
          <div class="card-title">${esc(f.nombre)}</div>
          <div class="card-sub">${esc(f.cargo || '')} · cumple ${f.edadQueCumple}</div>
        </div>
        <span class="badge ${esHoy ? 'green' : 'gray'}">${esHoy ? `${ic('cumpleanos',11)} Hoy` : `${f.dia} de ${MESES_LARGOS[f.mes]}`}</span>
      </div>`;
  }).join('');
}

function renderTrabajadores() {
  const obraSel = obraFiltroActivo();
  let activos = obraSel ? allTrabajadores.filter(t => t.obra === obraSel) : [...allTrabajadores];
  const equipo = miEquipoActual();
  // Se incluye al propio supervisor en la lista (aunque no sea "de su
  // equipo") para que pueda entrar a su ficha y gestionar su equipo desde
  // ahí — si no, quedaría sin forma de llegar a ese botón.
  if (equipo) activos = activos.filter(t => equipo.has(t.nombre) || t.nombre === miSupervisorPerfil.nombre);
  if (filtroTrabajadores) {
    activos = activos.filter(t => [t.nombre, t.rut, t.cargo, t.empresa, t.obra]
      .some(v => sinTildes((v || '').toLowerCase()).includes(filtroTrabajadores)));
  }
  activos.sort((a, b) => sinTildes(a.nombre).localeCompare(sinTildes(b.nombre), 'es', { sensitivity: 'base' }));
  if (activos.length === 0) {
    setListHTML('trabajadores', emptyState(filtroTrabajadores ? 'Sin resultados' : 'Sin trabajadores', filtroTrabajadores ? 'Prueba con otro nombre, RUT o cargo' : 'Agrega el primer trabajador'));
    renderIndiceAlfabeticoTrabajadores(new Set());
    return;
  }
  const letrasConDatos = new Set();
  let letraAnterior = null;
  setListHTML('trabajadores', activos.map(t => {
    const inicial = sinTildes(t.nombre.trim().charAt(0).toUpperCase());
    const letra = LETRAS_INDICE.includes(inicial) ? inicial : '#';
    letrasConDatos.add(letra);
    const header = letra !== letraAnterior ? `<div class="letra-header" data-letra="${letra}">${letra}</div>` : '';
    letraAnterior = letra;
    return header + `
    <div class="card card--default" onclick="abrirFichaTrabajador('${escJsAttr(t.nombre)}')">
      <div class="card-icon modulo-icon--inv">${ic('trabajadores',18)}</div>
      <div class="card-body">
        <div class="card-title">${esc(t.nombre)}</div>
        <div class="card-sub">${esc(t.cargo)} · ${esc(t.rut)}</div>
        <div class="badge-row"><span class="badge ${t.estado==='Activo'?'green':'gray'}">${esc(t.estado)}</span>
        <span class="badge blue">${esc(t.empresa)}</span>
        ${t.obra ? `<span class="badge gray">${ic('obra',11)} ${esc(t.obra)}</span>` : ''}</div>
      </div>
      <div class="card-arrow">›</div>
    </div>`;
  }).join(''));
  renderIndiceAlfabeticoTrabajadores(letrasConDatos);
}
// Índice lateral A-Z (mismo patrón que Contactos/WhatsApp): las letras sin
// ningún trabajador quedan atenuadas y no son clickeables; al tocar una
// letra activa, salta al encabezado correspondiente en la lista visible
// (mobile o escritorio, el que esté realmente en pantalla en ese momento).
function renderIndiceAlfabeticoTrabajadores(letrasConDatos) {
  const html = LETRAS_INDICE.map(l => letrasConDatos.has(l)
    ? `<span class="az-item" onclick="saltarALetraTrabajador('${l}')">${l}</span>`
    : `<span class="az-item az-item--vacia">${l}</span>`).join('');
  document.querySelectorAll('[data-azindex="trabajadores"]').forEach(el => el.innerHTML = html);
}
function saltarALetraTrabajador(letra) {
  const candidatos = document.querySelectorAll(`[data-list="trabajadores"] [data-letra="${letra}"]`);
  for (const el of candidatos) {
    if (el.offsetParent !== null) { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); break; }
  }
}

function abrirFichaTrabajador(nombre) {
  const t = allTrabajadores.find(x => x.nombre === nombre);
  if (!t) { toast('No se encontró el trabajador', 'error'); return; }

  const plantillaIrl = plantillaIrlParaCargo(t.cargo);
  const eppDeEste = allEpp.filter(e => e.trabajador === nombre);
  const grupos = {};
  const orden = [];
  eppDeEste.forEach(e => {
    const key = e.fecha + '|' + e.firma;
    if (!grupos[key]) { grupos[key] = { fecha: e.fecha, firma: e.firma, documento: e.documento, fotos: e.fotos, items: [] }; orden.push(key); }
    grupos[key].items.push(...itemsDeFilaEpp(e).map(x => `${x.item} (${x.cantidad})`));
  });
  const entregasHtml = orden.length === 0
    ? '<div class="card-sub" style="padding:6px 2px;">Sin entregas de EPP registradas.</div>'
    : orden.reverse().map(k => grupos[k]).map(g => `
        <div class="field-row">
          <span>${esc(g.fecha)}<br><span style="color:#888;font-size:12px;">${esc(g.items.join(' · '))}</span></span>
          <span class="badge-row" style="justify-content:flex-end;">
            ${g.documento ? `<a href="${esc(g.documento)}" target="_blank" class="badge blue">${ic('documento',12)} Documento</a>` : ''}
            ${g.firma ? `<a href="${esc(g.firma)}" target="_blank" class="badge blue">${ic('firma',12)} Firma</a>` : ''}
            ${(g.fotos || '').split(';').map(l => l.trim()).filter(Boolean).map((link, i) =>
              `<a href="${esc(link)}" target="_blank" class="badge blue">${ic('camara',12)} Foto ${i + 1}</a>`).join('')}
          </span>
        </div>`).join('');

  const incDeEste = allIncidentes.filter(i => i.trabajador === nombre).reverse();
  const incidentesHtml = incDeEste.length === 0
    ? '<div class="card-sub" style="padding:6px 2px;">Sin incidentes registrados.</div>'
    : incDeEste.map(i => `
        <div class="field-row">
          <span>${esc(i.fecha)} — ${esc(i.tipo)}<br><span style="color:#888;font-size:12px;">${esc(i.area)}</span></span>
          <span class="badge ${i.estado==='Cerrado'?'green':'red'}">${esc(i.estado)}</span>
        </div>`).join('');

  // Supervisor de este trabajador: prioriza la asignación manual real
  // (Supervisor Asignado); si todavía no se asignó a nadie, cae al viejo
  // criterio automático (supervisorDeObra) para no dejar el campo vacío de
  // golpe en trabajadores que aún no se han reasignado a mano.
  const supervisorDeEsteAsignado = t.supervisorAsignado && allTrabajadores.find(s => s.nombre === t.supervisorAsignado && s.esSupervisor);
  const supervisorDeEste = !t.esSupervisor ? (supervisorDeEsteAsignado || supervisorDeObra(t.obra)) : null;
  let equipoHtml = '';
  if (t.esSupervisor) {
    const equipo = trabajadoresACargoDe(t);
    const incidentesEquipo = allIncidentes.filter(i => equipo.some(w => w.nombre === i.trabajador));
    equipoHtml = `
    <div class="sec-label" style="margin-top:20px;">Trabajadores a cargo (${equipo.length})</div>
    ${equipo.length === 0 ? '<div class="card-sub card-sub--wrap" style="padding:6px 2px;">Todavía no le has asignado trabajadores. Usa el botón de abajo para armar su equipo.</div>' : equipo.map(w => {
      const incW = allIncidentes.filter(i => i.trabajador === w.nombre && i.estado !== 'Cerrado');
      return `<div class="field-row" style="cursor:pointer;" onclick="closePanel('panel-ficha-trabajador'); abrirFichaTrabajador('${escJsAttr(w.nombre)}')">
        <span>${esc(w.nombre)}<br><span style="color:#888;font-size:12px;">${esc(w.cargo)}</span></span>
        ${incW.length > 0 ? `<span class="badge red">${incW.length} incidente${incW.length>1?'s':''} abierto${incW.length>1?'s':''}</span>` : '<span class="badge green">Sin incidentes abiertos</span>'}
      </div>`;
    }).join('')}
    ${incidentesEquipo.length > 0 ? `<div class="card-sub" style="padding:6px 2px;">Total histórico del equipo: ${incidentesEquipo.length} incidente${incidentesEquipo.length>1?'s':''} registrado${incidentesEquipo.length>1?'s':''}.</div>` : ''}
    <button class="action-btn" style="margin-top:8px;" onclick="abrirEditarEquipoSupervisor(${t.fila})">Editar equipo a cargo</button>
    `;
  }

  const contratoBadge = !t.contratoInicio
    ? `<span class="badge gray">Sin registrar</span>`
    : !t.contratoTermino
      ? `<span class="badge green">Vigente (indefinido)</span>`
      : t.contratoTermino < hoyISO() ? `<span class="badge red">Vencido</span>` : `<span class="badge green">Vigente</span>`;
  const alturaBadge = !t.alturaVigencia
    ? `<span class="badge gray">Sin registrar</span>`
    : t.alturaVigencia < hoyISO() ? `<span class="badge red">Vencido</span>` : `<span class="badge green">Vigente</span>`;
  const datosPersonalesCompletos = t.fechaNacimiento && t.sexo && t.direccion && t.comuna && t.telefono && t.tipoContrato;

  document.getElementById('pnl-title-ficha-trabajador').textContent = t.nombre;
  document.getElementById('ficha-trabajador-body').innerHTML = `
    <div class="ficha-hero">
      <div class="ficha-hero-icon">${ic('trabajadores',32)}</div>
      <div class="ficha-hero-info">
        <div class="ficha-hero-type">${esc(t.cargo)}</div>
        <div class="ficha-hero-name">${esc(t.nombre)}</div>
        <div class="ficha-hero-badges">
          <span class="badge ${t.estado==='Activo'?'green':'gray'}">${esc(t.estado)}</span>
          ${t.esSupervisor ? '<span class="badge amber">Supervisor de obra</span>' : ''}
        </div>
      </div>
    </div>

    <div class="ficha-section">
      <div class="ficha-sec-title"><span class="ficha-sec-icon">${ic('obra',13)}</span>Información general</div>
      <div class="field-row"><span class="fl">RUT</span><span class="fv">${esc(t.rut)}</span></div>
      <div class="field-row"><span class="fl">Empresa / Contratista</span><span class="fv">${esc(t.empresa)}</span></div>
      <div class="field-row"><span class="fl">Obra</span><span class="fv">${esc(t.obra || '—')}</span></div>
      <div class="field-row"><span class="fl">Fecha de ingreso</span><span class="fv">${esc(t.fechaIngreso || '—')}</span></div>
      ${t.foto ? `<div class="field-row"><span class="fl">Foto</span><a href="${esc(t.foto)}" target="_blank" class="badge blue">${ic('camara',12)} Ver foto</a></div>` : ''}
    </div>

    <div class="ficha-section">
      <div class="ficha-sec-title"><span class="ficha-sec-icon">${ic('documento',13)}</span>IRL — Actividades a desarrollar</div>
      ${plantillaIrl
        ? `<div class="field-row" style="flex-direction:column;align-items:flex-start;gap:8px;">
             <span class="fl" style="flex-shrink:1;white-space:normal;">Plantilla según su cargo (${esc(t.cargo)})</span>
             <a href="${esc(plantillaIrl.archivo)}" target="_blank" class="badge blue">${ic('documento',12)} Descargar</a>
           </div>`
        : `<div class="card-sub card-sub--wrap" style="padding:6px 2px;">No hay una plantilla de IRL asociada al cargo "${esc(t.cargo || 'sin especificar')}".</div>`}
    </div>

    <div class="ficha-section">
      <div class="ficha-sec-title"><span class="ficha-sec-icon">${ic('check',13)}</span>Rol</div>
      <div class="field-row"><span class="fl">Rol</span>${t.esSupervisor ? '<span class="badge amber">Supervisor de obra</span>' : supervisorDeEste ? `<span>Supervisado por <span class="fv">${esc(supervisorDeEste.nombre)}</span></span>` : '<span class="badge gray">Trabajador</span>'}</div>
      ${t.esSupervisor ? `<div class="field-row"><span class="fl">Especialidades</span><span class="fv">${t.especialidadesSupervisor.length ? esc(t.especialidadesSupervisor.join(', ')) : 'Supervisor general (todos los temas)'}</span></div>` : ''}
      <button class="action-btn" onclick="abrirEditarSupervisor(${t.fila})">${t.esSupervisor ? 'Editar rol de supervisor' : 'Marcar como supervisor de esta obra'}</button>
      ${!t.esSupervisor ? `<div class="field-row"><span class="fl">Supervisor asignado</span><span class="fv">${supervisorDeEsteAsignado ? esc(supervisorDeEsteAsignado.nombre) : 'Sin asignar'}</span></div>
      <button class="action-btn" onclick="abrirAsignarSupervisor(${t.fila})">Cambiar supervisor asignado</button>` : ''}
      ${equipoHtml}
    </div>

    <div class="ficha-section">
      <div class="ficha-sec-title"><span class="ficha-sec-icon">${ic('trabajadores',13)}</span>Datos personales</div>
      <div class="field-row"><span class="fl">Estado</span>${datosPersonalesCompletos ? '<span class="badge green">Completos</span>' : '<span class="badge amber">Incompletos</span>'}</div>
      <div class="field-row"><span class="fl">Fecha de nacimiento</span><span class="fv">${esc(t.fechaNacimiento || '—')}</span></div>
      <div class="field-row"><span class="fl">Sexo</span><span class="fv">${esc(t.sexo || '—')}</span></div>
      <div class="field-row"><span class="fl">Nacionalidad</span><span class="fv">${esc(t.nacionalidad || '—')}</span></div>
      <div class="field-row"><span class="fl">Dirección</span><span class="fv">${esc(t.direccion || '—')}</span></div>
      <div class="field-row"><span class="fl">Comuna</span><span class="fv">${esc(t.comuna || '—')}</span></div>
      <div class="field-row"><span class="fl">Teléfono</span><span class="fv">${esc(t.telefono || '—')}</span></div>
      <div class="field-row"><span class="fl">Pueblo originario</span><span class="fv">${esc(t.puebloOriginario || '—')}</span></div>
      <div class="field-row"><span class="fl">Tipo de contrato</span><span class="fv">${esc(t.tipoContrato || '—')}</span></div>
      <div class="field-row"><span class="fl">Tipo de remuneración</span><span class="fv">${esc(t.tipoIngreso || '—')}</span></div>
      <div class="field-row"><span class="fl">Categoría ocupacional</span><span class="fv">${esc(t.categoriaOcupacional || '—')}</span></div>
      <button class="action-btn" onclick="abrirEditarDatosPersonales(${t.fila})">${datosPersonalesCompletos ? 'Actualizar datos personales' : 'Completar datos personales'}</button>
    </div>

    <div class="ficha-section">
      <div class="ficha-sec-title"><span class="ficha-sec-icon">${ic('documento',13)}</span>Contrato de trabajo</div>
      <div class="field-row"><span class="fl">Inicio</span><span class="fv">${esc(t.contratoInicio || '—')}</span></div>
      <div class="field-row"><span class="fl">Término</span><span class="fv">${esc(t.contratoTermino || 'Indefinido')}</span></div>
      <div class="field-row"><span class="fl">Estado</span>${contratoBadge}</div>
      ${t.contratoArchivo ? `<div class="field-row"><span class="fl">Documento</span><a href="${esc(t.contratoArchivo)}" target="_blank" class="badge blue">${ic('documento',12)} Ver contrato</a></div>` : ''}
      <button class="action-btn" onclick="abrirEditarContrato(${t.fila})">${t.contratoInicio ? 'Actualizar contrato' : 'Subir contrato'}</button>
    </div>

    <div class="ficha-section">
      <div class="ficha-sec-title"><span class="ficha-sec-icon">${ic('alerta',13)}</span>Examen de altura física</div>
      <div class="field-row"><span class="fl">Vigencia</span><span class="fv">${esc(t.alturaVigencia || '—')}</span></div>
      <div class="field-row"><span class="fl">Estado</span>${alturaBadge}</div>
      ${t.alturaArchivo ? `<div class="field-row"><span class="fl">Documento</span><a href="${esc(t.alturaArchivo)}" target="_blank" class="badge blue">${ic('documento',12)} Ver examen</a></div>` : ''}
      <button class="action-btn" onclick="abrirEditarAltura(${t.fila})">${t.alturaVigencia ? 'Actualizar examen' : 'Subir examen'}</button>
    </div>

    ${t.obra ? (() => {
      const recDs44 = capacitacionDs44RecordDe(t.nombre, t.obra);
      const estadoDs44 = ds44Estado(recDs44);
      return `
    <div class="ficha-section">
      <div class="ficha-sec-title"><span class="ficha-sec-icon">${ic('capacitacion',13)}</span>Capacitación DS44 (8 hrs)</div>
      <div class="field-row"><span class="fl">Vigencia</span><span class="fv">${esc(recDs44 && recDs44.fechaVencimiento || '—')}</span></div>
      <div class="field-row"><span class="fl">Estado</span><span class="badge ${estadoDs44.badge}">${esc(estadoDs44.label)}</span></div>
      ${recDs44 && recDs44.certificado ? `<div class="field-row"><span class="fl">Documento</span><a href="${esc(recDs44.certificado)}" target="_blank" class="badge blue">${ic('documento',12)} Ver certificado</a></div>` : ''}
      <button class="action-btn" onclick="abrirEditarDs44('${escJsAttr(t.nombre)}','${escJsAttr(t.obra)}')">${recDs44 && recDs44.fechaVencimiento ? 'Actualizar certificado' : 'Subir certificado'}</button>
    </div>`;
    })() : ''}

    ${miSupervisorPerfil ? '' : `
    <div class="ficha-section">
      <div class="ficha-sec-title"><span class="ficha-sec-icon">${ic('epp',13)}</span>Historial de EPP entregado</div>
      ${entregasHtml}
    </div>`}

    <div class="ficha-section">
      <div class="ficha-sec-title"><span class="ficha-sec-icon">${ic('incidentes',13)}</span>Incidentes relacionados</div>
      ${incidentesHtml}
    </div>
  `;
  openPanel('panel-ficha-trabajador');
}
function abrirEditarContrato(fila) {
  const t = allTrabajadores.find(x => x.fila === fila);
  if (!t) return;
  const f = document.getElementById('form-editar-contrato');
  f.reset();
  f.fila.value = fila;
  f.inicio.value = t.contratoInicio || '';
  f.termino.value = t.contratoTermino || '';
  openPanel('panel-editar-contrato');
}
async function guardarContrato(ev) {
  if (bloquearSiViewer()) return;
  ev.preventDefault();
  const f = ev.target;
  const fila = f.fila.value;
  const t = allTrabajadores.find(x => String(x.fila) === String(fila));
  try {
    let archivoLink = t ? t.contratoArchivo : '';
    const archivoFile = f.archivo.files[0];
    if (archivoFile) {
      const up = t ? await uploadFileTrabajador(archivoFile, t.nombre, 'contrato')
                   : await uploadFile(archivoFile, 'Trabajadores-Documentos', 'contrato_' + fila);
      archivoLink = up.link;
    }
    await ensureToken();
    const url = `${SHEETS_BASE}/${CONFIG.SHEET_ID}/values/${encodeURIComponent(`'${CONFIG.SHEET_TRABAJADORES}'!K${fila}:M${fila}`)}?valueInputOption=USER_ENTERED`;
    await fetch(url, { method:'PUT', headers:{ 'Content-Type':'application/json', ...authHeader() },
      body: JSON.stringify({ values: [[f.inicio.value, f.termino.value, archivoLink]] }) });
    toast('Contrato actualizado ✓', 'ok');
    closePanel('panel-editar-contrato');
    await cargarTodo(true);
    if (t) abrirFichaTrabajador(t.nombre);
  } catch (e) { toast(e.message, 'error'); }
}
function abrirEditarAltura(fila) {
  const t = allTrabajadores.find(x => x.fila === fila);
  if (!t) return;
  const f = document.getElementById('form-editar-altura');
  f.reset();
  f.fila.value = fila;
  f.vigencia.value = t.alturaVigencia || '';
  openPanel('panel-editar-altura');
}
async function guardarAltura(ev) {
  if (bloquearSiViewer()) return;
  ev.preventDefault();
  const f = ev.target;
  const fila = f.fila.value;
  const t = allTrabajadores.find(x => String(x.fila) === String(fila));
  try {
    let archivoLink = t ? t.alturaArchivo : '';
    const archivoFile = f.archivo.files[0];
    if (archivoFile) {
      const up = t ? await uploadFileTrabajador(archivoFile, t.nombre, 'examen_altura')
                   : await uploadFile(archivoFile, 'Trabajadores-Documentos', 'examen_altura_' + fila);
      archivoLink = up.link;
    }
    await ensureToken();
    const url = `${SHEETS_BASE}/${CONFIG.SHEET_ID}/values/${encodeURIComponent(`'${CONFIG.SHEET_TRABAJADORES}'!N${fila}:O${fila}`)}?valueInputOption=USER_ENTERED`;
    await fetch(url, { method:'PUT', headers:{ 'Content-Type':'application/json', ...authHeader() },
      body: JSON.stringify({ values: [[f.vigencia.value, archivoLink]] }) });
    toast('Examen de altura actualizado ✓', 'ok');
    closePanel('panel-editar-altura');
    await cargarTodo(true);
    if (t) abrirFichaTrabajador(t.nombre);
  } catch (e) { toast(e.message, 'error'); }
}
function abrirEditarDatosPersonales(fila) {
  const t = allTrabajadores.find(x => x.fila === fila);
  if (!t) return;
  const f = document.getElementById('form-editar-personales');
  f.reset();
  f.fila.value = fila;
  f.fechaNacimiento.value = t.fechaNacimiento || '';
  f.sexo.value = t.sexo || '';
  f.nacionalidad.value = t.nacionalidad || 'Chilena';
  f.direccion.value = t.direccion || '';
  f.comuna.value = t.comuna || '';
  f.telefono.value = t.telefono || '';
  f.puebloOriginario.value = t.puebloOriginario || 'Ninguno';
  f.tipoContrato.value = t.tipoContrato || '';
  f.tipoIngreso.value = t.tipoIngreso || '';
  f.categoriaOcupacional.value = t.categoriaOcupacional || '';
  openPanel('panel-editar-personales');
}
async function guardarDatosPersonales(ev) {
  if (bloquearSiViewer()) return;
  ev.preventDefault();
  const f = ev.target;
  const fila = f.fila.value;
  const t = allTrabajadores.find(x => String(x.fila) === String(fila));
  try {
    await ensureToken();
    const url = `${SHEETS_BASE}/${CONFIG.SHEET_ID}/values/${encodeURIComponent(`'${CONFIG.SHEET_TRABAJADORES}'!Q${fila}:Z${fila}`)}?valueInputOption=USER_ENTERED`;
    await fetch(url, { method:'PUT', headers:{ 'Content-Type':'application/json', ...authHeader() },
      body: JSON.stringify({ values: [[
        f.fechaNacimiento.value, f.sexo.value, f.nacionalidad.value, f.direccion.value,
        f.comuna.value, f.telefono.value, f.puebloOriginario.value, f.tipoContrato.value,
        f.tipoIngreso.value, f.categoriaOcupacional.value
      ]] }) });
    toast('Datos personales actualizados ✓', 'ok');
    closePanel('panel-editar-personales');
    await cargarTodo(true);
    if (t) abrirFichaTrabajador(t.nombre);
  } catch (e) { toast(e.message, 'error'); }
}
function selectTrabajadoresOptions() {
  const obraSel = obraFiltroActivo();
  return allTrabajadores.filter(t => t.estado==='Activo' && (!obraSel || t.obra === obraSel))
    .map(t => `<option value="${esc(t.nombre)}|${esc(t.rut)}">${esc(t.nombre)} — ${esc(t.rut)}</option>`).join('');
}
function onCambioObraFormTrabajador(selEl) {
  onCambioObraSelect(selEl, 'input-trabajador-obra-otra');
  const obra = valorObra(selEl, 'input-trabajador-obra-otra');
  const sups = allTrabajadores.filter(s => s.esSupervisor && s.obra === obra && s.estado === 'Activo');
  document.getElementById('sel-supervisor-trabajador').innerHTML = '<option value="">— Sin asignar —</option>' +
    sups.map(s => `<option value="${esc(s.nombre)}">${esc(s.nombre)}</option>`).join('');
}
function abrirFormTrabajador() {
  const f = document.getElementById('form-trabajador');
  f.reset();
  const selObra = document.getElementById('sel-obra-trabajador');
  selObra.innerHTML = opcionesObraSelectHTML(obraPreseleccionada());
  onCambioObraFormTrabajador(selObra);
  renderChecklistEspecialidades('checklist-especialidades-trabajador');
  document.getElementById('grupo-especialidades-trabajador').classList.add('hidden');
  openPanel('panel-form-trabajador');
}
async function guardarTrabajador(ev) {
  if (bloquearSiViewer()) return;
  ev.preventDefault();
  const f = ev.target;
  try {
    let fotoLink = '';
    const fotoFile = f.foto.files[0];
    if (fotoFile) {
      const up = await uploadFileTrabajador(fotoFile, f.nombre.value, 'foto');
      fotoLink = up.link;
    }
    const n = allTrabajadores.length + 1;
    const obra = valorObra(f.obra, 'input-trabajador-obra-otra');
    const especialidades = f.esSupervisor.checked ? recolectarEspecialidades('checklist-especialidades-trabajador').join('; ') : '';
    await appendSheet(`'${CONFIG.SHEET_TRABAJADORES}'!A:AF`, [[
      n, f.nombre.value, f.rut.value, f.cargo.value, f.empresa.value,
      f.fechaIngreso.value, f.estado.value, fotoLink, new Date().toLocaleString('es-CL'),
      obra, '', '', '', '', '', f.esSupervisor.checked ? 'Sí' : '',
      f.fechaNacimiento.value, f.sexo.value, f.nacionalidad.value, f.direccion.value,
      f.comuna.value, f.telefono.value, f.puebloOriginario.value, f.tipoContrato.value,
      f.tipoIngreso.value, f.categoriaOcupacional.value, f.correo.value, especialidades,
      f.supervisorAsignado.value,
      f.sinCorreo.checked ? 'Sí' : '', '', ''
    ]]);
    toast('Trabajador agregado ✓', 'ok');
    closePanel('panel-form-trabajador');
    cargarTodo(true);
  } catch (e) { toast(e.message, 'error'); }
}
function renderChecklistEspecialidades(contId, seleccionadas) {
  const sel = seleccionadas || [];
  document.getElementById(contId).innerHTML = ESPECIALIDADES_SUPERVISOR.map(esp => `
    <div class="chk-row" data-item="${esc(esp)}">
      <label class="chk-row-label">
        <span class="chk-row-checkbox-wrap">
          <input type="checkbox" class="chk-row-input" ${sel.includes(esp) ? 'checked' : ''}>
          <span class="chk-row-checkbox"></span>
        </span>
        <span>${esc(esp)}</span>
      </label>
    </div>`).join('');
}
function recolectarEspecialidades(contId) {
  return [...document.querySelectorAll(`#${contId} .chk-row`)]
    .filter(row => row.querySelector('.chk-row-input').checked)
    .map(row => row.dataset.item);
}
function onToggleEsSupervisorForm(chk, grupoId) {
  document.getElementById(grupoId).classList.toggle('hidden', !chk.checked);
}
function onToggleSinCorreo(chk, correoInputId) {
  const input = document.getElementById(correoInputId);
  if (!input) return;
  input.disabled = chk.checked;
  if (chk.checked) input.value = '';
}
function abrirEditarSupervisor(fila) {
  const t = allTrabajadores.find(x => x.fila === fila);
  if (!t) return;
  const f = document.getElementById('form-editar-supervisor');
  f.reset();
  f.fila.value = fila;
  f.esSupervisor.checked = t.esSupervisor;
  renderChecklistEspecialidades('checklist-especialidades-supervisor', t.especialidadesSupervisor);
  document.getElementById('grupo-especialidades-supervisor').classList.toggle('hidden', !t.esSupervisor);
  openPanel('panel-editar-supervisor');
}
async function guardarSupervisor(ev) {
  if (bloquearSiViewer()) return;
  ev.preventDefault();
  const f = ev.target;
  const fila = f.fila.value;
  const t = allTrabajadores.find(x => String(x.fila) === String(fila));
  try {
    await ensureToken();
    const esSup = f.esSupervisor.checked;
    const especialidades = esSup ? recolectarEspecialidades('checklist-especialidades-supervisor').join('; ') : '';
    const urlSup = `${SHEETS_BASE}/${CONFIG.SHEET_ID}/values/${encodeURIComponent(`'${CONFIG.SHEET_TRABAJADORES}'!P${fila}`)}?valueInputOption=USER_ENTERED`;
    await fetch(urlSup, { method:'PUT', headers:{ 'Content-Type':'application/json', ...authHeader() },
      body: JSON.stringify({ values: [[esSup ? 'Sí' : '']] }) });
    const urlEsp = `${SHEETS_BASE}/${CONFIG.SHEET_ID}/values/${encodeURIComponent(`'${CONFIG.SHEET_TRABAJADORES}'!AB${fila}`)}?valueInputOption=USER_ENTERED`;
    await fetch(urlEsp, { method:'PUT', headers:{ 'Content-Type':'application/json', ...authHeader() },
      body: JSON.stringify({ values: [[especialidades]] }) });
    toast(esSup ? 'Rol de supervisor actualizado ✓' : 'Ya no es supervisor de obra', 'ok');
    closePanel('panel-editar-supervisor');
    await cargarTodo(true);
    if (t) abrirFichaTrabajador(t.nombre);
  } catch (e) { toast(e.message, 'error'); }
}

// ── Asignación manual de supervisor por trabajador (columna AC) ─────────
// Dos formas de cargar el mismo dato (Trabajador.Supervisor Asignado): acá,
// campo por trabajador; o en bloque desde abrirEditarEquipoSupervisor.
function abrirAsignarSupervisor(fila) {
  const t = allTrabajadores.find(x => x.fila === fila);
  if (!t) return;
  const f = document.getElementById('form-asignar-supervisor');
  f.reset();
  f.fila.value = fila;
  const sups = allTrabajadores.filter(s => s.esSupervisor && s.obra === t.obra && s.estado === 'Activo');
  f.supervisor.innerHTML = '<option value="">— Sin asignar —</option>' +
    sups.map(s => `<option value="${esc(s.nombre)}" ${s.nombre===t.supervisorAsignado?'selected':''}>${esc(s.nombre)}</option>`).join('');
  openPanel('panel-asignar-supervisor');
}
async function guardarAsignarSupervisor(ev) {
  if (bloquearSiViewer()) return;
  ev.preventDefault();
  const f = ev.target;
  const fila = f.fila.value;
  const t = allTrabajadores.find(x => String(x.fila) === String(fila));
  try {
    await ensureToken();
    const url = `${SHEETS_BASE}/${CONFIG.SHEET_ID}/values/${encodeURIComponent(`'${CONFIG.SHEET_TRABAJADORES}'!AC${fila}`)}?valueInputOption=USER_ENTERED`;
    await fetch(url, { method:'PUT', headers:{ 'Content-Type':'application/json', ...authHeader() },
      body: JSON.stringify({ values: [[f.supervisor.value]] }) });
    toast(f.supervisor.value ? 'Supervisor asignado ✓' : 'Se quitó la asignación', 'ok');
    closePanel('panel-asignar-supervisor');
    await cargarTodo(true);
    if (t) abrirFichaTrabajador(t.nombre);
  } catch (e) { toast(e.message, 'error'); }
}
// Checklist de equipo desde la ficha del supervisor — asigna/desasigna
// varios trabajadores de una vez (mismo campo de fondo que arriba).
function abrirEditarEquipoSupervisor(fila) {
  const t = allTrabajadores.find(x => x.fila === fila);
  if (!t) return;
  document.getElementById('form-equipo-supervisor').fila.value = fila;
  document.getElementById('pnl-title-equipo-supervisor').textContent = `Equipo de ${t.nombre}`;
  const candidatos = allTrabajadores.filter(w => w.obra === t.obra && w.estado === 'Activo' && !w.esSupervisor);
  document.getElementById('checklist-equipo-supervisor').innerHTML = candidatos.length === 0
    ? '<div class="card-sub" style="padding:6px 2px;">No hay trabajadores (no supervisores) activos en esta obra.</div>'
    : candidatos.map(w => `
    <div class="chk-row" data-fila="${w.fila}">
      <label class="chk-row-label">
        <span class="chk-row-checkbox-wrap">
          <input type="checkbox" class="chk-row-input" ${w.supervisorAsignado===t.nombre?'checked':''}>
          <span class="chk-row-checkbox"></span>
        </span>
        <span>${esc(w.nombre)}<br><span style="color:#888;font-size:12px;">${esc(w.cargo)}${w.supervisorAsignado && w.supervisorAsignado!==t.nombre ? ' · actualmente con ' + esc(w.supervisorAsignado) : ''}</span></span>
      </label>
    </div>`).join('');
  openPanel('panel-editar-equipo-supervisor');
}
async function guardarEquipoSupervisor() {
  if (bloquearSiViewer()) return;
  const fila = document.getElementById('form-equipo-supervisor').fila.value;
  const t = allTrabajadores.find(x => String(x.fila) === String(fila));
  if (!t) return;
  try {
    await ensureToken();
    const filas = [...document.querySelectorAll('#checklist-equipo-supervisor .chk-row')];
    const cambios = filas.filter(row => {
      const w = allTrabajadores.find(x => String(x.fila) === row.dataset.fila);
      const marcado = row.querySelector('.chk-row-input').checked;
      const yaAsignado = w && w.supervisorAsignado === t.nombre;
      return marcado !== yaAsignado;
    });
    await Promise.all(cambios.map(row => {
      const marcado = row.querySelector('.chk-row-input').checked;
      const url = `${SHEETS_BASE}/${CONFIG.SHEET_ID}/values/${encodeURIComponent(`'${CONFIG.SHEET_TRABAJADORES}'!AC${row.dataset.fila}`)}?valueInputOption=USER_ENTERED`;
      return fetch(url, { method:'PUT', headers:{ 'Content-Type':'application/json', ...authHeader() },
        body: JSON.stringify({ values: [[marcado ? t.nombre : '']] }) });
    }));
    toast(cambios.length ? 'Equipo actualizado ✓' : 'Sin cambios', 'ok');
    closePanel('panel-editar-equipo-supervisor');
    await cargarTodo(true);
    abrirFichaTrabajador(t.nombre);
  } catch (e) { toast(e.message, 'error'); }
}

// ============================================================
// MÓDULO: INSPECCIONES (con foto + alerta de charla)
// ============================================================
function renderInspecciones() {
  const obraSel = obraFiltroActivo();
  let items = obraSel ? allInspecciones.filter(i => i.obra === obraSel) : [...allInspecciones];
  // Inspecciones no tiene un trabajador asociado (es por área/tema), así que
  // "lo que le compete" a un supervisor son las que él mismo hizo.
  if (miSupervisorPerfil) items = items.filter(i => i.inspector === miSupervisorPerfil.nombre);
  items = items.reverse();
  if (items.length === 0) { setListHTML('inspecciones', emptyState('Sin inspecciones', 'Registra la primera inspección')); return; }
  setListHTML('inspecciones', items.map(i => {
    const meta = NIVELES_RIESGO.find(n=>n.value===i.riesgo) || NIVELES_RIESGO[0];
    return `<div class="card card--default">
      <div class="card-icon modulo-icon--flota">${ic('inspecciones',18)}</div>
      <div class="card-body">
        <div class="card-title">${esc(i.tipo)} — ${esc(i.area)}</div>
        <div class="card-sub">${esc(i.fecha)} · ${esc(i.inspector)} · Tema: ${esc(i.tema)}</div>
        <div class="badge-row"><span class="badge ${meta.color}">Riesgo ${esc(i.riesgo)}</span>
        <span class="badge ${i.estado==='Cerrada'?'green':'gray'}">${esc(i.estado)}</span>
        ${i.foto ? `<a href="${esc(i.foto)}" target="_blank" class="badge blue">${ic('camara',12)} Foto</a>` : ''}</div>
        ${i.estado !== 'Cerrada' ? `<button class="action-btn" onclick="marcarInspeccionCerrada(${i.fila})">Cerrar inspección</button>` : ''}
      </div>
    </div>`;
  }).join(''));
}
async function marcarInspeccionCerrada(fila) {
  if (bloquearSiViewer()) return;
  try {
    await ensureToken();
    const url = `${SHEETS_BASE}/${CONFIG.SHEET_ID}/values/${encodeURIComponent(`'${CONFIG.SHEET_INSPECCIONES}'!K${fila}`)}?valueInputOption=USER_ENTERED`;
    await fetch(url, { method:'PUT', headers:{ 'Content-Type':'application/json', ...authHeader() },
      body: JSON.stringify({ values: [['Cerrada']] }) });
    toast('Inspección cerrada ✓', 'ok');
    cargarTodo(true);
  } catch (e) { toast(e.message, 'error'); }
}
function abrirFormInspeccion() {
  const f = document.getElementById('form-inspeccion');
  f.reset();
  f.fecha.value = hoyISO();
  document.getElementById('sel-tema-inspeccion').innerHTML = TEMAS_CHARLA.map(t=>`<option>${t}</option>`).join('');
  const selObra = document.getElementById('sel-obra-inspeccion');
  selObra.innerHTML = opcionesObraSelectHTML(obraPreseleccionada());
  onCambioObraSelect(selObra, 'input-inspeccion-obra-otra');
  openPanel('panel-form-inspeccion');
}
async function guardarInspeccion(ev) {
  if (bloquearSiViewer()) return;
  ev.preventDefault();
  const f = ev.target;
  try {
    let fotoLink = '';
    const fotoFile = f.foto.files[0];
    if (fotoFile) {
      const up = await uploadFile(fotoFile, 'Inspecciones', 'inspeccion_' + f.area.value.replace(/\s+/g,'_'));
      fotoLink = up.link;
    }
    const n = allInspecciones.length + 1;
    const obra = valorObra(f.obra, 'input-inspeccion-obra-otra');
    await appendSheet(`'${CONFIG.SHEET_INSPECCIONES}'!A:M`, [[
      n, f.fecha.value, f.tipo.value, f.area.value, f.inspector.value, f.tema.value,
      f.hallazgos.value, f.riesgo.value, fotoLink, f.accion.value || '', 'Abierta',
      new Date().toLocaleString('es-CL'), obra
    ]]);

    // Generar alerta de charla automáticamente
    const nCharla = allCharlas.length + 1;
    await appendSheet(`'${CONFIG.SHEET_CHARLAS}'!A:G`, [[
      nCharla, hoyISO(), f.tema.value, 'Inspección #' + n, 'Pendiente', '', ''
    ]]);

    toast('Inspección guardada ✓', 'ok');
    closePanel('panel-form-inspeccion');
    await cargarTodo(true);
    mostrarAlertaCharla(f.tema.value, f.area.value);
  } catch (e) { toast(e.message, 'error'); }
}
function mostrarAlertaCharla(tema, area) {
  document.getElementById('alerta-charla-tema').textContent = tema;
  document.getElementById('alerta-charla-area').textContent = area;
  openPanel('modal-alerta-charla');
}

// ============================================================
// DOCUMENTOS PENDIENTES DE FIRMA REMOTA (RUT) — genérico
// ------------------------------------------------------------
// Mecanismo compartido por varios módulos (Charlas, HCR, Entrega de EPP...)
// para que un grupo de trabajadores pueda firmar un documento desde su
// propio celular con su RUT, en paralelo, mientras quien está a cargo
// (relator/supervisor/quien entrega) puede firmar en el momento por quien
// no tenga cómo (ver abrirFirmarAquiPendiente). Cada módulo arma sus
// propios datos (checklist de trabajadores, firmas de jefatura, campos
// específicos) y llama a crearDocumentoEnCurso; cuando ya firmaron todos,
// se llama al finalizador de ese tipo (ver FINALIZADORES_DOCUMENTO_PENDIENTE)
// para generar el documento final — cada módulo registra el suyo.
// ============================================================
const TIPOS_DOCUMENTO_PENDIENTE = { charla: 'Charla', hcr: 'HCR', epp: 'Entrega de EPP' };
const FINALIZADORES_DOCUMENTO_PENDIENTE = {};

function documentosEnCursoAgrupados(tipo) {
  const obraSel = obraFiltroActivo();
  const porId = {};
  allDocumentosPendientes.filter(p => p.tipo === tipo).forEach(p => {
    if (obraSel && p.obra !== obraSel) return;
    if (!porId[p.idDocumento]) porId[p.idDocumento] = { idDocumento: p.idDocumento, tipo, obra: p.obra, fecha: p.fecha, titulo: p.titulo, responsable: p.responsable, asistentes: [] };
    porId[p.idDocumento].asistentes.push(p);
  });
  return Object.values(porId);
}
// Tarjeta "esperando firmas", reutilizable en la lista de cada módulo.
function tarjetaDocumentoEnCursoHTML(g, icono, claseIcono) {
  const firmados = g.asistentes.filter(a => (a.firmado||'').toLowerCase().startsWith('s')).length;
  return `
    <div class="card card--default" onclick="abrirProgresoDocumento('${esc(g.idDocumento)}')">
      <div class="card-icon ${claseIcono}">${ic(icono,18)}</div>
      <div class="card-body">
        <div class="card-title">${esc(g.titulo)}</div>
        <div class="card-sub">${esc(g.obra)} · ${esc(g.fecha)}${g.responsable ? ' · ' + esc(g.responsable) : ''}</div>
        <div class="badge-row"><span class="badge amber">Esperando firmas — ${firmados} de ${g.asistentes.length}</span></div>
      </div>
      <div class="card-arrow">›</div>
    </div>`;
}
// Crea el documento "en curso": una fila por trabajador en
// DOCUMENTOS_PENDIENTES (todas con el mismo idDocumento) y guarda
// `datosParaFinalizar` completo en localStorage — ese objeto tiene todos
// los campos que necesita el finalizador de ese tipo (firmas de jefatura,
// checklists, etc.), que no caben en la hoja genérica; hace falta este
// mismo dispositivo/navegador para poder finalizar el documento después.
// Devuelve el idDocumento creado.
async function crearDocumentoEnCurso(tipo, { obra, fecha, titulo, responsable, asistentes, datosParaFinalizar }) {
  const idDocumento = tipo + Date.now();
  localStorage.setItem('documentoEnCurso_' + idDocumento, JSON.stringify(datosParaFinalizar));
  await appendSheet(`'${CONFIG.SHEET_DOCUMENTOS_PENDIENTES}'!A:K`, asistentes.map(a => [
    idDocumento, tipo, obra, fecha, titulo, responsable || '', a.rut, a.nombre, '', '', '',
  ]));
  return idDocumento;
}

let documentoEnCursoAbiertoId = null;
let asistenteFirmandoAqui = null;
let firmarAsistentePaso = 'datos'; // 'datos' | 'codigo' | 'pin' — ver confirmarFirmaAsistente
let firmarAsistenteYaTienePin = false;
function abrirProgresoDocumento(idDocumento) {
  documentoEnCursoAbiertoId = idDocumento;
  renderProgresoDocumento();
  openPanel('panel-documento-en-curso');
}
function renderProgresoDocumento() {
  const filas = allDocumentosPendientes.filter(p => p.idDocumento === documentoEnCursoAbiertoId);
  if (filas.length === 0) { closePanel('panel-documento-en-curso'); return; }
  const firmados = filas.filter(f => (f.firmado||'').toLowerCase().startsWith('s'));
  document.getElementById('documento-en-curso-tipo').textContent = TIPOS_DOCUMENTO_PENDIENTE[filas[0].tipo] || '';
  document.getElementById('documento-en-curso-titulo').textContent = filas[0].titulo;
  document.getElementById('documento-en-curso-sub').textContent = `${filas[0].obra} · ${filas[0].fecha}${filas[0].responsable ? ' · ' + filas[0].responsable : ''}`;
  document.getElementById('documento-en-curso-progreso').textContent = `${firmados.length} de ${filas.length} firmaron`;
  document.getElementById('documento-en-curso-lista').innerHTML = filas.map(f => {
    const firmado = (f.firmado||'').toLowerCase().startsWith('s');
    return `<div class="chk-row">
      <span>${esc(capitalizarNombre(f.nombre))} <span style="color:#888;">· ${esc(f.rut)}</span></span>
      ${firmado
        ? '<span class="badge green">Firmado</span>'
        : `<span style="display:flex;gap:6px;width:100%;">
             <button class="action-btn action-btn--primary" type="button" style="flex:1;" onclick="abrirFirmarAquiPendiente('${esc(f.rut)}')">Firmar aquí</button>
             <button class="action-btn action-btn--danger" type="button" style="flex:1;" onclick="quitarTrabajadorPendiente('${esc(f.rut)}')">Quitar</button>
           </span>`}
    </div>`;
  }).join('');
  document.getElementById('btn-finalizar-documento-en-curso').classList.toggle('hidden', firmados.length !== filas.length);
}
async function actualizarProgresoDocumento() {
  await cargarTodo(true);
  renderProgresoDocumento();
}
// Alguien no queda como firmante después de todo (se anotó por error, se
// fue antes, etc.) — se saca de la lista en vez de dejarlo pendiente para
// siempre, porque el documento no se puede finalizar hasta que TODOS los
// que quedan hayan firmado.
async function quitarTrabajadorPendiente(rut) {
  if (bloquearSiViewer()) return;
  if (!confirm('¿Quitar a esta persona? No va a quedar registrada como firmante.')) return;
  const f = allDocumentosPendientes.find(p => p.idDocumento === documentoEnCursoAbiertoId && p.rut === rut);
  if (!f) return;
  try {
    await eliminarFilaSheet(CONFIG.SHEET_DOCUMENTOS_PENDIENTES, f.fila);
    await actualizarProgresoDocumento();
  } catch (e) { toast(e.message, 'error'); }
}
// Firma en el momento, desde el dispositivo de quien está a cargo — para
// quien no tenga cómo entrar a la app desde su propio celular con su RUT.
async function abrirFirmarAquiPendiente(rut) {
  const f = allDocumentosPendientes.find(p => p.idDocumento === documentoEnCursoAbiertoId && p.rut === rut);
  if (!f) return;
  asistenteFirmandoAqui = f;
  document.getElementById('firmar-asistente-progreso').textContent = 'Firma en este dispositivo';
  document.getElementById('firmar-asistente-nombre').textContent = f.nombre;
  document.getElementById('firmar-asistente-rut').textContent = f.rut;
  document.getElementById('chk-consentimiento-firmar-asistente').checked = false;
  document.getElementById('correo-firmar-asistente').value = '';
  document.getElementById('correo-firmar-asistente').disabled = false;
  document.getElementById('chk-sin-correo-firmar-asistente').checked = false;
  document.getElementById('pin-firmar-asistente').value = '';
  document.getElementById('pin-firmar-asistente-nuevo').value = '';
  document.getElementById('pin-firmar-asistente-nuevo-confirmar').value = '';
  document.getElementById('codigo-firmar-asistente').value = '';
  document.getElementById('firmar-asistente-codigo-wrap').classList.add('hidden');
  openPanel('panel-firmar-asistente');
  // Este flujo existe justo para quien no tiene cómo entrar solo con su
  // RUT (sin celular a mano) — así que tampoco puede haber pasado antes por
  // la pantalla de consentimiento, la de correo personal ni la de "crea tu
  // PIN" (las 3 son parte del mismo requisito DT, ver Fase 1). Se consulta
  // fresco (no allTrabajadores, que puede estar desactualizado) y se piden
  // acá mismo, en este mismo paso, las que todavía falten.
  const datos = await datosFirmaVigentes(f.rut);
  const faltaConsentimiento = !(datos && datos.consentimiento);
  const faltaCorreo = !(datos && (datos.correo || datos.sinCorreo));
  const yaTienePin = !!(datos && datos.tienePin);
  firmarAsistenteYaTienePin = yaTienePin;
  firmarAsistentePaso = 'datos';
  document.getElementById('firmar-asistente-consentimiento-wrap').classList.toggle('hidden', !faltaConsentimiento);
  document.getElementById('firmar-asistente-correo-wrap').classList.toggle('hidden', !faltaCorreo);
  // Si va a crear un PIN por primera vez, el campo para escribirlo recién
  // aparece DESPUÉS de verificar el código (ver confirmarFirmaAsistente) —
  // acá empieza oculto aunque corresponda crear uno nuevo.
  document.getElementById('firmar-asistente-crear-pin-wrap').classList.add('hidden');
  document.getElementById('firmar-asistente-ingresar-pin-wrap').classList.toggle('hidden', !yaTienePin);
}
// 3 pasos cuando hay que crear un PIN por primera vez (datos → código →
// pin), o 1 solo paso si ya tiene PIN (datos, derecho a firmar) — ver
// abrirFirmarAquiPendiente. El botón cambia de texto y de acción en cada
// paso; por eso acá se maneja el estado del botón a mano en vez de con
// marcarBotonCargando (que solo sabe volver al texto de ANTES del click,
// no al del paso en el que quedó la pantalla).
async function confirmarFirmaAsistente() {
  if (bloquearSiViewer()) return;
  const rut = asistenteFirmandoAqui.rut;
  const btn = document.querySelector('#panel-firmar-asistente .btn-add');
  const textoAntes = btn.textContent;
  btn.disabled = true;
  try {
    if (firmarAsistentePaso === 'datos') {
      const pidiendoConsentimiento = !document.getElementById('firmar-asistente-consentimiento-wrap').classList.contains('hidden');
      const pidiendoCorreo = !document.getElementById('firmar-asistente-correo-wrap').classList.contains('hidden');
      btn.textContent = 'Enviando...';
      if (pidiendoConsentimiento) {
        if (!document.getElementById('chk-consentimiento-firmar-asistente').checked) {
          toast('Falta aceptar el tratamiento electrónico de tus documentos', 'error'); return;
        }
        await llamarWebAppSubcontratista('registrarConsentimientoRut', { rut });
      }
      if (pidiendoCorreo) {
        const correo = document.getElementById('correo-firmar-asistente').value.trim();
        const sinCorreo = document.getElementById('chk-sin-correo-firmar-asistente').checked;
        if (!sinCorreo && !correo) { toast('Falta el correo (o marca que no tiene)', 'error'); return; }
        await llamarWebAppSubcontratista('registrarCorreoTrabajador', { rut, correo, sinCorreo });
      }
      if (!firmarAsistenteYaTienePin) {
        // Primer PIN: antes de dejar crearlo, verificamos que quien está
        // frente al dispositivo de verdad tenga acceso al correo del
        // trabajador (Ordinario 767/2023 DT — ver enviarCodigoPin).
        const resp = await llamarWebAppSubcontratista('enviarCodigoPin', { rut });
        document.getElementById('firmar-asistente-consentimiento-wrap').classList.add('hidden');
        document.getElementById('firmar-asistente-correo-wrap').classList.add('hidden');
        document.getElementById('firmar-asistente-codigo-hint').textContent = 'Te enviamos un código a ' + resp.correo;
        document.getElementById('firmar-asistente-codigo-wrap').classList.remove('hidden');
        firmarAsistentePaso = 'codigo';
        btn.textContent = 'Verificar código';
        btn.disabled = false;
        return;
      }
      // Ya tenía PIN — firma directo, sin pasos extra.
      btn.textContent = 'Firmando...';
      const pin = document.getElementById('pin-firmar-asistente').value.trim();
      if (!/^[0-9]{4,6}$/.test(pin)) { toast('Ingresa tu PIN', 'error'); return; }
      await llamarWebAppSubcontratista('firmarPendiente', { idDocumento: asistenteFirmandoAqui.idDocumento, rut, pin });
      closePanel('panel-firmar-asistente');
      toast('Firma registrada ✓', 'ok');
      await actualizarProgresoDocumento();
      return;
    }
    if (firmarAsistentePaso === 'codigo') {
      btn.textContent = 'Verificando...';
      const codigo = document.getElementById('codigo-firmar-asistente').value.trim();
      await llamarWebAppSubcontratista('verificarCodigoPin', { rut, codigo });
      document.getElementById('firmar-asistente-codigo-wrap').classList.add('hidden');
      document.getElementById('firmar-asistente-crear-pin-wrap').classList.remove('hidden');
      firmarAsistentePaso = 'pin';
      btn.textContent = 'Crear PIN y firmar';
      btn.disabled = false;
      return;
    }
    if (firmarAsistentePaso === 'pin') {
      btn.textContent = 'Firmando...';
      const nuevo = document.getElementById('pin-firmar-asistente-nuevo').value.trim();
      const confirmarPin = document.getElementById('pin-firmar-asistente-nuevo-confirmar').value.trim();
      if (!/^[0-9]{4,6}$/.test(nuevo)) { toast('El PIN debe tener entre 4 y 6 números', 'error'); return; }
      if (nuevo !== confirmarPin) { toast('Los dos PIN no coinciden', 'error'); return; }
      await llamarWebAppSubcontratista('crearPinTrabajador', { rut, pin: nuevo });
      // Antes esto escribía directo al Sheet con el token del admin — ahora
      // pasa por firmarPendiente (Apps Script), que es el único lugar que
      // conoce el hash del PIN guardado y puede verificarlo.
      await llamarWebAppSubcontratista('firmarPendiente', { idDocumento: asistenteFirmandoAqui.idDocumento, rut, pin: nuevo });
      closePanel('panel-firmar-asistente');
      toast('Firma registrada ✓', 'ok');
      await actualizarProgresoDocumento();
      return;
    }
  } catch (e) {
    toast(e.message, 'error');
  } finally {
    // Si el paso avanzó con éxito ya se dejó el botón listo arriba (con su
    // texto nuevo y disabled=false) y se salió con return antes de llegar
    // acá — este finally solo corre tras un error o una validación fallida,
    // así que sí corresponde volver al texto de antes del click.
    if (btn.disabled) { btn.disabled = false; btn.textContent = textoAntes; }
  }
}
function cancelarFirmaAsistentes() { closePanel('panel-firmar-asistente'); }
// Ya firmaron todos: llama al finalizador registrado para ese tipo (ver
// FINALIZADORES_DOCUMENTO_PENDIENTE) y limpia el registro "en curso".
async function finalizarDocumentoEnCurso(idDocumento) {
  const filas = allDocumentosPendientes.filter(p => p.idDocumento === idDocumento);
  if (filas.length === 0) return;
  const finalizador = FINALIZADORES_DOCUMENTO_PENDIENTE[filas[0].tipo];
  if (!finalizador) { toast('No se sabe cómo finalizar este tipo de documento', 'error'); return; }
  let meta = null;
  try { meta = JSON.parse(localStorage.getItem('documentoEnCurso_' + idDocumento) || 'null'); } catch (e) {}
  if (!meta) {
    toast('Este documento se inició desde otro dispositivo — ábrelo ahí para finalizarlo.', 'error');
    return;
  }
  await finalizador(meta, filas);
  await limpiarDocumentoPendiente(idDocumento, filas);
  closePanel('panel-documento-en-curso');
  await cargarTodo(true);
}
async function limpiarDocumentoPendiente(idDocumento, filas) {
  try {
    const filasOrdenadas = filas.map(f => f.fila).sort((a, b) => b - a);
    for (const fila of filasOrdenadas) { await eliminarFilaSheet(CONFIG.SHEET_DOCUMENTOS_PENDIENTES, fila); }
    localStorage.removeItem('documentoEnCurso_' + idDocumento);
  } catch (e) { console.warn('No se pudo limpiar DOCUMENTOS_PENDIENTES', e); }
}

// ============================================================
// MÓDULO: CHARLAS (alertas generadas por inspecciones)
// ============================================================
function renderCharlas() {
  const obraSel = obraFiltroActivo();
  let items = obraSel ? allCharlas.filter(c => c.obra === obraSel) : [...allCharlas];
  // Charlas no tiene un trabajador asociado (es del relator hacia varios
  // asistentes), así que "lo que le compete" a un supervisor son las que
  // él mismo dicta (Relator).
  if (miSupervisorPerfil) items = items.filter(c => c.relator === miSupervisorPerfil.nombre);
  items = items.reverse();
  const enCurso = documentosEnCursoAgrupados('charla');
  const htmlEnCurso = enCurso.map(g => tarjetaDocumentoEnCursoHTML(g, 'charlas', 'modulo-icon--flota')).join('');
  if (items.length === 0 && enCurso.length === 0) { setListHTML('charlas', emptyState('Sin charlas registradas', 'Toca "+" para registrar una charla')); return; }
  setListHTML('charlas', htmlEnCurso + items.map(c => `
    <div class="card card--default">
      <div class="card-icon modulo-icon--flota">${ic('charlas',18)}</div>
      <div class="card-body">
        <div class="card-title">${esc(c.tema)}</div>
        <div class="card-sub">${esc(c.origen)} · Generada ${esc(c.fecha)}</div>
        <div class="badge-row"><span class="badge ${c.estado==='Pendiente'?'amber':'green'}">${esc(c.estado)}</span>
        ${c.pdf ? `<a href="${esc(c.pdf)}" target="_blank" class="badge blue">${ic('documento',12)} Ver documento</a>` : ''}</div>
        ${c.estado==='Pendiente' ? `<button class="action-btn" onclick="abrirRealizarCharla(${c.fila})">Marcar realizada</button>` : ''}
      </div>
    </div>`).join(''));
}

// ── Charlas ya subidas ("biblioteca"): charlas oficiales que el cliente ya
// tiene escritas, empaquetadas como archivos del proyecto (ver
// CHARLAS_BIBLIOTECA arriba) — ya no se suben desde la app, así que esta
// lista es de solo lectura.
function actualizarContadorPlantillasCharla() {
  document.querySelectorAll('[data-count="plantillas-charla"]').forEach(el => el.textContent = CHARLAS_BIBLIOTECA.length);
}
function abrirPlantillasCharla() {
  renderPlantillasCharla();
  openPanel('panel-plantillas-charla');
}
function renderPlantillasCharla() {
  const cont = document.getElementById('lista-plantillas-charla');
  cont.innerHTML = CHARLAS_BIBLIOTECA.map(p => `
    <div class="card card--default">
      <div class="card-icon modulo-icon--flota">${ic('charlas',18)}</div>
      <div class="card-body">
        <div class="card-title">${esc(p.nombre)}</div>
        <div class="card-sub">${esc(p.codigo)}</div>
        <div class="badge-row"><a href="${esc(p.archivo)}" target="_blank" class="badge blue">${ic('documento',12)} Ver archivo</a></div>
      </div>
    </div>`).join('');
}

// ── Realizar charla: paso 1 (datos) → paso 2 (firma de asistentes) → PDF ──
let charlaEnProceso = null;

function renderChecklistAsistentesCharla() {
  const obraSel = obraFiltroActivo();
  const activos = allTrabajadores.filter(t => t.estado === 'Activo' && (!obraSel || t.obra === obraSel));
  const cont = document.getElementById('checklist-asistentes-charla');
  cont.innerHTML = activos.map(t => `
    <div class="chk-row" data-nombre="${esc(t.nombre)}" data-rut="${esc(t.rut)}">
      <label class="chk-row-label">
        <span class="chk-row-checkbox-wrap">
          <input type="checkbox" class="chk-row-input" onchange="onCambioAsistenteCharla()">
          <span class="chk-row-checkbox"></span>
        </span>
        <span>${esc(t.nombre)} <span style="color:#888;">· ${esc(t.rut)}</span></span>
      </label>
    </div>`).join('');
  // Con pocos trabajadores da lo mismo, pero con una nómina grande (ej.
  // 150+) una lista plana es imposible de revisar a mano — y ni siquiera
  // ayuda mostrarla toda de entrada con un buscador encima, sigue siendo
  // la misma lista larga hasta que escribís algo. Por eso acá NUNCA se
  // dibuja la nómina completa: sin buscar, solo se ven los ya marcados
  // (para revisar quién quedó); al buscar, se ven los que calzan (para
  // agregar). El buscador se resetea cada vez que se abre el formulario.
  const buscador = cont.previousElementSibling?.querySelector('input');
  if (buscador) buscador.value = '';
  onFiltrarAsistentesCharla('');
}
function onFiltrarAsistentesCharla(valor) {
  const q = sinTildes((valor || '').trim().toLowerCase());
  let visibles = 0;
  document.querySelectorAll('#checklist-asistentes-charla .chk-row').forEach(row => {
    const marcado = row.querySelector('.chk-row-input').checked;
    const coincide = !q || sinTildes((row.dataset.nombre + ' ' + row.dataset.rut).toLowerCase()).includes(q);
    const mostrar = q ? coincide : marcado;
    row.classList.toggle('hidden', !mostrar);
    if (mostrar) visibles++;
  });
  const vacio = document.getElementById('asistentes-charla-vacio');
  if (vacio) {
    vacio.classList.toggle('hidden', visibles > 0);
    vacio.textContent = q ? 'Sin resultados para esa búsqueda' : 'Busca un nombre o RUT para marcar asistentes';
  }
  actualizarContadorAsistentesCharla();
}
function onCambioAsistenteCharla() {
  const buscador = document.getElementById('checklist-asistentes-charla').previousElementSibling?.querySelector('input');
  onFiltrarAsistentesCharla(buscador ? buscador.value : '');
}
function actualizarContadorAsistentesCharla() {
  const marcados = document.querySelectorAll('#checklist-asistentes-charla .chk-row-input:checked').length;
  const el = document.getElementById('contador-asistentes-charla');
  if (el) el.textContent = marcados ? `${marcados} marcado${marcados === 1 ? '' : 's'}` : '';
}
// Selector opcional para elegir una de las charlas ya subidas (ver arriba).
// Esas charlas ya traen el Tema/Riesgos/Medidas escritos dentro del propio
// documento, así que al elegir una se esconden esos campos (no aplican) y en
// su lugar se piden solo los datos que ese documento deja en blanco: Cargo
// del relator, Actividad y Duración (además de Relator+firma, Obra, Fecha y
// Asistentes+firmas, que son comunes a los dos modos). Si se elige "Escribir
// desde cero" se vuelve al formulario de siempre (Hora, Tema, Riesgos,
// Medidas), para una charla que no está en la biblioteca.
function poblarSelectorPlantillaCharla() {
  const sel = document.getElementById('sel-plantilla-charla');
  sel.innerHTML = '<option value="">— Escribir desde cero —</option>' +
    CHARLAS_BIBLIOTECA.map((p, i) => `<option value="${i}">${esc(p.codigo)} — ${esc(p.nombre)}</option>`).join('');
  sel.value = '';
  onElegirPlantillaCharla(sel);
}
function onElegirPlantillaCharla(sel) {
  const p = CHARLAS_BIBLIOTECA[sel.value] || null;
  document.getElementById('grupo-charla-desde-cero').classList.toggle('hidden', !!p);
  document.getElementById('grupo-charla-plantilla-real').classList.toggle('hidden', !p);
}
function abrirRealizarCharla(fila) {
  const c = allCharlas.find(x => x.fila === fila);
  if (!c) return;
  charlaEnProceso = { fila };
  const f = document.getElementById('form-realizar-charla');
  f.reset();
  f.fecha.value = hoyISO();
  f.hora.value = horaActual();
  const selObraCharla1 = document.getElementById('sel-obra-charla');
  selObraCharla1.innerHTML = opcionesObraSelectHTML(obraPreseleccionada());
  onCambioObraSelect(selObraCharla1, 'input-charla-obra-otra');
  document.getElementById('panel-realizar-charla-titulo').textContent = 'Realizar charla';
  renderChecklistAsistentesCharla();
  poblarSelectorPlantillaCharla();
  f.tema.value = c.tema;
  resetearPinRelator();
  openPanel('panel-realizar-charla');
}
// Charla hecha "porque sí" (recorrido rutinario, decisión del prevencionista,
// etc.), sin que una Inspección o Incidente la haya generado como alerta.
function abrirNuevaCharla() {
  charlaEnProceso = { fila: null };
  const f = document.getElementById('form-realizar-charla');
  f.reset();
  f.fecha.value = hoyISO();
  f.hora.value = horaActual();
  const selObraCharla2 = document.getElementById('sel-obra-charla');
  selObraCharla2.innerHTML = opcionesObraSelectHTML(obraPreseleccionada());
  onCambioObraSelect(selObraCharla2, 'input-charla-obra-otra');
  document.getElementById('panel-realizar-charla-titulo').textContent = 'Nueva charla';
  renderChecklistAsistentesCharla();
  poblarSelectorPlantillaCharla();
  resetearPinRelator();
  openPanel('panel-realizar-charla');
}
// A partir de acá la firma de los asistentes ya NO se pide una por una en
// el momento (ver documentosEnCursoAgrupados más arriba): se crea la
// charla "en curso" con la lista de asistentes elegida, y cada quien la
// firma en paralelo desde su propio celular con su RUT (ver
// login-rut-screen / mostrarPendientesRut) — o, para quien no tenga cómo,
// el admin la firma por ella/él desde este mismo dispositivo (ver
// abrirFirmarAquiPendiente). guardarDatosCharla solo junta los datos y
// crea el documento en curso (tipo "charla"); quien la finaliza (genera el
// PDF) es FINALIZADORES_DOCUMENTO_PENDIENTE.charla, registrado más abajo.
// Firma del relator por PIN (reemplaza el dibujo a mano, a pedido del
// cliente) — a diferencia de las firmas de asistentes, esta se captura
// directo en este formulario (no pasa por DOCUMENTOS_PENDIENTES), así que
// se verifica con verificarPinTrabajador (que solo verifica, no marca
// nada como firmado) en vez de firmarPendiente.
// Código de verificación por correo antes de CREAR un PIN por primera vez
// (Ordinario 767/2023 DT) — compartido por relator, investigador y los 3
// roles de HCR (`base` es el prefijo exacto de sus wraps existentes:
// 'relator-pin', 'investigador-pin', 'hcr-pin-{tipo}'). Estos 3 formularios
// no piden correo de nuevo como sí hace "firmar aquí" (asumen que ya está
// registrado desde el login por RUT) — si no lo está, se bloquea con un
// mensaje en vez de dejar crear el PIN sin ninguna verificación.
const otpPinVerificado = new Set();
const rutActualParaOtpPin = {};
function resetearOtpPin(base) {
  otpPinVerificado.delete(base);
  const wrap = document.getElementById(`${base}-otp-wrap`);
  if (wrap) {
    wrap.classList.add('hidden');
    document.getElementById(`${base}-otp-enviar`).classList.remove('hidden');
    document.getElementById(`${base}-otp-verificar`).classList.add('hidden');
    document.getElementById(`${base}-codigo`).value = '';
    document.getElementById(`${base}-otp-hint`).textContent = '';
  }
  const sinCorreo = document.getElementById(`${base}-sin-correo-wrap`);
  if (sinCorreo) sinCorreo.classList.add('hidden');
}
function mostrarPasoPinNuevo(base, rut, datos) {
  rutActualParaOtpPin[base] = rut;
  resetearOtpPin(base);
  document.getElementById(`${base}-crear-wrap`).classList.add('hidden');
  const tieneCorreo = !!(datos && datos.correo && !datos.sinCorreo);
  if (tieneCorreo) {
    document.getElementById(`${base}-otp-wrap`).classList.remove('hidden');
  } else {
    const sinCorreo = document.getElementById(`${base}-sin-correo-wrap`);
    if (sinCorreo) sinCorreo.classList.remove('hidden');
  }
}
async function onEnviarCodigoPinUI(base) {
  const rut = rutActualParaOtpPin[base];
  const btn = document.querySelector(`#${base}-otp-enviar button`);
  const hint = document.getElementById(`${base}-otp-hint`);
  const restaurar = marcarBotonCargando(btn, 'Enviando...');
  try {
    const resp = await llamarWebAppSubcontratista('enviarCodigoPin', { rut });
    hint.textContent = 'Te enviamos un código a ' + resp.correo;
    document.getElementById(`${base}-otp-enviar`).classList.add('hidden');
    document.getElementById(`${base}-otp-verificar`).classList.remove('hidden');
  } catch (e) { toast(e.message, 'error'); }
  finally { restaurar(); }
}
async function onVerificarCodigoPinUI(base) {
  const rut = rutActualParaOtpPin[base];
  const codigo = document.getElementById(`${base}-codigo`).value.trim();
  const btn = document.querySelector(`#${base}-otp-verificar button`);
  const restaurar = marcarBotonCargando(btn, 'Verificando...');
  try {
    await llamarWebAppSubcontratista('verificarCodigoPin', { rut, codigo });
    otpPinVerificado.add(base);
    document.getElementById(`${base}-otp-wrap`).classList.add('hidden');
    document.getElementById(`${base}-crear-wrap`).classList.remove('hidden');
  } catch (e) { toast(e.message, 'error'); }
  finally { restaurar(); }
}
function resetearPinRelator() {
  document.getElementById('relator-pin-crear-wrap').classList.add('hidden');
  document.getElementById('relator-pin-ingresar-wrap').classList.add('hidden');
  document.getElementById('pin-relator-nuevo').value = '';
  document.getElementById('pin-relator-nuevo-confirmar').value = '';
  document.getElementById('pin-relator').value = '';
  resetearOtpPin('relator-pin');
}
async function onRutRelatorChange(input) {
  const rut = input.value.trim();
  if (!rut) { resetearPinRelator(); return; }
  const datos = await datosFirmaVigentes(rut);
  const tienePin = !!(datos && datos.tienePin);
  document.getElementById('relator-pin-ingresar-wrap').classList.toggle('hidden', !tienePin);
  if (tienePin) {
    document.getElementById('relator-pin-crear-wrap').classList.add('hidden');
    resetearOtpPin('relator-pin');
  } else {
    mostrarPasoPinNuevo('relator-pin', rut, datos);
  }
}
// Mismo mecanismo RUT+PIN de arriba, generalizado por "tipo" (id prefix:
// 'hcr-pin-{tipo}-...') para no triplicar el bloque entre supervisor/jefe
// de obra/prevención de HCR (ver guardarDatosHcr).
function resetearPinFirmante(tipo) {
  document.getElementById(`hcr-pin-${tipo}-crear-wrap`).classList.add('hidden');
  document.getElementById(`hcr-pin-${tipo}-ingresar-wrap`).classList.add('hidden');
  document.getElementById(`pin-hcr-${tipo}-nuevo`).value = '';
  document.getElementById(`pin-hcr-${tipo}-nuevo-confirmar`).value = '';
  document.getElementById(`pin-hcr-${tipo}`).value = '';
  resetearOtpPin(`hcr-pin-${tipo}`);
}
async function onRutHcrChange(input, tipo) {
  const rut = input.value.trim();
  if (!rut) { resetearPinFirmante(tipo); return; }
  const datos = await datosFirmaVigentes(rut);
  const tienePin = !!(datos && datos.tienePin);
  document.getElementById(`hcr-pin-${tipo}-ingresar-wrap`).classList.toggle('hidden', !tienePin);
  if (tienePin) {
    document.getElementById(`hcr-pin-${tipo}-crear-wrap`).classList.add('hidden');
    resetearOtpPin(`hcr-pin-${tipo}`);
  } else {
    mostrarPasoPinNuevo(`hcr-pin-${tipo}`, rut, datos);
  }
}
// Crea o verifica el PIN de un firmante de HCR (supervisor/jefe de obra/
// prevención) según cuál de los 2 wraps esté visible. Si el RUT viene
// vacío y la firma es opcional, no hace nada (sin contrafirma). Devuelve
// 'PIN' si quedó firmado, '' si no — mismo marcador que usan los generadores
// de PDF para dibujar el sello de texto en vez de una imagen.
async function procesarFirmaPinHcr(tipo, rut, opcional) {
  const etiqueta = { supervisor: 'supervisor', jefeobra: 'jefe de obra', prevencion: 'prevencionista' }[tipo] || tipo;
  if (!rut) {
    if (opcional) return '';
    throw new Error('Falta el RUT del ' + etiqueta);
  }
  const creando = !document.getElementById(`hcr-pin-${tipo}-crear-wrap`).classList.contains('hidden');
  if (creando) {
    if (!otpPinVerificado.has(`hcr-pin-${tipo}`)) throw new Error(`${etiqueta}: verifica el código enviado a tu correo primero`);
    const nuevo = document.getElementById(`pin-hcr-${tipo}-nuevo`).value.trim();
    const confirmar = document.getElementById(`pin-hcr-${tipo}-nuevo-confirmar`).value.trim();
    if (!/^[0-9]{4,6}$/.test(nuevo)) throw new Error(`El PIN del ${etiqueta} debe tener entre 4 y 6 números`);
    if (nuevo !== confirmar) throw new Error(`Los dos PIN del ${etiqueta} no coinciden`);
    try { await llamarWebAppSubcontratista('crearPinTrabajador', { rut, pin: nuevo }); }
    catch (e) { throw new Error(`${etiqueta}: ${e.message}`); }
  } else {
    const pin = document.getElementById(`pin-hcr-${tipo}`).value.trim();
    if (!/^[0-9]{4,6}$/.test(pin)) throw new Error(`Ingresa el PIN del ${etiqueta}`);
    try { await llamarWebAppSubcontratista('verificarPinTrabajador', { rut, pin }); }
    catch (e) { throw new Error(`${etiqueta}: ${e.message}`); }
  }
  return 'PIN';
}
async function guardarDatosCharla(ev) {
  if (bloquearSiViewer()) return;
  ev.preventDefault();
  const f = ev.target;
  const sel = document.getElementById('sel-plantilla-charla');
  const plantilla = CHARLAS_BIBLIOTECA[sel.value] || null;
  if (!plantilla && !f.tema.value) { toast('Escribe el tema tratado', 'error'); return; }
  const relatorRut = f.relatorRut.value.trim();
  if (!relatorRut) { toast('Falta el RUT del relator', 'error'); return; }
  const creandoPinRelator = !document.getElementById('relator-pin-crear-wrap').classList.contains('hidden');
  try {
    if (creandoPinRelator) {
      if (!otpPinVerificado.has('relator-pin')) { toast('Verifica el código enviado al correo del relator primero', 'error'); return; }
      const nuevo = document.getElementById('pin-relator-nuevo').value.trim();
      const confirmarPin = document.getElementById('pin-relator-nuevo-confirmar').value.trim();
      if (!/^[0-9]{4,6}$/.test(nuevo)) { toast('El PIN del relator debe tener entre 4 y 6 números', 'error'); return; }
      if (nuevo !== confirmarPin) { toast('Los dos PIN del relator no coinciden', 'error'); return; }
      await llamarWebAppSubcontratista('crearPinTrabajador', { rut: relatorRut, pin: nuevo });
    } else {
      const pin = document.getElementById('pin-relator').value.trim();
      if (!/^[0-9]{4,6}$/.test(pin)) { toast('Ingresa el PIN del relator', 'error'); return; }
      await llamarWebAppSubcontratista('verificarPinTrabajador', { rut: relatorRut, pin });
    }
  } catch (e) {
    toast(e.message, 'error');
    return;
  } finally {
    // Este botón es type="submit" — el listener genérico anti-doble-clic
    // ya lo dejó "Guardando..." al enviarse el form, hay que reactivarlo
    // acá mismo si hubo un error (mismo bug ya resuelto varias veces).
    reactivarBotonesGuardar(f);
  }

  const asistentes = [...document.querySelectorAll('#checklist-asistentes-charla .chk-row')]
    .filter(row => row.querySelector('.chk-row-input').checked)
    .map(row => ({ nombre: row.dataset.nombre, rut: row.dataset.rut }));

  charlaEnProceso = {
    ...charlaEnProceso,
    plantilla,
    relator: f.relator.value,
    relatorRut,
    firmaRelator: 'PIN',
    obra: valorObra(f.obra, 'input-charla-obra-otra'),
    fecha: f.fecha.value,
    hora: plantilla ? '' : f.hora.value,
    tema: plantilla ? plantilla.nombre : f.tema.value,
    riesgos: plantilla ? '' : f.riesgos.value,
    medidas: plantilla ? '' : f.medidas.value,
    cargoRelator: plantilla ? f.cargoRelator.value : '',
    actividad: plantilla ? f.actividad.value : '',
    duracion: plantilla ? f.duracion.value : '',
  };
  closePanel('panel-realizar-charla');

  if (asistentes.length === 0) {
    charlaEnProceso.asistentes = [];
    setTimeout(finalizarCharla, 260);
    return;
  }

  try {
    const idDocumento = await crearDocumentoEnCurso('charla', {
      obra: charlaEnProceso.obra, fecha: charlaEnProceso.fecha, titulo: charlaEnProceso.tema,
      responsable: charlaEnProceso.relator, asistentes, datosParaFinalizar: charlaEnProceso,
    });
    toast('Charla creada — esperando firmas ✓', 'ok');
    await cargarTodo(true);
    documentoEnCursoAbiertoId = idDocumento;
    renderProgresoDocumento();
    setTimeout(() => openPanel('panel-documento-en-curso'), 260);
  } catch (e) { toast(e.message, 'error'); }
}
// Genera el PDF/Excel con esas firmas (mismo generador de siempre —
// finalizarCharla no cambió) cuando ya firmaron todos los asistentes.
FINALIZADORES_DOCUMENTO_PENDIENTE.charla = async function (meta, filas) {
  charlaEnProceso = { ...meta, asistentes: filas.map(f => ({ nombre: f.nombre, rut: f.rut, firma: f.firma, fechaFirma: f.fechaFirma })) };
  await finalizarCharla();
};
async function finalizarCharla() {
  try {
    toast('Generando documento...');
    const { link: pdfLink, blob: pdfBlobGenerado } = charlaEnProceso.plantilla
      ? await generarPdfCharlaSobrePlantilla(charlaEnProceso, charlaEnProceso.plantilla)
      : await generarYSubirPdfCharla(charlaEnProceso);
    const asistentesTxto = charlaEnProceso.asistentes.map(a => `${a.nombre} (${a.rut})`).join('; ');
    await ensureToken();
    if (charlaEnProceso.fila) {
      // Charla que ya existía como alerta "Pendiente" (generada por Inspección/Incidente): actualiza esa fila
      const url = `${SHEETS_BASE}/${CONFIG.SHEET_ID}/values/${encodeURIComponent(`'${CONFIG.SHEET_CHARLAS}'!E${charlaEnProceso.fila}:N${charlaEnProceso.fila}`)}?valueInputOption=USER_ENTERED`;
      await fetch(url, { method:'PUT', headers:{ 'Content-Type':'application/json', ...authHeader() },
        body: JSON.stringify({ values: [[
          'Realizada', hoyISO(), userEmail || '', charlaEnProceso.relator, charlaEnProceso.obra, charlaEnProceso.hora,
          charlaEnProceso.riesgos, charlaEnProceso.medidas, asistentesTxto, pdfLink,
        ]] }) });
    } else {
      // Charla hecha por iniciativa propia, sin alerta previa: se agrega una fila completa nueva
      const n = allCharlas.length + 1;
      await appendSheet(`'${CONFIG.SHEET_CHARLAS}'!A:N`, [[
        n, hoyISO(), charlaEnProceso.tema, 'Manual', 'Realizada', hoyISO(), userEmail || '',
        charlaEnProceso.relator, charlaEnProceso.obra, charlaEnProceso.hora,
        charlaEnProceso.riesgos, charlaEnProceso.medidas, asistentesTxto, pdfLink,
      ]]);
    }
    toast('Charla registrada y documento generado ✓', 'ok');
    await registrarIntegridadDocumento('charla', 'Charla — ' + (charlaEnProceso.tema || charlaEnProceso.obra || ''), pdfLink, pdfBlobGenerado);
    // El relator también firmó (con su PIN) — le llega el comprobante igual
    // que a los asistentes, no solo a quienes escucharon la charla.
    const destinatarios = [...charlaEnProceso.asistentes];
    if (charlaEnProceso.relatorRut) destinatarios.push({ nombre: charlaEnProceso.relator, rut: charlaEnProceso.relatorRut });
    await enviarComprobantesAFirmantes(
      destinatarios, pdfBlobGenerado,
      'Charla_' + (charlaEnProceso.obra || 'obra').replace(/\s+/g, '_') + '_' + hoyISO(),
      'Comprobante de Charla firmada — Constructora LST',
      'Hola {{nombre}},\n\nAdjuntamos el comprobante firmado de la charla de seguridad.\n\nSaludos,\nConstructora LST'
    );
    charlaEnProceso = null;
    cargarTodo(true);
  } catch (e) { toast(e.message, 'error'); }
}

// ── Generación del PDF de Charla (plantilla plana, sin campos rellenables:
// se dibuja el texto/las firmas encima en las coordenadas exactas de cada
// campo, medidas a mano sobre la plantilla original) ──────────────────
function ddmmyyyy(iso) { return (iso || hoyISO()).split('-').reverse().join('-'); }
async function generarYSubirPdfCharla(datos) {
  const { PDFDocument, rgb, StandardFonts } = await cargarPdfLib();
  const templateBytes = await fetch('plantillas/charla_5min.pdf').then(r => r.arrayBuffer());
  const pdfDoc = await PDFDocument.load(templateBytes);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const [p1, p2] = pdfDoc.getPages();
  const H = 792;

  function cover(page, x0, top0, x1, top1) {
    page.drawRectangle({ x: x0, y: H - top1, width: x1 - x0, height: top1 - top0, color: rgb(1,1,1) });
  }
  function text(page, str, x, top, size) {
    page.drawText(str || '', { x, y: H - top, size: size || 9, font, color: rgb(0,0,0) });
  }
  function wrapLines(str, maxWidth, size) {
    const words = (str || '').split(/\s+/).filter(Boolean);
    const lines = [];
    let current = '';
    for (const w of words) {
      const test = current ? current + ' ' + w : w;
      if (font.widthOfTextAtSize(test, size) > maxWidth && current) { lines.push(current); current = w; }
      else current = test;
    }
    if (current) lines.push(current);
    return lines;
  }
  function textBlock(page, str, x, tops, maxWidth, size) {
    wrapLines(str, maxWidth, size || 9).slice(0, tops.length).forEach((line, i) => text(page, line, x, tops[i], size));
  }
  async function drawSig(page, dataUrl, x, top, w, h) {
    if (!dataUrl) return;
    if (dataUrl === 'PIN') {
      let size = 7.5; const sello = 'Firmado con PIN';
      while (size > 5 && font.widthOfTextAtSize(sello, size) > w) size -= 0.25;
      text(page, sello, x, top + 8, size);
      return;
    }
    const bytes = Uint8Array.from(atob(dataUrl.split(',')[1]), c => c.charCodeAt(0));
    const img = await pdfDoc.embedPng(bytes);
    const dims = escalarFirmaCasillero(img, w, h);
    page.drawImage(img, { x, y: H - top - dims.height, width: dims.width, height: dims.height });
  }

  // Tapar pie de página de la plantilla original y la fecha de generación vieja
  [p1, p2].forEach(p => {
    cover(p, 200, 770, 400, 790);
    cover(p, 503, 15, 560, 29);
    text(p, ddmmyyyy(hoyISO()), 504, 26);
  });

  // Encabezado
  text(p1, datos.relator, 155, 109, 10);
  text(p1, datos.obra, 155, 138.5, 10);
  text(p1, ddmmyyyy(datos.fecha), 155, 154, 10);
  text(p1, datos.hora, 422, 154, 10);
  await drawSig(p1, datos.firmaRelator, 422, 97, 130, 26);

  // Tema / Riesgos / Medidas (se reparte en las líneas disponibles de la plantilla)
  textBlock(p1, datos.tema, 52, [196, 210.6, 225.2], 505);
  textBlock(p1, datos.riesgos, 52, [266.9, 281.5, 296.1, 310.9], 505);
  textBlock(p1, datos.medidas, 52, [353.5, 368.1, 382.9, 396.2, 409.6], 505);

  // Tabla de asistentes: filas 1-12 en la página 1, 13-35 en la página 2
  const filasP1 = [453.2,478.4,503.4,528.4,553.4,578.6,603.6,628.6,653.6,678.9,703.9,728.9];
  const filasP2 = [117.3,142.3,167.3,192.3,217.5,242.6,267.6,292.5,317.8,342.8,367.8,392.8,418.0,443.0,468.0,493.0,518.0,543.2,568.2,593.2,618.2,643.4,668.4];
  for (let i = 0; i < datos.asistentes.length && i < filasP1.length; i++) {
    const a = datos.asistentes[i], top = filasP1[i];
    text(p1, a.nombre, 85, top + 8);
    text(p1, a.rut, 365, top + 8);
    await drawSig(p1, a.firma, 488, top - 1, 65, 23);
  }
  for (let i = filasP1.length; i < datos.asistentes.length && i < filasP1.length + filasP2.length; i++) {
    const a = datos.asistentes[i], top = filasP2[i - filasP1.length];
    text(p2, a.nombre, 85, top + 8);
    text(p2, a.rut, 365, top + 8);
    await drawSig(p2, a.firma, 488, top - 1, 65, 23);
  }

  // Nombre y firma del relator (línea final, página 2)
  text(p2, datos.relator, 215, 731, 10);

  const bytes = await pdfDoc.save();
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const up = await uploadFile(blob, 'Charlas', 'charla_' + (datos.obra || 'obra').replace(/\s+/g,'_'), 'pdf');
  return { link: up.link, blob };
}

// ── Charla sobre un archivo de la biblioteca (charlas reales del cliente,
// formato oficial "CHARLA DE SEGURIDAD" con casillero OBRA/TEMA/ACTIVIDAD/
// DICTADA POR/FECHA/DURACION/FIRMA + tabla NOMBRE/RUT/FIRMA de asistentes):
// el Tema/Riesgos/Medidas ya vienen escritos en el documento, así que en vez
// de escribir contenido nuevo, se dibuja solo en los espacios que ese mismo
// documento trae en blanco. Como cada archivo lo manda el cliente por
// separado, no se puede asumir que esos espacios estén siempre en el mismo
// píxel exacto (se comprobó que hasta dentro de un mismo documento la fila
// puede correrse unos pocos puntos entre página y página) — por eso se
// ubica cada campo leyendo el texto real del PDF con pdf.js en vez de
// coordenadas fijas.
let _pdfjsLib = null;
async function cargarPdfJs() {
  if (_pdfjsLib) return _pdfjsLib;
  const lib = await import('./vendor/pdf.min.mjs');
  lib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.mjs';
  _pdfjsLib = lib;
  return lib;
}
// Extrae, por página, cada fragmento de texto con su posición real (x, y en
// coordenadas PDF de origen abajo-izquierda — el mismo sistema que usa
// pdf-lib para dibujar, así que las posiciones se pueden reusar tal cual).
// Algunos PDFs traen una misma palabra partida en dos fragmentos de texto
// pegados sin espacio real entre ellos (ej. "F" + "IRMA:", visto en uno de
// los archivos reales — un detalle de cómo Word/el exportador separó los
// glifos, no algo que dependa de la app) — si no se reconstruyen, la
// etiqueta "FIRMA:" completa nunca calza con el patrón que se busca más
// abajo. Se fusionan los fragmentos de una misma fila cuyo espacio entre
// uno y el siguiente es casi cero (bien distinto del espacio real entre
// palabras separadas, de varios puntos).
function fusionarFragmentosPegados(items) {
  const ordenados = [...items].sort((a, b) => a.y !== b.y ? b.y - a.y : a.x - b.x);
  const resultado = [];
  for (const it of ordenados) {
    const anterior = resultado[resultado.length - 1];
    if (anterior && Math.abs(anterior.y - it.y) < 0.5 && (it.x - (anterior.x + anterior.ancho)) < 1) {
      anterior.texto += it.texto;
      anterior.ancho = (it.x + it.ancho) - anterior.x;
    } else {
      resultado.push({ ...it });
    }
  }
  return resultado;
}
async function extraerTextoPdfJs(bytes) {
  const pdfjsLib = await cargarPdfJs();
  const doc = await pdfjsLib.getDocument({ data: bytes }).promise;
  const paginas = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const contenido = await page.getTextContent();
    const items = contenido.items.map(it => ({
      texto: (it.str || '').trim(), x: it.transform[4], y: it.transform[5], ancho: it.width,
    })).filter(it => it.texto);
    paginas.push(fusionarFragmentosPegados(items));
  }
  return paginas;
}
// Ubica, en cada página donde aparezcan, las etiquetas del formato oficial
// de charla y calcula dónde debería ir el valor de cada una (mismo alto que
// la etiqueta, un poco a la derecha de su ancho real). Devuelve listas (una
// posición por cada página en que la etiqueta aparece, porque el casillero
// se repite igual en todas las páginas del documento) más la ubicación de
// la tabla de asistentes (página + columnas + la fila real de cada N°).
function ubicarCamposCharlaSGSST(paginas) {
  const campos = { obra: [], dictadaPor: [], cargo: [], actividad: [], fecha: [], duracion: [], firmaRelator: [], asistentes: null };
  const GAP = 8;
  paginas.forEach((items, pageIdx) => {
    const buscar = (txt) => items.find(it => it.texto === txt);
    // Las etiquetas OBRA/ACTIVIDAD/DICTADA POR/FECHA/DURACION tienen su ":"
    // como un elemento de texto aparte, más a la derecha (para que quede
    // alineado aunque las etiquetas tengan largos distintos) — hay que
    // ubicar el valor después de ESE ":", no pegado a la etiqueta.
    const buscarDosPuntos = (labelItem) => {
      if (!labelItem) return null;
      return items.find(it => it.texto === ':' && Math.abs(it.y - labelItem.y) < 2 && it.x > labelItem.x) || labelItem;
    };
    // Algunos documentos reales tienen poco espacio entre un campo y el
    // siguiente (ej. "DURACION :" y "FIRMA:" quedaron casi pegados en uno de
    // los archivos del cliente, sin espacio real para escribir la duración
    // en el medio) — se guarda hasta dónde se puede escribir sin invadir el
    // siguiente texto de esa misma fila, para que `escribir()` pueda achicar
    // la letra o, si de plano no entra, no dibujar nada ahí en vez de
    // encimarse con la etiqueta de al lado.
    const limiteDerecho = (inicio, y) => {
      let limite = inicio + 400;
      items.forEach(it => { if (Math.abs(it.y - y) < 2 && it.x > inicio + 1 && it.x < limite) limite = it.x; });
      return limite;
    };
    const agregar = (lista, labelItem) => {
      if (!labelItem) return;
      const ancla = buscarDosPuntos(labelItem);
      const inicio = ancla.x + ancla.ancho;
      // El límite se calcula desde el final "crudo" del ancla (antes de
      // aplicar el GAP) — si se calculara después del GAP, un GAP que ya se
      // pase de largo (como pasó con "DURACION :" seguido de "FIRMA:" casi
      // pegado en uno de los documentos) haría que el siguiente texto de la
      // fila quedara ANTES del punto de partida y el choque nunca se detectara.
      const limite = limiteDerecho(inicio, labelItem.y);
      const x = Math.min(inicio + GAP, limite - 2);
      lista.push({ page: pageIdx, x, y: labelItem.y, limite });
    };
    agregar(campos.obra, buscar('OBRA'));
    agregar(campos.dictadaPor, buscar('DICTADA POR'));
    agregar(campos.cargo, buscar('Cargo:'));
    agregar(campos.actividad, buscar('ACTIVIDAD'));
    agregar(campos.fecha, buscar('FECHA'));
    const duracionItem = buscar('DURACION');
    agregar(campos.duracion, duracionItem);
    // La etiqueta de la firma del relator viene en la misma fila que
    // DURACION, pero el texto puede venir como "FIRMA" o "FIRMA:" según el
    // documento (se vio incluso distinto entre página 1 y 2 del mismo PDF) —
    // se ubica por posición (misma fila, más a la derecha), no por texto exacto.
    if (duracionItem) {
      const firmaLabel = items.find(it => /^FIRMA:?$/.test(it.texto) && Math.abs(it.y - duracionItem.y) < 2 && it.x > duracionItem.x + 100);
      if (firmaLabel) campos.firmaRelator.push({ page: pageIdx, x: firmaLabel.x + firmaLabel.ancho + GAP, y: firmaLabel.y });
    }
    const nombreH = buscar('NOMBRE'), rutH = buscar('RUT'), firmaH = buscar('FIRMA');
    if (nombreH && rutH && firmaH && !campos.asistentes) {
      const filas = items.filter(it => /^\d+\.$/.test(it.texto)).sort((a, b) => b.y - a.y);
      if (filas.length) campos.asistentes = { page: pageIdx, rutX: rutH.x, firmaX: firmaH.x, filas };
    }
  });
  return campos;
}
async function generarPdfCharlaSobrePlantilla(datos, plantilla) {
  const { PDFDocument, rgb, StandardFonts } = await cargarPdfLib();
  const bytes = await fetch(plantilla.archivo).then(r => r.arrayBuffer());
  // pdf.js transfiere este buffer a su worker (queda "detached"), así que
  // hay que copiarlo antes de leerlo — pdf-lib necesita su propia copia intacta.
  const paginasTexto = await extraerTextoPdfJs(bytes.slice(0));
  const campos = ubicarCamposCharlaSGSST(paginasTexto);

  const pdfDoc = await PDFDocument.load(bytes);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const paginas = pdfDoc.getPages();

  // El punto (x,y) de cada campo es la posición base (baseline) del texto
  // vecino que se usó como ancla, no el centro de su casilla — para que la
  // firma quede centrada en la línea (y no "flotando" muy arriba) hay que
  // bajarla un poco: se centra su alto alrededor de baseline + capHeight/2
  // (mismo criterio ya usado para centrar texto en DIAT/Investigación).
  function escribir(lista, valor, sizeBase) {
    if (!valor) return;
    lista.forEach(pos => {
      const disponible = (pos.limite != null ? pos.limite : Infinity) - pos.x - 2;
      let size = sizeBase || 9;
      let texto = valor;
      // Si el documento no deja suficiente espacio antes del siguiente
      // texto de la fila (ver limiteDerecho más arriba), se achica la letra
      // hasta un mínimo razonable y, si aun así no entra, se recorta con
      // "…" en vez de escribir encima de la etiqueta de al lado.
      while (size > 6 && font.widthOfTextAtSize(texto, size) > disponible) size -= 0.5;
      if (font.widthOfTextAtSize(texto, size) > disponible) {
        while (texto.length > 0 && font.widthOfTextAtSize(texto + '…', size) > disponible) texto = texto.slice(0, -1);
        texto = texto ? texto + '…' : '';
      }
      if (!texto) return;
      paginas[pos.page].drawText(texto, { x: pos.x, y: pos.y, size, font, color: rgb(0,0,0) });
    });
  }
  async function firmar(lista, dataUrl, w, h) {
    if (!dataUrl) return;
    if (dataUrl === 'PIN') {
      let size = 7.5; const sello = 'Firmado con PIN';
      while (size > 5 && font.widthOfTextAtSize(sello, size) > w) size -= 0.25;
      lista.forEach(pos => {
        paginas[pos.page].drawText(sello, { x: pos.x, y: pos.y, size, font, color: rgb(0,0,0) });
      });
      return;
    }
    const imgBytes = Uint8Array.from(atob(dataUrl.split(',')[1]), c => c.charCodeAt(0));
    const img = await pdfDoc.embedPng(imgBytes);
    const dims = escalarFirmaCasillero(img, w, h);
    lista.forEach(pos => {
      const centroLinea = pos.y + 3.5;
      paginas[pos.page].drawImage(img, { x: pos.x, y: centroLinea - dims.height / 2, width: dims.width, height: dims.height });
    });
  }

  escribir(campos.obra, datos.obra);
  escribir(campos.dictadaPor, datos.relator);
  escribir(campos.cargo, datos.cargoRelator);
  escribir(campos.actividad, datos.actividad);
  escribir(campos.fecha, ddmmyyyy(datos.fecha));
  escribir(campos.duracion, datos.duracion);
  await firmar(campos.firmaRelator, datos.firmaRelator, 80, 14);

  if (campos.asistentes) {
    const { page, rutX, firmaX, filas } = campos.asistentes;
    const p = paginas[page];
    for (let i = 0; i < datos.asistentes.length && i < filas.length; i++) {
      const a = datos.asistentes[i], fila = filas[i];
      // El nombre se pega justo después del número de fila ("1.", "2.", ...)
      // en vez de alinearse con el encabezado "NOMBRE" (que queda centrado
      // en la columna) — así un nombre largo tiene todo el ancho de la
      // columna disponible para la derecha, en vez de arrancar ya corrido.
      const nombreX = fila.x + fila.ancho + 8;
      p.drawText(a.nombre, { x: nombreX, y: fila.y, size: 9, font, color: rgb(0,0,0) });
      p.drawText(a.rut, { x: rutX, y: fila.y, size: 9, font, color: rgb(0,0,0) });
      if (a.firma === 'PIN') {
        let size = 7.5; const sello = 'Firmado con PIN';
        while (size > 5 && font.widthOfTextAtSize(sello, size) > 70) size -= 0.25;
        p.drawText(sello, { x: firmaX, y: fila.y, size, font, color: rgb(0.15,0.45,0.2) });
      } else if (a.firma) {
        const imgBytes = Uint8Array.from(atob(a.firma.split(',')[1]), c => c.charCodeAt(0));
        const img = await pdfDoc.embedPng(imgBytes);
        const dims = escalarFirmaCasillero(img, 70, 14);
        const centroLinea = fila.y + 3.5;
        p.drawImage(img, { x: firmaX, y: centroLinea - dims.height / 2, width: dims.width, height: dims.height });
      }
    }
  }

  const outBytes = await pdfDoc.save();
  const blob = new Blob([outBytes], { type: 'application/pdf' });
  const up = await uploadFile(blob, 'Charlas', 'charla_' + (datos.obra || 'obra').replace(/\s+/g,'_'), 'pdf');
  return { link: up.link, blob };
}

// ============================================================
// MÓDULO: INCIDENTES Y ACCIDENTES (con foto)
// ============================================================
function renderIncidentes() {
  const obraSel = obraFiltroActivo();
  let items = obraSel ? allIncidentes.filter(i => i.obra === obraSel) : [...allIncidentes];
  const equipo = miEquipoActual();
  if (equipo) items = items.filter(i => equipo.has(i.trabajador));
  items = items.reverse();
  if (items.length === 0) { setListHTML('incidentes', emptyState('Sin incidentes registrados', '')); return; }
  setListHTML('incidentes', items.map(i => `
    <div class="card card--default" onclick="abrirDetalleIncidente(${i.fila})">
      <div class="card-icon modulo-icon--and">${ic('incidentes',18)}</div>
      <div class="card-body">
        <div class="card-title">${esc(i.tipo)}${i.trabajador ? ' — ' + esc(i.trabajador) : ''}</div>
        <div class="card-sub">${esc(i.fecha)} · ${esc(i.area)}${i.obra ? ' · ' + esc(i.obra) : ''}</div>
        <div class="badge-row"><span class="badge red">${esc(i.gravedad)}</span>
        <span class="badge ${i.estado==='Cerrado'?'green':'gray'}">${esc(i.estado)}</span>
        ${i.atencionMedicaEstado==='Pendiente' ? '<span class="badge amber">Atención médica: por definir</span>' : ''}
        ${i.atencionMedicaEstado && i.atencionMedicaEstado!=='Pendiente' ? `<span class="badge green">${esc(i.atencionMedicaEstado)}</span>` : ''}
        ${i.investigacionEstado==='Pendiente' ? '<span class="badge amber">Investigación pendiente</span>' : ''}
        ${i.investigacionEstado==='Completada' ? '<span class="badge green">Investigación completada</span>' : ''}</div>
        ${i.atencionMedicaEstado==='Pendiente' ? `<button class="action-btn" onclick="event.stopPropagation(); abrirPreguntaAtencionMedica(${i.fila})">Definir atención médica</button>` : ''}
        ${i.investigacionEstado==='Pendiente' ? `<button class="action-btn" onclick="event.stopPropagation(); abrirInvestigacion(${i.fila})">Realizar investigación</button>` : ''}
        ${i.investigacionEstado==='Completada' && i.investigacionPdf ? `<a href="${esc(i.investigacionPdf)}" target="_blank" class="badge blue" onclick="event.stopPropagation();">${ic('documento',12)} Ver informe</a>` : ''}
      </div>
      <div class="card-arrow">›</div>
    </div>`).join(''));
}
function abrirDetalleIncidente(fila) {
  const i = allIncidentes.find(x => x.fila === fila);
  if (!i) { toast('No se encontró el registro', 'error'); return; }
  // Supervisor responsable: el supervisor de la Obra del trabajador
  // involucrado (o de la Obra del incidente, si no hay trabajador asociado),
  // priorizando al que tenga la especialidad del incidente (se adivina del
  // texto igual que la sugerencia de charla, ya que Incidentes no tiene un
  // campo de Tema propio).
  const trabInvolucrado = i.trabajador && allTrabajadores.find(x => x.nombre === i.trabajador);
  const obraParaSupervisor = (trabInvolucrado && trabInvolucrado.obra) || i.obra;
  const temaIncidente = sugerirTemaCharla(`${i.descripcion} ${i.causas} ${i.area}`);
  const supervisorResponsable = supervisorDeObra(obraParaSupervisor, temaIncidente);
  document.getElementById('pnl-title-detalle-incidente').textContent = i.tipo;
  document.getElementById('detalle-incidente-body').innerHTML = `
    <div class="ficha-hero">
      <div class="ficha-hero-icon">${ic('incidentes',32)}</div>
      <div class="ficha-hero-info">
        <div class="ficha-hero-type">${esc(i.tipo)}</div>
        <div class="ficha-hero-name">${esc(i.area)}</div>
        <div class="ficha-hero-badges">
          <span class="badge red">${esc(i.gravedad)}</span>
          <span class="badge ${i.estado==='Cerrado'?'green':'gray'}">${esc(i.estado)}</span>
        </div>
      </div>
    </div>

    <div class="ficha-section">
      <div class="ficha-sec-title"><span class="ficha-sec-icon">${ic('obra',13)}</span>Información general</div>
      <div class="field-row"><span class="fl">Fecha</span><span class="fv">${esc(i.fecha)}</span></div>
      ${i.trabajador ? `<div class="field-row"><span class="fl">Trabajador</span><span class="fv">${esc(i.trabajador)}</span></div>` : ''}
      <div class="field-row"><span class="fl">Obra</span><span class="fv">${esc(i.obra || '—')}</span></div>
      ${supervisorResponsable && supervisorResponsable.nombre !== i.trabajador ? `<div class="field-row"><span class="fl">Supervisor responsable</span><span class="fv">${esc(supervisorResponsable.nombre)}</span></div>` : ''}
      <div class="field-row"><span class="fl">Días perdidos</span><span class="fv">${i.diasPerdidos || 0}</span></div>
    </div>

    <div class="ficha-section">
      <div class="ficha-sec-title"><span class="ficha-sec-icon">${ic('documento',13)}</span>Descripción</div>
      <div class="card-sub" style="white-space:normal;">${esc(i.descripcion) || '—'}</div>
      ${i.causas ? `<div class="sec-label" style="margin-top:14px;">Causas</div><div class="card-sub" style="white-space:normal;">${esc(i.causas)}</div>` : ''}
      ${i.accion ? `<div class="sec-label" style="margin-top:14px;">Acciones correctivas</div><div class="card-sub" style="white-space:normal;">${esc(i.accion)}</div>` : ''}
    </div>

    <div class="ficha-section">
      <div class="ficha-sec-title"><span class="ficha-sec-icon">${ic('hoja',13)}</span>Registro</div>
      <div class="field-row"><span class="fl">Fecha de registro</span><span class="fv">${esc(i.fechaRegistro || '—')}</span></div>
      <div class="field-row"><span class="fl">Reportado por</span><span class="fv">${esc(i.reportadoPor || '—')}</span></div>
      ${i.foto ? `<div class="field-row"><span class="fl">Foto</span><a href="${esc(i.foto)}" target="_blank" class="badge blue">${ic('camara',12)} Ver foto</a></div>` : ''}
      ${i.respaldo ? `<div class="field-row"><span class="fl">Respaldo de cierre</span><a href="${esc(i.respaldo)}" target="_blank" class="badge blue">${ic('documento',12)} Ver respaldo</a></div>` : ''}
    </div>

    ${i.atencionMedicaEstado ? `
    <div class="ficha-section">
      <div class="ficha-sec-title"><span class="ficha-sec-icon">${ic('check',13)}</span>Atención médica</div>
      <div class="field-row"><span class="fl">Estado</span><span class="badge ${i.atencionMedicaEstado==='Pendiente'?'amber':'green'}">${esc(i.atencionMedicaEstado)}</span></div>
      ${i.atencionMedicaPdf ? `<div class="field-row"><span class="fl">Documento</span><a href="${esc(i.atencionMedicaPdf)}" target="_blank" class="badge blue">${ic('documento',12)} Ver documento</a></div>` : ''}
    </div>` : ''}

    ${i.investigacionEstado ? `
    <div class="ficha-section">
      <div class="ficha-sec-title"><span class="ficha-sec-icon">${ic('lupa',13)}</span>Investigación de accidente</div>
      <div class="field-row"><span class="fl">Estado</span><span class="badge ${i.investigacionEstado==='Completada'?'green':'amber'}">${esc(i.investigacionEstado)}</span></div>
      ${i.investigacionResponsable ? `<div class="field-row"><span class="fl">Responsable</span><span class="fv">${esc(i.investigacionResponsable)}</span></div>` : ''}
      ${i.investigacionFecha ? `<div class="field-row"><span class="fl">Fecha</span><span class="fv">${esc(i.investigacionFecha)}</span></div>` : ''}
      ${i.investigacionPdf ? `<div class="field-row"><span class="fl">Informe</span><a href="${esc(i.investigacionPdf)}" target="_blank" class="badge blue">${ic('documento',12)} Ver informe</a></div>` : ''}
    </div>` : ''}

    ${i.atencionMedicaEstado === 'Pendiente' ? `<button class="action-btn" onclick="closePanel('panel-detalle-incidente'); abrirPreguntaAtencionMedica(${i.fila})">Definir atención médica</button>` : ''}
    ${i.investigacionEstado === 'Pendiente' ? `<button class="action-btn" onclick="closePanel('panel-detalle-incidente'); abrirInvestigacion(${i.fila})">Realizar investigación</button>` : ''}
    ${i.estado !== 'Cerrado' ? `<button class="action-btn" onclick="closePanel('panel-detalle-incidente'); abrirCerrarIncidente(${i.fila})">Cerrar caso</button>` : ''}
  `;
  openPanel('panel-detalle-incidente');
}
function abrirFormIncidente() {
  const f = document.getElementById('form-incidente');
  f.reset();
  f.fecha.value = hoyISO();
  document.getElementById('sel-trabajador-incidente').innerHTML =
    '<option value="">— Selecciona (opcional) —</option>' + selectTrabajadoresOptions();
  const selObra = document.getElementById('sel-obra-incidente');
  selObra.innerHTML = opcionesObraSelectHTML(obraPreseleccionada());
  onCambioObraSelect(selObra, 'input-incidente-obra-otra');
  openPanel('panel-form-incidente');
}
async function guardarIncidente(ev) {
  if (bloquearSiViewer()) return;
  ev.preventDefault();
  const f = ev.target;
  try {
    const trabNombre = f.trabajador.value ? f.trabajador.value.split('|')[0] : '';
    let fotoLink = '';
    const fotoFile = f.foto.files[0];
    if (fotoFile) {
      const up = trabNombre
        ? await uploadFileTrabajador(fotoFile, trabNombre, 'incidente_' + f.area.value.replace(/\s+/g,'_'))
        : await uploadFile(fotoFile, 'Incidentes-Accidentes', 'incidente_' + f.area.value.replace(/\s+/g,'_'));
      fotoLink = up.link;
    }
    const n = allIncidentes.length + 1;
    const obra = valorObra(f.obra, 'input-incidente-obra-otra');
    const diasPerdidos = parseInt(f.diasPerdidos.value, 10) || 0;
    // La investigación queda supeditada a resolver primero la pregunta de
    // atención médica (DIAT si es Sí, Declaración simple si es No) — no se
    // marca "Pendiente" de inmediato, se habilita recién al resolver eso.
    const atencionMedicaEstado = requiereInvestigacion(f.tipo.value) ? 'Pendiente' : '';
    await appendSheet(`'${CONFIG.SHEET_INCIDENTES}'!A:V`, [[
      n, f.fecha.value, f.tipo.value, trabNombre, f.area.value, f.descripcion.value,
      f.causas.value, f.gravedad.value, fotoLink, f.accion.value || '', 'Abierto',
      new Date().toLocaleString('es-CL'), userEmail || '', '', obra, diasPerdidos,
      '', '', '', '', atencionMedicaEstado, ''
    ]]);

    // Sugerencia automática de plan de acción según lo descrito en el incidente
    const plan = sugerirPlanAccion(f.descripcion.value, f.causas.value);

    toast('Registro guardado ✓', 'ok');
    closePanel('panel-form-incidente');
    await cargarTodo(true);

    if (plan) {
      if (plan.tipo === 'charla') {
        const nCharla = allCharlas.length + 1;
        await appendSheet(`'${CONFIG.SHEET_CHARLAS}'!A:G`, [[
          nCharla, hoyISO(), plan.valor, 'Incidente #' + n, 'Pendiente', '', ''
        ]]);
        cargarTodo(true);
      }
      mostrarAlertaPlan(plan, f.area.value, trabNombre);
    }
  } catch (e) { toast(e.message, 'error'); }
}
function mostrarAlertaPlan(plan, area, trabajador) {
  const textos = {
    charla: {
      titulo: 'Charla de seguridad sugerida',
      cuerpo: `Se recomienda realizar una <b>charla de seguridad</b> sobre:<br><span class="alerta-charla-tema">${esc(plan.valor)}</span>`,
      nota: 'Esta charla quedó registrada como <b>Pendiente</b> en el módulo "Charlas de Seguridad".',
      boton: 'Ver charlas pendientes',
    },
    epp: {
      titulo: 'Reposición de EPP sugerida',
      cuerpo: `Se recomienda <b>reponer/entregar</b>:<br><span class="alerta-charla-tema">${esc(plan.valor)}${trabajador ? ' — ' + esc(trabajador) : ''}</span>`,
      nota: 'Puedes registrar la entrega ahora mismo en el módulo de Entrega de EPP.',
      boton: 'Entregar EPP ahora',
    },
    mantencion: {
      titulo: 'Mantención sugerida',
      cuerpo: `Se recomienda:<br><span class="alerta-charla-tema">${esc(plan.valor)}</span>`,
      nota: 'Este tipo de seguimiento aún no se registra dentro de la app — coordina la mantención directamente.',
      boton: 'Entendido',
    },
  };
  const acciones = {
    charla: () => irPagina('charlas'),
    epp: () => { irPagina('epp'); abrirFormEpp(plan.valor, trabajador); },
    mantencion: () => {},
  };
  const t = textos[plan.tipo];
  document.getElementById('alerta-plan-titulo').textContent = t.titulo;
  document.getElementById('alerta-plan-cuerpo').innerHTML = t.cuerpo;
  document.getElementById('alerta-plan-nota').innerHTML = t.nota;
  document.getElementById('alerta-plan-area').textContent = area || '—';
  const btn = document.getElementById('alerta-plan-btn');
  btn.textContent = t.boton;
  btn.onclick = () => { closePanel('modal-alerta-plan'); acciones[plan.tipo](); };
  openPanel('modal-alerta-plan');
}
function abrirCerrarIncidente(fila) {
  const f = document.getElementById('form-cerrar-incidente');
  f.reset();
  f.fila.value = fila;
  openPanel('panel-cerrar-incidente');
}
async function guardarCierreIncidente(ev) {
  if (bloquearSiViewer()) return;
  ev.preventDefault();
  const f = ev.target;
  const fila = f.fila.value;
  try {
    const inc = allIncidentes.find(x => String(x.fila) === String(fila));
    let respaldoLink = '';
    const respaldoFile = f.respaldo.files[0];
    if (respaldoFile) {
      const up = (inc && inc.trabajador)
        ? await uploadFileTrabajador(respaldoFile, inc.trabajador, 'respaldo_cierre')
        : await uploadFile(respaldoFile, 'Incidentes-Accidentes', 'respaldo_cierre');
      respaldoLink = up.link;
    }
    await ensureToken();
    const urlEstado = `${SHEETS_BASE}/${CONFIG.SHEET_ID}/values/${encodeURIComponent(`'${CONFIG.SHEET_INCIDENTES}'!K${fila}`)}?valueInputOption=USER_ENTERED`;
    await fetch(urlEstado, { method:'PUT', headers:{ 'Content-Type':'application/json', ...authHeader() },
      body: JSON.stringify({ values: [['Cerrado']] }) });
    if (respaldoLink) {
      const urlRespaldo = `${SHEETS_BASE}/${CONFIG.SHEET_ID}/values/${encodeURIComponent(`'${CONFIG.SHEET_INCIDENTES}'!N${fila}`)}?valueInputOption=USER_ENTERED`;
      await fetch(urlRespaldo, { method:'PUT', headers:{ 'Content-Type':'application/json', ...authHeader() },
        body: JSON.stringify({ values: [[respaldoLink]] }) });
    }
    toast('Caso cerrado ✓', 'ok');
    closePanel('panel-cerrar-incidente');
    cargarTodo(true);
  } catch (e) { toast(e.message, 'error'); }
}

// ============================================================
// MÓDULO: ATENCIÓN MÉDICA (DIAT / Declaración de rechazo)
// Al registrar un Accidente Leve/Grave/Fatal, antes de habilitar la
// Investigación se pregunta si el trabajador necesita atención médica:
// si Sí, se llena la DIAT (Denuncia Individual de Accidente del Trabajo,
// formulario oficial de la Mutual); si No, se genera una declaración simple
// en que el trabajador manifiesta su rechazo — sin firma digital, porque
// esa se hace a mano, en persona, después.
// ============================================================
let atencionMedicaFilaIncidente = null;
function abrirPreguntaAtencionMedica(filaIncidente) {
  atencionMedicaFilaIncidente = filaIncidente;
  openPanel('panel-pregunta-atencion-medica');
}
function elegirAtencionMedica(necesitaAtencion) {
  closePanel('panel-pregunta-atencion-medica');
  setTimeout(() => {
    if (necesitaAtencion) abrirFormDiat();
    else abrirFormDeclaracion();
  }, 260);
}

// ── DIAT (Denuncia Individual de Accidente del Trabajo) ──────────────────
const DIAT_CX = {}; // los checkbox de este documento no comparten franjas, cada uno mide su propio centro
const DIAT_PROPIEDAD_EMPRESA = [
  { label: 'Pública', x: 513.2, top: 225.9 }, { label: 'Privada', x: 553.7, top: 225.9 },
];
const DIAT_TIPO_EMPRESA = [
  { label: 'Principal', x: 53.0, top: 261.1 }, { label: 'Contratista', x: 112.0, top: 261.1 },
  { label: 'Subcontratista', x: 179.7, top: 261.1 }, { label: 'De Servicios Transitorios', x: 258.3, top: 261.1 },
];
const DIAT_SEXO = [{ label: 'Hombre', x: 53.2, top: 403.9 }, { label: 'Mujer', x: 107.4, top: 403.9 }];
const DIAT_PUEBLO_ORIGINARIO = [
  { label: 'Alacalufe', x: 310.5, top: 410.5 }, { label: 'Colla', x: 374.3, top: 410.3 },
  { label: 'Quechua', x: 439.3, top: 410.6 }, { label: 'Otro', x: 521.2, top: 409.2 },
  { label: 'Atacameño', x: 310.5, top: 424.2 }, { label: 'Diaguita', x: 374.2, top: 424.1 },
  { label: 'Rapanui', x: 439.2, top: 424.3 }, { label: 'Aimara', x: 310.5, top: 438.7 },
  { label: 'Mapuche', x: 374.2, top: 438.6 }, { label: 'Yamana (Yagán)', x: 439.2, top: 438.8 },
  { label: 'Ninguno', x: 521.2, top: 438.9 },
];
const DIAT_ANTIGUEDAD_UNIDAD = [
  { label: 'Días', x: 75.3, top: 469.8 }, { label: 'Meses', x: 108.4, top: 469.5 }, { label: 'Años', x: 146.9, top: 469.5 },
];
const DIAT_TIPO_CONTRATO = [
  { label: 'Indefinido', x: 195.4, top: 470.0 }, { label: 'Plazo Fijo', x: 258.1, top: 470.0 },
  { label: 'Por Obra o Faena', x: 322.5, top: 469.5 }, { label: 'Temporada', x: 414.1, top: 470.1 },
];
const DIAT_TIPO_INGRESO = [
  { label: 'Remuneración Fija', x: 491.5, top: 478.7 }, { label: 'Remuneración Variable', x: 491.4, top: 491.7 },
  { label: 'Honorarios', x: 491.3, top: 504.7 },
];
const DIAT_CATEGORIA_OCUPACIONAL = [
  { label: 'Empleador', x: 52.9, top: 503.2 }, { label: 'Trabajador Dependiente', x: 105.0, top: 503.2 },
  { label: 'Trabajador Independiente', x: 197.9, top: 503.2 }, { label: 'Familiar no Remunerado', x: 296.3, top: 503.2 },
  { label: 'Trabajador Voluntario', x: 391.8, top: 503.2 },
];
const DIAT_AMPM_ACCIDENTE = [{ label: 'A.M.', x: 311.0, top: 551.2 }, { label: 'P.M.', x: 340.5, top: 551.2 }];
const DIAT_AMPM_INGRESO = [{ label: 'A.M.', x: 421.7, top: 551.3 }, { label: 'P.M.', x: 451.2, top: 551.3 }];
const DIAT_AMPM_SALIDA = [{ label: 'A.M.', x: 531.9, top: 551.5 }, { label: 'P.M.', x: 561.4, top: 551.5 }];
const DIAT_DESARROLLABA_HABITUAL = [{ label: 'Sí', x: 540.9, top: 719.8 }, { label: 'No', x: 564.4, top: 719.8 }];
const DIAT_CLASIFICACION_ACCIDENTE = [
  { label: 'Grave', x: 52.1, top: 757.8 }, { label: 'Fatal', x: 87.6, top: 757.8 }, { label: 'Otro', x: 120.0, top: 757.8 },
];
const DIAT_TIPO_ACCIDENTE = [{ label: 'Trabajo', x: 163.2, top: 755.0 }, { label: 'Trayecto', x: 222.9, top: 755.0 }];
const DIAT_TIPO_ACCIDENTE_TRAYECTO = [
  { label: 'Domicilio - Trabajo', x: 479.3, top: 754.1 }, { label: 'Trabajo - Domicilio', x: 479.2, top: 767.0 },
  { label: 'Entre dos Trabajos', x: 479.2, top: 779.6 },
];
const DIAT_MEDIO_PRUEBA = [
  { label: 'Parte de Carabineros', x: 51.4, top: 780.5 }, { label: 'Declaración', x: 137.4, top: 780.5 },
  { label: 'Testigos', x: 195.7, top: 780.5 }, { label: 'Otro', x: 245.5, top: 780.5 },
];
const DIAT_CLASIFICACION_DENUNCIANTE = [
  { label: 'Empleador', x: 177.5, top: 881.8 }, { label: 'Trabajador/a', x: 248.4, top: 881.7 },
  { label: 'Familiar', x: 319.8, top: 881.5 }, { label: 'Médico Tratante', x: 374.9, top: 881.6 },
  { label: 'Comité Paritario', x: 177.5, top: 896.0 }, { label: 'Empresa Usuaria', x: 272.3, top: 896.0 },
  { label: 'Otro', x: 374.9, top: 895.9 },
];

function renderChecklistsDiat() {
  renderChecklistInv('chk-diat-propiedad', DIAT_PROPIEDAD_EMPRESA, 'radio', 'diatPropiedad');
  renderChecklistInv('chk-diat-tipoempresa', DIAT_TIPO_EMPRESA, 'radio', 'diatTipoEmpresa');
  renderChecklistInv('chk-diat-sexo', DIAT_SEXO, 'radio', 'diatSexo');
  renderChecklistInv('chk-diat-pueblo', DIAT_PUEBLO_ORIGINARIO, 'radio', 'diatPueblo');
  renderChecklistInv('chk-diat-antiguedadunidad', DIAT_ANTIGUEDAD_UNIDAD, 'radio', 'diatAntiguedadUnidad');
  renderChecklistInv('chk-diat-tipocontrato', DIAT_TIPO_CONTRATO, 'radio', 'diatTipoContrato');
  renderChecklistInv('chk-diat-tipoingreso', DIAT_TIPO_INGRESO, 'radio', 'diatTipoIngreso');
  renderChecklistInv('chk-diat-categoria', DIAT_CATEGORIA_OCUPACIONAL, 'radio', 'diatCategoria');
  renderChecklistInv('chk-diat-ampm-accidente', DIAT_AMPM_ACCIDENTE, 'radio', 'diatAmpmAccidente');
  renderChecklistInv('chk-diat-ampm-ingreso', DIAT_AMPM_INGRESO, 'radio', 'diatAmpmIngreso');
  renderChecklistInv('chk-diat-ampm-salida', DIAT_AMPM_SALIDA, 'radio', 'diatAmpmSalida');
  renderChecklistInv('chk-diat-desarrollaba', DIAT_DESARROLLABA_HABITUAL, 'radio', 'diatDesarrollaba');
  renderChecklistInv('chk-diat-clasificacion', DIAT_CLASIFICACION_ACCIDENTE, 'radio', 'diatClasificacion');
  renderChecklistInv('chk-diat-tipoaccidente', DIAT_TIPO_ACCIDENTE, 'radio', 'diatTipoAccidente');
  renderChecklistInv('chk-diat-trayecto', DIAT_TIPO_ACCIDENTE_TRAYECTO, 'radio', 'diatTrayecto');
  renderChecklistInv('chk-diat-medioprueba', DIAT_MEDIO_PRUEBA, 'radio', 'diatMedioPrueba');
  renderChecklistInv('chk-diat-denunciante', DIAT_CLASIFICACION_DENUNCIANTE, 'radio', 'diatDenunciante');
}
function seleccionadoRadioInv(name) {
  const el = document.querySelector(`input[name="${name}"]:checked`);
  return el ? parseInt(el.value, 10) : -1;
}
// Marca el radio de un checklist DIAT/Investigación buscando el índice cuyo
// label calza con un valor guardado (ej. el Sexo o el Tipo de Contrato del
// trabajador) — usado para prellenar desde los datos personales guardados.
function marcarRadioPorLabel(name, catalogo, label) {
  if (!label) return;
  const idx = catalogo.findIndex(o => o.label === label);
  if (idx < 0) return;
  const el = document.querySelector(`input[name="${name}"][value="${idx}"]`);
  if (el) el.checked = true;
}

function abrirFormDiat() {
  const inc = allIncidentes.find(x => x.fila === atencionMedicaFilaIncidente);
  if (!inc) { toast('No se encontró el registro', 'error'); return; }
  const trab = inc.trabajador && allTrabajadores.find(x => x.nombre === inc.trabajador);
  const f = document.getElementById('form-diat');
  f.reset();
  f.empleadorNombre.value = 'Constructora LST SpA';
  f.trabajadorNombre.value = inc.trabajador || '';
  f.trabajadorRun.value = trab ? trab.rut : '';
  f.profesionOficio.value = trab ? trab.cargo : '';
  f.nacionalidad.value = (trab && trab.nacionalidad) || 'Chilena';
  f.fechaAccidente.value = inc.fecha || hoyISO();
  f.lugarAccidente.value = inc.area || '';
  f.direccionAccidente.value = inc.obra || '';
  f.descripcionAccidente.value = inc.descripcion || '';

  // Datos personales del trabajador (fila TRABAJADORES) — se rellenan solos
  // si ya están cargados en su ficha, en vez de escribirlos de nuevo cada
  // vez que se llena un DIAT.
  if (trab) {
    f.trabajadorDireccion.value = trab.direccion || '';
    f.trabajadorComuna.value = trab.comuna || '';
    f.trabajadorTelefono.value = trab.telefono || '';
    f.fechaNacimiento.value = trab.fechaNacimiento || '';
    f.edad.value = calcularEdad(trab.fechaNacimiento, inc.fecha);
    const antiguedad = calcularAntiguedad(trab.fechaIngreso, inc.fecha);
    if (antiguedad) f.antiguedadValor.value = antiguedad.valor;
  }

  renderChecklistsDiat();
  openPanel('panel-form-diat');
  // Los radios recién se pueden marcar después de renderChecklistsDiat()
  // (se insertan de forma síncrona arriba, así que ya existen en el DOM).
  if (trab) {
    marcarRadioPorLabel('diatSexo', DIAT_SEXO, trab.sexo);
    marcarRadioPorLabel('diatPueblo', DIAT_PUEBLO_ORIGINARIO, trab.puebloOriginario);
    marcarRadioPorLabel('diatTipoContrato', DIAT_TIPO_CONTRATO, trab.tipoContrato);
    marcarRadioPorLabel('diatTipoIngreso', DIAT_TIPO_INGRESO, trab.tipoIngreso);
    marcarRadioPorLabel('diatCategoria', DIAT_CATEGORIA_OCUPACIONAL, trab.categoriaOcupacional);
    const antiguedad = calcularAntiguedad(trab.fechaIngreso, inc.fecha);
    if (antiguedad) marcarRadioPorLabel('diatAntiguedadUnidad', DIAT_ANTIGUEDAD_UNIDAD, antiguedad.unidad);
  }
  // Clasificación del accidente prellenada según el tipo ya registrado
  const idxClasificacion = inc.tipo === 'Accidente Grave' ? 0 : inc.tipo === 'Accidente Fatal' ? 1 : 2;
  const elClasificacion = document.querySelector(`input[name="diatClasificacion"][value="${idxClasificacion}"]`);
  if (elClasificacion) elClasificacion.checked = true;
}
async function guardarDiat(ev) {
  if (bloquearSiViewer()) return;
  ev.preventDefault();
  const f = ev.target;
  try {
    toast('Generando documento...');
    const datos = {
      empleadorNombre: f.empleadorNombre.value, empleadorRut: f.empleadorRut.value,
      empleadorDireccion: f.empleadorDireccion.value, empleadorComuna: f.empleadorComuna.value,
      empleadorTelefono: f.empleadorTelefono.value,
      nTrabHombres: f.nTrabHombres.value, nTrabMujeres: f.nTrabMujeres.value,
      propiedadEmpresa: seleccionadoRadioInv('diatPropiedad'), tipoEmpresa: seleccionadoRadioInv('diatTipoEmpresa'),
      actividadEconomica: f.actividadEconomica.value, actividadEconomicaPrincipal: f.actividadEconomicaPrincipal.value,
      trabajadorNombre: f.trabajadorNombre.value, trabajadorRun: f.trabajadorRun.value,
      trabajadorDireccion: f.trabajadorDireccion.value, trabajadorComuna: f.trabajadorComuna.value,
      trabajadorTelefono: f.trabajadorTelefono.value,
      sexo: seleccionadoRadioInv('diatSexo'), edad: f.edad.value, fechaNacimiento: f.fechaNacimiento.value,
      pueblo: seleccionadoRadioInv('diatPueblo'), nacionalidad: f.nacionalidad.value, profesionOficio: f.profesionOficio.value,
      antiguedadValor: f.antiguedadValor.value, antiguedadUnidad: seleccionadoRadioInv('diatAntiguedadUnidad'),
      tipoContrato: seleccionadoRadioInv('diatTipoContrato'), tipoIngreso: seleccionadoRadioInv('diatTipoIngreso'),
      categoria: seleccionadoRadioInv('diatCategoria'),
      fechaAccidente: f.fechaAccidente.value,
      horaAccidente: f.horaAccidente.value, ampmAccidente: seleccionadoRadioInv('diatAmpmAccidente'),
      horaIngreso: f.horaIngreso.value, ampmIngreso: seleccionadoRadioInv('diatAmpmIngreso'),
      horaSalida: f.horaSalida.value, ampmSalida: seleccionadoRadioInv('diatAmpmSalida'),
      direccionAccidente: f.direccionAccidente.value, comunaAccidente: f.comunaAccidente.value,
      queHacia: f.queHacia.value, lugarAccidente: f.lugarAccidente.value, descripcionAccidente: f.descripcionAccidente.value,
      trabajoHabitual: f.trabajoHabitual.value, desarrollaba: seleccionadoRadioInv('diatDesarrollaba'),
      clasificacion: seleccionadoRadioInv('diatClasificacion'), tipoAccidente: seleccionadoRadioInv('diatTipoAccidente'),
      trayecto: seleccionadoRadioInv('diatTrayecto'), medioPrueba: seleccionadoRadioInv('diatMedioPrueba'),
      detalleMedioPrueba: f.detalleMedioPrueba.value,
      denuncianteNombre: f.denuncianteNombre.value, denuncianteRun: f.denuncianteRun.value,
      denuncianteTelefono: f.denuncianteTelefono.value, denunciante: seleccionadoRadioInv('diatDenunciante'),
    };
    const pdfLink = await generarYSubirPdfDiat(datos);

    const n = allDiat.length + 1;
    await appendSheet(`'${CONFIG.SHEET_DIAT}'!A:BA`, [[
      n, hoyISO(), atencionMedicaFilaIncidente,
      datos.empleadorNombre, datos.empleadorRut, datos.empleadorDireccion, datos.empleadorComuna, datos.empleadorTelefono,
      datos.nTrabHombres, datos.nTrabMujeres,
      datos.propiedadEmpresa>=0 ? DIAT_PROPIEDAD_EMPRESA[datos.propiedadEmpresa].label : '',
      datos.tipoEmpresa>=0 ? DIAT_TIPO_EMPRESA[datos.tipoEmpresa].label : '',
      datos.actividadEconomica, datos.actividadEconomicaPrincipal,
      datos.trabajadorNombre, datos.trabajadorRun, datos.trabajadorDireccion, datos.trabajadorComuna, datos.trabajadorTelefono,
      datos.sexo>=0 ? DIAT_SEXO[datos.sexo].label : '', datos.edad, datos.fechaNacimiento,
      datos.pueblo>=0 ? DIAT_PUEBLO_ORIGINARIO[datos.pueblo].label : '', datos.nacionalidad, datos.profesionOficio,
      datos.antiguedadValor, datos.antiguedadUnidad>=0 ? DIAT_ANTIGUEDAD_UNIDAD[datos.antiguedadUnidad].label : '',
      datos.tipoContrato>=0 ? DIAT_TIPO_CONTRATO[datos.tipoContrato].label : '',
      datos.tipoIngreso>=0 ? DIAT_TIPO_INGRESO[datos.tipoIngreso].label : '',
      datos.categoria>=0 ? DIAT_CATEGORIA_OCUPACIONAL[datos.categoria].label : '',
      datos.fechaAccidente,
      `${datos.horaAccidente||''} ${datos.ampmAccidente>=0?DIAT_AMPM_ACCIDENTE[datos.ampmAccidente].label:''}`,
      `${datos.horaIngreso||''} ${datos.ampmIngreso>=0?DIAT_AMPM_INGRESO[datos.ampmIngreso].label:''}`,
      `${datos.horaSalida||''} ${datos.ampmSalida>=0?DIAT_AMPM_SALIDA[datos.ampmSalida].label:''}`,
      datos.direccionAccidente, datos.comunaAccidente, datos.queHacia, datos.lugarAccidente, datos.descripcionAccidente,
      datos.trabajoHabitual, datos.desarrollaba>=0 ? DIAT_DESARROLLABA_HABITUAL[datos.desarrollaba].label : '',
      datos.clasificacion>=0 ? DIAT_CLASIFICACION_ACCIDENTE[datos.clasificacion].label : '',
      datos.tipoAccidente>=0 ? DIAT_TIPO_ACCIDENTE[datos.tipoAccidente].label : '',
      datos.trayecto>=0 ? DIAT_TIPO_ACCIDENTE_TRAYECTO[datos.trayecto].label : '',
      datos.medioPrueba>=0 ? DIAT_MEDIO_PRUEBA[datos.medioPrueba].label : '', datos.detalleMedioPrueba,
      datos.denuncianteNombre, datos.denuncianteRun, datos.denuncianteTelefono,
      datos.denunciante>=0 ? DIAT_CLASIFICACION_DENUNCIANTE[datos.denunciante].label : '',
      pdfLink, userEmail || '', new Date().toLocaleString('es-CL'),
    ]]);

    await guardarResultadoAtencionMedica('Con atención médica (DIAT)', pdfLink);
    toast('DIAT registrada y documento generado ✓', 'ok');
    closePanel('panel-form-diat');
    cargarTodo(true);
  } catch (e) { toast(e.message, 'error'); }
}

// Actualiza la fila del Incidente: marca la atención médica como resuelta y
// habilita recién ahí la Investigación (columnas Q:V de INCIDENTES).
async function guardarResultadoAtencionMedica(estado, pdfLink) {
  if (bloquearSiViewer()) return;
  await ensureToken();
  const fila = atencionMedicaFilaIncidente;
  const url = `${SHEETS_BASE}/${CONFIG.SHEET_ID}/values/${encodeURIComponent(`'${CONFIG.SHEET_INCIDENTES}'!Q${fila}:V${fila}`)}?valueInputOption=USER_ENTERED`;
  await fetch(url, { method:'PUT', headers:{ 'Content-Type':'application/json', ...authHeader() },
    body: JSON.stringify({ values: [['Pendiente', '', '', '', estado, pdfLink]] }) });
  atencionMedicaFilaIncidente = null;
}

async function generarYSubirPdfDiat(datos) {
  const { PDFDocument, rgb, StandardFonts } = await cargarPdfLib();
  const templateBytes = await fetch('plantillas/diat.pdf').then(r => r.arrayBuffer());
  const pdfDoc = await PDFDocument.load(templateBytes);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const [p1] = pdfDoc.getPages();
  const H = 935.434;

  function text(str, x, top, size, bold) {
    p1.drawText(str || '', { x, y: H - top, size: size || 7, font: bold ? fontBold : font, color: rgb(0,0,0) });
  }
  // Tapa con blanco el contenido pre-impreso de una celda (ej. las barras
  // "/" guía de un campo de fecha) antes de escribir encima, para que no
  // quede el texto mezclado/montado con esas marcas.
  function blank(x0, top0, x1, top1) {
    p1.drawRectangle({ x: x0, y: H - top1, width: x1 - x0, height: top1 - top0, color: rgb(1,1,1) });
  }
  function checkX(x, cellCenterTop, size) {
    const s = size || 7.5;
    const capHeight = s * 0.72;
    const baselineTop = cellCenterTop + capHeight / 2;
    p1.drawText('X', { x: x - s * 0.33, y: H - baselineTop, size: s, font: fontBold, color: rgb(0,0,0) });
  }
  function wrapLines(str, maxWidth, size) {
    const words = (str || '').split(/\s+/).filter(Boolean);
    const lines = []; let current = '';
    for (const w of words) {
      const test = current ? current + ' ' + w : w;
      if (font.widthOfTextAtSize(test, size) > maxWidth && current) { lines.push(current); current = w; }
      else current = test;
    }
    if (current) lines.push(current);
    return lines;
  }
  function textBlock(str, x, tops, maxWidth, size) {
    wrapLines(str, maxWidth, size || 7).slice(0, tops.length).forEach((l, i) => text(l, x, tops[i], size));
  }
  function marcar(grupo, idx, extraTexto) {
    if (idx == null || idx < 0) return;
    checkX(grupo[idx].x, grupo[idx].top);
  }

  // Coordenadas "top" recalculadas para que el texto quede centrado
  // verticalmente en cada casilla (mismo criterio que ya usaba checkX()
  // para las X de los checkboxes: centro de la celda + mitad del alto de
  // la letra), en vez del criterio anterior de pegarlo cerca del borde
  // inferior — se veía todo el texto "muy abajo" dentro del espacio
  // en blanco.

  // A. Identificación del Empleador
  text(datos.empleadorNombre, 90, 158.5, 7.5);
  text(datos.empleadorRut, 515, 158.5, 7.5);
  text(datos.empleadorDireccion, 90, 193.5, 7);
  text(datos.empleadorComuna, 417, 193.5, 7);
  text(datos.empleadorTelefono, 510, 193.5, 7);
  // "N° de Trabajadores": los números van DENTRO de las cajitas verdes
  // (387-409 y 443.7-465.7), no junto a la etiqueta "Hombres"/"Mujeres" —
  // antes quedaban flotando fuera de la caja, encima del borde.
  text(String(datos.nTrabHombres||''), 393, 228.4, 7);
  text(String(datos.nTrabMujeres||''), 449, 228.4, 7);
  marcar(DIAT_PROPIEDAD_EMPRESA, datos.propiedadEmpresa);
  text(datos.actividadEconomica, 45, 228.5, 7);
  marcar(DIAT_TIPO_EMPRESA, datos.tipoEmpresa);
  textBlock(datos.actividadEconomicaPrincipal, 386, [268, 277], 200, 7);

  // B. Identificación del Trabajador/a
  text(datos.trabajadorNombre, 90, 338, 7.5);
  text(datos.trabajadorRun, 515, 338, 7.5);
  text(datos.trabajadorDireccion, 90, 372.3, 7);
  text(datos.trabajadorComuna, 422, 372.3, 7);
  text(datos.trabajadorTelefono, 511, 372.3, 7);
  marcar(DIAT_SEXO, datos.sexo);
  text(datos.edad, 163, 406.6, 7.5);
  // La celda de Fecha de Nacimiento trae 2 barras "/" pre-impresas como
  // guía (día/mes/año); si se escribe la fecha completa encima queda
  // montada con esas barras — se tapan primero con blanco.
  if (datos.fechaNacimiento) {
    blank(201.2, 393.3, 290.5, 414.5);
    text(ddmmyyyy(datos.fechaNacimiento), 210, 406.4, 7);
  }
  marcar(DIAT_PUEBLO_ORIGINARIO, datos.pueblo);
  text(datos.nacionalidad, 70, 439.2, 7);
  text(datos.profesionOficio, 190, 439.2, 7);
  text(datos.antiguedadValor, 44, 472.2, 7);
  marcar(DIAT_ANTIGUEDAD_UNIDAD, datos.antiguedadUnidad);
  marcar(DIAT_TIPO_CONTRATO, datos.tipoContrato);
  marcar(DIAT_TIPO_INGRESO, datos.tipoIngreso);
  marcar(DIAT_CATEGORIA_OCUPACIONAL, datos.categoria);

  // C. Datos del Accidente
  // Misma celda con barras "/" pre-impresas que Fecha de Nacimiento — se
  // tapan antes de escribir.
  if (datos.fechaAccidente) {
    blank(167.7, 540.6, 257.0, 561.9);
    text(ddmmyyyy(datos.fechaAccidente), 178, 554, 7.5);
  }
  text(datos.horaAccidente, 282, 553.9, 7);
  marcar(DIAT_AMPM_ACCIDENTE, datos.ampmAccidente);
  text(datos.horaIngreso, 393, 554, 7);
  marcar(DIAT_AMPM_INGRESO, datos.ampmIngreso);
  text(datos.horaSalida, 502, 554.3, 7);
  marcar(DIAT_AMPM_SALIDA, datos.ampmSalida);
  text(datos.direccionAccidente, 45, 587.3, 7);
  text(datos.comunaAccidente, 508, 587.3, 7);
  textBlock(datos.queHacia, 45, [630, 638.5], 240, 6.5);
  textBlock(datos.lugarAccidente, 322, [630, 638.5], 250, 6.5);
  textBlock(datos.descripcionAccidente, 45, [670, 678.6, 687.2, 695.8, 704.4], 530, 7);
  text(datos.trabajoHabitual, 174, 722.7, 7);
  marcar(DIAT_DESARROLLABA_HABITUAL, datos.desarrollaba);
  marcar(DIAT_CLASIFICACION_ACCIDENTE, datos.clasificacion);
  marcar(DIAT_TIPO_ACCIDENTE, datos.tipoAccidente);
  marcar(DIAT_TIPO_ACCIDENTE_TRAYECTO, datos.trayecto);
  marcar(DIAT_MEDIO_PRUEBA, datos.medioPrueba);
  text(datos.detalleMedioPrueba, 318, 784, 6.5);

  // D. Identificación del Denunciante
  text(datos.denuncianteNombre, 107, 840.6, 7.5);
  text(datos.denuncianteRun, 389, 840.6, 7.5);
  text(datos.denuncianteTelefono, 61, 873.6, 7);
  marcar(DIAT_CLASIFICACION_DENUNCIANTE, datos.denunciante);

  const bytes = await pdfDoc.save();
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const nombreArchivo = 'diat_' + (datos.trabajadorNombre || 'accidente').replace(/\s+/g, '_');
  const up = datos.trabajadorNombre
    ? await uploadFileTrabajador(blob, datos.trabajadorNombre, nombreArchivo, 'pdf')
    : await uploadFile(blob, 'DIAT', nombreArchivo, 'pdf');
  return up.link;
}

// ── Declaración simple de rechazo de atención médica ──────────────────────
// A pedido del cliente: sin plantilla, sin formato — solo lo que el
// trabajador escriba, tal cual, generado como PDF en blanco (no se dibuja
// sobre ningún documento base). Sin firma: se firma a mano, en persona,
// después — no tiene sentido capturar una firma digital acá.
function abrirFormDeclaracion() {
  const inc = allIncidentes.find(x => x.fila === atencionMedicaFilaIncidente);
  if (!inc) { toast('No se encontró el registro', 'error'); return; }
  const f = document.getElementById('form-declaracion');
  f.reset();
  f.trabajadorNombre.value = inc.trabajador || '';
  f.fecha.value = hoyISO();
  openPanel('panel-form-declaracion');
}
async function guardarDeclaracion(ev) {
  if (bloquearSiViewer()) return;
  ev.preventDefault();
  const f = ev.target;
  try {
    toast('Generando documento...');
    const datos = { trabajadorNombre: f.trabajadorNombre.value, fecha: f.fecha.value, texto: f.texto.value };
    const pdfLink = await generarPdfDeclaracion(datos);
    await guardarResultadoAtencionMedica('Sin atención médica (Declaración)', pdfLink);
    toast('Declaración registrada y documento generado ✓', 'ok');
    closePanel('panel-form-declaracion');
    cargarTodo(true);
  } catch (e) { toast(e.message, 'error'); }
}
async function generarPdfDeclaracion(datos) {
  const { PDFDocument, rgb, StandardFonts } = await cargarPdfLib();
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const page = pdfDoc.addPage([612, 792]);
  const H = 792;
  let y = H - 72;

  page.drawText('DECLARACIÓN VOLUNTARIA DE RECHAZO DE ATENCIÓN MÉDICA', { x: 56, y, size: 13, font: fontBold, color: rgb(0,0,0) });
  y -= 26;
  page.drawText(`Trabajador: ${datos.trabajadorNombre || ''}`, { x: 56, y, size: 10, font, color: rgb(0,0,0) });
  y -= 16;
  page.drawText(`Fecha: ${ddmmyyyy(datos.fecha)}`, { x: 56, y, size: 10, font, color: rgb(0,0,0) });
  y -= 34;

  const maxWidth = 500, size = 11, lineHeight = 16;
  const words = (datos.texto || '').split(/\s+/).filter(Boolean);
  let current = '';
  const lines = [];
  for (const w of words) {
    const test = current ? current + ' ' + w : w;
    if (font.widthOfTextAtSize(test, size) > maxWidth && current) { lines.push(current); current = w; }
    else current = test;
  }
  if (current) lines.push(current);
  for (const line of lines) {
    if (y < 80) break;
    page.drawText(line, { x: 56, y, size, font, color: rgb(0,0,0) });
    y -= lineHeight;
  }

  const bytes = await pdfDoc.save();
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const nombreArchivo = 'declaracion_rechazo_' + (datos.trabajadorNombre || 'trabajador').replace(/\s+/g, '_');
  const up = datos.trabajadorNombre
    ? await uploadFileTrabajador(blob, datos.trabajadorNombre, nombreArchivo, 'pdf')
    : await uploadFile(blob, 'Declaraciones', nombreArchivo, 'pdf');
  return up.link;
}

// ============================================================
// MÓDULO: INVESTIGACIÓN DE ACCIDENTE
// (se activa solo para Accidente Leve/Grave/Fatal; genera el
// "Informe de Investigación de Accidente y Enfermedad Profesional"
// como PDF, con la misma técnica de overlay de coordenadas que Charlas)
// ============================================================

// Centros X de checkbox reutilizados en todo el documento (medidos con pdfplumber)
const INV_CX = { c1: 116.3, c2: 276.9, c3: 369.5, c4: 465.7, cGraveFatal: 434.8 };

const INV_TIPO_SINIESTRO = [
  { label: 'Accidente de trabajo', x: INV_CX.c2, top: 231.3, page: 'p1' },
  { label: 'Accidente de trayecto', x: INV_CX.c3, top: 231.3, page: 'p1' },
  { label: 'Accidente común', x: INV_CX.c4, top: 231.3, page: 'p1' },
  { label: 'Enfermedad profesional', x: INV_CX.c1, top: 231.3, page: 'p1' },
];
const INV_EMPRESA = [
  { label: 'Empresa Mandante', x: INV_CX.c1, top: 253.1, page: 'p1' },
  { label: 'Empresa Contratista', x: INV_CX.c2, top: 253.1, page: 'p1' },
  { label: 'Subcontrato', x: INV_CX.c3, top: 253.1, page: 'p1' },
];
const INV_DANOS = [
  { label: 'A las personas', x: INV_CX.c1, top: 278.1, page: 'p1' },
  { label: 'A los materiales', x: INV_CX.c2, top: 278.1, page: 'p1' },
  { label: 'Al medio ambiente', x: INV_CX.c3, top: 278.1, page: 'p1' },
  { label: 'Externos/Clientes', x: INV_CX.c4, top: 278.1, page: 'p1' },
  { label: 'Otros (especifique)', x: 133, top: 290.7, page: 'p1' },
];
const INV_POTENCIAL = [
  { label: 'Bajo', x: INV_CX.c1, top: 307.3, page: 'p1' },
  { label: 'Menos Grave', x: INV_CX.c2, top: 307.3, page: 'p1' },
  { label: 'Grave/Fatal', x: INV_CX.cGraveFatal, top: 307.3, page: 'p1' },
];
const INV_TIPO_INCIDENTE = [
  { label: 'Golpe con (objetos manejados por el mismo accidentado)', x: INV_CX.c2, top: 488.5, page: 'p1' },
  { label: 'Contacto con (la persona hace contacto con algún objeto o sustancia que le inflige lesión no producida por la fuerza)', x: INV_CX.c4, top: 488.5, page: 'p1' },
  { label: 'Golpe por (objetos o materiales ajenos al accidentado)', x: INV_CX.c2, top: 510.0, page: 'p1' },
  { label: 'Contacto eléctrico', x: INV_CX.c4, top: 510.0, page: 'p1' },
  { label: 'Golpe contra (la persona se golpea con objeto de su medio ambiente)', x: INV_CX.c2, top: 523.9, page: 'p1' },
  { label: 'Arco eléctrico', x: INV_CX.c4, top: 523.9, page: 'p1' },
  { label: 'Caída del mismo nivel', x: INV_CX.c2, top: 540.1, page: 'p1' },
  { label: 'Tránsito (choque o colisión en que la persona tuvo una activa participación)', x: INV_CX.c4, top: 540.1, page: 'p1' },
  { label: 'Caída de distinto nivel', x: INV_CX.c2, top: 561.2, page: 'p1' },
  { label: 'Tránsito por terceros, choque en que la persona no tuvo participación activa', x: INV_CX.c4, top: 561.2, page: 'p1' },
  { label: 'Atrapamiento (la persona es oprimida, aplastada, apretada o comprimida entre objetos)', x: INV_CX.c2, top: 581.95, page: 'p1' },
  { label: 'Mordedura de perros', x: INV_CX.c4, top: 581.95, page: 'p1' },
  { label: 'Aprisionamiento (la persona queda encerrada en algún recinto, ej. espacio confinado)', x: INV_CX.c2, top: 597.8, page: 'p1' },
  { label: 'Asalto', x: INV_CX.c4, top: 597.8, page: 'p1' },
  { label: 'Sobreesfuerzo (esfuerzo mal realizado o por sobre la capacidad)', x: INV_CX.c2, top: 616.55, page: 'p1' },
  { label: 'Otros', x: INV_CX.c4, top: 616.55, page: 'p1' },
];
const INV_CAUSAS_INMEDIATAS = [
  { label: 'Asumir posiciones o posturas inseguras', x: INV_CX.c2, top: 648.45, page: 'p1' },
  { label: 'Almacenamiento deficiente', x: INV_CX.c4, top: 648.45, page: 'p1' },
  { label: 'Dejar inoperantes los dispositivos de seguridad', x: INV_CX.c2, top: 657.05, page: 'p1' },
  { label: 'Congestión y espacio libre insuficiente', x: INV_CX.c4, top: 657.05, page: 'p1' },
  { label: 'Desviarse de procedimientos de trabajo recomendados', x: INV_CX.c2, top: 665.65, page: 'p1' },
  { label: 'Defectos de maquinarias, materiales o herramientas', x: INV_CX.c4, top: 665.65, page: 'p1' },
  { label: 'Distraerse en juegos u otros', x: INV_CX.c2, top: 674.3, page: 'p1' },
  { label: 'Equipos sin protección', x: INV_CX.c4, top: 674.3, page: 'p1' },
  { label: 'No advertir o señalar riesgos según se requiera', x: INV_CX.c2, top: 682.9, page: 'p1' },
  { label: 'Falta de adecuados sistemas de seguridad', x: INV_CX.c4, top: 682.9, page: 'p1' },
  { label: 'Operar a velocidad insegura', x: INV_CX.c2, top: 691.5, page: 'p1' },
  { label: 'Falta de orden y aseo', x: INV_CX.c4, top: 691.5, page: 'p1' },
  { label: 'Operar máquinas / equipos sin autorización', x: INV_CX.c2, top: 700.1, page: 'p1' },
  { label: 'Objetos que sobresalen', x: INV_CX.c4, top: 700.1, page: 'p1' },
  { label: 'Reparar, conducir equipos sin considerar los riesgos', x: INV_CX.c2, top: 708.7, page: 'p1' },
  { label: 'Propensión a arder o explotar', x: INV_CX.c4, top: 708.7, page: 'p1' },
  { label: 'Usar en forma insegura materiales, equipos, herramientas', x: INV_CX.c2, top: 717.3, page: 'p1' },
  { label: 'No se detectó condición subestándar', x: INV_CX.c4, top: 717.3, page: 'p1' },
  { label: 'Usar herramientas instrumental y/o equipos inseguros', x: INV_CX.c2, top: 725.9, page: 'p1' },
  { label: 'Otras condiciones subestándar (especifique)', x: INV_CX.c4, top: 725.9, page: 'p1' },
  { label: 'No se detectó acción subestándar', x: INV_CX.c2, top: 734.7, page: 'p1' },
];
const INV_CAUSAS_BASICAS = [
  { label: 'Capacidad física disminuida', x: INV_CX.c2, top: 124.3, page: 'p2' },
  { label: 'Supervisión y liderazgo deficiente', x: INV_CX.c4, top: 124.3, page: 'p2' },
  { label: 'Capacidad mental / sicológica inadecuada', x: INV_CX.c2, top: 132.9, page: 'p2' },
  { label: 'Ingeniería inadecuada', x: INV_CX.c4, top: 132.9, page: 'p2' },
  { label: 'Tensión mental o fisiológica', x: INV_CX.c2, top: 141.5, page: 'p2' },
  { label: 'Deficiencia en las adquisiciones', x: INV_CX.c4, top: 141.5, page: 'p2' },
  { label: 'Falta de conocimiento', x: INV_CX.c2, top: 150.1, page: 'p2' },
  { label: 'Mantención deficiente', x: INV_CX.c4, top: 150.1, page: 'p2' },
  { label: 'Falta de habilidad', x: INV_CX.c2, top: 158.7, page: 'p2' },
  { label: 'Herramientas y equipos inadecuados', x: INV_CX.c4, top: 158.7, page: 'p2' },
  { label: 'Motivación inadecuada', x: INV_CX.c2, top: 167.3, page: 'p2' },
  { label: 'Estándares deficientes de trabajo', x: INV_CX.c4, top: 167.3, page: 'p2' },
  { label: 'Uso y desgaste', x: INV_CX.c2, top: 175.9, page: 'p2' },
  { label: 'Condiciones ambientales adversas', x: INV_CX.c4, top: 175.9, page: 'p2' },
];

function renderChecklistInv(contId, opciones, tipo, name) {
  document.getElementById(contId).innerHTML = opciones.map((o, i) => `
    <div class="chk-row">
      <label class="chk-row-label">
        <span class="chk-row-checkbox-wrap">
          <input type="${tipo}" name="${name}" class="chk-row-input" value="${i}">
          <span class="chk-row-checkbox${tipo === 'radio' ? ' chk-row-radio' : ''}"></span>
        </span>
        <span>${esc(o.label)}</span>
      </label>
    </div>`).join('');
}
function renderChecklistsInvestigacion() {
  renderChecklistInv('chk-inv-tiposiniestro', INV_TIPO_SINIESTRO, 'radio', 'tiposiniestro');
  renderChecklistInv('chk-inv-empresa', INV_EMPRESA, 'radio', 'empresainv');
  renderChecklistInv('chk-inv-danos', INV_DANOS, 'checkbox', 'danos');
  renderChecklistInv('chk-inv-potencial', INV_POTENCIAL, 'radio', 'potencial');
  renderChecklistInv('chk-inv-tipoincidente', INV_TIPO_INCIDENTE, 'checkbox', 'tipoincidente');
  renderChecklistInv('chk-inv-causasinmediatas', INV_CAUSAS_INMEDIATAS, 'checkbox', 'causasinmediatas');
  renderChecklistInv('chk-inv-causasbasicas', INV_CAUSAS_BASICAS, 'checkbox', 'causasbasicas');
}
function seleccionadosInv(name) {
  return [...document.querySelectorAll(`input[name="${name}"]:checked`)].map(el => parseInt(el.value, 10));
}

let investigacionEnProceso = null;
function abrirInvestigacion(filaIncidente) {
  const inc = allIncidentes.find(x => x.fila === filaIncidente);
  if (!inc) { toast('No se encontró el registro', 'error'); return; }
  const trab = inc.trabajador && allTrabajadores.find(x => x.nombre === inc.trabajador);
  investigacionEnProceso = { filaIncidente };
  const f = document.getElementById('form-investigacion');
  f.reset();
  f.empresaMandante.value = 'Constructora LST SpA';
  f.area.value = inc.area || '';
  f.fechaSiniestro.value = inc.fecha || hoyISO();
  f.lugar.value = inc.area || '';
  f.trabajadorNombre.value = inc.trabajador || '';
  f.descripcionEvento.value = inc.descripcion || '';
  if (trab) {
    f.trabajadorRut.value = trab.rut || '';
    f.trabajadorCargo.value = trab.cargo || '';
    const antiguedad = calcularAntiguedad(trab.fechaIngreso, inc.fecha);
    if (antiguedad) f.trabajadorAntiguedadEmpresa.value = `${antiguedad.valor} ${antiguedad.unidad.toLowerCase()}`;
  }
  renderChecklistsInvestigacion();
  resetearPinInvestigador();
  openPanel('panel-form-investigacion');
}
// Firma de quien investiga por PIN (reemplaza el dibujo a mano, a pedido
// del cliente tras revisar que no hay ninguna norma que exija firma
// avanzada para este documento — ver conversación) — mismo mecanismo ya
// usado en el resto de la app.
function resetearPinInvestigador() {
  document.getElementById('investigador-pin-crear-wrap').classList.add('hidden');
  document.getElementById('investigador-pin-ingresar-wrap').classList.add('hidden');
  document.getElementById('pin-investigador-nuevo').value = '';
  document.getElementById('pin-investigador-nuevo-confirmar').value = '';
  document.getElementById('pin-investigador').value = '';
  resetearOtpPin('investigador-pin');
}
async function onRutInvestigadorChange(input) {
  const rut = input.value.trim();
  if (!rut) { resetearPinInvestigador(); return; }
  const datos = await datosFirmaVigentes(rut);
  const tienePin = !!(datos && datos.tienePin);
  document.getElementById('investigador-pin-ingresar-wrap').classList.toggle('hidden', !tienePin);
  if (tienePin) {
    document.getElementById('investigador-pin-crear-wrap').classList.add('hidden');
    resetearOtpPin('investigador-pin');
  } else {
    mostrarPasoPinNuevo('investigador-pin', rut, datos);
  }
}
async function guardarInvestigacion(ev) {
  if (bloquearSiViewer()) return;
  ev.preventDefault();
  const f = ev.target;
  const investigadorRut = f.investigadorRut.value.trim();
  if (!investigadorRut) { toast('Falta el RUT de quien investiga', 'error'); return; }
  const creandoPinInvestigador = !document.getElementById('investigador-pin-crear-wrap').classList.contains('hidden');
  try {
    if (creandoPinInvestigador) {
      if (!otpPinVerificado.has('investigador-pin')) { toast('Verifica el código enviado al correo del investigador primero', 'error'); return; }
      const nuevo = document.getElementById('pin-investigador-nuevo').value.trim();
      const confirmarPin = document.getElementById('pin-investigador-nuevo-confirmar').value.trim();
      if (!/^[0-9]{4,6}$/.test(nuevo)) { toast('El PIN debe tener entre 4 y 6 números', 'error'); return; }
      if (nuevo !== confirmarPin) { toast('Los dos PIN no coinciden', 'error'); return; }
      await llamarWebAppSubcontratista('crearPinTrabajador', { rut: investigadorRut, pin: nuevo });
    } else {
      const pin = document.getElementById('pin-investigador').value.trim();
      if (!/^[0-9]{4,6}$/.test(pin)) { toast('Ingresa tu PIN', 'error'); return; }
      await llamarWebAppSubcontratista('verificarPinTrabajador', { rut: investigadorRut, pin });
    }
  } catch (e) { toast(e.message, 'error'); return; }
  try {
    toast('Generando informe...');
    const datos = {
      empresaMandante: f.empresaMandante.value, empresaContratista: f.empresaContratista.value,
      area: f.area.value, asesorPrevencion: f.asesorPrevencion.value, jefaturaDepto: f.jefaturaDepto.value,
      fechaSiniestro: f.fechaSiniestro.value, horaSiniestro: f.horaSiniestro.value,
      lugar: f.lugar.value, jefaturaDirecta: f.jefaturaDirecta.value, supervisorDirecto: f.supervisorDirecto.value,
      tipoSiniestro: seleccionadosInv('tiposiniestro'), empresa: seleccionadosInv('empresainv'),
      danos: seleccionadosInv('danos'), danosOtroTexto: f.danosOtroTexto.value,
      potencial: seleccionadosInv('potencial'),
      trabajadorNombre: f.trabajadorNombre.value, trabajadorRut: f.trabajadorRut.value,
      trabajadorCargo: f.trabajadorCargo.value, trabajadorAntiguedadCargo: f.trabajadorAntiguedadCargo.value,
      trabajadorAntiguedadEmpresa: f.trabajadorAntiguedadEmpresa.value, trabajadorHorasTurno: f.trabajadorHorasTurno.value,
      trabajadorEstado: f.trabajadorEstado.value, trabajadorObservacion: f.trabajadorObservacion.value,
      testigoNombre: f.testigoNombre.value, testigoRut: f.testigoRut.value,
      testigoCargo: f.testigoCargo.value, testigoTiempoCargo: f.testigoTiempoCargo.value,
      testigoActividad: f.testigoActividad.value, testigoObservacion: f.testigoObservacion.value,
      descripcionEvento: f.descripcionEvento.value, localizacion: f.localizacion.value,
      tipoIncidente: seleccionadosInv('tipoincidente'), tipoIncidenteOtroTexto: f.tipoIncidenteOtroTexto.value,
      causasInmediatas: seleccionadosInv('causasinmediatas'), causasInmediatasOtroTexto: f.causasInmediatasOtroTexto.value,
      causasBasicas: seleccionadosInv('causasbasicas'),
      medida1: f.medida1.value, responsable1: f.responsable1.value, fechaImpl1: f.fechaImpl1.value,
      medida2: f.medida2.value, responsable2: f.responsable2.value, fechaImpl2: f.fechaImpl2.value,
      medida3: f.medida3.value, responsable3: f.responsable3.value, fechaImpl3: f.fechaImpl3.value,
      observaciones: f.observaciones.value,
      investigadorNombreRut: f.investigadorNombreRut.value, investigadorCargo: f.investigadorCargo.value,
      firmaInvestigador: 'PIN',
    };
    const pdfLink = await generarYSubirPdfInvestigacion(datos);

    const n = allInvestigaciones.length + 1;
    await appendSheet(`'${CONFIG.SHEET_INVESTIGACIONES}'!A:AT`, [[
      n, hoyISO(), investigacionEnProceso.filaIncidente,
      datos.empresaMandante, datos.empresaContratista, datos.area, datos.asesorPrevencion, datos.jefaturaDepto,
      datos.fechaSiniestro, datos.horaSiniestro, datos.lugar, datos.jefaturaDirecta, datos.supervisorDirecto,
      datos.tipoSiniestro.map(i => INV_TIPO_SINIESTRO[i].label).join('; '),
      datos.empresa.map(i => INV_EMPRESA[i].label).join('; '),
      datos.danos.map(i => INV_DANOS[i].label).join('; '), datos.danosOtroTexto,
      datos.potencial.map(i => INV_POTENCIAL[i].label).join('; '),
      datos.trabajadorNombre, datos.trabajadorRut, datos.trabajadorCargo, datos.trabajadorAntiguedadCargo,
      datos.trabajadorAntiguedadEmpresa, datos.trabajadorHorasTurno, datos.trabajadorEstado, datos.trabajadorObservacion,
      datos.testigoNombre, datos.testigoRut, datos.testigoCargo, datos.testigoTiempoCargo,
      datos.testigoActividad, datos.testigoObservacion,
      datos.descripcionEvento, datos.localizacion,
      datos.tipoIncidente.map(i => INV_TIPO_INCIDENTE[i].label).join('; '), datos.tipoIncidenteOtroTexto,
      datos.causasInmediatas.map(i => INV_CAUSAS_INMEDIATAS[i].label).join('; '), datos.causasInmediatasOtroTexto,
      datos.causasBasicas.map(i => INV_CAUSAS_BASICAS[i].label).join('; '),
      `${datos.medida1} | ${datos.responsable1} | ${datos.fechaImpl1}; ${datos.medida2} | ${datos.responsable2} | ${datos.fechaImpl2}; ${datos.medida3} | ${datos.responsable3} | ${datos.fechaImpl3}`,
      datos.observaciones, datos.investigadorNombreRut, datos.investigadorCargo,
      pdfLink, userEmail || '', new Date().toLocaleString('es-CL'),
    ]]);

    await ensureToken();
    const fila = investigacionEnProceso.filaIncidente;
    const urlEstado = `${SHEETS_BASE}/${CONFIG.SHEET_ID}/values/${encodeURIComponent(`'${CONFIG.SHEET_INCIDENTES}'!Q${fila}:T${fila}`)}?valueInputOption=USER_ENTERED`;
    await fetch(urlEstado, { method:'PUT', headers:{ 'Content-Type':'application/json', ...authHeader() },
      body: JSON.stringify({ values: [['Completada', userEmail || '', hoyISO(), pdfLink]] }) });

    toast('Investigación registrada y documento generado ✓', 'ok');
    closePanel('panel-form-investigacion');
    investigacionEnProceso = null;
    cargarTodo(true);
  } catch (e) { toast(e.message, 'error'); }
}

// ── Generación del PDF de Investigación (misma técnica de overlay que Charla:
// checkX() centra la "X" en el centro vertical real de la celda del checkbox,
// medido con pdfplumber sobre la plantilla, usando la altura de mayúscula de
// la fuente para el offset del baseline en vez de un valor a ojo) ──────────
async function generarYSubirPdfInvestigacion(datos) {
  const { PDFDocument, rgb, StandardFonts } = await cargarPdfLib();
  const templateBytes = await fetch('plantillas/investigacion_accidente.pdf').then(r => r.arrayBuffer());
  const pdfDoc = await PDFDocument.load(templateBytes);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const [p1, p2] = pdfDoc.getPages();
  const H = 841.8;

  function cover(page, x0, top0, x1, top1) {
    page.drawRectangle({ x: x0, y: H - top1, width: x1 - x0, height: top1 - top0, color: rgb(1,1,1) });
  }
  function text(page, str, x, top, size, bold) {
    page.drawText(str || '', { x, y: H - top, size: size || 6.5, font: bold ? fontBold : font, color: rgb(0,0,0) });
  }
  function checkX(page, x, cellCenterTop, size) {
    const s = size || 7.5;
    const capHeight = s * 0.72;
    const baselineTop = cellCenterTop + capHeight / 2;
    page.drawText('X', { x: x - s * 0.33, y: H - baselineTop, size: s, font: fontBold, color: rgb(0,0,0) });
  }
  function wrapLines(str, maxWidth, size) {
    const words = (str || '').split(/\s+/).filter(Boolean);
    const lines = []; let current = '';
    for (const w of words) {
      const test = current ? current + ' ' + w : w;
      if (font.widthOfTextAtSize(test, size) > maxWidth && current) { lines.push(current); current = w; }
      else current = test;
    }
    if (current) lines.push(current);
    return lines;
  }
  function textBlock(page, str, x, tops, maxWidth, size) {
    wrapLines(str, maxWidth, size || 6.5).slice(0, tops.length).forEach((l, i) => text(page, l, x, tops[i], size));
  }
  async function drawSig(page, dataUrl, x, top, w, h) {
    if (!dataUrl) return;
    if (dataUrl === 'PIN') {
      let size = 7.5; const sello = 'Firmado con PIN';
      while (size > 5 && font.widthOfTextAtSize(sello, size) > w) size -= 0.25;
      text(page, sello, x, top + 8, size);
      return;
    }
    const bytes = Uint8Array.from(atob(dataUrl.split(',')[1]), c => c.charCodeAt(0));
    const img = await pdfDoc.embedPng(bytes);
    const dims = escalarFirmaCasillero(img, w, h);
    page.drawImage(img, { x, y: H - top - dims.height, width: dims.width, height: dims.height });
  }
  const pages = { p1, p2 };

  // Encabezado (solo existe en la página 1)
  cover(p1, 412, 95, 445, 102.8);
  text(p1, ddmmyyyy(hoyISO()), 413, 101, 6.5);

  // Información de la organización
  text(p1, datos.empresaMandante, 145, 142, 6.5);
  text(p1, datos.empresaContratista, 190, 149.4, 6.5);
  text(p1, datos.area, 70, 157.6, 6.5);
  text(p1, datos.asesorPrevencion, 142, 165.8, 6.5);
  text(p1, datos.jefaturaDepto, 172, 174.2, 6.5);

  // Antecedentes del siniestro
  text(p1, ddmmyyyy(datos.fechaSiniestro), 73, 191.4, 6.5);
  text(p1, datos.horaSiniestro, 311, 191.4, 6.5);
  text(p1, datos.lugar, 72, 199.6, 6.5);
  text(p1, datos.jefaturaDirecta, 339, 199.6, 6.5);
  text(p1, datos.supervisorDirecto, 105, 208.0, 6.5);

  // Grupos de checkbox de una sola fila
  datos.tipoSiniestro.forEach(i => checkX(p1, INV_TIPO_SINIESTRO[i].x, INV_TIPO_SINIESTRO[i].top));
  datos.empresa.forEach(i => checkX(p1, INV_EMPRESA[i].x, INV_EMPRESA[i].top));
  datos.danos.forEach(i => checkX(p1, INV_DANOS[i].x, INV_DANOS[i].top));
  if (datos.danosOtroTexto) text(p1, datos.danosOtroTexto, 178, 290, 6.5);
  datos.potencial.forEach(i => checkX(p1, INV_POTENCIAL[i].x, INV_POTENCIAL[i].top));

  // Datos del trabajador involucrado
  text(p1, datos.trabajadorNombre, 118, 326.6, 6.5);
  text(p1, datos.trabajadorRut, 308, 326.6, 6.5);
  text(p1, datos.trabajadorCargo, 98, 334.8, 6.5);
  text(p1, datos.trabajadorAntiguedadCargo, 358, 334.8, 6.5);
  text(p1, datos.trabajadorAntiguedadEmpresa, 126, 343, 6.5);
  text(p1, datos.trabajadorHorasTurno, 372, 343, 6.5);
  text(p1, datos.trabajadorEstado, 113, 351.4, 6.5);
  text(p1, datos.trabajadorObservacion, 331, 351.4, 6.5);

  // Datos testigos
  text(p1, datos.testigoNombre, 118, 368.4, 6.5);
  text(p1, datos.testigoRut, 308, 368.4, 6.5);
  text(p1, datos.testigoCargo, 98, 376.6, 6.5);
  text(p1, datos.testigoTiempoCargo, 358, 376.6, 6.5);
  text(p1, datos.testigoActividad, 118, 384, 6.5);
  text(p1, datos.testigoObservacion, 331, 384, 6.5);

  // Descripción del evento (5 líneas disponibles)
  textBlock(p1, datos.descripcionEvento, 52, [402.25, 410.45, 418.65, 426.85, 435.05], 430, 6.5);

  // Localización del siniestro
  text(p1, datos.localizacion, 55, 452, 6.5);

  // Tipo de incidente / Causas inmediatas / Causas básicas (checkbox múltiples)
  datos.tipoIncidente.forEach(i => {
    const o = INV_TIPO_INCIDENTE[i];
    checkX(pages[o.page], o.x, o.top);
  });
  if (datos.tipoIncidenteOtroTexto) text(p1, datos.tipoIncidenteOtroTexto, 311, 619, 6.5);
  datos.causasInmediatas.forEach(i => {
    const o = INV_CAUSAS_INMEDIATAS[i];
    checkX(pages[o.page], o.x, o.top);
  });
  if (datos.causasInmediatasOtroTexto) text(p2, datos.causasInmediatasOtroTexto, 123, 102, 6.5);
  datos.causasBasicas.forEach(i => {
    const o = INV_CAUSAS_BASICAS[i];
    checkX(pages[o.page], o.x, o.top);
  });

  // Medidas de control implementadas (tabla de hasta 3 filas)
  const filasMedidas = [
    [datos.medida1, datos.responsable1, datos.fechaImpl1, 212],
    [datos.medida2, datos.responsable2, datos.fechaImpl2, 228],
    [datos.medida3, datos.responsable3, datos.fechaImpl3, 244],
  ];
  filasMedidas.forEach(([medida, responsable, fecha, top]) => {
    if (!medida) return;
    text(p2, medida, 55, top, 6.5);
    text(p2, responsable, 295, top, 6.5);
    text(p2, fecha ? ddmmyyyy(fecha) : '', 388, top, 6.5);
  });

  // Observaciones
  textBlock(p2, datos.observaciones, 55, [262, 270.2, 278.4, 286.6, 294.8], 425, 6.5);

  // Nombre y rut de quien investiga / cargo / firma
  text(p2, datos.investigadorNombreRut, 55, 322, 6.5);
  text(p2, datos.investigadorCargo, 76, 340, 6.5);
  await drawSig(p2, datos.firmaInvestigador, 300, 300, 160, 40);

  const bytes = await pdfDoc.save();
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const nombreArchivo = 'investigacion_' + (datos.trabajadorNombre || 'accidente').replace(/\s+/g, '_');
  const up = datos.trabajadorNombre
    ? await uploadFileTrabajador(blob, datos.trabajadorNombre, nombreArchivo, 'pdf')
    : await uploadFile(blob, 'Investigaciones', nombreArchivo, 'pdf');
  return up.link;
}

// ============================================================
// MÓDULO: HOJA DE CONTROL DE RIESGOS (HCR)
// Módulo separado del resto (a pedido del cliente): se llena a diario por
// cuadrilla, antes de ejecutar el trabajo. Mismo mecanismo de overlay de
// coordenadas que Charla/Investigación, pero sobre una plantilla de 4
// páginas con tamaños mixtos (p1/p2 A4 apaisado, p3/p4 carta) y ~130
// checkbox en la página 1.
// ============================================================

// Centros X de checkbox reutilizados en toda la página 1 (medidos con
// pdfplumber: cada franja de checkbox se comparte entre varias secciones
// apiladas verticalmente en la misma columna de la página).
const HCR_CX = { col1: 257.5, col2: 457.1, col3: 695.8, si: 676.2, no: 689.2, na: 702.4 };

const HCR_PELIGROS_SEG_COL1 = [
  { label: 'Excavaciones', top: 136.85 }, { label: 'Explosivos', top: 145.15 },
  { label: 'Trabajos marinos / submarinos', top: 153.7 }, { label: 'Acopios / materiales (pilas, rumas)', top: 162.35 },
  { label: 'Trabajos en altura', top: 170.95 }, { label: 'Espacios confinados', top: 179.55 },
  { label: 'Carga suspendida', top: 188.15 }, { label: 'Transito de vehiculos', top: 196.75 },
  { label: 'Fauna (animales)', top: 205.4 }, { label: 'Condiciones metereologicas adversas', top: 217.4 },
  { label: 'Exposicion a radiacion solar', top: 229.4 }, { label: 'Entorno social peligroso', top: 238.0 },
  { label: 'Trabajos en presencia de napa', top: 246.6 }, { label: 'Flora (arboles, espinos, etc)', top: 255.0 },
].map(o => ({ ...o, x: HCR_CX.col1, page: 'p1' }));

const HCR_PELIGROS_SEG_COL2 = [
  { label: 'Movimiento de maquinaria', top: 136.85 }, { label: 'Herramientas / equipos electricos', top: 145.15 },
  { label: 'Herramientas / equipos a combustion', top: 153.7 }, { label: 'Herramientas / equipos a explosion', top: 162.35 },
  { label: 'Gases comprimidos', top: 170.95 }, { label: 'Partes en movimiento (correas, etc)', top: 179.55 },
  { label: 'Sustancia explosiva', top: 188.15 }, { label: 'Sustancia inflamable', top: 196.75 },
  { label: 'Sustancia corrosiva', top: 205.4 }, { label: 'Interferencias aereas (tendidos)', top: 217.4 },
  { label: 'Interferencias subterranea', top: 229.4 }, { label: 'Terreno desnivelado / estrecho / irregular', top: 238.0 },
  { label: 'Falta o deficiencia de iluminacion', top: 246.6 }, { label: 'Falta o deficiencia de ventilaciòn', top: 255.0 },
].map(o => ({ ...o, x: HCR_CX.col2, page: 'p1' }));

const HCR_PELIGROS_SALUD = [
  { label: 'Ruido', top: 145.15 }, { label: 'Vibraciones', top: 153.7 }, { label: 'Polvos', top: 162.35 },
  { label: 'Temperatura extrema (calor)', top: 170.95 }, { label: 'Temperatura extrema (frio)', top: 179.55 },
  { label: 'Plagas (roedores, insectos)', top: 196.75 }, { label: 'Aguas servidas', top: 205.4 },
  { label: 'Sustancia toxica', top: 229.4 }, { label: 'Sustancia venenosa', top: 238.0 },
  { label: 'Radiacion ionizante (densimetro nuclear)', top: 255.0 },
].map(o => ({ ...o, x: HCR_CX.col3, page: 'p1' }));

const HCR_RIESGOS_SEG = [
  { label: 'Aplastamiento', top: 272.8 }, { label: 'Atrapamiento', top: 281.4 }, { label: 'Atropellamiento', top: 290.0 },
  { label: 'Contacto con', top: 298.6 }, { label: 'Caida a nivel', top: 307.2 }, { label: 'Caida a desnivel', top: 315.8 },
  { label: 'Electrocusion', top: 324.4 }, { label: 'Golpeado por', top: 333.0 }, { label: 'Golpeado contra', top: 341.6 },
  { label: 'Quemadura', top: 350.2 }, { label: 'Sobreesfuerzo', top: 358.8 }, { label: 'Otros: especifique', top: 367.2 },
].map(o => ({ ...o, x: HCR_CX.col1, page: 'p1' }));

const HCR_RIESGOS_MAT = [
  { label: 'Asentamiento', top: 272.8 }, { label: 'Contaminacion', top: 281.4 }, { label: 'Colision', top: 290.0 },
  { label: 'Desplome', top: 298.6 }, { label: 'Derrumbe', top: 307.2 }, { label: 'Desgaste', top: 315.8 },
  { label: 'Explosion', top: 324.4 }, { label: 'Incendio', top: 333.0 }, { label: 'Inundacion', top: 341.6 },
  { label: 'Robo', top: 350.2 }, { label: 'Socavamiento', top: 358.8 }, { label: 'Volcamiento', top: 367.2 },
].map(o => ({ ...o, x: HCR_CX.col2, page: 'p1' }));

const HCR_RIESGOS_SALUD = [
  { label: 'Alteracion del sistema nervioso', top: 272.8 }, { label: 'Asfixia', top: 281.4 }, { label: 'Conjuntivitis', top: 290.0 },
  { label: 'Dermatitis', top: 298.6 }, { label: 'Hipotermia', top: 307.2 }, { label: 'Intoxicacion', top: 315.8 },
  { label: 'Infeccion', top: 324.4 }, { label: 'Insolacion', top: 333.0 }, { label: 'Enfermedades respiratorias', top: 341.6 },
  { label: 'Sordera', top: 350.2 }, { label: 'Tendinitis', top: 358.8 }, { label: 'Irradiacion', top: 367.2 },
].map(o => ({ ...o, x: HCR_CX.col3, page: 'p1' }));

const HCR_EPP_COLA = [
  { label: 'Casco', top: 394.4 }, { label: 'Zapato de seguridad', top: 403.0 }, { label: 'Lente de seguridad', top: 411.6 },
  { label: 'Chaleco o buzo con reflectante', top: 420.05 },
  { label: 'Proteccion en las manos', top: 436.15 }, { label: 'Proteccion auditiva', top: 444.4 },
  { label: 'Proteccion respiratoria', top: 453.0 }, { label: 'Proteccion facial (careta)', top: 461.6 },
  { label: 'Proteccion contra caida (arnès)', top: 470.25 }, { label: 'Ropa termica', top: 478.9 },
  { label: 'Ropa soldador (traje completo de cuero)', top: 487.5 }, { label: 'Pierneras', top: 495.9 },
].map(o => ({ ...o, x: HCR_CX.col1, page: 'p1' }));

const HCR_EPP_COLB = [
  { label: 'Traje desechable', top: 386.0 }, { label: 'Ropa de agua', top: 394.4 },
  { label: 'Bota de agua o cubrecalzado', top: 403.0 }, { label: 'Protector solar', top: 411.45 },
  { label: 'Señalizacion de peligros interior faena', top: 428.35 }, { label: 'Señalizacion vial reglamentaria', top: 436.1 },
  { label: 'Proteccion rigida (barandas-tapas)', top: 444.4 }, { label: 'Cinta de peligro', top: 453.0 },
  { label: 'Alarma sonora', top: 461.6 }, { label: 'Alarma luminosa (baliza)', top: 470.25 },
  { label: 'Conos - cono tambo', top: 478.9 }, { label: 'Lineas de vida', top: 487.5 },
  { label: 'Banderero o loro vivo', top: 495.9 },
].map(o => ({ ...o, x: HCR_CX.col2, page: 'p1' }));

const HCR_EPP_COLC = [
  { label: 'Bloqueo de equipo', top: 386.0 }, { label: 'Tarjeta de autorizaciòn (andamio y plataforma)', top: 394.4 },
  { label: 'Pantallas o biombos', top: 403.0 }, { label: 'Pertigas', top: 411.6 }, { label: 'Medicion de atmosfera', top: 420.05 },
].map(o => ({ ...o, x: HCR_CX.col3, page: 'p1' }));

const HCR_VERIF_PREGUNTAS = [
  { label: '¿Conoce el inventario de riesgos para esta actividad?', top: 444.1 },
  { label: '¿Conoce el procedimiento o instructivo relacionado?', top: 452.7 },
];
const HCR_REGISTROS_ADIC = [
  { label: 'Charla especifica de procedimiento o instructivo', top: 469.85 },
  { label: 'Inspeccion a equipo / herramienta / area', top: 478.45 },
  { label: 'Observacion', top: 487.1 },
  { label: 'Lista de chequeo diaria vehiculo / maquinaria', top: 495.7 },
];

function renderChecklistsHcr() {
  renderChecklistInv('chk-hcr-peligros-seg-col1', HCR_PELIGROS_SEG_COL1, 'checkbox', 'peligrosSegCol1');
  renderChecklistInv('chk-hcr-peligros-seg-col2', HCR_PELIGROS_SEG_COL2, 'checkbox', 'peligrosSegCol2');
  renderChecklistInv('chk-hcr-peligros-salud', HCR_PELIGROS_SALUD, 'checkbox', 'peligrosSalud');
  renderChecklistInv('chk-hcr-riesgos-seg', HCR_RIESGOS_SEG, 'checkbox', 'riesgosSeg');
  renderChecklistInv('chk-hcr-riesgos-mat', HCR_RIESGOS_MAT, 'checkbox', 'riesgosMat');
  renderChecklistInv('chk-hcr-riesgos-salud', HCR_RIESGOS_SALUD, 'checkbox', 'riesgosSalud');
  renderChecklistInv('chk-hcr-epp-cola', HCR_EPP_COLA, 'checkbox', 'eppColA');
  renderChecklistInv('chk-hcr-epp-colb', HCR_EPP_COLB, 'checkbox', 'eppColB');
  renderChecklistInv('chk-hcr-epp-colc', HCR_EPP_COLC, 'checkbox', 'eppColC');
  document.getElementById('chk-hcr-verif').innerHTML = HCR_VERIF_PREGUNTAS.map((p, i) => `
    <div class="chk-row"><label class="chk-row-label" style="flex:1;"><span>${esc(p.label)}</span></label>
      <div style="display:flex;gap:14px;">
        <label style="display:flex;align-items:center;gap:4px;font-size:12px;"><input type="radio" name="verif${i}" value="si"> Sí</label>
        <label style="display:flex;align-items:center;gap:4px;font-size:12px;"><input type="radio" name="verif${i}" value="no"> No</label>
        <label style="display:flex;align-items:center;gap:4px;font-size:12px;"><input type="radio" name="verif${i}" value="na"> N/A</label>
      </div>
    </div>`).join('');
  document.getElementById('chk-hcr-registros').innerHTML = HCR_REGISTROS_ADIC.map((p, i) => `
    <div class="chk-row"><label class="chk-row-label" style="flex:1;"><span>${esc(p.label)}</span></label>
      <div style="display:flex;gap:14px;">
        <label style="display:flex;align-items:center;gap:4px;font-size:12px;"><input type="radio" name="reg${i}" value="si"> Sí</label>
        <label style="display:flex;align-items:center;gap:4px;font-size:12px;"><input type="radio" name="reg${i}" value="no"> No</label>
        <label style="display:flex;align-items:center;gap:4px;font-size:12px;"><input type="radio" name="reg${i}" value="na"> N/A</label>
      </div>
    </div>`).join('');
}

function renderHcr() {
  const obraSel = obraFiltroActivo();
  let items = obraSel ? allHcr.filter(h => h.obra === obraSel) : [...allHcr];
  if (miSupervisorPerfil) items = items.filter(h => h.supervisor === miSupervisorPerfil.nombre);
  items = items.reverse();
  const enCurso = documentosEnCursoAgrupados('hcr');
  const htmlEnCurso = enCurso.map(g => tarjetaDocumentoEnCursoHTML(g, 'hcr', 'modulo-icon--and')).join('');
  if (items.length === 0 && enCurso.length === 0) { setListHTML('hcr', emptyState('Sin HCR registradas', 'Toca "+" para registrar una')); return; }
  setListHTML('hcr', htmlEnCurso + items.map(h => `
    <div class="card card--default">
      <div class="card-icon modulo-icon--and">${ic('hcr',18)}</div>
      <div class="card-body">
        <div class="card-title">${esc(h.actividad)}</div>
        <div class="card-sub">${esc(h.fecha)} · ${esc(h.obra)}${h.area ? ' · ' + esc(h.area) : ''}</div>
        ${h.pdf ? `<a href="${esc(h.pdf)}" target="_blank" class="badge blue">${ic('documento',12)} Ver documento</a>` : ''}
      </div>
    </div>`).join(''));
}

let hcrEnProceso = null;
function renderChecklistTrabajadoresHcr() {
  const obraSel = obraFiltroActivo();
  const activos = allTrabajadores.filter(t => t.estado === 'Activo' && (!obraSel || t.obra === obraSel));
  document.getElementById('checklist-trabajadores-hcr').innerHTML = activos.map(t => `
    <div class="chk-row" data-nombre="${esc(t.nombre)}" data-rut="${esc(t.rut)}">
      <label class="chk-row-label">
        <span class="chk-row-checkbox-wrap">
          <input type="checkbox" class="chk-row-input">
          <span class="chk-row-checkbox"></span>
        </span>
        <span>${esc(t.nombre)} <span style="color:#888;">· ${esc(t.rut)}</span></span>
      </label>
    </div>`).join('');
}
function abrirNuevoHcr() {
  hcrEnProceso = null;
  const f = document.getElementById('form-hcr');
  f.reset();
  f.fecha.value = hoyISO();
  const selObraHcr = document.getElementById('sel-obra-hcr');
  selObraHcr.innerHTML = opcionesObraSelectHTML(obraPreseleccionada());
  onCambioObraSelect(selObraHcr, 'input-hcr-obra-otra');
  renderChecklistsHcr();
  renderChecklistTrabajadoresHcr();
  resetearPinFirmante('supervisor');
  resetearPinFirmante('jefeobra');
  resetearPinFirmante('prevencion');
  openPanel('panel-form-hcr');
}
function seleccionadosHcrRadio(prefix, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const el = document.querySelector(`input[name="${prefix}${i}"]:checked`);
    out.push(el ? el.value : '');
  }
  return out;
}
// A partir de acá la firma de los trabajadores ya NO se pide una por una
// en el momento — se crea el HCR "en curso" (mismo mecanismo genérico que
// Charlas, ver crearDocumentoEnCurso) y cada quien lo firma desde su
// celular con su RUT o, si no tiene cómo, desde este dispositivo (ver
// abrirFirmarAquiPendiente).
async function guardarDatosHcr(ev) {
  if (bloquearSiViewer()) return;
  ev.preventDefault();
  const f = ev.target;
  const supervisorRut = f.supervisorRut.value.trim();
  const jefeObraRut = f.jefeObraRut.value.trim();
  const prevencionRut = f.prevencionRut.value.trim();
  let firmaSupervisor, firmaJefeObra, firmaPrevencion;
  try {
    if (!supervisorRut) { toast('Falta el RUT del supervisor', 'error'); return; }
    firmaSupervisor = await procesarFirmaPinHcr('supervisor', supervisorRut, false);
    firmaJefeObra = await procesarFirmaPinHcr('jefeobra', jefeObraRut, true);
    firmaPrevencion = await procesarFirmaPinHcr('prevencion', prevencionRut, true);
  } catch (e) {
    toast(e.message, 'error');
    return;
  } finally {
    // Botón type="submit" — el listener genérico ya lo dejó "Guardando...",
    // hay que reactivarlo acá mismo si hubo un error (mismo patrón ya
    // resuelto varias veces esta sesión).
    reactivarBotonesGuardar(f);
  }

  const asistentes = [...document.querySelectorAll('#checklist-trabajadores-hcr .chk-row')]
    .filter(row => row.querySelector('.chk-row-input').checked)
    .map(row => ({ nombre: row.dataset.nombre, rut: row.dataset.rut }));

  hcrEnProceso = {
    obra: valorObra(f.obra, 'input-hcr-obra-otra'),
    fecha: f.fecha.value,
    actividad: f.actividad.value, area: f.area.value, hhCapacitacion: f.hhCapacitacion.value,
    peligrosSegCol1: seleccionadosInv('peligrosSegCol1'), peligrosSegCol2: seleccionadosInv('peligrosSegCol2'),
    peligrosSalud: seleccionadosInv('peligrosSalud'),
    riesgosSeg: seleccionadosInv('riesgosSeg'), riesgosSegOtroTexto: f.riesgosSegOtroTexto.value,
    riesgosMat: seleccionadosInv('riesgosMat'), riesgosSalud: seleccionadosInv('riesgosSalud'),
    eppColA: seleccionadosInv('eppColA'), eppColB: seleccionadosInv('eppColB'), eppColC: seleccionadosInv('eppColC'),
    verif: seleccionadosHcrRadio('verif', HCR_VERIF_PREGUNTAS.length),
    registros: seleccionadosHcrRadio('reg', HCR_REGISTROS_ADIC.length),
    tareas: [1,2,3,4].map(i => ({ tarea: f['tarea'+i].value, riesgo: f['riesgo'+i].value, medida: f['medida'+i].value })),
    supervisorNombre: f.supervisorNombre.value,
    supervisorRut, jefeObraRut, prevencionRut,
    firmaSupervisor, firmaJefeObra, firmaPrevencion,
  };
  closePanel('panel-form-hcr');

  if (asistentes.length === 0) {
    hcrEnProceso.asistentes = [];
    setTimeout(finalizarHcr, 260);
    return;
  }

  try {
    const idDocumento = await crearDocumentoEnCurso('hcr', {
      obra: hcrEnProceso.obra, fecha: hcrEnProceso.fecha, titulo: hcrEnProceso.actividad,
      responsable: hcrEnProceso.supervisorNombre, asistentes, datosParaFinalizar: hcrEnProceso,
    });
    toast('HCR creada — esperando firmas ✓', 'ok');
    await cargarTodo(true);
    documentoEnCursoAbiertoId = idDocumento;
    renderProgresoDocumento();
    setTimeout(() => openPanel('panel-documento-en-curso'), 260);
  } catch (e) { toast(e.message, 'error'); }
}
FINALIZADORES_DOCUMENTO_PENDIENTE.hcr = async function (meta, filas) {
  hcrEnProceso = { ...meta, asistentes: filas.map(f => ({ nombre: f.nombre, rut: f.rut, firma: f.firma, fechaFirma: f.fechaFirma })) };
  await finalizarHcr();
};
async function finalizarHcr() {
  try {
    toast('Generando documento...');
    const { link: pdfLink, blob: pdfBlobGenerado } = await generarYSubirPdfHcr(hcrEnProceso);
    const n = allHcr.length + 1;
    await appendSheet(`'${CONFIG.SHEET_HCR}'!A:V`, [[
      n, hcrEnProceso.fecha, hcrEnProceso.obra, hcrEnProceso.actividad, hcrEnProceso.area, hcrEnProceso.hhCapacitacion,
      hcrEnProceso.peligrosSegCol1.map(i => HCR_PELIGROS_SEG_COL1[i].label).concat(hcrEnProceso.peligrosSegCol2.map(i => HCR_PELIGROS_SEG_COL2[i].label)).join('; '),
      hcrEnProceso.peligrosSalud.map(i => HCR_PELIGROS_SALUD[i].label).join('; '),
      hcrEnProceso.riesgosSeg.map(i => HCR_RIESGOS_SEG[i].label).join('; '),
      hcrEnProceso.riesgosMat.map(i => HCR_RIESGOS_MAT[i].label).join('; '),
      hcrEnProceso.riesgosSalud.map(i => HCR_RIESGOS_SALUD[i].label).join('; '),
      hcrEnProceso.eppColA.map(i => HCR_EPP_COLA[i].label).concat(hcrEnProceso.eppColB.map(i => HCR_EPP_COLB[i].label)).concat(hcrEnProceso.eppColC.map(i => HCR_EPP_COLC[i].label)).join('; '),
      hcrEnProceso.verif.join('; '), hcrEnProceso.registros.join('; '),
      hcrEnProceso.tareas.map(t => `${t.tarea} | ${t.riesgo} | ${t.medida}`).filter(s => s.trim() !== ' |  | ').join(' // '),
      hcrEnProceso.supervisorNombre, '', '',
      hcrEnProceso.asistentes.map(a => `${a.nombre} (${a.rut})`).join('; '),
      pdfLink, userEmail || '', new Date().toLocaleString('es-CL'),
    ]]);
    toast('HCR registrada y documento generado ✓', 'ok');
    await registrarIntegridadDocumento('hcr', 'HCR — ' + (hcrEnProceso.actividad || hcrEnProceso.obra || ''), pdfLink, pdfBlobGenerado);
    // La jefatura (supervisor/jefe de obra/prevención) también firma con su
    // propio RUT ahora — recibe el comprobante igual que la cuadrilla.
    const destinatarios = [...hcrEnProceso.asistentes];
    if (hcrEnProceso.supervisorRut) destinatarios.push({ nombre: hcrEnProceso.supervisorNombre, rut: hcrEnProceso.supervisorRut });
    if (hcrEnProceso.jefeObraRut) destinatarios.push({ rut: hcrEnProceso.jefeObraRut });
    if (hcrEnProceso.prevencionRut) destinatarios.push({ rut: hcrEnProceso.prevencionRut });
    await enviarComprobantesAFirmantes(
      destinatarios, pdfBlobGenerado,
      'HCR_' + (hcrEnProceso.obra || 'obra').replace(/\s+/g, '_') + '_' + hcrEnProceso.fecha,
      'Comprobante de Hoja de Control de Riesgos firmada — Constructora LST',
      'Hola {{nombre}},\n\nAdjuntamos el comprobante firmado de la Hoja de Control de Riesgos (HCR).\n\nSaludos,\nConstructora LST'
    );
    hcrEnProceso = null;
    cargarTodo(true);
  } catch (e) { toast(e.message, 'error'); }
}

// ── Generación del PDF de HCR: plantilla de 4 páginas, p1/p2 A4 apaisado
// (H=595.2) y p3/p4 carta (H=792). Mismo checkX()/textBlock() ya validados
// en Investigación, coordenadas medidas con pdfplumber (franjas de checkbox
// compartidas entre secciones apiladas en la misma columna). ──────────────
async function generarYSubirPdfHcr(datos) {
  const { PDFDocument, rgb, StandardFonts } = await cargarPdfLib();
  const templateBytes = await fetch('plantillas/hcr.pdf').then(r => r.arrayBuffer());
  const pdfDoc = await PDFDocument.load(templateBytes);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const [p1, p2, p3, p4] = pdfDoc.getPages();
  const H1 = 595.2, H2 = 792;

  function cover(page, H, x0, top0, x1, top1) {
    page.drawRectangle({ x: x0, y: H - top1, width: x1 - x0, height: top1 - top0, color: rgb(1,1,1) });
  }
  function text(page, H, str, x, top, size, bold) {
    page.drawText(str || '', { x, y: H - top, size: size || 6.5, font: bold ? fontBold : font, color: rgb(0,0,0) });
  }
  function checkX(page, H, x, cellCenterTop, size) {
    const s = size || 7.5;
    const capHeight = s * 0.72;
    const baselineTop = cellCenterTop + capHeight / 2;
    page.drawText('X', { x: x - s * 0.33, y: H - baselineTop, size: s, font: fontBold, color: rgb(0,0,0) });
  }
  function wrapLines(str, maxWidth, size) {
    const words = (str || '').split(/\s+/).filter(Boolean);
    const lines = []; let current = '';
    for (const w of words) {
      const test = current ? current + ' ' + w : w;
      if (font.widthOfTextAtSize(test, size) > maxWidth && current) { lines.push(current); current = w; }
      else current = test;
    }
    if (current) lines.push(current);
    return lines;
  }
  function textBlock(page, H, str, x, tops, maxWidth, size) {
    wrapLines(str, maxWidth, size || 6.5).slice(0, tops.length).forEach((l, i) => text(page, H, l, x, tops[i], size));
  }
  async function drawSig(page, H, dataUrl, x, top, w, h) {
    if (!dataUrl) return;
    if (dataUrl === 'PIN') {
      let size = 7; const sello = 'Firmado con PIN';
      while (size > 5 && font.widthOfTextAtSize(sello, size) > w) size -= 0.25;
      text(page, H, sello, x, top + 8, size);
      return;
    }
    const bytes = Uint8Array.from(atob(dataUrl.split(',')[1]), c => c.charCodeAt(0));
    const img = await pdfDoc.embedPng(bytes);
    const dims = escalarFirmaCasillero(img, w, h);
    page.drawImage(img, { x, y: H - top - dims.height, width: dims.width, height: dims.height });
  }

  // Pie de página de la plantilla original (branding de terceros) sólo
  // existe en p3/p4 — se tapa igual que en Charla/HCR original.
  [p3, p4].forEach(p => cover(p, H2, 220, 767, 392, 782));

  // Encabezado AÑO (páginas 1 y 2, cada una trae su propia caja AÑO/VERSION/PAGINA)
  cover(p1, H1, 630, 53, 709, 62.5);
  text(p1, H1, ddmmyyyy(hoyISO()), 638, 61, 6.5);
  cover(p2, H1, 566, 70.6, 657, 78.6);
  text(p2, H1, ddmmyyyy(hoyISO()), 567, 77, 6.5);

  // 1. Peligros/Seguridad + 2. Peligros/Salud
  datos.peligrosSegCol1.forEach(i => checkX(p1, H1, HCR_PELIGROS_SEG_COL1[i].x, HCR_PELIGROS_SEG_COL1[i].top));
  datos.peligrosSegCol2.forEach(i => checkX(p1, H1, HCR_PELIGROS_SEG_COL2[i].x, HCR_PELIGROS_SEG_COL2[i].top));
  datos.peligrosSalud.forEach(i => checkX(p1, H1, HCR_PELIGROS_SALUD[i].x, HCR_PELIGROS_SALUD[i].top));

  // 3/4/5. Riesgos
  datos.riesgosSeg.forEach(i => checkX(p1, H1, HCR_RIESGOS_SEG[i].x, HCR_RIESGOS_SEG[i].top));
  if (datos.riesgosSegOtroTexto) text(p1, H1, datos.riesgosSegOtroTexto, 145, 369, 6);
  datos.riesgosMat.forEach(i => checkX(p1, H1, HCR_RIESGOS_MAT[i].x, HCR_RIESGOS_MAT[i].top));
  datos.riesgosSalud.forEach(i => checkX(p1, H1, HCR_RIESGOS_SALUD[i].x, HCR_RIESGOS_SALUD[i].top));

  // 6. EPP y medios de apoyo
  datos.eppColA.forEach(i => checkX(p1, H1, HCR_EPP_COLA[i].x, HCR_EPP_COLA[i].top));
  datos.eppColB.forEach(i => checkX(p1, H1, HCR_EPP_COLB[i].x, HCR_EPP_COLB[i].top));
  datos.eppColC.forEach(i => checkX(p1, H1, HCR_EPP_COLC[i].x, HCR_EPP_COLC[i].top));

  // 7. Verificación de comunicación + registros adicionales (SI/NO/NA)
  const colXSiNoNa = { si: HCR_CX.si, no: HCR_CX.no, na: HCR_CX.na };
  HCR_VERIF_PREGUNTAS.forEach((p, i) => { if (datos.verif[i]) checkX(p1, H1, colXSiNoNa[datos.verif[i]], p.top); });
  HCR_REGISTROS_ADIC.forEach((p, i) => { if (datos.registros[i]) checkX(p1, H1, colXSiNoNa[datos.registros[i]], p.top); });

  // Página 2: encabezado (Actividad/Área/Fecha/HH capacitación)
  text(p2, H1, datos.actividad, 70, 109, 6.5);
  text(p2, H1, datos.hhCapacitacion, 460, 109, 6.5);
  text(p2, H1, datos.area, 65, 120, 6.5);
  text(p2, H1, ddmmyyyy(datos.fecha), 418, 120, 6.5);

  // Tabla Tareas / Riesgos / Medidas para el control de los riesgos
  const filaAltura = (482.0 - 135.5) / 4;
  datos.tareas.forEach((t, i) => {
    if (!t.tarea && !t.riesgo && !t.medida) return;
    const topBase = 135.5 + i * filaAltura + 10;
    textBlock(p2, H1, t.tarea, 38, [topBase, topBase+8.6, topBase+17.2], 165, 6.5);
    textBlock(p2, H1, t.riesgo, 213, [topBase, topBase+8.6, topBase+17.2], 143, 6.5);
    textBlock(p2, H1, t.medida, 366, [topBase, topBase+8.6, topBase+17.2], 285, 6.5);
  });

  // Firmas jefatura (la caja es angosta y la plantilla ya trae impresas las
  // etiquetas "SUPERVISOR:"/"JEFE DE OBRA..."/"PREVENCION DE RIESGOS" a media
  // altura de cada columna; sólo se dibuja la firma debajo, sin nombre
  // tipeado encima para no superponerse con esas etiquetas)
  await drawSig(p2, H1, datos.firmaSupervisor, 365, 510, 110, 22);
  await drawSig(p2, H1, datos.firmaJefeObra, 486, 510, 75, 20);
  await drawSig(p2, H1, datos.firmaPrevencion, 569, 510, 85, 20);

  // Fecha en encabezado de páginas 3 y 4 (registro de firmas)
  [p3, p4].forEach(p => {
    cover(p, H2, 488, 35, 546, 50);
    text(p, H2, ddmmyyyy(hoyISO()), 490, 47, 8);
  });

  // La página 4 repite al final su propia caja "FIRMAS JEFATURA" (idéntica a
  // la de la página 2) — se dibujan las mismas 3 firmas ahí también.
  await drawSig(p4, H2, datos.firmaSupervisor, 35, 668, 185, 38);
  await drawSig(p4, H2, datos.firmaJefeObra, 233, 668, 140, 38);
  await drawSig(p4, H2, datos.firmaPrevencion, 386, 668, 175, 38);

  // Roster de firmas de la cuadrilla: filas 1-23 en página 3, 24-42 en página 4
  const filasP3 = [122.0,149.4,178.4,202.8,232.6,255.6,284.0,308.4,338.2,361.2,389.6,413.4,443.9,469.9,495.3,518.3,546.5,570.3,597.9,625.1,649.7,674.3,698.9];
  const filasP4 = [122.0,149.4,178.4,202.8,232.6,255.6,284.0,308.4,338.2,361.2,389.6,413.4,443.9,469.9,495.3,518.3,546.5,570.3,597.9];
  for (let i = 0; i < datos.asistentes.length && i < filasP3.length; i++) {
    const a = datos.asistentes[i], top = filasP3[i];
    text(p3, H2, a.nombre, 63, top + 8, 8);
    text(p3, H2, a.rut, 270, top + 8, 8);
    await drawSig(p3, H2, a.firma, 382, top - 1, 175, 24);
  }
  for (let i = filasP3.length; i < datos.asistentes.length && i < filasP3.length + filasP4.length; i++) {
    const a = datos.asistentes[i], top = filasP4[i - filasP3.length];
    text(p4, H2, a.nombre, 63, top + 8, 8);
    text(p4, H2, a.rut, 270, top + 8, 8);
    await drawSig(p4, H2, a.firma, 382, top - 1, 175, 24);
  }

  const bytes = await pdfDoc.save();
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const up = await uploadFile(blob, 'HCR', 'hcr_' + (datos.obra || 'obra').replace(/\s+/g,'_'), 'pdf');
  return { link: up.link, blob };
}

// ============================================================
// MÓDULO: PROCEDIMIENTOS DE TRABAJO SEGURO
// ============================================================
let filtroProcedimientos = '';
function onBuscarProcedimientos(v) {
  filtroProcedimientos = sinTildes((v || '').trim().toLowerCase());
  renderProcedimientos();
}
function renderProcedimientos() {
  let items = [...allProcedimientos].reverse();
  if (filtroProcedimientos) {
    items = items.filter(p => sinTildes((p.nombre || '').toLowerCase()).includes(filtroProcedimientos));
  }
  if (items.length === 0) { setListHTML('procedimientos', emptyState(filtroProcedimientos ? 'Sin resultados' : 'Sin procedimientos', filtroProcedimientos ? 'Prueba con otro nombre' : 'Sube el primer PTS')); return; }
  setListHTML('procedimientos', items.map(p => `
    <div class="card card--default">
      <div class="card-icon modulo-icon--cont">${ic('procedimientos',18)}</div>
      <div class="card-body">
        <div class="card-title">${esc(p.nombre)}</div>
        <div class="card-sub">${esc(p.codigo)} · v${esc(p.version)} · ${esc(p.area)}</div>
        <div class="badge-row"><span class="badge ${p.estado==='Vigente'?'green':'gray'}">${esc(p.estado)}</span>
        ${p.archivo ? `<a href="${esc(p.archivo)}" target="_blank" class="badge blue">${ic('documento',12)} Ver documento</a>` : ''}</div>
      </div>
    </div>`).join(''));
}
function abrirFormProcedimiento() {
  const f = document.getElementById('form-procedimiento');
  f.reset();
  f.fechaEmision.value = hoyISO();
  openPanel('panel-form-procedimiento');
}
async function guardarProcedimiento(ev) {
  if (bloquearSiViewer()) return;
  ev.preventDefault();
  const f = ev.target;
  try {
    let archivoLink = '';
    const archivo = f.archivo.files[0];
    if (archivo) {
      const up = await uploadFile(archivo, 'Procedimientos', 'PTS_' + f.codigo.value);
      archivoLink = up.link;
    }
    const n = allProcedimientos.length + 1;
    await appendSheet(`'${CONFIG.SHEET_PROCEDIMIENTOS}'!A:I`, [[
      n, f.codigo.value, f.nombre.value, f.area.value, f.version.value,
      f.fechaEmision.value, archivoLink, 'Vigente', new Date().toLocaleString('es-CL')
    ]]);
    toast('Procedimiento guardado ✓', 'ok');
    closePanel('panel-form-procedimiento');
    cargarTodo(true);
  } catch (e) { toast(e.message, 'error'); }
}

// ============================================================
// MÓDULO: SUBCONTRATISTAS
// ------------------------------------------------------------
// Dos vistas comparten el mismo HTML (renderSubcontratistaDetalleHTML):
//  - Admin (interno): entra por el listado de empresas (renderSubcontratistas,
//    página normal del módulo) y ve el detalle dentro de un panel deslizante.
//  - Cuenta subcontratista (USUARIOS.Rol="subcontratista"): NUNCA ve el
//    listado ni ningún otro módulo — arrancarApp() la manda directo a
//    mostrarModoSubcontratista(), una pantalla fija aparte (#subcontratista-root)
//    con SOLO la empresa que le corresponde.
// ============================================================
// Último documento que subió ESE correo puntual (no la empresa entera) —
// allSubDocs queda en el mismo orden en que se fueron agregando las filas
// (appendSheet siempre suma al final), así que el último que calza con el
// filtro es directamente el más reciente, sin necesidad de ordenar por
// fecha (la columna Fecha es un texto con formato local, no comparable con
// < />). Se usa en "Correos autorizados" para mostrar actividad por
// contacto (ver registrarConexion en APPS_SCRIPT_WEBAPP_SUBCONTRATISTAS.js
// para la otra mitad del dato, "Última conexión"). Nombre distinto a
// ultimoDocSubcontratista(lista) de más abajo (toma una lista YA filtrada
// por ítem) para no pisarla — son casos distintos.
function ultimoDocDeCorreoSubcontratista(empresa, correo) {
  const propios = allSubDocs.filter(d => normalizarEmpresa(d.empresa) === normalizarEmpresa(empresa) && (d.subidoPor || '').toLowerCase() === correo);
  return propios.length ? propios[propios.length - 1] : null;
}
function renderSubcontratistas() {
  if (allSubcontratistas.length === 0) {
    setListHTML('subcontratistas', emptyState('Sin subcontratistas', 'Agrega el primero con el botón +'));
    return;
  }
  setListHTML('subcontratistas', allSubcontratistas.map(s => {
    const correos = allUsuarios.filter(u => normalizarEmpresa(u.empresa) === normalizarEmpresa(s.empresa) && u.rol === 'subcontratista').length;
    const porRevisar = docsPorRevisarSubcontratista(s.empresa);
    const partesPorRevisar = [];
    if (porRevisar.prevencion) partesPorRevisar.push(`${porRevisar.prevencion} Prevención`);
    if (porRevisar.laboral) partesPorRevisar.push(`${porRevisar.laboral} Doc. laboral`);
    return `
    <div class="card card--default" onclick="abrirDetalleSubcontratista('${esc(s.empresa)}')">
      <div class="card-icon modulo-icon--cont">${ic('subcontratistas',18)}</div>
      <div class="card-body">
        <div class="card-title">${esc(s.empresa)}</div>
        <div class="card-sub">${correos} correo(s) autorizado(s)${partesPorRevisar.length ? ` · <span style="color:#b45309;">${partesPorRevisar.join(' · ')} por revisar</span>` : ''}</div>
      </div>
      <div class="card-chevron"><svg viewBox="0 0 24 24" fill="none"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
    </div>`;
  }).join(''));
}

function abrirFormSubcontratista() {
  const f = document.getElementById('form-subcontratista');
  f.reset();
  openPanel('panel-form-subcontratista');
}
async function guardarSubcontratista(ev) {
  if (bloquearSiViewer()) return;
  ev.preventDefault();
  const f = ev.target;
  try {
    const empresa = f.empresa.value.trim();
    if (allSubcontratistas.some(s => normalizarEmpresa(s.empresa) === normalizarEmpresa(empresa))) {
      toast('Ya existe un subcontratista con ese nombre', 'error');
      return;
    }
    // dedup: si el admin pegó/escribió el mismo correo dos veces en el
    // textarea (o, más raro, alcanzó a enviar el form dos veces), acá no
    // debería quedar duplicado en USUARIOS.
    const correos = [...new Set(f.correos.value.split('\n').map(s => s.trim().toLowerCase()).filter(Boolean))];
    await appendSheet(`'${CONFIG.SHEET_SUBCONTRATISTAS}'!A:F`, [[
      empresa, new Date().toLocaleString('es-CL'), f.rutEmpresa.value.trim(), '', '', f.tipo.value
    ]]);
    if (correos.length) {
      await appendSheetDeterministico(CONFIG.SHEET_USUARIOS, 'D', correos.map(c => [c, 'subcontratista', '', empresa]));
      correos.forEach(c => notificarNuevoContacto(c, empresa));
    }
    toast('Subcontratista agregado ✓', 'ok');
    closePanel('panel-form-subcontratista');
    await cargarTodo(true);
  } catch (e) { toast(e.message, 'error'); }
}

// El RUT de empresa se agregó después de que ya hubiera subcontratistas
// dados de alta (ver SHEET_SUBCONTRATISTAS) — para esos, hay que poder
// completarlo desde la ficha. Lo usa el portal de fiscalización (Pilar 3,
// Ordinario 767) para buscar por RUT del empleador.
async function editarRutSubcontratista(empresa) {
  if (bloquearSiViewer()) return;
  const sub = allSubcontratistas.find(s => normalizarEmpresa(s.empresa) === normalizarEmpresa(empresa));
  if (!sub) return;
  const nuevoRut = await pedirTexto('RUT de "' + empresa + '"', sub.rut || '');
  if (nuevoRut === null) return;
  const rut = nuevoRut.trim();
  if (!rut) { toast('El RUT no puede quedar vacío', 'error'); return; }
  try {
    await actualizarRangoSheet(`'${CONFIG.SHEET_SUBCONTRATISTAS}'!C${sub.fila}`, [[rut]]);
    toast('RUT actualizado ✓', 'ok');
    await cargarTodo(true);
    abrirDetalleSubcontratista(empresa);
  } catch (e) { toast(e.message, 'error'); }
}
// Tipo de empresa (columna F de SUBCONTRATISTAS, ver rowToSubcontratista) —
// solo admin/superadmin la pueden fijar, igual que el RUT. Hoy el único
// valor especial es "grua_torre": agrega la sección libre "Documentación
// grúa torre" al detalle de Prevención de esa empresa (ver
// renderSubcontratistaDetalleHTML) — vacío es el valor normal, sin esa
// sección. Se puede fijar tanto al crear la empresa (ver guardarSubcontratista)
// como cambiar después desde acá.
async function editarTipoSubcontratista(empresa, tipo) {
  if (bloquearSiViewer()) return;
  const sub = allSubcontratistas.find(s => normalizarEmpresa(s.empresa) === normalizarEmpresa(empresa));
  if (!sub) return;
  try {
    await actualizarRangoSheet(`'${CONFIG.SHEET_SUBCONTRATISTAS}'!F${sub.fila}`, [[tipo]]);
    toast('Tipo de empresa actualizado ✓', 'ok');
    await cargarTodo(true);
    abrirDetalleSubcontratista(empresa);
  } catch (e) { toast(e.message, 'error'); }
}
// Correo y teléfono de contacto para la documentación laboral (no es un
// correo de acceso a la app, solo un dato de contacto) — a diferencia del
// RUT, lo puede editar tanto el admin como la propia cuenta subcontratista.
// Columnas D/E de SUBCONTRATISTAS (ver rowToSubcontratista).
async function editarContactoLaboralSubcontratista(empresa) {
  if (bloquearSiViewer()) return;
  const sub = allSubcontratistas.find(s => normalizarEmpresa(s.empresa) === normalizarEmpresa(empresa));
  if (!sub) return;
  const correo = await pedirTexto('Correo de contacto (empresa o área encargada)', sub.correoContacto || '');
  if (correo === null) return;
  const telefono = await pedirTexto('Teléfono de contacto', sub.telefonoContacto || '');
  if (telefono === null) return;
  try {
    if (subcontratistaUsaProxy) {
      // Sin acceso directo al Sheet: la propia cuenta subcontratista pide a
      // la Web App que resuelva la fila por nombre de empresa (ver
      // actualizarContactoLaboral en APPS_SCRIPT_WEBAPP_SUBCONTRATISTAS.js).
      // OJO: la clave va como "correoContacto", NUNCA "correo" — en
      // llamarWebAppSubcontratista el body se arma con `correo: userEmail,
      // ...datos`, así que una clave "correo" DENTRO de datos pisaría al
      // correo de la cuenta logueada (bug real: pasó con el correo de
      // contacto de esta misma acción antes de este fix).
      await llamarWebAppSubcontratista('actualizarContactoLaboral', { empresa, correoContacto: correo.trim(), telefono: telefono.trim() });
    } else {
      await actualizarRangoSheet(`'${CONFIG.SHEET_SUBCONTRATISTAS}'!D${sub.fila}:E${sub.fila}`, [[correo.trim(), telefono.trim()]]);
    }
    toast('Contacto actualizado ✓', 'ok');
    await cargarTodo(true);
    if (miEmpresaSubcontratista) mostrarModoSubcontratista(empresa); else abrirDetalleSubcontratista(empresa);
  } catch (e) { toast(e.message, 'error'); }
}
let empresaSubcontratistaActual = null;
// Repinta el detalle de una empresa subcontratista en el lugar correcto
// según en qué "modo" está la cuenta logueada: el panel normal de admin
// (abrirDetalleSubcontratista), la pantalla fija de la propia cuenta
// subcontratista (mostrarModoSubcontratista) o la pantalla fija de RRHH
// (mostrarModoRrhh, ver empresaRrhhActual más abajo) — las tres pintan el
// mismo contenido (renderDocumentacionLaboralHTML/filaChecklistSubcontratista)
// en un lugar distinto del DOM, así que cada acción que necesite refrescar
// después de guardar (aprobar/rechazar/anotar/cambiar de mes) pasa por acá
// en vez de repetir el if/else en cada función.
function refrescarDetalleSubcontratista(empresa) {
  if (esRolRrhh()) { mostrarModoRrhh(); return; }
  if (miEmpresaSubcontratista) { mostrarModoSubcontratista(empresa); return; }
  abrirDetalleSubcontratista(empresa);
}
let mesControlSubcontratista = new Date().toISOString().slice(0,7);
// Qué pestaña del detalle de Subcontratistas está visible — "prevencion"
// (todo lo de siempre) o "laboral" (ver renderDocumentacionLaboralHTML),
// dos módulos aparte a pedido del cliente (documentación de prevención de
// riesgos vs. documentación administrativa/RRHH de la empresa
// subcontratista). Una sola variable global, no por empresa — mismo
// criterio que mesControlSubcontratista: no hace falta que recuerde una
// pestaña distinta por cada empresa, alcanza con la última elegida.
let pestanaSubcontratista = 'prevencion';
function cambiarPestanaSubcontratista(pestana, empresa, esRestringido) {
  pestanaSubcontratista = pestana;
  if (esRestringido) mostrarModoSubcontratista(empresa); else abrirDetalleSubcontratista(empresa);
}

// Cada vez que se sube un documento, se agrega un trabajador, etc., la
// pantalla de Subcontratistas se vuelve a pintar ENTERA desde cero (para
// mostrar lo nuevo) — eso borraba qué checklist tenía cada quien
// desplegado (la clase "abierto" vive solo en el DOM, no en ningún estado
// de JS) y de paso el navegador perdía la posición del scroll. El resultado
// se sentía como que la app "cerraba todo y volvía arriba" de golpe en
// cuanto subías algo, como si no se hubiera guardado nada — aunque el
// documento sí hubiera quedado guardado. Se captura qué paneles
// (.subcont-doctrab, hay anidados: uno por trabajador y uno por ítem
// adentro de cada trabajador) estaban abiertos y el scroll ANTES de
// reemplazar el HTML, y se restauran después — por posición (mismo orden
// en que aparecen en el documento), ya que no tienen un id propio.
// "Ver solo pendientes" — a pedido del cliente: con muchos ítems y
// trabajadores, costaba encontrar qué faltaba revisar entre todo lo que ya
// estaba Aprobado/Rechazado. Variable global, pero se apaga sola al entrar
// a OTRA empresa (ver abrirDetalleSubcontratista/abrirEmpresaRrhh) — a
// pedido del cliente, que no quede prendido "sin querer" al pasar de una
// empresa a otra.
let filtroPendientesSubcontratista = false;
function toggleFiltroPendientesSubcontratista(empresa) {
  filtroPendientesSubcontratista = !filtroPendientesSubcontratista;
  refrescarDetalleSubcontratista(empresa);
}
// Agrega/saca la clase que oculta lo ya revisado (ver las reglas
// ".oculta-revisados" en style.css) y abre de entrada cada ítem
// (.subcont-doctrab) que tenga al menos un archivo pendiente — sin esto, el
// archivo pendiente seguiría invisible detrás del colapsado por defecto.
function aplicarFiltroPendientesSubcontratista(contenedor) {
  contenedor.classList.toggle('oculta-revisados', filtroPendientesSubcontratista);
  if (!filtroPendientesSubcontratista) return;
  contenedor.querySelectorAll('.subcont-doctrab').forEach(el => {
    if (el.querySelector('.subcont-doc-card[data-estado-doc="pendiente"]')) el.classList.add('abierto');
  });
}
function capturarEstadoAbiertoSubcontratista(contenedorScroll, raizPaneles) {
  const paneles = [...raizPaneles.querySelectorAll('.subcont-doctrab')];
  return {
    scrollTop: contenedorScroll.scrollTop,
    abiertos: paneles.reduce((acc, el, i) => { if (el.classList.contains('abierto')) acc.push(i); return acc; }, []),
  };
}
function restaurarEstadoAbiertoSubcontratista(contenedorScroll, raizPaneles, estado) {
  const paneles = [...raizPaneles.querySelectorAll('.subcont-doctrab')];
  estado.abiertos.forEach(i => { if (paneles[i]) paneles[i].classList.add('abierto'); });
  contenedorScroll.scrollTop = estado.scrollTop;
}

function abrirDetalleSubcontratista(empresa) {
  // "Ver solo pendientes" no debe seguir prendido al entrar a OTRA empresa
  // (a pedido del cliente) — pero esta misma función también se llama para
  // refrescar la ficha de la empresa YA abierta (tras aprobar/rechazar, al
  // cambiar de pestaña, al togglear el filtro...), ahí no corresponde
  // apagarlo. Se compara contra el valor ANTERIOR de
  // empresaSubcontratistaActual, antes de pisarlo con el de esta llamada.
  if (empresa !== empresaSubcontratistaActual) filtroPendientesSubcontratista = false;
  empresaSubcontratistaActual = empresa;
  document.getElementById('pnl-title-detalle-subcontratista').textContent = empresa;
  const body = document.getElementById('detalle-subcontratista-body');
  const estado = capturarEstadoAbiertoSubcontratista(body, body);
  body.innerHTML = renderSubcontratistaDetalleHTML(empresa, false);
  restaurarEstadoAbiertoSubcontratista(body, body, estado);
  aplicarFiltroPendientesSubcontratista(body);
  openPanel('panel-detalle-subcontratista');
}
// Pantalla fija de la cuenta subcontratista — sin panel, sin "Volver"
// (no hay a dónde volver: esta ES toda su app), salvo que
// misEmpresasSubcontratista tenga más de una empresa: ahí "empresa" puede
// venir null (muestra el listado para elegir, ver
// renderListaEmpresasSubcontratistaHTML) y el detalle de cada una agrega su
// propio botón "‹ Volver a mis empresas" (ver renderSubcontratistaDetalleHTML).
function mostrarModoSubcontratista(empresa) {
  miEmpresaSubcontratista = empresa || null;
  if (empresa) {
    // Área/fila de ESTE contacto en ESTA empresa en concreto — un mismo
    // correo puede tener un Área distinta en cada una (ver
    // misEmpresasSubcontratista/editarAreaCorreoSubcontratista).
    const miEntrada = misEmpresasSubcontratista.find(u => normalizarEmpresa(u.empresa) === normalizarEmpresa(empresa));
    miAreaSubcontratista = (miEntrada && miEntrada.area) || '';
    if (miEntrada && miEntrada.fila) miFilaEnUsuarios = miEntrada.fila;
    // Un contacto con Área fija (ver miAreaSubcontratista) siempre entra a
    // su única pestaña permitida, sin importar en cuál haya quedado la
    // última vez (pestanaSubcontratista es compartida con el resto del
    // módulo) — tabsSubcontratista ni siquiera le muestra el selector, así
    // que no tiene forma de cambiarla desde acá.
    if (miAreaSubcontratista === 'prevencion') pestanaSubcontratista = 'prevencion';
    else if (miAreaSubcontratista === 'administracion') pestanaSubcontratista = 'laboral';
  }
  const raiz = document.getElementById('subcontratista-root');
  const body = document.getElementById('subcontratista-root-body');
  const estado = capturarEstadoAbiertoSubcontratista(raiz, body);
  raiz.classList.remove('hidden');
  document.getElementById('subcontratista-root-empresa').textContent = empresa || 'Mis empresas';
  document.getElementById('subcontratista-root-email').textContent = userEmail || '';
  document.getElementById('subcontratista-root-email-2').textContent = userEmail || '';
  body.innerHTML = !empresa ? renderListaEmpresasSubcontratistaHTML()
    : miAreaSubcontratista === 'terreno' ? renderSubcontratistaTerrenoHTML(empresa, true)
    : renderSubcontratistaDetalleHTML(empresa, true);
  restaurarEstadoAbiertoSubcontratista(raiz, body, estado);
}
// Listado para elegir entre las empresas de misEmpresasSubcontratista — solo
// se muestra cuando hay más de una (ver arrancarApp/mostrarModoSubcontratista);
// con una sola, nunca se llega hasta acá.
function renderListaEmpresasSubcontratistaHTML() {
  if (!misEmpresasSubcontratista.length) return '<div class="empty-sub">Sin empresas asociadas a esta cuenta</div>';
  return `
    <div class="sec-label" style="margin-top:0;">Elige una empresa</div>
    ${misEmpresasSubcontratista.map(u => `
    <div class="card card--default" onclick="mostrarModoSubcontratista('${esc(u.empresa)}')">
      <div class="card-icon modulo-icon--cont">${ic('subcontratistas',18)}</div>
      <div class="card-body"><div class="card-title">${esc(u.empresa)}</div></div>
      <div class="card-chevron"><svg viewBox="0 0 24 24" fill="none"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
    </div>`).join('')}
  `;
}
// Pantalla restringida para el Área "terreno" (ver SUBCONT_TERRENO_ITEMS) —
// un contacto así solo ve estos 3 ítems de Control mensual del mes elegido,
// nada más del módulo Subcontratistas. Reusa filaChecklistSubcontratista
// (misma categoría "mensual" de siempre) y el mismo picker de mes que usa
// Control mensual en renderSubcontratistaDetalleHTML — cambiar de mes
// refresca a través de onCambioMesSubcontratista/refrescarDetalleSubcontratista
// como cualquier otra pantalla de Subcontratistas.
function renderSubcontratistaTerrenoHTML(empresa, esRestringido) {
  const volverMisEmpresas = (esRestringido && misEmpresasSubcontratista.length > 1)
    ? `<button type="button" class="action-btn" style="margin-bottom:14px;" onclick="mostrarModoSubcontratista(null)">‹ Volver a mis empresas</button>` : '';
  return volverMisEmpresas + `
    <div class="subcont-section">
      <div class="subcont-section-head">
        <div class="subcont-section-title">Control mensual</div>
      </div>
      <div class="subcont-mes-picker">
        <svg viewBox="0 0 24 24" fill="none" style="width:16px;height:16px;color:var(--ink-soft);flex-shrink:0"><path d="M4 21V8l8-5 8 5v13" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M4 11h16" stroke="currentColor" stroke-width="1.5"/></svg>
        <input type="month" value="${mesControlSubcontratista}" onchange="onCambioMesSubcontratista(this.value,'${esc(empresa)}',${esRestringido})">
      </div>
      ${SUBCONT_TERRENO_ITEMS.map(item => filaChecklistSubcontratista(empresa, 'mensual', item, mesControlSubcontratista)).join('')}
    </div>
  `;
}
// ============================================================
// MODO RRHH — pantalla fija y restringida (sin #main/sidebar, igual que
// mostrarModoSubcontratista) para el rol "rrhh": a pedido del cliente, esa
// cuenta no debe ver NADA MÁS de la app (ni Inicio, ni el resto de
// módulos, ni la pestaña Prevención de cada empresa) — solo puede entrar a
// la Documentación laboral de CUALQUIER empresa subcontratista para
// aprobar/rechazar/anotar (ver puedeRevisarDocSubcontratista). A
// diferencia del modo subcontratista (fijo a UNA empresa), acá primero se
// elige la empresa de una lista — por eso hace falta un estado aparte
// (empresaRrhhActual: null = lista, con valor = detalle de esa empresa).
let empresaRrhhActual = null;
function mostrarModoRrhh() {
  const raiz = document.getElementById('rrhh-root');
  const body = document.getElementById('rrhh-root-body');
  const estado = capturarEstadoAbiertoSubcontratista(raiz, body);
  raiz.classList.remove('hidden');
  document.getElementById('rrhh-root-email').textContent = userEmail || '';
  document.getElementById('rrhh-root-email-2').textContent = userEmail || '';
  body.innerHTML = renderRrhhBodyHTML();
  restaurarEstadoAbiertoSubcontratista(raiz, body, estado);
  aplicarFiltroPendientesSubcontratista(body);
}
function abrirEmpresaRrhh(empresa) {
  // Mismo criterio que abrirDetalleSubcontratista: apaga "Ver solo
  // pendientes" solo al entrar a OTRA empresa, nunca al refrescar la que ya
  // estaba abierta.
  if (empresa !== empresaRrhhActual) filtroPendientesSubcontratista = false;
  empresaRrhhActual = empresa;
  mostrarModoRrhh();
}
function volverListaRrhh() {
  empresaRrhhActual = null;
  mostrarModoRrhh();
}
// Documentos de Documentación laboral sin revisar (ni Aprobado ni
// Rechazado) de una empresa — para que RRHH vea de un vistazo, en el
// listado, en qué empresas hay algo pendiente. Reutiliza
// docsPorRevisarSubcontratista (agrupa por ítem y se queda con la fila más
// reciente) para no repetir el mismo bug ya corregido ahí: sumar filas
// históricas ya reemplazadas inflaba este número también.
function pendientesLaboralSubcontratista(empresa) {
  return docsPorRevisarSubcontratista(empresa).laboral;
}
function renderRrhhBodyHTML() {
  if (empresaRrhhActual) {
    const empresa = empresaRrhhActual;
    return `
      <button type="button" class="action-btn" style="margin-bottom:14px;" onclick="volverListaRrhh()">‹ Volver al listado</button>
      <div class="sec-label" style="margin-top:0;">${esc(empresa)}</div>
      <button type="button" class="action-btn${filtroPendientesSubcontratista ? ' action-btn--primary' : ''}" style="margin-bottom:14px;" onclick="toggleFiltroPendientesSubcontratista('${escJsAttr(empresa)}')">${filtroPendientesSubcontratista ? '✓ Viendo solo pendientes' : 'Ver solo pendientes'}</button>
      ${!esViewer() ? `<button type="button" class="action-btn" style="margin-bottom:14px;" onclick="abrirCorreoSubcontratista('${escJsAttr(empresa)}')">Enviar correo</button>` : ''}
      ${renderDocumentacionLaboralHTML(empresa, true)}
    `;
  }
  if (!allSubcontratistas.length) {
    return '<div class="empty-sub">Sin subcontratistas registrados todavía</div>';
  }
  return allSubcontratistas.map(s => {
    const pendientes = pendientesLaboralSubcontratista(s.empresa);
    return `
    <div class="card card--default" onclick="abrirEmpresaRrhh('${esc(s.empresa)}')">
      <div class="card-icon modulo-icon--cont">${ic('subcontratistas',18)}</div>
      <div class="card-body">
        <div class="card-title">${esc(s.empresa)}</div>
        <div class="card-sub">${pendientes ? pendientes + ' documento(s) sin revisar' : 'Sin pendientes'}</div>
      </div>
      <div class="card-chevron"><svg viewBox="0 0 24 24" fill="none"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
    </div>`;
  }).join('');
}

function docsSubcontratista(empresa, categoria, item, periodo) {
  return allSubDocs.filter(d => normalizarEmpresa(d.empresa) === normalizarEmpresa(empresa) && d.categoria === categoria &&
    (item == null || d.item === item) && (periodo == null || d.periodo === periodo));
}
// Cada subida nueva se agrega como fila aparte (queda historial en el
// Sheet); para mostrar el estado del ítem alcanza con la más reciente.
function ultimoDocSubcontratista(lista) { return lista.length ? lista[lista.length - 1] : null; }

// Cuenta cuántos ÍTEMS (no filas) siguen "Sin revisar" — mismo criterio que
// ultimoDocSubcontratista: un ítem resubido varias veces (ej. Charlas
// diarias, Listado de trabajadores mes a mes) deja varias filas en el
// historial, pero solo la más reciente de cada una importa para saber si
// falta revisarla; las anteriores ya quedaron reemplazadas. Sin agrupar así,
// el contador de "por revisar" se inflaba con filas viejas ya reemplazadas
// aunque la versión vigente de ese ítem estuviera Aprobada/Rechazada hace
// rato (bug reportado por el cliente). allSubDocs viene en el mismo orden
// que el Sheet (cada subida se agrega al final), así que recorrerlo de
// principio a fin y quedarse con la última ocurrencia de cada clave ya
// deja, por construcción, la fila más reciente de cada ítem.
// Separado por dominio (Prevención la revisa admin, Documentación laboral
// la revisa RRHH — ver puedeRevisarDocSubcontratista): a pedido del
// cliente, un solo número mezclado no sirve porque ninguno de los dos
// equipos puede hacer nada con la mitad que no es suya.
function docsPorRevisarSubcontratista(filtroEmpresa) {
  const vigentes = {};
  allSubDocs.forEach(d => {
    if (filtroEmpresa && normalizarEmpresa(d.empresa) !== normalizarEmpresa(filtroEmpresa)) return;
    // El Reglamento de Subcontratista (categoría "global") lo sube el propio
    // admin para que la empresa lo lea — no hay nada que "revisarle".
    if (d.categoria === 'global') return;
    const clave = normalizarEmpresa(d.empresa) + '|' + d.categoria + '|' + d.item + '|' + d.periodo;
    vigentes[clave] = d;
  });
  const pendientes = Object.values(vigentes).filter(d => d.estado !== 'Aprobado' && d.estado !== 'Rechazado');
  return {
    prevencion: pendientes.filter(d => !esCategoriaLaboral(d.categoria)).length,
    laboral: pendientes.filter(d => esCategoriaLaboral(d.categoria)).length,
  };
}
// HTML corto para mostrar el resultado de docsPorRevisarSubcontratista —
// mismos dos segmentos (Prevención/Documentación laboral) en Inicio y en
// cada tarjeta de empresa, cada uno solo si tiene algo pendiente.
function htmlPorRevisarSubcontratista(conteo) {
  const partes = [];
  if (conteo.prevencion) partes.push(`${conteo.prevencion} Prevención`);
  if (conteo.laboral) partes.push(`${conteo.laboral} Doc. laboral`);
  return partes.length ? `<span class="badge orange">${partes.join(' · ')} por revisar</span>` : '';
}

// Círculo de estado (check verde si YA SE REVISÓ y quedó aprobado, vacío si
// no hay nada subido) — mismo lenguaje visual en todos los ítems de
// checklist del módulo, para que se note de un vistazo qué falta sin tener
// que leer cada fila.
// hayRechazo: antes el ícono quedaba igual de verde con tal de tener algún
// archivo subido, aunque ESE archivo estuviera Rechazado — justo el caso
// que más urge que se note de un vistazo (sin tener que leer el texto
// chico "rechazado, revisar" al lado). Con un rechazo pendiente, el ícono
// pasa a rojo con una X en vez del check verde.
// haySinRevisar: mismo problema pero al revés — un archivo recién subido
// (sin Aprobar ni Rechazar todavía) hacía que el ícono quedara en verde
// IGUAL que uno ya aprobado, como si no quedara nada por hacer — justo lo
// contrario de lo que el cliente pidió con "Ver solo pendientes" (poder
// encontrar de un vistazo qué falta por revisar). Ahora ese caso queda en
// naranjo (ni "ya aprobado" ni "nada subido"), un tercer estado intermedio.
function iconoEstadoDoc(subido, hayRechazo, haySinRevisar) {
  if (hayRechazo) {
    return `<div class="subcont-row-icon rechazado"><svg viewBox="0 0 24 24" fill="none" style="width:14px;height:14px"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></div>`;
  }
  if (haySinRevisar) {
    return `<div class="subcont-row-icon sin-revisar"><svg viewBox="0 0 24 24" fill="none" style="width:14px;height:14px"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"/><path d="M12 7v5l3.5 2" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></div>`;
  }
  return `<div class="subcont-row-icon${subido ? ' ok' : ''}">${subido
    ? '<svg viewBox="0 0 24 24" fill="none" style="width:14px;height:14px"><path d="M5 13l4 4L19 7" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    : '<svg viewBox="0 0 24 24" fill="none" style="width:8px;height:8px"><circle cx="12" cy="12" r="8" fill="currentColor"/></svg>'}</div>`;
}
// El botón "Eliminar" de un documento — mismo criterio de dominio que
// aprobar/rechazar (ver puedeRevisarDocSubcontratista): un admin de
// Prevención NO puede eliminar un documento de Documentación laboral (ni
// al revés para rrhh), solo quien puede revisar ESE documento. Un viewer
// o una cuenta subcontratista nunca lo ven, así el subcontratista puede
// subir/reemplazar lo suyo pero nunca borrar nada.
function botonEliminarDocSubcontratista(doc, empresa) {
  if (!doc || !puedeRevisarDocSubcontratista(doc)) return '';
  return `<button type="button" class="badge red" style="border:none;cursor:pointer;" onclick="onEliminarDocSubcontratista(${doc.fila},'${esc(empresa)}')">Eliminar</button>`;
}
// Estado de revisión de un documento subido por el subcontratista — lo
// decide un admin (Aprobado/Rechazado); mientras no lo revise nadie queda
// "Sin revisar". Lo ve cualquiera (admin, viewer y la propia cuenta
// subcontratista, para que sepa si le rechazaron algo y por qué).
function badgeEstadoDocSubcontratista(doc) {
  if (doc.estado === 'Aprobado') return '<span class="badge green">Aprobado</span>';
  if (doc.estado === 'Rechazado') return '<span class="badge red">Rechazado</span>';
  return '<span class="badge gray"><span class="status-dot" style="background:#e65100;box-shadow:0 0 0 3px rgba(230,81,0,0.2);margin-right:5px;vertical-align:middle;"></span>Sin revisar</span>';
}
function motivoRechazoHtml(doc) {
  if (!doc || doc.estado !== 'Rechazado' || !doc.motivoRechazo) return '';
  return `<div class="subcont-motivo-rechazo">Motivo del rechazo: ${esc(doc.motivoRechazo)}
    ${puedeRevisarDocSubcontratista(doc) ? ` <a href="javascript:void(0)" onclick="editarMotivoRechazoDocSubcontratista(${doc.fila},'${escJsAttr(doc.motivoRechazo)}')" style="font-size:11px;">Editar</a>` : ''}</div>`;
}
// Corrige el motivo de un rechazo YA hecho (ej. un error de tipeo) sin
// tener que rechazar el documento de nuevo — eso reenviaría el correo de
// aviso otra vez. Mismo criterio de acceso que rechazarDocSubcontratista
// (ver puedeRevisarDocSubcontratista); escribe directo en la columna J, sin
// tocar el Estado (columna I, que ya es "Rechazado").
async function editarMotivoRechazoDocSubcontratista(fila, motivoActual) {
  const doc = allSubDocs.find(d => d.fila === fila);
  if (!puedeRevisarDocSubcontratista(doc)) { toast('No tienes permiso para editar este motivo', 'error'); return; }
  const motivo = await pedirTexto('Editar motivo del rechazo', motivoActual || '');
  if (motivo === null) return;
  if (!motivo.trim()) { toast('Escribe un motivo', 'error'); return; }
  try {
    if (subcontratistaUsaProxy) {
      await llamarWebAppSubcontratista('editarMotivoRechazoRrhh', { fila, motivo: motivo.trim() });
    } else {
      await actualizarRangoSheet(`'${CONFIG.SHEET_SUBCONTRATISTAS_DOCS}'!J${fila}`, [[motivo.trim()]]);
    }
    toast('Motivo actualizado ✓', 'ok');
    await cargarTodo(true);
    refrescarDetalleSubcontratista(doc.empresa);
  } catch (e) { toast(e.message, 'error'); }
}
// Nota libre del admin sobre un documento Aprobado (ej. "válido solo para
// esta obra", "pendiente renovar en marzo") — a diferencia del motivo de
// rechazo, es opcional y no se le avisa a la empresa por correo; columna
// K de SUBCONTRATISTAS_DOCS, separada del motivo de rechazo (columna J)
// para no mezclar los dos usos en la misma celda.
function notaAprobacionHtml(doc) {
  // Visible/editable solo para quien puede revisar ESE documento (ver
  // puedeRevisarDocSubcontratista) — es una nota interna del equipo que lo
  // aprobó (Prevención o RRHH, según el dominio), no un aviso para la
  // empresa subcontratista — por eso tampoco dispara ningún correo al
  // guardarla.
  if (!doc || doc.estado !== 'Aprobado' || !puedeRevisarDocSubcontratista(doc)) return '';
  if (!doc.nota) {
    return `<div class="subcont-motivo-rechazo" style="color:var(--ink-soft);"><a href="javascript:void(0)" onclick="editarNotaAprobacionDocSubcontratista(${doc.fila},'')" style="font-size:11px;">+ Agregar nota</a></div>`;
  }
  return `<div class="subcont-motivo-rechazo" style="color:var(--ink-soft);">Nota: ${esc(doc.nota)}
    <a href="javascript:void(0)" onclick="editarNotaAprobacionDocSubcontratista(${doc.fila},'${escJsAttr(doc.nota)}')" style="font-size:11px;">Editar</a></div>`;
}
// "Quién aprobó" (columna N) — mismo criterio que "Rechazado por" (columna
// L, ver renderResumenRechazadosSubcontratista): a pedido del cliente, solo
// lo ve admin/superadmin, nunca viewer/rrhh/subcontratista.
function aprobadoPorHtml(doc) {
  if (!doc || doc.estado !== 'Aprobado' || !esAdminCompleto() || !doc.aprobadoPor) return '';
  return `<div class="subcont-motivo-rechazo" style="color:var(--ink-soft);">Aprobado por: ${esc(doc.aprobadoPor)}${doc.fechaAprobacion ? ` — ${esc(doc.fechaAprobacion)}` : ''}</div>`;
}
async function editarNotaAprobacionDocSubcontratista(fila, notaActual) {
  const doc = allSubDocs.find(d => d.fila === fila);
  if (!puedeRevisarDocSubcontratista(doc)) { toast('No tienes permiso para agregar una nota', 'error'); return; }
  const nota = await pedirTexto('Nota (visible solo para el equipo interno)', notaActual || '');
  if (nota === null) return;
  try {
    if (subcontratistaUsaProxy) {
      await llamarWebAppSubcontratista('editarNotaAprobacionRrhh', { fila, nota: nota.trim() });
    } else {
      await actualizarRangoSheet(`'${CONFIG.SHEET_SUBCONTRATISTAS_DOCS}'!K${fila}`, [[nota.trim()]]);
    }
    toast('Nota guardada ✓', 'ok');
    await cargarTodo(true);
    refrescarDetalleSubcontratista(doc.empresa);
  } catch (e) { toast(e.message, 'error'); }
}
// Aprobar/Rechazar un documento — separado por dominio (ver
// puedeRevisarDocSubcontratista): un admin de Prevención solo revisa lo que
// NO es Documentación laboral, RRHH solo revisa lo que SÍ lo es, y
// superadmin revisa cualquiera. Un admin/superadmin siempre tiene acceso
// directo al Sheet; una cuenta rrhh sin ese acceso pasa por la Web App
// (ver aprobarDocumentoRrhh/rechazarDocumentoRrhh).
function accionesRevisionDocSubcontratista(doc) {
  if (!doc || !puedeRevisarDocSubcontratista(doc)) return '';
  // "Quitar revisión" — a pedido del cliente: deja el documento sin Estado
  // (vuelve a "Sin revisar"), para un caso donde Aprobar/Rechazar se marcó
  // por error y no corresponde simplemente cambiarlo al otro estado, sino
  // sacarle la revisión por completo (ver quitarRevisionDocSubcontratista).
  // Solo tiene sentido si ya quedó Aprobado o Rechazado.
  const quitar = (doc.estado === 'Aprobado' || doc.estado === 'Rechazado')
    ? `<button type="button" class="badge gray" style="border:none;cursor:pointer;" onclick="quitarRevisionDocSubcontratista(${doc.fila})">Quitar</button>` : '';
  return `<button type="button" class="badge green" style="border:none;cursor:pointer;" onclick="aprobarDocSubcontratista(${doc.fila})">Aprobar</button>
    <button type="button" class="badge red" style="border:none;cursor:pointer;" onclick="rechazarDocSubcontratista(${doc.fila})">Rechazar</button>
    ${quitar}`;
}
// Deja el documento sin Estado (columna I vacía = "Sin revisar", ver
// badgeEstadoDocSubcontratista) y limpia motivo de rechazo (J) y
// quién/cuándo rechazó (L/M) — no manda ningún correo (no hay nada que
// avisarle a la empresa: es solo deshacer una revisión marcada por error).
async function quitarRevisionDocSubcontratista(fila) {
  const doc = allSubDocs.find(d => d.fila === fila);
  if (!puedeRevisarDocSubcontratista(doc)) { toast('No tienes permiso para esto', 'error'); return; }
  if (!confirm('¿Quitar la revisión de este documento y dejarlo sin estado ("Sin revisar")?')) return;
  try {
    if (subcontratistaUsaProxy) {
      await llamarWebAppSubcontratista('quitarRevisionRrhh', { fila });
    } else {
      await actualizarRangoSheet(`'${CONFIG.SHEET_SUBCONTRATISTAS_DOCS}'!I${fila}:J${fila}`, [['', '']]);
      await actualizarRangoSheet(`'${CONFIG.SHEET_SUBCONTRATISTAS_DOCS}'!L${fila}:M${fila}`, [['', '']]);
      await actualizarRangoSheet(`'${CONFIG.SHEET_SUBCONTRATISTAS_DOCS}'!N${fila}:O${fila}`, [['', '']]);
    }
    toast('Revisión quitada ✓', 'ok');
    await cargarTodo(true);
    if (doc) refrescarDetalleSubcontratista(doc.empresa);
  } catch (e) { toast(e.message, 'error'); }
}
async function aprobarDocSubcontratista(fila) {
  const doc = allSubDocs.find(d => d.fila === fila);
  if (!puedeRevisarDocSubcontratista(doc)) { toast('No tienes permiso para aprobar este documento', 'error'); return; }
  try {
    if (subcontratistaUsaProxy) {
      // El servidor (Apps Script) ya manda el correo de aviso como parte de
      // esta misma acción — ver aprobarDocumentoRrhh, no llamar de nuevo a
      // notificarAprobacionDocumento acá o se duplicaría el correo.
      await llamarWebAppSubcontratista('aprobarDocumentoRrhh', { fila });
    } else {
      await actualizarRangoSheet(`'${CONFIG.SHEET_SUBCONTRATISTAS_DOCS}'!I${fila}:J${fila}`, [['Aprobado', '']]);
      // Columnas N/O: quién aprobó y cuándo — mismo criterio que
      // RechazadoPor/FechaRechazo (L/M): solo se le muestra a admin/
      // superadmin (ver notaAprobacionHtml).
      await actualizarRangoSheet(`'${CONFIG.SHEET_SUBCONTRATISTAS_DOCS}'!N${fila}:O${fila}`, [[userEmail||'', new Date().toLocaleString('es-CL')]]);
      if (doc) await notificarAprobacionDocumento(doc.empresa, descripcionDocSubcontratista(doc));
    }
    toast('Documento aprobado ✓ — se avisó por correo a la empresa', 'ok');
    await cargarTodo(true);
    refrescarDetalleSubcontratista(doc.empresa);
  } catch (e) { toast(e.message, 'error'); }
}
// Nombre legible de un documento para mostrarlo en el correo de rechazo —
// los ítems de checklist ya tienen un nombre (doc.item), pero las filas de
// herramientas y de documentos de trabajador quedan con Item vacío (ver
// docsRespaldoTrabajador/herramientas en renderSubcontratistaDetalleHTML).
function descripcionDocSubcontratista(doc) {
  if (doc.item) return doc.item;
  if (doc.categoria === 'herramientas') return 'Control de herramientas y extensiones eléctricas';
  if ((doc.categoria || '').startsWith('doctrab_')) return 'Documento de un trabajador';
  return 'Documento';
}
// Nombre del trabajador dueño de un doc "por trabajador" (categoría
// "doctrab_<clave>"/"laboraltrab_<clave>" — ver categoriaDocTrabajador/
// categoriaLaboralTrabajador), o '' si el doc no es de ningún trabajador en
// particular. Se usa para distinguir, en una lista plana de documentos
// (ej. el checklist de "Enviar correo"), ítems con el MISMO nombre de
// varios trabajadores distintos (ej. "Contrato de trabajo y anexos
// firmados" se repite igual para cada uno) — sin esto no había forma de
// saber cuál era de quién con solo mirar la lista.
function nombreTrabajadorDeDocSubcontratista(empresa, doc) {
  const categoria = doc.categoria || '';
  const prefijo = categoria.startsWith('doctrab_') ? 'doctrab_' : categoria.startsWith('laboraltrab_') ? 'laboraltrab_' : null;
  if (!prefijo) return '';
  const clave = categoria.slice(prefijo.length);
  const t = allTrabajadores.find(t => normalizarEmpresa(t.empresa) === normalizarEmpresa(empresa) && claveDocTrabajador(t) === clave);
  return t ? t.nombre : '';
}
async function rechazarDocSubcontratista(fila) {
  const doc = allSubDocs.find(d => d.fila === fila);
  if (!puedeRevisarDocSubcontratista(doc)) { toast('No tienes permiso para rechazar este documento', 'error'); return; }
  const motivo = await pedirTexto('¿Por qué se rechaza este documento?', '');
  if (motivo === null) return;
  if (!motivo.trim()) { toast('Escribe un motivo', 'error'); return; }
  const motivoFinal = motivo.trim();
  try {
    if (subcontratistaUsaProxy) {
      // Mismo criterio que aprobarDocSubcontratista: el servidor ya manda
      // el correo de aviso como parte de esta acción (ver
      // rechazarDocumentoRrhh) — no duplicarlo acá.
      await llamarWebAppSubcontratista('rechazarDocumentoRrhh', { fila, motivo: motivoFinal });
    } else {
      await actualizarRangoSheet(`'${CONFIG.SHEET_SUBCONTRATISTAS_DOCS}'!I${fila}:J${fila}`, [['Rechazado', motivoFinal]]);
      // Columnas L/M: quién rechazó y cuándo — ver
      // renderResumenRechazadosSubcontratista, que solo le muestra "quién" a
      // admin/superadmin.
      await actualizarRangoSheet(`'${CONFIG.SHEET_SUBCONTRATISTAS_DOCS}'!L${fila}:M${fila}`, [[userEmail || '', new Date().toLocaleString('es-CL')]]);
      if (doc) await notificarRechazoDocumento(doc.empresa, descripcionDocSubcontratista(doc), motivoFinal);
    }
    toast('Documento rechazado', 'ok');
    await cargarTodo(true);
    refrescarDetalleSubcontratista(doc.empresa);
  } catch (e) { toast(e.message, 'error'); }
}
// Le avisa por correo a las cuentas subcontratista de esa empresa que uno de
// sus documentos fue rechazado (y por qué) — best-effort: si falla (o no hay
// Web App configurada) no bloquea el rechazo, que ya quedó guardado igual.
// Pasa siempre por la Web App de Apps Script aunque el admin tenga acceso
// directo al Sheet/Drive: mandar correo necesita MailApp, que solo corre del
// lado del servidor (Apps Script), no se puede hacer directo desde el
// navegador. Ver notificarRechazoDocumento en
// APPS_SCRIPT_WEBAPP_SUBCONTRATISTAS.js y notificarNuevoContacto (mismo
// criterio) más abajo.
async function notificarRechazoDocumento(empresa, descripcion, motivo) {
  if (!CONFIG.SUBCONTRATISTAS_WEBAPP_URL) return;
  try { await llamarWebAppSubcontratista('notificarRechazoDocumento', { empresa, item: descripcion, motivo }); }
  catch (e) { console.warn('No se pudo notificar el rechazo a ' + empresa, e); }
}
// Mismo criterio que notificarRechazoDocumento, para avisar por correo que
// un documento quedó aprobado (a pedido del cliente, además del badge
// verde "Aprobado" que ya se ve en la app) — ver aprobarDocSubcontratista.
async function notificarAprobacionDocumento(empresa, descripcion) {
  if (!CONFIG.SUBCONTRATISTAS_WEBAPP_URL) return;
  try { await llamarWebAppSubcontratista('notificarAprobacionDocumento', { empresa, item: descripcion }); }
  catch (e) { console.warn('No se pudo notificar la aprobación a ' + empresa, e); }
}
// "Resumen de rechazados" — a pedido del cliente: dentro de cada empresa (no
// una pantalla aparte), agrupa los documentos Rechazados por el DÍA en que
// se rechazaron (columna M, ver rechazarDocSubcontratista/
// rechazarDocumentoRrhh), para que el admin pueda mandar un solo correo
// consolidado con todo lo rechazado ese día — a diferencia del aviso
// individual que ya se manda a la EMPRESA por cada rechazo
// (notificarRechazoDocumento, que sigue andando igual), este resumen es un
// aviso interno: va a las cuentas admin de la app (ver correosAdminLST en
// APPS_SCRIPT_WEBAPP_SUBCONTRATISTAS.js), no a la empresa subcontratista.
// "quién rechazó" (columna L) solo se le muestra a
// admin/superadmin, nunca a viewer/rrhh/subcontratista (ver
// rowToSubDoc/cargarInicial en APPS_SCRIPT_WEBAPP_SUBCONTRATISTAS.js, que ya
// ni siquiera la manda para esas cuentas).
// `soloLaboral` separa el resumen por dominio, igual que
// puedeRevisarDocSubcontratista: en la pestaña de Prevención se agrupan los
// rechazos que NO son de Documentación laboral, en esa pestaña los que SÍ.
function fechaCortaRechazo(doc) { return (doc.fechaRechazo || '').split(',')[0] || ''; }
// Convierte "dd-MM-yyyy" (formato de toLocaleString('es-CL')) a "yyyy-MM-dd"
// para poder ordenar los días como texto de más reciente a más antiguo.
function claveOrdenDiaRechazo(fechaCorta) {
  const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(fechaCorta);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : '';
}
function renderResumenRechazadosSubcontratista(empresa, esRestringido, soloLaboral) {
  if (esRestringido) return '';
  const rechazados = allSubDocs.filter(d => normalizarEmpresa(d.empresa) === normalizarEmpresa(empresa)
    && d.estado === 'Rechazado' && esCategoriaLaboral(d.categoria) === !!soloLaboral);
  if (!rechazados.length) return '';
  const grupos = {};
  rechazados.forEach(d => {
    const dia = fechaCortaRechazo(d) || 'Sin fecha registrada';
    (grupos[dia] = grupos[dia] || []).push(d);
  });
  const dias = Object.keys(grupos).sort((a, b) => claveOrdenDiaRechazo(b).localeCompare(claveOrdenDiaRechazo(a)));
  return `
    <div class="subcont-section">
      <div class="subcont-section-head">${chipSeccionSubcontratista('alerta')}<div class="subcont-section-title">Resumen de rechazados</div></div>
      ${dias.map(dia => `
        <div class="subcont-resumen-dia" style="margin-bottom:12px;padding:10px;border:1px solid var(--line);border-radius:10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
            <b style="font-size:13px;">${esc(dia)}</b>
            ${!esViewer() ? `<button type="button" class="action-btn" style="width:auto;margin:0;" onclick="enviarResumenRechazosSubcontratista('${esc(empresa)}','${esc(dia)}',${!!soloLaboral})">Enviar resumen por correo</button>` : ''}
          </div>
          ${grupos[dia].map(d => `
            <div style="font-size:12px;color:var(--ink-soft);padding:4px 0;border-top:1px dashed var(--line);">
              ${esc(descripcionDocSubcontratista(d))}${d.motivoRechazo ? ' — ' + esc(d.motivoRechazo) : ''}
              ${esAdminCompleto() && d.rechazadoPor ? `<br>Rechazado por: ${esc(d.rechazadoPor)}${d.fechaRechazo ? ` — ${esc(d.fechaRechazo)}` : ''}` : ''}
            </div>
          `).join('')}
        </div>
      `).join('')}
    </div>
  `;
}
async function enviarResumenRechazosSubcontratista(empresa, dia, soloLaboral) {
  const items = allSubDocs.filter(d => normalizarEmpresa(d.empresa) === normalizarEmpresa(empresa)
    && d.estado === 'Rechazado' && esCategoriaLaboral(d.categoria) === !!soloLaboral
    && (fechaCortaRechazo(d) || 'Sin fecha registrada') === dia);
  if (!items.length) { toast('No hay documentos rechazados ese día', 'error'); return; }
  if (!confirm(`¿Mandar un correo con el resumen de ${items.length} documento(s) rechazado(s) el ${dia}?`)) return;
  try {
    await llamarWebAppSubcontratista('notificarResumenRechazos', {
      empresa, items: items.map(d => ({ item: descripcionDocSubcontratista(d), motivo: d.motivoRechazo }))
    });
    toast('Resumen enviado ✓', 'ok');
  } catch (e) { toast(e.message, 'error'); }
}
// Arma un ZIP con TODOS los archivos que esa empresa tiene subidos (Carpeta
// de empresa, Control mensual, Documentación laboral, Procedimientos
// críticos, checklist por trabajador, todo junto) — se arma del lado del
// Apps Script (ver exportarZipDocumentosEmpresa en
// APPS_SCRIPT_WEBAPP_SUBCONTRATISTAS.js), que ya tiene acceso directo a cada
// archivo en Drive sea quien sea quien lo subió, en vez de intentar traer
// cada archivo al navegador uno por uno. Puede tardar unos segundos si la
// empresa tiene muchos documentos.
async function descargarZipDocumentosEmpresa(empresa) {
  toast('Generando ZIP... puede tardar unos segundos');
  try {
    const r = await llamarWebAppSubcontratista('exportarZipDocumentosEmpresa', { empresa });
    if (r.vacio) { toast('Esta empresa todavía no tiene documentos subidos', 'error'); return; }
    window.open(r.url, '_blank');
  } catch (e) { toast(e.message, 'error'); }
}
// Enviar correo a una o varias personas de la empresa subcontratista, con
// adjuntos (un archivo nuevo subido acá mismo, y/o uno ya subido antes a
// cualquier ítem de esta empresa), y queda respaldo en una hoja aparte
// (ver enviarCorreoSubcontratista en APPS_SCRIPT_WEBAPP_SUBCONTRATISTAS.js,
// que escribe en SUBCONTRATISTAS_CORREOS). El envío (MailApp) siempre pasa
// por la Web App, sea cual sea el modo de acceso de esta cuenta (igual que
// notificarAprobacionDocumento/enviarResumenRechazosSubcontratista) — solo
// el servidor puede mandar correos.
let empresaCorreoSubcontratistaActual = null;
function abrirCorreoSubcontratista(empresa) {
  empresaCorreoSubcontratistaActual = empresa;
  document.getElementById('form-correo-subcontratista').reset();
  const correos = allUsuarios.filter(u => normalizarEmpresa(u.empresa) === normalizarEmpresa(empresa) && u.rol === 'subcontratista');
  document.getElementById('correo-sub-destinatarios').innerHTML = correos.length
    ? correos.map(u => `<label><input type="checkbox" name="destinatario" value="${escJsAttr(u.correo)}"> ${esc(u.correo)}</label>`).join('')
    : '<div class="empty-sub">Sin correos autorizados para esta empresa</div>';
  const docs = allSubDocs.filter(d => normalizarEmpresa(d.empresa) === normalizarEmpresa(empresa)).slice().reverse();
  document.getElementById('correo-sub-docs-existentes').innerHTML = docs.length
    ? docs.map(d => {
        const nombreTrab = nombreTrabajadorDeDocSubcontratista(empresa, d);
        const etiqueta = nombreTrab ? `${nombreTrab} — ${descripcionDocSubcontratista(d)}` : descripcionDocSubcontratista(d);
        return `<label><input type="checkbox" name="docExistente" value="${d.fila}"> <span class="correo-sub-doc-info"><span class="correo-sub-doc-item">${esc(etiqueta)}</span><span class="correo-sub-doc-meta">${esc(d.archivo || 'archivo')} · ${esc((d.fecha||'').split(',')[0] || d.fecha)}</span></span></label>`;
      }).join('')
    : '<div class="empty-sub">Sin documentos subidos todavía</div>';
  openPanel('panel-correo-subcontratista');
}
async function enviarCorreoSubcontratista(event) {
  event.preventDefault();
  const empresa = empresaCorreoSubcontratistaActual;
  if (!empresa) return;
  const form = event.target;
  const destinatarios = [...form.querySelectorAll('input[name="destinatario"]:checked')].map(c => c.value);
  if (!destinatarios.length) { toast('Elige al menos un destinatario', 'error'); return; }
  const docsExistentesFilas = [...form.querySelectorAll('input[name="docExistente"]:checked')].map(c => Number(c.value));
  const asunto = form.asunto.value.trim();
  const mensaje = form.mensaje.value.trim();
  if (!asunto || !mensaje) { toast('Completa el asunto y el mensaje', 'error'); return; }
  const inputArchivos = document.getElementById('correo-sub-archivos-nuevos');
  try {
    const archivosNuevos = [];
    for (const file of [...inputArchivos.files]) {
      const b64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      archivosNuevos.push({ nombre: file.name, tipo: file.type || 'application/octet-stream', base64: b64 });
    }
    toast('Enviando correo...');
    await llamarWebAppSubcontratista('enviarCorreoSubcontratista', { empresa, destinatarios, asunto, mensaje, docsExistentesFilas, archivosNuevos });
    toast('Correo enviado ✓', 'ok');
    closePanel('panel-correo-subcontratista');
  } catch (e) { toast(e.message, 'error'); }
}
// Una fila = un archivo subido a cualquier ítem de Subcontratistas (Carpeta
// de empresa, Control mensual, checklist por trabajador, Documentación
// laboral, Documentos generales, Herramientas, Protocolos Minsal...) — antes
// cada archivo era una sola línea angosta (nombre + fecha + badges + Ver/
// Aprobar/Rechazar/Eliminar, todo junto y con wrap) sin separación del
// siguiente archivo del mismo ítem; con más de un archivo subido (ej. el
// mismo documento re-subido tras un rechazo) no se entendía de un vistazo
// qué fecha/estado/motivo correspondía a cuál. Ahora cada archivo es su
// propia tarjeta: nombre arriba, fecha+estado en su propia línea, acciones
// abajo separadas por una línea punteada, motivo/nota en su propio recuadro.
// `label` es opcional — por defecto usa el nombre del archivo subido
// (d.archivo); bloqueProtocolosMinsalTrabajador pasa d.item en su lugar
// porque ahí el nombre que importa es el que escribió el subcontratista
// (ej. "Radiación UV"), no el nombre del PDF.
// `subidoPorAdmin` lo pasa en true SOLO filaGlobalSubcontratista (el
// "Reglamento de Subcontratista": ahí el botón de subir ni siquiera se le
// muestra a la cuenta subcontratista — ver filaGlobalSubcontratista, lo sube
// el admin para que ella lo lea) — en todos los demás ítems (Carpeta de
// empresa, Control mensual, Documentación laboral, checklist por
// trabajador, Procedimientos críticos, Protocolos Minsal, herramientas,
// grúa torre...) es la propia cuenta subcontratista quien sube, así que no
// debe poder verlo/descargarlo de vuelta (a pedido del cliente: una vez
// entregado, el archivo queda fuera de su alcance). Admin/viewer/RRHH
// siempre mantienen el link, revisen lo que revisen.
function filaArchivoSubcontratista(d, empresa, label, subidoPorAdmin) {
  const nombre = `${ic('documento',13)} ${esc(label != null ? label : (d.archivo || 'Ver'))}`;
  const nombreHtml = (userRole === 'subcontratista' && !subidoPorAdmin)
    ? `<span class="subcont-doc-nombre subcont-doc-nombre--bloqueado">${nombre}</span>`
    : `<a class="subcont-doc-nombre" href="${esc(d.link)}" target="_blank">${nombre}</a>`;
  // data-estado-doc: lo usa el filtro "Ver solo pendientes" (ver
  // aplicarFiltroPendientesSubcontratista) para mostrar/ocultar y para
  // saber qué ítems (subcont-doctrab) abrir solos. El Reglamento (categoría
  // "global") queda siempre "revisado" para ese filtro — lo sube el propio
  // admin, no hay nada que revisarle (mismo criterio que
  // docsPorRevisarSubcontratista).
  const estadoFiltro = (d.estado === 'Aprobado' || d.estado === 'Rechazado' || d.categoria === 'global') ? 'revisado' : 'pendiente';
  return `
    <div class="subcont-doc-card" data-estado-doc="${estadoFiltro}">
      ${nombreHtml}
      <div class="subcont-doc-meta">
        <span class="subcont-doc-fecha">${esc((d.fecha||'').split(',')[0] || d.fecha)}</span>
        ${badgeEstadoDocSubcontratista(d)}
      </div>
      <div class="subcont-doc-actions">${accionesRevisionDocSubcontratista(d)}${botonEliminarDocSubcontratista(d, empresa)}</div>
      ${motivoRechazoHtml(d)}${notaAprobacionHtml(d)}${aprobadoPorHtml(d)}
    </div>`;
}
// Cada ítem del checklist admite más de un archivo (ya no "uno vigente que
// reemplaza al anterior"), pero mostrar todos los archivos y botones
// siempre destapados para los 20 ítems de Carpeta de empresa se veía
// saturado — se colapsa igual que bloqueDocTrabajador más abajo (mismo
// mecanismo de clase "abierto" + grid-template-rows en CSS): por defecto
// solo se ve el nombre del ítem y cuántos archivos tiene, el detalle
// (archivos, estado, Aprobar/Rechazar/Eliminar, subir) aparece al tocarlo.
// Si algún archivo quedó rechazado se avisa en la cabecera para que no
// pase inadvertido sin tener que abrir cada ítem.
// `nombreTrabajador` es opcional: solo lo pasa bloqueDocTrabajador (el
// checklist de cada trabajador). Cuando viene, la subida va a la carpeta
// PROPIA de ese trabajador (Trabajadores/{nombre}/{ítem}/) en vez de la
// carpeta compartida por ítem que usan Carpeta de empresa/Control mensual
// (Subcontratistas/{empresa}/{ítem}/, mezclada entre todos los
// trabajadores) — ver onSubirDocSubcontratista.
function filaChecklistSubcontratista(empresa, categoria, item, periodo, nombreTrabajador, notaExtraHtml) {
  const docs = docsSubcontratista(empresa, categoria, item, periodo).slice().reverse();
  const hayRechazo = docs.some(d => d.estado === 'Rechazado');
  const haySinRevisar = !hayRechazo && docs.some(d => d.estado !== 'Aprobado' && d.estado !== 'Rechazado');
  return `
    <div class="subcont-doctrab">
      <div class="subcont-doctrab-head" onclick="this.parentElement.classList.toggle('abierto')">
        <div class="subcont-doctrab-chevron"><svg viewBox="0 0 24 24" fill="none" style="width:14px;height:14px"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
        ${iconoEstadoDoc(docs.length > 0, hayRechazo, haySinRevisar)}
        <div class="subcont-row-body">
          <div class="subcont-row-nombre">${esc(item)}</div>
          <div class="subcont-row-fecha">${docs.length ? docs.length + (docs.length === 1 ? ' archivo' : ' archivos') : 'Pendiente'}${hayRechazo ? ' · <span style="color:#c62828;">rechazado, revisar</span>' : haySinRevisar ? ' · <span style="color:#b45309;">sin revisar</span>' : ''}</div>
        </div>
      </div>
      <div class="subcont-doctrab-body">
        <div class="subcont-doctrab-inner">
          ${notaExtraHtml || ''}
          ${docs.map(d => filaArchivoSubcontratista(d, empresa)).join('')}
          ${!esViewer() ? `<label class="upload-label" style="margin-top:8px;">+ Subir archivo (puedes elegir varios)<input type="file" multiple style="display:none" onchange="onSubirDocSubcontratista(this,'${esc(empresa)}','${categoria}','${esc(item)}','${periodo||''}'${nombreTrabajador ? `,'${esc(nombreTrabajador)}'` : ''})"></label>` : ''}
        </div>
      </div>
    </div>`;
}
// Documentación por trabajador — checklist fijo de ítems (ver
// DOCS_TRABAJADOR), mismo criterio que Carpeta de empresa: cada ítem admite
// más de un archivo, con su propio estado/Aprobar/Rechazar/Eliminar (ver
// filaChecklistSubcontratista). Debajo del checklist queda además un
// espacio libre ("Otros documentos") para lo que no encaje en ninguno de
// los ítems en particular, o para archivos que ya se habían subido
// cuando este checklist todavía no existía (esos quedaron guardados con
// Item vacío — ver docsRespaldoTrabajador — y sin este espacio habrían
// quedado invisibles). Se guarda en el mismo Sheet de documentos de
// siempre: la "categoría" queda "doctrab_<rut o nombre>" (identifica al
// trabajador). En Drive, tanto los ítems del checklist como "Otros
// documentos" quedan dentro de la carpeta propia del trabajador
// (Trabajadores/{nombre}/, ver getSubcontratistaTrabajadorFolder) — el
// checklist además abre una subcarpeta por ítem dentro de esa
// (Trabajadores/{nombre}/{ítem}/, ver
// getSubcontratistaTrabajadorItemFolder/onSubirDocSubcontratista), a
// diferencia de Carpeta de empresa/Control mensual, donde la carpeta por
// ítem (Subcontratistas/{empresa}/{ítem}/) queda mezclada entre todos los
// trabajadores. Se muestra colapsado por trabajador.
function claveDocTrabajador(t) { return t.rut || t.nombre; }
function categoriaDocTrabajador(t) { return 'doctrab_' + claveDocTrabajador(t); }
// Mismo criterio que categoriaDocTrabajador, para el checklist por
// trabajador del módulo "Documentación laboral" (ver LABORAL_DOCS_TRABAJADOR)
// — prefijo distinto para que nunca choque con el de Prevención.
function categoriaLaboralTrabajador(t) { return 'laboraltrab_' + claveDocTrabajador(t); }
// Checklist por trabajador del módulo "Documentación laboral" (ver
// LABORAL_DOCS_TRABAJADOR/renderDocumentacionLaboralHTML) — mismo criterio
// visual que bloqueDocTrabajador, pero más simple: acá no hay un ítem tipo
// "carpeta" (como Protocolos Minsal) ni un espacio de "Otros documentos",
// porque esta categoría es nueva (no hereda archivos viejos con Item vacío).
function bloqueDocLaboralTrabajador(empresa, t) {
  const categoria = categoriaLaboralTrabajador(t);
  const subidos = contarSubidosSubcontratista(empresa, categoria, LABORAL_DOCS_TRABAJADOR, null);
  return `
    <div class="subcont-doctrab">
      <div class="subcont-doctrab-head" onclick="this.parentElement.classList.toggle('abierto')">
        <div class="subcont-doctrab-chevron"><svg viewBox="0 0 24 24" fill="none" style="width:14px;height:14px"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
        <div class="subcont-row-body">
          <div class="subcont-row-nombre">${esc(t.nombre)}</div>
          <div class="subcont-row-fecha">${t.rut ? esc(t.rut) : ''}</div>
        </div>
        ${progresoBadgeSubcontratista(subidos, LABORAL_DOCS_TRABAJADOR.length)}
      </div>
      <div class="subcont-doctrab-body">
        <div class="subcont-doctrab-inner">
          ${LABORAL_DOCS_TRABAJADOR.map(item => filaChecklistSubcontratista(empresa, categoria, item, null, t.nombre)).join('')}
        </div>
      </div>
    </div>`;
}
// Categoría propia (no "doctrab_<rut>" normal) para los protocolos Minsal
// de este trabajador — así un protocolo escrito a mano nunca puede chocar
// por nombre con alguno de los otros 17 ítems fijos del checklist.
function categoriaProtocolosMinsalTrabajador(t) { return categoriaDocTrabajador(t) + '_minsal'; }
function docsProtocolosMinsalTrabajador(empresa, categoriaMinsal) {
  return docsSubcontratista(empresa, categoriaMinsal).slice().reverse();
}
function docsRespaldoTrabajador(empresa, categoria) {
  return docsSubcontratista(empresa, categoria, '', null).slice().reverse();
}
// "Registro de difusión Protocolos Minsal" es el único ítem del checklist
// que funciona como una carpeta en vez de un solo archivo vigente: hay
// varios protocolos distintos (Radiación UV, MMC, PLANESI...) y hace falta
// uno por cada uno, con su propio nombre — mismo criterio que
// Procedimientos de trabajo seguro riesgos críticos (ver
// onSubirProcedimientoCritico), pero acá por TRABAJADOR en vez de por
// empresa. PROTOCOLOS_MINSAL_SUGERIDOS solo rellena el <datalist>, el
// subcontratista puede escribir cualquier otro nombre.
function bloqueProtocolosMinsalTrabajador(empresa, categoriaMinsal, nombreTrabajador, docs) {
  const hayRechazo = docs.some(d => d.estado === 'Rechazado');
  const haySinRevisar = !hayRechazo && docs.some(d => d.estado !== 'Aprobado' && d.estado !== 'Rechazado');
  return `
    <div class="subcont-doctrab">
      <div class="subcont-doctrab-head" onclick="this.parentElement.classList.toggle('abierto')">
        <div class="subcont-doctrab-chevron"><svg viewBox="0 0 24 24" fill="none" style="width:14px;height:14px"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
        ${iconoEstadoDoc(docs.length > 0, hayRechazo, haySinRevisar)}
        <div class="subcont-row-body">
          <div class="subcont-row-nombre">${esc(ITEM_PROTOCOLOS_MINSAL_TRABAJADOR)}</div>
          <div class="subcont-row-fecha">${docs.length ? docs.length + (docs.length === 1 ? ' protocolo' : ' protocolos') : 'Pendiente'}${hayRechazo ? ' · <span style="color:#c62828;">rechazado, revisar</span>' : haySinRevisar ? ' · <span style="color:#b45309;">sin revisar</span>' : ''}</div>
        </div>
      </div>
      <div class="subcont-doctrab-body">
        <div class="subcont-doctrab-inner">
          ${docs.length ? docs.map(d => filaArchivoSubcontratista(d, empresa, d.item)).join('') : '<div class="empty-sub" style="padding:6px 0;">Sin protocolos subidos</div>'}
          ${!esViewer() ? `
          <form onsubmit="onSubirProtocoloMinsalTrabajador(event,'${esc(empresa)}','${categoriaMinsal}','${esc(nombreTrabajador)}')" style="margin-top:10px;">
            <div class="form-group" style="margin-bottom:8px;">
              <input name="nombre" type="text" list="protocolos-minsal-sugeridos" placeholder="Nombre del protocolo (ej. Radiación UV)" required style="width:100%;padding:10px;border:1.5px solid var(--line);border-radius:8px;font-family:inherit;box-sizing:border-box;">
            </div>
            <label class="upload-label">${ic('documento',14)} <span class="upload-label-text">Subir archivo (puedes elegir varios)</span><input type="file" name="archivo" multiple required style="display:none" onchange="marcarArchivoElegido(this)"></label>
            <button class="btn-add" type="submit" style="margin-top:8px;">+ Agregar protocolo</button>
          </form>` : ''}
        </div>
      </div>
    </div>`;
}
// Nota que se inserta arriba del ítem "IRL — Actividades a desarrollar" de
// un trabajador, ofreciendo el link de descarga de la plantilla que
// corresponde a SU Cargo (ver IRL_POR_CARGO/plantillaIrlParaCargo) — vacío
// si el Cargo no calza con ninguna conocida, para no mostrar un bloque sin
// sentido.
function notaPlantillaIrl(t) {
  const plantilla = plantillaIrlParaCargo(t.cargo);
  if (!plantilla) return '';
  return `
    <div class="doc-row" style="background:var(--neutral-soft);border-radius:8px;padding:8px 10px;border-bottom:none;margin-bottom:6px;">
      <span style="font-size:12px;color:var(--ink-soft);">${ic('documento',12)} Plantilla sugerida según su cargo (<b>${esc(t.cargo)}</b>)</span>
      <a class="badge blue" href="${esc(plantilla.archivo)}" target="_blank">Descargar</a>
    </div>`;
}
function bloqueDocTrabajador(empresa, t) {
  const categoria = categoriaDocTrabajador(t);
  const categoriaMinsal = categoriaProtocolosMinsalTrabajador(t);
  const protocolosMinsal = docsProtocolosMinsalTrabajador(empresa, categoriaMinsal);
  const otrosItems = DOCS_TRABAJADOR.filter(item => item !== ITEM_PROTOCOLOS_MINSAL_TRABAJADOR);
  const subidos = contarSubidosSubcontratista(empresa, categoria, otrosItems, null) + (protocolosMinsal.length > 0 ? 1 : 0);
  const otros = docsRespaldoTrabajador(empresa, categoria);
  return `
    <div class="subcont-doctrab">
      <div class="subcont-doctrab-head" onclick="this.parentElement.classList.toggle('abierto')">
        <div class="subcont-doctrab-chevron"><svg viewBox="0 0 24 24" fill="none" style="width:14px;height:14px"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
        <div class="subcont-row-body">
          <div class="subcont-row-nombre">${esc(t.nombre)}</div>
          <div class="subcont-row-fecha">${t.rut ? esc(t.rut) : ''}</div>
        </div>
        ${progresoBadgeSubcontratista(subidos, DOCS_TRABAJADOR.length)}
      </div>
      <div class="subcont-doctrab-body">
        <div class="subcont-doctrab-inner">
          ${DOCS_TRABAJADOR.map(item => item === ITEM_PROTOCOLOS_MINSAL_TRABAJADOR
            ? bloqueProtocolosMinsalTrabajador(empresa, categoriaMinsal, t.nombre, protocolosMinsal)
            : filaChecklistSubcontratista(empresa, categoria, item, null, t.nombre, item === ITEM_IRL_ACTIVIDADES_TRABAJADOR ? notaPlantillaIrl(t) : null)
          ).join('')}
          <div class="subcont-row-nombre" style="margin-top:16px;font-size:12px;color:var(--ink-soft);text-transform:uppercase;letter-spacing:.02em;">Otros documentos</div>
          ${otros.length ? otros.map(d => filaArchivoSubcontratista(d, empresa)).join('') : '<div class="empty-sub" style="padding:6px 0;">Sin archivos adicionales</div>'}
          ${!esViewer() ? `<label class="upload-label" style="margin-top:8px;">+ Subir archivo adicional (puedes elegir varios)<input type="file" multiple style="display:none" onchange="onSubirRespaldoTrabajador(this,'${esc(empresa)}','${categoria}','${esc(t.nombre)}')"></label>` : ''}
        </div>
      </div>
    </div>`;
}
function filaGlobalSubcontratista(item, esRestringido, empresaEnPantalla) {
  const docs = docsSubcontratista('__GLOBAL__', 'global', item).slice().reverse();
  const hayRechazo = docs.some(d => d.estado === 'Rechazado');
  return `
    <div class="subcont-doctrab">
      <div class="subcont-doctrab-head" onclick="this.parentElement.classList.toggle('abierto')">
        <div class="subcont-doctrab-chevron"><svg viewBox="0 0 24 24" fill="none" style="width:14px;height:14px"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
        ${iconoEstadoDoc(docs.length > 0, hayRechazo)}
        <div class="subcont-row-body">
          <div class="subcont-row-nombre">${esc(item)}</div>
          <div class="subcont-row-fecha">${docs.length ? docs.length + (docs.length === 1 ? ' archivo' : ' archivos') : 'Pendiente'}${hayRechazo ? ' · <span style="color:#c62828;">rechazado, revisar</span>' : ''}</div>
        </div>
      </div>
      <div class="subcont-doctrab-body">
        <div class="subcont-doctrab-inner">
          ${docs.map(d => filaArchivoSubcontratista(d, empresaEnPantalla, null, true)).join('')}
          ${!esRestringido && !esViewer() ? `<label class="upload-label" style="margin-top:8px;">+ Subir archivo (puedes elegir varios)<input type="file" multiple style="display:none" onchange="onSubirDocGlobalSubcontratista(this,'${esc(item)}')"></label>` : ''}
        </div>
      </div>
    </div>`;
}
function onSeleccionarProgramaPersonalizado(sel) {
  const preview = sel.closest('.subcont-row').querySelector('.programa-preview');
  if (!sel.value) { preview.innerHTML = ''; return; }
  const p = PROGRAMAS_PERSONALIZADOS.find(x => x.archivo === sel.value);
  if (!p) { preview.innerHTML = ''; return; }
  preview.innerHTML = `
    <div class="subcont-row" style="margin-top:8px;padding:10px;background:var(--neutral-soft);border-radius:10px;border-bottom:none;">
      ${iconoEstadoDoc(true)}
      <div class="subcont-row-body">
        <div class="subcont-row-nombre">${esc(p.nombre)}</div>
        <div class="subcont-row-fecha">${esc(p.codigo)}</div>
      </div>
      <div class="subcont-row-actions">
        <a class="badge blue" href="${esc(p.archivo)}" target="_blank">${ic('documento',12)} Abrir</a>
      </div>
    </div>`;
}
function contarSubidosSubcontratista(empresa, categoria, items, periodo) {
  return items.filter(item => ultimoDocSubcontratista(docsSubcontratista(empresa, categoria, item, periodo))).length;
}
function progresoBadgeSubcontratista(subidos, total) {
  return `<span class="subcont-progress${subidos === total ? ' completo' : ''}">${subidos}/${total}</span>`;
}
// Chip de color antes del título de cada sección del detalle de
// Subcontratistas (ver renderSubcontratistaDetalleHTML) — mismo criterio
// visual que .card-icon en el resto de la app (degradé + sombra), solo que
// más chico para encajar en la cabecera de una tarjeta que ya tiene su
// propio padding.
function chipSeccionSubcontratista(icono) {
  return `<div class="subcont-section-icon">${ic(icono, 16)}</div>`;
}

// Dos módulos aparte dentro del mismo detalle de empresa, a pedido del
// cliente: "Prevención" (todo lo de siempre, sin cambios) y "Documentación
// laboral" (ver renderDocumentacionLaboralHTML) — administrativa/RRHH de la
// empresa subcontratista, no de prevención de riesgos. Una sola pestaña
// visible a la vez (ver pestanaSubcontratista) para no mezclar ambos
// checklists en una sola pantalla larguísima.
function tabsSubcontratista(empresa, esRestringido) {
  // Un contacto con Área fija ("prevencion"/"administracion" — ver
  // miAreaSubcontratista/editarAreaCorreoSubcontratista) no ve el selector
  // de pestañas en absoluto: no tiene otra pestaña a la que cambiarse, así
  // que mostrarle el selector solo invitaría a tocar algo que de todas
  // formas no la va a llevar a ningún lado. Esto solo aplica a la cuenta
  // restringida (esRestringido) — un admin viendo el detalle siempre ve
  // ambas pestañas, el Área es por contacto, no por empresa.
  if (esRestringido && miAreaSubcontratista) return '';
  return `
    <div class="subcont-tabs">
      <button type="button" class="subcont-tab${pestanaSubcontratista !== 'laboral' ? ' active' : ''}" onclick="cambiarPestanaSubcontratista('prevencion','${esc(empresa)}',${esRestringido})">Prevención</button>
      <button type="button" class="subcont-tab${pestanaSubcontratista === 'laboral' ? ' active' : ''}" onclick="cambiarPestanaSubcontratista('laboral','${esc(empresa)}',${esRestringido})">Documentación laboral</button>
    </div>`;
}
// A. Documentación de ingreso (una sola vez, sin período — ver
// LABORAL_INGRESO_CONTABILIDAD/LABORAL_INGRESO_RRHH_EMPRESA/
// LABORAL_DOCS_TRABAJADOR) + B. Documentación mensual (se repite por
// período, ver LABORAL_MENSUAL) — mismas categorías/checklist que el resto
// del módulo Subcontratistas (filaChecklistSubcontratista,
// progresoBadgeSubcontratista), solo que en categorías "laboral_..." propias
// para no mezclarse nunca con el checklist de Prevención.
function renderDocumentacionLaboralHTML(empresa, esRestringido) {
  const sub = allSubcontratistas.find(s => normalizarEmpresa(s.empresa) === normalizarEmpresa(empresa));
  const subidosContabilidad = contarSubidosSubcontratista(empresa, 'laboral_empresa', LABORAL_INGRESO_CONTABILIDAD, null);
  const subidosRrhhEmpresa = contarSubidosSubcontratista(empresa, 'laboral_empresa', LABORAL_INGRESO_RRHH_EMPRESA, null);
  const subidosMensualLaboral = contarSubidosSubcontratista(empresa, 'laboral_mensual', LABORAL_MENSUAL, mesControlSubcontratista);
  const trabajadoresEmpresa = allTrabajadores.filter(t => normalizarEmpresa(t.empresa) === normalizarEmpresa(empresa) && t.estado === 'Activo');
  return `
    <div class="subcont-recordatorio">
      ${ic('alerta',16)}
      <div>El plazo para adjuntar la Documentación mensual (sección B) es hasta el día <b>15 de cada mes</b>. Ante cualquier consulta, escribe a <b>hcaniulef@lst.cl</b>.</div>
    </div>

    <div class="subcont-section">
      <div class="subcont-section-head">
        ${chipSeccionSubcontratista('carpeta')}
        <div class="subcont-section-title">A. Documentación de ingreso — Contabilidad y administración</div>
        ${progresoBadgeSubcontratista(subidosContabilidad, LABORAL_INGRESO_CONTABILIDAD.length)}
      </div>
      ${LABORAL_INGRESO_CONTABILIDAD.map(item => filaChecklistSubcontratista(empresa, 'laboral_empresa', item, null)).join('')}
      <div class="subcont-rut-row" style="margin-top:12px;margin-bottom:0;">
        <span>Correo y teléfono de contacto (empresa o área encargada): <b>${sub && (sub.correoContacto || sub.telefonoContacto) ? `${esc(sub.correoContacto || '—')}${sub.telefonoContacto ? ' · ' + esc(sub.telefonoContacto) : ''}` : 'Sin registrar'}</b></span>
        ${!esViewer() ? `<button type="button" class="action-btn" style="width:auto;margin:0;" onclick="editarContactoLaboralSubcontratista('${escJsAttr(empresa)}')">${sub && (sub.correoContacto || sub.telefonoContacto) ? 'Editar' : 'Agregar'}</button>` : ''}
      </div>
    </div>

    <div class="subcont-section">
      <div class="subcont-section-head">
        ${chipSeccionSubcontratista('trabajadores')}
        <div class="subcont-section-title">A. Documentación de ingreso — RRHH</div>
        ${progresoBadgeSubcontratista(subidosRrhhEmpresa, LABORAL_INGRESO_RRHH_EMPRESA.length)}
      </div>
      ${LABORAL_INGRESO_RRHH_EMPRESA.map(item => filaChecklistSubcontratista(empresa, 'laboral_empresa', item, null)).join('')}
      <div class="subcont-row-nombre" style="margin-top:16px;font-size:12px;color:var(--ink-soft);text-transform:uppercase;letter-spacing:.02em;">Por trabajador</div>
      ${trabajadoresEmpresa.length
        ? trabajadoresEmpresa.map(t => bloqueDocLaboralTrabajador(empresa, t)).join('')
        : '<div class="empty-sub" style="padding:8px 0;">Sin trabajadores asociados a esta empresa todavía</div>'}
    </div>

    <div class="subcont-section">
      <div class="subcont-section-head">
        ${chipSeccionSubcontratista('inspecciones')}
        <div class="subcont-section-title">B. Documentación mensual — RRHH</div>
        ${progresoBadgeSubcontratista(subidosMensualLaboral, LABORAL_MENSUAL.length)}
      </div>
      <div class="subcont-mes-picker">
        <svg viewBox="0 0 24 24" fill="none" style="width:16px;height:16px;color:var(--ink-soft);flex-shrink:0"><path d="M4 21V8l8-5 8 5v13" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M4 11h16" stroke="currentColor" stroke-width="1.5"/></svg>
        <input type="month" value="${mesControlSubcontratista}" onchange="onCambioMesSubcontratista(this.value,'${esc(empresa)}',${esRestringido})">
      </div>
      ${LABORAL_MENSUAL.map(item => filaChecklistSubcontratista(empresa, 'laboral_mensual', item, mesControlSubcontratista)).join('')}
    </div>

    ${renderResumenRechazadosSubcontratista(empresa, esRestringido, true)}
  `;
}

function renderSubcontratistaDetalleHTML(empresa, esRestringido) {
  const tabs = tabsSubcontratista(empresa, esRestringido);
  // Solo cuando la cuenta subcontratista logueada tiene más de una empresa
  // (ver misEmpresasSubcontratista) — con una sola, nunca hay a dónde
  // volver, igual que antes de que existiera esta función.
  const volverMisEmpresas = (esRestringido && misEmpresasSubcontratista.length > 1)
    ? `<button type="button" class="action-btn" style="margin-bottom:14px;" onclick="mostrarModoSubcontratista(null)">‹ Volver a mis empresas</button>` : '';
  // Solo del lado admin/viewer/rrhh (ver descargarZipDocumentosEmpresa) — a
  // la propia cuenta subcontratista no le hace falta un ZIP de lo que ella
  // misma subió, ya lo tiene.
  const botonZip = esRestringido ? '' : `<button type="button" class="action-btn" style="margin-bottom:14px;" onclick="descargarZipDocumentosEmpresa('${escJsAttr(empresa)}')">Descargar todo (ZIP)</button>`;
  const botonFiltroPendientes = esRestringido ? '' : `<button type="button" class="action-btn${filtroPendientesSubcontratista ? ' action-btn--primary' : ''}" style="margin-bottom:14px;" onclick="toggleFiltroPendientesSubcontratista('${escJsAttr(empresa)}')">${filtroPendientesSubcontratista ? '✓ Viendo solo pendientes' : 'Ver solo pendientes'}</button>`;
  const botonCorreo = (esRestringido || esViewer()) ? '' : `<button type="button" class="action-btn" style="margin-bottom:14px;" onclick="abrirCorreoSubcontratista('${escJsAttr(empresa)}')">Enviar correo</button>`;
  if (pestanaSubcontratista === 'laboral') return volverMisEmpresas + tabs + botonZip + botonFiltroPendientes + botonCorreo + renderDocumentacionLaboralHTML(empresa, esRestringido);

  const correos = allUsuarios.filter(u => normalizarEmpresa(u.empresa) === normalizarEmpresa(empresa) && u.rol === 'subcontratista');
  const herramientas = docsSubcontratista(empresa, 'herramientas').slice().reverse();
  const gruaTorreDocs = docsSubcontratista(empresa, 'grua_torre').slice().reverse();
  const procedimientosCriticos = docsProcedimientosCriticos(empresa);
  const subidosEmpresa = contarSubidosSubcontratista(empresa, 'empresa', SUBCONT_CARPETA_EMPRESA, null);
  const subidosMensual = contarSubidosSubcontratista(empresa, 'mensual', SUBCONT_CONTROL_MENSUAL, mesControlSubcontratista);
  const trabajadoresEmpresa = allTrabajadores.filter(t => normalizarEmpresa(t.empresa) === normalizarEmpresa(empresa) && t.estado === 'Activo');

  const sub = allSubcontratistas.find(s => normalizarEmpresa(s.empresa) === normalizarEmpresa(empresa));
  return volverMisEmpresas + tabs + botonZip + botonFiltroPendientes + botonCorreo + `
    ${esRestringido ? '' : `
    <div class="subcont-rut-row">
      <span>RUT empresa: <b>${sub && sub.rut ? esc(sub.rut) : 'Sin registrar'}</b></span>
      <button type="button" class="action-btn" onclick="editarRutSubcontratista('${escJsAttr(empresa)}')">${sub && sub.rut ? 'Editar' : 'Agregar RUT'}</button>
    </div>
    <div class="subcont-rut-row">
      <span>Tipo de empresa: <b>${sub && sub.tipo === 'grua_torre' ? 'Grúa torre' : 'Normal'}</b></span>
      <select onchange="editarTipoSubcontratista('${esc(empresa)}', this.value)" style="font-size:12px;padding:5px 8px;border-radius:8px;border:1px solid var(--line);font-family:inherit;">
        <option value=""${sub && sub.tipo === 'grua_torre' ? '' : ' selected'}>Normal</option>
        <option value="grua_torre"${sub && sub.tipo === 'grua_torre' ? ' selected' : ''}>Grúa torre</option>
      </select>
    </div>`}
    <div class="subcont-recordatorio">
      ${ic('alerta',16)}
      <div>Recordatorio: el Experto en Prevención debe realizar <b>dos visitas mensuales</b> a la obra, dentro de la jornada laboral, ingresando con todos sus EPP (casco blanco con nombre y logo de su empresa, chaleco geólogo naranjo, zapatos de seguridad, antiparras de seguridad, tapón auditivo y barbiquejo). Si la empresa realiza trabajos en altura, además debe portar arnés de seguridad con doble cabo de vida.</div>
    </div>

    <div class="subcont-section">
      <div class="subcont-section-head">${chipSeccionSubcontratista('documento')}<div class="subcont-section-title">Documentos generales</div></div>
      ${filaGlobalSubcontratista('Reglamento de Subcontratista', esRestringido, empresa)}
      <div class="subcont-row" style="display:block;">
        <div class="subcont-row-nombre">Programa personalizado</div>
        <div class="form-group" style="margin:8px 0 0;">
          <select onchange="onSeleccionarProgramaPersonalizado(this)">
            <option value="">— Selecciona uno para ver —</option>
            ${PROGRAMAS_PERSONALIZADOS.map(p => `<option value="${esc(p.archivo)}">${esc(p.codigo)} — ${esc(p.nombre)}</option>`).join('')}
          </select>
        </div>
        <div class="programa-preview"></div>
      </div>
    </div>

    <div class="subcont-section">
      <div class="subcont-section-head">
        ${chipSeccionSubcontratista('carpeta')}
        <div class="subcont-section-title">Carpeta de empresa</div>
        ${progresoBadgeSubcontratista(subidosEmpresa, SUBCONT_CARPETA_EMPRESA.length)}
      </div>
      ${SUBCONT_CARPETA_EMPRESA.map(item => filaChecklistSubcontratista(empresa, 'empresa', item, null)).join('')}
    </div>

    <div class="subcont-section">
      <div class="subcont-section-head">
        ${chipSeccionSubcontratista('procedimientos')}
        <div class="subcont-section-title">Procedimientos de Trabajo Seguro — Riesgos Críticos</div>
        <span class="subcont-progress${procedimientosCriticos.length ? ' completo' : ''}">${procedimientosCriticos.length}</span>
      </div>
      ${procedimientosCriticos.length ? procedimientosCriticos.map(d => `
        <div class="subcont-proc-card" data-estado-doc="${(d.estado === 'Aprobado' || d.estado === 'Rechazado') ? 'revisado' : 'pendiente'}">
          <div class="subcont-proc-top">
            ${iconoEstadoDoc(true, d.estado === 'Rechazado', d.estado !== 'Aprobado' && d.estado !== 'Rechazado')}
            <div class="subcont-proc-info">
              <div class="subcont-proc-nombre">${esc(d.item)}</div>
              <div class="subcont-proc-fecha">Subido ${esc((d.fecha||'').split(',')[0] || d.fecha)}</div>
            </div>
            <div class="subcont-proc-estado">${badgeEstadoDocSubcontratista(d)}</div>
          </div>
          <div class="subcont-proc-actions">
            ${userRole === 'subcontratista'
              ? `<span class="badge gray">${ic('documento',12)} ${esc(d.archivo || 'Ver')}</span>`
              : `<a class="badge blue" href="${esc(d.link)}" target="_blank">${ic('documento',12)} ${esc(d.archivo || 'Ver')}</a>`}
            ${accionesRevisionDocSubcontratista(d)}
            ${botonEliminarDocSubcontratista(d, empresa)}
          </div>
          <div class="subcont-proc-motivo-wrap">${motivoRechazoHtml(d)}${notaAprobacionHtml(d)}${aprobadoPorHtml(d)}</div>
        </div>
      `).join('') : '<div class="empty-sub" style="padding:8px 0;">Sin procedimientos subidos</div>'}
      ${!esViewer() ? `
      <form onsubmit="onSubirProcedimientoCritico(event,'${esc(empresa)}')" style="margin-top:10px;">
        <div class="form-group" style="margin-bottom:8px;">
          <input name="nombre" type="text" placeholder="Nombre del procedimiento (ej. Trabajo en altura)" required style="width:100%;padding:10px;border:1.5px solid var(--line);border-radius:8px;font-family:inherit;box-sizing:border-box;">
        </div>
        <label class="upload-label">${ic('documento',14)} <span class="upload-label-text">Subir archivo (puedes elegir varios)</span><input type="file" name="archivo" multiple required style="display:none" onchange="marcarArchivoElegido(this)"></label>
        <button class="btn-add" type="submit" style="margin-top:8px;">+ Agregar procedimiento</button>
      </form>` : ''}
    </div>

    <div class="subcont-section">
      <div class="subcont-section-head">
        ${chipSeccionSubcontratista('trabajadores')}
        <div class="subcont-section-title">Documentación trabajadores</div>
      </div>
      ${(esRestringido || esAdminCompleto()) ? `<button type="button" class="action-btn" style="margin-bottom:10px;" onclick="abrirFormTrabajadorSubcontratista()">${ic('trabajadores',14)} Agregar trabajador</button>` : ''}
      <datalist id="protocolos-minsal-sugeridos">${PROTOCOLOS_MINSAL_SUGERIDOS.map(p => `<option value="${esc(p)}">`).join('')}</datalist>
      ${trabajadoresEmpresa.length
        ? trabajadoresEmpresa.map(t => bloqueDocTrabajador(empresa, t)).join('')
        : '<div class="empty-sub" style="padding:8px 0;">Sin trabajadores asociados a esta empresa todavía</div>'}
    </div>

    <div class="subcont-section">
      <div class="subcont-section-head">
        ${chipSeccionSubcontratista('inspecciones')}
        <div class="subcont-section-title">Control mensual</div>
        ${progresoBadgeSubcontratista(subidosMensual, SUBCONT_CONTROL_MENSUAL.length)}
      </div>
      <div class="subcont-mes-picker">
        <svg viewBox="0 0 24 24" fill="none" style="width:16px;height:16px;color:var(--ink-soft);flex-shrink:0"><path d="M4 21V8l8-5 8 5v13" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M4 11h16" stroke="currentColor" stroke-width="1.5"/></svg>
        <input type="month" value="${mesControlSubcontratista}" onchange="onCambioMesSubcontratista(this.value,'${esc(empresa)}',${esRestringido})">
      </div>
      ${SUBCONT_CONTROL_MENSUAL.map(item => filaChecklistSubcontratista(empresa, 'mensual', item, mesControlSubcontratista)).join('')}
    </div>

    <div class="subcont-section">
      <div class="subcont-section-head">${chipSeccionSubcontratista('obra')}<div class="subcont-section-title">Control de herramientas y extensiones eléctricas</div></div>
      ${herramientas.length ? herramientas.map(d => filaArchivoSubcontratista(d, empresa)).join('') : '<div class="empty-sub" style="padding:8px 0;">Sin archivos subidos</div>'}
      ${!esViewer() ? `<label class="upload-label" style="margin-top:10px;">+ Subir archivo (puedes elegir varios)<input type="file" multiple style="display:none" onchange="onSubirDocSubcontratista(this,'${esc(empresa)}','herramientas','','')"></label>` : ''}
    </div>

    ${sub && sub.tipo === 'grua_torre' ? `
    <div class="subcont-section">
      <div class="subcont-section-head">${chipSeccionSubcontratista('obra')}<div class="subcont-section-title">Documentación grúa torre</div></div>
      ${gruaTorreDocs.length ? gruaTorreDocs.map(d => filaArchivoSubcontratista(d, empresa)).join('') : '<div class="empty-sub" style="padding:8px 0;">Sin archivos subidos</div>'}
      ${!esViewer() ? `<label class="upload-label" style="margin-top:10px;">+ Subir archivo (puedes elegir varios)<input type="file" multiple style="display:none" onchange="onSubirDocSubcontratista(this,'${esc(empresa)}','grua_torre','','')"></label>` : ''}
    </div>` : ''}

    ${!esRestringido ? `
    <div class="subcont-section">
      <div class="subcont-section-head">${chipSeccionSubcontratista('correo')}<div class="subcont-section-title">Correos autorizados</div></div>
      ${correos.map(c => {
        // Actividad por contacto (última conexión / último documento) solo
        // para admin — a un "viewer" (solo lectura) le basta con ver qué
        // correos están autorizados, no hace falta que vea cuándo se
        // conectó cada uno.
        let actividad = '';
        if (esAdminCompleto()) {
          const ultimo = ultimoDocDeCorreoSubcontratista(empresa, c.correo);
          actividad = `<div style="font-size:12px;color:var(--ink-soft);margin-top:2px;">
            Última conexión: ${c.conexion ? esc(c.conexion) : 'nunca'}
            ${ultimo ? ` · Último subido: ${esc(ultimo.item || ultimo.categoria)} (${esc((ultimo.fecha||'').split(',')[0] || ultimo.fecha)})` : ' · Sin documentos subidos'}
          </div>`;
        }
        // Área de este contacto en concreto (ver miAreaSubcontratista) — a
        // pedido del cliente, para que dentro de una misma empresa
        // subcontratista los de Prevención no vean Documentación laboral y
        // viceversa. Vacío ("Ambas") es el valor de siempre, sin cambios.
        // "terreno" es más acotado todavía: ni Prevención ni Documentación
        // laboral completos, solo Charlas diarias/AST/Inspecciones de
        // Control mensual (ver SUBCONT_TERRENO_ITEMS/renderSubcontratistaTerrenoHTML).
        const area = `<div style="margin-top:4px;">
          ${!esViewer() ? `<select onchange="editarAreaCorreoSubcontratista('${esc(c.correo)}','${esc(empresa)}',this.value)" style="font-size:11px;padding:3px 6px;border-radius:6px;border:1px solid var(--line);font-family:inherit;color:var(--ink-soft);">
            <option value=""${!c.area ? ' selected' : ''}>Ve Prevención y Documentación laboral</option>
            <option value="prevencion"${c.area === 'prevencion' ? ' selected' : ''}>Ve solo Prevención</option>
            <option value="administracion"${c.area === 'administracion' ? ' selected' : ''}>Ve solo Documentación laboral</option>
            <option value="terreno"${c.area === 'terreno' ? ' selected' : ''}>Ve solo Charlas diarias/AST/Inspecciones</option>
          </select>` : `<span style="font-size:11px;color:var(--ink-soft);">${c.area === 'prevencion' ? 'Ve solo Prevención' : c.area === 'administracion' ? 'Ve solo Documentación laboral' : c.area === 'terreno' ? 'Ve solo Charlas diarias/AST/Inspecciones' : 'Ve Prevención y Documentación laboral'}</span>`}
        </div>`;
        return `<div class="doc-row" style="display:block;"><span>${esc(c.correo)}</span>${actividad}${area}</div>`;
      }).join('') || '<div class="empty-sub">Sin correos asignados todavía</div>'}
      ${!esViewer() ? `<form onsubmit="onAgregarCorreoSubcontratista(event,'${esc(empresa)}')" style="display:flex;gap:8px;margin-top:10px;">
        <input name="correo" type="email" placeholder="correo@empresa.com" required style="flex:1;padding:10px;border:1.5px solid var(--line);border-radius:8px;font-family:inherit;">
        <button class="btn-add" type="submit" style="width:auto;padding:10px 16px;">+ Agregar</button>
      </form>` : ''}
    </div>` : ''}

    ${renderResumenRechazadosSubcontratista(empresa, esRestringido, false)}
  `;
}

// `nombreTrabajador` es opcional: lo pasa filaChecklistSubcontratista
// cuando se usa para el checklist de un trabajador puntual (ver
// bloqueDocTrabajador) — en ese caso la subida va a la carpeta PROPIA de
// ese trabajador (Trabajadores/{nombre}/{ítem}/) en vez de la carpeta
// compartida por ítem (Subcontratistas/{empresa}/{ítem}/) que usan Carpeta
// de empresa/Control mensual/Herramientas, donde mezclaría los documentos
// de todos los trabajadores de la empresa en la misma carpeta.
// Guarda, por cada combinación empresa+categoria+item+periodo, el último
// archivo subido (nombre+tamaño+cuándo) — solo para poder avisar si alguien
// intenta subir el MISMO archivo dos veces seguidas sin darse cuenta (ej.
// doble clic, o recargar la página pensando que la subida anterior no
// funcionó y reintentar). Se guarda en localStorage (no solo en memoria) a
// propósito: JUSTO ese reintento después de recargar es el caso real que se
// reportó (una subida que tardaba, parecía "pegada", y terminaba
// reintentada 3-4 veces) — un objeto en memoria se habría perdido con la
// recarga y no lo habría detectado. No bloquea nada por sí solo, solo pide
// confirmar antes de subir un posible duplicado.
function claveArchivoItem(empresa, categoria, item, periodo) { return 'ultimoArchivoItem:' + [empresa, categoria, item || '', periodo || ''].join('|'); }
function pareceArchivoDuplicado(empresa, categoria, item, periodo, file) {
  let anterior;
  try { anterior = JSON.parse(localStorage.getItem(claveArchivoItem(empresa, categoria, item, periodo)) || 'null'); }
  catch (e) { return false; }
  return !!anterior && anterior.nombre === file.name && anterior.tamano === file.size && (Date.now() - anterior.cuando) < 2 * 60 * 1000;
}
function marcarArchivoSubidoParaItem(empresa, categoria, item, periodo, file) {
  try {
    localStorage.setItem(claveArchivoItem(empresa, categoria, item, periodo), JSON.stringify({ nombre: file.name, tamano: file.size, cuando: Date.now() }));
  } catch (e) { /* localStorage lleno o no disponible — no es crítico, solo se pierde el aviso de posible duplicado */ }
}
async function onSubirDocSubcontratista(inputEl, empresa, categoria, item, periodo, nombreTrabajador) {
  if (bloquearSiViewer()) return;
  const files = [...inputEl.files];
  if (!files.length) return;
  marcarSubiendoArchivo(inputEl, true);
  // Solo el ítem "Listado de trabajadores" (Control mensual) intenta además
  // LEER el archivo y dar de alta a los trabajadores que trae — ver
  // importarListadoTrabajadores. Se acumula el resultado de todos los
  // archivos subidos en esta tanda (normalmente es solo uno) para avisar un
  // único resumen al final en vez de un toast por archivo.
  const esListadoTrabajadores = item === ITEM_LISTADO_TRABAJADORES;
  let importCreados = 0, importOmitidos = 0, importIntentado = false, importSinLeer = false, subidos = 0;
  try {
    for (const file of files) {
      if (pareceArchivoDuplicado(empresa, categoria, item, periodo, file)
        && !confirm(`Ya subiste "${file.name}" para este ítem hace un momento. ¿Subirlo de nuevo igual?`)) continue;
      const prefix = [categoria, item, periodo].filter(Boolean).join('_').replace(/\s+/g, '-');
      // Se intenta leer sea cual sea el formato del archivo (no todas las
      // empresas subcontratistas entregan el mismo tipo) — leerFilasListado/
      // importarListadoTrabajadores se rinden solos con sinLeer:true si el
      // archivo no se puede leer de ninguna forma reconocida, sin romper la
      // subida del documento en sí.
      if (subcontratistaUsaProxy) {
        // Esta cuenta no tiene acceso directo al Sheet/Drive: el archivo se
        // manda en base64 a la Web App, que hace la subida real con sus
        // propios permisos (ver APPS_SCRIPT_WEBAPP_SUBCONTRATISTAS.js).
        const b64 = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result.split(',')[1]);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        const fecha = new Date().toLocaleDateString('es-CL').replace(/\//g, '-');
        const hora = new Date().toTimeString().slice(0,5).replace(':','');
        const extension = file.name.split('.').pop() || 'bin';
        toast('Subiendo archivo...');
        await llamarWebAppSubcontratista('subirDocumento', {
          empresa, categoria, item: item || '', periodo: periodo || '',
          subcarpeta: item || 'Herramientas',
          ...(nombreTrabajador ? { carpetaTrabajador: nombreTrabajador } : {}),
          nombreArchivo: `${prefix}_${fecha}_${hora}.${extension}`, nombreOriginal: file.name,
          mimeType: file.type || 'application/octet-stream', contenidoBase64: b64,
        });
        if (esListadoTrabajadores) {
          importIntentado = true;
          const r = await llamarWebAppSubcontratista('importarListadoTrabajadores', {
            empresa, nombreArchivo: file.name, mimeType: file.type || 'application/octet-stream', contenidoBase64: b64,
          });
          importCreados += r.creados || 0; importOmitidos += r.omitidos || 0; if (r.sinLeer) importSinLeer = true;
        }
      } else {
        const up = nombreTrabajador
          ? await uploadFileSubcontratistaTrabajadorItem(file, empresa, nombreTrabajador, item || 'Herramientas', prefix)
          : await uploadFileSubcontratista(file, empresa, prefix, item || 'Herramientas');
        await appendSheetDeterministico(CONFIG.SHEET_SUBCONTRATISTAS_DOCS, 'K', [[
          empresa, categoria, item || '', periodo || '', file.name, up.link,
          new Date().toLocaleString('es-CL'), userEmail || '', '', '', ''
        ]]);
        if (esListadoTrabajadores) {
          importIntentado = true;
          const r = await importarListadoTrabajadores(file, empresa);
          importCreados += r.creados || 0; importOmitidos += r.omitidos || 0; if (r.sinLeer) importSinLeer = true;
        }
      }
      marcarArchivoSubidoParaItem(empresa, categoria, item, periodo, file);
      subidos++;
    }
    if (!subidos) { marcarSubiendoArchivo(inputEl, false); return; }
    if (importIntentado && (importCreados || importOmitidos)) {
      toast(`Documento subido ✓ — ${importCreados} trabajador${importCreados === 1 ? '' : 'es'} agregado${importCreados === 1 ? '' : 's'}${importOmitidos ? `, ${importOmitidos} ya existía${importOmitidos === 1 ? '' : 'n'}` : ''}`, 'ok');
    } else if (importIntentado && importSinLeer) {
      // No es un error (el documento sí quedó guardado) — solo no se pudo
      // leer el Excel para dar de alta a nadie automáticamente. El motivo
      // exacto (columnas no reconocidas, archivo no es una planilla válida,
      // etc.) queda en la consola del navegador — ver importarListadoTrabajadores.
      toast('Documento subido ✓ — no se pudo leer el listado para agregar trabajadores automáticamente', 'error');
    } else {
      toast(subidos > 1 ? 'Archivos subidos ✓' : 'Documento subido ✓', 'ok');
    }
    await cargarTodo(true);
    if (miEmpresaSubcontratista) mostrarModoSubcontratista(empresa); else abrirDetalleSubcontratista(empresa);
  } catch (e) { toast(e.message, 'error'); marcarSubiendoArchivo(inputEl, false); }
}
// Procedimientos de Trabajo Seguro — riesgos críticos: a diferencia del
// resto de "Carpeta de empresa" (un ítem fijo, un solo archivo vigente
// cada uno), acá el subcontratista puede subir tantos procedimientos como
// necesite, cada uno con el nombre que él mismo le pone (ej. "Trabajo en
// altura", "Izaje de cargas") — no hay una lista fija de procedimientos
// esperados. Mismo Sheet de documentos de siempre, categoría propia
// "procedimientos_criticos" (Item = el nombre que escribió el
// subcontratista, no uno de los fijos de SUBCONT_CARPETA_EMPRESA).
function docsProcedimientosCriticos(empresa) {
  return docsSubcontratista(empresa, 'procedimientos_criticos').slice().reverse();
}
async function onSubirProcedimientoCritico(ev, empresa) {
  if (bloquearSiViewer()) return;
  ev.preventDefault();
  const f = ev.target;
  const files = [...f.archivo.files];
  const nombre = f.nombre.value.trim();
  if (!files.length || !nombre) return;
  try {
    for (const file of files) {
      const prefix = 'ProcedimientoCritico_' + nombre.replace(/\s+/g, '-');
      if (subcontratistaUsaProxy) {
        const b64 = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result.split(',')[1]);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        const fecha = new Date().toLocaleDateString('es-CL').replace(/\//g, '-');
        const hora = new Date().toTimeString().slice(0,5).replace(':','');
        const extension = file.name.split('.').pop() || 'bin';
        toast('Subiendo archivo...');
        await llamarWebAppSubcontratista('subirDocumento', {
          empresa, categoria: 'procedimientos_criticos', item: nombre, periodo: '',
          subcarpeta: 'Procedimientos de trabajo seguro riesgos críticos',
          nombreArchivo: `${prefix}_${fecha}_${hora}.${extension}`, nombreOriginal: file.name,
          mimeType: file.type || 'application/octet-stream', contenidoBase64: b64,
        });
      } else {
        const up = await uploadFileSubcontratista(file, empresa, prefix, 'Procedimientos de trabajo seguro riesgos críticos');
        await appendSheetDeterministico(CONFIG.SHEET_SUBCONTRATISTAS_DOCS, 'K', [[
          empresa, 'procedimientos_criticos', nombre, '', file.name, up.link,
          new Date().toLocaleString('es-CL'), userEmail || '', '', '', ''
        ]]);
      }
    }
    toast(files.length > 1 ? 'Procedimientos subidos ✓' : 'Procedimiento subido ✓', 'ok');
    f.reset();
    await cargarTodo(true);
    if (miEmpresaSubcontratista) mostrarModoSubcontratista(empresa); else abrirDetalleSubcontratista(empresa);
  } catch (e) { toast(e.message, 'error'); }
}
// Mismo criterio que onSubirProcedimientoCritico (nombre libre + archivo,
// sin lista fija), pero para los protocolos Minsal de UN trabajador — ver
// bloqueProtocolosMinsalTrabajador. Queda en la categoría propia
// "doctrab_<rut>_minsal" (categoriaMinsal) y, en Drive, dentro de la
// carpeta del trabajador en una subcarpeta "Protocolos Minsal"
// (Trabajadores/{nombre}/Protocolos Minsal/, mismo mecanismo que el resto
// del checklist por ítem — ver uploadFileSubcontratistaTrabajadorItem).
async function onSubirProtocoloMinsalTrabajador(ev, empresa, categoriaMinsal, nombreTrabajador) {
  if (bloquearSiViewer()) return;
  ev.preventDefault();
  const f = ev.target;
  const files = [...f.archivo.files];
  const nombre = f.nombre.value.trim();
  if (!files.length || !nombre) return;
  try {
    for (const file of files) {
      const prefix = 'ProtocoloMinsal_' + nombre.replace(/\s+/g, '-');
      if (subcontratistaUsaProxy) {
        const b64 = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result.split(',')[1]);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        const fecha = new Date().toLocaleDateString('es-CL').replace(/\//g, '-');
        const hora = new Date().toTimeString().slice(0,5).replace(':','');
        const extension = file.name.split('.').pop() || 'bin';
        toast('Subiendo archivo...');
        await llamarWebAppSubcontratista('subirDocumento', {
          empresa, categoria: categoriaMinsal, item: nombre, periodo: '',
          carpetaTrabajador: nombreTrabajador, subcarpeta: 'Protocolos Minsal',
          nombreArchivo: `${prefix}_${fecha}_${hora}.${extension}`, nombreOriginal: file.name,
          mimeType: file.type || 'application/octet-stream', contenidoBase64: b64,
        });
      } else {
        const up = await uploadFileSubcontratistaTrabajadorItem(file, empresa, nombreTrabajador, 'Protocolos Minsal', prefix);
        await appendSheetDeterministico(CONFIG.SHEET_SUBCONTRATISTAS_DOCS, 'K', [[
          empresa, categoriaMinsal, nombre, '', file.name, up.link,
          new Date().toLocaleString('es-CL'), userEmail || '', '', '', ''
        ]]);
      }
    }
    toast(files.length > 1 ? 'Protocolos subidos ✓' : 'Protocolo subido ✓', 'ok');
    f.reset();
    await cargarTodo(true);
    if (miEmpresaSubcontratista) mostrarModoSubcontratista(empresa); else abrirDetalleSubcontratista(empresa);
  } catch (e) { toast(e.message, 'error'); }
}
// Sube UN archivo de respaldo para un trabajador a la carpeta propia de ese
// trabajador dentro de la carpeta del subcontratista
// (Subcontratistas/{empresa}/Trabajadores/{nombre}/), como una fila nueva
// con Item vacío en SUBCONTRATISTAS_DOCS — bifurca según
// subcontratistaUsaProxy, igual que el resto del módulo. La usan tanto
// onSubirRespaldoTrabajador (trabajador ya existente, ver
// docsRespaldoTrabajador/bloqueDocTrabajador más arriba) como
// guardarTrabajadorSubcontratista (subida opcional al momento de crearlo).
async function subirRespaldoTrabajadorArchivo(empresa, categoria, nombreTrabajador, file) {
  const prefix = categoria.replace(/\s+/g, '-');
  if (subcontratistaUsaProxy) {
    const b64 = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    const fecha = new Date().toLocaleDateString('es-CL').replace(/\//g, '-');
    const hora = new Date().toTimeString().slice(0,5).replace(':','');
    const extension = file.name.split('.').pop() || 'bin';
    toast('Subiendo archivo...');
    await llamarWebAppSubcontratista('subirDocumento', {
      empresa, categoria, item: '', periodo: '',
      carpetaTrabajador: nombreTrabajador,
      nombreArchivo: `${prefix}_${fecha}_${hora}.${extension}`, nombreOriginal: file.name,
      mimeType: file.type || 'application/octet-stream', contenidoBase64: b64,
    });
  } else {
    const up = await uploadFileSubcontratistaTrabajador(file, empresa, nombreTrabajador, prefix);
    await appendSheetDeterministico(CONFIG.SHEET_SUBCONTRATISTAS_DOCS, 'K', [[
      empresa, categoria, '', '', file.name, up.link,
      new Date().toLocaleString('es-CL'), userEmail || '', '', '', ''
    ]]);
  }
}
// Sube uno o varios archivos de respaldo para un trabajador YA EXISTENTE —
// a diferencia de onSubirDocSubcontratista (un solo archivo, Item fijo del
// checklist), este input permite elegir varios a la vez y los sube de a
// uno con subirRespaldoTrabajadorArchivo.
async function onSubirRespaldoTrabajador(inputEl, empresa, categoria, nombreTrabajador) {
  if (bloquearSiViewer()) return;
  const files = [...inputEl.files];
  if (!files.length) return;
  marcarSubiendoArchivo(inputEl, true);
  try {
    for (const file of files) await subirRespaldoTrabajadorArchivo(empresa, categoria, nombreTrabajador, file);
    toast(files.length > 1 ? 'Archivos subidos ✓' : 'Archivo subido ✓', 'ok');
    await cargarTodo(true);
    if (miEmpresaSubcontratista) mostrarModoSubcontratista(empresa); else abrirDetalleSubcontratista(empresa);
  } catch (e) { toast(e.message, 'error'); marcarSubiendoArchivo(inputEl, false); }
}
// Obras donde ya trabaja algún trabajador de esta misma empresa — sugerencia
// para el datalist del formulario de abajo (no hay acceso a
// opcionesObrasDisponibles() completo en este modo porque cargarTodo() nunca
// carga Inspecciones/Incidentes para una cuenta subcontratista, ver arriba).
function obrasPropiasSubcontratista() {
  const empresa = miEmpresaSubcontratista || empresaSubcontratistaActual;
  return [...new Set(allTrabajadores.filter(t => normalizarEmpresa(t.empresa) === normalizarEmpresa(empresa)).map(t => t.obra).filter(Boolean))];
}
function abrirFormTrabajadorSubcontratista() {
  const f = document.getElementById('form-trabajador-subcont');
  f.reset();
  document.getElementById('lista-obras-trabajador-subcont').innerHTML =
    obrasPropiasSubcontratista().map(o => `<option value="${esc(o)}"></option>`).join('');
  openPanel('panel-form-trabajador-subcont');
}
// Agregar trabajador desde la vista restringida de Subcontratista O desde el
// panel de admin/superadmin viendo el detalle de una empresa (ver el botón
// "Agregar trabajador" en renderSubcontratistaDetalleHTML, visible con
// esRestringido o esAdminCompleto()) — a diferencia de guardarTrabajador (el
// formulario completo del módulo Trabajadores), acá la Empresa queda fija
// (nunca viene de un campo editable): la de la cuenta logueada si es
// subcontratista, o la que el admin tiene abierta (empresaSubcontratistaActual)
// si no. La escritura bifurca igual que onSubirDocSubcontratista: si la
// cuenta no tiene acceso directo al Sheet/Drive, pasa por la Web App (ver
// APPS_SCRIPT_WEBAPP_SUBCONTRATISTAS.js → agregarTrabajador); si lo tiene
// (siempre el caso de admin/superadmin), usa las mismas funciones genéricas
// de escritura. Los campos que no pide este formulario (Contrato, Examen de
// Altura, datos personales, etc.) quedan vacíos — se pueden completar
// después desde la ficha del trabajador en el módulo Trabajadores, igual
// que con cualquier alta inicial.
async function guardarTrabajadorSubcontratista(ev) {
  ev.preventDefault();
  const f = ev.target;
  const empresa = miEmpresaSubcontratista || empresaSubcontratistaActual;
  if (!empresa) return;
  try {
    const fotoFile = f.foto.files[0];
    if (subcontratistaUsaProxy) {
      let fotoNombreArchivo = '', fotoMimeType = '', fotoBase64 = '';
      if (fotoFile) {
        fotoBase64 = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result.split(',')[1]);
          reader.onerror = reject;
          reader.readAsDataURL(fotoFile);
        });
        fotoMimeType = fotoFile.type || 'application/octet-stream';
        fotoNombreArchivo = 'foto_' + Date.now() + '.' + (fotoFile.name.split('.').pop() || 'jpg');
      }
      // OJO: la clave va como "correoTrabajador", NUNCA "correo" — ver el
      // mismo comentario en editarContactoLaboralSubcontratista. Este era
      // justo el bug real: con la clave "correo" acá, el correo PERSONAL
      // del trabajador recién creado pisaba al correo de la cuenta
      // subcontratista logueada en el body que recibe el servidor, así que
      // verificarPertenece terminaba buscando ESE correo (nunca registrado
      // como subcontratista) en vez del de la cuenta real — por eso tiraba
      // "Esta cuenta no tiene acceso a esa empresa" aunque la cuenta sí
      // tuviera acceso.
      await llamarWebAppSubcontratista('agregarTrabajador', {
        empresa, nombre: f.nombre.value, rut: f.rut.value, cargo: f.cargo.value,
        obra: f.obra.value, fechaIngreso: f.fechaIngreso.value, correoTrabajador: f.correo.value,
        sinCorreo: f.sinCorreo.checked,
        fotoNombreArchivo, fotoMimeType, fotoBase64,
      });
    } else {
      let fotoLink = '';
      if (fotoFile) {
        const up = await uploadFileTrabajador(fotoFile, f.nombre.value, 'foto');
        fotoLink = up.link;
      }
      const n = allTrabajadores.length + 1;
      await appendSheet(`'${CONFIG.SHEET_TRABAJADORES}'!A:AF`, [[
        n, f.nombre.value, f.rut.value, f.cargo.value, empresa,
        f.fechaIngreso.value, 'Activo', fotoLink, new Date().toLocaleString('es-CL'),
        f.obra.value, '', '', '', '', '', '',
        '', '', '', '', '', '', '', '', '', '',
        f.correo.value, '', '',
        f.sinCorreo.checked ? 'Sí' : '', '', ''
      ]]);
    }
    const archivosRespaldo = [...f.respaldo.files];
    if (archivosRespaldo.length) {
      const categoria = categoriaDocTrabajador({ rut: f.rut.value, nombre: f.nombre.value });
      for (const file of archivosRespaldo) await subirRespaldoTrabajadorArchivo(empresa, categoria, f.nombre.value, file);
    }
    toast('Trabajador agregado ✓', 'ok');
    closePanel('panel-form-trabajador-subcont');
    await cargarTodo(true);
    refrescarDetalleSubcontratista(empresa);
  } catch (e) { toast(e.message, 'error'); }
}
async function onSubirDocGlobalSubcontratista(inputEl, item) {
  if (bloquearSiViewer()) return;
  const files = [...inputEl.files];
  if (!files.length) return;
  marcarSubiendoArchivo(inputEl, true);
  try {
    for (const file of files) {
      const up = await uploadFileSubcontratista(file, '__GLOBAL__', item.replace(/\s+/g, '-'), item);
      await appendSheetDeterministico(CONFIG.SHEET_SUBCONTRATISTAS_DOCS, 'K', [[
        '__GLOBAL__', 'global', item, '', file.name, up.link,
        new Date().toLocaleString('es-CL'), userEmail || '', '', '', ''
      ]]);
    }
    toast(files.length > 1 ? 'Documentos actualizados ✓' : 'Documento actualizado ✓', 'ok');
    await cargarTodo(true);
    if (empresaSubcontratistaActual) abrirDetalleSubcontratista(empresaSubcontratistaActual);
  } catch (e) { toast(e.message, 'error'); marcarSubiendoArchivo(inputEl, false); }
}
// Borra un documento subido en Subcontratistas — solo lo puede usar quien
// pueda revisar ESE documento (ver puedeRevisarDocSubcontratista, mismo
// criterio de dominio que aprobar/rechazar). Un admin/superadmin siempre
// tiene acceso directo al Sheet; una cuenta rrhh sin ese acceso pasa por
// la Web App (ver eliminarDocumentoRrhh en
// APPS_SCRIPT_WEBAPP_SUBCONTRATISTAS.js), que de paso mueve el archivo a
// la papelera de Drive del lado del servidor.
async function onEliminarDocSubcontratista(fila, empresa) {
  const doc = allSubDocs.find(d => d.fila === fila);
  if (!puedeRevisarDocSubcontratista(doc)) { toast('No tienes permiso para eliminar este documento', 'error'); return; }
  if (!confirm('¿Eliminar este documento? No se puede deshacer.')) return;
  try {
    if (subcontratistaUsaProxy) {
      await llamarWebAppSubcontratista('eliminarDocumentoRrhh', { fila });
    } else {
      await eliminarFilaSheet(CONFIG.SHEET_SUBCONTRATISTAS_DOCS, fila);
      // Best-effort: si por lo que sea no se puede mover a la papelera de
      // Drive (permiso, archivo ya borrado a mano, etc.) no importa — lo que
      // de verdad saca el documento de la app es la fila del Sheet, ya
      // borrada arriba.
      if (doc && doc.link) trashArchivoDrive(doc.link).catch(() => {});
    }
    toast('Documento eliminado ✓', 'ok');
    await cargarTodo(true);
    refrescarDetalleSubcontratista(empresa);
  } catch (e) { toast(e.message, 'error'); }
}
function onCambioMesSubcontratista(valor, empresa, esRestringido) {
  mesControlSubcontratista = valor;
  refrescarDetalleSubcontratista(empresa);
}
// Le avisa por correo a un contacto recién agregado que ya tiene acceso —
// best-effort: si falla (o no hay Web App configurada) no bloquea el alta,
// el contacto ya quedó guardado igual. Ver notificarContacto en
// APPS_SCRIPT_WEBAPP_SUBCONTRATISTAS.js.
async function notificarNuevoContacto(correo, empresa) {
  if (!CONFIG.SUBCONTRATISTAS_WEBAPP_URL) return;
  try { await llamarWebAppSubcontratista('notificarContacto', { correoDestino: correo, empresa }); }
  catch (e) { console.warn('No se pudo notificar a ' + correo, e); }
}
async function onAgregarCorreoSubcontratista(ev, empresa) {
  if (bloquearSiViewer()) return;
  ev.preventDefault();
  const correo = ev.target.correo.value.trim().toLowerCase();
  // Un mismo correo SÍ puede estar autorizado como "subcontratista" en más
  // de una empresa (ver misEmpresasSubcontratista) — a pedido del cliente,
  // porque a veces una misma persona de contacto trabaja para dos. Lo que
  // sigue bloqueado: agregarlo otra vez a ESTA MISMA empresa (ya está), o
  // un correo que ya es una cuenta interna (admin/viewer/rrhh/superadmin) —
  // ese rol no se mezcla con "subcontratista".
  if (allUsuarios.some(u => u.correo === correo && normalizarEmpresa(u.empresa) === normalizarEmpresa(empresa) && u.rol === 'subcontratista')) {
    toast('Ese correo ya está autorizado para esta empresa', 'error'); return;
  }
  if (allUsuarios.some(u => u.correo === correo && u.rol !== 'subcontratista')) {
    toast('Ese correo ya está registrado como cuenta interna (admin/viewer/RRHH)', 'error'); return;
  }
  try {
    await appendSheetDeterministico(CONFIG.SHEET_USUARIOS, 'D', [[correo, 'subcontratista', '', empresa]]);
    notificarNuevoContacto(correo, empresa);
    toast('Correo agregado ✓', 'ok');
    await cargarTodo(true);
    abrirDetalleSubcontratista(empresa);
  } catch (e) { toast(e.message, 'error'); }
}
// Área de un contacto subcontratista en concreto (columna F de USUARIOS) —
// "" ve Prevención y Documentación laboral (de siempre), "prevencion"/
// "administracion" lo deja fijo a esa única pestaña, "terreno" lo deja fijo
// a solo Charlas diarias/AST/Inspecciones (ver
// miAreaSubcontratista/tabsSubcontratista/mostrarModoSubcontratista/
// renderSubcontratistaTerrenoHTML). Admin-only, como el resto de la gestión
// de "Correos autorizados".
async function editarAreaCorreoSubcontratista(correo, empresa, area) {
  if (bloquearSiViewer()) return;
  // Hay que filtrar también por empresa, no solo por correo: desde que un
  // mismo correo puede estar autorizado en más de una (ver
  // misEmpresasSubcontratista), tomar solo el primer allUsuarios.find por
  // correo podría editar el Área de la fila de OTRA empresa por error.
  const u = allUsuarios.find(x => x.correo === correo && normalizarEmpresa(x.empresa) === normalizarEmpresa(empresa) && x.rol === 'subcontratista');
  if (!u) return;
  try {
    await actualizarRangoSheet(`'${CONFIG.SHEET_USUARIOS}'!F${u.fila}`, [[area]]);
    toast('Área actualizada ✓', 'ok');
    await cargarTodo(true);
    abrirDetalleSubcontratista(empresa);
  } catch (e) { toast(e.message, 'error'); }
}

// ============================================================
// MÓDULO: ENTREGA DE EPP (con firma)
// ============================================================
// Un nombre guardado "pertenece" al catálogo si es exactamente un ítem
// base, o si viene compuesto con su tipo/talla (ver nombreCompletoEpp) —
// en ese caso NO se agrega como fila histórica aparte, porque ya está
// cubierto por el ítem base + su selector de tipo/talla.
function perteneceACatalogoEpp(nombre) {
  return EPP_ITEMS.some(it => nombre === it.nombre || nombre.startsWith(it.nombre + ' - ') || nombre.startsWith(it.nombre + ' N°') || nombre.startsWith(it.nombre + ' Talla '));
}
function opcionesEppDisponibles() {
  // Catálogo base (con sus tipos/talla) + cualquier ítem escrito en "+
  // Escribir otro tipo de EPP" que no esté ya cubierto por el catálogo
  // (se detecta automáticamente porque ya quedó guardado en entregas
  // previas) — esos quedan como checkbox simple, sin tipo/talla propios.
  const historicos = [...new Set(allEpp.flatMap(e => itemsDeFilaEpp(e).map(x => x.item)).filter(Boolean))]
    .filter(nombre => !perteneceACatalogoEpp(nombre));
  historicos.sort((a, b) => a.localeCompare(b, 'es'));
  return [...EPP_ITEMS, ...historicos.map(nombre => ({ nombre }))];
}

function renderEpp() {
  // EPP no tiene su propia columna Obra — se filtra por la Obra del
  // trabajador al que se le entregó (buscado por nombre, igual que el resto
  // de la app cruza Trabajadores por nombre en vez de un ID).
  const obraSel = obraFiltroActivo();
  const eppObra = obraSel
    ? allEpp.filter(e => { const t = allTrabajadores.find(x => x.nombre === e.trabajador); return t && t.obra === obraSel; })
    : allEpp;
  // Cada fila ya es una entrega completa (todos sus ítems juntos); se
  // mantiene el agrupado por fecha+trabajador+firma solo por compatibilidad
  // con filas antiguas, de antes de combinar los ítems en una sola fila.
  const grupos = {};
  const orden = [];
  eppObra.forEach(e => {
    const key = e.fecha + '|' + e.trabajador + '|' + e.firma;
    if (!grupos[key]) { grupos[key] = { fecha: e.fecha, trabajador: e.trabajador, firma: e.firma, documento: e.documento, fotos: e.fotos, items: [] }; orden.push(key); }
    grupos[key].items.push(...itemsDeFilaEpp(e).map(x => `${x.item} (${x.cantidad})`));
  });
  const items = orden.map(k => grupos[k]).reverse();
  const enCurso = documentosEnCursoAgrupados('epp');
  const htmlEnCurso = enCurso.map(g => tarjetaDocumentoEnCursoHTML(g, 'epp', 'modulo-icon--mov')).join('');
  if (eppObra.length === 0 && enCurso.length === 0) { setListHTML('epp', emptyState('Sin entregas registradas', '')); return; }
  setListHTML('epp', htmlEnCurso + items.map(g => `
    <div class="card card--default">
      <div class="card-icon modulo-icon--mov">${ic('epp',18)}</div>
      <div class="card-body">
        <div class="card-title">${esc(g.trabajador)}</div>
        <div class="card-sub">${esc(g.fecha)}</div>
        <div class="card-sub">${esc(g.items.join(' · '))}</div>
        <div class="badge-row">
          ${g.documento ? `<a href="${esc(g.documento)}" target="_blank" class="badge blue">${ic('documento',12)} Ver documento</a>` : '<span class="badge gray">Sin documento</span>'}
          ${(g.fotos || '').split(';').map(l => l.trim()).filter(Boolean).map((link, i) =>
            `<a href="${esc(link)}" target="_blank" class="badge blue">${ic('camara',12)} Foto ${i + 1}</a>`).join('')}
        </div>
      </div>
    </div>`).join(''));
}

let firmaCtx = null, firmaActiva = false;

function renderChecklistEpp() {
  document.getElementById('checklist-epp').innerHTML = opcionesEppDisponibles().map(item => `
    <div class="chk-row" data-item="${esc(item.nombre)}" ${item.tallaLabel ? `data-talla-label="${esc(item.tallaLabel)}"` : ''}>
      <label class="chk-row-label">
        <span class="chk-row-checkbox-wrap">
          <input type="checkbox" class="chk-row-input" onchange="onToggleEppItem(this)">
          <span class="chk-row-checkbox"></span>
        </span>
        <span>${esc(item.nombre)}</span>
      </label>
      <input type="number" class="epp-item-qty hidden" min="1" value="1">
      ${item.tipos || item.talla ? `
      <div class="epp-item-variantes hidden">
        ${item.tipos ? `<select class="epp-item-tipo">
          <option value="">${esc(item.tipoLabel || 'Tipo')}...</option>
          ${item.tipos.map(t => `<option value="${esc(t)}">${esc(t)}</option>`).join('')}
        </select>` : ''}
        ${item.talla ? `<input class="epp-item-talla" placeholder="${esc(item.tallaLabel || 'Talla')}">` : ''}
      </div>` : ''}
    </div>`).join('');
}
function onToggleEppItem(chk) {
  const row = chk.closest('.chk-row');
  row.querySelector('.epp-item-qty').classList.toggle('hidden', !chk.checked);
  const variantes = row.querySelector('.epp-item-variantes');
  if (variantes) variantes.classList.toggle('hidden', !chk.checked);
}
function onCambioEppOtro() {
  const nombre = document.getElementById('input-epp-otro').value.trim();
  document.getElementById('grupo-epp-otro-qty').classList.toggle('hidden', !nombre);
}
// Compone el nombre final del ítem con su tipo/talla elegidos (ej. "Casco
// de seguridad - Amarillo", "Calzado de seguridad - Zapatos básicos N°42")
// — así queda todo en un solo string, igual que el resto de la app guarda
// los ítems de EPP (sin necesitar columnas nuevas en el Sheet).
function nombreCompletoEpp(row) {
  let nombre = row.dataset.item;
  const tipoSel = row.querySelector('.epp-item-tipo');
  if (tipoSel && tipoSel.value) nombre += ' - ' + tipoSel.value;
  const tallaInput = row.querySelector('.epp-item-talla');
  if (tallaInput && tallaInput.value.trim()) {
    const label = row.dataset.tallaLabel || 'Talla';
    nombre += label === 'N°' ? ` N°${tallaInput.value.trim()}` : ` ${label} ${tallaInput.value.trim()}`;
  }
  return nombre;
}
function recolectarItemsEpp() {
  const items = [];
  document.querySelectorAll('#checklist-epp .chk-row').forEach(row => {
    const chk = row.querySelector('.chk-row-input');
    if (chk.checked) {
      const cantidad = parseInt(row.querySelector('.epp-item-qty').value, 10) || 1;
      items.push({ item: nombreCompletoEpp(row), cantidad });
    }
  });
  const otroNombre = document.getElementById('input-epp-otro').value.trim();
  if (otroNombre) {
    const cantidad = parseInt(document.getElementById('input-epp-otro-cantidad').value, 10) || 1;
    items.push({ item: otroNombre, cantidad });
  }
  return items;
}

// Fotos tomadas "en el momento" de una entrega de EPP (ej. antes/después de
// entregar) — un array en memoria de { file, url } mientras se arma el
// formulario; recién se suben a Drive al guardar (ver guardarEpp), porque
// datosParaFinalizar se guarda como JSON en localStorage y un File/Blob no
// sobrevive ese JSON.stringify.
let fotosEppSeleccionadas = [];
function onFotoEppElegida(inputEl) {
  const file = inputEl.files[0];
  inputEl.value = ''; // permite volver a tocar "Tomar foto" para la siguiente
  if (!file) return;
  fotosEppSeleccionadas.push({ file, url: URL.createObjectURL(file) });
  renderFotosEppGrid();
}
function quitarFotoEpp(i) {
  const [removida] = fotosEppSeleccionadas.splice(i, 1);
  if (removida) URL.revokeObjectURL(removida.url);
  renderFotosEppGrid();
}
function renderFotosEppGrid() {
  const el = document.getElementById('fotos-epp-grid');
  if (!el) return;
  el.innerHTML = fotosEppSeleccionadas.map((foto, i) => `
    <div class="foto-epp-thumb">
      <img src="${foto.url}" alt="Foto ${i + 1}">
      <button type="button" class="foto-epp-del" onclick="quitarFotoEpp(${i})">✕</button>
    </div>`).join('');
}

// prefillItem/prefillTrabajador: usados por la sugerencia de "reponer EPP" al cerrar un incidente
function abrirFormEpp(prefillItem, prefillTrabajador) {
  const f = document.getElementById('form-epp');
  f.reset();
  fotosEppSeleccionadas.forEach(foto => URL.revokeObjectURL(foto.url));
  fotosEppSeleccionadas = [];
  renderFotosEppGrid();
  f.fecha.value = hoyISO();
  document.getElementById('sel-trabajador-epp').innerHTML =
    '<option value="">— Selecciona un trabajador —</option>' + selectTrabajadoresOptions();
  const trab = prefillTrabajador && allTrabajadores.find(x => x.nombre === prefillTrabajador);
  if (trab) f.trabajador.value = `${trab.nombre}|${trab.rut}`;

  renderChecklistEpp();
  document.getElementById('input-epp-otro').value = '';
  document.getElementById('grupo-epp-otro-qty').classList.add('hidden');
  if (prefillItem) {
    const row = document.querySelector(`#checklist-epp .chk-row[data-item="${CSS.escape(prefillItem)}"]`);
    if (row) {
      const chk = row.querySelector('.chk-row-input');
      chk.checked = true;
      onToggleEppItem(chk);
    } else {
      document.getElementById('input-epp-otro').value = prefillItem;
      document.getElementById('grupo-epp-otro-qty').classList.remove('hidden');
    }
  }
  openPanel('panel-form-epp');
}
// canvasId: distintos paneles con firma (EPP, relator de charla, asistente de
// charla) tienen su propio <canvas> — solo uno está visible a la vez, así que
// basta con recordar cuál es el activo en firmaCanvasId.
let firmaCanvasId = 'firma-canvas';
// Nota: start/move/end usan `ctx`/`activa` locales a cada canvas (no las
// globales firmaCtx/firmaActiva) para que varios pads de firma puedan
// coexistir a la vez en un mismo panel (ej. las 3 firmas de jefatura del
// HCR) sin pisarse el contexto de dibujo entre sí.
function initFirmaPad(canvasId) {
  const id = canvasId || 'firma-canvas';
  firmaCanvasId = id;
  const canvas = document.getElementById(id);
  if (!canvas) return;
  // El canvas puede llegar acá todavía sin layout (ej. justo después de
  // reemplazar el HTML del panel, con varias firmas inicializándose casi
  // en paralelo) — con ancho 0 quedaría un canvas inválido (getImageData
  // revienta al firmar). Si pasa, se reintenta en el próximo frame en vez
  // de dejarlo así.
  if (canvas.clientWidth === 0) { requestAnimationFrame(() => initFirmaPad(id)); return; }
  canvas.width = canvas.clientWidth; canvas.height = 180;
  const ctx = canvas.getContext('2d');
  firmaCtx = ctx;
  // Azul tinta de lápiz Bic — se pidió explícitamente que TODAS las firmas
  // de la app (Charla, Investigación, HCR, EPP) se vean con este color,
  // no negro/gris. Como initFirmaPad es el único lugar que inicializa
  // cualquier canvas de firma, cambiar acá alcanza para todas. Trazo un
  // poco más grueso que antes (2.2 → 3), también a pedido explícito.
  ctx.strokeStyle = '#1a2f6b'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  let activa = false;
  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    const p = e.touches ? e.touches[0] : e;
    return { x: p.clientX - r.left, y: p.clientY - r.top };
  };
  const start = (e) => { e.preventDefault(); activa = true; const p = pos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); };
  const move = (e) => { if (!activa) return; e.preventDefault(); const p = pos(e); ctx.lineTo(p.x, p.y); ctx.stroke(); };
  const end = () => { activa = false; };
  canvas.onmousedown = start; canvas.onmousemove = move; canvas.onmouseup = end; canvas.onmouseleave = end;
  canvas.ontouchstart = start; canvas.ontouchmove = move; canvas.ontouchend = end;
}
function limpiarFirmaId(canvasId) {
  const canvas = document.getElementById(canvasId);
  canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
}
function limpiarFirma() { limpiarFirmaId(firmaCanvasId); }
function firmaEstaVacia(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas || canvas.width === 0 || canvas.height === 0) return true;
  const ctx = canvas.getContext('2d');
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  for (let i = 3; i < data.length; i += 4) if (data[i] !== 0) return false;
  return true;
}
// El canvas de firma es grande (para poder firmar cómodo con el dedo),
// pero el trazo real ocupa solo una parte chica de ese espacio — al
// insertarla en el PDF, pdf-lib escala la imagen COMPLETA (con todo el
// margen vacío alrededor) al tamaño del casillero, así que la firma se
// veía diminuta aunque el casillero fuera chico. Esto recorta el canvas al
// rectángulo real donde hay trazo (con un margen chico alrededor), para
// que al escalar al mismo casillero de siempre la firma se vea bastante
// más grande y notoria — sin agrandar el casillero ni arriesgar que se
// meta encima de las etiquetas vecinas.
function recortarFirma(canvas) {
  const { width, height } = canvas;
  const ctx = canvas.getContext('2d');
  const data = ctx.getImageData(0, 0, width, height).data;
  let minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 0) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return canvas; // canvas vacío, nada que recortar
  const pad = 6;
  minX = Math.max(0, minX - pad); minY = Math.max(0, minY - pad);
  maxX = Math.min(width - 1, maxX + pad); maxY = Math.min(height - 1, maxY + pad);
  const w = maxX - minX + 1, h = maxY - minY + 1;
  const recortado = document.createElement('canvas');
  recortado.width = w; recortado.height = h;
  recortado.getContext('2d').drawImage(canvas, minX, minY, w, h, 0, 0, w, h);
  return recortado;
}
function firmaCanvasADataURL(canvasId) {
  return recortarFirma(document.getElementById(canvasId)).toDataURL('image/png');
}
// El archivo de la firma de EPP se sube solo (no va dentro de un PDF con
// más contexto alrededor, a diferencia de las firmas de Charla/HCR/
// Investigación) — así que se le agrega nombre, RUT, fecha y hora debajo
// del trazo, para que el archivo sea auto-explicativo y quede más
// robusto como respaldo si se abre suelto, sin tener que cruzarlo con el
// Sheet para saber cuándo y de quién es.
function firmaConIdentificacion(canvasOriginal, nombre, rut, fecha, hora) {
  const franjaTexto = 40;
  const c = document.createElement('canvas');
  c.width = canvasOriginal.width;
  c.height = canvasOriginal.height + franjaTexto;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(canvasOriginal, 0, 0);
  ctx.fillStyle = '#000';
  ctx.font = '13px Arial, sans-serif';
  ctx.fillText(`${nombre}${rut ? ' — RUT ' + rut : ''}`, 8, canvasOriginal.height + 18);
  const fechaHora = [fecha ? ddmmyyyy(fecha) : '', hora].filter(Boolean).join(' — ');
  if (fechaHora) {
    ctx.font = '11px Arial, sans-serif';
    ctx.fillStyle = '#555';
    ctx.fillText(fechaHora, 8, canvasOriginal.height + 34);
  }
  return c;
}
// El trabajador ya no firma ahí mismo en el formulario: se crea la entrega
// "en curso" (un solo trabajador pendiente, mismo mecanismo genérico que
// Charlas/HCR) y firma después desde su celular con su RUT, o desde este
// dispositivo con "Firmar aquí" si no tiene cómo — ver finalizarEpp más
// abajo, que hace lo que antes hacía guardarEpp después de la firma.
async function guardarEpp(ev) {
  if (bloquearSiViewer()) return;
  ev.preventDefault();
  const f = ev.target;
  try {
    if (!f.trabajador.value) { toast('Selecciona un trabajador', 'error'); return; }
    const itemsEpp = recolectarItemsEpp();
    if (itemsEpp.length === 0) { toast('Marca al menos un ítem a entregar', 'error'); return; }

    const trabNombre = f.trabajador.value.split('|')[0];
    const trabRut = f.trabajador.value.split('|')[1] || '';
    const trab = allTrabajadores.find(t => t.nombre === trabNombre);
    const ahora = new Date();
    const fechaRegistro = ahora.toLocaleString('es-CL');
    const horaRegistro = ahora.toTimeString().slice(0, 5);
    const responsable = userEmail || f.responsable.value;
    const itemsTexto = itemsEpp.map(it => `${it.item} (${it.cantidad})`).join('; ');

    // Las fotos se suben ahora (no en finalizarEpp) porque el trabajador
    // puede firmar minutos/horas después desde su propio celular — mejor no
    // tener el File en memoria esperando todo ese rato. Solo el link de
    // Drive (texto) viaja en datosParaFinalizar.
    const fotosLinks = [];
    for (let i = 0; i < fotosEppSeleccionadas.length; i++) {
      const up = await uploadFileTrabajadorEnModulo(fotosEppSeleccionadas[i].file, 'Entrega de EPP', trabNombre, 'foto_epp_' + (i + 1));
      fotosLinks.push(up.link);
    }
    const fotosTexto = fotosLinks.join('; ');
    fotosEppSeleccionadas.forEach(foto => URL.revokeObjectURL(foto.url));
    fotosEppSeleccionadas = [];
    renderFotosEppGrid();

    closePanel('panel-form-epp');
    const idDocumento = await crearDocumentoEnCurso('epp', {
      obra: trab ? trab.obra : '', fecha: f.fecha.value, titulo: itemsTexto,
      responsable, asistentes: [{ nombre: trabNombre, rut: trabRut }],
      datosParaFinalizar: {
        obra: trab ? trab.obra : '', fecha: f.fecha.value, trabNombre, trabRut,
        cargo: trab ? trab.cargo : '', itemsEpp, responsable, fechaRegistro, horaRegistro, fotos: fotosTexto,
      },
    });
    toast('Entrega creada — esperando firma ✓', 'ok');
    await cargarTodo(true);
    documentoEnCursoAbiertoId = idDocumento;
    renderProgresoDocumento();
    setTimeout(() => openPanel('panel-documento-en-curso'), 260);
  } catch (e) { toast(e.message, 'error'); }
}
function cargarImagenDesdeDataUrl(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = dataUrl;
  });
}
FINALIZADORES_DOCUMENTO_PENDIENTE.epp = async function (meta, filas) {
  await finalizarEpp({ ...meta, firma: filas[0].firma, fechaFirma: filas[0].fechaFirma });
};
function blobABase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}
// Hash SHA-256 del PDF ya firmado, calculado en el navegador (Web Crypto —
// requiere contexto seguro: HTTPS o localhost, ambos cubiertos en
// producción y en desarrollo). Es un control de integridad interno (si
// alguien reemplaza el archivo en Drive después, el hash guardado ya no
// coincide) — OJO: esto NO es Firma Electrónica Avanzada (Ley 19.799), no
// reemplaza una FEA acreditada si en algún momento se necesita para
// contratos/finiquitos.
async function calcularHashSHA256(blob) {
  const buffer = await blob.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  return [...new Uint8Array(hashBuffer)].map(b => b.toString(16).padStart(2, '0')).join('');
}
// Nunca bloquea el flujo principal si falla — mismo criterio que el envío
// automático de comprobante.
async function registrarIntegridadDocumento(tipo, titulo, link, blob) {
  if (!blob || !link) return;
  try {
    const hash = await calcularHashSHA256(blob);
    await appendSheet(`'${CONFIG.SHEET_INTEGRIDAD_DOCUMENTOS}'!A:E`, [[
      new Date().toLocaleString('es-CL'), tipo, titulo, link, hash
    ]]);
  } catch (e) { console.error('No se pudo registrar el hash de integridad:', e); }
}
// Correo + consentimiento del trabajador, leídos AHORA MISMO del Sheet (no
// de allTrabajadores, que puede estar desactualizado: el consentimiento
// típicamente lo da el propio trabajador desde su celular, por RUT, en
// una sesión de navegador aparte de la del admin/supervisor que firma el
// documento — ese dato nuevo nunca llega al allTrabajadores ya cargado en
// la pantalla del admin hasta el próximo refresh completo).
async function datosFirmaVigentes(rut) {
  try {
    const resp = await llamarWebAppSubcontratista('verificarTrabajadorPorRut', { rut });
    if (!resp.encontrado) return null;
    return { nombre: resp.nombre || '', correo: resp.correo || '', sinCorreo: !!resp.sinCorreo, consentimiento: !!resp.consentimiento, tienePin: !!resp.tienePin };
  } catch (e) {
    console.error('No se pudo consultar correo/consentimiento vigente para ' + rut + ':', e);
    return null;
  }
}
// Envía el mismo PDF ya firmado a cada firmante que declaró correo Y dio
// su consentimiento — usado por Charlas y HCR (varios firmantes por
// documento; EPP tiene su propio envío porque ahí el firmante es uno
// solo). Nunca interrumpe el flujo si algo falla: cada envío va en su
// propio try/catch, así una casilla con problemas no bloquea al resto.
async function enviarComprobantesAFirmantes(asistentes, pdfBlob, nombreArchivoBase, asunto, cuerpoPlantilla) {
  if (!pdfBlob || !asistentes || !asistentes.length) return;
  try {
    const pdfBase64 = await blobABase64(pdfBlob);
    for (const a of asistentes) {
      try {
        const datos = await datosFirmaVigentes(a.rut);
        if (!datos || !datos.correo || !datos.consentimiento) continue;
        // a.nombre no siempre viene (ej. jefatura de HCR, que solo se
        // identifica por RUT) — en ese caso se usa el nombre de su ficha.
        const nombre = a.nombre || datos.nombre || '';
        await llamarWebAppSubcontratista('enviarComprobante', {
          correoTrabajador: datos.correo,
          nombreArchivo: `${nombreArchivoBase}_${nombre.replace(/\s+/g, '_')}.pdf`,
          pdfBase64,
          asunto,
          cuerpo: cuerpoPlantilla.replace('{{nombre}}', nombre),
        });
      } catch (e) { console.error('No se pudo enviar el comprobante a ' + (a.nombre || a.rut) + ':', e); }
    }
  } catch (e) { console.error('No se pudo preparar el comprobante para enviar:', e); }
}
async function finalizarEpp(datos) {
  try {
    toast('Generando documento...');
    const { obra, fecha, trabNombre, trabRut, cargo, itemsEpp, responsable, fechaRegistro, horaRegistro, firma, fotos } = datos;

    // La "firma suelta" (imagen aparte, de siempre) solo tiene sentido si
    // hubo un dibujo real — si el trabajador firmó con PIN no hay imagen
    // que recortar/guardar, la evidencia de esa firma queda en el sello de
    // texto del documento completo y en el registro de DOCUMENTOS_PENDIENTES.
    let firmaLink = '';
    if (firma && firma !== 'PIN') {
      const imgFirma = await cargarImagenDesdeDataUrl(firma);
      const canvasFirma = firmaConIdentificacion(imgFirma, trabNombre, trabRut, fecha, horaRegistro);
      const blob = await new Promise(res => canvasFirma.toBlob(res, 'image/png'));
      if (blob) {
        const up = await uploadFileTrabajadorEnModulo(blob, 'Entrega de EPP', trabNombre, 'firma', 'png');
        firmaLink = up.link;
      }
    }

    // Además de la firma suelta (de siempre), se genera el documento
    // "Entrega de EPP" completo (formato del cliente) con el detalle de
    // esta entrega y se guarda en Root/Entrega de EPP/{trabajador}/ — carpeta
    // aparte (no la de Trabajadores/, compartida con foto/contrato/examen)
    // para que las entregas de EPP queden fáciles de ubicar por trabajador,
    // sin mezclarse con el resto de sus documentos. Si algo falla generando
    // el PDF, la entrega igual se guarda (no bloquea el registro).
    let documentoLink = '';
    let pdfBlobGenerado = null;
    try {
      const pdfBlob = await generarPdfEntregaEpp({
        obra, trabajador: trabNombre, rut: trabRut, cargo,
        fecha, items: itemsEpp, firmaDataUrl: firma,
        responsable, fechaHoraRegistro: fechaRegistro,
      });
      pdfBlobGenerado = pdfBlob;
      const upDoc = await uploadFileTrabajadorEnModulo(pdfBlob, 'Entrega de EPP', trabNombre, 'entrega_epp', 'pdf');
      documentoLink = upDoc.link;
      await registrarIntegridadDocumento('epp', 'Entrega de EPP — ' + trabNombre, documentoLink, pdfBlobGenerado);
    } catch (e) { console.error('No se pudo generar el documento de Entrega de EPP:', e); }

    // Envío automático del comprobante al correo PERSONAL del trabajador —
    // piloto de la Fase 1 de cumplimiento DT (Dictamen 0789/15): solo si
    // declaró un correo y ya dio su consentimiento para el tratamiento
    // electrónico de su documentación laboral. Nunca bloquea el registro.
    // Se consulta fresco al servidor (no allTrabajadores, que puede estar
    // desactualizado si el trabajador dio su consentimiento recién, desde
    // su celular, en otra sesión de navegador que la de quien firma acá).
    try {
      const datosTrabajador = await datosFirmaVigentes(trabRut);
      if (datosTrabajador && datosTrabajador.correo && datosTrabajador.consentimiento && pdfBlobGenerado) {
        const pdfBase64 = await blobABase64(pdfBlobGenerado);
        await llamarWebAppSubcontratista('enviarComprobante', {
          correoTrabajador: datosTrabajador.correo,
          nombreArchivo: `Entrega_EPP_${trabNombre.replace(/\s+/g, '_')}_${fecha}.pdf`,
          pdfBase64,
          asunto: 'Comprobante de Entrega de EPP — Constructora LST',
          cuerpo: `Hola ${trabNombre},\n\nAdjuntamos el comprobante firmado de tu entrega de EPP del ${fecha}.\n\nSaludos,\nConstructora LST`,
        });
      }
    } catch (e) { console.error('No se pudo enviar el comprobante de EPP por correo:', e); }

    // Todos los ítems de una misma entrega van en UNA sola fila (columna
    // "EPP Entregado" combinada, ej. "Casco (1); Guantes (2)"), igual que
    // "Asistentes" en Charlas — antes cada ítem generaba su propia fila
    // (misma fecha/trabajador/firma repetidos), y una sola entrega se veía
    // como varias entregas duplicadas.
    const itemsTexto = itemsEpp.map(it => `${it.item} (${it.cantidad})`).join('; ');
    await appendSheet(`'${CONFIG.SHEET_EPP}'!A:K`, [[
      allEpp.length + 1, fecha, trabNombre, trabRut, itemsTexto, '',
      firmaLink, responsable, fechaRegistro, documentoLink, fotos || ''
    ]]);
    toast(`Entrega registrada ✓ (${itemsEpp.length} ítem${itemsEpp.length>1?'s':''})`, 'ok');
  } catch (e) { toast(e.message, 'error'); }
}

// Genera el documento "Entrega de Elementos de Protección Personal", desde
// cero con pdf-lib, calcado del formato real del cliente (mismo
// encabezado OBRA/NOMBRE/RUT/CARGO/FECHA, mismo párrafo de compromiso, y
// tabla ITEM/DETALLE/CANTIDAD/FIRMA RECIBIDO). A diferencia del formato
// original (que trae los ~19 ítems del catálogo completo, con blancos
// para lo no entregado), acá la tabla lista SOLO lo que efectivamente se
// entregó en `datos.items` — a pedido explícito del cliente, para no
// alargar el documento con filas vacías. La firma (una sola, capturada
// una vez por entrega) se dibuja repetida en la columna "FIRMA RECIBIDO"
// de cada fila entregada, tal como se ve en el formato original.
async function generarPdfEntregaEpp(datos) {
  const { PDFDocument, rgb, StandardFonts } = await cargarPdfLib();
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595, 842]);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const negro = rgb(0.1, 0.1, 0.1), gris = rgb(0.4, 0.4, 0.4), grisClaro = rgb(0.92, 0.92, 0.92), borde = rgb(0.55, 0.55, 0.55);
  const W = 595, xIni = 50, xFin = 545, anchoTabla = xFin - xIni;
  let y = 842 - 50;

  function wrapLines(str, maxWidth, size) {
    const palabras = (str || '').split(' ');
    const lines = []; let current = '';
    palabras.forEach(p => {
      const prueba = current ? current + ' ' + p : p;
      if (font.widthOfTextAtSize(prueba, size) > maxWidth) { if (current) lines.push(current); current = p; }
      else current = prueba;
    });
    if (current) lines.push(current);
    return lines;
  }
  const centrado = (texto, yy, size, f, color) => {
    const w = f.widthOfTextAtSize(texto, size);
    page.drawText(texto, { x: (W - w) / 2, y: yy, size, font: f, color: color || negro });
  };

  centrado('ENTREGA DE ELEMENTOS DE PROTECCIÓN PERSONAL', y, 14, fontBold, negro);
  y -= 30;

  [
    ['OBRA', datos.obra || '—'],
    ['NOMBRE DEL TRABAJADOR', datos.trabajador || '—'],
    ['RUT', datos.rut || '—'],
    ['CARGO', datos.cargo || '—'],
    ['FECHA', datos.fecha ? ddmmyyyy(datos.fecha) : '—'],
  ].forEach(([label, valor]) => {
    y = dibujarFilaTabla(page, xIni, y, [
      { w: 160, text: label, bold: true, size: 9 },
      { w: anchoTabla - 160, text: valor, size: 9 },
    ], font, fontBold, 18, null, negro, borde);
  });

  y -= 10;
  const parrafo = 'El trabajador se compromete a utilizar adecuadamente durante la jornada laboral los equipos y elementos de protección personal recibidos por parte de la empresa, LUIS ANDRES SAEZ THIELEMANN, dando cumplimiento a las normas de salud ocupacional que contribuyen a su bien estar físico, psicológico y social. Además, el trabajador se compromete a mantener los elementos de Protección personal en buen estado, almacenándolos en los casilleros asignados especialmente para esta función y declara haberlos recibido en forma gratuita. A su vez declara que ha recibido información sobre el uso adecuado de los mismos.';
  wrapLines(parrafo, anchoTabla, 9).forEach(linea => { page.drawText(linea, { x: xIni, y, size: 9, font, color: negro }); y -= 12; });

  y -= 8;
  page.drawRectangle({ x: xIni, y: y - 18, width: anchoTabla, height: 18, color: grisClaro, borderColor: borde, borderWidth: 0.6 });
  centrado('ELEMENTOS DE PROTECCIÓN PERSONAL ENTREGADOS', y - 13, 9.5, fontBold, negro);
  y -= 18;

  const colItem = 28, colDetalle = 258, colCantidad = 60, colFirma = anchoTabla - colItem - colDetalle - colCantidad;
  y = dibujarFilaTabla(page, xIni, y, [
    { w: colItem, text: 'ITEM', bold: true, align: 'center', size: 8.5 },
    { w: colDetalle, text: 'DETALLE DE ELEMENTOS ENTREGADOS', bold: true, size: 8.5 },
    { w: colCantidad, text: 'CANTIDAD', bold: true, align: 'center', size: 8.5 },
    { w: colFirma, text: 'FIRMA RECIBIDO', bold: true, align: 'center', size: 8.5 },
  ], font, fontBold, 18, grisClaro, negro, borde);

  // Si el trabajador firmó con PIN (ver Fase 2 de cumplimiento DT) en vez de
  // dibujar, datos.firmaDataUrl trae el marcador 'PIN' en lugar de un
  // dataURL — no hay imagen que dibujar, se estampa un texto en su lugar.
  const firmadoConPin = datos.firmaDataUrl === 'PIN';
  let firmaImg = null;
  if (datos.firmaDataUrl && !firmadoConPin) {
    const bytes = Uint8Array.from(atob(datos.firmaDataUrl.split(',')[1]), c => c.charCodeAt(0));
    firmaImg = await pdfDoc.embedPng(bytes);
  }

  (datos.items || []).forEach((it, idx) => {
    const detalleLineas = wrapLines(it.item, colDetalle - 8, 8.5);
    const rowH = Math.max(20, detalleLineas.length * 10 + 10);
    const filaY = y;
    y = dibujarFilaTabla(page, xIni, y, [
      { w: colItem, text: String(idx + 1), align: 'center', size: 8.5 },
      { w: colDetalle, text: '', size: 8.5 },
      { w: colCantidad, text: String(it.cantidad), align: 'center', size: 8.5 },
      { w: colFirma, text: '', align: 'center', size: 8.5 },
    ], font, fontBold, rowH, null, negro, borde);
    let ty = filaY - (rowH - detalleLineas.length * 10) / 2 - 8;
    detalleLineas.forEach(linea => { page.drawText(linea, { x: xIni + colItem + 4, y: ty, size: 8.5, font, color: negro }); ty -= 10; });
    if (firmaImg) {
      const dims = escalarFirmaCasillero(firmaImg, colFirma - 14, rowH - 6);
      const xFirma = xIni + colItem + colDetalle + colCantidad + (colFirma - dims.width) / 2;
      page.drawImage(firmaImg, { x: xFirma, y: filaY - rowH + (rowH - dims.height) / 2, width: dims.width, height: dims.height });
    } else if (firmadoConPin) {
      const xCelda = xIni + colItem + colDetalle + colCantidad;
      const tsello = 'Firmado con PIN';
      const wsello = font.widthOfTextAtSize(tsello, 7.5);
      page.drawText(tsello, { x: xCelda + (colFirma - wsello) / 2, y: filaY - rowH / 2 - 3, size: 7.5, font, color: rgb(0.15,0.45,0.2) });
    }
  });

  y -= 24;
  page.drawLine({ start: { x: xIni, y }, end: { x: xFin, y }, thickness: 0.8, color: gris });
  y -= 14;
  page.drawText(`Documento generado el ${datos.fechaHoraRegistro || ''} — registrado por ${datos.responsable || '—'}.`, { x: xIni, y, size: 8, font, color: gris });

  const bytes = await pdfDoc.save();
  return new Blob([bytes], { type: 'application/pdf' });
}

// ============================================================
// MÓDULO: PROGRAMA PERSONALIZADO (cumplimiento mensual por supervisor)
// ============================================================
// Carga manual mes a mes (no se calcula solo, a pedido explícito): cada
// actividad del programa de un supervisor es una fila en
// PROGRAMA_PERSONALIZADO, y "Dias Marcados" guarda los días del mes en que
// se cumplió. El % de cada actividad sale de comparar los días marcados
// contra los que le tocaban según su frecuencia (ver ocurrenciasEsperadas);
// el % del supervisor es el promedio de sus actividades, y el % total del
// programa el promedio entre supervisores — mismo criterio que el informe
// en Excel que se está digitalizando acá.
function mesActualISO() { return new Date().toISOString().slice(0,7); }
function diasEnMes(mesISO) {
  const [a, m] = mesISO.split('-').map(Number);
  return new Date(a, m, 0).getDate();
}
const NOMBRES_MES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
function nombreMes(mesISO) {
  const [a, m] = mesISO.split('-').map(Number);
  return `${NOMBRES_MES[m-1]} ${a}`;
}
// Día de la semana de un día del mes, 0=Lunes...6=Domingo (Date.getDay()
// da 0=Domingo, se corrige para que la semana empiece el lunes como en
// cualquier calendario chileno).
function diaDeLaSemana(mesISO, dia) {
  const [a, m] = mesISO.split('-').map(Number);
  return (new Date(a, m - 1, dia).getDay() + 6) % 7;
}
function esFinDeSemana(mesISO, dia) {
  const dow = diaDeLaSemana(mesISO, dia);
  return dow === 5 || dow === 6;
}
// Feriados legales de Chile — igual que el fin de semana, un supervisor no
// puede "perder" cumplimiento de una actividad Diaria por un día en que la
// obra no opera por feriado. Lista de 2026 verificada cruzando varias
// fuentes chilenas de feriados (calendarr.com, feriadolegal.cl,
// assistcard.com, entre otras) — el acceso directo a la fuente oficial
// (interior.gob.cl) no está disponible desde este entorno. Son los 16
// feriados nacionales fijos del año; quedan afuera los feriados SOLO
// regionales (ej. 20 de agosto en Chillán) y cualquier feriado especial
// que se decrete después (ej. plebiscitos), que no se pueden anticipar acá.
// Hay que sumar los años siguientes a mano cuando se conozcan — algunos
// (29 de junio, 12 de octubre) se trasladan al lunes más cercano por ley y
// no son 100% predecibles de un año a otro sin la fuente oficial.
const FERIADOS_CHILE = new Set([
  // 2026
  '2026-01-01', // Año Nuevo
  '2026-04-03', // Viernes Santo
  '2026-04-04', // Sábado Santo
  '2026-05-01', // Día del Trabajo
  '2026-05-21', // Día de las Glorias Navales
  '2026-06-21', // Día Nacional de los Pueblos Indígenas
  '2026-06-29', // San Pedro y San Pablo
  '2026-07-16', // Virgen del Carmen
  '2026-08-15', // Asunción de la Virgen
  '2026-09-18', // Independencia Nacional
  '2026-09-19', // Día de las Glorias del Ejército
  '2026-10-12', // Encuentro de Dos Mundos
  '2026-10-31', // Día de las Iglesias Evangélicas y Protestantes
  '2026-11-01', // Día de Todos los Santos
  '2026-12-08', // Inmaculada Concepción
  '2026-12-25', // Navidad
]);
function esFeriado(mesISO, dia) {
  return FERIADOS_CHILE.has(`${mesISO}-${String(dia).padStart(2, '0')}`);
}
// Fin de semana O feriado — el criterio combinado que se usa en todos
// lados donde antes solo se miraba el fin de semana (sombreado de
// calendario, cálculo de días hábiles esperados).
function esDiaNoHabil(mesISO, dia) {
  return esFinDeSemana(mesISO, dia) || esFeriado(mesISO, dia);
}
const DIAS_SEMANA_CORTO = ['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'];
const DIAS_SEMANA_LETRA = ['L','M','X','J','V','S','D'];
// Días hábiles del mes (lunes a viernes, sin feriados) — una actividad
// "Diaria" no puede exigir días en que la obra no opera, así que la meta
// de cumplimiento se mide contra los días hábiles, no contra el mes entero.
function diasHabilesDelMes(mesISO) {
  const total = diasEnMes(mesISO);
  let n = 0;
  for (let d = 1; d <= total; d++) if (!esDiaNoHabil(mesISO, d)) n++;
  return n;
}
function ocurrenciasEsperadas(frecuencia, mesISO) {
  const dias = diasEnMes(mesISO);
  if (frecuencia === 'Semanal') return Math.ceil(dias / 7);
  if (frecuencia === 'Quincenal') return 2;
  if (frecuencia === 'Mensual') return 1;
  return diasHabilesDelMes(mesISO); // Diaria: solo días hábiles
}
function cumplimientoActividad(act) {
  const esperadas = ocurrenciasEsperadas(act.frecuencia, act.mes);
  if (esperadas <= 0) return 0;
  return Math.min(100, Math.round((act.diasMarcados.length / esperadas) * 100));
}
function resultadoPrograma(pct) {
  if (pct >= 81) return { label: 'Excelente', color: 'green' };
  if (pct >= 61) return { label: 'Bueno', color: 'blue' };
  if (pct >= 41) return { label: 'Regular', color: 'amber' };
  if (pct >= 21) return { label: 'Malo', color: 'amber' };
  return { label: 'Muy Malo', color: 'red' };
}
function actividadesPrograma(obra, mes) {
  return allProgramaPersonalizado.filter(a => a.obra === obra && a.mes === mes);
}
// Agrupa las actividades de una Obra/Mes por supervisor, con su % de
// cumplimiento (promedio de sus actividades) y las métricas de EPP/personal
// nuevo del período (ver eppEntregadoSupervisorMes / personalNuevoSupervisorMes).
function agruparProgramaPorSupervisor(obra, mes) {
  const acts = actividadesPrograma(obra, mes);
  const porSupervisor = {};
  const orden = [];
  acts.forEach(a => {
    if (!porSupervisor[a.supervisor]) { porSupervisor[a.supervisor] = { supervisor: a.supervisor, cargo: a.cargo, actividades: [] }; orden.push(a.supervisor); }
    porSupervisor[a.supervisor].actividades.push(a);
  });
  return orden.map(nombre => {
    const g = porSupervisor[nombre];
    const pcts = g.actividades.map(cumplimientoActividad);
    g.pct = pcts.length ? Math.round(pcts.reduce((s,v)=>s+v,0) / pcts.length) : 0;
    g.resultado = resultadoPrograma(g.pct);
    const trabSup = allTrabajadores.find(t => t.nombre === nombre && t.obra === obra);
    g.epp = trabSup ? eppEntregadoSupervisorMes(trabSup, mes) : 0;
    g.nuevos = trabSup ? personalNuevoSupervisorMes(trabSup, mes) : 0;
    return g;
  });
}
function pctTotalPrograma(grupos) {
  if (!grupos.length) return 0;
  return Math.round(grupos.reduce((s,g)=>s+g.pct,0) / grupos.length);
}

// ── Métricas de EPP y personal nuevo por supervisor ("a cargo" = mismos
// trabajadores activos de su Obra, ver trabajadoresACargoDe) ──────────────
function eppEntregadoSupervisorMes(supervisor, mes) {
  const nombresACargo = new Set(trabajadoresACargoDe(supervisor).map(t => t.nombre));
  return allEpp.filter(e => nombresACargo.has(e.trabajador) && (e.fecha||'').slice(0,7) === mes).length;
}
function personalNuevoSupervisorMes(supervisor, mes) {
  return trabajadoresACargoDe(supervisor).filter(t => (t.fechaIngreso||'').slice(0,7) === mes).length;
}
// Totales reales de la Obra (sin duplicar): como "a cargo" de un supervisor
// hoy es todo el resto de la obra (no hay asignación 1 a 1 por supervisor,
// ver trabajadoresACargoDe), sumar el EPP/personal nuevo de cada supervisor
// cuenta la misma entrega varias veces si hay más de un supervisor en la
// obra. Estas dos funciones dan el total real de la obra, una sola vez.
function eppEntregadoObraMes(obra, mes) {
  const nombresObra = new Set(allTrabajadores.filter(t => t.obra === obra).map(t => t.nombre));
  return allEpp.filter(e => nombresObra.has(e.trabajador) && (e.fecha||'').slice(0,7) === mes).length;
}
function personalNuevoObraMes(obra, mes) {
  return allTrabajadores.filter(t => t.obra === obra && (t.fechaIngreso||'').slice(0,7) === mes).length;
}
// Desglose por tipo de EPP entregado en la obra durante el mes (para el
// informe) — reutiliza itemsDeFilaEpp, que ya separa la celda combinada
// "Casco (1); Guantes (2)" de cada entrega en ítems individuales.
function itemsEppObraMes(obra, mes) {
  const nombresObra = new Set(allTrabajadores.filter(t => t.obra === obra).map(t => t.nombre));
  const entregas = allEpp.filter(e => nombresObra.has(e.trabajador) && (e.fecha||'').slice(0,7) === mes);
  const conteo = {};
  entregas.forEach(e => itemsDeFilaEpp(e).forEach(it => {
    const cant = parseInt(it.cantidad, 10) || 1;
    conteo[it.item] = (conteo[it.item] || 0) + cant;
  }));
  const totalItems = Object.values(conteo).reduce((s, v) => s + v, 0);
  return { entregas: entregas.length, items: conteo, totalItems };
}

// ── Render del módulo ──────────────────────────────────────────────────
let mesProgramaSel = mesActualISO();
let obraProgramaSel = 'todas';
// Nombre de quien genera el informe (para la portada del PDF, "Realizado
// por") — se recuerda en localStorage para no tener que volver a escribirlo
// cada vez que se genera un informe nuevo.
const RESPONSABLE_INFORME_KEY = 'programaResponsableInforme';
function onCambioResponsableInforme(v) { localStorage.setItem(RESPONSABLE_INFORME_KEY, v.trim()); }
function onCambioMesPrograma(v) { mesProgramaSel = v; renderProgramaPersonalizado(); }
function onCambioObraPrograma(v) { obraProgramaSel = v; renderProgramaPersonalizado(); }
function renderProgramaPersonalizado() {
  // Un supervisor logueado no ve el listado del resto de supervisores de la
  // obra ni el botón de informe (es un reporte de gestión de toda la obra,
  // no "lo que le compete a él") — va directo a su propio detalle, con el
  // mismo contenido que ve un admin al entrar a la ficha de un supervisor.
  if (miSupervisorPerfil) {
    setListHTML('programapersonalizado', `
      <div class="stats-obra-bar">${ic('programapersonalizado',16)}
        <input type="month" class="obra-selector" value="${mesProgramaSel}" onchange="onCambioMesPrograma(this.value)">
      </div>
      ${contenidoDetalleProgramaSupervisor(miSupervisorPerfil.obra, mesProgramaSel, miSupervisorPerfil.nombre)}
    `);
    return;
  }
  const obraGlobal = obraFiltroActivo();
  const obras = opcionesObrasDisponibles();
  const obraEfectiva = obraGlobal || (obraProgramaSel !== 'todas' && obras.includes(obraProgramaSel) ? obraProgramaSel : null);

  const selectorObraHtml = obraGlobal ? '' : `
    <div class="stats-obra-bar">${ic('obra',16)}
      <select class="obra-selector" onchange="onCambioObraPrograma(this.value)">
        <option value="todas">Elige una obra...</option>
        ${obras.map(o => `<option value="${esc(o)}" ${o===obraProgramaSel?'selected':''}>${esc(o)}</option>`).join('')}
      </select>
    </div>`;
  const selectorMesHtml = `
    <div class="stats-obra-bar">${ic('programapersonalizado',16)}
      <input type="month" class="obra-selector" value="${mesProgramaSel}" onchange="onCambioMesPrograma(this.value)">
    </div>`;

  if (!obraEfectiva) {
    setListHTML('programapersonalizado', selectorObraHtml + selectorMesHtml + emptyState('Elige una obra', 'Selecciona una obra arriba para ver su Programa Personalizado'));
    return;
  }

  const grupos = agruparProgramaPorSupervisor(obraEfectiva, mesProgramaSel);
  if (grupos.length === 0) {
    setListHTML('programapersonalizado', selectorObraHtml + selectorMesHtml + emptyState('Sin actividades cargadas', `Agrega las actividades del programa de ${nombreMes(mesProgramaSel)} con el botón +`));
    return;
  }
  const total = pctTotalPrograma(grupos);
  const resultadoTotal = resultadoPrograma(total);
  const eppObra = eppEntregadoObraMes(obraEfectiva, mesProgramaSel);
  const nuevosObra = personalNuevoObraMes(obraEfectiva, mesProgramaSel);
  const responsableGuardado = localStorage.getItem(RESPONSABLE_INFORME_KEY) || '';
  setListHTML('programapersonalizado', `
    ${selectorObraHtml}${selectorMesHtml}
    <div class="card card--default">
      <div class="card-icon modulo-icon--mov">${ic('programapersonalizado',18)}</div>
      <div class="card-body">
        <div class="card-title">Cumplimiento total — ${esc(nombreMes(mesProgramaSel))}</div>
        <div class="card-sub">${grupos.length} supervisor(es) con programa cargado</div>
        <div class="badge-row">
          <span class="badge ${resultadoTotal.color}">${total}% · ${resultadoTotal.label}</span>
          <span class="badge blue">${ic('epp',11)} ${eppObra} EPP entregado(s) en la obra</span>
          <span class="badge gray">${ic('trabajadores',11)} ${nuevosObra} ingreso(s) nuevo(s)</span>
        </div>
      </div>
    </div>
    <div class="form-group" style="margin-top:14px;">
      <label>Responsable del informe (aparece en la portada del PDF)</label>
      <input id="input-responsable-informe" value="${esc(responsableGuardado)}" placeholder="Nombre de quien realiza el informe" oninput="onCambioResponsableInforme(this.value)">
    </div>
    <button class="action-btn" onclick="generarInformeProgramaPersonalizado('${esc(obraEfectiva)}','${mesProgramaSel}', document.getElementById('input-responsable-informe').value)">${ic('documento',14)} Generar informe PDF</button>
    <div class="sec-label" style="margin-top:14px;">Por supervisor</div>
    ${grupos.map(g => `
    <div class="card card--default" onclick="abrirDetalleProgramaSupervisor('${esc(obraEfectiva)}','${mesProgramaSel}','${escJsAttr(g.supervisor)}')">
      <div class="card-icon modulo-icon--mov">${ic('trabajadores',18)}</div>
      <div class="card-body">
        <div class="card-title">${esc(g.supervisor)}</div>
        <div class="card-sub">${esc(g.cargo)} · ${g.actividades.length} actividad(es)</div>
        <div class="badge-row">
          <span class="badge ${g.resultado.color}">${g.pct}% · ${g.resultado.label}</span>
          <span class="badge blue">${ic('epp',11)} ${g.epp} EPP</span>
          <span class="badge gray">${ic('trabajadores',11)} ${g.nuevos} nuevo(s)</span>
        </div>
      </div>
      <div class="card-arrow">›</div>
    </div>`).join('')}
  `);
}

// ── Detalle por supervisor ──────────────────────────────────────────────
let programaDetalleCtx = null; // { obra, mes, supervisor }
function abrirDetalleProgramaSupervisor(obra, mes, supervisor) {
  programaDetalleCtx = { obra, mes, supervisor };
  document.getElementById('pnl-title-detalle-programa').textContent = supervisor;
  renderDetalleProgramaSupervisor();
  openPanel('panel-detalle-programa');
}
function contenidoDetalleProgramaSupervisor(obra, mes, supervisor) {
  const acts = actividadesPrograma(obra, mes).filter(a => a.supervisor === supervisor);
  const trabSup = allTrabajadores.find(t => t.nombre === supervisor && t.obra === obra);
  const epp = trabSup ? eppEntregadoSupervisorMes(trabSup, mes) : 0;
  const nuevos = trabSup ? personalNuevoSupervisorMes(trabSup, mes) : 0;
  return `
    <div class="badge-row" style="margin-bottom:12px;">
      <span class="badge blue">${ic('epp',11)} ${epp} EPP entregado(s) en ${esc(nombreMes(mes))}</span>
      <span class="badge gray">${ic('trabajadores',11)} ${nuevos} ingreso(s) nuevo(s)</span>
    </div>
    <button class="action-btn" onclick="abrirFormActividadPrograma('${esc(obra)}','${esc(mes)}','${escJsAttr(supervisor)}')">+ Agregar actividad</button>
    <div class="sec-label" style="margin-top:14px;">Actividades</div>
    ${acts.length === 0 ? emptyState('Sin actividades', 'Agrega la primera actividad del programa') : acts.map(a => {
      const pct = cumplimientoActividad(a);
      const r = resultadoPrograma(pct);
      return `
      <div class="card card--default" onclick="abrirMarcarDias(${a.fila})">
        <div class="card-icon modulo-icon--mov">${ic('programapersonalizado',18)}</div>
        <div class="card-body">
          <div class="card-title">${esc(a.actividad)}</div>
          <div class="card-sub">${esc(a.frecuencia)} · ${a.diasMarcados.length}/${ocurrenciasEsperadas(a.frecuencia, a.mes)} días marcados</div>
          <div class="badge-row"><span class="badge ${r.color}">${pct}%</span></div>
        </div>
        <div class="card-arrow">›</div>
      </div>`;
    }).join('')}
  `;
}
function renderDetalleProgramaSupervisor() {
  const { obra, mes, supervisor } = programaDetalleCtx;
  document.getElementById('detalle-programa-body').innerHTML = contenidoDetalleProgramaSupervisor(obra, mes, supervisor);
}

// ── Agregar actividad ────────────────────────────────────────────────
function abrirFormActividadPrograma(obra, mes, supervisor) {
  const f = document.getElementById('form-actividad-programa');
  f.reset();
  // La lista de sugerencias son los nombres exactos del catálogo
  // PROGRAMAS_PERSONALIZADOS (para que formatoDeActividad los reconozca y
  // active, si corresponde, el llenado digital al marcar días) más
  // "Reunión de coordinación", que no tiene documento asociado y sigue
  // siendo 100% manual.
  document.getElementById('lista-actividades-programa').innerHTML =
    PROGRAMAS_PERSONALIZADOS.map(p => `<option value="${esc(p.nombre)}"></option>`).join('') +
    '<option value="Reunión de coordinación"></option>';
  const obraDefault = obra || (programaDetalleCtx && programaDetalleCtx.obra) || obraFiltroActivo() || (obraProgramaSel !== 'todas' ? obraProgramaSel : '');
  const mesDefault = mes || (programaDetalleCtx && programaDetalleCtx.mes) || mesProgramaSel;
  f.obra.innerHTML = opcionesObraSelectHTML(obraDefault);
  f.obra.disabled = !!miSupervisorPerfil;
  f.mes.value = mesDefault;
  onCambioObraProgramaForm(f.obra);
  // Un supervisor logueado solo carga actividades para sí mismo — el
  // selector de supervisor queda fijo y bloqueado, no puede elegir a otro.
  const supervisorFijo = miSupervisorPerfil ? miSupervisorPerfil.nombre : supervisor;
  if (supervisorFijo) setTimeout(() => { f.supervisor.value = supervisorFijo; onCambioSupervisorPrograma(f.supervisor); }, 0);
  f.supervisor.disabled = !!miSupervisorPerfil;
  openPanel('panel-form-actividad-programa');
}
function onCambioObraProgramaForm(selEl) {
  onCambioObraSelect(selEl, 'input-actividad-obra-otra');
  const f = selEl.form;
  const obra = valorObra(selEl, 'input-actividad-obra-otra');
  const sups = allTrabajadores.filter(t => t.esSupervisor && t.obra === obra && t.estado === 'Activo');
  f.supervisor.innerHTML = '<option value="">— Selecciona un supervisor —</option>' +
    sups.map(s => `<option value="${esc(s.nombre)}">${esc(s.nombre)}</option>`).join('');
  f.cargo.value = '';
}
function onCambioSupervisorPrograma(selEl) {
  const f = selEl.form;
  const obra = valorObra(f.obra, 'input-actividad-obra-otra');
  const t = allTrabajadores.find(x => x.nombre === selEl.value && x.obra === obra);
  f.cargo.value = t ? t.cargo : '';
}
async function guardarActividadPrograma(ev) {
  if (bloquearSiViewer()) return;
  ev.preventDefault();
  const f = ev.target;
  try {
    const obra = valorObra(f.obra, 'input-actividad-obra-otra');
    if (!obra) { toast('Selecciona la obra', 'error'); return; }
    if (!f.supervisor.value) { toast('Selecciona el supervisor', 'error'); return; }
    const actividad = f.actividad.value.trim();
    if (!actividad) { toast('Escribe la actividad', 'error'); return; }
    await appendSheet(`'${CONFIG.SHEET_PROGRAMA_PERSONALIZADO}'!A:L`, [[
      allProgramaPersonalizado.length + 1, obra, f.mes.value, f.supervisor.value, f.cargo.value,
      actividad, f.frecuencia.value, '', new Date().toLocaleString('es-CL'), userEmail || '', '', ''
    ]]);
    toast('Actividad agregada ✓', 'ok');
    closePanel('panel-form-actividad-programa');
    obraProgramaSel = obra; mesProgramaSel = f.mes.value;
    await cargarTodo(true);
    if (programaDetalleCtx) renderDetalleProgramaSupervisor();
  } catch (e) { toast(e.message, 'error'); }
}

// ── Marcar días cumplidos de una actividad ──────────────────────────────
// Cruce automático con otros módulos que SÍ registran una fecha real de
// ejecución (Charlas, HCR, Inspecciones) — solo una sugerencia (ver
// abrirMarcarDias): si el nombre de la actividad menciona alguna de esas
// palabras clave, se buscan registros reales de ese supervisor en esa obra
// durante el mes, y esos días quedan pre-marcados (pero se pueden
// desmarcar). Actividades sin módulo equivalente (ej. "Reunión de
// coordinación") no tienen de dónde sacarse solas y siguen siendo 100%
// manuales.
function diasConEvidenciaActividad(a) {
  const texto = sinTildes(a.actividad.toLowerCase());
  const enMes = (fecha) => !!fecha && fecha.slice(0,7) === a.mes;
  const dias = new Set();
  if (texto.includes('charla')) {
    allCharlas.filter(c => c.obra === a.obra && c.relator === a.supervisor && enMes(c.fechaRealizada))
      .forEach(c => dias.add(parseInt(c.fechaRealizada.slice(8,10), 10)));
  }
  if (texto.includes('hcr')) {
    allHcr.filter(h => h.obra === a.obra && h.supervisor === a.supervisor && enMes(h.fecha))
      .forEach(h => dias.add(parseInt(h.fecha.slice(8,10), 10)));
  }
  if (texto.includes('inspec')) {
    allInspecciones.filter(i => i.obra === a.obra && i.inspector === a.supervisor && enMes(i.fecha))
      .forEach(i => dias.add(parseInt(i.fecha.slice(8,10), 10)));
  }
  return dias;
}
function fechaDia(mesISO, dia) { return `${mesISO}-${String(dia).padStart(2, '0')}`; }
let marcarDiasFila = null;
function abrirMarcarDias(fila) {
  const a = allProgramaPersonalizado.find(x => x.fila === fila);
  if (!a) return;
  // Si la actividad calza con uno de los formatos de PROGRAMAS_PERSONALIZADOS
  // Y ese formato ya tiene motor de llenado digital (CHECKLIST_GENERICO_CONFIG,
  // por ahora), el día deja de ser un simple checkbox: hay que llenar el
  // documento real (abrirLlenarFormatoPrograma) para que quede marcado. El
  // cumplimiento del informe pasa a reflejar documentos reales, no un tilde
  // manual sin respaldo.
  const formato = formatoDeActividad(a.actividad);
  // SGSST-PER-002 no encaja en "un PDF por día" — es una grilla mensual
  // acumulada (23 ítems × N días en un solo documento), así que tiene su
  // propio panel en vez de la cuadrícula de días.
  if (formato && formato.tipo === 'checklist_mensual') { abrirChecklistMensual(fila); return; }
  marcarDiasFila = fila;
  document.getElementById('pnl-title-marcar-dias').textContent = a.actividad;
  document.getElementById('marcar-dias-info').textContent = `${a.supervisor} · ${a.frecuencia} · ${nombreMes(a.mes)}`;
  const dias = diasEnMes(a.mes);
  const marcadosGuardados = new Set(a.diasMarcados);
  const diasEvidencia = diasConEvidenciaActividad(a);
  document.getElementById('marcar-dias-aviso').classList.toggle('hidden', diasEvidencia.size === 0);
  const motor = motorDigitalDe(formato);
  // Calendario real del mes: encabezado Lun-Dom y celdas vacías antes del
  // día 1 para que cada día caiga en su columna real — así se ve de un
  // vistazo qué días son fin de semana (no se trabaja) sin tener que
  // contar manualmente desde el 1.
  const offset = diaDeLaSemana(a.mes, 1);
  const headerHtml = DIAS_SEMANA_CORTO.map(n => `<div class="marcar-dia-header">${n}</div>`).join('');
  const vaciosHtml = Array.from({length: offset}, () => '<div class="marcar-dia marcar-dia--vacio"></div>').join('');
  let diasHtml;
  if (motor) {
    diasHtml = Array.from({length: dias}, (_, i) => i+1).map(d => {
      const finde = esDiaNoHabil(a.mes, d);
      const link = a.registrosPdf[d];
      return `
      <div class="marcar-dia marcar-dia--digital${link ? ' checked' : ''}${finde ? ' finde' : ''}">
        <button type="button" class="marcar-dia-num" onclick="abrirLlenarFormatoPrograma(${d})">${d}</button>
        ${link ? `<a href="${esc(link)}" target="_blank" class="marcar-dia-ver" title="Ver documento generado" onclick="event.stopPropagation()">${ic('documento',11)}</a>` : ''}
      </div>`;
    }).join('');
  } else {
    diasHtml = Array.from({length: dias}, (_, i) => i+1).map(d => {
      const auto = diasEvidencia.has(d) && !marcadosGuardados.has(d);
      const checked = marcadosGuardados.has(d) || diasEvidencia.has(d);
      const finde = esDiaNoHabil(a.mes, d);
      return `
      <label class="marcar-dia${checked ? ' checked' : ''}${auto ? ' auto' : ''}${finde ? ' finde' : ''}">
        <input type="checkbox" value="${d}" ${checked ? 'checked' : ''} onchange="this.closest('.marcar-dia').classList.toggle('checked', this.checked)">
        <span>${d}</span>
      </label>`;
    }).join('');
  }
  document.getElementById('marcar-dias-grid').innerHTML = headerHtml + vaciosHtml + diasHtml;
  document.getElementById('marcar-dias-guardar').classList.toggle('hidden', !!motor);
  document.getElementById('marcar-dias-nota-digital').classList.toggle('hidden', !motor);
  openPanel('panel-marcar-dias');
}
async function guardarMarcarDias() {
  if (bloquearSiViewer()) return;
  try {
    const dias = [...document.querySelectorAll('#marcar-dias-grid input:checked')].map(i => i.value);
    await ensureToken();
    const urlDias = `${SHEETS_BASE}/${CONFIG.SHEET_ID}/values/${encodeURIComponent(`'${CONFIG.SHEET_PROGRAMA_PERSONALIZADO}'!H${marcarDiasFila}`)}?valueInputOption=USER_ENTERED`;
    await fetch(urlDias, { method:'PUT', headers:{ 'Content-Type':'application/json', ...authHeader() },
      body: JSON.stringify({ values: [[dias.join(',')]] }) });
    const urlFecha = `${SHEETS_BASE}/${CONFIG.SHEET_ID}/values/${encodeURIComponent(`'${CONFIG.SHEET_PROGRAMA_PERSONALIZADO}'!I${marcarDiasFila}`)}?valueInputOption=USER_ENTERED`;
    await fetch(urlFecha, { method:'PUT', headers:{ 'Content-Type':'application/json', ...authHeader() },
      body: JSON.stringify({ values: [[new Date().toLocaleString('es-CL')]] }) });
    toast('Días guardados ✓', 'ok');
    closePanel('panel-marcar-dias');
    await cargarTodo(true);
    if (programaDetalleCtx) renderDetalleProgramaSupervisor();
  } catch (e) { toast(e.message, 'error'); }
}

// ── Llenado digital de un formato SGSST-PER sobre un día del Programa
// Personalizado (motor genérico "checklist_generico": tabla fija de ítems
// SI/NO/N/A + firmas — ver CHECKLIST_GENERICO_CONFIG) ─────────────────────
let llenarFormatoCtx = null; // { filaActividad, dia, formato, config }
function htmlFormularioChecklistGenerico(a, config) {
  const camposHtml = config.campos.map(c => `
    <div class="form-group"><label>${esc(c.label)}</label>
      <input name="campo_${c.key}" type="${c.tipo === 'fecha' ? 'date' : 'text'}" value="${c.tipo === 'fecha' ? esc(a.__fechaDia) : ''}">
    </div>`).join('');
  // Algunos formatos (ej. Izaje) no tienen columna Responsable/Fecha por
  // ítem en el PDF real — esos campos del formulario solo se muestran si
  // la config trae dónde dibujarlos (config.tabla.xResp/xFecha).
  const conRespFecha = !!(config.tabla.xResp || config.tabla.xFecha);
  const itemsHtml = config.tabla.filas.map((f, i) => `
    ${f.seccion ? `<div class="sec-label" style="margin-top:16px;">${esc(f.seccion)}</div>` : ''}
    <div class="checklist-generico-item">
      <div class="checklist-generico-item-texto">${i+1}. ${esc(f.texto)}</div>
      <div class="checklist-generico-sino">
        <label><input type="radio" name="item_${i}_resultado" value="SI"> SI</label>
        <label><input type="radio" name="item_${i}_resultado" value="NO"> NO</label>
        <label><input type="radio" name="item_${i}_resultado" value="NA"> N/A</label>
      </div>
      <input name="item_${i}_observacion" placeholder="Observación (opcional)">
      ${conRespFecha ? `
      <div class="checklist-generico-item-fila2">
        <input name="item_${i}_responsable" placeholder="Responsable a cargo">
        <input name="item_${i}_fecha" type="date" placeholder="Fecha de solución">
      </div>` : ''}
    </div>`).join('');
  const firmasHtml = config.firmas.map((f, i) => `
    <div class="sec-label" style="margin-top:18px;">${esc(f.label)}</div>
    <div class="form-group"><label>Nombre</label><input name="firma_${i}_nombre"></div>
    <div class="form-group"><label>Cargo</label><input name="firma_${i}_cargo"></div>
    ${f.xProfesion ? `<div class="form-group"><label>Profesión / Actividad</label><input name="firma_${i}_profesion"></div>` : ''}
    ${f.xFecha ? `<div class="form-group"><label>Fecha</label><input name="firma_${i}_fecha" type="date"></div>` : ''}
    <div class="form-group">
      <label>Firma</label>
      <div class="firma-box"><canvas id="firma-formato-${i}"></canvas></div>
      <div class="firma-actions"><button type="button" onclick="limpiarFirmaId('firma-formato-${i}')">Borrar firma</button></div>
    </div>`).join('');
  return `
    <div class="sec-label">Datos generales</div>
    ${camposHtml}
    <div class="sec-label" style="margin-top:18px;">Ítems a inspeccionar</div>
    ${itemsHtml}
    ${firmasHtml}
    <button class="btn-add" style="margin-top:16px;" onclick="guardarFormatoPrograma()">Generar documento y marcar día</button>`;
}
// Recolecta un canvas de firma como dataURL, o '' si el usuario no dibujó
// nada — mismo helper para cualquier motor.
function recolectarFirmaCanvas(canvasId) {
  return firmaEstaVacia(canvasId) ? '' : document.getElementById(canvasId).toDataURL('image/png');
}
function recolectarChecklistGenerico(body, a, formato) {
  const config = CHECKLIST_GENERICO_CONFIG[formato.codigo];
  const val = (name) => (body.querySelector(`[name="${name}"]`) || {}).value || '';
  const datos = { obra: a.obra, __fechaDia: a.__fechaDia };
  config.campos.forEach(c => { datos[c.key] = val(`campo_${c.key}`); });
  if (!datos.obra) datos.obra = a.obra;
  datos.items = config.tabla.filas.map((f, i) => ({
    resultado: (body.querySelector(`[name="item_${i}_resultado"]:checked`) || {}).value || '',
    observacion: val(`item_${i}_observacion`),
    responsable: val(`item_${i}_responsable`),
    fecha: val(`item_${i}_fecha`),
  }));
  datos.firmas = config.firmas.map((f, i) => ({
    nombre: val(`firma_${i}_nombre`), cargo: val(`firma_${i}_cargo`),
    profesion: val(`firma_${i}_profesion`), fecha: val(`firma_${i}_fecha`),
    firma: recolectarFirmaCanvas(`firma-formato-${i}`),
  }));
  return datos;
}
// Registro de motores de llenado digital, uno por "tipo" de
// PROGRAMAS_PERSONALIZADOS — agregar un formato nuevo (que no calce con
// ninguno existente) es agregar una entrada acá con sus 4 funciones,
// sin tocar abrirMarcarDias/abrirLlenarFormatoPrograma/guardarFormatoPrograma.
const MOTORES_FORMATO_PROGRAMA = {
  checklist_generico: {
    html: (a, formato) => htmlFormularioChecklistGenerico(a, CHECKLIST_GENERICO_CONFIG[formato.codigo]),
    initFirmas: (formato) => CHECKLIST_GENERICO_CONFIG[formato.codigo].firmas.forEach((f, i) => setTimeout(() => initFirmaPad(`firma-formato-${i}`), 80)),
    recolectar: (body, a, formato) => recolectarChecklistGenerico(body, a, formato),
    generarPdf: (formato, datos) => generarPdfChecklistGenerico(formato.codigo, datos),
  },
  inspeccion_observacion: {
    html: (a) => htmlFormularioInspeccionObservacion(a),
    initFirmas: () => INSPECCION_OBSERVACION_CONFIG.firmas.forEach((f, i) => setTimeout(() => initFirmaPad(`firma-formato-${i}`), 80)),
    recolectar: (body, a) => recolectarInspeccionObservacion(body, a),
    generarPdf: (formato, datos) => generarPdfInspeccionObservacion(datos),
  },
  observacion_conducta: {
    html: (a) => htmlFormularioObservacionConducta(a),
    initFirmas: () => [0, 1].forEach(i => setTimeout(() => initFirmaPad(`firma-formato-${i}`), 80)),
    recolectar: (body, a) => recolectarObservacionConducta(body, a),
    generarPdf: (formato, datos) => generarPdfObservacionConducta(datos),
  },
  inspeccion_epp: {
    html: (a) => htmlFormularioInspeccionEpp(a),
    initFirmas: () => [0, 1].forEach(i => setTimeout(() => initFirmaPad(`firma-formato-${i}`), 80)),
    recolectar: (body, a) => recolectarInspeccionEpp(body, a),
    generarPdf: (formato, datos) => generarPdfInspeccionEpp(datos),
  },
  autorizacion_altura: {
    html: (a) => htmlFormularioAutorizacionAltura(a),
    initFirmas: () => {
      [0, 1].forEach(i => setTimeout(() => initFirmaPad(`firma-formato-${i}`), 80));
      for (let i = 0; i < AUTORIZACION_ALTURA_CONFIG.trabajadores.filas; i++) setTimeout(() => initFirmaPad(`firma-trab-${i}`), 80);
    },
    recolectar: (body, a) => recolectarAutorizacionAltura(body, a),
    generarPdf: (formato, datos) => generarPdfAutorizacionAltura(datos),
  },
};
function motorDigitalDe(formato) {
  return formato && MOTORES_FORMATO_PROGRAMA[formato.tipo];
}
function abrirLlenarFormatoPrograma(dia) {
  const a = allProgramaPersonalizado.find(x => x.fila === marcarDiasFila);
  if (!a) return;
  const formato = formatoDeActividad(a.actividad);
  const motor = motorDigitalDe(formato);
  if (!motor) { toast('Este formato todavía no tiene llenado digital', 'error'); return; }
  llenarFormatoCtx = { filaActividad: a.fila, dia, formato, motor };
  document.getElementById('pnl-title-llenar-formato').textContent = `${formato.nombre} — ${fechaDia(a.mes, dia)}`;
  document.getElementById('llenar-formato-body').innerHTML =
    motor.html({ ...a, __fechaDia: fechaDia(a.mes, dia) }, formato);
  motor.initFirmas(formato);
  openPanel('panel-llenar-formato-programa');
}
async function guardarFormatoPrograma() {
  if (bloquearSiViewer()) return;
  if (!llenarFormatoCtx) return;
  const { filaActividad, dia, formato, motor } = llenarFormatoCtx;
  const a = allProgramaPersonalizado.find(x => x.fila === filaActividad);
  if (!a) return;
  const body = document.getElementById('llenar-formato-body');
  try {
    const datos = motor.recolectar(body, { ...a, __fechaDia: fechaDia(a.mes, dia) }, formato);
    toast('Generando documento...', 'ok');
    const link = await motor.generarPdf(formato, datos);
    await ensureToken();
    const nuevosRegistros = { ...a.registrosPdf, [dia]: link };
    const strRegistros = Object.entries(nuevosRegistros).map(([d, l]) => `${d}:${l}`).join('|');
    const urlReg = `${SHEETS_BASE}/${CONFIG.SHEET_ID}/values/${encodeURIComponent(`'${CONFIG.SHEET_PROGRAMA_PERSONALIZADO}'!K${filaActividad}`)}?valueInputOption=USER_ENTERED`;
    await fetch(urlReg, { method:'PUT', headers:{ 'Content-Type':'application/json', ...authHeader() },
      body: JSON.stringify({ values: [[strRegistros]] }) });
    const diasSet = new Set(a.diasMarcados); diasSet.add(dia);
    const urlDias = `${SHEETS_BASE}/${CONFIG.SHEET_ID}/values/${encodeURIComponent(`'${CONFIG.SHEET_PROGRAMA_PERSONALIZADO}'!H${filaActividad}`)}?valueInputOption=USER_ENTERED`;
    await fetch(urlDias, { method:'PUT', headers:{ 'Content-Type':'application/json', ...authHeader() },
      body: JSON.stringify({ values: [[[...diasSet].join(',')]] }) });
    toast('Documento generado y día marcado ✓', 'ok');
    closePanel('panel-llenar-formato-programa');
    await cargarTodo(true);
    abrirMarcarDias(filaActividad);
    if (programaDetalleCtx) renderDetalleProgramaSupervisor();
  } catch (e) { toast(e.message, 'error'); }
}
// Motor compartido por los formatos "checklist_generico" (tabla fija de
// ítems SI/NO/N/A + firmas) — dibuja sobre el PDF real del formato
// (PROGRAMAS_PERSONALIZADOS) con las coordenadas medidas en
// CHECKLIST_GENERICO_CONFIG. Un solo generador sirve para todos los
// formatos de este tipo, solo cambia la config.
async function generarPdfChecklistGenerico(codigo, datos) {
  const formato = PROGRAMAS_PERSONALIZADOS.find(p => p.codigo === codigo);
  const config = CHECKLIST_GENERICO_CONFIG[codigo];
  const { PDFDocument, rgb, StandardFonts } = await cargarPdfLib();
  const templateBytes = await fetch(formato.archivo).then(r => r.arrayBuffer());
  const pdfDoc = await PDFDocument.load(templateBytes);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const page = pdfDoc.getPages()[0];

  function text(str, x, y, size, bold) {
    if (!str) return;
    page.drawText(String(str), { x, y, size: size || 8, font: bold ? fontBold : font, color: rgb(0,0,0) });
  }
  function wrapLines(str, maxWidth, size) {
    const words = (str || '').split(/\s+/).filter(Boolean);
    const lines = []; let current = '';
    for (const w of words) {
      const test = current ? current + ' ' + w : w;
      if (font.widthOfTextAtSize(test, size) > maxWidth && current) { lines.push(current); current = w; }
      else current = test;
    }
    if (current) lines.push(current);
    return lines;
  }
  function checkX(xCenter, yCenter, size) {
    const s = size || 9;
    page.drawText('X', { x: xCenter - s * 0.32, y: yCenter - s * 0.35, size: s, font: fontBold, color: rgb(0,0,0) });
  }
  async function drawSig(dataUrl, x, y, w, h) {
    if (!dataUrl) return;
    const bytes = Uint8Array.from(atob(dataUrl.split(',')[1]), c => c.charCodeAt(0));
    const img = await pdfDoc.embedPng(bytes);
    const dims = escalarFirmaCasillero(img, w, h);
    page.drawImage(img, { x, y, width: dims.width, height: dims.height });
  }

  config.campos.forEach(c => text(c.tipo === 'fecha' ? ddmmyyyy(datos[c.key]) : datos[c.key], c.x, c.y, 8));

  const t = config.tabla;
  config.tabla.filas.forEach((f, i) => {
    const it = datos.items[i] || {};
    // f.y0/f.y1 no vienen garantizados en un orden fijo (se copiaron tal
    // cual de la medición de las líneas de la grilla) — se normalizan acá
    // para no volver a mezclar cuál es el borde de arriba y cuál el de abajo.
    const yTop = Math.max(f.y0, f.y1), yBottom = Math.min(f.y0, f.y1);
    const yc = (yTop + yBottom) / 2;
    if (it.resultado === 'SI') checkX(t.xSI, yc, 8);
    else if (it.resultado === 'NO') checkX(t.xNO, yc, 8);
    else if (it.resultado === 'NA') checkX(t.xNA, yc, 8);
    if (it.observacion) {
      const lineH = 7.5;
      const obsAncho = (t.xResp || t.xFin) - t.xObs - 6;
      const maxLines = Math.max(1, Math.floor((yTop - yBottom - 3) / lineH));
      const lineas = wrapLines(it.observacion, obsAncho, 6.5).slice(0, maxLines);
      lineas.forEach((l, li) => text(l, t.xObs + 3, yTop - 8 - li * lineH, 6.5));
    }
    if (it.responsable && t.xResp) {
      // Algunos formatos (ej. Esmeril Angular) traen Responsable y Fecha
      // fusionados en una sola columna angosta — ahí no hay xFecha propio,
      // así que la fecha se agrega pegada al responsable en vez de perderse.
      const linea = it.fecha && !t.xFecha ? `${it.responsable} (${ddmmyyyy(it.fecha)})` : it.responsable;
      text(linea, t.xResp + 3, yc - 3, t.xFecha ? 6.5 : 5.5);
    }
    if (it.fecha && t.xFecha) text(ddmmyyyy(it.fecha), t.xFecha + 3, yc - 3, 6.5);
  });

  for (let i = 0; i < config.firmas.length; i++) {
    const cfg = config.firmas[i], fdat = datos.firmas[i] || {};
    text(fdat.nombre, cfg.xNombre, cfg.yNombre, cfg.sizeNombre || 8);
    if (cfg.xCargo) text(fdat.cargo, cfg.xCargo, cfg.yCargo, 8);
    if (cfg.xProfesion) text(fdat.profesion, cfg.xProfesion, cfg.yProfesion, 8);
    if (cfg.xFecha) text(ddmmyyyy(fdat.fecha), cfg.xFecha, cfg.yFecha, 8);
    await drawSig(fdat.firma, cfg.xFirma, cfg.yFirma, cfg.wFirma, cfg.hFirma);
  }

  const bytes = await pdfDoc.save();
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const up = await uploadFile(blob, 'Programa Personalizado', formato.codigo + '_' + (datos.obra || 'obra').replace(/\s+/g,'_') + '_' + datos.__fechaDia, 'pdf');
  return up.link;
}

// ── SGSST-PER-001 (Inspección/Observación de Seguridad) — motor propio:
// identificación + 9 checkboxes de tipo (single-select) + descripción
// libre sobre 5 líneas en blanco + tabla de 3 acciones correctivas +
// 3 firmas (Realizado por / Informado a / Cerrado por). Coordenadas
// medidas igual que CHECKLIST_GENERICO_CONFIG (pypdfium2, puntos PDF).
const INSPECCION_OBSERVACION_CONFIG = {
  campos: [
    { key: 'nombreCargo', label: 'Nombre y cargo (quien inspecciona)', x: 236, y: 660 },
    { key: 'fecha', label: 'Fecha', x: 90, y: 639, tipo: 'fecha' },
    { key: 'areaObra', label: 'Área / Obra', x: 410, y: 639 },
    { key: 'responsableArea', label: 'Responsable del área', x: 172, y: 617 },
  ],
  tipos: [
    { key: 'terreno', label: 'Inspección terreno', x: 216.1, y: 552.0 },
    { key: 'oficina', label: 'Inspección oficina', x: 396.8, y: 552.0 },
    { key: 'mAmbiente', label: 'Inspección M. Ambiente', x: 563.5, y: 552.0 },
    { key: 'maquinaria', label: 'Inspección maquinaria', x: 216.1, y: 531.4 },
    { key: 'trabajadores', label: 'Observación trabajadores', x: 396.8, y: 531.4 },
    { key: 'general', label: 'Inspección general', x: 563.5, y: 531.4 },
    { key: 'comedores', label: 'Inspección comedores', x: 216.1, y: 514.0 },
    { key: 'instalacionFaena', label: 'Inspección instalación de faena', x: 396.8, y: 514.0 },
    { key: 'otra', label: 'Otra', x: 563.5, y: 514.0 },
  ],
  descripcion: { x: 53, xFin: 575, filas: [
    { y0: 434.5, y1: 413.9 }, { y0: 413.9, y1: 393.3 }, { y0: 393.3, y1: 372.7 },
    { y0: 372.7, y1: 351.9 }, { y0: 351.9, y1: 331.5 },
  ] },
  acciones: {
    xDesc: 49.4, xPlazo: 323.3, xResp: 407.9, xEstado: 484.0, xFin: 581.2,
    filas: [ { y0: 249.7, y1: 229.1 }, { y0: 229.1, y1: 208.4 }, { y0: 208.4, y1: 187.9 } ],
  },
  firmas: [
    { key: 'realizado', label: 'Realizado por (firma)', xNombre: 60, yNombre: 152, xFirma: 55, yFirma: 92, wFirma: 165, hFirma: 35 },
    { key: 'informado', label: 'Informado a (nombre y firma)', xNombre: 236, yNombre: 152, xFirma: 231, yFirma: 128, wFirma: 145, hFirma: 30 },
    { key: 'cerrado', label: 'Cerrado por (nombre y firma)', xNombre: 389, yNombre: 152, xFirma: 384, yFirma: 92, wFirma: 190, hFirma: 35 },
  ],
};
function htmlFormularioInspeccionObservacion(a) {
  const c = INSPECCION_OBSERVACION_CONFIG;
  const camposHtml = c.campos.map(cf => `
    <div class="form-group"><label>${esc(cf.label)}</label>
      <input name="campo_${cf.key}" type="${cf.tipo === 'fecha' ? 'date' : 'text'}" value="${cf.tipo === 'fecha' ? esc(a.__fechaDia) : ''}">
    </div>`).join('');
  const tiposHtml = c.tipos.map(t => `
    <label style="display:flex;gap:8px;align-items:center;margin-bottom:8px;">
      <input type="radio" name="tipoInspeccion" value="${t.key}"> <span>${esc(t.label)}</span>
    </label>`).join('');
  const accionesHtml = c.acciones.filas.map((f, i) => `
    <div class="checklist-generico-item">
      <div class="checklist-generico-item-texto">Acción correctiva/preventiva ${i+1}</div>
      <input name="accion_${i}_descripcion" placeholder="Descripción">
      <div class="checklist-generico-item-fila2">
        <input name="accion_${i}_plazo" type="date" placeholder="Plazo de cumplimiento">
        <input name="accion_${i}_responsable" placeholder="Responsable">
      </div>
      <input name="accion_${i}_estado" placeholder="Estado (ej. Pendiente, En curso, Cerrado)">
    </div>`).join('');
  const firmasHtml = c.firmas.map((f, i) => `
    <div class="sec-label" style="margin-top:18px;">${esc(f.label)}</div>
    <div class="form-group"><label>Nombre</label><input name="firma_${i}_nombre"></div>
    <div class="form-group">
      <label>Firma</label>
      <div class="firma-box"><canvas id="firma-formato-${i}"></canvas></div>
      <div class="firma-actions"><button type="button" onclick="limpiarFirmaId('firma-formato-${i}')">Borrar firma</button></div>
    </div>`).join('');
  return `
    <div class="sec-label">Identificación</div>
    ${camposHtml}
    <div class="sec-label" style="margin-top:18px;">Tipo de inspección/observación</div>
    ${tiposHtml}
    <div class="sec-label" style="margin-top:18px;">Descripción</div>
    <div class="form-group"><textarea name="descripcion" rows="5" placeholder="Describe lo observado"></textarea></div>
    <div class="sec-label" style="margin-top:18px;">Recomendaciones y/o acciones correctivas/preventivas</div>
    ${accionesHtml}
    ${firmasHtml}
    <button class="btn-add" style="margin-top:16px;" onclick="guardarFormatoPrograma()">Generar documento y marcar día</button>`;
}
function recolectarInspeccionObservacion(body, a) {
  const c = INSPECCION_OBSERVACION_CONFIG;
  const val = (name) => (body.querySelector(`[name="${name}"]`) || {}).value || '';
  const datos = { obra: a.obra, __fechaDia: a.__fechaDia };
  c.campos.forEach(cf => { datos[cf.key] = val(`campo_${cf.key}`); });
  if (!datos.areaObra) datos.areaObra = a.obra;
  datos.tipoInspeccion = (body.querySelector('[name="tipoInspeccion"]:checked') || {}).value || '';
  datos.descripcion = (body.querySelector('[name="descripcion"]') || {}).value || '';
  datos.acciones = c.acciones.filas.map((f, i) => ({
    descripcion: val(`accion_${i}_descripcion`), plazo: val(`accion_${i}_plazo`),
    responsable: val(`accion_${i}_responsable`), estado: val(`accion_${i}_estado`),
  }));
  datos.firmas = c.firmas.map((f, i) => ({
    nombre: val(`firma_${i}_nombre`), firma: recolectarFirmaCanvas(`firma-formato-${i}`),
  }));
  return datos;
}
async function generarPdfInspeccionObservacion(datos) {
  const c = INSPECCION_OBSERVACION_CONFIG;
  const { PDFDocument, rgb, StandardFonts } = await cargarPdfLib();
  const templateBytes = await fetch('plantillas/programas/SGSST-PER-001_Inspeccion_Observacion.pdf').then(r => r.arrayBuffer());
  const pdfDoc = await PDFDocument.load(templateBytes);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const page = pdfDoc.getPages()[0];

  function text(str, x, y, size, bold) {
    if (!str) return;
    page.drawText(String(str), { x, y, size: size || 8, font: bold ? fontBold : font, color: rgb(0,0,0) });
  }
  function wrapLines(str, maxWidth, size) {
    const words = (str || '').split(/\s+/).filter(Boolean);
    const lines = []; let current = '';
    for (const w of words) {
      const test = current ? current + ' ' + w : w;
      if (font.widthOfTextAtSize(test, size) > maxWidth && current) { lines.push(current); current = w; }
      else current = test;
    }
    if (current) lines.push(current);
    return lines;
  }
  function checkX(xCenter, yCenter, size) {
    const s = size || 9;
    page.drawText('X', { x: xCenter - s * 0.32, y: yCenter - s * 0.35, size: s, font: fontBold, color: rgb(0,0,0) });
  }
  async function drawSig(dataUrl, x, y, w, h) {
    if (!dataUrl) return;
    const bytes = Uint8Array.from(atob(dataUrl.split(',')[1]), ch => ch.charCodeAt(0));
    const img = await pdfDoc.embedPng(bytes);
    const dims = escalarFirmaCasillero(img, w, h);
    page.drawImage(img, { x, y, width: dims.width, height: dims.height });
  }

  c.campos.forEach(cf => text(cf.tipo === 'fecha' ? ddmmyyyy(datos[cf.key]) : datos[cf.key], cf.x, cf.y, 8));

  const tipoSel = c.tipos.find(t => t.key === datos.tipoInspeccion);
  if (tipoSel) checkX(tipoSel.x, tipoSel.y, 8);

  // Descripción: se envuelve sobre las 5 líneas en blanco del PDF real.
  const lineasDesc = wrapLines(datos.descripcion, c.descripcion.xFin - c.descripcion.x - 4, 8.5).slice(0, c.descripcion.filas.length);
  lineasDesc.forEach((l, i) => {
    const f = c.descripcion.filas[i];
    text(l, c.descripcion.x, Math.max(f.y0, f.y1) - 8, 8.5);
  });

  // Tabla de acciones correctivas/preventivas (filas vacías se omiten).
  c.acciones.filas.forEach((f, i) => {
    const acc = datos.acciones[i] || {};
    if (!acc.descripcion && !acc.plazo && !acc.responsable && !acc.estado) return;
    const yTop = Math.max(f.y0, f.y1), yBottom = Math.min(f.y0, f.y1);
    const yc = (yTop + yBottom) / 2;
    if (acc.descripcion) {
      const lineH = 7.5;
      const maxLines = Math.max(1, Math.floor((yTop - yBottom - 3) / lineH));
      wrapLines(acc.descripcion, c.acciones.xPlazo - c.acciones.xDesc - 6, 6.5).slice(0, maxLines)
        .forEach((l, li) => text(l, c.acciones.xDesc + 3, yTop - 8 - li * lineH, 6.5));
    }
    if (acc.plazo) text(ddmmyyyy(acc.plazo), c.acciones.xPlazo + 3, yc - 3, 6.5);
    if (acc.responsable) text(acc.responsable, c.acciones.xResp + 3, yc - 3, 6.5);
    if (acc.estado) text(acc.estado, c.acciones.xEstado + 3, yc - 3, 6.5);
  });

  // Firmas (solo nombre + dibujo — este formato no trae Cargo/Fecha por firmante).
  c.firmas.forEach((f, i) => text((datos.firmas[i] || {}).nombre, f.xNombre, f.yNombre, 7));
  for (let i = 0; i < c.firmas.length; i++) {
    await drawSig((datos.firmas[i] || {}).firma, c.firmas[i].xFirma, c.firmas[i].yFirma, c.firmas[i].wFirma, c.firmas[i].hFirma);
  }

  const bytes = await pdfDoc.save();
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const up = await uploadFile(blob, 'Programa Personalizado', 'SGSST-PER-001_' + (datos.obra || 'obra').replace(/\s+/g,'_') + '_' + datos.__fechaDia, 'pdf');
  return up.link;
}

// ── SGSST-PER-003 (Observación de Conducta) — motor propio: encabezado con
// firma chica del observador + identificación del trabajador observado +
// dos bloques de texto libre (Observaciones/Recomendaciones, envueltos
// sobre las líneas en blanco reales) + firma grande del trabajador (toma
// de conocimiento) + tabla de seguimiento (hasta 4 filas nota+fecha). Esta
// plantilla es tamaño A4 (595.2×841.8), a diferencia de las demás (Carta) —
// no cambia nada del código, las coordenadas ya vienen medidas para esa hoja.
const OBSERVACION_CONDUCTA_CONFIG = {
  campos: [
    { key: 'proyecto', label: 'Proyecto', x: 138, y: 692 },
    { key: 'realizadoPor', label: 'Realizado por', x: 138, y: 677 },
    { key: 'cargoRealiza', label: 'Cargo (de quien realiza)', x: 347, y: 677 },
    { key: 'area', label: 'Área', x: 138, y: 663 },
    { key: 'fecha', label: 'Fecha', x: 347, y: 663, tipo: 'fecha' },
    { key: 'lugar', label: 'Lugar', x: 138, y: 647 },
  ],
  trabajador: {
    nombre: { key: 'nombreTrabajador', label: 'Nombre del trabajador observado', x: 138, y: 594 },
    cargo: { key: 'cargoTrabajador', label: 'Cargo', x: 138, y: 578 },
    especialidad: { key: 'especialidadTrabajador', label: 'Especialidad', x: 90, y: 563.5 },
  },
  observaciones: { x: 22, xFin: 573, filas: Array.from({length: 11}, (_, i) => ({ y0: 542.3 - i*12.6, y1: 542.3 - (i+1)*12.6 })) },
  recomendaciones: { x: 22, xFin: 573, filas: Array.from({length: 8}, (_, i) => ({ y0: 387.3 - i*15.9, y1: 387.3 - (i+1)*15.9 })) },
  firmaRealiza: { x: 347, y: 645, w: 90, h: 13 },
  firmaTrabajador: { x: 370, y: 232, w: 185, h: 26 },
  seguimiento: {
    xNota: 22, xFecha: 460,
    filas: [ { y0: 195.9, y1: 178.1 }, { y0: 178.1, y1: 162.2 }, { y0: 162.2, y1: 146.4 }, { y0: 146.4, y1: 126.8 } ],
  },
};
function htmlFormularioObservacionConducta(a) {
  const c = OBSERVACION_CONDUCTA_CONFIG;
  const camposHtml = c.campos.map(cf => `
    <div class="form-group"><label>${esc(cf.label)}</label>
      <input name="campo_${cf.key}" type="${cf.tipo === 'fecha' ? 'date' : 'text'}" value="${cf.tipo === 'fecha' ? esc(a.__fechaDia) : ''}">
    </div>`).join('');
  const seguimientoHtml = c.seguimiento.filas.map((f, i) => `
    <div class="checklist-generico-item-fila2" style="margin-bottom:8px;">
      <input name="seguimiento_${i}_nota" placeholder="Seguimiento ${i+1}">
      <input name="seguimiento_${i}_fecha" type="date">
    </div>`).join('');
  return `
    <div class="sec-label">Identificación</div>
    ${camposHtml}
    <div class="form-group">
      <label>Firma de quien realiza (chica en el encabezado)</label>
      <div class="firma-box"><canvas id="firma-formato-0"></canvas></div>
      <div class="firma-actions"><button type="button" onclick="limpiarFirmaId('firma-formato-0')">Borrar firma</button></div>
    </div>
    <div class="sec-label" style="margin-top:18px;">Trabajador observado</div>
    <div class="form-group"><label>${esc(c.trabajador.nombre.label)}</label><input name="campo_nombreTrabajador"></div>
    <div class="form-group"><label>${esc(c.trabajador.cargo.label)}</label><input name="campo_cargoTrabajador"></div>
    <div class="form-group"><label>${esc(c.trabajador.especialidad.label)}</label><input name="campo_especialidadTrabajador"></div>
    <div class="sec-label" style="margin-top:18px;">Observaciones</div>
    <div class="form-group"><textarea name="observaciones" rows="5" placeholder="Qué se observó (conducta positiva o negativa)"></textarea></div>
    <div class="sec-label" style="margin-top:18px;">Recomendaciones</div>
    <div class="form-group"><textarea name="recomendaciones" rows="4" placeholder="Recomendaciones para el trabajador"></textarea></div>
    <div class="sec-label" style="margin-top:18px;">Toma de conocimiento — firma del trabajador</div>
    <div class="form-group">
      <div class="firma-box"><canvas id="firma-formato-1"></canvas></div>
      <div class="firma-actions"><button type="button" onclick="limpiarFirmaId('firma-formato-1')">Borrar firma</button></div>
    </div>
    <div class="sec-label" style="margin-top:18px;">Seguimiento (opcional)</div>
    ${seguimientoHtml}
    <button class="btn-add" style="margin-top:16px;" onclick="guardarFormatoPrograma()">Generar documento y marcar día</button>`;
}
function recolectarObservacionConducta(body, a) {
  const c = OBSERVACION_CONDUCTA_CONFIG;
  const val = (name) => (body.querySelector(`[name="${name}"]`) || {}).value || '';
  const datos = { obra: a.obra, __fechaDia: a.__fechaDia };
  c.campos.forEach(cf => { datos[cf.key] = val(`campo_${cf.key}`); });
  if (!datos.proyecto) datos.proyecto = a.obra;
  datos.nombreTrabajador = val('campo_nombreTrabajador');
  datos.cargoTrabajador = val('campo_cargoTrabajador');
  datos.especialidadTrabajador = val('campo_especialidadTrabajador');
  datos.observaciones = val('observaciones');
  datos.recomendaciones = val('recomendaciones');
  datos.firmaRealiza = recolectarFirmaCanvas('firma-formato-0');
  datos.firmaTrabajador = recolectarFirmaCanvas('firma-formato-1');
  datos.seguimiento = c.seguimiento.filas.map((f, i) => ({ nota: val(`seguimiento_${i}_nota`), fecha: val(`seguimiento_${i}_fecha`) }));
  return datos;
}
async function generarPdfObservacionConducta(datos) {
  const c = OBSERVACION_CONDUCTA_CONFIG;
  const { PDFDocument, rgb, StandardFonts } = await cargarPdfLib();
  const templateBytes = await fetch('plantillas/programas/SGSST-PER-003_Observacion_de_Conducta.pdf').then(r => r.arrayBuffer());
  const pdfDoc = await PDFDocument.load(templateBytes);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const page = pdfDoc.getPages()[0];

  function text(str, x, y, size) {
    if (!str) return;
    page.drawText(String(str), { x, y, size: size || 8, font, color: rgb(0,0,0) });
  }
  function wrapLines(str, maxWidth, size) {
    const words = (str || '').split(/\s+/).filter(Boolean);
    const lines = []; let current = '';
    for (const w of words) {
      const test = current ? current + ' ' + w : w;
      if (font.widthOfTextAtSize(test, size) > maxWidth && current) { lines.push(current); current = w; }
      else current = test;
    }
    if (current) lines.push(current);
    return lines;
  }
  function textoEnLineas(str, cfg, size) {
    wrapLines(str, cfg.xFin - cfg.x - 4, size).slice(0, cfg.filas.length)
      .forEach((l, i) => text(l, cfg.x, Math.max(cfg.filas[i].y0, cfg.filas[i].y1) - (size + 2), size));
  }
  async function drawSig(dataUrl, x, y, w, h) {
    if (!dataUrl) return;
    const bytes = Uint8Array.from(atob(dataUrl.split(',')[1]), ch => ch.charCodeAt(0));
    const img = await pdfDoc.embedPng(bytes);
    const dims = escalarFirmaCasillero(img, w, h);
    page.drawImage(img, { x, y, width: dims.width, height: dims.height });
  }

  c.campos.forEach(cf => text(cf.tipo === 'fecha' ? ddmmyyyy(datos[cf.key]) : datos[cf.key], cf.x, cf.y, 8));
  text(datos.nombreTrabajador, c.trabajador.nombre.x, c.trabajador.nombre.y, 8);
  text(datos.cargoTrabajador, c.trabajador.cargo.x, c.trabajador.cargo.y, 8);
  text(datos.especialidadTrabajador, c.trabajador.especialidad.x, c.trabajador.especialidad.y, 8);

  textoEnLineas(datos.observaciones, c.observaciones, 8);
  textoEnLineas(datos.recomendaciones, c.recomendaciones, 8);

  await drawSig(datos.firmaRealiza, c.firmaRealiza.x, c.firmaRealiza.y, c.firmaRealiza.w, c.firmaRealiza.h);
  await drawSig(datos.firmaTrabajador, c.firmaTrabajador.x, c.firmaTrabajador.y, c.firmaTrabajador.w, c.firmaTrabajador.h);

  c.seguimiento.filas.forEach((f, i) => {
    const s = datos.seguimiento[i] || {};
    const yc = (Math.max(f.y0,f.y1) + Math.min(f.y0,f.y1)) / 2;
    if (s.nota) text(s.nota, c.seguimiento.xNota + 2, yc - 3, 7.5);
    if (s.fecha) text(ddmmyyyy(s.fecha), c.seguimiento.xFecha + 2, yc - 3, 7.5);
  });

  const bytes = await pdfDoc.save();
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const up = await uploadFile(blob, 'Programa Personalizado', 'SGSST-PER-003_' + (datos.obra || 'obra').replace(/\s+/g,'_') + '_' + datos.__fechaDia, 'pdf');
  return up.link;
}

// ── SGSST-PER-005 (Inspección de EPP) — motor propio: matriz de hasta 10
// trabajadores × 9 tipos de EPP (columnas USA/ESTADO cada uno) + Realizada
// por / Revisado por (con firma) + Observaciones. Plantilla apaisada
// (792×612) — no cambia nada del código, las coordenadas ya vienen medidas
// para esa orientación.
const INSPECCION_EPP_CONFIG = {
  filasTrabajador: 11,
  xNombre: 58, xCargo: 148,
  epp: [
    { key: 'casco', label: 'Casco', xUsa: 211.85, xEstado: 241.95 },
    { key: 'zapatos', label: 'Zapatos', xUsa: 276.3, xEstado: 312.35 },
    { key: 'guantes', label: 'Guantes', xUsa: 347.9, xEstado: 381.35 },
    { key: 'antiparra', label: 'Antiparra', xUsa: 409.9, xEstado: 439.95 },
    { key: 'protAudit', label: 'Protector auditivo', xUsa: 469.5, xEstado: 497.2 },
    { key: 'arnes', label: 'Arnés de seguridad', xUsa: 526.7, xEstado: 557.8 },
    { key: 'caboVida', label: 'Cabo de vida', xUsa: 588.75, xEstado: 617.65 },
    { key: 'respirador', label: 'Respirador', xUsa: 646.55, xEstado: 676.65 },
    { key: 'filtros', label: 'Filtros', xUsa: 713.2, xEstado: 750.65 },
  ],
  filas: [
    { y0: 479.0, y1: 455.5 }, { y0: 455.5, y1: 432.0 }, { y0: 432.0, y1: 408.5 }, { y0: 408.5, y1: 384.9 },
    { y0: 384.9, y1: 361.5 }, { y0: 361.5, y1: 337.9 }, { y0: 337.9, y1: 314.5 }, { y0: 314.5, y1: 290.9 },
    { y0: 290.9, y1: 267.5 }, { y0: 267.5, y1: 243.9 }, { y0: 243.9, y1: 220.5 },
  ],
  realizadaPor: { xNombre: 110, yNombre: 166, xCargo: 68, yCargo: 154, xFirma: 28, yFirma: 105, wFirma: 100, hFirma: 40, xFecha: 170, yFecha: 97 },
  revisadoPor: { xNombre: 340, yNombre: 166, xCargo: 300, yCargo: 154, xFirma: 262, yFirma: 105, wFirma: 95, hFirma: 40, xFecha: 398, yFecha: 97 },
  // El label "OBSERVACIONES:" está impreso a y≈163.7-170.5. Debajo hay dos
  // líneas horizontales de la tabla que cruzan TODO el ancho (son el borde
  // de las filas "CARGO:"/"FIRMA" de las otras dos columnas, a y=149.4 y
  // y=92.2) — si el texto las cruza queda con una línea encima (se ve
  // tachado). Las filas de acá saltan esas dos alturas a propósito.
  observaciones: { x: 456, xFin: 765, filas: [
    { y0: 149.4, y1: 135.4 }, { y0: 135.4, y1: 121.4 }, { y0: 121.4, y1: 107.4 }, { y0: 107.4, y1: 93.4 },
    { y0: 92.2, y1: 78.2 }, { y0: 78.2, y1: 64.2 }, { y0: 64.2, y1: 50.2 }, { y0: 50.2, y1: 36.2 },
  ] },
};
// Cada EPP por trabajador es un solo select: si no se registra queda vacío
// (no se dibuja nada), "Usa - Bueno/Regular/Malo" marca USA=S y ESTADO con
// la letra correspondiente, "No usa" marca solo USA=N.
const OPCIONES_ESTADO_EPP = [
  { value: '', label: '—' },
  { value: 'usaB', label: 'Usa — Bueno' },
  { value: 'usaR', label: 'Usa — Regular' },
  { value: 'usaM', label: 'Usa — Malo' },
  { value: 'no', label: 'No usa' },
];
function htmlFormularioInspeccionEpp(a) {
  const c = INSPECCION_EPP_CONFIG;
  const filaTrabajadorHtml = (i) => `
    <div class="checklist-generico-item">
      <div class="checklist-generico-item-texto">Trabajador ${i+1}</div>
      <div class="checklist-generico-item-fila2">
        <input name="trab_${i}_nombre" placeholder="Nombre">
        <input name="trab_${i}_cargo" placeholder="Cargo">
      </div>
      ${c.epp.map(e => `
      <div class="form-group" style="margin-top:6px;">
        <label>${esc(e.label)}</label>
        <select name="trab_${i}_epp_${e.key}">
          ${OPCIONES_ESTADO_EPP.map(o => `<option value="${o.value}">${esc(o.label)}</option>`).join('')}
        </select>
      </div>`).join('')}
    </div>`;
  const filasHtml = Array.from({length: c.filasTrabajador}, (_, i) => filaTrabajadorHtml(i)).join('');
  return `
    <div class="sec-label">Trabajadores inspeccionados</div>
    <div class="card-sub card-sub--wrap" style="padding:6px 2px;">Deja el nombre en blanco en los trabajadores que no correspondan — se omiten al generar el documento.</div>
    ${filasHtml}
    <div class="sec-label" style="margin-top:18px;">Realizada por</div>
    <div class="form-group"><label>Nombre</label><input name="realizadaPor_nombre"></div>
    <div class="form-group"><label>Cargo</label><input name="realizadaPor_cargo"></div>
    <div class="form-group">
      <label>Firma</label>
      <div class="firma-box"><canvas id="firma-formato-0"></canvas></div>
      <div class="firma-actions"><button type="button" onclick="limpiarFirmaId('firma-formato-0')">Borrar firma</button></div>
    </div>
    <div class="sec-label" style="margin-top:18px;">Revisado por</div>
    <div class="form-group"><label>Nombre</label><input name="revisadoPor_nombre"></div>
    <div class="form-group"><label>Cargo</label><input name="revisadoPor_cargo"></div>
    <div class="form-group">
      <label>Firma</label>
      <div class="firma-box"><canvas id="firma-formato-1"></canvas></div>
      <div class="firma-actions"><button type="button" onclick="limpiarFirmaId('firma-formato-1')">Borrar firma</button></div>
    </div>
    <div class="sec-label" style="margin-top:18px;">Observaciones</div>
    <div class="form-group"><textarea name="observaciones" rows="4"></textarea></div>
    <button class="btn-add" style="margin-top:16px;" onclick="guardarFormatoPrograma()">Generar documento y marcar día</button>`;
}
function recolectarInspeccionEpp(body, a) {
  const c = INSPECCION_EPP_CONFIG;
  const val = (name) => (body.querySelector(`[name="${name}"]`) || {}).value || '';
  const datos = { obra: a.obra, __fechaDia: a.__fechaDia };
  datos.trabajadores = Array.from({length: c.filasTrabajador}, (_, i) => ({
    nombre: val(`trab_${i}_nombre`), cargo: val(`trab_${i}_cargo`),
    epp: Object.fromEntries(c.epp.map(e => [e.key, val(`trab_${i}_epp_${e.key}`)])),
  }));
  datos.realizadaPorNombre = val('realizadaPor_nombre');
  datos.realizadaPorCargo = val('realizadaPor_cargo');
  datos.revisadoPorNombre = val('revisadoPor_nombre');
  datos.revisadoPorCargo = val('revisadoPor_cargo');
  datos.firmaRealizada = recolectarFirmaCanvas('firma-formato-0');
  datos.firmaRevisado = recolectarFirmaCanvas('firma-formato-1');
  datos.observaciones = val('observaciones');
  return datos;
}
async function generarPdfInspeccionEpp(datos) {
  const c = INSPECCION_EPP_CONFIG;
  const { PDFDocument, rgb, StandardFonts } = await cargarPdfLib();
  const templateBytes = await fetch('plantillas/programas/SGSST-PER-005_Inspeccion_de_EPP.pdf').then(r => r.arrayBuffer());
  const pdfDoc = await PDFDocument.load(templateBytes);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const page = pdfDoc.getPages()[0];

  function text(str, x, y, size) {
    if (!str) return;
    page.drawText(String(str), { x, y, size: size || 7.5, font, color: rgb(0,0,0) });
  }
  function letra(x, yCenter, ch, size) {
    const s = size || 7.5;
    page.drawText(ch, { x: x - s * 0.3, y: yCenter - s * 0.35, size: s, font: fontBold, color: rgb(0,0,0) });
  }
  function wrapLines(str, maxWidth, size) {
    const words = (str || '').split(/\s+/).filter(Boolean);
    const lines = []; let current = '';
    for (const w of words) {
      const test = current ? current + ' ' + w : w;
      if (font.widthOfTextAtSize(test, size) > maxWidth && current) { lines.push(current); current = w; }
      else current = test;
    }
    if (current) lines.push(current);
    return lines;
  }
  async function drawSig(dataUrl, x, y, w, h) {
    if (!dataUrl) return;
    const bytes = Uint8Array.from(atob(dataUrl.split(',')[1]), ch => ch.charCodeAt(0));
    const img = await pdfDoc.embedPng(bytes);
    const dims = escalarFirmaCasillero(img, w, h);
    page.drawImage(img, { x, y, width: dims.width, height: dims.height });
  }

  c.filas.forEach((f, i) => {
    const t = datos.trabajadores[i];
    if (!t || !t.nombre) return;
    const yTop = Math.max(f.y0, f.y1), yBottom = Math.min(f.y0, f.y1), yc = (yTop + yBottom) / 2;
    text(t.nombre, c.xNombre, yc - 3, 7.5);
    text(t.cargo, c.xCargo, yc - 3, 7.5);
    c.epp.forEach(e => {
      const v = t.epp[e.key];
      if (!v) return;
      if (v === 'no') { letra(e.xUsa, yc, 'N'); return; }
      letra(e.xUsa, yc, 'S');
      letra(e.xEstado, yc, v === 'usaB' ? 'B' : v === 'usaR' ? 'R' : 'M');
    });
  });

  text(datos.realizadaPorNombre, c.realizadaPor.xNombre, c.realizadaPor.yNombre, 7.5);
  text(datos.realizadaPorCargo, c.realizadaPor.xCargo, c.realizadaPor.yCargo, 7.5);
  await drawSig(datos.firmaRealizada, c.realizadaPor.xFirma, c.realizadaPor.yFirma, c.realizadaPor.wFirma, c.realizadaPor.hFirma);
  text(ddmmyyyy(datos.__fechaDia), c.realizadaPor.xFecha, c.realizadaPor.yFecha, 7.5);

  text(datos.revisadoPorNombre, c.revisadoPor.xNombre, c.revisadoPor.yNombre, 7.5);
  text(datos.revisadoPorCargo, c.revisadoPor.xCargo, c.revisadoPor.yCargo, 7.5);
  await drawSig(datos.firmaRevisado, c.revisadoPor.xFirma, c.revisadoPor.yFirma, c.revisadoPor.wFirma, c.revisadoPor.hFirma);
  text(ddmmyyyy(datos.__fechaDia), c.revisadoPor.xFecha, c.revisadoPor.yFecha, 7.5);

  wrapLines(datos.observaciones, c.observaciones.xFin - c.observaciones.x - 4, 7.5).slice(0, c.observaciones.filas.length)
    .forEach((l, i) => text(l, c.observaciones.x, Math.max(c.observaciones.filas[i].y0, c.observaciones.filas[i].y1) - 9, 7.5));

  const bytes = await pdfDoc.save();
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const up = await uploadFile(blob, 'Programa Personalizado', 'SGSST-PER-005_' + (datos.obra || 'obra').replace(/\s+/g,'_') + '_' + datos.__fechaDia, 'pdf');
  return up.link;
}

// ── SGSST-PER-006 (Autorización de Trabajos en Altura) — motor propio, 2
// páginas. Página 1: información general + autorización/responsable (con
// firma) + altura a la que trabajará (selección única) + EPP y Lista de
// Verificación (S/N por ítem, comparten columna) + Peligros Potenciales y
// Sistema de Acceso (checkboxes múltiples, comparten filas de la grilla) +
// Condiciones Meteorológicas y Evaluación de Riesgos (selección única en
// una sola fila cada una) + Medidas Correctivas (9 líneas de texto libre)
// + Finalización del Trabajo (selección única) + Fecha/Periodo de validez.
// Página 2: roster de hasta 19 trabajadores autorizados (nombre, RUT,
// examen de altura S/N, cargo, firma). Plantilla apaisada (841.8×595.2) en
// ambas páginas — coordenadas medidas con pypdfium2 sobre el PDF real.
const AUTORIZACION_ALTURA_CONFIG = {
  campos: [
    { key: 'ubicacion', x: 15, y: 506, w: 224 },
    { key: 'area', x: 270, y: 507, w: 161 },
  ],
  descripcion: { x: 15, y: 472, w: 416 },
  procedimiento: { x: 136, y: 464, w: 295 },
  checkList: { x: 480, y: 464, w: 287 },
  autorizadaPor: { xNombre: 483, yNombre: 521, xFirma: 612, yFirma: 510, wFirma: 145, hFirma: 5 },
  responsableEjecutar: { xNombre: 513, yNombre: 502, xFirma: 612, yFirma: 500, wFirma: 145, hFirma: 4 },
  altura: [
    { key: 'op18', label: '1.8 mts', x: 587.25, y: 484.7 },
    { key: 'op6', label: '< a 6 mts', x: 737.5, y: 484.7 },
    { key: 'op5', label: '> a 5 mts', x: 587.25, y: 474.9 },
    { key: 'otros', label: 'Otros', x: 737.5, y: 474.9 },
  ],
  eppCols: { xS: 337.3, xN: 356.0 },
  epp: [
    { key: 'casco', label: 'Casco- barbiquejo', y0: 405.1, y1: 393.1 },
    { key: 'lentes', label: 'Lentes de seguridad', y0: 393.1, y1: 381.1 },
    { key: 'protectorAuditivo', label: 'Protector auditivo', y0: 381.1, y1: 369.1 },
    { key: 'arnes', label: 'Arnés de seguridad con su cabo de vida doble', y0: 369.1, y1: 357.1 },
    { key: 'lineaVida', label: 'Linea de vida', y0: 357.1, y1: 347.3 },
    { key: 'guantes', label: 'Guantes de seguridad', y0: 347.3, y1: 333.7 },
  ],
  peligrosFilas: [
    { y0: 417.0, y1: 405.1 }, { y0: 405.1, y1: 393.1 }, { y0: 393.1, y1: 381.1 }, { y0: 381.1, y1: 369.1 },
    { y0: 369.1, y1: 357.1 }, { y0: 357.1, y1: 347.3 }, { y0: 347.3, y1: 333.7 },
  ],
  peligrosIzq: { x: 527.3, items: [
    { key: 'choque', label: 'Choque o golpes contra objetos' },
    { key: 'caidaDistinto', label: 'Caida distinto nivel' },
    { key: 'caidaMismo', label: 'Caida mismo nivel' },
    { key: 'caidaObjetos', label: 'Caida de objetos' },
    { key: 'pisadaObjetos', label: 'Pisada sobre objetos' },
    { key: 'contactoLinea', label: 'Contacto con linea energizada' },
    { key: 'exposicionUV', label: 'Exposicion a radiación UV' },
  ] },
  peligrosDer: { x: 737.5, items: [
    { key: 'cortesPor', label: 'Cortes por' },
    { key: 'caidaEstructura', label: 'Caida de estructura' },
    { key: 'proyeccionParticulas', label: 'Proyección de particulas' },
    { key: 'atrapamiento', label: 'Atrapamiento por o entre objetos' },
    { key: 'sobreesfuerzo', label: 'Sobreesfuerzo' },
    { key: 'contactoCon', label: 'Contacto con' },
    { key: 'otros', label: 'Otros' },
  ] },
  listaSistemaFilas: [
    { y0: 308.1, y1: 295.5 }, { y0: 295.5, y1: 281.1 }, { y0: 281.1, y1: 271.3 }, { y0: 271.3, y1: 261.5 },
    { y0: 261.5, y1: 251.7 }, { y0: 251.7, y1: 241.9 }, { y0: 241.9, y1: 232.1 }, { y0: 232.1, y1: 222.3 },
    { y0: 222.3, y1: 212.5 },
  ],
  listaCols: { xS: 337.3, xN: 356.0 },
  // El ítem 8 de la grilla (banda 232.1-222.3) queda vacío para esta lista
  // (no tiene ítem propio ahí, "otros" cae en la banda 9 junto con Sistema
  // de Acceso) — por eso hay un `null` en la posición 8.
  lista: [
    { key: 'herramienta', label: 'Herramienta y equipo adecuados para el trabajo' },
    { key: 'andamiosTablones', label: 'Andamios-tablones-escaleras' },
    { key: 'conocimientoEquipo', label: 'Conocimiento del equipo de trabajo y procedimiento' },
    { key: 'aplicacionBloqueo', label: 'Aplicación del procedimiento de bloqueo y etiquetado' },
    { key: 'lugarLineaVida', label: 'Lugar de trabajo puede asegurarse con una linea de vida' },
    { key: 'estadoHerramientas', label: 'Estado de herramientas estan en buen estado' },
    { key: 'arnesCaboVida', label: 'Arnes de seguridad- cabo de vida' },
    null,
    { key: 'otros', label: 'otros' },
  ],
  sistemaCol: { x: 587.25 },
  sistemaAcceso: [
    { key: 'escalerasFijasGato', label: 'Escaleras fijas tipo gato' },
    { key: 'escalerasPortatilesExt', label: 'Escaleras portatiles de extensión' },
    { key: 'escaleraTijera', label: 'Escalera portatil de tijera' },
    { key: 'elevador', label: 'Elevador electrico/ hidraulico' },
    { key: 'andamioTubular', label: 'Andamio tubular' },
    { key: 'andamioColgante', label: 'Andamio colgante' },
    { key: 'andamioEuro', label: 'Andamio euro' },
    { key: 'escalerasFijasEstruct', label: 'Escaleras fijas estructurales' },
    { key: 'otros', label: 'Otros' },
  ],
  meteorologicasY: 197.8,
  meteorologicas: [
    { key: 'lluvia', label: 'LLUVIA INTENSA', x: 337.3 },
    { key: 'vientos', label: 'VIENTOS FUERTES', x: 445.4 },
    { key: 'granizos', label: 'GRANISOS', x: 527.3 },
    { key: 'otras', label: 'OTRAS', x: 737.5 },
  ],
  evaluacionRiesgoY: 178.15,
  evaluacionRiesgo: [
    { key: 'aceptable', label: 'ACEPTABLE', x: 337.3 },
    { key: 'moderado', label: 'MODERADO', x: 445.4 },
    { key: 'alto', label: 'ALTO', x: 527.3 },
    { key: 'muyAlto', label: 'MUY ALTO', x: 737.5 },
  ],
  medidas: { filas: [
    { x: 147, y: 156 }, { x: 15, y: 146.2 }, { x: 15, y: 136.5 }, { x: 15, y: 126.7 },
    { x: 15, y: 116.8 }, { x: 15, y: 107.0 }, { x: 15, y: 97.2 }, { x: 15, y: 87.4 }, { x: 15, y: 77.6 },
  ] },
  finalizacionY: 40.9,
  finalizacion: [
    { key: 'completado', label: 'COMPLETADO', x: 32.6 },
    { key: 'cancelado', label: 'CANCELADO', x: 192.85 },
    { key: 'suspendido', label: 'SUSPENDIDO', x: 356.0 },
  ],
  fechaValidez: { x: 460, y: 30 },
  periodoValidez: { x: 618, y: 30 },
  trabajadores: {
    filas: 19,
    xNombre: 94, xRut: 283, xExamenSI: 393.2, xExamenNO: 452.1, xCargo: 487,
    xFirma: 618, wFirma: 114, hFirma: 7,
    filasY: [
      { y0: 498.8, y1: 477.0 }, { y0: 477.0, y1: 455.1 }, { y0: 455.1, y1: 433.4 }, { y0: 433.4, y1: 411.5 },
      { y0: 411.5, y1: 389.7 }, { y0: 389.7, y1: 367.9 }, { y0: 367.9, y1: 346.1 }, { y0: 346.1, y1: 324.3 },
      { y0: 324.3, y1: 302.5 }, { y0: 302.5, y1: 280.7 }, { y0: 280.7, y1: 258.9 }, { y0: 258.9, y1: 237.1 },
      { y0: 237.1, y1: 215.3 }, { y0: 215.3, y1: 193.5 }, { y0: 193.5, y1: 171.6 }, { y0: 171.6, y1: 149.9 },
      { y0: 149.9, y1: 128.1 }, { y0: 128.1, y1: 105.6 }, { y0: 105.6, y1: 83.2 },
    ],
  },
};
function htmlFormularioAutorizacionAltura(a) {
  const c = AUTORIZACION_ALTURA_CONFIG;
  const checkboxRow = (name, label) => `
    <label style="display:flex;gap:8px;align-items:center;margin-bottom:6px;">
      <input type="checkbox" name="${name}"> <span>${esc(label)}</span>
    </label>`;
  const radioRow = (name, value, label) => `
    <label style="display:flex;gap:8px;align-items:center;margin-bottom:6px;">
      <input type="radio" name="${name}" value="${value}"> <span>${esc(label)}</span>
    </label>`;
  const siNoSelect = (name) => `
    <select name="${name}">
      <option value="">—</option>
      <option value="si">Sí</option>
      <option value="no">No</option>
    </select>`;
  const eppHtml = c.epp.map(e => `
    <div class="form-group" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
      <label style="margin:0;">${esc(e.label)}</label>${siNoSelect('epp_' + e.key)}
    </div>`).join('');
  const listaHtml = c.lista.filter(Boolean).map(it => `
    <div class="form-group" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
      <label style="margin:0;">${esc(it.label)}</label>${siNoSelect('lista_' + it.key)}
    </div>`).join('');
  const sistemaHtml = c.sistemaAcceso.map(it => checkboxRow('sistema_' + it.key, it.label)).join('');
  const peligrosHtml = [...c.peligrosIzq.items, ...c.peligrosDer.items].map(it => checkboxRow('peligro_' + it.key, it.label)).join('');
  const meteoHtml = c.meteorologicas.map(it => checkboxRow('meteo_' + it.key, it.label)).join('');
  const riesgoHtml = c.evaluacionRiesgo.map(it => radioRow('evaluacionRiesgo', it.key, it.label)).join('');
  const alturaHtml = c.altura.map(it => radioRow('altura', it.key, it.label)).join('');
  const finalHtml = c.finalizacion.map(it => radioRow('finalizacion', it.key, it.label)).join('');
  const trabHtml = Array.from({length: c.trabajadores.filas}, (_, i) => `
    <div class="checklist-generico-item">
      <div class="checklist-generico-item-texto">Trabajador ${i+1}</div>
      <div class="checklist-generico-item-fila2">
        <input name="trab_${i}_nombre" placeholder="Nombre">
        <input name="trab_${i}_rut" placeholder="RUT">
      </div>
      <div class="checklist-generico-item-fila2">
        <input name="trab_${i}_cargo" placeholder="Cargo">
        <select name="trab_${i}_examen">
          <option value="">Examen de altura — sin registrar</option>
          <option value="si">Examen de altura — Sí</option>
          <option value="no">Examen de altura — No</option>
        </select>
      </div>
      <div class="form-group">
        <label>Firma</label>
        <div class="firma-box"><canvas id="firma-trab-${i}"></canvas></div>
        <div class="firma-actions"><button type="button" onclick="limpiarFirmaId('firma-trab-${i}')">Borrar firma</button></div>
      </div>
    </div>`).join('');
  return `
    <div class="sec-label">Información general</div>
    <div class="form-group"><label>Ubicación del trabajo</label><input name="ubicacion"></div>
    <div class="form-group"><label>Área</label><input name="area"></div>
    <div class="form-group"><label>Descripción de actividades a realizar</label><input name="descripcion"></div>
    <div class="sec-label" style="margin-top:12px;">Altura a la que trabajará</div>
    ${alturaHtml}
    <div class="form-group" style="margin-top:8px;"><label>Procedimiento de trabajo seguro</label><input name="procedimiento"></div>
    <div class="form-group"><label>Check list</label><input name="checkList"></div>
    <div class="sec-label" style="margin-top:18px;">Autorizada por</div>
    <div class="form-group"><label>Nombre</label><input name="autorizadaPorNombre"></div>
    <div class="form-group">
      <label>Firma</label>
      <div class="firma-box"><canvas id="firma-formato-0"></canvas></div>
      <div class="firma-actions"><button type="button" onclick="limpiarFirmaId('firma-formato-0')">Borrar firma</button></div>
    </div>
    <div class="sec-label" style="margin-top:18px;">Responsable a ejecutar</div>
    <div class="form-group"><label>Nombre</label><input name="responsableEjecutarNombre"></div>
    <div class="form-group">
      <label>Firma</label>
      <div class="firma-box"><canvas id="firma-formato-1"></canvas></div>
      <div class="firma-actions"><button type="button" onclick="limpiarFirmaId('firma-formato-1')">Borrar firma</button></div>
    </div>
    <div class="sec-label" style="margin-top:18px;">Elementos de protección personal (S/N)</div>
    ${eppHtml}
    <div class="sec-label" style="margin-top:18px;">Peligros potenciales (marca todos los que apliquen)</div>
    ${peligrosHtml}
    <div class="sec-label" style="margin-top:18px;">Lista de verificación (S/N)</div>
    ${listaHtml}
    <div class="sec-label" style="margin-top:18px;">Sistema de acceso (marca todos los que apliquen)</div>
    ${sistemaHtml}
    <div class="sec-label" style="margin-top:18px;">Condiciones meteorológicas (marca todas las que apliquen)</div>
    ${meteoHtml}
    <div class="sec-label" style="margin-top:18px;">Evaluación de los riesgos</div>
    ${riesgoHtml}
    <div class="sec-label" style="margin-top:18px;">Medidas correctivas</div>
    <div class="form-group"><textarea name="medidasCorrectivas" rows="5" placeholder="Se reparte automáticamente en las 9 líneas del documento"></textarea></div>
    <div class="sec-label" style="margin-top:18px;">Finalización del trabajo</div>
    ${finalHtml}
    <div class="form-group"><label>Fecha de validez</label><input name="fechaValidez" type="date" value="${esc(a.__fechaDia)}"></div>
    <div class="form-group"><label>Periodo de validez</label><input name="periodoValidez" placeholder="Ej: turno día, 8 horas"></div>
    <div class="sec-label" style="margin-top:18px;">Registro del personal autorizado (hasta ${c.trabajadores.filas} trabajadores)</div>
    <div class="card-sub card-sub--wrap" style="padding:6px 2px;">Deja el nombre en blanco en los trabajadores que no correspondan — se omiten al generar el documento.</div>
    ${trabHtml}
    <button class="btn-add" style="margin-top:16px;" onclick="guardarFormatoPrograma()">Generar documento y marcar día</button>`;
}
function recolectarAutorizacionAltura(body, a) {
  const c = AUTORIZACION_ALTURA_CONFIG;
  const val = (name) => (body.querySelector(`[name="${name}"]`) || {}).value || '';
  const checked = (name) => !!(body.querySelector(`[name="${name}"]`) || {}).checked;
  const datos = { obra: a.obra, __fechaDia: a.__fechaDia };
  datos.ubicacion = val('ubicacion');
  datos.area = val('area');
  datos.descripcion = val('descripcion');
  datos.altura = (body.querySelector('[name="altura"]:checked') || {}).value || '';
  datos.procedimiento = val('procedimiento');
  datos.checkList = val('checkList');
  datos.autorizadaPorNombre = val('autorizadaPorNombre');
  datos.firmaAutorizada = recolectarFirmaCanvas('firma-formato-0');
  datos.responsableEjecutarNombre = val('responsableEjecutarNombre');
  datos.firmaResponsable = recolectarFirmaCanvas('firma-formato-1');
  datos.epp = Object.fromEntries(c.epp.map(e => [e.key, val('epp_' + e.key)]));
  datos.peligros = Object.fromEntries([...c.peligrosIzq.items, ...c.peligrosDer.items].map(it => [it.key, checked('peligro_' + it.key)]));
  datos.lista = Object.fromEntries(c.lista.filter(Boolean).map(it => [it.key, val('lista_' + it.key)]));
  datos.sistemaAcceso = Object.fromEntries(c.sistemaAcceso.map(it => [it.key, checked('sistema_' + it.key)]));
  datos.meteorologicas = Object.fromEntries(c.meteorologicas.map(it => [it.key, checked('meteo_' + it.key)]));
  datos.evaluacionRiesgo = (body.querySelector('[name="evaluacionRiesgo"]:checked') || {}).value || '';
  datos.medidasCorrectivas = val('medidasCorrectivas');
  datos.finalizacion = (body.querySelector('[name="finalizacion"]:checked') || {}).value || '';
  datos.fechaValidez = val('fechaValidez');
  datos.periodoValidez = val('periodoValidez');
  datos.trabajadores = Array.from({length: c.trabajadores.filas}, (_, i) => ({
    nombre: val(`trab_${i}_nombre`), rut: val(`trab_${i}_rut`),
    cargo: val(`trab_${i}_cargo`), examen: val(`trab_${i}_examen`),
    firma: recolectarFirmaCanvas(`firma-trab-${i}`),
  }));
  return datos;
}
async function generarPdfAutorizacionAltura(datos) {
  const c = AUTORIZACION_ALTURA_CONFIG;
  const { PDFDocument, rgb, StandardFonts } = await cargarPdfLib();
  const templateBytes = await fetch('plantillas/programas/SGSST-PER-006_Autorizacion_Trabajos_en_Altura.pdf').then(r => r.arrayBuffer());
  const pdfDoc = await PDFDocument.load(templateBytes);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const p1 = pdfDoc.getPages()[0];
  const p2 = pdfDoc.getPages()[1];

  function text(page, str, x, y, size, bold) {
    if (!str) return;
    page.drawText(String(str), { x, y, size: size || 7.5, font: bold ? fontBold : font, color: rgb(0,0,0) });
  }
  function checkX(page, xCenter, yCenter, size) {
    const s = size || 8;
    page.drawText('X', { x: xCenter - s * 0.32, y: yCenter - s * 0.35, size: s, font: fontBold, color: rgb(0,0,0) });
  }
  function wrapLines(str, maxWidth, size) {
    const words = (str || '').split(/\s+/).filter(Boolean);
    const lines = []; let current = '';
    for (const w of words) {
      const test = current ? current + ' ' + w : w;
      if (font.widthOfTextAtSize(test, size) > maxWidth && current) { lines.push(current); current = w; }
      else current = test;
    }
    if (current) lines.push(current);
    return lines;
  }
  async function drawSig(page, dataUrl, x, y, w, h) {
    if (!dataUrl) return;
    const bytes = Uint8Array.from(atob(dataUrl.split(',')[1]), ch => ch.charCodeAt(0));
    const img = await pdfDoc.embedPng(bytes);
    const dims = escalarFirmaCasillero(img, w, h);
    page.drawImage(img, { x, y, width: dims.width, height: dims.height });
  }

  // 1.- Información general
  wrapLines(datos.ubicacion, c.campos[0].w, 7).slice(0, 1).forEach(l => text(p1, l, c.campos[0].x, c.campos[0].y, 7));
  wrapLines(datos.area, c.campos[1].w, 7).slice(0, 1).forEach(l => text(p1, l, c.campos[1].x, c.campos[1].y, 7));
  wrapLines(datos.descripcion, c.descripcion.w, 7).slice(0, 1).forEach(l => text(p1, l, c.descripcion.x, c.descripcion.y, 7));
  wrapLines(datos.procedimiento, c.procedimiento.w, 7).slice(0, 1).forEach(l => text(p1, l, c.procedimiento.x, c.procedimiento.y, 7));
  wrapLines(datos.checkList, c.checkList.w, 7).slice(0, 1).forEach(l => text(p1, l, c.checkList.x, c.checkList.y, 7));

  text(p1, datos.autorizadaPorNombre, c.autorizadaPor.xNombre, c.autorizadaPor.yNombre, 7);
  await drawSig(p1, datos.firmaAutorizada, c.autorizadaPor.xFirma, c.autorizadaPor.yFirma, c.autorizadaPor.wFirma, c.autorizadaPor.hFirma);
  text(p1, datos.responsableEjecutarNombre, c.responsableEjecutar.xNombre, c.responsableEjecutar.yNombre, 7);
  await drawSig(p1, datos.firmaResponsable, c.responsableEjecutar.xFirma, c.responsableEjecutar.yFirma, c.responsableEjecutar.wFirma, c.responsableEjecutar.hFirma);

  const alturaSel = c.altura.find(o => o.key === datos.altura);
  if (alturaSel) checkX(p1, alturaSel.x, alturaSel.y, 8);

  // 2.- EPP (S/N por ítem)
  c.epp.forEach(e => {
    const v = (datos.epp || {})[e.key];
    if (!v) return;
    const yc = (Math.max(e.y0, e.y1) + Math.min(e.y0, e.y1)) / 2;
    checkX(p1, v === 'si' ? c.eppCols.xS : c.eppCols.xN, yc, 7.5);
  });

  // 3.- Peligros potenciales (multi-select, 2 columnas comparten filas)
  c.peligrosFilas.forEach((f, i) => {
    const yc = (Math.max(f.y0, f.y1) + Math.min(f.y0, f.y1)) / 2;
    const itIzq = c.peligrosIzq.items[i];
    if (itIzq && (datos.peligros || {})[itIzq.key]) checkX(p1, c.peligrosIzq.x, yc, 7.5);
    const itDer = c.peligrosDer.items[i];
    if (itDer && (datos.peligros || {})[itDer.key]) checkX(p1, c.peligrosDer.x, yc, 7.5);
  });

  // 4.- Lista de verificación (S/N) + 5.- Sistema de acceso (multi-select) —
  // comparten la misma grilla de filas.
  c.listaSistemaFilas.forEach((f, i) => {
    const yc = (Math.max(f.y0, f.y1) + Math.min(f.y0, f.y1)) / 2;
    const itLista = c.lista[i];
    if (itLista) {
      const v = (datos.lista || {})[itLista.key];
      if (v) checkX(p1, v === 'si' ? c.listaCols.xS : c.listaCols.xN, yc, 7.5);
    }
    const itSistema = c.sistemaAcceso[i];
    if (itSistema && (datos.sistemaAcceso || {})[itSistema.key]) checkX(p1, c.sistemaCol.x, yc, 7.5);
  });

  // 6.- Condiciones meteorológicas (multi-select, una sola fila)
  c.meteorologicas.forEach(m => {
    if ((datos.meteorologicas || {})[m.key]) checkX(p1, m.x, c.meteorologicasY, 7.5);
  });

  // 7.- Evaluación de los riesgos (selección única, una sola fila)
  const riesgoSel = c.evaluacionRiesgo.find(o => o.key === datos.evaluacionRiesgo);
  if (riesgoSel) checkX(p1, riesgoSel.x, c.evaluacionRiesgoY, 8);

  // 8.- Medidas correctivas (hasta 9 líneas de texto libre)
  wrapLines(datos.medidasCorrectivas, 605, 7).slice(0, c.medidas.filas.length)
    .forEach((l, i) => text(p1, l, c.medidas.filas[i].x, c.medidas.filas[i].y, 7));

  // 9.- Finalización del trabajo (selección única) + validez
  const finalSel = c.finalizacion.find(o => o.key === datos.finalizacion);
  if (finalSel) checkX(p1, finalSel.x, c.finalizacionY, 8);
  if (datos.fechaValidez) text(p1, ddmmyyyy(datos.fechaValidez), c.fechaValidez.x, c.fechaValidez.y, 7.5);
  text(p1, datos.periodoValidez, c.periodoValidez.x, c.periodoValidez.y, 7.5);

  // 10.- Registro del personal autorizado (página 2) — filas vacías (sin
  // nombre) se omiten.
  for (let i = 0; i < c.trabajadores.filasY.length; i++) {
    const t = datos.trabajadores[i];
    if (!t || !t.nombre) continue;
    const f = c.trabajadores.filasY[i];
    const yTop = Math.max(f.y0, f.y1), yBottom = Math.min(f.y0, f.y1), yc = (yTop + yBottom) / 2;
    text(p2, t.nombre, c.trabajadores.xNombre, yc - 3, 7.5);
    text(p2, t.rut, c.trabajadores.xRut, yc - 3, 7.5);
    if (t.examen === 'si') checkX(p2, c.trabajadores.xExamenSI, yc, 7.5);
    else if (t.examen === 'no') checkX(p2, c.trabajadores.xExamenNO, yc, 7.5);
    text(p2, t.cargo, c.trabajadores.xCargo, yc - 3, 7.5);
    await drawSig(p2, t.firma, c.trabajadores.xFirma, yBottom + 2, c.trabajadores.wFirma, c.trabajadores.hFirma);
  }

  const bytes = await pdfDoc.save();
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const up = await uploadFile(blob, 'Programa Personalizado', 'SGSST-PER-006_' + (datos.obra || 'obra').replace(/\s+/g,'_') + '_' + datos.__fechaDia, 'pdf');
  return up.link;
}

// ── SGSST-PER-002 (Check List Orden y Aseo) — el único formato que NO sigue
// el modelo "un PDF por día" del resto: es una grilla mensual acumulada, 23
// ítems de chequeo × hasta 31 días (V=Operativo/X=No operativo/N/A=No
// aplica) en UN solo documento por obra+mes, que se regenera y sobrescribe
// cada vez que se edita cualquier día. Por eso NO tiene entrada en
// MOTORES_FORMATO_PROGRAMA (motorDigitalDe no lo reconoce a propósito) —
// abrirMarcarDias lo detecta por tipo === 'checklist_mensual' y abre
// panel-checklist-mensual en vez de la cuadrícula de días. El estado
// completo (sector, EPP requerido, firmas, observaciones y la grilla) se
// persiste como JSON en la columna L ("Datos Checklist Mensual") — es la
// única forma de reconstruir el documento completo en cada edición, ya que
// cada click en una celda solo cambia UN día pero el PDF hay que dibujarlo
// entero de nuevo. Un día cuenta como "cumplido" (para diasMarcados / el
// informe) solo cuando sus 23 ítems tienen los 23 marcados — no basta con
// uno solo.
const CHECKLIST_ORDEN_ASEO_CONFIG = {
  mes: { x: 580, y: 488.0 },
  anio: { x: 580, y: 481.0 },
  sector: { x: 618, y: 474.0 },
  eppX: 371.9,
  epp: [
    { key: 'casco', label: 'Casco de seguridad', y: 490.6 },
    { key: 'zapatos', label: 'Zapatos de seguridad', y: 483.6 },
    { key: 'lentes', label: 'Lentes de seguridad', y: 476.6 },
    { key: 'guantes', label: 'Guantes de seguridad', y: 469.55 },
    { key: 'otros', label: 'Otros', y: 462.5 },
  ],
  firmaSupervisor: { x: 632, y: 452, w: 78, h: 3.5 },
  firmaAsesor: { x: 602, y: 438, w: 108, h: 3.5 },
  observaciones: { x: 170, y: 136, w: 655 },
  // Ítem 17 ("Los accesos...") es donde empieza la banda separadora teal
  // "ACCESOS Y PASILLOS" impresa en la plantilla — solo informativo para el
  // formulario, la banda ya está impresa en el PDF.
  seccionDesdeItem: 17,
  itemsLabels: [
    'El almacenamiento de elementos y materiales está bien ubicados',
    'Existen almacenamieno o apilamiento de materiales que obstruyen el área',
    'El almacenamiento de elementos y materiales corresponde al lugar donde está',
    'Existe espacio necesario para realizar trabajos',
    'Las herramientas estan bien almacenadas y ordenadas',
    'Los equipos se encuentran bien almacenados y ordenados',
    'Los equipos y maquinarias estan limpios',
    'Los pisos se encuentran limpios',
    'Los materiales de despunte y desperdicios tienen su lugar de almacenamiento',
    'Se realiza aseo periodico al area de trabajo',
    'Se retiran periodicamente los escombros y desperdicios de area de trabajo',
    'Los cables electricos tienen tendido aereo',
    'El area de trabajo cuenta con escobillones y palas',
    'Los bidones o tambores de liquidos (agua, combustible, desmoldante etc,) se encuentran almacenados',
    'Los bidones o tambores de liquidos (agua, combustible, desmoldante etc,) se encuentran señalizados',
    'La iluminacion es suficiente en el lugar de trabajo',
    'Los accesos se encuentran libres de elementos, materiales o escombros',
    'Los accesos se encuentran delimitados',
    'Los pisos se encuentra limpios',
    'Se realiza aseo periodico a los accesos y pasillos',
    'Los pasillos se encuentran señalizados',
    'Los pasillos se encuentran con iluminacion sufuciente',
    'OTROS:',
  ],
  // Banda y0/y1 de cada uno de los 23 ítems, medida sobre el PDF real —
  // como siempre, sin garantía de cuál es el borde de arriba (se normaliza
  // con Math.max/min al dibujar).
  filas: [
    { y0: 423.1, y1: 402.4 }, { y0: 402.4, y1: 387.1 }, { y0: 387.1, y1: 372.3 }, { y0: 372.3, y1: 362.9 },
    { y0: 362.9, y1: 347.7 }, { y0: 347.7, y1: 333.9 }, { y0: 333.9, y1: 323.7 }, { y0: 323.7, y1: 316.9 },
    { y0: 316.9, y1: 302.5 }, { y0: 302.5, y1: 295.7 }, { y0: 295.7, y1: 282.5 }, { y0: 282.5, y1: 275.7 },
    { y0: 275.7, y1: 268.7 }, { y0: 268.7, y1: 248.3 }, { y0: 248.3, y1: 233.1 }, { y0: 233.1, y1: 223.7 },
    { y0: 216.9, y1: 203.1 }, { y0: 203.1, y1: 196.3 }, { y0: 196.3, y1: 189.4 }, { y0: 189.4, y1: 175.2 },
    { y0: 175.2, y1: 168.4 }, { y0: 168.4, y1: 154.2 }, { y0: 154.2, y1: 147.2 },
  ],
  // Límites de las 31 columnas de días (32 valores → 31 columnas) — NO son
  // parejo: el día 25 en la plantilla real es casi el doble de ancho que el
  // resto (defecto del documento original de Excel), así que se usan las
  // posiciones medidas tal cual en vez de repartir el ancho en partes
  // iguales.
  columnas: [
    296.6, 310.2, 323.8, 337.4, 351.0, 364.6, 378.2, 391.8, 405.4, 419.0, 432.6, 446.2, 459.8, 473.4, 487.0,
    500.6, 514.2, 527.8, 541.4, 555.0, 568.6, 582.3, 595.9, 609.4, 623.1, 647.1, 660.6, 674.3, 687.9, 701.5,
    715.1, 728.6,
  ],
};
function gridVacioChecklistMensual() { return Array.from({length: 23}, () => '.'.repeat(31)); }
let checklistMensualCtx = null; // { fila }
let checklistMensualDatos = null; // copia de trabajo — las celdas la mutan directo al click, sin re-render
function htmlChecklistMensual(a, datos) {
  const c = CHECKLIST_ORDEN_ASEO_CONFIG;
  const dias = diasEnMes(a.mes);
  const eppHtml = c.epp.map(e => `
    <label style="display:flex;gap:8px;align-items:center;margin-bottom:6px;">
      <input type="checkbox" name="cm_epp_${e.key}" ${datos.epp && datos.epp[e.key] ? 'checked' : ''}> <span>${esc(e.label)}</span>
    </label>`).join('');
  const headerDias = Array.from({length: dias}, (_, i) => `<th>${i+1}</th>`).join('');
  const filasHtml = c.itemsLabels.map((label, i) => {
    const seccion = (i + 1 === c.seccionDesdeItem)
      ? `<tr class="cm-seccion-row"><td colspan="${dias + 2}">ACCESOS Y PASILLOS</td></tr>` : '';
    const filaGrid = datos.grid[i] || '.'.repeat(31);
    const celdas = Array.from({length: dias}, (_, d) => {
      const val = filaGrid[d] || '.';
      const cls = val !== '.' ? ` cm-cell--${val.toLowerCase()}` : '';
      return `<td><button type="button" class="cm-cell${cls}" data-item="${i}" data-day="${d+1}" onclick="cmCellClick(this)">${val === '.' ? '' : val}</button></td>`;
    }).join('');
    return `${seccion}<tr><td class="cm-item-num">${i+1}</td><td class="cm-item-label">${esc(label)}</td>${celdas}</tr>`;
  }).join('');
  return `
    <div class="sec-label">Datos del mes</div>
    <div class="card-sub" style="margin-bottom:8px;">${esc(nombreMes(a.mes))} · ${esc(a.obra)}</div>
    ${datos.link ? `<a href="${esc(datos.link)}" target="_blank" class="card-sub">Ver último documento generado ↗</a>` : ''}
    <div class="form-group"><label>Sector de trabajo</label><input name="cm_sector" value="${esc(datos.sector || '')}"></div>
    <div class="sec-label" style="margin-top:14px;">EPP requerido (marca lo que aplique)</div>
    ${eppHtml}
    <div class="sec-label" style="margin-top:18px;">Ítems de chequeo — toca una celda para ciclar entre V (operativo) / X (no operativo) / N/A</div>
    <div class="cm-table-wrap">
      <table class="cm-table">
        <thead><tr><th></th><th>Ítem</th>${headerDias}</tr></thead>
        <tbody>${filasHtml}</tbody>
      </table>
    </div>
    <div class="card-sub" style="margin:8px 0;">Referencias: V = Operativo · X = No operativo · N/A = No aplica</div>
    <div class="sec-label" style="margin-top:14px;">Observaciones</div>
    <div class="form-group"><textarea name="cm_observaciones" rows="3">${esc(datos.observaciones || '')}</textarea></div>
    <div class="sec-label" style="margin-top:18px;">Firma del supervisor</div>
    ${datos.firmaSupervisor ? '<div class="card-sub card-sub--wrap">Ya hay una firma guardada — dibuja una nueva solo si quieres reemplazarla.</div>' : ''}
    <div class="form-group">
      <div class="firma-box"><canvas id="firma-mensual-supervisor"></canvas></div>
      <div class="firma-actions"><button type="button" onclick="limpiarFirmaId('firma-mensual-supervisor')">Borrar firma</button></div>
    </div>
    <div class="sec-label" style="margin-top:18px;">Firma de asesor prevención</div>
    ${datos.firmaAsesor ? '<div class="card-sub card-sub--wrap">Ya hay una firma guardada — dibuja una nueva solo si quieres reemplazarla.</div>' : ''}
    <div class="form-group">
      <div class="firma-box"><canvas id="firma-mensual-asesor"></canvas></div>
      <div class="firma-actions"><button type="button" onclick="limpiarFirmaId('firma-mensual-asesor')">Borrar firma</button></div>
    </div>
    <button class="btn-add" style="margin-top:16px;" onclick="guardarChecklistMensual()">Generar / actualizar documento</button>`;
}
function cmCellClick(btn) {
  const i = parseInt(btn.dataset.item, 10), d = parseInt(btn.dataset.day, 10);
  const orden = ['.', 'V', 'X', 'A'];
  const fila = checklistMensualDatos.grid[i] || '.'.repeat(31);
  const cur = fila[d-1] || '.';
  const next = orden[(orden.indexOf(cur) + 1) % orden.length];
  checklistMensualDatos.grid[i] = fila.slice(0, d-1) + next + fila.slice(d);
  btn.textContent = next === '.' ? '' : next;
  btn.className = 'cm-cell' + (next !== '.' ? ' cm-cell--' + next.toLowerCase() : '');
}
function abrirChecklistMensual(fila) {
  const a = allProgramaPersonalizado.find(x => x.fila === fila);
  if (!a) return;
  checklistMensualCtx = { fila };
  const guardados = a.datosChecklistMensual || {};
  checklistMensualDatos = {
    sector: guardados.sector || '', observaciones: guardados.observaciones || '',
    epp: guardados.epp || {}, firmaSupervisor: guardados.firmaSupervisor || '', firmaAsesor: guardados.firmaAsesor || '',
    link: guardados.link || '',
    grid: (guardados.grid && guardados.grid.length === 23) ? guardados.grid.slice() : gridVacioChecklistMensual(),
  };
  document.getElementById('pnl-title-checklist-mensual').textContent = `${a.actividad} — ${nombreMes(a.mes)}`;
  document.getElementById('checklist-mensual-body').innerHTML = htmlChecklistMensual(a, checklistMensualDatos);
  setTimeout(() => { initFirmaPad('firma-mensual-supervisor'); initFirmaPad('firma-mensual-asesor'); }, 80);
  openPanel('panel-checklist-mensual');
}
function recolectarChecklistMensual(body) {
  const c = CHECKLIST_ORDEN_ASEO_CONFIG;
  const val = (name) => (body.querySelector(`[name="${name}"]`) || {}).value || '';
  const checked = (name) => !!(body.querySelector(`[name="${name}"]`) || {}).checked;
  const nuevaFirmaSup = recolectarFirmaCanvas('firma-mensual-supervisor');
  const nuevaFirmaAse = recolectarFirmaCanvas('firma-mensual-asesor');
  return {
    sector: val('cm_sector'),
    observaciones: val('cm_observaciones'),
    epp: Object.fromEntries(c.epp.map(e => [e.key, checked('cm_epp_' + e.key)])),
    firmaSupervisor: nuevaFirmaSup || checklistMensualDatos.firmaSupervisor || '',
    firmaAsesor: nuevaFirmaAse || checklistMensualDatos.firmaAsesor || '',
    grid: checklistMensualDatos.grid,
  };
}
async function generarPdfChecklistOrdenAseo(a, datos) {
  const c = CHECKLIST_ORDEN_ASEO_CONFIG;
  const { PDFDocument, rgb, StandardFonts } = await cargarPdfLib();
  const templateBytes = await fetch('plantillas/programas/SGSST-PER-002_Check_List_Orden_y_Aseo.pdf').then(r => r.arrayBuffer());
  const pdfDoc = await PDFDocument.load(templateBytes);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const page = pdfDoc.getPages()[0];

  function text(str, x, y, size) {
    if (!str) return;
    page.drawText(String(str), { x, y, size: size || 7.5, font, color: rgb(0,0,0) });
  }
  function checkX(x, yCenter, size) {
    const s = size || 7.5;
    page.drawText('X', { x: x - s * 0.32, y: yCenter - s * 0.35, size: s, font: fontBold, color: rgb(0,0,0) });
  }
  function marcaCelda(xc, yc, val) {
    const txt = val === 'A' ? 'N/A' : val;
    const s = val === 'A' ? 5.3 : 7.5;
    const w = fontBold.widthOfTextAtSize(txt, s);
    page.drawText(txt, { x: xc - w / 2, y: yc - s * 0.35, size: s, font: fontBold, color: rgb(0,0,0) });
  }
  function wrapLines(str, maxWidth, size) {
    const words = (str || '').split(/\s+/).filter(Boolean);
    const lines = []; let current = '';
    for (const w of words) {
      const test = current ? current + ' ' + w : w;
      if (font.widthOfTextAtSize(test, size) > maxWidth && current) { lines.push(current); current = w; }
      else current = test;
    }
    if (current) lines.push(current);
    return lines;
  }
  async function drawSig(dataUrl, x, y, w, h) {
    if (!dataUrl) return;
    const bytes = Uint8Array.from(atob(dataUrl.split(',')[1]), ch => ch.charCodeAt(0));
    const img = await pdfDoc.embedPng(bytes);
    const dims = escalarFirmaCasillero(img, w, h);
    page.drawImage(img, { x, y, width: dims.width, height: dims.height });
  }

  const [anio, mesNum] = a.mes.split('-');
  text(NOMBRES_MES[parseInt(mesNum, 10) - 1], c.mes.x, c.mes.y, 5.5);
  text(anio, c.anio.x, c.anio.y, 5.5);
  text(datos.sector, c.sector.x, c.sector.y, 5.5);

  c.epp.forEach(e => { if ((datos.epp || {})[e.key]) checkX(c.eppX, e.y, 7); });

  await drawSig(datos.firmaSupervisor, c.firmaSupervisor.x, c.firmaSupervisor.y, c.firmaSupervisor.w, c.firmaSupervisor.h);
  await drawSig(datos.firmaAsesor, c.firmaAsesor.x, c.firmaAsesor.y, c.firmaAsesor.w, c.firmaAsesor.h);

  const dias = diasEnMes(a.mes);
  c.filas.forEach((f, i) => {
    const fila = datos.grid[i] || '.'.repeat(31);
    const yc = (Math.max(f.y0, f.y1) + Math.min(f.y0, f.y1)) / 2;
    for (let d = 0; d < dias; d++) {
      const val = fila[d];
      if (!val || val === '.') continue;
      const xc = (c.columnas[d] + c.columnas[d + 1]) / 2;
      marcaCelda(xc, yc, val);
    }
  });

  wrapLines(datos.observaciones, c.observaciones.w, 7.5).slice(0, 1)
    .forEach(l => text(l, c.observaciones.x, c.observaciones.y, 7.5));

  const bytes = await pdfDoc.save();
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const up = await uploadFile(blob, 'Programa Personalizado', 'SGSST-PER-002_' + (a.obra || 'obra').replace(/\s+/g,'_') + '_' + a.mes, 'pdf');
  return up.link;
}
async function guardarChecklistMensual() {
  if (bloquearSiViewer()) return;
  if (!checklistMensualCtx) return;
  const { fila } = checklistMensualCtx;
  const a = allProgramaPersonalizado.find(x => x.fila === fila);
  if (!a) return;
  const body = document.getElementById('checklist-mensual-body');
  try {
    const datos = recolectarChecklistMensual(body);
    toast('Generando documento...', 'ok');
    datos.link = await generarPdfChecklistOrdenAseo(a, datos);
    await ensureToken();
    const urlDatos = `${SHEETS_BASE}/${CONFIG.SHEET_ID}/values/${encodeURIComponent(`'${CONFIG.SHEET_PROGRAMA_PERSONALIZADO}'!L${fila}`)}?valueInputOption=USER_ENTERED`;
    await fetch(urlDatos, { method:'PUT', headers:{ 'Content-Type':'application/json', ...authHeader() },
      body: JSON.stringify({ values: [[JSON.stringify(datos)]] }) });
    // Un día cuenta como cumplido cuando sus 23 ítems tienen algún valor
    // (V/X/N-A) — marcar uno solo de los ítems no basta.
    const dias = diasEnMes(a.mes);
    const diasCompletos = [];
    for (let d = 1; d <= dias; d++) {
      if (datos.grid.every(f => (f[d-1] || '.') !== '.')) diasCompletos.push(d);
    }
    const urlDias = `${SHEETS_BASE}/${CONFIG.SHEET_ID}/values/${encodeURIComponent(`'${CONFIG.SHEET_PROGRAMA_PERSONALIZADO}'!H${fila}`)}?valueInputOption=USER_ENTERED`;
    await fetch(urlDias, { method:'PUT', headers:{ 'Content-Type':'application/json', ...authHeader() },
      body: JSON.stringify({ values: [[diasCompletos.join(',')]] }) });
    toast('Documento generado ✓', 'ok');
    closePanel('panel-checklist-mensual');
    await cargarTodo(true);
    if (programaDetalleCtx) renderDetalleProgramaSupervisor();
  } catch (e) { toast(e.message, 'error'); }
}

// ── Generador del informe PDF (portada + objetivos + resumen + índices +
// grilla día a día por supervisor) — desde cero con pdf-lib, sin plantilla
// (a diferencia de Charla/DIAT/Investigación/HCR, este informe no viene de
// un PDF del cliente que se pueda rellenar por encima). Usa logo.png (el
// logo azul actual — logo-transparent.png tiene el logo verde antiguo y no
// debe usarse), embebido con embedJpg porque logo.png está codificado como
// JPEG pese a su extensión.
function dibujarFilaTabla(page, x, y, cols, font, fontBold, rowH, fillColor, textColorDefault, borderColor) {
  let cx = x;
  cols.forEach(c => {
    if (fillColor) page.drawRectangle({ x: cx, y: y - rowH, width: c.w, height: rowH, color: fillColor });
    page.drawRectangle({ x: cx, y: y - rowH, width: c.w, height: rowH, borderColor, borderWidth: 0.6 });
    const useFont = c.bold ? fontBold : font;
    const size = c.size || 9;
    const txt = String(c.text ?? '');
    const tw = useFont.widthOfTextAtSize(txt, size);
    let tx = cx + 4;
    if (c.align === 'center') tx = cx + (c.w - tw) / 2;
    if (c.align === 'right') tx = cx + c.w - tw - 4;
    page.drawText(txt, { x: tx, y: y - rowH + (rowH - size) / 2 + 1, size, font: useFont, color: c.color || textColorDefault });
    cx += c.w;
  });
  return y - rowH;
}
async function dibujarPaginaGrillaSupervisor(pdfDoc, ctx, encabezadoFn, obra, mes, g) {
  const { font, fontBold, negro, gris, grisLinea, colorResultado, rgb } = ctx;
  const W = 792, H = 612;
  const page = pdfDoc.addPage([W, H]);
  encabezadoFn(page, W, H);
  let y = H - 74;
  page.drawText(`PROGRAMA DE ACTIVIDADES — ${g.supervisor}`, { x: 40, y, size: 12, font: fontBold, color: negro });
  y -= 15;
  page.drawText(`${g.cargo || ''} - Obra: ${obra} - Mes: ${nombreMes(mes)}`, { x: 40, y, size: 9, font, color: gris });
  y -= 20;

  const dias = diasEnMes(mes);
  const colAct = 140, colFrec = 55, colPct = 42;
  const anchoDias = W - 80 - colAct - colFrec - colPct;
  const colDia = anchoDias / dias;
  const xDiasInicio = 40 + colAct + colFrec;

  // Sombreado de las columnas de sábado/domingo/feriado, dibujado ANTES de
  // la tabla (detrás) para que se note de un vistazo qué días no son
  // hábiles — la tabla se dibuja encima con celdas sin relleno propio, así
  // que el gris se ve a través de las filas de actividades.
  const alturaTabla = 16 + g.actividades.length * 13 + 16;
  for (let i = 0; i < dias; i++) {
    if (esDiaNoHabil(mes, i + 1)) {
      page.drawRectangle({ x: xDiasInicio + i * colDia, y: y - alturaTabla, width: colDia, height: alturaTabla, color: rgb(0.9,0.9,0.9) });
    }
  }

  const headerCols = [
    { w: colAct, text: 'Actividad', bold: true },
    { w: colFrec, text: 'Frecuencia', bold: true, align: 'center', size: 7 },
    ...Array.from({length: dias}, (_, i) => ({ w: colDia, text: `${i+1}${DIAS_SEMANA_LETRA[diaDeLaSemana(mes, i+1)]}`, bold: true, align: 'center', size: 6 })),
    { w: colPct, text: '%', bold: true, align: 'center' },
  ];
  y = dibujarFilaTabla(page, 40, y, headerCols, font, fontBold, 16, rgb(0.94,0.94,0.94), negro, grisLinea);

  g.actividades.forEach(a => {
    const pct = cumplimientoActividad(a);
    const marcados = new Set(a.diasMarcados);
    const cols = [
      { w: colAct, text: a.actividad, size: 7 },
      { w: colFrec, text: a.frecuencia, align: 'center', size: 6.5 },
      ...Array.from({length: dias}, (_, i) => ({ w: colDia, text: marcados.has(i+1) ? 'X' : '', align: 'center', size: 6.5 })),
      { w: colPct, text: pct + '%', align: 'center', size: 7 },
    ];
    y = dibujarFilaTabla(page, 40, y, cols, font, fontBold, 13, null, negro, grisLinea);
  });

  const r = g.resultado;
  const totalCols = [
    { w: colAct + colFrec, text: 'TOTAL', bold: true },
    ...Array.from({length: dias}, () => ({ w: colDia, text: '' })),
    { w: colPct, text: g.pct + '%', bold: true, align: 'center', color: colorResultado[r.color] },
  ];
  y = dibujarFilaTabla(page, 40, y, totalCols, font, fontBold, 16, rgb(0.94,0.94,0.94), negro, grisLinea);
  page.drawText('Columnas sombreadas = sábado, domingo o feriado (no cuentan como día hábil esperado en actividades Diarias).', { x: 40, y: y - 14, size: 7.5, font, color: gris });
}
async function generarInformeProgramaPersonalizado(obra, mes, responsable) {
  toast('Generando informe...', 'ok');
  try {
    const { PDFDocument, rgb, StandardFonts } = await cargarPdfLib();
    const pdfDoc = await PDFDocument.create();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const logoBytes = await fetch('logo.png').then(r => r.arrayBuffer());
    const logoImg = await pdfDoc.embedJpg(logoBytes);
    const logoDim = logoImg.scale(26 / logoImg.height);

    const grupos = agruparProgramaPorSupervisor(obra, mes);
    const total = pctTotalPrograma(grupos);
    const resultadoTotal = resultadoPrograma(total);
    // Totales reales de la obra (no la suma de lo que muestra cada
    // supervisor, que se repite entre ellos — ver eppEntregadoObraMes).
    // eppEntregadoObraMes cuenta ENTREGAS (mismo criterio que la columna
    // "EPP" por supervisor); itemsEppObraMes desglosa por tipo de EPP, para
    // la sección aparte con el detalle.
    const eppEntregasObra = eppEntregadoObraMes(obra, mes);
    const eppItemsObra = itemsEppObraMes(obra, mes);
    const nuevosObra = personalNuevoObraMes(obra, mes);
    const nombreResponsable = (responsable || '').trim() || 'Prevención de Riesgos';
    const negro = rgb(0,0,0), gris = rgb(0.4,0.4,0.4), grisLinea = rgb(0.75,0.75,0.75), grisClaro = rgb(0.85,0.85,0.85);
    const colorResultado = { green: rgb(0.18,0.49,0.2), blue: rgb(0.08,0.4,0.75), amber: rgb(0.9,0.35,0), red: rgb(0.78,0.16,0.16) };

    // Aro de progreso circular — pdf-lib no trae gráficos nativos, se arma
    // encadenando segmentos de línea alrededor de una circunferencia (con
    // 72 segmentos ya se ve como un círculo liso a esta escala) en vez de
    // usar arcos SVG, para no depender de cómo pdf-lib interpreta el
    // sistema de coordenadas de un <path> — así todo el trazado queda en
    // el mismo sistema (origen abajo-izquierda) que el resto del PDF, sin
    // sorpresas. Arranca arriba (12 en punto) y avanza en sentido horario.
    function dibujarAnilloProgreso(page, cx, cy, radio, grosor, pct, colorFondo, colorProgreso) {
      const pasos = 72;
      for (let i = 0; i < pasos; i++) {
        const a0 = (i / pasos) * 2 * Math.PI, a1 = ((i + 1) / pasos) * 2 * Math.PI;
        page.drawLine({
          start: { x: cx + radio * Math.cos(a0), y: cy + radio * Math.sin(a0) },
          end: { x: cx + radio * Math.cos(a1), y: cy + radio * Math.sin(a1) },
          thickness: grosor, color: colorFondo,
        });
      }
      const pasosProgreso = Math.round(pasos * (Math.max(0, Math.min(100, pct)) / 100));
      const anguloInicio = -Math.PI / 2;
      for (let i = 0; i < pasosProgreso; i++) {
        const a0 = anguloInicio + (i / pasos) * 2 * Math.PI, a1 = anguloInicio + ((i + 1) / pasos) * 2 * Math.PI;
        page.drawLine({
          start: { x: cx + radio * Math.cos(a0), y: cy + radio * Math.sin(a0) },
          end: { x: cx + radio * Math.cos(a1), y: cy + radio * Math.sin(a1) },
          thickness: grosor, color: colorProgreso,
        });
      }
    }
    // Cumplimiento por supervisor: un aro de progreso por supervisor (en
    // vez de barras) con el % al centro y el nombre debajo.
    function dibujarBarrasCumplimiento(page, x, yBase, gruposChart) {
      const radio = 30, grosor = 8, gap = 24;
      let cx = x + radio;
      const cy = yBase + radio + 16;
      page.drawText('CUMPLIMIENTO POR SUPERVISOR', { x, y: cy + radio + 30, size: 11, font: fontBold, color: negro });
      gruposChart.forEach(g => {
        dibujarAnilloProgreso(page, cx, cy, radio, grosor, g.pct, grisClaro, colorResultado[g.resultado.color]);
        const valTxt = g.pct + '%';
        const valW = fontBold.widthOfTextAtSize(valTxt, 13);
        page.drawText(valTxt, { x: cx - valW / 2, y: cy - 5, size: 13, font: fontBold, color: negro });
        const partes = g.supervisor.split(' ');
        [partes[0] || '', partes.slice(1).join(' ')].forEach((linea, i) => {
          const lw = font.widthOfTextAtSize(linea, 7.5);
          page.drawText(linea, { x: cx - lw / 2, y: cy - radio - 14 - i * 10, size: 7.5, font, color: gris });
        });
        cx += radio * 2 + gap;
      });
    }
    // Comparativo año actual vs. año anterior para un índice de seguridad:
    // una medalla circular sólida con el valor actual al centro y, debajo,
    // el valor del año anterior con la tendencia en palabras (nunca con
    // flechas ▲▼ — esos glyphs no existen en la fuente estándar que usa
    // pdf-lib y salen como recuadros vacíos en algunos lectores de PDF,
    // el mismo problema que ya se corrigió con el separador "·"). En estos
    // 3 índices menos es mejor, así que una baja se pinta en verde.
    function dibujarComparativoIndice(page, x, yBase, opts) {
      const { nombre, actual, prev, anioActual, color, fmt } = opts;
      const radio = 32;
      const anchoGrupo = radio * 2 + 16;
      const cx = x + anchoGrupo / 2;
      const cy = yBase + radio + 20;
      const nombreW = fontBold.widthOfTextAtSize(nombre, 9);
      page.drawText(nombre, { x: cx - nombreW / 2, y: cy + radio + 30, size: 9, font: fontBold, color: negro });
      page.drawCircle({ x: cx, y: cy, size: radio, color });
      const actTxt = fmt(actual);
      const actW = fontBold.widthOfTextAtSize(actTxt, 14);
      page.drawText(actTxt, { x: cx - actW / 2, y: cy - 5, size: 14, font: fontBold, color: rgb(1,1,1) });
      const cambio = actual - prev;
      const igual = Math.abs(cambio) < 0.0001;
      const mejoro = cambio < 0;
      const colorTendencia = igual ? gris : (mejoro ? rgb(0.18,0.49,0.2) : rgb(0.78,0.16,0.16));
      const tendenciaTxt = igual ? 'igual' : (mejoro ? 'bajó' : 'subió');
      const prevTxt = `${anioActual - 1}: ${fmt(prev)} (${tendenciaTxt})`;
      const prevW = font.widthOfTextAtSize(prevTxt, 8);
      page.drawText(prevTxt, { x: cx - prevW / 2, y: cy - radio - 16, size: 8, font, color: colorTendencia });
    }
    // Lista de barras horizontales genérica (label + barra + cantidad),
    // reutilizada para cada desglose de "Estado general de la obra" y para
    // el detalle de EPP — pares ya viene ordenado de mayor a menor. Las
    // barras son "píldora" (puntas redondas) en vez de rectángulos rectos.
    function dibujarListaBarras(page, x, y, anchoCol, pares, colorBarra) {
      if (pares.length === 0) {
        page.drawText('Sin datos en el período.', { x, y, size: 8.5, font, color: gris });
        return y - 14;
      }
      const xBarraOffset = Math.min(120, anchoCol * 0.45);
      const anchoMaxBarra = anchoCol - xBarraOffset - 26;
      const max = Math.max(...pares.map(([, c]) => c));
      const altoBarra = 9, radioBarra = altoBarra / 2;
      pares.forEach(([label, cantidad]) => {
        const labelCorto = font.widthOfTextAtSize(label, 8.5) > xBarraOffset - 6
          ? label.slice(0, Math.floor((xBarraOffset - 6) / 4.6)) + '…' : label;
        page.drawText(labelCorto, { x, y: y + 1, size: 8.5, font, color: negro });
        const w = Math.max(altoBarra, (cantidad / max) * anchoMaxBarra);
        const xBarra = x + xBarraOffset, yc = y + radioBarra;
        page.drawCircle({ x: xBarra + radioBarra, y: yc, size: radioBarra, color: colorBarra });
        page.drawCircle({ x: xBarra + w - radioBarra, y: yc, size: radioBarra, color: colorBarra });
        page.drawRectangle({ x: xBarra + radioBarra, y, width: Math.max(0, w - altoBarra), height: altoBarra, color: colorBarra });
        page.drawText(String(cantidad), { x: xBarra + w + 5, y: y + 1, size: 8.5, font: fontBold, color: negro });
        y -= 15;
      });
      return y;
    }

    function encabezado(page, W, H) {
      page.drawImage(logoImg, { x: 40, y: H - 46, width: logoDim.width, height: logoDim.height });
      const tituloTxt = 'INFORME PROGRAMA PERSONALIZADO';
      page.drawText(tituloTxt, { x: W/2 - fontBold.widthOfTextAtSize(tituloTxt, 13)/2, y: H - 40, size: 13, font: fontBold, color: negro });
      const info = `${obra} - ${nombreMes(mes)}`;
      page.drawText(info, { x: W - 40 - font.widthOfTextAtSize(info, 9), y: H - 40, size: 9, font, color: gris });
      page.drawLine({ start: { x: 40, y: H - 58 }, end: { x: W - 40, y: H - 58 }, thickness: 1, color: grisLinea });
    }

    // ---- Página 1: Portada ----
    let page = pdfDoc.addPage([612, 792]);
    encabezado(page, 612, 792);
    let y = 792 - 220;
    const titulo = 'INFORME PROGRAMA PERSONALIZADO';
    page.drawText(titulo, { x: 306 - fontBold.widthOfTextAtSize(titulo, 22)/2, y, size: 22, font: fontBold, color: negro });
    y -= 30;
    const sub = `${obra} — ${nombreMes(mes)}`;
    page.drawText(sub, { x: 306 - font.widthOfTextAtSize(sub, 13)/2, y, size: 13, font, color: gris });
    y -= 60;
    // Aro grande con el % total del período como imagen principal de la
    // portada, en vez de solo texto — el color ya comunica el resultado
    // (verde/azul/ámbar/rojo) antes de leer la palabra.
    const radioPortada = 52;
    const colorPortada = colorResultado[resultadoTotal.color] || negro;
    dibujarAnilloProgreso(page, 306, y - radioPortada, radioPortada, 13, total, grisClaro, colorPortada);
    const totalTxt = total + '%';
    const totalW = fontBold.widthOfTextAtSize(totalTxt, 22);
    page.drawText(totalTxt, { x: 306 - totalW / 2, y: y - radioPortada - 8, size: 22, font: fontBold, color: negro });
    y -= radioPortada * 2 + 26;
    const resTxt = `Resultado del período: ${resultadoTotal.label}`;
    page.drawText(resTxt, { x: 306 - fontBold.widthOfTextAtSize(resTxt, 13)/2, y, size: 13, font: fontBold, color: colorPortada });
    y -= 100;
    page.drawText('REALIZADO POR', { x: 80, y, size: 9, font: fontBold, color: gris });
    page.drawLine({ start: { x: 80, y: y - 24 }, end: { x: 280, y: y - 24 }, thickness: 0.8, color: negro });
    page.drawText(nombreResponsable, { x: 80, y: y - 36, size: 9, font, color: gris });
    page.drawText('REVISADO Y APROBADO POR', { x: 332, y, size: 9, font: fontBold, color: gris });
    page.drawLine({ start: { x: 332, y: y - 24 }, end: { x: 532, y: y - 24 }, thickness: 0.8, color: negro });
    page.drawText('Jefatura de Obra', { x: 332, y: y - 36, size: 9, font, color: gris });

    // ---- Página 2: Objetivo / alcance ----
    page = pdfDoc.addPage([612, 792]);
    encabezado(page, 612, 792);
    y = 792 - 90;
    function parrafo(tituloTxt, texto) {
      page.drawText(tituloTxt, { x: 40, y, size: 11, font: fontBold, color: negro });
      y -= 18;
      const maxWidth = 532, size = 10, lineHeight = 14;
      const words = texto.split(/\s+/);
      let current = '';
      const lines = [];
      for (const w of words) {
        const test = current ? current + ' ' + w : w;
        if (font.widthOfTextAtSize(test, size) > maxWidth && current) { lines.push(current); current = w; } else current = test;
      }
      if (current) lines.push(current);
      lines.forEach(line => { page.drawText(line, { x: 40, y, size, font, color: negro }); y -= lineHeight; });
      y -= 16;
    }
    parrafo('1. Objetivo General', `Presentar la situación general de prevención de riesgos de la obra ${obra} durante ${nombreMes(mes)}, junto con el cumplimiento del Programa Personalizado de actividades de cada supervisor.`);
    parrafo('2. Objetivo Específico', `Medir el porcentaje de cumplimiento de cada actividad comprometida por cada supervisor según su frecuencia (diaria, semanal, quincenal o mensual), evidenciando su aporte individual a la gestión preventiva.`);
    parrafo('3. Alcance', `Este informe cubre la dotación, inspecciones, incidentes y accidentes, charlas y HCR de la obra ${obra} durante ${nombreMes(mes)}, además del cumplimiento del programa personalizado, la entrega de EPP, el ingreso de personal nuevo y los índices de seguridad vigentes de la obra.`);

    // ---- Página 3: Estado general de la obra ----
    page = pdfDoc.addPage([612, 792]);
    encabezado(page, 612, 792);
    y = 792 - 90;
    page.drawText('ESTADO GENERAL DE LA OBRA', { x: 40, y, size: 12, font: fontBold, color: negro });
    y -= 10;
    page.drawText(`${obra} - ${nombreMes(mes)}`, { x: 40, y: y - 10, size: 9, font, color: gris });

    const trabajadoresObraLista = allTrabajadores.filter(t => t.obra === obra && t.estado === 'Activo');
    const porCargo = Object.entries(trabajadoresObraLista.reduce((acc, t) => {
      const c = t.cargo || 'Sin cargo'; acc[c] = (acc[c] || 0) + 1; return acc;
    }, {})).sort((a, b) => b[1] - a[1]).slice(0, 6);

    const inspMes = allInspecciones.filter(i => i.obra === obra && (i.fecha || '').slice(0, 7) === mes);
    const inspAbiertas = inspMes.filter(i => i.estado !== 'Cerrada').length;
    const porRiesgo = Object.entries(inspMes.reduce((acc, i) => {
      const r = i.riesgo || 'Sin dato'; acc[r] = (acc[r] || 0) + 1; return acc;
    }, {})).sort((a, b) => b[1] - a[1]);

    const incMes = allIncidentes.filter(i => i.obra === obra && (i.fecha || '').slice(0, 7) === mes);
    const diasPerdidosMes = incMes.reduce((s, i) => s + (i.diasPerdidos || 0), 0);
    const porTipoIncidente = Object.entries(incMes.reduce((acc, i) => {
      const t = i.tipo || 'Sin tipo'; acc[t] = (acc[t] || 0) + 1; return acc;
    }, {})).sort((a, b) => b[1] - a[1]);

    const charlasRealizadasMes = allCharlas.filter(c => c.obra === obra && c.estado === 'Realizada' && (c.fechaRealizada || '').slice(0, 7) === mes).length;
    const charlasPendientes = allCharlas.filter(c => c.obra === obra && c.estado === 'Pendiente').length;
    const hcrMes = allHcr.filter(h => h.obra === obra && (h.fecha || '').slice(0, 7) === mes).length;

    const colIzq = 40, colDer = 326, anchoCol = 246;
    let yFila1 = y - 40;
    // Dotación (arriba-izquierda)
    page.drawText('DOTACIÓN DE LA OBRA', { x: colIzq, y: yFila1, size: 10, font: fontBold, color: negro });
    let yc = yFila1 - 18;
    page.drawText(`Trabajadores activos: ${trabajadoresObraLista.length}`, { x: colIzq, y: yc, size: 9, font, color: negro }); yc -= 13;
    page.drawText(`Ingresos nuevos este mes: ${nuevosObra}`, { x: colIzq, y: yc, size: 9, font, color: negro }); yc -= 16;
    page.drawText('Por cargo:', { x: colIzq, y: yc, size: 8.5, font: fontBold, color: gris }); yc -= 13;
    dibujarListaBarras(page, colIzq, yc, anchoCol, porCargo, colorResultado.blue);

    // Inspecciones (arriba-derecha)
    page.drawText('INSPECCIONES DEL MES', { x: colDer, y: yFila1, size: 10, font: fontBold, color: negro });
    yc = yFila1 - 18;
    page.drawText(`Total: ${inspMes.length}   Abiertas: ${inspAbiertas}   Cerradas: ${inspMes.length - inspAbiertas}`, { x: colDer, y: yc, size: 9, font, color: negro }); yc -= 16;
    page.drawText('Por nivel de riesgo:', { x: colDer, y: yc, size: 8.5, font: fontBold, color: gris }); yc -= 13;
    dibujarListaBarras(page, colDer, yc, anchoCol, porRiesgo, colorResultado.amber);

    let yFila2 = yFila1 - 230;
    // Incidentes y accidentes (abajo-izquierda)
    page.drawText('INCIDENTES Y ACCIDENTES DEL MES', { x: colIzq, y: yFila2, size: 10, font: fontBold, color: negro });
    yc = yFila2 - 18;
    page.drawText(`Total: ${incMes.length}   Días perdidos: ${diasPerdidosMes}`, { x: colIzq, y: yc, size: 9, font, color: negro }); yc -= 16;
    page.drawText('Por tipo:', { x: colIzq, y: yc, size: 8.5, font: fontBold, color: gris }); yc -= 13;
    dibujarListaBarras(page, colIzq, yc, anchoCol, porTipoIncidente, colorResultado.red);

    // Charlas y HCR (abajo-derecha)
    page.drawText('CHARLAS Y HCR', { x: colDer, y: yFila2, size: 10, font: fontBold, color: negro });
    yc = yFila2 - 18;
    page.drawText(`Charlas dictadas este mes: ${charlasRealizadasMes}`, { x: colDer, y: yc, size: 9, font, color: negro }); yc -= 13;
    page.drawText(`Charlas pendientes: ${charlasPendientes}`, { x: colDer, y: yc, size: 9, font, color: negro }); yc -= 13;
    page.drawText(`HCR registrados este mes: ${hcrMes}`, { x: colDer, y: yc, size: 9, font, color: negro }); yc -= 16;
    dibujarListaBarras(page, colDer, yc, anchoCol, [['Charlas', charlasRealizadasMes], ['HCR', hcrMes]].filter(([, c]) => c > 0), colorResultado.green);

    // ---- Página 4: Resumen del Programa Personalizado ----
    page = pdfDoc.addPage([612, 792]);
    encabezado(page, 612, 792);
    y = 792 - 90;
    page.drawText('ACTIVIDADES CONTROL PREVENTIVO EN OBRA', { x: 40, y, size: 12, font: fontBold, color: negro });
    y -= 16;
    page.drawText('Meta: cumplir con el 95% del programa personalizado de cada supervisor.', { x: 40, y, size: 9, font, color: gris });
    y -= 24;

    const colsResumen = [
      { w: 150, text: 'Supervisor', bold: true },
      { w: 80, text: nombreMes(mes).split(' ')[0] + ' %', bold: true, align: 'center' },
      { w: 60, text: 'EPP', bold: true, align: 'center' },
      { w: 60, text: 'Nuevos', bold: true, align: 'center' },
      { w: 122, text: 'Resultado', bold: true, align: 'center' },
    ];
    y = dibujarFilaTabla(page, 40, y, colsResumen, font, fontBold, 20, rgb(0.94,0.94,0.94), negro, grisLinea);
    grupos.forEach(g => {
      y = dibujarFilaTabla(page, 40, y, [
        { w: 150, text: g.supervisor },
        { w: 80, text: g.pct + '%', align: 'center' },
        { w: 60, text: String(g.epp), align: 'center' },
        { w: 60, text: String(g.nuevos), align: 'center' },
        { w: 122, text: g.resultado.label, align: 'center', color: colorResultado[g.resultado.color] },
      ], font, fontBold, 18, null, negro, grisLinea);
    });
    y = dibujarFilaTabla(page, 40, y, [
      { w: 150, text: 'TOTAL OBRA', bold: true },
      { w: 80, text: total + '%', bold: true, align: 'center' },
      { w: 60, text: String(eppEntregasObra), bold: true, align: 'center' },
      { w: 60, text: String(nuevosObra), bold: true, align: 'center' },
      { w: 122, text: resultadoTotal.label, bold: true, align: 'center', color: colorResultado[resultadoTotal.color] },
    ], font, fontBold, 20, rgb(0.94,0.94,0.94), negro, grisLinea);

    y -= 20;
    page.drawText('Escala de resultado:', { x: 40, y, size: 9, font: fontBold, color: negro });
    y -= 14;
    const leyenda = [['81-100','Excelente','green'],['61-80','Bueno','blue'],['41-60','Regular','amber'],['21-40','Malo','amber'],['Menor a 20','Muy Malo','red']];
    leyenda.forEach(([rango, label, color]) => {
      page.drawRectangle({ x: 40, y: y - 8, width: 8, height: 8, color: colorResultado[color] });
      page.drawText(`${rango}: ${label}`, { x: 54, y: y - 8, size: 8, font, color: gris });
      y -= 12;
    });
    y -= 14;
    // Conclusión automática — se redacta sola a partir de los mismos
    // números de arriba (no es un texto fijo): cambia si cambian los datos.
    parrafo('Conclusión', `En resumen, el cumplimiento con las actividades de prevención del programa personalizado durante ${nombreMes(mes)} es de un ${total}% (${resultadoTotal.label}), considerando que cada uno de los ${grupos.length} supervisor(es) de la obra ${obra} responde por su propio programa de actividades. En el período se entregaron ${eppItemsObra.totalItems} implemento(s) de protección personal (en ${eppItemsObra.entregas} entrega(s)) y se incorporaron ${nuevosObra} trabajador(es) nuevo(s) a la obra.`);

    y -= 20;
    dibujarBarrasCumplimiento(page, 40, y - 130, grupos);

    // ---- Página 5: Índices de seguridad de la obra ----
    page = pdfDoc.addPage([612, 792]);
    encabezado(page, 612, 792);
    y = 792 - 90;
    page.drawText('ÍNDICES DE SEGURIDAD DE LA OBRA', { x: 40, y, size: 12, font: fontBold, color: negro });
    y -= 24;
    const st = calcularEstadisticasSeguridad(obra, 0);
    const stPrev = calcularEstadisticasSeguridad(obra, 1);
    [
      ['Tasa Accidentabilidad', st.tasaAccidentabilidad.toFixed(1) + '%'],
      ['Índice de Frecuencia', String(Math.round(st.indiceFrecuencia))],
      ['Índice de Gravedad', String(Math.round(st.indiceGravedad))],
      ['Horas Hombre Trabajadas (estimadas)', Math.round(st.horasHombre).toLocaleString('es-CL')],
    ].forEach(([label, valor]) => {
      page.drawText(label, { x: 40, y, size: 11, font, color: negro });
      page.drawText(valor, { x: 420, y, size: 11, font: fontBold, color: negro });
      y -= 20;
    });
    y -= 6;
    page.drawText(`Acumulado ${st.anio} - ${st.nAccidentes} accidente(s) con tiempo perdido.`, { x: 40, y, size: 9, font, color: gris });

    y -= 40;
    const yBaseIndices = y - 90;
    dibujarComparativoIndice(page, 40, yBaseIndices, { nombre: 'Tasa Accident.', actual: st.tasaAccidentabilidad, prev: stPrev.tasaAccidentabilidad, anioActual: st.anio, color: colorResultado.blue, fmt: v => v.toFixed(1) + '%' });
    dibujarComparativoIndice(page, 200, yBaseIndices, { nombre: 'Índice Frecuencia', actual: st.indiceFrecuencia, prev: stPrev.indiceFrecuencia, anioActual: st.anio, color: colorResultado.amber, fmt: v => String(Math.round(v)) });
    dibujarComparativoIndice(page, 360, yBaseIndices, { nombre: 'Índice Gravedad', actual: st.indiceGravedad, prev: stPrev.indiceGravedad, anioActual: st.anio, color: colorResultado.red, fmt: v => String(Math.round(v)) });

    y = yBaseIndices - 40;
    page.drawText('ENTREGA DE EPP EN LA OBRA', { x: 40, y, size: 12, font: fontBold, color: negro });
    y -= 20;
    page.drawText(`${eppItemsObra.entregas} entrega(s) registrada(s) en ${nombreMes(mes)} - ${eppItemsObra.totalItems} implemento(s) en total.`, { x: 40, y, size: 10, font, color: negro });
    y -= 22;
    const itemsOrdenados = Object.entries(eppItemsObra.items).sort((a, b) => b[1] - a[1]);
    if (itemsOrdenados.length === 0) {
      page.drawText('Sin entregas de EPP registradas en el período.', { x: 40, y, size: 9, font, color: gris });
    } else {
      // Barras horizontales: ancho proporcional a la cantidad, con el
      // nombre del ítem a la izquierda y el número al final de la barra.
      const maxCantidad = Math.max(...itemsOrdenados.map(([, c]) => c));
      const anchoMaxBarra = 260, xBarras = 190;
      itemsOrdenados.forEach(([item, cantidad]) => {
        page.drawText(item, { x: 40, y: y + 2, size: 9, font, color: negro });
        const w = Math.max(4, (cantidad / maxCantidad) * anchoMaxBarra);
        page.drawRectangle({ x: xBarras, y, width: w, height: 10, color: colorResultado.blue });
        page.drawText(String(cantidad), { x: xBarras + w + 6, y: y + 2, size: 9, font: fontBold, color: negro });
        y -= 17;
      });
    }

    // ---- Páginas 6+: grilla día a día por supervisor (horizontal, para que
    // entren los 28-31 días como columnas) ----
    const ctx = { font, fontBold, negro, gris, grisLinea, colorResultado, rgb };
    for (const g of grupos) {
      await dibujarPaginaGrillaSupervisor(pdfDoc, ctx, encabezado, obra, mes, g);
    }

    const bytes = await pdfDoc.save();
    const blob = new Blob([bytes], { type: 'application/pdf' });
    const nombreArchivo = `programa_personalizado_${obra}_${mes}`.replace(/\s+/g, '_');
    const up = await uploadFile(blob, 'Programa Personalizado', nombreArchivo, 'pdf');
    window.open(up.link, '_blank');
    toast('Informe generado ✓', 'ok');
  } catch (e) { toast(e.message, 'error'); }
}

// ── Utilidades ───────────────────────────────────────────────
function emptyState(title, sub) {
  return `<div class="empty"><div class="empty-icon"><svg viewBox="0 0 24 24" fill="none" style="width:30px;height:30px"><rect x="6" y="4" width="12" height="17" rx="2" stroke="currentColor" stroke-width="1.6"/><path d="M9 4V3.5A1.5 1.5 0 0 1 10.5 2h3A1.5 1.5 0 0 1 15 3.5V4" stroke="currentColor" stroke-width="1.6"/><path d="M9 12h6M9 15.5h6M9 8.5h3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg></div><div class="empty-title">${esc(title)}</div><div class="empty-sub">${esc(sub)}</div></div>`;
}
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
// Para texto libre (nombre, motivo de rechazo, nota...) que se pasa como
// argumento STRING dentro de un onclick="...('texto')" — a diferencia de
// esc(), que escapa el apóstrofo como entidad HTML (&#39;): eso rompía estos
// botones, porque el navegador DECODIFICA esa entidad de vuelta a un
// apóstrofo real antes de interpretar el onclick como JavaScript, dejando un
// apóstrofo sin escapar adentro del string 'entre comillas simples' — corta
// el string ahí mismo y el resto queda con sintaxis inválida (el botón
// simplemente no hace nada, sin ningún error visible para quien lo usa). El
// intento anterior de arreglar esto (esc(x).replace(/'/g,"\\'")) no servía:
// corría el replace DESPUÉS de esc(), cuando el apóstrofo ya era "&#39;" y
// no quedaba ningún apóstrofo literal que reemplazar.
// Acá en cambio se escapa el apóstrofo (y la barra invertida, por si el
// texto ya trae una) ANTES, dejando "\'" literal — eso si sobrevive intacto
// la decodificación HTML (ni \ ni ' son caracteres especiales de HTML) y el
// navegador lo interpreta bien como un apóstrofo escapado dentro del string
// de JavaScript. Los demás caracteres (&<>") sí se escapan como entidad,
// igual que esc(), para que no rompan el atributo HTML que los contiene.
function escJsAttr(s) {
  return String(s ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
// Los nombres suelen venir guardados en MAYÚSCULAS en el Sheet — text-transform:
// capitalize (CSS) no sirve acá porque solo toca la primera letra de cada
// palabra y deja el resto tal cual (sigue en mayúscula); hay que bajar todo
// a minúscula primero y recién ahí subir la primera letra de cada palabra.
function capitalizarNombre(s) {
  return String(s ?? '').toLowerCase().replace(/(^|[\s.'-])(\p{L})/gu, (m, sep, letra) => sep + letra.toUpperCase());
}

// ============================================================
// ARRANQUE
// ============================================================
async function arrancarApp() {
  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('splash').classList.remove('hidden');
  document.getElementById('splash-progress').classList.add('splash-waiting');
  document.getElementById('splash-reintentar').classList.add('hidden');
  document.getElementById('chip-email').textContent = userEmail || '';
  document.getElementById('dt-chip-email').textContent = userEmail || '';
  document.getElementById('chip-footer-email').textContent = userEmail || '';
  document.getElementById('dt-footer-email').textContent = userEmail || '';
  renderModulosHome();
  configurarAccesosDirectos();
  actualizarContadorPlantillasCharla();

  // Si en una carga anterior de ESTA MISMA cuenta ya se detectó que usa el
  // proxy (ver PROXY_SUBCONTRATISTA_KEY), cargarTodo() se salta el intento
  // de acceso directo al Sheet (que de todas formas está destinado a
  // fallar) y va directo a la Web App — ahorra un viaje de red entero en
  // cada recarga.
  subcontratistaUsaProxy = localStorage.getItem(PROXY_SUBCONTRATISTA_KEY) === userEmail;

  await cargarTodo();

  // cargarTodo() ya se encarga de forzar el cierre de sesión y mostrar el
  // login si la cuenta no está autorizada (ver forzarCierreSesion) — en ese
  // caso userEmail queda en null y acá no hay que revelar la app.
  if (!userEmail) return;

  // Si cargarTodo() no logró determinar con certeza el rol de esta cuenta
  // (ej. un error de red al verificar contra la Web App de Subcontratistas,
  // que queda solo como un toast sin interrumpir la app — ver el catch al
  // final de cargarTodo), NO hay que caer al "else" de más abajo: eso
  // revelaría la app completa (Inicio, todos los módulos) con
  // miEmpresaSubcontratista todavía en null, exactamente como si la cuenta
  // fuera admin/viewer — así sea en realidad una cuenta subcontratista
  // restringida cuya verificación simplemente no se completó. Mejor no
  // mostrar nada y dejar reintentar a propósito.
  if (!accesoDeterminado) {
    document.getElementById('splash-progress').classList.remove('splash-waiting');
    document.getElementById('splash-progress').style.width = '100%';
    document.getElementById('splash-hint').textContent = 'No se pudo verificar tu acceso. Revisa tu conexión e inténtalo de nuevo.';
    document.getElementById('splash-reintentar').classList.remove('hidden');
    return;
  }

  const splashEl = document.getElementById('splash');

  // Una cuenta subcontratista (USUARIOS.Rol="subcontratista") nunca ve
  // Inicio ni el resto de los módulos — cargarTodo() ya detectó esto y dejó
  // el nombre de su empresa en miEmpresaSubcontratista. Se le muestra
  // directamente su pantalla fija (#subcontratista-root) en vez de #main/
  // #desktop-sidebar/#desktop-main, que quedan ocultos igual que si nunca
  // hubieran existido.
  // Un supervisor logueado (ver miSupervisorPerfil) está fijo a la Obra de
  // su propia ficha — no elige obra ni la puede cambiar (el botón "Cambiar
  // obra" queda oculto, ver actualizarChipObraActiva).
  if (miSupervisorPerfil) {
    obraActiva = miSupervisorPerfil.obra;
    localStorage.setItem(OBRA_ACTIVA_KEY, obraActiva);
  }

  // Una cuenta "rrhh" tampoco ve Inicio ni el resto de los módulos — igual
  // de restringida que una cuenta subcontratista, solo que acá puede
  // entrar a la Documentación laboral de CUALQUIER empresa (ver
  // mostrarModoRrhh/empresaRrhhActual), no a una sola fija.
  if (esRolRrhh()) {
    mostrarModoRrhh();
    const root = document.getElementById('rrhh-root');
    root.classList.add('app-enter');
    setTimeout(() => root.classList.remove('app-enter'), 500);
  } else if (userRole === 'subcontratista') {
    // miEmpresaSubcontratista puede venir null acá (correo autorizado en
    // más de una empresa, ver misEmpresasSubcontratista): mostrarModoSubcontratista
    // con null muestra el listado para elegir, en vez del detalle de una.
    mostrarModoSubcontratista(miEmpresaSubcontratista);
    const root = document.getElementById('subcontratista-root');
    root.classList.add('app-enter');
    setTimeout(() => root.classList.remove('app-enter'), 500);
  } else if (!obraActiva) {
    // Primera vez que esta cuenta entra (o cerró sesión/cambió de
    // dispositivo): hay que elegir la Obra activa antes de ver la app.
    // seleccionarObraActiva() es quien revela #main una vez elegida.
    renderSelectorObraActiva(false);
  } else {
    actualizarChipObraActiva();
    // Revela la app con una pequeña animación de aparición, en vez de
    // que todo salte de golpe apenas termina de cargar. Siempre arranca en
    // Inicio — en escritorio es un dt-page más dentro del sidebar + panel
    // central, que ya están siempre visibles (ver irPagina en index.html).
    const main = document.getElementById('main');
    const dtSidebar = document.getElementById('desktop-sidebar');
    const dtMain = document.getElementById('desktop-main');
    irPagina('inicio');
    main.classList.remove('hidden');
    [main, dtSidebar, dtMain].forEach(el => el.classList.add('app-enter'));
    setTimeout(() => [main, dtSidebar, dtMain].forEach(el => el.classList.remove('app-enter')), 500);
  }

  splashEl.style.opacity = '0';
  setTimeout(() => { splashEl.classList.add('hidden'); splashEl.style.opacity = ''; }, 380);
}
// Botón "Reintentar" del splash cuando no se pudo verificar el acceso (ver
// el bloque "if (!accesoDeterminado)" en arrancarApp) — simplemente vuelve
// a correr todo el arranque desde cero.
function reintentarArranque() { return arrancarApp(); }
window.addEventListener('DOMContentLoaded', () => {
  // Sesión de trabajador por RUT (ver mostrarPendientesRut) — no usa Google
  // para nada, así que va antes y aparte de todo lo demás. Solo aplica a la
  // entrada "normal" (sessionStorage): la entrada desde dentro de la app ya
  // logueada (ver abrirLoginRutDesdeApp) nunca escribe sessionStorage, así
  // que un refresh de la página no la deja pegada ahí — vuelve al login de
  // Google normal, como corresponde.
  if (sessionStorage.getItem(RUT_SESION_KEY)) {
    rutSesionActual = sessionStorage.getItem(RUT_SESION_KEY);
    rutNombreActual = sessionStorage.getItem(RUT_SESION_NOMBRE_KEY);
    llamarWebAppSubcontratista('verificarTrabajadorPorRut', { rut: rutSesionActual })
      .then(resp => {
        if (!resp.encontrado) { mostrarPendientesRut(); return; }
        if (!resp.consentimiento) { mostrarConsentimientoRut(); return; }
        continuarTrasConsentimiento(resp);
      })
      .catch(() => mostrarPendientesRut());
    return;
  }

  initOAuth();

  // Caso 1: token todavía válido → directo a la app, sin mostrar login
  if (loadStoredToken()) { arrancarApp(); return; }

  // Caso 2: ya había iniciado sesión antes (token vencido) → reconectar
  // en silencio con la misma cuenta, sin mostrar el selector de cuentas
  const hadLogin = localStorage.getItem(HADLOGIN_KEY);
  if (hadLogin) {
    mostrarLogin('Conectando...', true);
    let intentos = 0;
    function intentarSilencioso() {
      intentos++;
      if (!tokenClient) {
        if (intentos < 10) { setTimeout(intentarSilencioso, 300); }
        else { mostrarLogin('Usa tu cuenta corporativa autorizada', false); }
        return;
      }
      let resuelto = false;
      const prevCb = tokenClient.callback;
      // Si el navegador bloquea el popup del intento silencioso (puede pasar
      // porque este intento arranca solo, sin un tap directo del usuario que
      // lo autorice — algunos navegadores/dispositivos bloquean cualquier
      // popup que no venga pegado a un gesto real), reintentar con el mismo
      // truco tampoco sirve: el navegador lo va a volver a bloquear. Por eso
      // acá se reintenta como máximo una vez (antes eran 2, ~20s de espera)
      // y con timeouts más cortos, para llegar rápido al botón manual
      // "Iniciar sesión" — un tap real sí abre el popup sin que lo bloqueen.
      const watchdog = setTimeout(() => {
        if (resuelto) return;
        resuelto = true;
        tokenClient.callback = prevCb;
        if (intentos < 2) { setTimeout(intentarSilencioso, 600); }
        else { mostrarLogin('Usa tu cuenta corporativa autorizada', false); }
      }, 3000);
      tokenClient.callback = async (resp) => {
        if (resuelto) return;
        resuelto = true;
        clearTimeout(watchdog);
        tokenClient.callback = prevCb;
        if (resp.error) {
          if (intentos < 2 && resp.error !== 'access_denied') { setTimeout(intentarSilencioso, 600); }
          else { mostrarLogin('Usa tu cuenta corporativa autorizada', false); }
          return;
        }
        saveToken(resp.access_token, resp.expires_in || 3600);
        userEmail = localStorage.getItem(EMAIL_KEY) || '';
        arrancarApp();
      };
      const savedEmail = localStorage.getItem(EMAIL_KEY) || '';
      tokenClient.requestAccessToken({ prompt: '', login_hint: savedEmail });
    }
    setTimeout(intentarSilencioso, 300);
    return;
  }

  // Caso 3: primera vez → mostrar login normal con botón
  mostrarLogin('Usa tu cuenta corporativa autorizada', false);
});


// ============================================================
// MÓDULO: MATRIZ DE RIESGOS (IPER, DS44)
// ------------------------------------------------------------
// La matriz ya NO se arma dentro de esta app — se arma en una app externa
// aparte y acá solo se sube el Excel ya terminado. Queda una sola matriz
// VIGENTE por obra: subir una matriz nueva para una obra que ya tenía una
// REEMPLAZA esa misma fila de MIPER_ARCHIVO (actualizarRangoSheet, no
// appendSheet) y manda el archivo viejo a la papelera de Drive — nunca se
// acumulan varias matrices por obra.
// ============================================================
let obraMiperSel = 'todas';
function obraMiperEfectiva() {
  const obraGlobal = obraFiltroActivo();
  const obras = opcionesObrasDisponibles();
  return obraGlobal || (obraMiperSel !== 'todas' && obras.includes(obraMiperSel) ? obraMiperSel : null);
}
function onCambioObraMiper(v) { obraMiperSel = v; renderMiper(); }
function matrizArchivoDeObra(obra) {
  return allMiperArchivo.find(m => m.obra === obra) || null;
}
function renderMiper() {
  const obraGlobal = obraFiltroActivo();
  const obras = opcionesObrasDisponibles();
  const obraEfectiva = obraMiperEfectiva();
  const selectorObraHtml = obraGlobal ? '' : `
    <div class="stats-obra-bar">${ic('obra',16)}
      <select class="obra-selector" onchange="onCambioObraMiper(this.value)">
        <option value="todas">Elige una obra...</option>
        ${obras.map(o => `<option value="${esc(o)}" ${o===obraMiperSel?'selected':''}>${esc(o)}</option>`).join('')}
      </select>
    </div>`;
  if (!obraEfectiva) {
    setListHTML('miper', selectorObraHtml + emptyState('Elige una obra', 'Selecciona una obra arriba para ver su Matriz de Riesgos (IPER)'));
    return;
  }
  const archivo = matrizArchivoDeObra(obraEfectiva);
  setListHTML('miper', `
    ${selectorObraHtml}
    ${archivo ? `
    <div class="card card--default">
      <div class="card-icon modulo-icon--and">${ic('miper',18)}</div>
      <div class="card-body">
        <div class="card-title">${esc(archivo.nombreArchivo || 'Matriz IPER')}</div>
        <div class="card-sub">Subida el ${esc(archivo.fechaSubida)}${archivo.subidoPor ? ' — ' + esc(archivo.subidoPor) : ''}</div>
        <div class="badge-row"><a class="badge green" href="${esc(archivo.archivo)}" target="_blank" rel="noopener">Ver / descargar</a></div>
      </div>
    </div>
    <button class="action-btn" style="margin-top:10px;" onclick="abrirFormMiperArchivo()">${ic('hoja',14)} Reemplazar matriz</button>
    ` : `
    ${emptyState('Sin matriz subida', 'Sube el Excel de la Matriz IPER ya armada para esta obra')}
    <button class="action-btn" onclick="abrirFormMiperArchivo()">${ic('hoja',14)} Subir matriz (Excel)</button>
    `}
  `);
}
function abrirFormMiperArchivo() {
  const obra = obraMiperEfectiva();
  if (!obra) { toast('Elige una obra primero', 'error'); return; }
  const existente = matrizArchivoDeObra(obra);
  document.getElementById('miper-archivo-body').innerHTML = `
    ${existente ? `<div class="card-sub card-sub--wrap" style="margin-bottom:10px;">Ya hay una matriz subida para esta obra (${esc(existente.nombreArchivo)}, ${esc(existente.fechaSubida)}) — al subir una nueva, la reemplaza.</div>` : ''}
    <form id="form-miper-archivo" onsubmit="guardarArchivoMatrizIper(event)">
      <div class="form-group">
        <label class="upload-label"><svg viewBox="0 0 24 24" fill="none" class="inline-ic"><path d="M7 3h7l4 4v14H7Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M14 3v4h4" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg> <span class="upload-label-text">Subir Excel</span><input type="file" name="archivo" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" required style="display:none" onchange="marcarArchivoElegido(this)"></label>
      </div>
      <button class="btn-add" type="submit">${existente ? 'Reemplazar matriz' : 'Subir matriz'}</button>
    </form>
  `;
  openPanel('panel-miper-archivo');
}
async function guardarArchivoMatrizIper(ev) {
  if (bloquearSiViewer()) return;
  ev.preventDefault();
  const f = ev.target;
  try {
    const file = f.archivo.files[0];
    if (!file) { toast('Elige un archivo', 'error'); return; }
    const obra = obraMiperEfectiva();
    if (!obra) { toast('Elige una obra primero', 'error'); return; }
    const existente = matrizArchivoDeObra(obra);
    const up = await uploadFile(file, 'Matriz de Riesgos', 'MatrizIPER_' + obra.replace(/\s+/g,'_'));
    const fechaSubida = new Date().toLocaleString('es-CL');
    if (existente) {
      const archivoViejo = existente.archivo;
      await actualizarRangoSheet(`'${CONFIG.SHEET_MIPER_ARCHIVO}'!C${existente.fila}:F${existente.fila}`,
        [[up.link, up.name, fechaSubida, userEmail || '']]);
      if (archivoViejo) trashArchivoDrive(archivoViejo).catch(() => {});
      toast('Matriz reemplazada ✓', 'ok');
    } else {
      await appendSheet(`'${CONFIG.SHEET_MIPER_ARCHIVO}'!A:F`, [[
        allMiperArchivo.length + 1, obra, up.link, up.name, fechaSubida, userEmail || ''
      ]]);
      toast('Matriz subida ✓', 'ok');
    }
    closePanel('panel-miper-archivo');
    await cargarTodo(true);
  } catch (e) { toast(e.message, 'error'); }
}

// ============================================================
// MÓDULO: Capacitación DS44 art.16 (8 hrs obligatorias)
// ============================================================
// La capacitación se dicta aparte (a cargo de un experto en prevención de
// riesgos de LST) — acá solo se registra el resultado: fecha de vigencia +
// el certificado subido. Mismo patrón simple que Examen de Altura en la
// ficha del trabajador (ver abrirEditarAltura/guardarAltura).
let obraCapDs44Sel = 'todas';
function obraCapDs44Efectiva() {
  const obraGlobal = obraFiltroActivo();
  const obras = opcionesObrasDisponibles();
  return obraGlobal || (obraCapDs44Sel !== 'todas' && obras.includes(obraCapDs44Sel) ? obraCapDs44Sel : null);
}
function onCambioObraCapDs44(v) { obraCapDs44Sel = v; renderCapacitacionDs44(); }

function capacitacionDs44RecordDe(trabajador, obra) {
  return allCapacitacionDs44.find(r => r.trabajador === trabajador && r.obra === obra) || null;
}
function ds44Estado(rec) {
  if (!rec || !rec.fechaVencimiento) return { label: 'Sin registrar', badge: 'gray' };
  const vencido = rec.fechaVencimiento < hoyISO();
  return vencido
    ? { label: `Vencido (venció ${ddmmyyyy(rec.fechaVencimiento)})`, badge: 'red' }
    : { label: `Vigente hasta ${ddmmyyyy(rec.fechaVencimiento)}`, badge: 'green' };
}

function renderCapacitacionDs44() {
  const obraGlobal = obraFiltroActivo();
  const obras = opcionesObrasDisponibles();
  const obraEfectiva = obraCapDs44Efectiva();
  const selectorObraHtml = obraGlobal ? '' : `
    <div class="stats-obra-bar">${ic('obra',16)}
      <select class="obra-selector" onchange="onCambioObraCapDs44(this.value)">
        <option value="todas">Elige una obra...</option>
        ${obras.map(o => `<option value="${esc(o)}" ${o===obraCapDs44Sel?'selected':''}>${esc(o)}</option>`).join('')}
      </select>
    </div>`;
  if (!obraEfectiva) {
    setListHTML('capacitacionds44', selectorObraHtml + emptyState('Elige una obra', 'Selecciona una obra arriba para ver la capacitación DS44 de sus trabajadores'));
    return;
  }
  const trabajadores = allTrabajadores.filter(t => t.estado === 'Activo' && t.obra === obraEfectiva)
    .slice().sort((a,b) => a.nombre.localeCompare(b.nombre, 'es'));

  setListHTML('capacitacionds44', `
    ${selectorObraHtml}
    <div class="card card--default">
      <div class="card-icon modulo-icon--inv">${ic('capacitacion',18)}</div>
      <div class="card-body">
        <div class="card-title">Capacitación DS44 art.16 — 8 horas obligatorias</div>
        <div class="card-sub card-sub--wrap">Vigencia 2 años. Elige un trabajador para subir o actualizar su certificado.</div>
      </div>
    </div>
    ${trabajadores.length === 0 ? emptyState('Sin trabajadores activos', 'No hay trabajadores activos en esta obra') :
      trabajadores.map(t => {
        const rec = capacitacionDs44RecordDe(t.nombre, obraEfectiva);
        const estado = ds44Estado(rec);
        return `
      <div class="card card--default" onclick="abrirEditarDs44('${esc(t.nombre)}','${esc(obraEfectiva)}')">
        <div class="card-body">
          <div class="card-title">${esc(t.nombre)}</div>
          <div class="card-sub">${esc(t.cargo || '')}</div>
          <div class="badge-row"><span class="badge ${estado.badge}">${estado.label}</span></div>
        </div>
        <div class="card-arrow">›</div>
      </div>`;
      }).join('')}
  `);
}

async function obtenerOCrearCapacitacionDs44(trabajador, obra) {
  let rec = capacitacionDs44RecordDe(trabajador, obra);
  if (rec) return rec;
  const trab = allTrabajadores.find(t => t.nombre === trabajador);
  const ahora = new Date().toLocaleString('es-CL');
  const data = await appendSheet(`'${CONFIG.SHEET_CAPACITACION_DS44}'!A:M`, [[
    allCapacitacionDs44.length + 1, trabajador, trab ? trab.rut : '', obra, ahora, '[]',
    '', '', '', '', '', ahora, userEmail || ''
  ]]);
  const m = /![A-Za-z]+(\d+)/.exec((data.updates && data.updates.updatedRange) || '');
  const fila = m ? parseInt(m[1], 10) : null;
  rec = { fila, n: allCapacitacionDs44.length + 1, trabajador, rut: trab ? trab.rut : '', obra,
    fechaInicio: ahora, modulosCompletados: [], fechaCompletado: '', fechaVencimiento: '',
    facilitadorSincronico: '', fechaSincronico: '', certificado: '', fechaRegistro: ahora, registradoPor: userEmail || '' };
  allCapacitacionDs44.push(rec);
  return rec;
}
async function actualizarCeldaDs44(fila, col, valor) {
  await ensureToken();
  const url = `${SHEETS_BASE}/${CONFIG.SHEET_ID}/values/${encodeURIComponent(`'${CONFIG.SHEET_CAPACITACION_DS44}'!${col}${fila}`)}?valueInputOption=USER_ENTERED`;
  await fetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/json', ...authHeader() },
    body: JSON.stringify({ values: [[valor]] }) });
}

function abrirEditarDs44(trabajador, obra) {
  const rec = capacitacionDs44RecordDe(trabajador, obra);
  const f = document.getElementById('form-editar-ds44');
  f.reset();
  f.trabajador.value = trabajador;
  f.obra.value = obra;
  f.vigencia.value = rec ? rec.fechaVencimiento || '' : '';
  openPanel('panel-editar-ds44');
}
async function guardarCertificadoDs44(ev) {
  if (bloquearSiViewer()) return;
  ev.preventDefault();
  const f = ev.target;
  const trabajador = f.trabajador.value;
  const obra = f.obra.value;
  try {
    const rec = await obtenerOCrearCapacitacionDs44(trabajador, obra);
    const archivoFile = f.archivo.files[0];
    if (archivoFile) {
      const up = await uploadFileTrabajador(archivoFile, trabajador, 'certificado_ds44');
      rec.certificado = up.link;
      await actualizarCeldaDs44(rec.fila, 'K', rec.certificado);
    }
    rec.fechaVencimiento = f.vigencia.value;
    await actualizarCeldaDs44(rec.fila, 'H', rec.fechaVencimiento);
    toast('Certificado DS44 actualizado ✓', 'ok');
    closePanel('panel-editar-ds44');
    await cargarTodo(true);
    if (!document.getElementById('panel-ficha-trabajador').classList.contains('hidden')) abrirFichaTrabajador(trabajador);
    renderCapacitacionDs44();
  } catch (e) { toast(e.message, 'error'); }
}

