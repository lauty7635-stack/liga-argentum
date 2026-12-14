import { describe, expect, it } from 'vitest';
import { validateOffer, validMessage } from '@/lib/community';

describe('Reglas de Mercado y Chat', () => {
  it('rechaza dinero negativo en una oferta', () => {
    expect(validateOffer(-1, 100)).toBe('El dinero no puede ser negativo.');
  });

  it('rechaza una oferta superior al presupuesto', () => {
    expect(validateOffer(101, 100)).toBe('La oferta supera tu presupuesto.');
  });

  it('acepta una oferta por cero dentro del presupuesto', () => {
    expect(validateOffer(0, 100)).toBe('');
  });

  it('rechaza valores de dinero no finitos', () => {
    expect(validateOffer(Number.NaN, 100)).toBe('El dinero no puede ser negativo.');
  });

  it('acepta mensajes de hasta 500 caracteres', () => {
    expect(validMessage('a'.repeat(500))).toBe(true);
  });

  it('rechaza mensajes vacíos o de más de 500 caracteres', () => {
    expect(validMessage('   ')).toBe(false);
    expect(validMessage('a'.repeat(501))).toBe(false);
  });
});
