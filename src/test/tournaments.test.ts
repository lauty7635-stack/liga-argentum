import { describe, expect, it } from 'vitest';
import { canSchedule, generateFixture, hasResults, localDateInput, tournamentConfig } from '@/lib/tournaments';
import type { Match } from '@/lib/tournaments';

describe('Fixture por rotación', () => {
  for (let n = 2; n <= 16; n++) {
    const teams = Array.from({ length: n }, (_, i) => `team-${i}`);
    it(`${n} equipos: todos contra todos, una vez por fecha y localías equilibradas`, () => {
      const games = generateFixture(teams, 'solo_ida');
      expect(games).toHaveLength(n * (n - 1) / 2);
      expect(new Set(games.map(g => [g.home_team_id, g.away_team_id].sort().join('/'))).size).toBe(games.length);
      const rounds = n % 2 ? n : n - 1;
      for (let round = 1; round <= rounds; round++) {
        const played = games.filter(g => g.round_number === round).flatMap(g => [g.home_team_id, g.away_team_id]);
        expect(played).toHaveLength(n - n % 2);
        expect(new Set(played).size).toBe(played.length);
        if (n % 2) expect(teams.filter(t => !played.includes(t))).toHaveLength(1);
      }
      for (const team of teams) {
        const home = games.filter(g => g.home_team_id === team).length;
        const away = games.filter(g => g.away_team_id === team).length;
        expect(home + away).toBe(n - 1);
        expect(Math.abs(home - away)).toBeLessThanOrEqual(1);
        if (n % 2) expect(new Set(games.filter(g => g.home_team_id === team || g.away_team_id === team).map(g => g.round_number)).size).toBe(n - 1);
      }
    });
    it(`${n} equipos: la vuelta completa sigue a la ida, con localías invertidas`, () => {
      const first = generateFixture(teams, 'solo_ida');
      const both = generateFixture(teams, 'ida_vuelta');
      expect(both.slice(0, first.length)).toEqual(first);
      expect(both.slice(first.length)).toEqual(first.map(g => ({ round_number: g.round_number + (n % 2 ? n : n - 1), home_team_id: g.away_team_id, away_team_id: g.home_team_id })));
    });
  }
  it('rechaza menos de dos equipos, más de dieciséis y equipos repetidos', () => {
    for (const teams of [[], ['one'], ['one', 'one'], Array.from({ length: 17 }, (_, i) => `${i}`)]) expect(() => generateFixture(teams, 'solo_ida')).toThrow();
  });
});
describe('Reglas del torneo', () => {
  const match = { status: 'pendiente', home_goals: null, away_goals: null, result_submitted_by: null, result_confirmed_by: null } as Match;
  it('cualquier resultado o confirmación bloquea regenerar, incluso 0 goles', () => {
    expect(hasResults([match])).toBe(false);
    for (const change of [{ status: 'jugado' }, { home_goals: 0 }, { away_goals: 0 }, { result_submitted_by: 'user' }, { result_confirmed_by: 'user' }]) expect(hasResults([{ ...match, ...change }])).toBe(true);
  });
  it('solo admin y dueños de los dos equipos pueden programar', () => {
    expect(canSchedule('admin', 'admin', 'home', 'away')).toBe(true);
    expect(canSchedule('home', 'jugador', 'home', 'away')).toBe(true);
    expect(canSchedule('away', 'jugador', 'home', 'away')).toBe(true);
    expect(canSchedule('other', 'jugador', 'home', 'away')).toBe(false);
    expect(canSchedule('home', '', 'home', 'away')).toBe(false);
  });
  it('guarda criterios en el orden elegido, sin repetirlos ni aceptar puntos negativos', () => {
    const config = { name: 'Apertura', regular_format: 'solo_ida', win_points: 3, draw_points: 1, loss_points: 0, tie_breakers: ['goles_favor', 'diferencia_gol', 'enfrentamiento_directo'], playoff_qualifiers: 4, playoff_format: 'un_partido' };
    expect(tournamentConfig.parse(config).tie_breakers).toEqual(config.tie_breakers);
    expect(tournamentConfig.safeParse({ ...config, tie_breakers: ['goles_favor', 'goles_favor', 'diferencia_gol'] }).success).toBe(false);
    expect(tournamentConfig.safeParse({ ...config, win_points: -1 }).success).toBe(false);
    expect(tournamentConfig.safeParse({ ...config, playoff_qualifiers: 6 }).success).toBe(false);
  });
  it('la fecha programada opcional conserva la hora local al editar', () => {
    expect(localDateInput(null)).toBe('');
    const local = new Date(2027, 0, 15, 21, 30);
    expect(localDateInput(local.toISOString())).toBe('2027-01-15T21:30');
  });
});