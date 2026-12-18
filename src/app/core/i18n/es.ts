import type { Messages } from './i18n';

/**
 * Spanish (Latin America): "tú", "computadora", "descargar".
 * Typed as `Messages`, so a key missing here or misspelled fails the build.
 */
export const es: Messages = {
  common: {
    cancel: 'Cancelar',
    back: 'Atrás',
    save: 'Guardar',
    saving: 'Guardando…',
    loading: 'Cargando…',
    copy: 'Copiar',
    copied: 'Copiado',
    technicalDetails: 'Detalles técnicos',
    tryAgain: 'Reintentar',
    dismiss: 'Cerrar',
    delete: 'Eliminar',
    edit: 'Editar',
  },

  language: {
    label: 'Idioma',
  },

  update: {
    available: 'Ya está disponible AEM {version}.',
    install: 'Actualizar y reiniciar',
    installing: 'Instalando…',
    later: 'Más tarde',
    busy: 'Termina o cancela la descarga en curso primero.',
  },

  devices: {
    title: 'Dispositivos',
    newDevice: 'Nuevo dispositivo',
    emptyTitle: 'Todavía no hay dispositivos',
    emptyBody: 'Crea uno para usar Android en tu computadora.',
    emptyCta: 'Crea tu primer dispositivo',
    start: 'Iniciar',
    stop: 'Detener',
    editHint: 'Cambiar la configuración',
    editHintRunning: 'Detén el dispositivo para cambiar su configuración',
    confirmDelete: '¿Eliminar “{name}” y todo su contenido?',
    statusRunning: 'En ejecución',
    statusStarting: 'Iniciando…',
    statusStopping: 'Deteniendo…',
    statusStopped: 'Detenido',
    copyDiagnostics: 'Copiar diagnóstico',
    diagnosticsHint:
      'Copia los datos de tu instalación (incluidas las rutas de carpetas) para que los pegues en un reporte de error.',
  },

  create: {
    title: 'Nuevo dispositivo',
    defaultName: 'Mi dispositivo Android',
    name: 'Nombre',
    type: 'Tipo',
    androidVersion: 'Versión de Android',
    loadingVersions: 'Cargando las versiones disponibles…',
    versionsFailed: 'No se pudo cargar la lista de versiones de Android.',
    versionsFailedHint:
      'AEM la descarga desde Google, así que necesitas conexión a internet. Revisa tu conexión y vuelve a intentarlo.',
    installed: 'instalada',
    downloadSize: 'descarga de {size} MB',
    needsDownload: '{name} requiere una descarga de {size} MB la primera vez.',
    advanced: 'Configuración avanzada',
    submit: 'Crear',
    downloading: 'Descargando',
    creating: 'Creando tu dispositivo…',
    downloadStopped: 'Se detuvo la descarga. No quedó nada a medias.',
  },

  edit: {
    title: 'Configuración del dispositivo',
    runningNote:
      'Este dispositivo está en ejecución. Detenlo antes de cambiar su configuración: se lee al iniciarlo.',
    coldBootNote:
      'Si cambias la memoria, los núcleos o el almacenamiento, se borra el estado guardado de este dispositivo y la próxima vez iniciará desde cero. Tus apps y archivos se conservan.',
  },

  settings: {
    memory: 'Memoria (MB)',
    cores: 'Núcleos del procesador',
    storage: 'Almacenamiento (MB)',
    sdcard: 'Tarjeta SD (MB)',
    graphics: 'Gráficos',
    gpuAuto: 'Automático',
    gpuHost: 'Por hardware: tu tarjeta gráfica',
    gpuSoftware: 'Por software: más lento, más compatible',
    networkSpeed: 'Velocidad de red',
    speedFull: 'Completa',
    speedLte: 'LTE',
    speedHsdpa: '3G (HSDPA)',
    speedEdge: 'EDGE',
    speedGprs: 'GPRS',
    networkLatency: 'Retraso de red',
    latencyNone: 'Ninguno',
    latencyUmts: '3G (UMTS)',
    latencyEdge: 'EDGE',
    latencyGprs: 'GPRS',
    current: '{value} (actual)',
    coldBoot: 'Iniciar siempre desde cero (más lento, pero nunca restaura un estado guardado)',
    ramWarning: 'Tu computadora tiene {total} MB. Usar más de la mitad puede volver lentos a ambos.',
    coreWarning: 'Tu computadora tiene {total} núcleos. Usar más no lo hará más rápido.',
  },

  setup: {
    welcome: 'Te damos la bienvenida a AEM',
    tagline: 'Usa Android en tu computadora, sin necesidad de Android Studio.',
    yourComputer: 'Tu computadora',
    installLocation: 'Ubicación de instalación',
    freeSpace: 'Espacio libre',
    freeSpaceValue: '{gb} GB',
    intro:
      'AEM necesita descargar el emulador de Android (unos 400 MB) antes de poder crear dispositivos.',
    catalogFailed: 'No se pudo conectar con el servidor de descargas de Google.',
    catalogFailedHint:
      'AEM descarga el emulador desde Google, así que este paso necesita conexión a internet. Revisa tu conexión y vuelve a intentarlo.',
    trying: 'Intentando…',
    checking: 'Verificando…',
    getStarted: 'Comenzar',
    downloadStopped: 'Se detuvo la descarga. Puedes volver a empezar cuando quieras.',
    platformWindowsArm:
      'Windows en ARM todavía no se ha probado. Es posible que algunas cosas no funcionen; por favor, cuéntanos qué pasa.',
  },

  licence: {
    title: 'Términos de Google',
    intro: 'Android es de Google. Para descargarlo, necesitas aceptar su licencia.',
    accept: 'Aceptar y descargar',
  },

  install: {
    position: '({index} de {total})',
    downloaded: '{percent} % — {mb} MB',
    verifying: 'Verificando la descarga…',
    unpacking: 'Descomprimiendo…',
    done: 'Listo',
    starting: 'Iniciando…',
    stopping: 'Deteniendo…',
  },

  accel: {
    needsAdmin: 'requiere administrador',
    justEnabled:
      'Si acabas de activar la función, reinicia tu computadora antes de volver a verificar; Windows no siempre lo pide.',
    rebootNeeded: 'Tu computadora necesita reiniciarse para que esto surta efecto.',
    openFeatures: 'Abrir características de Windows',
    checkAgain: 'Verificar de nuevo',
    startAnyway: 'Iniciar de todos modos',
    launchFailed:
      'No se pudo abrir automáticamente. Usa el comando de arriba o busca en el menú Inicio "Activar o desactivar las características de Windows".',
    summary: {
      emulatorMissing: 'El emulador de Android todavía no está instalado.',
      ready: 'La aceleración por hardware funciona.',
      macUnavailable: 'Parece que la aceleración por hardware no está disponible.',
      linuxKvm: 'KVM no está disponible.',
      windowsHypervisor:
        'Windows necesita activar una función para que los emuladores funcionen a máxima velocidad.',
      windowsFirmware: 'La virtualización de tu computadora está desactivada.',
    },
    steps: {
      restartMac: {
        title: 'Reinicia tu Mac',
        detail:
          'macOS ofrece la aceleración automáticamente. Reiniciar suele resolverlo; si el problema continúa, repórtalo, por favor.',
      },
      enableKvm: {
        title: 'Activa KVM',
        detail: 'Instala KVM y agrega tu usuario al grupo kvm. Luego cierra sesión y vuelve a entrar.',
      },
      whpxFeature: {
        title: 'Activa la Plataforma del hipervisor de Windows',
        detail:
          'Abre "Activar o desactivar las características de Windows", marca "Plataforma del hipervisor de Windows" y presiona Aceptar.',
      },
      whpxRun: {
        title: 'O ábrelo tú mismo',
        detail:
          'Presiona Windows+R, pega esto y presiona Enter. Luego marca "Plataforma del hipervisor de Windows" y presiona Aceptar.',
      },
      whpxDism: {
        title: 'O ejecuta este comando como administrador',
        detail:
          'Haz clic derecho en el botón Inicio, elige Terminal (Administrador) y pega este comando.',
      },
      restartWindows: {
        title: 'Reinicia tu computadora, aunque Windows no lo pida',
        detail:
          'La función solo surte efecto después de reiniciar. Algunas versiones de Windows no lo piden, así que puede parecer que ya quedó cuando no es así. Reinicia antes de volver a intentarlo.',
      },
      taskManager: {
        title: 'Revisa el Administrador de tareas',
        detail:
          'Presiona Ctrl+Shift+Esc, abre la pestaña Rendimiento, selecciona CPU y busca "Virtualización". Si dice Deshabilitado, hay que activarla en el firmware de tu computadora.',
      },
      biosVirtualization: {
        title: 'Activa la virtualización en el BIOS/UEFI',
        detail:
          'Reinicia y entra a la configuración del firmware (normalmente con F2, F10 o Supr al encender). Busca "Intel VT-x", "AMD-V", "SVM Mode" o "Virtualization Technology" y actívala. El nombre exacto depende del fabricante de tu computadora.',
      },
    },
  },

  errors: {
    generic: 'Algo salió mal.',
    diskFull: 'Tu disco está lleno.',
    diskFullHint: 'Libera algunos gigabytes y vuelve a intentarlo.',
    permission: 'AEM no tiene permiso para escribir ahí.',
    permissionHint: 'Si usas un antivirus, es posible que esté bloqueando la descarga.',
    network: 'No se pudo conectar con los servidores de Google.',
    networkHint: 'Revisa tu conexión a internet y vuelve a intentarlo.',
    corrupted: 'La descarga se dañó en el camino.',
    corruptedHint: 'Esto suele resolverse solo: vuelve a intentarlo.',
    licence: 'Primero hay que aceptar la licencia de Google.',
    exists: 'Ya existe un dispositivo con ese nombre.',
    existsHint: 'Elige otro nombre.',
    imageMissing: 'La versión de Android de este dispositivo no está descargada en esta computadora.',
    imageMissingHint:
      'Crea un dispositivo nuevo con una versión de Android instalada, o instálala con Android Studio.',
    closedAtStart: 'El emulador se cerró justo después de iniciar.',
    closedAtStartHint: 'Abre los Detalles técnicos para ver el motivo.',
    emulatorMissing: 'Todavía hay que instalar el emulador de Android.',
    emulatorMissingHint: 'Termina la configuración inicial primero.',
    stopFirst: 'Detén el dispositivo antes de cambiar su configuración.',
    stopFirstHint:
      'La configuración se lee al iniciar el dispositivo, así que solo puede cambiarse mientras está detenido.',
    storageShrink: 'No se puede reducir el almacenamiento de un dispositivo que ya se usó.',
    storageShrinkHint: 'Elige el mismo tamaño o uno mayor, o crea un dispositivo nuevo.',
    badSetting: 'Una de las opciones tiene un valor que el emulador no puede usar.',
    badSettingHint: 'Revisa la configuración avanzada y vuelve a intentarlo.',
    notRunning: 'Ese dispositivo ya se detuvo.',
    noSpace: 'No hay suficiente espacio libre en el disco para esta descarga.',
    noSpaceHint: 'Libera algo de espacio y vuelve a intentarlo.',
  },
};
