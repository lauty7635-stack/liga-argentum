import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { NewsPanel } from '@/components/news-panel';
import { LoadError, Missing } from '@/components/league-shell';
import { leagueOptions,pageHead } from '@/lib/league';
import { newsOptions,expensiveOptions } from '@/lib/news';
export const Route=createFileRoute('/_authenticated/noticias')({head:()=>pageHead('Noticias'),validateSearch:z.object({team:z.string().optional(),type:z.string().optional(),page:z.number().optional()}),loaderDeps:({search})=>({team:search.team,type:search.type,page:Math.max(1,search.page??1)}),loader:({context,deps})=>Promise.all([context.queryClient.ensureQueryData(leagueOptions()),context.queryClient.ensureQueryData(newsOptions(deps.team,deps.type,deps.page)),context.queryClient.ensureQueryData(expensiveOptions())]),component:NewsPanel,errorComponent:LoadError,notFoundComponent:Missing});
