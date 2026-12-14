import { useEffect, useMemo, useRef, useState } from 'react';
import { getRouteApi } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { MessageCircle, Plus, Send, Trash2, Users } from 'lucide-react';
import { chatOptions, GENERAL, messagesOptions, useChatAction, validMessage } from '@/lib/community';
import { leagueOptions } from '@/lib/league';
import { LeagueShell } from './league-shell';

const route = getRouteApi('/_authenticated/chat');

function dayLabel(value: string) {
  const date = new Date(value);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return 'Hoy';
  if (date.toDateString() === yesterday.toDateString()) return 'Ayer';
  return date.toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function ChatPanel() {
  const { data: league } = useSuspenseQuery(leagueOptions());
  const { data } = useSuspenseQuery(chatOptions());
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const action = useChatAction();
  const [body, setBody] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  const selectedId = data.conversations.some((item) => item.id === search.conversation)
    ? search.conversation!
    : GENERAL;
  const { data: messages } = useSuspenseQuery(messagesOptions(selectedId));
  const selected = data.conversations.find((item) => item.id === selectedId);
  const isGeneral = selectedId === GENERAL;
  const otherId = selected?.user_a === league.userId ? selected.user_b : selected?.user_a;
  const other = data.directory.find((item) => item.user_id === otherId);
  const title = isGeneral ? 'Sala general' : (other?.username ?? 'Chat privado');
  const subtitle = isGeneral
    ? 'Todos los integrantes de la liga'
    : (other?.team_name ?? 'Conversación privada');
  const latest = useMemo(() => {
    const result = new Map<string, (typeof data.messages)[number]>();
    for (const message of data.messages) {
      if (!result.has(message.conversation_id)) result.set(message.conversation_id, message);
    }
    return result;
  }, [data.messages]);

  useEffect(() => {
    action.mutate({ _action: 'read', _id: selectedId });
    // Marcar como leída solamente al cambiar de conversación.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' });
  }, [messages.length, selectedId]);

  async function openPrivate(userId: string) {
    try {
      const conversation = await action.mutateAsync({ _action: 'private', _id: userId });
      await navigate({ search: { conversation } });
    } catch {
      // La mutación muestra el error.
    }
  }

  async function sendMessage() {
    if (!validMessage(body) || action.isPending) return;
    try {
      await action.mutateAsync({ _action: 'send', _id: selectedId, _body: body });
      setBody('');
    } catch {
      // La mutación muestra el error.
    }
  }

  return (
    <LeagueShell title="Chat" subtitle="Hablá con la liga o negociá en privado con cada rival.">
      <div className="chat-layout">
        <aside className="content-card chat-sidebar" aria-label="Conversaciones">
          <div className="chat-sidebar-heading">
            <div>
              <span className="eyebrow">CONVERSACIONES</span>
              <h2>Tu comunidad</h2>
            </div>
            <MessageCircle size={20} />
          </div>
          <button
            className={`conversation-row ${isGeneral ? 'active' : ''}`}
            onClick={() => navigate({ search: { conversation: GENERAL } })}
          >
            <span className="conversation-icon"><Users size={18} /></span>
            <span className="conversation-copy">
              <b>Sala general</b>
              <small>{latest.get(GENERAL)?.body ?? 'El punto de encuentro de la liga'}</small>
            </span>
            {(data.unread.find((item) => item.conversation_id === GENERAL)?.unread ?? 0) > 0 && (
              <span className="unread-count">
                {data.unread.find((item) => item.conversation_id === GENERAL)?.unread}
              </span>
            )}
          </button>

          <div className="chat-directory-label">
            <span>PRIVADOS</span>
            <Plus size={15} />
          </div>
          {data.directory
            .filter((item) => item.user_id !== league.userId)
            .map((item) => {
              const conversation = data.conversations.find(
                (candidate) =>
                  candidate.user_a !== null &&
                  [candidate.user_a, candidate.user_b].includes(item.user_id) &&
                  [candidate.user_a, candidate.user_b].includes(league.userId),
              );
              const unread = data.unread.find(
                (entry) => entry.conversation_id === conversation?.id,
              )?.unread;
              return (
                <button
                  className={`conversation-row ${conversation?.id === selectedId ? 'active' : ''}`}
                  key={item.user_id}
                  onClick={() => {
                    if (conversation) navigate({ search: { conversation: conversation.id } });
                    else void openPrivate(item.user_id);
                  }}
                  disabled={action.isPending}
                >
                  <span className="user-avatar">{item.username.slice(0, 2).toUpperCase()}</span>
                  <span className="conversation-copy">
                    <b>{item.username}</b>
                    <small>
                      {(conversation && latest.get(conversation.id)?.body) ||
                        item.team_name ||
                        'Sin equipo asignado'}
                    </small>
                  </span>
                  {!!unread && <span className="unread-count">{unread}</span>}
                </button>
              );
            })}
        </aside>

        <section className="content-card chat-room" aria-label={title}>
          <header className="chat-room-header">
            <span className="conversation-icon">
              {isGeneral ? <Users size={19} /> : <MessageCircle size={19} />}
            </span>
            <div>
              <h2>{title}</h2>
              <p>{subtitle}</p>
            </div>
            <span className="live-dot" />
          </header>

          <div className="messages" aria-live="polite">
            {messages.map((message, index) => {
              const author = data.directory.find((item) => item.user_id === message.author_id);
              const mine = message.author_id === league.userId;
              const previous = messages[index - 1];
              const newDay =
                !previous ||
                new Date(previous.created_at).toDateString() !==
                  new Date(message.created_at).toDateString();
              const canDelete =
                !message.deleted && (mine || (isGeneral && league.role === 'admin'));
              return (
                <div key={message.id}>
                  {newDay && <div className="message-day"><span>{dayLabel(message.created_at)}</span></div>}
                  <article className={`message-row ${mine ? 'mine' : ''}`}>
                    {!mine && (
                      <span className="user-avatar">
                        {(author?.username ?? 'LA').slice(0, 2).toUpperCase()}
                      </span>
                    )}
                    <div className={`message-bubble ${message.deleted ? 'deleted' : ''}`}>
                      {!mine && (
                        <span className="message-author">
                          {author?.username ?? 'Integrante'}
                          {author?.team_name ? ` · ${author.team_name}` : ''}
                        </span>
                      )}
                      <p>{message.body}</p>
                      <div className="message-meta">
                        <time dateTime={message.created_at}>
                          {new Date(message.created_at).toLocaleTimeString('es-AR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </time>
                        {canDelete && (
                          <button
                            aria-label="Borrar mensaje"
                            disabled={action.isPending}
                            onClick={() => {
                              if (window.confirm('¿Borrar este mensaje?')) {
                                action.mutate({ _action: 'delete', _id: message.id });
                              }
                            }}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                </div>
              );
            })}
            {!messages.length && (
              <div className="chat-empty">
                <MessageCircle size={30} />
                <h3>Empezá la conversación</h3>
                <p>Los mensajes aparecen acá y se actualizan en vivo.</p>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            className="message-form"
            onSubmit={(event) => {
              event.preventDefault();
              void sendMessage();
            }}
          >
            <label htmlFor="chat-message">Mensaje</label>
            <textarea
              id="chat-message"
              value={body}
              maxLength={500}
              rows={2}
              placeholder="Escribí tu mensaje…"
              onChange={(event) => setBody(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  void sendMessage();
                }
              }}
            />
            <span className={body.trim().length > 500 ? 'danger' : ''}>{body.length}/500</span>
            <button
              className="primary-button"
              aria-label="Enviar mensaje"
              disabled={!validMessage(body) || action.isPending}
            >
              <Send size={17} />
              <span>Enviar</span>
            </button>
          </form>
        </section>
      </div>
    </LeagueShell>
  );
}
