import { SetMetadata } from '@nestjs/common';

/** Marca un endpoint como publico (sin auth). Lo consume el JwtAuthGuard (Fase 3). */
export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
