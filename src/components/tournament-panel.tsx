import { useState } from 'react';
import { getRouteApi, useNavigate } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, CalendarDays, MessageCircle, Plus, Trophy } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { canManage, leagueOptions, type Team } from '@/lib/league';
import { useChatAction } from '@/lib/community';
import {
  canSchedule, fixtureOptions, generateFixture, hasResults, localDateInput,
  tieLabels, tournamentConfig, tournamentName, tournamentStatuses,
  tournamentsOptions, useTournamentChange, type Match, type Tournament,
} from '@/lib/tournaments';
import { LeagueShell } from './league-shell';

const route = getRouteApi('/_authenticated/fixture');

export function TournamentPanel() {
  const { data: league } = useSuspenseQuery(leagueOptions());
  const { data } = useSuspenseQuery(tournamentsOptions());
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const season = data.seasons.find(s => s.id === search.season) ?? data.seasons[0];
  const choices = data.tournaments.filter(t => t.season_id === season?.id);
  const tournament = choices.find(t => t.id === search.tournament) ?? choices[0];
  const { data: matches } = useSuspenseQuery(fixtureOptions(tournament?.id ?? ''));
  const change = useTournamentChange();
  const [creatingSeason, setCreatingSeason] = useState(false);
  const [creatingTournament, setCreatingTournament] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const admin = canManage(league.role);
  const participants = data.participants.filter(p => p.tournament_id === tournament?.id).map(p => p.team_id);
  const mine = league.teams.find(t => t.owner_id === league.userId);
  const visible = search.mine ? matches.filter(m => m.home_team_id === mine?.id || m.away_team_id === mine?.id) : matches;
  const rounds = [...new Set(matches.map(m => m.round_number))].sort((a, b) => a - b);
  const teamName = (id: string) => league.teams.find(t => t.id === id)?.name ?? 'Equipo';
  const scored = hasResults(matches);

  async function createSeason(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const parsed = tournamentName.safeParse(String(new FormData(form).get('name') ?? ''));
    if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? 'Revisá el nombre.'); return; }
    let id = '';
    await change.mutateAsync(async () => {
      const result = await supabase.from('league_seasons').insert({ name: parsed.data }).select('id').single();
      id = result.data?.id ?? '';
      return result;
    });
    setCreatingSeason(false);
    await navigate({ to: '.', search: { season: id } });
  }
  async function createTournament(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!season) return;
    const parsed = tournamentName.safeParse(String(new FormData(e.currentTarget).get('name') ?? ''));
    if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? 'Revisá el nombre.'); return; }
    let id = '';
    await change.mutateAsync(async () => {
      const result = await supabase.from('league_tournaments').insert({ name: parsed.data, season_id: season.id }).select('id').single();
      id = result.data?.id ?? '';
      return result;
    });
    setCreatingTournament(false);
    await navigate({ to: '.', search: { season: season.id, tournament: id } });
  }
  async function generate(confirm: boolean) {
    if (!tournament) return;
    try {
      const games = generateFixture(participants, tournament.regular_format);
      await change.mutateAsync(() => supabase.rpc('tournament_generate', { _id: tournament.id, _matches: games, _confirm: confirm }));
      setRegenerating(false);
    } catch (e) {
      if (!(e && typeof e === 'object' && 'code' in e)) toast.error(e instanceof Error ? e.message : 'No pudimos generar el fixture.');
    }
  }

  return (
    <LeagueShell title="Fixture" subtitle="Temporadas, torneos y el camino de tu equipo a la gloria.">
      <section className="content-card fixture-selectors">
        <label><span>Temporada</span><select value={season?.id ?? ''} onChange={e => { setCreatingTournament(false); void navigate({ to: '.', search: { season: e.target.value } }); }}>
          {!data.seasons.length && <option value="">Sin temporadas</option>}
          {data.seasons.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select></label>
        <label><span>Torneo</span><select value={tournament?.id ?? ''} onChange={e => void navigate({ to: '.', search: { season: season?.id ?? '', tournament: e.target.value } })}>
          {!choices.length && <option value="">Sin torneos</option>}
          {choices.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select></label>
        {admin && <div className="fixture-create-actions">
          <button className="secondary-button" onClick={() => setCreatingSeason(v => !v)}><Plus size={16} /><span>Nueva temporada</span></button>
          <button className="secondary-button" disabled={!season} onClick={() => setCreatingTournament(v => !v)}><Plus size={16} /><span>Nuevo torneo</span></button>
        </div>}
      </section>

      {admin && (creatingSeason || !data.seasons.length) && <section className="content-card admin-form">
        <div className="card-heading"><div><h2>Crear temporada</h2><p>Agrupá Apertura, Clausura y todos los torneos del año.</p></div><Trophy size={22} /></div>
        <form className="fixture-name-form" onSubmit={e => void createSeason(e).catch(() => {})}>
          <label><span>Nombre de la temporada</span><input name="name" placeholder="Ej. Temporada 2027" maxLength={80} required /></label>
          <button className="primary-button" disabled={change.isPending}>Crear temporada</button>
        </form>
      </section>}
      {admin && season && (creatingTournament || !choices.length) && <section className="content-card admin-form" key={season.id}>
        <div className="card-heading"><div><h2>Crear torneo</h2><p>Se creará en borrador dentro de {season.name}.</p></div><Plus size={22} /></div>
        <form className="fixture-name-form" onSubmit={e => void createTournament(e).catch(() => {})}>
          <label><span>Nombre del torneo</span><input name="name" placeholder="Ej. Apertura 2027" maxLength={80} required /></label>
          <button className="primary-button" disabled={change.isPending}>Crear torneo</button>
        </form>
      </section>}

      {tournament ? <>
        <section className="fixture-banner">
          <div><span className="eyebrow">{season?.name}</span><h2>{tournament.name}</h2><p>{participants.length} equipos · {tournament.regular_format === 'solo_ida' ? 'Solo ida' : 'Ida y vuelta'} · {matches.length} partidos</p></div>
          <span className={`pill tournament-status status-${tournament.status}`}>{tournamentStatuses[tournament.status]}</span>
        </section>
        {admin && tournament.status === 'borrador' ? <TournamentConfigForm key={tournament.id} tournament={tournament} teams={league.teams.filter(t=>!t.is_no_coach)} participants={participants} /> : <TournamentSummary tournament={tournament} />}
        {admin && <section className="content-card fixture-generation">
          <div><h2>{matches.length ? 'Fixture generado' : 'Generación del fixture'}</h2><p>{scored ? 'Ya hay resultados cargados: el fixture no puede regenerarse.' : 'Rotación todos contra todos, localías equilibradas y libres cuando corresponda.'}</p>
            {tournament.status !== 'borrador' && <p>La configuración ya está bloqueada.</p>}
          </div>
          <button className="primary-button" disabled={change.isPending || scored || participants.length < 2 || !['borrador', 'en_curso'].includes(tournament.status)} onClick={() => matches.length ? setRegenerating(true) : void generate(false)}>
            <CalendarDays size={17} /><span>{matches.length ? 'Regenerar fixture' : 'Generar fixture'}</span>
          </button>
          {participants.length < 2 && <p className="fixture-help">Guardá al menos 2 equipos participantes para generar.</p>}
        </section>}
        <div className="fixture-list-heading"><h2>Partidos por fecha</h2><label className="check-label"><input type="checkbox" checked={search.mine ?? false} onChange={e => void navigate({ to: '.', search: { season: season?.id ?? '', tournament: tournament.id, mine: e.target.checked } })} /><span>Mis partidos</span></label></div>
        {search.mine && !mine && <p className="module-note">Todavía no tenés un equipo asignado.</p>}
        {!matches.length ? <section className="content-card empty-state"><CalendarDays size={36} /><h2>La pelota todavía no rueda</h2><p>{admin ? 'Guardá la configuración y generá el fixture para iniciar el torneo.' : 'El administrador publicará los partidos cuando genere el fixture.'}</p></section> :
          rounds.map(round => {
            const games = visible.filter(m => m.round_number === round);
            const played = matches.filter(m => m.round_number === round).flatMap(m => [m.home_team_id, m.away_team_id]);
            const byes = participants.filter(id => !played.includes(id));
            const showBye = search.mine ? byes.filter(id => id === mine?.id) : byes;
            if (!games.length && !showBye.length) return null;
            return <section className="content-card fixture-round" key={round} aria-label={`Fecha ${round}`}>
              <div className="card-heading"><h2>Fecha {round}</h2><span className="pill">{games.length} PARTIDOS{tournament.regular_format === 'ida_vuelta' ? ` · ${round > (participants.length % 2 ? participants.length : participants.length - 1) ? 'VUELTA' : 'IDA'}` : ''}</span></div>
              {games.map(match => <MatchCard key={`${match.id}-${match.scheduled_at}`} match={match} teams={league.teams} userId={league.userId} role={league.role} />)}
              {showBye.map(id => <div className="fixture-bye" key={id}><span className="pill">LIBRE</span><span>{teamName(id)} descansa esta fecha.</span></div>)}
            </section>;
          })}
        {search.mine && matches.length > 0 && !mine && <p className="module-note">Desactivá «Mis partidos» para ver el fixture completo.</p>}
      </> : !admin && <section className="content-card empty-state large"><Trophy size={44} /><h2>Tu próximo torneo está por llegar</h2><p>Las temporadas y torneos aparecerán cuando el administrador los cree.</p></section>}

      {regenerating && <div className="modal-backdrop"><section role="alertdialog" aria-modal="true" aria-labelledby="regenerate-title" aria-describedby="regenerate-description" className="content-card fixture-dialog">
        <div className="card-heading"><h2 id="regenerate-title">¿Regenerar el fixture?</h2></div>
        <div className="fixture-dialog-body"><p id="regenerate-description">Se reemplazarán todos los partidos y sus fechas programadas. Solo es posible si no hay resultados cargados. El torneo seguirá en curso.</p>
          <div className="form-actions"><button autoFocus className="secondary-button" disabled={change.isPending} onClick={() => setRegenerating(false)}>Cancelar</button><button className="primary-button" disabled={change.isPending} onClick={() => void generate(true)}>Confirmar regeneración</button></div>
        </div>
      </section></div>}
    </LeagueShell>
  );
}

function TournamentConfigForm({ tournament, teams, participants }: { tournament: Tournament; teams: Team[]; participants: string[] }) {
  const change = useTournamentChange();
  const [selected, setSelected] = useState(participants);
  const [ties, setTies] = useState(tournament.tie_breakers);
  function move(index: number, direction: number) {
    const next = [...ties];
    const current = next[index]; const other = next[index + direction];
    if (!current || !other) return;
    next[index] = other; next[index + direction] = current; setTies(next);
  }
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    const parsed = tournamentConfig.safeParse({ name: fields.get('name'), regular_format: fields.get('regular_format'), win_points: Number(fields.get('win_points')), draw_points: Number(fields.get('draw_points')), loss_points: Number(fields.get('loss_points')), tie_breakers: ties, playoff_qualifiers: Number(fields.get('playoff_qualifiers')), playoff_format: fields.get('playoff_format') });
    if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? 'Revisá la configuración.'); return; }
    if (selected.length < 2 || selected.length > 16) { toast.error('Elegí entre 2 y 16 equipos participantes.'); return; }
    await change.mutateAsync(() => supabase.rpc('tournament_configure', { _id: tournament.id, _config: parsed.data, _team_ids: selected }));
  }
  return <section className="content-card admin-form fixture-config">
    <div className="card-heading"><div><h2>Configuración del torneo</h2><p>Solo editable en borrador. Guardá antes de generar.</p></div><span className="pill">SOLO ADMIN</span></div>
    <form onSubmit={e => void save(e).catch(() => {})}>
      <div className="form-row"><label><span>Nombre del torneo</span><input name="name" required maxLength={80} defaultValue={tournament.name} /></label><label><span>Formato de la fase regular</span><select name="regular_format" defaultValue={tournament.regular_format}><option value="solo_ida">Solo ida</option><option value="ida_vuelta">Ida y vuelta</option></select></label></div>
      <fieldset className="fixture-teams"><legend>Equipos participantes ({selected.length}/16)</legend><div>
        {teams.map(team => <label className="check-label" key={team.id}><input type="checkbox" checked={selected.includes(team.id)} disabled={change.isPending || (!selected.includes(team.id) && selected.length >= 16)} onChange={e => setSelected(ids => e.target.checked ? [...ids, team.id] : ids.filter(id => id !== team.id))} /><span>{team.name}</span></label>)}
        {!teams.length && <p>Primero creá los equipos desde el panel de admin.</p>}
      </div></fieldset>
      <h3>Puntos de la fase regular</h3><div className="fixture-points">
        <label><span>Victoria</span><input name="win_points" type="number" required min="0" step="1" defaultValue={tournament.win_points} /></label>
        <label><span>Empate</span><input name="draw_points" type="number" required min="0" step="1" defaultValue={tournament.draw_points} /></label>
        <label><span>Derrota</span><input name="loss_points" type="number" required min="0" step="1" defaultValue={tournament.loss_points} /></label>
      </div>
      <div className="fixture-config-bottom"><div><h3>Orden de desempate</h3><p className="fixture-help">Se guarda para la futura tabla de posiciones.</p>
        <ol className="fixture-ties">{ties.map((tie, index) => <li key={tie}><span><b>{index + 1}.</b> {tieLabels[tie]}</span><div>
          <button type="button" className="icon-button" disabled={index === 0} aria-label={`Subir ${tieLabels[tie]}`} onClick={() => move(index, -1)}><ArrowUp size={16} /></button>
          <button type="button" className="icon-button" disabled={index === ties.length - 1} aria-label={`Bajar ${tieLabels[tie]}`} onClick={() => move(index, 1)}><ArrowDown size={16} /></button>
        </div></li>)}</ol>
      </div><div><h3>Configuración de playoffs</h3><p className="fixture-help">Solo guardamos los datos; no se generan cruces todavía.</p>
        <label><span>Cantidad de clasificados</span><select name="playoff_qualifiers" defaultValue={tournament.playoff_qualifiers}><option value="4">4 equipos</option><option value="8">8 equipos</option></select></label>
        <label><span>Formato de los cruces</span><select name="playoff_format" defaultValue={tournament.playoff_format}><option value="un_partido">A un partido</option><option value="ida_vuelta">Ida y vuelta</option></select></label>
      </div></div>
      <button className="primary-button" disabled={change.isPending}>Guardar configuración</button>
    </form>
  </section>;
}

