import { useState } from 'react';
import { getRouteApi, useNavigate } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { ArrowLeftRight, Search, Wallet, X } from 'lucide-react';
import { toast } from 'sonner';
import { canManage, leagueOptions, money, type Player } from '@/lib/league';
import {
  marketOptions,
  transferItems,
  useChatAction,
  useMarketAction,
  validateOffer,
} from '@/lib/community';
import { auctionsOptions, useAuctionAction } from '@/lib/auctions';
import { AuctionClock, AuctionSettings, AuctionsPanel, BidDialog } from './auction-panel';
import { LeagueShell } from './league-shell';

const route = getRouteApi('/_authenticated/mercado');
const tabs = ['Jugadores', 'Mis ofertas', 'Libres', 'Subastas', 'Mis subastas', 'Historial'] as const;

export function MarketControls() {
  const { data } = useSuspenseQuery(marketOptions());
  const action = useMarketAction();

  return (
    <section className="content-card">
      <div className="card-heading">
        <div>
          <h2>Ventana de fichajes</h2>
          <p>Cerrada: solo consulta, rechazo y cancelación. El chat sigue disponible.</p>
        </div>
        <button
          role="switch"
          aria-label="Ventana de fichajes"
          aria-checked={data.open}
          className={data.open ? 'primary-button' : 'secondary-button'}
          disabled={action.isPending}
          onClick={() => action.mutate({ _action: 'window', _open: !data.open })}
        >
          {data.open ? 'Mercado abierto' : 'Mercado cerrado'}
        </button>
      </div>
    </section>
  );
}

