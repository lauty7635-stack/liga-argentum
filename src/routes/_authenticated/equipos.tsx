import { createFileRoute } from '@tanstack/react-router';
import { Teams } from '@/components/team-pages';
import { leagueOptions, pageHead } from '@/lib/league';
import { LoadError, Missing } from '@/components/league-shell';
export const Route = createFileRoute('/_authenticated/equipos')({head:()=>pageHead('Equipos'),loader:({context})=>context.queryClient.ensureQueryData(leagueOptions()),component:Teams,errorComponent:LoadError,notFoundComponent:Missing});
