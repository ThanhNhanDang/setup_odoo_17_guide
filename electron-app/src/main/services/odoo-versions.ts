// ---------------------------------------------------------------------------
// Odoo Version Registry — single source of truth for version-specific config
// ---------------------------------------------------------------------------

export type OdooVersionKey = '15' | '17' | '18' | '19' | '20';

export interface OdooVersionConfig {
  readonly key: OdooVersionKey;
  readonly label: string;
  readonly settingsLabel: string;          // e.g. 'Odoo 17 (Python 3.11, PG 16)'
  readonly branch: string;
  readonly pythonVersion: string;
  readonly pythonUrl: string;
  readonly pythonVersionPrefix: string;
  readonly pythonDirName: string;            // e.g. 'Python310', 'Python311', 'Python312'
  readonly postgresVersion: string;
  readonly postgresUrl: string;
  readonly postgresDockerImage: string;
  readonly pgvector: boolean;                // Odoo 19 needs pgvector for AI modules
  readonly pgvectorUrl: string;              // pgvector Windows release zip (empty if pgvector=false)
  readonly baseDirSuffix: string;            // e.g. 'odoo_15_base'
  readonly defaultProjectsSubdir: string;    // e.g. 'odoo15'
  readonly domainSuffix: string;              // e.g. 'odoo17.local' for *.odoo17.local domains
  readonly defaultDbPort: string;             // unique PG port per version to avoid conflicts
  readonly color: string;                    // badge color
  readonly extraPipPackages: readonly string[];  // extra pip packages beyond requirements.txt
}

// Extra packages beyond requirements.txt — disabled for now pending
// cryptography/pyOpenSSL version compatibility testing.
// TODO: re-enable after validating against each Odoo version's venv.
const COMMON_EXTRA_PACKAGES: readonly string[] = [];

// Gevent stack for longpolling/websocket on Windows.
// Odoo requirements.txt excludes gevent on Windows (sys_platform != 'win32')
// but we need it for the separate gevent worker process.
// Shared across all versions that need gevent (17, 18, 19).
const GEVENT_PACKAGES: readonly string[] = [
  'greenlet',
  'zope.interface',
  'zope.event',
  'gevent',
];

// Extra packages commonly needed by custom Odoo 17 modules.
// Installed with `pip install --no-deps` after requirements.txt to avoid
// upgrading/downgrading Odoo's pinned packages (e.g. cryptography==3.4.8).
//
// IMPORTANT: Because --no-deps is used, transitive dependencies that aren't
// already in Odoo's requirements.txt must be listed explicitly here.
// google-auth is pinned to 2.14.x because >=2.15 requires cryptography>=38
// which conflicts with Odoo 17's pyopenssl==21 + cryptography==3.4.8.
const ODOO17_EXTRA_PACKAGES: readonly string[] = [
  // --- Google API (pinned to avoid cryptography conflict) ---
  'google-auth>=2.14,<2.15',
  'google-auth-httplib2',
  'google-api-core',
  'google-api-python-client',
  'googleapis-common-protos',
  'proto-plus',
  'protobuf',
  'httplib2',
  'uritemplate',
  'cachetools',
  'rsa',
  'pyasn1',
  'pyasn1-modules',
  // --- Data & document processing ---
  'numpy',
  'pandas',
  'tzdata',
  'openpyxl',
  'et-xmlfile',
  'python-docx',
  'python-pptx',
  // --- Reporting & PDF ---
  'PyPDF2>=3.0',
  'pdf2image',
  'reportlab_qrcode',
  'python-barcode',
  'genshi',
  'py3o.template',
  'pyjon.utils',
  // --- Network & messaging ---
  'paho-mqtt',
  'python-socketio',
  'python-engineio',
  'bidict',
  'websockets',
  // --- Utilities ---
  'httpagentparser',
  'debugpy',
  'sqlparse',
  'typing_extensions',
  'unoconv',
  'pyodbc',
];