export function MarketPanel() {
  const { data: league } = useSuspenseQuery(leagueOptions());
  const { data } = useSuspenseQuery(marketOptions());
  const { data: auctions } = useSuspenseQuery(auctionsOptions());
  const [bidPlayer,setBidPlayer] = useState<Player|null>(null);
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const go = useNavigate();
  const action = useMarketAction();
  const chat = useChatAction();
  const releaseAction=useAuctionAction();
  const [selected, setSelected] = useState<Player | null>(null);
  const [cash, setCash] = useState('0');
  const [exchange, setExchange] = useState<string[]>([]);
  const mine = league.teams.find((team) => team.owner_id === league.userId && !team.is_no_coach);
  const admin = canManage(league.role);
  const tab = tabs.includes(search.tab as (typeof tabs)[number]) ? search.tab : 'Jugadores';

  const teamName = (id: string | null) =>
    league.teams.find((team) => team.id === id)?.name ?? 'Libre';

  const filtered = league.players.filter(
    (player) =>
      (tab === 'Libres' ? player.team_id === null : player.team_id !== null) &&
      player.name.toLowerCase().includes((search.q ?? '').toLowerCase()) &&
      (!search.position || player.position === search.position) &&
      (!search.team || player.team_id === search.team) &&
      player.rating >= Number(search.rating || 1) &&
      player.value <= Number(search.value || Number.MAX_VALUE),
  );

  async function chatear(teamId: string) {
    const owner = league.teams.find((team) => team.id === teamId)?.owner_id;
    if (!owner) {
      toast.error('Este equipo no tiene dueño.');
      return;
    }
    try {
      const conversation = await chat.mutateAsync({ _action: 'private', _id: owner });
      await go({ to: '/chat', search: { conversation } });
    } catch {
      // La mutación muestra el error.
    }
  }

  return (
    <LeagueShell title="Mercado" subtitle="Negociá con tus rivales. Encontrá el próximo refuerzo.">
      <div className="market-banner">
        <div>
          <ArrowLeftRight size={24} />
          <strong>{data.open ? 'Mercado abierto' : 'Mercado cerrado'}</strong>
          <p>
            {data.open
              ? 'La ventana de fichajes está activa.'
              : 'No se pueden crear ni aceptar ofertas ni iniciar subastas. Las activas continúan.'}
          </p>
        </div>
        <span className="pill">
          <Wallet size={16} />
          <span>{mine ? money(mine.budget) : 'Sin equipo asignado'}</span>
        </span>
      </div>

      {mine && <div className="stats-grid"><div className="stat-card"><span>Presupuesto</span><strong>{money(mine.budget)}</strong></div><div className="stat-card"><span>Reservado</span><strong>{money(auctions.reserved)}</strong></div><div className="stat-card"><span>Disponible</span><strong>{money(mine.budget-auctions.reserved)}</strong></div></div>}
      {admin && <><MarketControls /><AuctionSettings /></>}

      <div className="module-tabs" role="tablist" aria-label="Secciones del mercado">
        {tabs.map((item) => (
          <button
            key={item}
            role="tab"
            aria-selected={tab === item}
            onClick={() => navigate({ search: (previous) => ({ ...previous, tab: item }) })}
          >
            {item}
          </button>
        ))}
      </div>

      {(tab === 'Jugadores' || tab === 'Libres') && (
        <>
          <section className="content-card market-filters">
            <label>
              <span className="filter-label">
                <Search size={14} />
                <span>Buscar futbolista</span>
              </span>
              <input
                value={search.q ?? ''}
                onChange={(event) =>
                  navigate({ search: (previous) => ({ ...previous, q: event.target.value }) })
                }
                placeholder="Nombre del futbolista"
              />
            </label>
            <label>
              <span>Posición</span>
              <select
                value={search.position ?? ''}
                onChange={(event) =>
                  navigate({
                    search: (previous) => ({ ...previous, position: event.target.value }),
                  })
                }
              >
                <option value="">Todas</option>
                {[...new Set(league.players.map((player) => player.position))]
                  .sort()
                  .map((position) => (
                    <option key={position}>{position}</option>
                  ))}
              </select>
            </label>
            <label>
              <span>Media mínima</span>
              <input
                type="number"
                min="1"
                max="99"
                value={search.rating ?? ''}
                onChange={(event) =>
                  navigate({ search: (previous) => ({ ...previous, rating: event.target.value }) })
                }
              />
            </label>
            <label>
              <span>Valor máximo (USD)</span>
              <input
                type="number"
                min="0"
                value={search.value ?? ''}
                onChange={(event) =>
                  navigate({ search: (previous) => ({ ...previous, value: event.target.value }) })
                }
              />
            </label>
            {tab === 'Jugadores' && (
              <label>
                <span>Equipo</span>
                <select
                  value={search.team ?? ''}
                  onChange={(event) =>
                    navigate({ search: (previous) => ({ ...previous, team: event.target.value }) })
                  }
                >
                  <option value="">Todos</option>
                  {league.teams.map((team) => (
                    <option key={team.id} value={team.id}>
                      {team.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </section>

          <div className="market-player-grid">
            {filtered.map((player) => (
              <article className="content-card market-player" key={player.id}>
                <div className="player-card-top">
                  <span className="rating">{player.rating}</span>
                  <span className="position">{player.position}</span>
                </div>
                <h2>{player.name}</h2>
                <p>{teamName(player.team_id)}</p>
                <strong>{money(player.value)}</strong>
                {player.not_for_sale ? <span className="pill">No a la venta</span> : (player.team_id === null || league.teams.find(t=>t.id===player.team_id)?.is_no_coach) ? (
                  <><span className="pill">{player.team_id ? 'Sin DT' : 'Libre'}</span>
                  {auctions.auctions.filter(a=>a.player_id===player.id&&a.status==='activa').map(a=><div key={a.id}><span className="pill">En subasta · {money(a.amount)}</span><AuctionClock auction={a}/></div>)}
                  <button className="primary-button" disabled={!mine || (!data.open&&!auctions.auctions.some(a=>a.player_id===player.id&&a.status==='activa'))} onClick={()=>setBidPlayer(player)}>{auctions.auctions.some(a=>a.player_id===player.id&&a.status==='activa')?'Pujar':'Iniciar subasta'}</button></>
                ) : player.team_id !== mine?.id ? (
                  <button
                    className="secondary-button"
                    disabled={
                      !data.open ||
                      !mine ||
                      !league.teams.find((team) => team.id === player.team_id)?.owner_id
                    }
                    onClick={() => {
                      setSelected(player);
                      setCash('0');
                      setExchange([]);
                    }}
                  >
                    Ofertar
                  </button>
                ) : (
                  <span className="pill">Tu plantel</span>
                )}
              </article>
            ))}
          </div>
          {!filtered.length && (
            <div className="content-card empty-state">
              <Search />
              <h2>No hay futbolistas para mostrar</h2>
              <p>Probá otros filtros o pedile al admin que cargue el plantel.</p>
            </div>
          )}
        </>
      )}

      {(tab === 'Subastas' || tab === 'Mis subastas') && <AuctionsPanel mineOnly={tab==='Mis subastas'} onBid={setBidPlayer}/>}
      {bidPlayer && <BidDialog key={bidPlayer.id} player={bidPlayer} onClose={()=>setBidPlayer(null)}/>}
      {tab === 'Mis ofertas' && (
        <>
          <p className="module-note">
            {admin
              ? 'Todas las ofertas de la liga. Podés vetar las pendientes.'
              : 'Ofertas enviadas y recibidas por tu equipo.'}
          </p>
          {data.offers.map((offer) => {
            const incoming = offer.seller_id === mine?.id;
            const outgoing = offer.buyer_id === mine?.id;
            return (
              <article className="content-card offer-card" key={offer.id}>
                <div className="card-heading">
                  <div>
                    <span className="eyebrow">
                      {incoming ? 'RECIBIDA' : outgoing ? 'ENVIADA' : 'OFERTA DE LA LIGA'}
                    </span>
                    <h2>
                      {league.players.find((player) => player.id === offer.player_id)?.name ??
                        'Futbolista'}
                    </h2>
                    <p>
                      {teamName(offer.buyer_id)} → {teamName(offer.seller_id)} ·{' '}
                      {new Date(offer.created_at).toLocaleString('es-AR')}
                    </p>
                  </div>
                  <span className={`pill status-${offer.status}`}>{offer.status}</span>
                </div>
                <div className="offer-body">
                  <strong>{money(offer.cash)}</strong>
                  <p>
                    Canje:{' '}
                    {offer.exchange_ids
                      .map(
                        (id) =>
                          league.players.find((player) => player.id === id)?.name ?? 'Futbolista',
                      )
                      .join(', ') || 'Sin futbolistas a cambio'}
                  </p>
                  <div className="form-actions">
                    {offer.status === 'pendiente' && (
                      <>
                        {incoming && (
                          <>
                            <button
                              className="primary-button"
                              disabled={!data.open || action.isPending}
                              onClick={() => {
                                if (window.confirm('¿Aceptar y ejecutar este traspaso?')) {
                                  action.mutate({ _action: 'accept', _id: offer.id });
                                }
                              }}
                            >
                              Aceptar
                            </button>
                            <button
                              className="secondary-button"
                              disabled={action.isPending}
                              onClick={() => action.mutate({ _action: 'reject', _id: offer.id })}
                            >
                              Rechazar
                            </button>
                          </>
                        )}
                        {outgoing && (
                          <button
                            className="secondary-button"
                            disabled={action.isPending}
                            onClick={() => action.mutate({ _action: 'cancel', _id: offer.id })}
                          >
                            Cancelar oferta
                          </button>
                        )}
                        {admin && (
                          <button
                            className="secondary-button danger"
                            disabled={action.isPending}
                            onClick={() => action.mutate({ _action: 'veto', _id: offer.id })}
                          >
                            Vetar
                          </button>
                        )}
                      </>
                    )}
                    {(incoming || outgoing) && (
                      <button
                        className="secondary-button"
                        disabled={chat.isPending}
                        onClick={() => chatear(incoming ? offer.buyer_id : offer.seller_id)}
                      >
                        Chatear
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
          {!data.offers.length && (
            <div className="content-card empty-state">
              <ArrowLeftRight />
              <h2>Todavía no hay ofertas</h2>
              <p>Las negociaciones aparecerán acá.</p>
            </div>
          )}
        </>
      )}

      {tab === 'Historial' && (
        <section className="content-card">
          <div className="card-heading">
            <h2>Historial de traspasos</h2>
            <span className="pill">Toda la liga</span>
          </div>
          {data.transfers.map((transfer) => (
            <div className="history-row" key={transfer.id}>
              <div>
                <span className="eyebrow">
                  {new Date(transfer.created_at).toLocaleString('es-AR')}
                </span>
                {transferItems(transfer.items).map((item) => (
                  <p key={item.id}>
                    <b>{item.name}</b> · {item.from_name} → {item.to_name}
                  </p>
                ))}
                <strong>
                  {money(transfer.cash)} <small>monto total del traspaso</small>
                </strong>
                {transfer.reversed_at && (
                  <p className="danger">
                    Revertido · {new Date(transfer.reversed_at).toLocaleString('es-AR')}
                  </p>
                )}
              </div>
              {admin && !transfer.reversed_at && (
                <button
                  className="secondary-button danger"
                  disabled={action.isPending}
                  onClick={() => {
                    if (window.confirm('¿Devolver todos los futbolistas y el dinero?')) {
                      action.mutate({ _action: 'reverse', _id: transfer.id });
                    }
                  }}
                >
                  Revertir
                </button>
              )}
            </div>
          ))}
          {auctions.releases.map(r=><div className="history-row" key={r.id}><div><span className="eyebrow">Liberación · {new Date(r.created_at).toLocaleString('es-AR')}</span><p>{league.players.find(p=>p.id===r.player_id)?.name} · {teamName(r.team_id)} → Libre</p><strong>{money(r.amount)} ingresados</strong>{r.reversed_at&&<p>Revertida</p>}</div>{admin&&!r.reversed_at&&<button className="secondary-button danger" onClick={()=>{if(window.confirm('¿Devolver futbolista y descontar el dinero?'))releaseAction.mutate({_action:'reverse_release',_id:r.id});}}>Revertir liberación</button>}</div>)}
          {!data.transfers.length && (
            <p className="table-empty">Aún no se realizaron traspasos.</p>
          )}
        </section>
      )}

      {selected && (
        <div className="modal-backdrop">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="offer-title"
            className="content-card offer-dialog"
          >
            <div className="card-heading">
              <h2 id="offer-title">Ofertar por {selected.name}</h2>
              <button className="icon-button" aria-label="Cerrar oferta" onClick={() => setSelected(null)}>
                <X />
              </button>
            </div>
            <form
              onSubmit={async (event) => {
                event.preventDefault();
                const error = validateOffer(Number(cash), (mine?.budget ?? 0)-auctions.reserved);
                if (error) {
                  toast.error(error);
                  return;
                }
                try {
                  await action.mutateAsync({
                    _action: 'offer',
                    _id: selected.id,
                    _cash: Number(cash),
                    _exchange: exchange,
                  });
                  setSelected(null);
                } catch {
                  // La mutación muestra el error.
                }
              }}
            >
              <label>
                <span>Dinero (USD)</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={cash}
                  onChange={(event) => setCash(event.target.value)}
                />
              </label>
              <p>
                Disponible: {money((mine?.budget ?? 0)-auctions.reserved)}. Los fondos se verifican nuevamente al
                aceptar.
              </p>
              <fieldset>
                <legend>Futbolistas a cambio (opcional)</legend>
                {league.players
                  .filter((player) => player.team_id === mine?.id)
                  .map((player) => (
                    <label className="check-label" key={player.id}>
                      <input
                        type="checkbox"
                        checked={exchange.includes(player.id)}
                        onChange={(event) =>
                          setExchange(
                            event.target.checked
                              ? [...exchange, player.id]
                              : exchange.filter((id) => id !== player.id),
                          )
                        }
                      />
                      <span>
                        {player.name} · {player.position} · {player.rating}
                      </span>
                    </label>
                  ))}
              </fieldset>
              <button className="primary-button" disabled={action.isPending || !data.open}>
                Enviar oferta
              </button>
            </form>
          </section>
        </div>
      )}
    </LeagueShell>
  );
}
