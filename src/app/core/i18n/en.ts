/**
 * English: the reference dictionary. Every other language must have exactly
 * these keys (see `Messages` in i18n.ts), so a missing translation fails the build.
 *
 * `{name}` placeholders are filled in by `translate(key, { name })`.
 */
export const en = {
  common: {
    cancel: 'Cancel',
    back: 'Back',
    save: 'Save',
    saving: 'Saving…',
    loading: 'Loading…',
    copy: 'Copy',
    copied: 'Copied',
    technicalDetails: 'Technical details',
    tryAgain: 'Try again',
    dismiss: 'Dismiss',
    delete: 'Delete',
    edit: 'Edit',
  },

  language: {
    label: 'Language',
  },

  update: {
    available: 'AEM {version} is available.',
    install: 'Update and restart',
    installing: 'Installing…',
    later: 'Later',
    busy: 'Finish or cancel the current download first.',
  },

  devices: {
    title: 'Devices',
    newDevice: 'New device',
    emptyTitle: 'No devices yet',
    emptyBody: 'Create one to run Android on your computer.',
    emptyCta: 'Create your first device',
    start: 'Start',
    stop: 'Stop',
    editHint: 'Change settings',
    editHintRunning: 'Stop the device to change its settings',
    confirmDelete: 'Delete “{name}” and everything on it?',
    statusRunning: 'Running',
    statusStarting: 'Starting…',
    statusStopping: 'Stopping…',
    statusStopped: 'Stopped',
    copyDiagnostics: 'Copy diagnostics',
    diagnosticsHint:
      'Copies your setup details (including folder paths) so you can paste them into a bug report.',
  },

  create: {
    title: 'New device',
    defaultName: 'My Android device',
    name: 'Name',
    type: 'Type',
    androidVersion: 'Android version',
    loadingVersions: 'Loading available versions…',
    versionsFailed: "Couldn't load the list of Android versions.",
    versionsFailedHint:
      'AEM downloads it from Google, so this needs an internet connection. Check your connection and try again.',
    installed: 'installed',
    downloadSize: '{size} MB download',
    needsDownload: '{name} needs a {size} MB download the first time.',
    advanced: 'Advanced settings',
    submit: 'Create',
    downloading: 'Downloading',
    creating: 'Creating your device…',
    downloadStopped: 'Download stopped. Nothing was left behind.',
  },

  edit: {
    title: 'Device settings',
    runningNote:
      'This device is running. Stop it before changing its settings — they are read when it starts.',
    coldBootNote:
      "Changing memory, cores or storage clears this device's saved state, so it will start from cold next time. Your apps and files are kept.",
  },

  settings: {
    memory: 'Memory (MB)',
    cores: 'Processor cores',
    storage: 'Storage (MB)',
    sdcard: 'SD card (MB)',
    graphics: 'Graphics',
    gpuAuto: 'Automatic',
    gpuHost: 'Hardware — your graphics card',
    gpuSoftware: 'Software — slower, more compatible',
    networkSpeed: 'Network speed',
    speedFull: 'Full',
    speedLte: 'LTE',
    speedHsdpa: '3G (HSDPA)',
    speedEdge: 'EDGE',
    speedGprs: 'GPRS',
    networkLatency: 'Network delay',
    latencyNone: 'None',
    latencyUmts: '3G (UMTS)',
    latencyEdge: 'EDGE',
    latencyGprs: 'GPRS',
    current: '{value} (current)',
    coldBoot: 'Always start from cold (slower, but never restores a saved state)',
    ramWarning: 'Your computer has {total} MB. Over half may make both slow.',
    coreWarning: 'Your computer has {total} cores. More will not run faster.',
  },

  setup: {
    welcome: 'Welcome to AEM',
    tagline: 'Run Android on your computer — no Android Studio required.',
    yourComputer: 'Your computer',
    installLocation: 'Install location',
    freeSpace: 'Free space',
    freeSpaceValue: '{gb} GB',
    intro: 'AEM needs to download the Android emulator (about 400 MB) before it can create devices.',
    catalogFailed: "Couldn't reach Google's download server.",
    catalogFailedHint:
      'AEM downloads the emulator from Google, so this step needs an internet connection. Check your connection and try again.',
    trying: 'Trying…',
    checking: 'Checking…',
    getStarted: 'Get started',
    downloadStopped: 'Download stopped. You can start again whenever you like.',
    platformWindowsArm:
      'Windows on ARM has not been tested yet. Things may not work; please report what happens.',
  },

  licence: {
    title: "Google's terms",
    intro: 'Android is made by Google. To download it, you need to accept their licence.',
    accept: 'Accept and download',
  },

  install: {
    position: '({index} of {total})',
    downloaded: '{percent}% — {mb} MB',
    verifying: 'Checking the download…',
    unpacking: 'Unpacking…',
    done: 'Done',
    starting: 'Starting…',
    stopping: 'Stopping…',
  },

  accel: {
    needsAdmin: 'needs administrator',
    justEnabled:
      "If you've just switched the feature on, restart your computer before checking again — Windows doesn't always ask.",
    rebootNeeded: 'Your computer needs to restart before this takes effect.',
    openFeatures: 'Open Windows features',
    checkAgain: 'Check again',
    startAnyway: 'Start anyway',
    launchFailed:
      'Couldn\'t open it automatically — use the command above, or search the Start menu for "Turn Windows features on or off".',
    summary: {
      emulatorMissing: 'The Android emulator is not installed yet.',
      ready: 'Hardware acceleration is working.',
      macUnavailable: 'Hardware acceleration does not appear to be available.',
      linuxKvm: 'KVM is not available.',
      windowsHypervisor:
        'Windows needs one feature switched on before emulators can run at full speed.',
      windowsFirmware: "Your computer's virtualization feature is switched off.",
    },
    steps: {
      restartMac: {
        title: 'Restart your Mac',
        detail:
          'macOS provides acceleration automatically. A restart usually resolves this; if it persists, please report it.',
      },
      enableKvm: {
        title: 'Enable KVM',
        detail: 'Install KVM and add your user to the kvm group, then log out and back in.',
      },
      whpxFeature: {
        title: 'Turn on Windows Hypervisor Platform',
        detail:
          'Open "Turn Windows features on or off", tick "Windows Hypervisor Platform", and press OK.',
      },
      whpxRun: {
        title: 'Or open it yourself',
        detail:
          'Press Windows+R, paste this, and press Enter. Then tick "Windows Hypervisor Platform" and press OK.',
      },
      whpxDism: {
        title: 'Or run this command as administrator',
        detail: 'Right-click the Start button, choose Terminal (Admin), and paste this command.',
      },
      restartWindows: {
        title: "Restart your computer — even if Windows doesn't ask",
        detail:
          'The feature only takes effect after a restart. Some versions of Windows do not prompt for one, so the setting can look finished when it is not. Restart before trying again.',
      },
      taskManager: {
        title: 'Check Task Manager',
        detail:
          'Press Ctrl+Shift+Esc, open the Performance tab, select CPU, and look for "Virtualization". If it says Disabled, it must be switched on in your computer\'s firmware.',
      },
      biosVirtualization: {
        title: 'Turn on virtualization in the BIOS/UEFI',
        detail:
          'Restart and open the firmware settings (usually F2, F10 or Del during startup). Look for "Intel VT-x", "AMD-V", "SVM Mode" or "Virtualization Technology" and enable it. The exact name depends on your computer\'s manufacturer.',
      },
    },
  },

  errors: {
    generic: 'Something went wrong.',
    diskFull: 'Your disk is full.',
    diskFullHint: 'Free up a few gigabytes and try again.',
    permission: "AEM doesn't have permission to write there.",
    permissionHint: 'If you use antivirus software, it may be blocking the download.',
    network: "Couldn't reach Google's servers.",
    networkHint: 'Check your internet connection and try again.',
    corrupted: 'The download was damaged in transit.',
    corruptedHint: 'This usually fixes itself — try again.',
    licence: "Google's licence needs to be accepted first.",
    exists: 'A device with that name already exists.',
    existsHint: 'Choose a different name.',
    imageMissing: "This device's Android version isn't downloaded on this computer.",
    imageMissingHint:
      'Create a new device with an installed Android version, or install it with Android Studio.',
    closedAtStart: 'The emulator closed right after starting.',
    closedAtStartHint: 'Open Technical details for the reason.',
    emulatorMissing: 'The Android emulator still needs to be installed.',
    emulatorMissingHint: 'Finish setup first.',
    stopFirst: 'Stop the device before changing its settings.',
    stopFirstHint:
      'Settings are read when the device starts, so they can only change while it is stopped.',
    storageShrink: "Storage can't be made smaller on a device that has been used.",
    storageShrinkHint: 'Choose the same size or larger, or create a new device.',
    badSetting: 'One of the settings has a value the emulator cannot use.',
    badSettingHint: 'Check the advanced settings and try again.',
    notRunning: 'That device has already stopped.',
    noSpace: 'There is not enough free disk space for this download.',
    noSpaceHint: 'Free up some space and try again.',
  },
};
