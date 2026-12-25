import { MiddlewareConsumer, Module, NestModule, RequestMethod } from '@nestjs/common';
import { AdminProductsController } from './admin-products.controller';
import { NormalizeSpecQueryMiddleware } from './normalize-spec-query.middleware';
import { ProductsController } from './products.controller';
import { ProductsRepository } from './products.repository';
import { ProductsService } from './products.service';

/** Products module exposing public catalog reads and STAFF/ADMIN CRUD endpoints. */
@Module({
  controllers: [ProductsController, AdminProductsController],
  providers: [ProductsRepository, ProductsService],
  exports: [ProductsService],
})
export class ProductsModule implements NestModule {
  /** Normalizes flat `spec[code]` query parameters before ValidationPipe executes. */
  configure(consumer: MiddlewareConsumer): void {
    consumer
      .apply(NormalizeSpecQueryMiddleware)
      .forRoutes({ path: 'products', method: RequestMethod.GET });
  }
}
