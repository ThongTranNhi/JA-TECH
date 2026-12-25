import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

/** Shared Prisma database client managing connection lifecycle within NestJS. */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  /** Connects to the database when the application module initializes. */
  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  /** Gracefully disconnects from the database when the application shuts down. */
  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
