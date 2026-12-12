export interface DeviceConfigRow {
  labelFr: string;
  labelEn: string;
  value: string;
  copyLabel?: string;
}

export interface InjectedDeviceRecord {
  id: string;
  title: string;
  deviceType: string;
  deviceId: string;
  adId: string;
  notificationTokens?: string;
  locale: string;
  accentColor: string;
}

export interface PlayConfigSyncEntry {
  date: string;
  radio: string;
  gmsVer: string;
  status: string;
}

export const GALAXY_S22_IDENTIFIERS: DeviceConfigRow[] = [
  { labelFr: "Identifiant Android", labelEn: 'Android ID', value: '3867290799904350142', copyLabel: 'Android ID' },
  { labelFr: 'Code IIEM (IMEI)', labelEn: 'IMEI', value: '354818254529107', copyLabel: 'IMEI' },
  { labelFr: 'Numéro de série', labelEn: 'Serial Number', value: 'r0q:R3CT60MHGWL', copyLabel: 'Numéro de série' },
  { labelFr: 'Nom sympathique', labelEn: 'Friendly Name', value: 'Galaxy S22' },
  { labelFr: 'Région & Fuseau', labelEn: 'Region & Timezone', value: 'fr-CA • America/Toronto (Montreal)' },
];

export const GALAXY_S22_HARDWARE: DeviceConfigRow[] = [
  { labelFr: 'SoC / Matériel', labelEn: 'SoC / Hardware', value: 'Qualcomm Snapdragon (qcom) • 8 cœurs' },
  { labelFr: 'Modèle / Produit', labelEn: 'Model / Product', value: 'SM-S901W • r0q / r0qcsx' },
  { labelFr: 'Fabricant & Marque', labelEn: 'Manufacturer & Brand', value: 'samsung (android-samsung-ss)' },
  { labelFr: 'Mémoire Totale (RAM)', labelEn: 'Total RAM', value: '7 580 258 304 Octets (8 Go LPDDR5)' },
  { labelFr: 'Résolution Écran', labelEn: 'Display Resolution', value: '1080 x 2340 pixels • 480 DPI' },
  { labelFr: 'Plus petite largeur', labelEn: 'Smallest Width', value: '360 dp (Normal layout)' },
  { labelFr: 'Graphismes 3D', labelEn: '3D Graphics', value: 'GLES 196610 (3.2) • Vulkan Level 1 (v4198400)' },
  { labelFr: 'Clé OEM Google Play', labelEn: 'Google Play OEM Key', value: 'FMC (Fast Mobile Config)' },
  { labelFr: 'Plateformes Natives', labelEn: 'Native ABIs', value: 'arm64-v8a, armeabi-v7a, armeabi' },
];

export const GALAXY_S22_NETWORK: DeviceConfigRow[] = [
  { labelFr: 'Opérateur SIM Actuel', labelEn: 'Current SIM Carrier', value: 'Fido (MCC 302, MNC 370)' },
  { labelFr: 'Fournisseur Cellulaire', labelEn: 'Cellular Provider', value: 'Fido / Rogers (MCC 302, MNC 720)' },
  { labelFr: 'IMSI Tronqué', labelEn: 'Truncated IMSI', value: '302370507900000 (DD)', copyLabel: 'IMSI' },
  { labelFr: 'Rôles Actifs SIM', labelEn: 'Active SIM Roles', value: 'Voice, Data, SMS (Data Roaming: Disabled)' },
  { labelFr: 'Téléphonie Matérielle', labelEn: 'Radio Capabilities', value: 'GSM, IMS, SingleReg, eUICC, LTE/5G' },
  { labelFr: 'Micrologiciel Radio', labelEn: 'Baseband Firmware', value: 'S901WVLU3CWGI,S901WVLU3CWGI' },
  { labelFr: 'Bootloader Firmware', labelEn: 'Bootloader Firmware', value: 'S901WVLU3CWGI' },
  { labelFr: "Heure d'inscription SIM", labelEn: 'SIM Registration Time', value: '21 août 2022, 20 h 26 min 05 s UTC' },
  { labelFr: 'Dernière connexion données', labelEn: 'Last Data Sync', value: '27 sept. 2023, 01 h 42 min 53 s UTC (Internal Trigger)' },
];

