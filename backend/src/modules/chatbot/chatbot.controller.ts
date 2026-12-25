import { Body, Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { ChatbotQueryDto, ChatbotResponseDto } from './dto/chatbot-query.dto';
import { ChatbotService } from './chatbot.service';

/** Public grounded catalog chatbot endpoint (CP-15). */
@ApiTags('chatbot')
@UseGuards(ThrottlerGuard)
@Controller('chatbot')
export class ChatbotController {
  constructor(private readonly chatbotService: ChatbotService) {}

  /** Queries real MySQL catalog data using deterministic Vietnamese/English parsing. */
  @Post('query')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiOperation({ summary: 'Search catalog using natural language (grounded in live MySQL data)' })
  @ApiOkResponse({ type: ChatbotResponseDto })
  query(@Body() dto: ChatbotQueryDto): Promise<ChatbotResponseDto> {
    return this.chatbotService.query(dto);
  }
}
