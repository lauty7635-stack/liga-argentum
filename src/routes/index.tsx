import { createFileRoute } from '@tanstack/react-router';
import { AuthScreen } from '@/components/auth-screen';
import { pageHead } from '@/lib/league';
export const Route = createFileRoute('/')({head:()=>pageHead('Bienvenido'),component:AuthScreen});
