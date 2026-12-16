import { describe, expect, it } from 'vitest';
import { authCallbackError } from './supabase';

describe('retorno de autenticación', () => {
  it('deja libres los enlaces a secciones de la portada', () => {
    expect(authCallbackError('?utm_source=app', '#funciones')).toBeNull();
    expect(authCallbackError('', '#preguntas')).toBeNull();
  });

  it('reconoce códigos de confirmación y errores de OAuth sin atribuirlos al mismo proveedor', () => {
    expect(authCallbackError('?error_code=otp_expired', '')).toContain('confirmación');
    expect(authCallbackError('', '#error=access_denied')).toContain('Acceso cancelado');
  });

  it('muestra un mensaje propio si solo llega una descripción en la URL', () => {
    const message = authCallbackError('', '#error_description=mensaje+externo');
    expect(message).toContain('Vuelve a intentarlo');
    expect(message).not.toContain('mensaje externo');
  });
});