export const ODOO_VERSIONS: Readonly<Record<OdooVersionKey, OdooVersionConfig>> = {
  '15': {
    key: '15',
    label: 'Odoo 15',
    settingsLabel: 'Odoo 15 (Python 3.10, PG 14)',
    branch: '15.0',
    pythonVersion: 'Python 3.10',
    pythonUrl: 'https://www.python.org/ftp/python/3.10.11/python-3.10.11-amd64.exe',
    pythonVersionPrefix: '3.10',
    pythonDirName: 'Python310',
    postgresVersion: '14',
    postgresUrl: 'https://get.enterprisedb.com/postgresql/postgresql-14.15-1-windows-x64.exe',
    postgresDockerImage: 'postgres:14',
    pgvector: false,
    pgvectorUrl: '',
    baseDirSuffix: 'odoo_15_base',
    defaultProjectsSubdir: 'odoo15',
    domainSuffix: 'odoo15.local',
    defaultDbPort: '5415',
    color: '#3b82f6',   // blue
    extraPipPackages: [...COMMON_EXTRA_PACKAGES, 'PyPDF2>=3.0'],
  },
  '17': {
    key: '17',
    label: 'Odoo 17',
    settingsLabel: 'Odoo 17 (Python 3.11, PG 16)',
    branch: '17.0',
    pythonVersion: 'Python 3.11',
    pythonUrl: 'https://www.python.org/ftp/python/3.11.4/python-3.11.4-amd64.exe',
    pythonVersionPrefix: '3.11',
    pythonDirName: 'Python311',
    postgresVersion: '16',
    postgresUrl: 'https://get.enterprisedb.com/postgresql/postgresql-16.6-1-windows-x64.exe',
    postgresDockerImage: 'postgres:16',
    pgvector: false,
    pgvectorUrl: '',
    baseDirSuffix: 'odoo_17_base',
    defaultProjectsSubdir: 'odoo17',
    domainSuffix: 'odoo17.local',
    defaultDbPort: '5434',
    color: '#f0883e',   // orange (current accent)
    extraPipPackages: [...COMMON_EXTRA_PACKAGES, ...GEVENT_PACKAGES, ...ODOO17_EXTRA_PACKAGES],
  },
  '18': {
    key: '18',
    label: 'Odoo 18',
    settingsLabel: 'Odoo 18 (Python 3.12, PG 16)',
    branch: '18.0',
    pythonVersion: 'Python 3.12',
    pythonUrl: 'https://www.python.org/ftp/python/3.12.7/python-3.12.7-amd64.exe',
    pythonVersionPrefix: '3.12',
    pythonDirName: 'Python312',
    postgresVersion: '16',
    postgresUrl: 'https://get.enterprisedb.com/postgresql/postgresql-16.6-1-windows-x64.exe',
    postgresDockerImage: 'postgres:16',
    pgvector: false,
    pgvectorUrl: '',
    baseDirSuffix: 'odoo_18_base',
    defaultProjectsSubdir: 'odoo18',
    domainSuffix: 'odoo18.local',
    defaultDbPort: '5418',
    color: '#a855f7',   // purple
    extraPipPackages: [...COMMON_EXTRA_PACKAGES, ...GEVENT_PACKAGES],
  },
  '19': {
    key: '19',
    label: 'Odoo 19',
    settingsLabel: 'Odoo 19 (Python 3.12, PG 16 + pgvector)',
    branch: '19.0',
    pythonVersion: 'Python 3.12',
    pythonUrl: 'https://www.python.org/ftp/python/3.12.7/python-3.12.7-amd64.exe',
    pythonVersionPrefix: '3.12',
    pythonDirName: 'Python312',
    postgresVersion: '16',
    postgresUrl: 'https://get.enterprisedb.com/postgresql/postgresql-16.6-1-windows-x64.exe',
    postgresDockerImage: 'pgvector/pgvector:pg16',  // pgvector image for AI modules
    pgvector: true,
    pgvectorUrl: 'https://github.com/portalcorp/pgvector_compiled/releases/download/v0.16.105/pgvector-x86_64-pc-windows-msvc-pg16.zip',
    baseDirSuffix: 'odoo_19_base',
    defaultProjectsSubdir: 'odoo19',
    domainSuffix: 'odoo19.local',
    defaultDbPort: '5419',
    color: '#22c55e',   // green
    extraPipPackages: [...COMMON_EXTRA_PACKAGES, ...GEVENT_PACKAGES],
  },
  // Odoo 20 (branch 20.0): release.py → Python 3.12–3.14, PostgreSQL >= 16.
  // requirements.txt is the 19.0 set minus pre-3.12 pins; gevent still excluded on win32.
  '20': {
    key: '20',
    label: 'Odoo 20',
    settingsLabel: 'Odoo 20 (Python 3.12, PG 16 + pgvector)',
    branch: '20.0',
    pythonVersion: 'Python 3.12',
    pythonUrl: 'https://www.python.org/ftp/python/3.12.7/python-3.12.7-amd64.exe',
    pythonVersionPrefix: '3.12',
    pythonDirName: 'Python312',
    postgresVersion: '16',
    postgresUrl: 'https://get.enterprisedb.com/postgresql/postgresql-16.6-1-windows-x64.exe',
    postgresDockerImage: 'pgvector/pgvector:pg16',
    pgvector: true,
    pgvectorUrl: 'https://github.com/portalcorp/pgvector_compiled/releases/download/v0.16.105/pgvector-x86_64-pc-windows-msvc-pg16.zip',
    baseDirSuffix: 'odoo_20_base',
    defaultProjectsSubdir: 'odoo20',
    domainSuffix: 'odoo20.local',
    defaultDbPort: '5420',
    color: '#ef4444',   // red
    extraPipPackages: [...COMMON_EXTRA_PACKAGES, ...GEVENT_PACKAGES],
  },
};

