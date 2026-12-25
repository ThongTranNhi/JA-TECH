import { execFileSync } from 'node:child_process';

interface MysqlContainer {
  Id: string;
  State: { Running: boolean };
  Config: { Image: string; Labels: Record<string, string>; Env: string[] };
  HostConfig: { Tmpfs?: Record<string, string>; Binds?: string[] | null };
  NetworkSettings: { Ports: Record<string, Array<{ HostIp: string; HostPort: string }> | null> };
}

/** Returns the MySQL URL only after verifying the running Docker test fixture. */
export function resolveTestDatabaseUrl(
  containerId = process.env.JA_TECH_TEST_CONTAINER_ID,
  runId = process.env.JA_TECH_TEST_RUN_ID,
  inspect = (id: string): string => execFileSync('docker', ['inspect', id], {
    encoding: 'utf8',
    timeout: 5000,
    stdio: ['ignore', 'pipe', 'ignore'],
  }),
): string {
  if (!containerId || !/^[a-f0-9]{64}$/.test(containerId) || !runId || !/^[a-f0-9]{24}$/.test(runId)) {
    throw new Error('Start the isolated MySQL fixture with npm run test:integration before running this suite.');
  }

  const [container] = JSON.parse(inspect(containerId)) as MysqlContainer[];
  const port = container?.NetworkSettings.Ports['3306/tcp'];
  const env = container?.Config.Env ?? [];
  const pass = env.find((entry) => /^MYSQL_PASSWORD=[a-f0-9]{48}$/.test(entry))?.slice('MYSQL_PASSWORD='.length);

  if (
    container?.Id !== containerId ||
    !container.State.Running ||
    container.Config.Image !== 'mysql:8.4' ||
    container.Config.Labels?.['com.ja-tech.integration'] !== runId ||
    !container.HostConfig.Tmpfs?.['/var/lib/mysql'] ||
    container.HostConfig.Binds?.length ||
    port?.length !== 1 ||
    port[0]?.HostIp !== '127.0.0.1' ||
    !/^\d{1,5}$/.test(port[0].HostPort) ||
    Number(port[0].HostPort) < 1 ||
    Number(port[0].HostPort) > 65535 ||
    !env.includes('MYSQL_USER=cp03_test') ||
    !env.includes('MYSQL_DATABASE=cp03_test') ||
    !pass
  ) {
    throw new Error('Docker container does not match the isolated MySQL integration fixture.');
  }

  return `mysql://cp03_test:${pass}@127.0.0.1:${port[0].HostPort}/cp03_test`;
}
