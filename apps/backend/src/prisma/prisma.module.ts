import {
  Global,
  Inject,
  Module,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ClsService } from 'nestjs-cls';
import {
  createExtendedPrismaClient,
  ExtendedPrismaClient,
} from './prisma.extension';

/** Token de inyeccion del PrismaClient extendido. */
export const PRISMA = Symbol('PRISMA');

/** Azucar sintactico: `constructor(@InjectPrisma() private prisma: ExtendedPrismaClient)`. */
export const InjectPrisma = (): ParameterDecorator => Inject(PRISMA);

@Global()
@Module({
  providers: [
    {
      provide: PRISMA,
      inject: [ClsService],
      useFactory: (cls: ClsService) => createExtendedPrismaClient(cls),
    },
  ],
  exports: [PRISMA],
})
export class PrismaModule implements OnModuleInit, OnModuleDestroy {
  constructor(@Inject(PRISMA) private readonly prisma: ExtendedPrismaClient) {}

  async onModuleInit(): Promise<void> {
    await this.prisma.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.prisma.$disconnect();
  }
}