export const GALAXY_S22_SECURITY: DeviceConfigRow[] = [
  { labelFr: 'Audio Matériel', labelEn: 'Hardware Audio', value: 'android.hardware.audio.pro (Low-Latency Output)' },
  { labelFr: 'Microphone', labelEn: 'Microphone', value: 'Studio Microphone PCM 44.1/48 kHz' },
  { labelFr: 'Capteurs & Biométrie', labelEn: 'Sensors & Biometrics', value: 'Fingerprint, Face, Accel, Barometer, Gyro, SensorHub (v29)' },
  { labelFr: 'Keystore Matériel', labelEn: 'Hardware Keystore', value: 'StrongBox Keystore (v4) • Hardware Level 100' },
  { labelFr: 'Knox SDK Supporté', labelEn: 'Supported Knox SDK', value: 'Samsung Knox API Levels 33, 34, 35, 36' },
  { labelFr: 'SDK Android & Services', labelEn: 'Android SDK & GMS', value: 'API 33 (Android 13) • Play Services 233515045' },
  { labelFr: 'Niveau Patch Sécurité', labelEn: 'Security Patch Level', value: '2023-08-01 (Verified Boot & FBE)' },
  {
    labelFr: 'Certificats Sans Fil',
    labelEn: 'Wireless Certificates',
    value: 'pQCiqOznWXJsMOtUFQOoAlW1zig=, Pcsad29a5jlLVFIZ9U5JX6bj0ao=',
    copyLabel: 'Certificats Sans Fil',
  },
  {
    labelFr: 'Empreinte SE (Build)',
    labelEn: 'Build Fingerprint',
    value: 'samsung/r0qcsx/r0q:13/TP1A.220624.014/S901WVLU3CWGI:user/release-keys',
    copyLabel: 'Build Fingerprint',
  },
];

export const INJECTED_MOBILE_DEVICES: InjectedDeviceRecord[] = [
  {
    id: 'sm-g988w-1',
    title: '1. Appareil Android 10 • SM-G988W (17 oct. 2020 à 11:08)',
    deviceType: 'SM-G988W (Galaxy S20 Ultra 5G)',
    deviceId: '25b50a79-a376-4c39-84bb-967e48ba241d',
    adId: '32fe168e-4d34-4e0c-8e67-4ab2c289750a',
    notificationTokens: 'eyJw******************** (x2 tokens)',
    locale: 'fr_FR',
    accentColor: '#0381FE',
  },
  {
    id: 'sm-g988w-2',
    title: '2. Appareil Android 10 • SM-G988W (17 oct. 2020 à 14:12)',
    deviceType: 'SM-G988W (Galaxy S20 Ultra 5G)',
    deviceId: '3f8712d2-af4a-4a68-8224-65a50917ba6c',
    adId: 'fe80f423-7ba1-4664-a28e-e8b92d9e5626',
    locale: 'fr_FR',
    accentColor: '#06B6D4',
  },
  {
    id: 'lg-h873',
    title: '3. Appareil Android 9 • LG-H873 (23 sept. 2020 à 10:12)',
    deviceType: 'LG-H873 (LG G6 Canada)',
    deviceId: '8f6eb0ce-fdf1-45e5-89e2-51738bede4e1',
    adId: '4e857c50-0f47-4a0b-9c5c-1bac013e4a74',
    locale: 'fr_CA',
    accentColor: '#10B981',
  },
];

