import { z } from 'zod';
export const usernameSchema=z.string().regex(/^[a-z0-9_]{3,20}$/, 'El usuario debe tener entre 3 y 20 caracteres: letras minúsculas, números y guión bajo, sin espacios.');
export const passwordSchema=z.string().min(6,'La contraseña debe tener al menos 6 caracteres.').max(72,'La contraseña no puede superar los 72 caracteres.');
export const invitationSchema=z.string().min(1,'Ingresá un código de invitación.').max(100,'El código no puede superar los 100 caracteres.').refine(value=>value===value.trim(),'El código no puede tener espacios al principio ni al final.');
export function usernameEmail(username:string){return `${usernameSchema.parse(username)}@liga-pes6.app`;}
