import { describe,it,expect } from 'vitest';
import { usernameSchema,usernameEmail,invitationSchema } from '../lib/username-auth';
describe('Usuarios de Liga Argentum',()=>{
 it('acepta minúsculas, números y guión bajo con 3–20 caracteres',()=>{expect(usernameSchema.parse('abc')).toBe('abc');expect(usernameSchema.parse('a'.repeat(20))).toHaveLength(20);expect(usernameSchema.parse('pes_6')).toBe('pes_6');});
 it.each(['ab','a'.repeat(21),'Low','abc def','abc-def','ábc','abc@def',' abc'])('rechaza usuario inválido %s',value=>{expect(usernameSchema.safeParse(value).success).toBe(false);});
 it('usa el dominio interno solicitado',()=>{expect(usernameEmail('lauty_6')).toBe('lauty_6@liga-pes6.app');});
 it('valida el código antes de guardarlo',()=>{expect(invitationSchema.safeParse('').success).toBe(false);expect(invitationSchema.safeParse(' abc ').success).toBe(false);expect(invitationSchema.safeParse('a'.repeat(101)).success).toBe(false);expect(invitationSchema.parse('liga-amigos')).toBe('liga-amigos');});
});
