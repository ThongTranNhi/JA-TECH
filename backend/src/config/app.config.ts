/** Shape of the application runtime configuration. */
export interface AppConfig {
  nodeEnv: string;
  port: number;
  corsOrigins: string[];
  jwtAccessSecret: string;
  jwtAccessExpiresIn: string;
  jwtRefreshExpiresIn: string;
  jwtIssuer: string;
  jwtAudience: string;
  uploadDir: string;
  uploadMaxSizeMb: number;
  mediaBaseUrl: string;
  trustProxy: boolean;
}

/** Parses a duration string like "15m", "7d", "3600s" into seconds. */
export function parseDurationToSeconds(raw: string, fallbackSeconds: number): number {
  const match = /^(\d+)([smhd])$/i.exec(raw.trim());
  if (!match) {
    const numeric = Number(raw);
    return Number.isFinite(numeric) && numeric > 0 ? Math.floor(numeric) : fallbackSeconds;
  }
  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers: Readonly<Record<string, number>> = { s: 1, m: 60, h: 3600, d: 86400 };
  return amount * multipliers[unit];
}

/** Builds the application configuration from environment variables. */
export function loadAppConfig(): AppConfig {
  const rawMaxMb = Number(process.env.UPLOAD_MAX_SIZE_MB ?? 5);
  const uploadMaxSizeMb = Number.isFinite(rawMaxMb) && rawMaxMb > 0 ? rawMaxMb : 5;
  const mediaBaseUrl = (process.env.MEDIA_BASE_URL ?? 'http://localhost:4000/media').replace(/\/+$/, '');

  return {
    nodeEnv: process.env.NODE_ENV ?? 'development',
    port: Number(process.env.PORT ?? 4000),
    corsOrigins: (process.env.CORS_ORIGINS ?? '')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    jwtAccessSecret: process.env.JWT_ACCESS_SECRET ?? '',
    jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? '15m',
    jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '7d',
    jwtIssuer: process.env.JWT_ISSUER ?? 'ja-tech-api',
    jwtAudience: process.env.JWT_AUDIENCE ?? 'ja-tech-clients',
    uploadDir: process.env.UPLOAD_DIR ?? './storage/uploads',
    uploadMaxSizeMb,
    mediaBaseUrl,
    trustProxy: process.env.TRUST_PROXY === '1' || process.env.TRUST_PROXY === 'true',
  };
}
