import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';
export type Team = Database['public']['Tables']['teams']['Row'];
export type Player = Database['public']['Tables']['football_players']['Row'];
export const money = (n: number) => new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
export function canManage(role: string) { return role === 'admin'; }
export function parsePlayers(csv: string, teams: Team[]) {
 const lines = csv.trim().split(/\r?\n/).filter(l => l.trim());
 if (lines[0]?.toLowerCase().replaceAll(' ', '') === 'nombre,posición,media,valor,equipo' || lines[0]?.toLowerCase().replaceAll(' ', '') === 'nombre,posicion,media,valor,equipo') lines.shift();
 if (!lines.length) throw new Error('Pegá al menos un jugador.');
 return lines.map((line, i) => {
  const cells: string[] = []; let cell = ''; let quoted = false;
  for (let j = 0; j < line.length; j++) { const c = line[j]; if(c === '"') { if(quoted && line[j+1] === '"') { cell += '"'; j++; } else quoted = !quoted; } else if(c === ',' && !quoted) { cells.push(cell.trim()); cell = ''; } else cell += c; }
  cells.push(cell.trim());
  const [name, position, ratingText, valueText, teamName] = cells; const rating = Number(ratingText); const value = Number(valueText);
  if(quoted || cells.length !== 5 || !name || !position || !ratingText || !valueText || !Number.isInteger(rating) || rating < 1 || rating > 99 || !Number.isFinite(value) || value < 0) throw new Error(`Fila ${i+1}: revisá nombre, posición, media (1–99), valor y equipo.`);
  const team = teams.find(t => t.name.toLowerCase() === teamName?.toLowerCase());
  if(teamName && !team) throw new Error(`Fila ${i+1}: el equipo «${teamName}» no existe.`);
  return { name, position: position.toUpperCase(), rating, value, team_id: team?.id ?? null };
 });
}
export const leagueOptions = () => queryOptions({ queryKey: ['league'], queryFn: async () => {
 const {data: auth, error: authError} = await supabase.auth.getUser(); if(authError || !auth.user) throw new Error('Iniciá sesión para continuar.');
 const [teams, players, roles, profiles] = await Promise.all([supabase.from('teams').select('*').order('name'),supabase.from('football_players').select('*').order('rating',{ascending:false}),supabase.from('user_roles').select('*'),supabase.from('profiles').select('*')]);
 for(const r of [teams, players, roles, profiles]) if(r.error) throw new Error('No pudimos cargar la liga. Intentá nuevamente.');
 return { teams: teams.data ?? [], players: players.data ?? [], profiles: profiles.data ?? [], userId: auth.user.id, role: roles.data?.find(r => r.user_id === auth.user.id)?.role ?? 'jugador' };
}});
export function pageHead(title: string) { const description = 'Tu torneo de PES 6 entre amigos. Equipos, planteles y toda la liga en un solo lugar.'; return {meta:[{title:`${title} · Liga Argentum`},{name:'description',content:description},{property:'og:title',content:`${title} · Liga Argentum`},{property:'og:description',content:description},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}; }
