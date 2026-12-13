import { createFileRoute } from '@tanstack/react-router';
import { AdminPanel } from '@/components/admin-panel';
import { leagueOptions, pageHead } from '@/lib/league';
import { LoadError, Missing } from '@/components/league-shell';
export const Route = createFileRoute('/_authenticated/admin')({head:()=>pageHead('Administración'),loader:({context})=>context.queryClient.ensureQueryData(leagueOptions()),component:AdminPanel,errorComponent:LoadError,notFoundComponent:Missing});
