import { Module } from '@nestjs/common';
import { ProductsModule } from '../products/products.module';
import { ChatbotController } from './chatbot.controller';
import { ChatbotService } from './chatbot.service';

/** Chatbot module providing grounded catalog search backed by ProductsService (CP-15). */
@Module({
  imports: [ProductsModule],
  controllers: [ChatbotController],
  providers: [ChatbotService],
  exports: [ChatbotService],
})
export class ChatbotModule {}
