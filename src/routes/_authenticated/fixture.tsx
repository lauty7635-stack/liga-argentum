import { createFileRoute } from '@tanstack/react-router';
import { ComingSoon } from '@/components/team-pages';
import { leagueOptions, pageHead } from '@/lib/league';
import { LoadError, Missing } from '@/components/league-shell';
export const Route = createFileRoute('/_authenticated/fixture')({head:()=>pageHead('Fixture'),loader:({context})=>context.queryClient.ensureQueryData(leagueOptions()),component:() => <ComingSoon section="Fixture"/>,errorComponent:LoadError,notFoundComponent:Missing});
