import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller';
import { loadAppConfig } from './config/app.config';
import { AuditLogsModule } from './modules/audit-logs/audit-logs.module';
import { AuthModule } from './modules/auth/auth.module';
import { BannersModule } from './modules/banners/banners.module';
import { BrandsModule } from './modules/brands/brands.module';
import { CartModule } from './modules/cart/cart.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { ChatbotModule } from './modules/chatbot/chatbot.module';
import { InventoryModule } from './modules/inventory/inventory.module';
import { OrdersModule } from './modules/orders/orders.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { ProductsModule } from './modules/products/products.module';
import { ReportsModule } from './modules/reports/reports.module';
import { RolesModule } from './modules/roles/roles.module';
import { SpecificationsModule } from './modules/specifications/specifications.module';
import { MediaStorageModule } from './modules/storage/media-storage.module';
import { UploadsModule } from './modules/uploads/uploads.module';
import { UsersModule } from './modules/users/users.module';
import { PrismaModule } from './prisma/prisma.module';

/**
 * Root module. Business modules in src/modules/ are registered here
 * as they are implemented across checkpoints.
 */
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [loadAppConfig] }),
    JwtModule.register({ global: true }),
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 120 }]),
    PrismaModule,
    MediaStorageModule,
    AuditLogsModule,
    RolesModule,
    UsersModule,
    AuthModule,
    CategoriesModule,
    BrandsModule,
    SpecificationsModule,
    UploadsModule,
    ProductsModule,
    InventoryModule,
    CartModule,
    PaymentsModule,
    OrdersModule,
    BannersModule,
    ReportsModule,
    ChatbotModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
