import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';

/** Response payload of the health check endpoint. */
export interface HealthStatus {
  status: 'ok';
  timestamp: string;
}

@ApiTags('system')
@Controller('health')
export class AppController {
  /** Returns the liveness status of the API service. */
  @Get()
  @ApiOkResponse({
    description: 'Service is running',
    schema: {
      type: 'object',
      required: ['success', 'data'],
      properties: {
        success: { type: 'boolean', enum: [true], example: true },
        data: {
          type: 'object',
          required: ['status', 'timestamp'],
          properties: {
            status: { type: 'string', enum: ['ok'], example: 'ok' },
            timestamp: { type: 'string', format: 'date-time', example: '2026-12-22T09:00:00.000Z' },
          },
        },
      },
    },
  })
  getHealth(): HealthStatus {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }
}
