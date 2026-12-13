import { createFileRoute } from '@tanstack/react-router';
import { ComingSoon } from '@/components/team-pages';
import { leagueOptions, pageHead } from '@/lib/league';
import { LoadError, Missing } from '@/components/league-shell';
export const Route = createFileRoute('/_authenticated/tabla')({head:()=>pageHead('Tabla'),loader:({context})=>context.queryClient.ensureQueryData(leagueOptions()),component:() => <ComingSoon section="Tabla"/>,errorComponent:LoadError,notFoundComponent:Missing});
