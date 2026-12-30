// ============================================================
// INICIALIZADOR — Prevención de Riesgos LST
// ------------------------------------------------------------
// QUÉ HACE: crea (si no existen) todas las pestañas que la app
// necesita, con sus encabezados correctos, dentro del Sheet NUEVO.
//
// CÓMO USARLO:
// 1. Ve a tu Sheet nuevo → Extensiones → Apps Script
// 2. Borra todo el contenido y pega este archivo completo
// 3. Guarda (ícono de disquete)
// 4. En el menú de funciones (arriba, al lado de "Depurar") elige
//    "inicializarPlanilla" y presiona ▶ Ejecutar
// 5. La primera vez te pedirá autorización — acéptala (es tu propia
//    cuenta actuando sobre tu propio Sheet)
// 6. Revisa el Sheet: deberían aparecer todas las pestañas con
//    encabezados en negrita en la fila 1
// ============================================================

function inicializarPlanilla() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  crearHoja(ss, 'TRABAJADORES', [
    'N°', 'Nombre', 'RUT', 'Cargo', 'Empresa/Contratista', 'Fecha Ingreso', 'Estado', 'Foto', 'Fecha Registro',
    'Obra', 'Fecha Inicio Contrato', 'Fecha Término Contrato', 'Archivo Contrato',
    'Fecha Vigencia Examen Altura', 'Archivo Examen Altura', 'Es Supervisor',
    'Fecha Nacimiento', 'Sexo', 'Nacionalidad', 'Dirección', 'Comuna', 'Teléfono',
    'Pueblo Originario', 'Tipo Contrato', 'Tipo Ingreso', 'Categoría Ocupacional',
    'Correo', 'Especialidades Supervisor', 'Supervisor Asignado',
    'Sin Correo (declarado)', 'Consentimiento Firma Electrónica', 'Fecha Consentimiento',
    'PIN Firma (hash)'
  ]);

  crearHoja(ss, 'INSPECCIONES', [
    'N°', 'Fecha', 'Tipo Inspección', 'Área/Lugar', 'Inspector', 'Tema/Categoría',
    'Hallazgos', 'Nivel Riesgo', 'Foto', 'Acción Correctiva', 'Estado', 'Fecha Registro', 'Obra'
  ]);

  crearHoja(ss, 'CHARLAS', [
    'N°', 'Fecha Generada', 'Tema', 'Origen', 'Estado', 'Fecha Realizada', 'Responsable',
    'Relator', 'Obra', 'Hora', 'Riesgos', 'Medidas de Control', 'Asistentes', 'PDF'
  ]);

  crearHoja(ss, 'INCIDENTES', [
    'N°', 'Fecha', 'Tipo', 'Trabajador Involucrado', 'Área', 'Descripción', 'Causas',
    'Gravedad', 'Foto', 'Acciones Correctivas', 'Estado', 'Fecha Registro', 'Reportado Por',
    'Respaldo Cierre', 'Obra', 'Días Perdidos',
    'Investigación Estado', 'Investigación Responsable', 'Investigación Fecha', 'Investigación PDF',
    'Atención Médica Estado', 'Atención Médica PDF'
  ]);

  crearHoja(ss, 'INVESTIGACIONES', [
    'N°', 'Fecha', 'Incidente (fila)', 'Empresa Mandante', 'Empresa Contratista', 'Área',
    'Asesor Prevención', 'Jefatura Departamento', 'Fecha Siniestro', 'Hora Siniestro', 'Lugar',
    'Jefatura Directa', 'Supervisor Directo', 'Tipo Siniestro', 'Empresa Afectada', 'Daños',
    'Daños Otro', 'Potencial', 'Trabajador Nombre', 'Trabajador Rut', 'Trabajador Cargo',
    'Trabajador Antigüedad Cargo', 'Trabajador Antigüedad Empresa', 'Trabajador Horas Turno',
    'Trabajador Estado', 'Trabajador Observación', 'Testigo Nombre', 'Testigo Rut', 'Testigo Cargo',
    'Testigo Tiempo Cargo', 'Testigo Actividad', 'Testigo Observación', 'Descripción del Evento',
    'Localización', 'Tipo de Incidente', 'Tipo de Incidente Otro', 'Causas Inmediatas',
    'Causas Inmediatas Otro', 'Causas Básicas', 'Medidas de Control', 'Observaciones',
    'Investigador Nombre y Rut', 'Investigador Cargo', 'PDF', 'Registrado Por', 'Fecha Registro'
  ]);

  crearHoja(ss, 'HCR', [
    'N°', 'Fecha', 'Obra', 'Actividad', 'Área(s)', 'HH Capacitación',
    'Peligros', 'Peligros Salud', 'Riesgos Seguridad', 'Riesgos Materiales', 'Riesgos Salud',
    'EPP y Medios de Apoyo', 'Verificación Comunicación', 'Registros Adicionales',
    'Tareas / Riesgos / Medidas', 'Supervisor', '(reservado)', '(reservado)',
    'Asistentes', 'PDF', 'Registrado Por', 'Fecha Registro'
  ]);

  crearHoja(ss, 'DIAT', [
    'N°', 'Fecha', 'Incidente (fila)', 'Empleador Nombre', 'Empleador Rut', 'Empleador Dirección',
    'Empleador Comuna', 'Empleador Teléfono', 'N Trabajadores Hombres', 'N Trabajadores Mujeres',
    'Propiedad Empresa', 'Tipo Empresa', 'Actividad Económica', 'Actividad Económica Empresa Principal',
    'Trabajador Nombre', 'Trabajador Run', 'Trabajador Dirección', 'Trabajador Comuna', 'Trabajador Teléfono',
    'Sexo', 'Edad', 'Fecha Nacimiento', 'Pueblo Originario', 'Nacionalidad', 'Profesión u Oficio',
    'Antigüedad Valor', 'Antigüedad Unidad', 'Tipo Contrato', 'Tipo Ingreso', 'Categoría Ocupacional',
    'Fecha Accidente', 'Hora Accidente', 'Hora Ingreso Trabajo', 'Hora Salida Trabajo',
    'Dirección Accidente', 'Comuna Accidente', 'Qué Hacía el Trabajador', 'Lugar Accidente',
    'Descripción Accidente', 'Trabajo Habitual', 'Desarrollaba Trabajo Habitual', 'Clasificación Accidente',
    'Tipo Accidente', 'Tipo Accidente Trayecto', 'Medio de Prueba', 'Detalle Medio de Prueba',
    'Denunciante Nombre', 'Denunciante Run', 'Denunciante Teléfono', 'Clasificación Denunciante',
    'PDF', 'Registrado Por', 'Fecha Registro'
  ]);

  crearHoja(ss, 'PROCEDIMIENTOS', [
    'N°', 'Código', 'Nombre PTS', 'Área/Actividad', 'Versión', 'Fecha Emisión', 'Archivo', 'Estado', 'Fecha Registro'
  ]);

  crearHoja(ss, 'ENTREGA_EPP', [
    'N°', 'Fecha', 'Trabajador', 'RUT', 'EPP Entregado', 'Cantidad', 'Firma', 'Responsable Entrega', 'Fecha Registro'
  ]);

  crearHoja(ss, 'USUARIOS', [
    'Email', 'Rol', 'Nombre', 'Empresa'
  ]);

  // Empresas subcontratistas dadas de alta (módulo "Subcontratistas") —
  // cada una tiene 1+ correos autorizados en USUARIOS (Rol="subcontratista",
  // Empresa=este mismo nombre), que solo pueden entrar a su propio submódulo.
  crearHoja(ss, 'SUBCONTRATISTAS', [
    'Empresa', 'Fecha Alta', 'RUT', 'Correo Contacto', 'Telefono Contacto', 'Tipo'
  ]);

  // Registro de documentos subidos por cada subcontratista. Categoria:
  // "global" (Reglamento/Programa, comunes a todos, Empresa="__GLOBAL__"),
  // "empresa" (Carpeta de Empresa, ítem fijo, sin período),
  // "mensual" (Control Mensual, ítem fijo + Período "AAAA-MM"),
  // "herramientas" (Control de Herramientas, archivos libres sin ítem fijo),
  // "procedimientos_criticos" (Procedimientos de Trabajo Seguro — riesgos
  // críticos, archivos libres con Item = nombre que escribe el subcontratista),
  // "doctrab_<rut o nombre>" (archivos de respaldo de un trabajador puntual).
  // Estado/Motivo Rechazo: un admin aprueba o rechaza cada documento desde
  // la vista de detalle de la empresa (ver aprobarDocSubcontratista/
  // rechazarDocSubcontratista en app.js) — vacío mientras no se revise.
  crearHoja(ss, 'SUBCONTRATISTAS_DOCS', [
    'Empresa', 'Categoria', 'Item', 'Periodo', 'Archivo', 'Link', 'Fecha', 'Subido Por',
    'Estado', 'Motivo Rechazo'
  ]);

  crearHoja(ss, 'PROGRAMA_PERSONALIZADO', [
    'N°', 'Obra', 'Mes', 'Supervisor', 'Cargo', 'Actividad', 'Frecuencia',
    'Dias Marcados', 'Fecha Registro', 'Registrado Por', 'Registros PDF',
    'Datos Checklist Mensual'
  ]);

  // Matriz IPER (DS44) — la matriz se arma en una app externa aparte; acá
  // solo se sube el Excel ya terminado. Una fila por obra: subir una matriz
  // nueva para una obra que ya tenía una ACTUALIZA esa misma fila (no
  // agrega una fila nueva) — ver guardarArchivoMatrizIper en app.js.
  crearHoja(ss, 'MIPER_ARCHIVO', [
    'N°', 'Obra', 'Archivo', 'Nombre Archivo', 'Fecha Subida', 'Subido Por'
  ]);

  // Capacitación DS44 art.16 (8 hrs obligatorias) — un registro por
  // trabajador+obra. Modulos Completados guarda un JSON con el progreso de
  // cada uno de los 7 módulos (fecha, resultado, intentos). Vencimiento se
  // calcula a 2 años desde Fecha Completado (Resolución 1117 exenta, 2026).
  crearHoja(ss, 'CAPACITACION_DS44', [
    'N°', 'Trabajador', 'Rut', 'Obra', 'Fecha Inicio', 'Modulos Completados',
    'Fecha Completado', 'Fecha Vencimiento', 'Facilitador Sincronico',
    'Fecha Sincronico', 'Certificado', 'Fecha Registro', 'Registrado Por'
  ]);

  // Documentos "en curso" esperando firma de trabajadores — una fila por
  // trabajador asignado a un documento (Charla, HCR, Entrega de EPP, etc.)
  // que todavía no termina de firmarse. Genérica para varios módulos: Tipo
  // dice cuál ("charla", "hcr", "epp", ...) e IdDocumento agrupa las filas
  // de un mismo documento (todas comparten el mismo valor). Se usa para que
  // cada trabajador pueda firmar desde su propio celular con su RUT (ver
  // APPS_SCRIPT_WEBAPP_SUBCONTRATISTAS.js → misPendientesFirmar/
  // firmarPendiente) sin necesitar login de Google; una vez que todos los
  // trabajadores de un IdDocumento quedan con Firmado="Sí", la app genera
  // el documento final y lo guarda en la hoja de siempre de ese módulo, y
  // estas filas se pueden borrar.
  crearHoja(ss, 'DOCUMENTOS_PENDIENTES', [
    'IdDocumento', 'Tipo', 'Obra', 'Fecha', 'Titulo', 'Responsable',
    'Rut Trabajador', 'Nombre Trabajador', 'Firmado', 'Firma', 'Fecha Firma'
  ]);

  // Portal de fiscalización DT (Pilar 3, Ordinario 767/2023) — acceso
  // público sin login de Google, por RUT de la empresa inspeccionada.
  // Registro de cada consulta (auditoría + base del rate-limiting en
  // buscarDocumentosFiscalizacion, ver APPS_SCRIPT_WEBAPP_SUBCONTRATISTAS.js).
  crearHoja(ss, 'FISCALIZACION_ACCESOS', [
    'Fecha', 'Rut Fiscalizador', 'Rut Empresa Consultada', 'Empresa Encontrada',
    'Fecha Desde', 'Fecha Hasta', 'Resultados'
  ]);

  // Ratificación del fiscalizador sobre un documento revisado (Ordinario
  // 767, letra e: "el fiscalizador deberá ratificar... con su propia
  // identificación"). Una fila por documento ratificado.
  crearHoja(ss, 'FISCALIZACION_FIRMAS', [
    'Fecha', 'Rut Fiscalizador', 'Nombre Fiscalizador', 'Tipo Documento',
    'Id Documento', 'Titulo Documento', 'Firma'
  ]);

  // Registro de integridad: hash SHA-256 del PDF ya firmado, calculado en
  // el navegador justo después de generarlo (ver calcularHashSHA256 en
  // app.js) y guardado junto al link de Drive. Sirve como evidencia de que
  // el documento no se alteró después de firmado — un control interno
  // útil, pero esto NO es Firma Electrónica Avanzada (Ley 19.799): no
  // reemplaza una FEA acreditada si en algún momento se necesita para
  // contratos/finiquitos, solo refuerza la trazabilidad de los documentos
  // operacionales (Charla, HCR, EPP).
  crearHoja(ss, 'INTEGRIDAD_DOCUMENTOS', [
    'Fecha', 'Tipo', 'Titulo', 'Link', 'Hash SHA-256'
  ]);

  // PIN de firma del fiscalizador — igual que el de TRABAJADORES, pero
  // acá no hay una ficha previa del fiscalizador (es un visitante externo,
  // sin cuenta en la app): el registro se crea solo la primera vez que
  // ratifica algo desde el portal de fiscalización.
  crearHoja(ss, 'FISCALIZADORES_PIN', [
    'Rut Fiscalizador', 'Nombre', 'PIN (hash)', 'Fecha Creación'
  ]);

  // Respaldo de los correos enviados desde "Enviar correo" en la ficha de
  // cada subcontratista (ver enviarCorreoSubcontratista en
  // APPS_SCRIPT_WEBAPP_SUBCONTRATISTAS.js) — esa función también la crea
  // sola si hace falta, esto es solo para que quede documentada acá.
  crearHoja(ss, 'SUBCONTRATISTAS_CORREOS', [
    'Empresa', 'Destinatarios', 'Asunto', 'Mensaje', 'Adjuntos', 'Fecha', 'EnviadoPor'
  ]);

  // Elimina la hoja "Hoja 1" / "Sheet1" default si quedó vacía
  const porDefecto = ss.getSheetByName('Hoja 1') || ss.getSheetByName('Sheet1');
  if (porDefecto && porDefecto.getLastRow() === 0 && ss.getSheets().length > 1) {
    ss.deleteSheet(porDefecto);
  }

  // El popup de confirmación puede fallar según cómo se abrió el editor de
  // Apps Script (no siempre hay UI disponible) — no debe hacer fallar el
  // resto del script, que para entonces ya terminó de crear/actualizar
  // todas las pestañas.
  try { SpreadsheetApp.getUi().alert('Listo ✅ Todas las pestañas fueron creadas con sus encabezados.'); }
  catch (e) { Logger.log('Listo ✅ Todas las pestañas fueron creadas con sus encabezados.'); }
}

