import { Global, Module } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { ZodValidationPipe } from 'nestjs-zod';
import { AllExceptionsFilter } from './filters/all-exceptions.filter';

/**
 * Registra los providers transversales de forma global:
 *  - AllExceptionsFilter: formato de error uniforme.
 *  - ZodValidationPipe: valida automaticamente todo DTO creado con createZodDto.
 */
@Global()
@Module({
  providers: [
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_PIPE, useClass: ZodValidationPipe },
  ],
})
export class CommonModule {}
