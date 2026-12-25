import { resolveTestDatabaseUrl } from '../integration/verify-test-db';

const containerId = 'a'.repeat(64);
const runId = 'b'.repeat(24);
const password = 'c'.repeat(48);

/** Builds inspect metadata for a disposable loopback MySQL instance. */
function makeContainer() {
  return {
    Id: containerId,
    State: { Running: true },
    Config: {
      Image: 'mysql:8.4',
      Labels: { 'com.ja-tech.integration': runId },
      Env: ['MYSQL_USER=cp03_test', 'MYSQL_DATABASE=cp03_test', `MYSQL_PASSWORD=${password}`],
    },
    HostConfig: { Tmpfs: { '/var/lib/mysql': 'rw,size=512m' }, Binds: [] as string[] },
    NetworkSettings: { Ports: { '3306/tcp': [{ HostIp: '127.0.0.1', HostPort: '33077' }] } },
  };
}

describe('resolveTestDatabaseUrl', () => {
  it('derives the URL from the inspected fixture rather than environment URL values', () => {
    const inspect = jest.fn(() => JSON.stringify([makeContainer()]));
    expect(resolveTestDatabaseUrl(containerId, runId, inspect)).toBe(
      `mysql://cp03_test:${password}@127.0.0.1:33077/cp03_test`,
    );
    expect(inspect).toHaveBeenCalledWith(containerId);
  });

  it('rejects missing or invalid fixture identifiers before calling Docker', () => {
    const inspect = jest.fn();
    expect(() => resolveTestDatabaseUrl('', '', inspect)).toThrow(/npm run test:integration/);
    expect(() => resolveTestDatabaseUrl('invalid', runId, inspect)).toThrow(/npm run test:integration/);
    expect(inspect).not.toHaveBeenCalled();
  });

  it('rejects a container that belongs to a different integration run', () => {
    expect(() => resolveTestDatabaseUrl(containerId, 'd'.repeat(24), () => JSON.stringify([makeContainer()])))
      .toThrow(/does not match/);
  });

  it('rejects a non-loopback published port', () => {
    const container = makeContainer();
    container.NetworkSettings.Ports['3306/tcp'][0].HostIp = '0.0.0.0';
    expect(() => resolveTestDatabaseUrl(containerId, runId, () => JSON.stringify([container]))).toThrow(/does not match/);
  });

  it('rejects containers without disposable storage or with a bind mount', () => {
    const container = makeContainer();
    delete (container.HostConfig.Tmpfs as Record<string, string>)['/var/lib/mysql'];
    expect(() => resolveTestDatabaseUrl(containerId, runId, () => JSON.stringify([container]))).toThrow(/does not match/);
    const bound = makeContainer();
    bound.HostConfig.Binds.push('shared:/var/lib/mysql');
    expect(() => resolveTestDatabaseUrl(containerId, runId, () => JSON.stringify([bound]))).toThrow(/does not match/);
  });
});
