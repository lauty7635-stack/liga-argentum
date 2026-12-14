import { createFileRoute } from '@tanstack/react-router';
import { ChatPanel } from '@/components/chat-panel';
import { leagueOptions, pageHead } from '@/lib/league';
import { chatOptions } from '@/lib/community';
import { LoadError, Missing } from '@/components/league-shell';

export const Route = createFileRoute('/_authenticated/chat')({
  head: () => pageHead('Chat'),
  validateSearch: (search: Record<string, unknown>) => ({
    conversation: typeof search['conversation'] === 'string' ? search['conversation'] : undefined,
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(leagueOptions()),
      context.queryClient.ensureQueryData(chatOptions()),
    ]),
  component: ChatPanel,
  errorComponent: LoadError,
  notFoundComponent: Missing,
});
