import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Prefijo global de la API. Las rutas quedan bajo /api.
  app.setGlobalPrefix('api');

  // CORS para el frontend (Next.js).
  app.enableCors({
    origin: process.env.FRONTEND_URL ?? 'http://localhost:3000',
    credentials: true,
  });

  const port = Number(process.env.PORT ?? 3001);
  await app.listen(port);

  Logger.log(`Backend escuchando en http://localhost:${port}/api`, 'Bootstrap');
}

void bootstrap();