export const DEFAULT_ODOO_VERSION: OdooVersionKey = '17';

export const ALL_VERSIONS: readonly OdooVersionKey[] = ['15', '17', '18', '19', '20'];

/**
 * PostgreSQL versions to scan when detecting native installs.
 * Derived from registry — unique PG versions (sorted desc), plus common older ones.
 */
export const PG_SCAN_VERSIONS: readonly string[] = (() => {
  const fromRegistry = new Set(ALL_VERSIONS.map(v => ODOO_VERSIONS[v].postgresVersion));
  // Also scan older PG versions that users might have installed manually
  for (const older of ['15', '14', '13']) fromRegistry.add(older);
  return [...fromRegistry].sort((a, b) => Number(b) - Number(a));
})();

export function getVersionConfig(version: string): OdooVersionConfig {
  const config = ODOO_VERSIONS[version as OdooVersionKey];
  if (!config) {
    throw new Error(`Unknown Odoo version: ${version}. Supported: ${ALL_VERSIONS.join(', ')}`);
  }
  return config;
}

export function isValidVersion(version: string): version is OdooVersionKey {
  return version in ODOO_VERSIONS;
}

/**
 * Merge registry defaults with user URL overrides.
 * Only pythonUrl and postgresUrl are overridable.
 */
export function getEffectiveVersionConfig(
  version: string,
  urlOverrides?: Record<string, { pythonUrl?: string; postgresUrl?: string }>
): OdooVersionConfig {
  const config = getVersionConfig(version);
  const overrides = urlOverrides?.[version];
  if (!overrides) return config;
  return {
    ...config,
    ...(overrides.pythonUrl ? { pythonUrl: overrides.pythonUrl } : {}),
    ...(overrides.postgresUrl ? { postgresUrl: overrides.postgresUrl } : {}),
  };
}

/**
 * Get Python detection candidate paths for a specific version.
 */
export function getPythonCandidates(version: string): readonly string[] {
  const config = getVersionConfig(version);
  const localAppData = process.env.LOCALAPPDATA || '';
  return [
    // Per-user install (InstallAllUsers=0)
    `${localAppData}\\Programs\\Python\\${config.pythonDirName}\\python.exe`,
    // System-wide install (InstallAllUsers=1)
    `C:\\Program Files\\Python${config.pythonVersionPrefix.replace('.', '')}\\python.exe`,
    `C:\\Program Files\\${config.pythonDirName}\\python.exe`,
    `C:\\${config.pythonDirName}\\python.exe`,
    // Common alternative paths
    `C:\\Python${config.pythonVersionPrefix.replace('.', '')}\\python.exe`,
  ];
}
