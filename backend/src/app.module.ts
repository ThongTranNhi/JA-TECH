import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { loadAppConfig } from './config/app.config';

/**
 * Root module. Business modules in src/modules/ will be registered here
 * as they are implemented in later phases.
 */
@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true, load: [loadAppConfig] })],
  controllers: [AppController],
})
export class AppModule {}