function crearHoja(ss, nombre, encabezados) {
  let sh = ss.getSheetByName(nombre);
  if (!sh) sh = ss.insertSheet(nombre);
  const rango = sh.getRange(1, 1, 1, encabezados.length);
  rango.setValues([encabezados]);
  rango.setFontWeight('bold').setBackground('#1f6b39').setFontColor('#ffffff');
  sh.setFrozenRows(1);
  sh.autoResizeColumns(1, encabezados.length);

  // Google Sheets extiende solo el formato del encabezado hacia abajo (y
  // hacia la derecha, más allá de las columnas con datos) cada vez que la
  // API agrega una fila nueva — por eso las filas que va escribiendo la app
  // se ven con el mismo verde/letra blanca del encabezado. Esto limpia el
  // formato de todas las filas de datos (deja fondo blanco y letra negra),
  // tanto en pestañas nuevas como al volver a ejecutar este script sobre
  // una pestaña que ya tenía filas verdes.
  const filasDatos = sh.getMaxRows() - 1;
  if (filasDatos > 0) {
    sh.getRange(2, 1, filasDatos, sh.getMaxColumns())
      .setBackground('#ffffff').setFontColor('#000000').setFontWeight('normal');
  }
}

// ------------------------------------------------------------
// OPCIONAL: agrégate a ti mismo como admin en la hoja USUARIOS
// para poder usar la app apenas la despliegues. Cambia el correo
// de abajo por el que vas a usar para entrar a la app y ejecuta
// esta función una vez (menú de funciones → agregarmeComoAdmin).
// ------------------------------------------------------------
function agregarmeComoAdmin() {
  const MI_CORREO = 'PON_AQUI_TU_CORREO@gmail.com'; // ← cámbialo
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('USUARIOS');
  sh.appendRow([MI_CORREO.toLowerCase(), 'admin', '', '']);
  try { SpreadsheetApp.getUi().alert('Agregado como admin: ' + MI_CORREO); }
  catch (e) { Logger.log('Agregado como admin: ' + MI_CORREO); }
}
