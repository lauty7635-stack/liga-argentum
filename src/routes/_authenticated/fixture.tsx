import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { TournamentPanel } from '@/components/tournament-panel';
import { leagueOptions, pageHead } from '@/lib/league';
import { tournamentsOptions } from '@/lib/tournaments';
import { LoadError, Missing } from '@/components/league-shell';
export const Route = createFileRoute('/_authenticated/fixture')({
  head: () => pageHead('Fixture'),
  validateSearch: z.object({ season: z.string().optional(), tournament: z.string().optional(), mine: z.boolean().optional() }),
  loader: ({ context }) => Promise.all([
    context.queryClient.ensureQueryData(leagueOptions()),
    context.queryClient.ensureQueryData(tournamentsOptions()),
  ]),
  component: TournamentPanel,
  errorComponent: LoadError,
  notFoundComponent: Missing,
});
