import { createFileRoute } from '@tanstack/react-router';
import { PasswordScreen } from '@/components/password-screen';
import { pageHead } from '@/lib/league';
export const Route=createFileRoute('/reset-password')({head:()=>pageHead('Nueva contraseña'),component:()=> <PasswordScreen reset/>});
