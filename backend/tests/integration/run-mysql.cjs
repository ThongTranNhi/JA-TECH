const { randomBytes } = require('node:crypto');
const { spawnSync } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');
const path = require('node:path');

const backendDir = path.resolve(__dirname, '../..');
const mysqlImage = 'mysql:8.4';
const boundaryDbName = 'cp03_boundary_test';

/** Runs a command without using a shell or printing its arguments. */
function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: backendDir,
    encoding: 'utf8',
    timeout: 120_000,
    ...options,
  });
  if (result.error || result.status !== 0) {
    throw new Error(`${command === process.execPath ? 'Node' : command} failed (${result.error?.code ?? result.status ?? result.signal}).`);
  }
  return result.stdout?.trim() ?? '';
}

/** Waits for the temporary MySQL server to accept the test user's login over TCP. */
async function waitForMysql(containerId) {
  for (let attempt = 0; attempt < 45; attempt++) {
    const probe = spawnSync('docker', [
      'exec', containerId, 'sh', '-c',
      'MYSQL_PWD="$MYSQL_PASSWORD" mysql --protocol=TCP --host=127.0.0.1 --user="$MYSQL_USER" --database="$MYSQL_DATABASE" --execute="SELECT 1"',
    ], { stdio: 'ignore', timeout: 3_000 });
    if (probe.status === 0) return;
    await delay(1000);
  }
  throw new Error('Temporary MySQL did not become ready.');
}

/** Runs migrations, seed and Jest using only the MySQL container created for this invocation. */
async function main() {
  const runId = randomBytes(12).toString('hex');
  const rootPassword = randomBytes(24).toString('hex');
  const password = randomBytes(24).toString('hex');
  const name = `ja-tech-integration-${runId}`;
  let containerId;
  try {
    containerId = run('docker', [
      'run', '--pull=never', '--detach', '--rm', '--name', name,
      '--label', `com.ja-tech.integration=${runId}`,
      '--publish', '127.0.0.1::3306', '--tmpfs', '/var/lib/mysql:rw,size=512m',
      '--env', 'MYSQL_ROOT_PASSWORD', '--env', 'MYSQL_PASSWORD',
      '--env', 'MYSQL_USER=cp03_test', '--env', 'MYSQL_DATABASE=cp03_test',
      mysqlImage,
    ], {
      env: { ...process.env, MYSQL_ROOT_PASSWORD: rootPassword, MYSQL_PASSWORD: password },
    });
    if (!/^[a-f0-9]{64}$/.test(containerId)) {
      throw new Error('Docker did not return the temporary MySQL container ID.');
    }
    const binding = run('docker', ['port', containerId, '3306/tcp']);
    const port = /^127\.0\.0\.1:(\d+)$/.exec(binding)?.[1];
    if (!port) throw new Error('Temporary MySQL is not bound to IPv4 loopback.');

    const baseEnv = {
      ...process.env,
      NODE_ENV: 'test',
      DATABASE_URL: `mysql://cp03_test:${password}@127.0.0.1:${port}/cp03_test`,
      JA_TECH_TEST_CONTAINER_ID: containerId,
      JA_TECH_TEST_RUN_ID: runId,
    };
    delete baseEnv.TEST_DATABASE_URL;

    await waitForMysql(containerId);

    // Create a dedicated isolated database for the CP-03 2^64-1 boundary suite so it never exhausts shared AUTO_INCREMENT.
    run('docker', [
      'exec', containerId, 'sh', '-c',
      `MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql --protocol=TCP --host=127.0.0.1 --user=root --execute="CREATE DATABASE IF NOT EXISTS ${boundaryDbName} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci; GRANT ALL PRIVILEGES ON ${boundaryDbName}.* TO 'cp03_test'@'%'; FLUSH PRIVILEGES;"`,
    ]);

    // 1. Migrate, seed, and run main integration suites against cp03_test.
    run(process.execPath, [path.join(backendDir, 'node_modules/prisma/build/index.js'), 'migrate', 'deploy'], {
      env: baseEnv, stdio: 'inherit',
    });
    run(process.execPath, [path.join(backendDir, 'node_modules/ts-node/dist/bin.js'), 'prisma/seed/seed.ts'], {
      env: baseEnv, stdio: 'inherit',
    });
    run(process.execPath, [
      path.join(backendDir, 'node_modules/jest/bin/jest.js'),
      '--config', 'tests/integration/jest-integration.json',
      '--runInBand',
      '--testPathIgnorePatterns=bigint-unsigned\\.int\\.spec\\.ts',
    ], { env: baseEnv, stdio: 'inherit' });

    // 2. Migrate, seed, and run CP-03 boundary suite in its own isolated database.
    const boundaryEnv = {
      ...baseEnv,
      DATABASE_URL: `mysql://cp03_test:${password}@127.0.0.1:${port}/${boundaryDbName}`,
      JA_TECH_TEST_DB_NAME: boundaryDbName,
    };
    run(process.execPath, [path.join(backendDir, 'node_modules/prisma/build/index.js'), 'migrate', 'deploy'], {
      env: boundaryEnv, stdio: 'inherit',
    });
    run(process.execPath, [path.join(backendDir, 'node_modules/ts-node/dist/bin.js'), 'prisma/seed/seed.ts'], {
      env: boundaryEnv, stdio: 'inherit',
    });
    run(process.execPath, [
      path.join(backendDir, 'node_modules/jest/bin/jest.js'),
      '--config', 'tests/integration/jest-integration.json',
      '--runInBand',
      'tests/integration/bigint-unsigned.int.spec.ts',
    ], { env: boundaryEnv, stdio: 'inherit' });
  } finally {
    if (containerId && /^[a-f0-9]{64}$/.test(containerId)) {
      run('docker', ['stop', '--time', '5', containerId]);
    }
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
