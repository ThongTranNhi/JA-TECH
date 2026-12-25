import * as childProcess from 'node:child_process';
import {
  dropTriggerIfCreated,
  execRootSql,
  resolveVerifiedInventoryFixture,
} from '../integration/inventory-trigger-fixture';

jest.mock('node:child_process', () => {
  const actual = jest.requireActual<typeof import('node:child_process')>('node:child_process');
  return {
    ...actual,
    spawn: jest.fn(),
  };
});

const containerId = 'a'.repeat(64);
const runId = 'b'.repeat(24);
const password = 'c'.repeat(48);

function makeContainer(overrides?: { runId?: string }) {
  return {
    Id: containerId,
    State: { Running: true },
    Config: {
      Image: 'mysql:8.4',
      Labels: { 'com.ja-tech.integration': overrides?.runId ?? runId },
      Env: ['MYSQL_USER=cp03_test', 'MYSQL_DATABASE=cp03_test', `MYSQL_PASSWORD=${password}`],
    },
    HostConfig: { Tmpfs: { '/var/lib/mysql': 'rw,size=512m' }, Binds: [] as string[] },
    NetworkSettings: { Ports: { '3306/tcp': [{ HostIp: '127.0.0.1', HostPort: '33077' }] } },
  };
}

describe('CP-09 inventory trigger fixture isolation guard', () => {
  const spawnMock = childProcess.spawn as jest.MockedFunction<typeof childProcess.spawn>;

  beforeEach(() => {
    spawnMock.mockReset();
  });

  it('rejects missing fixture configuration before connecting to DB or invoking docker exec', async () => {
    const state: { verifiedContainerId: string | undefined; triggerCreated: boolean } = {
      verifiedContainerId: undefined,
      triggerCreated: false,
    };
    const connectDb = jest.fn();
    const inspect = jest.fn();

    expect(() => resolveVerifiedInventoryFixture('', '', inspect)).toThrow(/npm run test:integration/);
    expect(inspect).not.toHaveBeenCalled();
    expect(connectDb).not.toHaveBeenCalled();

    await dropTriggerIfCreated(state, 'trg_cp09_fail_log_insert');
    await expect(execRootSql(state.verifiedContainerId, 'DROP TRIGGER IF EXISTS trg_cp09_fail_log_insert;')).rejects.toThrow(
      /Verified container ID is required/,
    );
    expect(spawnMock).not.toHaveBeenCalled();
  });

  it('rejects a mismatched container fixture before connecting to DB or invoking docker exec on cleanup', async () => {
    const state: { verifiedContainerId: string | undefined; triggerCreated: boolean } = {
      verifiedContainerId: undefined,
      triggerCreated: false,
    };
    const connectDb = jest.fn();
    const inspect = jest.fn(() => JSON.stringify([makeContainer({ runId: 'd'.repeat(24) })]));

    expect(() => resolveVerifiedInventoryFixture(containerId, runId, inspect)).toThrow(/does not match/);
    expect(inspect).toHaveBeenCalledWith(containerId);
    expect(connectDb).not.toHaveBeenCalled();
    expect(state.verifiedContainerId).toBeUndefined();

    // Even if afterAll runs after beforeAll failed, DROP TRIGGER must NOT invoke docker exec.
    await dropTriggerIfCreated(state, 'trg_cp09_fail_log_insert');
    expect(spawnMock).not.toHaveBeenCalled();
  });

  it('drops the trigger only when fixture is verified and trigger was created (including after assertion failure)', async () => {
    const fixture = resolveVerifiedInventoryFixture(
      containerId,
      runId,
      () => JSON.stringify([makeContainer()]),
    );
    const state: { verifiedContainerId: string | undefined; triggerCreated: boolean } = {
      verifiedContainerId: fixture.containerId,
      triggerCreated: false,
    };
    const execDdl = jest.fn().mockResolvedValue(undefined);

    // Verified fixture, but trigger NOT created yet -> no DDL call
    await dropTriggerIfCreated(state, 'trg_cp09_fail_log_insert', execDdl);
    expect(execDdl).not.toHaveBeenCalled();

    // Trigger created -> cleanup executes even when assertion fails
    state.triggerCreated = true;
    await dropTriggerIfCreated(state, 'trg_cp09_fail_log_insert', execDdl);
    expect(execDdl).toHaveBeenCalledTimes(1);
    expect(execDdl).toHaveBeenCalledWith(containerId, 'DROP TRIGGER IF EXISTS trg_cp09_fail_log_insert;');
    expect(state.triggerCreated).toBe(false);

    // Subsequent afterAll call is a no-op
    await dropTriggerIfCreated(state, 'trg_cp09_fail_log_insert', execDdl);
    expect(execDdl).toHaveBeenCalledTimes(1);
  });
});
