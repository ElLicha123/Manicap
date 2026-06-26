import { Controller, Get } from '@nestjs/common';
import { CondicionIva } from '@manicap/shared';
import { Public } from './common/decorators/public.decorator';

@Controller('health')
export class HealthController {
  @Public()
  @Get()
  check() {
    return {
      status: 'ok',
      service: 'manicap-backend',
      timestamp: new Date().toISOString(),
      // Import de prueba desde @manicap/shared: confirma el contrato compartido.
      sharedContractCheck: Object.keys(CondicionIva).length > 0 ? 'ok' : 'fail',
    };
  }
}
