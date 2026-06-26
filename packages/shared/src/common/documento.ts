/**
 * Validacion de documentos fiscales argentinos.
 * CUIT/CUIL: 11 digitos con digito verificador modulo 11.
 * DNI: 7 u 8 digitos.
 */

/** Valida el digito verificador de un CUIT/CUIL (11 digitos). */
export function isValidCuit(value: string): boolean {
  const clean = value.replace(/\D/g, '');
  if (clean.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(clean)) return false; // todos iguales

  const mult = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += Number(clean[i]) * mult[i];
  }
  let verifier = 11 - (sum % 11);
  if (verifier === 11) verifier = 0;
  if (verifier === 10) return false; // CUIT invalido
  return verifier === Number(clean[10]);
}

/** Valida un DNI (7 u 8 digitos). */
export function isValidDni(value: string): boolean {
  return /^\d{7,8}$/.test(value.replace(/\D/g, ''));
}
