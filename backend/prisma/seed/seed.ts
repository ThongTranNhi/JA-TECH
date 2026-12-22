/**
 * Development seed entry point.
 * Phase 0: no data is seeded yet. Seed logic will be added together with the models in Phase 1.
 * Never run against production.
 */
async function runSeed(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Seeding is not allowed in production');
  }
  console.log('Seed: nothing to seed in Phase 0.');
}

runSeed().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
