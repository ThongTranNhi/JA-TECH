import { Module } from '@nestjs/common';
import { PaymentsService } from './payments.service';

/** Payments module encapsulating COD and simulated DEMO_ONLINE payment rules. */
@Module({
  providers: [PaymentsService],
  exports: [PaymentsService],
})
export class PaymentsModule {}
