import { spawn } from 'node:child_process';
import { resolveTestDatabaseUrl } from './verify-test-db';

const CONTAINER_ID_PATTERN = /^[a-f0-9]{64}$/;

/** Verified test fixture context returned only after Docker inspection succeeds. */
export interface VerifiedInventoryFixture {
  databaseUrl: string;
  containerId: string;
}

/**
 * Verifies the isolated MySQL Docker fixture and returns both the DB URL
 * and the verified container ID. Never returns a container ID on failure.
 */
export function resolveVerifiedInventoryFixture(
  containerId = process.env.JA_TECH_TEST_CONTAINER_ID,
  runId = process.env.JA_TECH_TEST_RUN_ID,
  inspect?: (id: string) => string,
): VerifiedInventoryFixture {
  const databaseUrl = resolveTestDatabaseUrl(containerId, runId, inspect);
  if (!containerId || !CONTAINER_ID_PATTERN.test(containerId)) {
    throw new Error('Verified container ID is required to run DDL against the isolated MySQL fixture.');
  }
  return { databaseUrl, containerId };
}

/**
 * Executes DDL SQL directly against a previously verified temporary MySQL container.
 * Accepts the verified container ID explicitly and never falls back to process.env.
 */
export async function execRootSql(verifiedContainerId: string | undefined, sql: string): Promise<void> {
  if (!verifiedContainerId || !CONTAINER_ID_PATTERN.test(verifiedContainerId)) {
    throw new Error('Verified container ID is required to execute MySQL root DDL.');
  }
  await new Promise<void>((resolve, reject) => {
    const child = spawn(
      'docker',
      [
        'exec',
        '-i',
        verifiedContainerId,
        'sh',
        '-c',
        'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql --protocol=TCP --host=127.0.0.1 --user=root --database="$MYSQL_DATABASE"',
      ],
      { stdio: ['pipe', 'ignore', 'pipe'] },
    );
    let stderr = '';
    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString('utf8');
    });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`MySQL root DDL failed (${code}): ${stderr.trim()}`));
      }
    });
    child.stdin.end(sql);
  });
}

/**
 * Drops a temporary trigger only when both the fixture has been verified
 * and the trigger was confirmed created.
 */
export async function dropTriggerIfCreated(
  state: { verifiedContainerId: string | undefined; triggerCreated: boolean },
  triggerName: string,
  execDdl: (verifiedContainerId: string | undefined, sql: string) => Promise<void> = execRootSql,
): Promise<void> {
  if (!state.verifiedContainerId || !state.triggerCreated) {
    return;
  }
  await execDdl(state.verifiedContainerId, `DROP TRIGGER IF EXISTS ${triggerName};`);
  state.triggerCreated = false;
}
