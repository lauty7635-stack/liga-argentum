import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';

export type Tournament = Database['public']['Tables']['league_tournaments']['Row'];
export type Match = Database['public']['Tables']['tournament_matches']['Row'];
export type FixtureGame = { round_number: number; home_team_id: string; away_team_id: string };
export const tournamentStatuses: Record<string, string> = {
  borrador: 'Borrador', en_curso: 'En curso', fase_regular_finalizada: 'Fase regular finalizada', finalizado: 'Finalizado',
};
export const tieLabels: Record<string, string> = {
  diferencia_gol: 'Diferencia de gol', goles_favor: 'Goles a favor', enfrentamiento_directo: 'Enfrentamiento directo',
};
export const tournamentName = z.string().trim().min(1, 'Ingresá un nombre.').max(80, 'El nombre admite hasta 80 caracteres.');
export const tournamentConfig = z.object({
  name: tournamentName,
  regular_format: z.enum(['solo_ida', 'ida_vuelta']),
  win_points: z.number().int().nonnegative('Los puntos no pueden ser negativos.'),
  draw_points: z.number().int().nonnegative('Los puntos no pueden ser negativos.'),
  loss_points: z.number().int().nonnegative('Los puntos no pueden ser negativos.'),
  tie_breakers: z.array(z.enum(['diferencia_gol', 'goles_favor', 'enfrentamiento_directo'])).length(3).refine(v => new Set(v).size === 3, 'No repitas criterios de desempate.'),
  playoff_qualifiers: z.union([z.literal(4), z.literal(8)]),
  playoff_format: z.enum(['un_partido', 'ida_vuelta']),
});

/** Circle method. The odd-team cyclic orientation balances the round with a bye. */
export function generateFixture(teamIds: string[], format: string): FixtureGame[] {
  const count = teamIds.length;
  if (count < 2 || count > 16 || new Set(teamIds).size !== count || teamIds.some(id => !id)) {
    throw new Error('Elegí entre 2 y 16 equipos distintos de la liga.');
  }
  if (!['solo_ida', 'ida_vuelta'].includes(format)) throw new Error('Elegí un formato válido.');
  const order = new Map(teamIds.map((id, i) => [id, i]));
  let circle: (string | null)[] = [...teamIds];
  if (count % 2) circle.push(null);
  const rounds = circle.length - 1;
  const games: FixtureGame[] = [];
  for (let round = 0; round < rounds; round++) {
    for (let i = 0; i < circle.length / 2; i++) {
      let home = circle[i];
      let away = circle[circle.length - 1 - i];
      if (!home || !away) continue;
      const swap = count % 2
        ? ((order.get(away)! - order.get(home)! + count) % count) > Math.floor(count / 2)
        : i === 0 ? round % 2 === 1 : i % 2 === 1;
      if (swap) [home, away] = [away, home];
      games.push({ round_number: round + 1, home_team_id: home, away_team_id: away });
    }
    circle = [circle[0] ?? null, circle[circle.length - 1] ?? null, ...circle.slice(1, -1)];
  }
  return format === 'ida_vuelta'
    ? [...games, ...games.map(g => ({ round_number: g.round_number + rounds, home_team_id: g.away_team_id, away_team_id: g.home_team_id }))]
    : games;
}

export function hasResults(matches: Match[]) {
  return matches.some(m => m.status === 'jugado' || m.home_goals !== null || m.away_goals !== null || m.result_submitted_by !== null || m.result_confirmed_by !== null);
}
export function canSchedule(userId: string, role: string, homeOwner: string | null, awayOwner: string | null) {
  return role === 'admin' || (role === 'jugador' && (userId === homeOwner || userId === awayOwner));
}
export function localDateInput(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
export const tournamentsOptions = () => queryOptions({
  queryKey: ['tournaments'],
  queryFn: async () => {
    const [seasons, tournaments, participants] = await Promise.all([
      supabase.from('league_seasons').select('*').order('created_at', { ascending: false }),
      supabase.from('league_tournaments').select('*').order('created_at', { ascending: false }),
      supabase.from('tournament_teams').select('*'),
    ]);
    for (const response of [seasons, tournaments, participants]) if (response.error) throw response.error;
    return { seasons: seasons.data ?? [], tournaments: tournaments.data ?? [], participants: participants.data ?? [] };
  },
});
export const fixtureOptions = (id: string) => queryOptions({
  queryKey: ['tournaments', 'fixture', id],
  queryFn: async () => {
    if (!id) return [] as Match[];
    const { data, error } = await supabase.from('tournament_matches').select('*').eq('tournament_id', id).order('round_number').order('created_at');
    if (error) throw error;
    return data ?? [];
  },
});
export function useTournamentChange() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (job: () => PromiseLike<{ error: unknown }>) => {
      const result = await job();
      if (result.error) throw result.error;
    },
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['tournaments'] }); toast.success('Cambios guardados.'); },
    onError: (e: Error) => toast.error(e.message || 'No pudimos guardar los cambios. Revisá los datos y tus permisos.'),
  });
}