export const PLAY_CONFIG_SYNC_HISTORY: PlayConfigSyncEntry[] = [
  { date: '27 sept. 2023, 01 h 42 min 53 s UTC', radio: 'S901WVLU3CWGI', gmsVer: '233515045', status: '200 OK' },
  { date: '21 sept. 2023, 08 h 56 min 41 s UTC', radio: 'S901WVLU3CWGI', gmsVer: '233515045', status: '200 OK' },
  { date: '13 sept. 2023, 21 h 37 min 44 s UTC', radio: 'S901WVLU3CWGI', gmsVer: '233414045', status: '200 OK' },
  { date: '2 sept. 2023, 10 h 03 min 28 s UTC', radio: 'S901WVLU3CWGI', gmsVer: '233316045', status: '200 OK' },
  { date: '1 sept. 2023, 04 h 24 min 40 s UTC', radio: 'S901WVLS3CWF2', gmsVer: '233316045', status: '200 OK' },
  { date: '29 août 2023, 03 h 20 min 49 s UTC', radio: 'S901WVLS3CWF2', gmsVer: '233217045', status: '200 OK' },
  { date: '19 août 2023, 09 h 05 min 05 s UTC', radio: 'S901WVLS3CWF2', gmsVer: '233116045', status: '200 OK' },
  { date: '5 août 2023, 08 h 53 min 51 s UTC', radio: 'S901WVLS3CWF2', gmsVer: '233013045', status: '200 OK' },
  { date: '29 juill. 2023, 21 h 54 min 15 s UTC', radio: 'S901WVLS3CWF2', gmsVer: '232617045', status: '200 OK' },
  { date: '25 juill. 2023, 10 h 03 min 10 s UTC', radio: 'S901WVLS3CWF2', gmsVer: '232518045', status: '200 OK' },
  { date: '23 juill. 2023, 19 h 27 min 35 s UTC', radio: 'S901WVLS3CWF2', gmsVer: '232516045', status: '200 OK' },
];

export const GALAXY_S22_CLIPBOARD_DUMP = `=== DONNÉES DU SERVICE DE CONFIGURATION ANDROID ===
Appareil: Samsung Galaxy S22 (SM-S901W)
Identifiant Android: 3867290799904350142
Code IIEM: 354818254529107
Numéro de série: r0q:R3CT60MHGWL
Nom sympathique: Galaxy S22
Région: fr-CA (America/Toronto)
Opérateur SIM: Fido (302370 / 302720)
IMSI: 302370507900000 (DD)
Matériel: Qualcomm Snapdragon (8 cœurs, 8 Go RAM - 7 580 258 304 Octets)
Écran: 1080x2340 px, 480 DPI, Smallest Width 360 px
Micrologiciel: S901WVLU3CWGI
GLES: 196610 (3.2) • Vulkan: Level 1 (4198400)
Android SDK: 33 (Android 13) • Play Services: 233515045
Empreinte: samsung/r0qcsx/r0q:13/TP1A.220624.014/S901WVLU3CWGI:user/release-keys
Certificats sans fil: pQCiqOznWXJsMOtUFQOoAlW1zig=, Pcsad29a5jlLVFIZ9U5JX6bj0ao=

=== APPAREILS MOBILES INJECTÉS (Zoubirou Ilyes - 17 oct. 2020) ===
1. SM-G988W (Android 10, 17 oct. 2020 11:08) | ID: 25b50a79-a376-4c39-84bb-967e48ba241d | AdID: 32fe168e-4d34-4e0c-8e67-4ab2c289750a | fr_FR
2. SM-G988W (Android 10, 17 oct. 2020 14:12) | ID: 3f8712d2-af4a-4a68-8224-65a50917ba6c | AdID: fe80f423-7ba1-4664-a28e-e8b92d9e5626 | fr_FR
3. LG-H873 (Android 9, 23 sept. 2020 10:12) | ID: 8f6eb0ce-fdf1-45e5-89e2-51738bede4e1 | AdID: 4e857c50-0f47-4a0b-9c5c-1bac013e4a74 | fr_CA`;