function TournamentSummary({ tournament }: { tournament: Tournament }) {
  return <section className="content-card fixture-summary">
    <div><span>PUNTOS</span><p>Victoria {tournament.win_points} · Empate {tournament.draw_points} · Derrota {tournament.loss_points}</p></div>
    <div><span>DESEMPATES</span><p>{tournament.tie_breakers.map(t => tieLabels[t]).join(' → ')}</p></div>
    <div><span>PLAYOFFS · CONFIGURACIÓN GUARDADA</span><p>{tournament.playoff_qualifiers} clasificados · {tournament.playoff_format === 'un_partido' ? 'A un partido' : 'Ida y vuelta'}</p></div>
  </section>;
}

function MatchCard({ match, teams, userId, role }: { match: Match; teams: Team[]; userId: string; role: string }) {
  const home = teams.find(t => t.id === match.home_team_id);
  const away = teams.find(t => t.id === match.away_team_id);
  const editable = canSchedule(userId, role, home?.owner_id ?? null, away?.owner_id ?? null);
  const [editing, setEditing] = useState(false);
  const [date, setDate] = useState(localDateInput(match.scheduled_at));
  const change = useTournamentChange();
  const chat = useChatAction();
  const navigate = useNavigate();
  const opponent = home?.owner_id === userId ? away?.owner_id : away?.owner_id === userId ? home?.owner_id : null;
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const scheduled = date ? new Date(date).toISOString() : null;
    await change.mutateAsync(() => supabase.from('tournament_matches').update({ scheduled_at: scheduled }).eq('id', match.id).select('id').single());
    setEditing(false);
  }
  async function openChat() {
    if (!opponent) return;
    const conversation = await chat.mutateAsync({ _action: 'private', _id: opponent });
    await navigate({ to: '/chat', search: { conversation } });
  }
  return <article className="fixture-match" aria-label={`${home?.name ?? 'Equipo local'} vs ${away?.name ?? 'Equipo visitante'}`}>
    <div className="fixture-match-score"><div><small>LOCAL</small><strong>{home?.name ?? 'Equipo local'}</strong></div><span>{match.status === 'jugado' ? `${match.home_goals ?? '–'} : ${match.away_goals ?? '–'}` : 'VS'}</span><div><small>VISITANTE</small><strong>{away?.name ?? 'Equipo visitante'}</strong></div></div>
    <div className="fixture-match-meta"><span className={`pill status-${match.status}`}>{match.status === 'jugado' ? 'Jugado' : 'Pendiente'}</span><span><CalendarDays size={14} />{match.scheduled_at ? new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(match.scheduled_at)) : 'Sin fecha programada'}</span></div>
    <div className="fixture-match-actions">
      {editable && <button className="secondary-button" onClick={() => setEditing(v => !v)}><CalendarDays size={15} /><span>{match.scheduled_at ? 'Editar fecha' : 'Programar partido'}</span></button>}
      <button className="secondary-button" disabled={!opponent || chat.isPending} title={!opponent ? 'Solo los equipos del partido pueden abrir el chat; el rival necesita un usuario asignado.' : 'Abrir conversación privada con el rival'} onClick={() => void openChat().catch(() => {})}><MessageCircle size={15} /><span>Chatear con rival</span></button>
    </div>
    {editing && <form className="fixture-schedule-form" onSubmit={e => void save(e).catch(() => {})}>
      <label><span>Fecha y hora programada</span><input type="datetime-local" value={date} onChange={e => setDate(e.target.value)} /></label>
      <p>Hora local de tu dispositivo. Dejá vacío para quitar la programación.</p>
      <div className="form-actions"><button className="primary-button" disabled={change.isPending}>Guardar fecha</button><button type="button" className="secondary-button" onClick={() => setEditing(false)}>Cancelar</button></div>
    </form>}
  </article>;
}