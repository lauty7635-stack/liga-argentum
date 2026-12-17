import { createFileRoute } from '@tanstack/react-router';
import { MarketPanel } from '@/components/market-panel';
import { leagueOptions, pageHead } from '@/lib/league';
import { auctionsOptions } from '@/lib/auctions';
import { marketOptions } from '@/lib/community';
import { LoadError, Missing } from '@/components/league-shell';

type MarketSearch = {
  tab?: string;
  q?: string;
  position?: string;
  rating?: string;
  value?: string;
  team?: string;
};

export const Route = createFileRoute('/_authenticated/mercado')({
  head: () => pageHead('Mercado'),
  validateSearch: (search: Record<string, unknown>): MarketSearch => {
    const result: MarketSearch = {};
    if (typeof search['tab'] === 'string') result.tab = search['tab'];
    if (typeof search['q'] === 'string') result.q = search['q'];
    if (typeof search['position'] === 'string') result.position = search['position'];
    if (typeof search['rating'] === 'string') result.rating = search['rating'];
    if (typeof search['value'] === 'string') result.value = search['value'];
    if (typeof search['team'] === 'string') result.team = search['team'];
    return result;
  },
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(leagueOptions()),
      context.queryClient.ensureQueryData(marketOptions()),
      context.queryClient.ensureQueryData(auctionsOptions()),
    ]),
  component: MarketPanel,
  errorComponent: LoadError,
  notFoundComponent: Missing,
});
