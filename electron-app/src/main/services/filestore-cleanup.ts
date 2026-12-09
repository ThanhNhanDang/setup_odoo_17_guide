// ---------------------------------------------------------------------------
// One-time migration: remove orphan filestores left by older app versions.
//
// Before v1.14.1, "Drop database" only ran `dropdb`, leaving
// <data_dir>/filestore/<db> on disk. This scans every project once and removes
// filestore folders whose database no longer exists on that project's
// PostgreSQL server.
//
// Safety: a project is only cleaned when its DB list was read successfully
// (psql exit 0 AND the list contains template1). Otherwise it is skipped and
// retried on the next app start. Projects already processed are recorded in
// <userData>/filestore-cleanup.json so the scan runs once per project.
// ---------------------------------------------------------------------------

import * as fs from 'fs';
import * as path from 'path';
import { runCmd } from '../utils/shell';
import { findPostgresBin } from './detection';
import { parseIniFile, iniGet } from './ini-parser';

const MIGRATION_ID = 'orphan-filestore-v1';
const DB_NAME_RE = /^[a-zA-Z0-9_\-.]+$/;

interface CleanupState {
  readonly migration: string;
  readonly doneProjects: readonly string[];
}

type LogFn = (msg: string) => void;

function readState(stateFile: string): CleanupState {
  try {
    const raw = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
    if (raw?.migration === MIGRATION_ID && Array.isArray(raw.doneProjects)) {
      return { migration: MIGRATION_ID, doneProjects: raw.doneProjects };
    }
  } catch { /* first run */ }
  return { migration: MIGRATION_ID, doneProjects: [] };
}

function writeState(stateFile: string, state: CleanupState): void {
  try { fs.writeFileSync(stateFile, JSON.stringify(state, null, 2), 'utf8'); } catch { /* retry next start */ }
}

/** Project folders (containing odoo.conf) under the given projects dirs. */
function listProjectDirs(projectsDirs: readonly string[]): string[] {
  const result = new Set<string>();
  for (const dir of projectsDirs) {
    if (!dir || !fs.existsSync(dir)) continue;
    for (const entry of fs.readdirSync(dir)) {
      const projPath = path.resolve(dir, entry);
      if (fs.existsSync(path.join(projPath, 'odoo.conf'))) result.add(projPath);
    }
  }
  return [...result];
}

/** All database names on the project's PG server, or null if not reliably known. */
async function listAllDatabases(pgBin: string, conf: Record<string, string>): Promise<Set<string> | null> {
  const psql = path.join(pgBin, 'psql.exe');
  const env = { ...process.env, PGPASSWORD: conf.password } as NodeJS.ProcessEnv;
  const { code, output } = await runCmd(
    `"${psql}" -h ${conf.host} -p ${conf.port} -U ${conf.user} -d postgres -tA -c "SELECT datname FROM pg_database"`,
    undefined, env,
  );
  if (code !== 0) return null;
  const names = new Set(output.split('\n').map(l => l.trim()).filter(l => DB_NAME_RE.test(l)));
  return names.has('template1') ? names : null;
}

async function cleanProject(projPath: string, pgBin: string, log: LogFn): Promise<boolean> {
  const ini = parseIniFile(path.join(projPath, 'odoo.conf'));
  const conf = {
    host: iniGet(ini, 'options', 'db_host', 'localhost'),
    port: iniGet(ini, 'options', 'db_port', '5432'),
    user: iniGet(ini, 'options', 'db_user', 'odoo'),
    password: iniGet(ini, 'options', 'db_password', 'odoo'),
  };
  if (!/^[\w.\-]+$/.test(conf.host) || !/^\d{1,5}$/.test(conf.port) || !/^[\w.\-]+$/.test(conf.user)) {
    return true; // unusable config — nothing we can safely do, don't retry forever
  }

  const dataDir = iniGet(ini, 'options', 'data_dir', '') || path.join(projPath, 'data');
  const filestoreRoot = path.resolve(dataDir, 'filestore');
  if (!fs.existsSync(filestoreRoot)) return true;

  const databases = await listAllDatabases(pgBin, conf);
  if (!databases) return false; // PG unreachable — retry next start

  for (const entry of fs.readdirSync(filestoreRoot)) {
    const dir = path.resolve(filestoreRoot, entry);
    if (databases.has(entry) || !dir.startsWith(filestoreRoot + path.sep)) continue;
    try {
      if (!fs.statSync(dir).isDirectory()) continue;
      await fs.promises.rm(dir, { recursive: true, force: true });
      log(`[filestore-cleanup] Removed orphan filestore: ${dir}`);
    } catch (e) {
      log(`[filestore-cleanup] Failed to remove ${dir}: ${e}`);
    }
  }
  return true;
}

/**
 * Remove orphan filestores across all projects. Runs once per project;
 * projects whose PostgreSQL could not be queried are retried next time.
 */
export async function cleanupOrphanFilestores(
  projectsDirs: readonly string[],
  stateFile: string,
  log: LogFn,
): Promise<void> {
  const state = readState(stateFile);
  const pending = listProjectDirs(projectsDirs).filter(p => !state.doneProjects.includes(p));
  if (pending.length === 0) return;

  const pgBin = findPostgresBin();
  if (!pgBin) return;

  const done = [...state.doneProjects];
  for (const projPath of pending) {
    try {
      if (await cleanProject(projPath, pgBin, log)) done.push(projPath);
    } catch (e) {
      log(`[filestore-cleanup] Skipped ${projPath}: ${e}`);
    }
  }
  writeState(stateFile, { migration: MIGRATION_ID, doneProjects: done });
}
