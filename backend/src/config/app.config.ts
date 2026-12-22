/** Shape of the application runtime configuration. */
export interface AppConfig {
  nodeEnv: string;
  port: number;
  corsOrigins: string[];
}

/** Builds the application configuration from environment variables. */
export function loadAppConfig(): AppConfig {
  return {
    nodeEnv: process.env.NODE_ENV ?? 'development',
    port: Number(process.env.PORT ?? 4000),
    corsOrigins: (process.env.CORS_ORIGINS ?? '')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  };
}
