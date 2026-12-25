const ALLOWED_SEED_ENVS: ReadonlySet<string> = new Set(['development', 'test']);
const ALLOWED_FLAGS: ReadonlySet<string> = new Set(['--catalog']);

export interface ParsedSeedOptions {
  nodeEnv: string;
  includeCatalog: boolean;
}

export interface GroupSeedStats {
  created: number;
  existing: number;
  conflicts: string[];
}

export function createGroupStats(): GroupSeedStats {
  return { created: 0, existing: 0, conflicts: [] };
}

/**
 * Validates NODE_ENV and CLI flags BEFORE opening any database connection or writing any files.
 * Only 'development' and 'test' are allowed. Only the optional '--catalog' flag is accepted.
 */
export function validateSeedInvocation(
  nodeEnv: string | undefined,
  args: readonly string[],
): ParsedSeedOptions {
  const env = nodeEnv ?? '';
  if (!ALLOWED_SEED_ENVS.has(env)) {
    throw new Error(
      `Seeding is only allowed when NODE_ENV is "development" or "test" (received "${env}")`,
    );
  }

  let includeCatalog = false;
  for (const arg of args) {
    if (!ALLOWED_FLAGS.has(arg)) {
      throw new Error(`Unsupported seed flag "${arg}". Supported flags: --catalog`);
    }
    if (arg === '--catalog') {
      includeCatalog = true;
    }
  }

  return { nodeEnv: env, includeCatalog };
}
