import { createFileRoute } from '@tanstack/react-router';
import { MyTeam } from '@/components/team-pages';
import { leagueOptions, pageHead } from '@/lib/league';
import { LoadError, Missing } from '@/components/league-shell';
export const Route = createFileRoute('/_authenticated/mi-equipo')({head:()=>pageHead('Mi equipo'),loader:({context})=>context.queryClient.ensureQueryData(leagueOptions()),component:MyTeam,errorComponent:LoadError,notFoundComponent:Missing});
