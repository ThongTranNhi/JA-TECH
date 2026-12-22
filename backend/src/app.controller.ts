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
  @ApiOkResponse({ description: 'Service is running' })
  getHealth(): HealthStatus {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }
}
