import { createFileRoute } from '@tanstack/react-router';
import { PasswordScreen } from '@/components/password-screen';
import { pageHead } from '@/lib/league';
export const Route=createFileRoute('/recuperar')({head:()=>pageHead('Recuperar contraseña'),component:PasswordScreen});
