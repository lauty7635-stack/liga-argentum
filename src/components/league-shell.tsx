import { Link, useNavigate, useRouter } from '@tanstack/react-router';
import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import {
  ArrowLeftRight,
  CalendarDays,
  ChevronRight,
  ListOrdered,
  Newspaper,
  LogOut,
  MessageCircle,
  Settings2,
  Shield,
  Trophy,
  Users,
} from 'lucide-react';
import { NoticeBell } from './notice-bell';
import { useMarketRealtime } from '@/lib/auctions';
import { Brand } from './brand';
import { canManage, leagueOptions } from '@/lib/league';
import { useChatNotifications } from '@/lib/community';
import { supabase } from '@/integrations/supabase/client';

const links = [
  { to: '/mi-equipo', name: 'Mi equipo', Icon: Shield },
  { to: '/equipos', name: 'Equipos', Icon: Users },
  { to: '/mercado', name: 'Mercado', Icon: ArrowLeftRight },
  { to: '/noticias', name: 'Noticias', Icon: Newspaper },
  { to: '/chat', name: 'Chat', Icon: MessageCircle },
  { to: '/fixture', name: 'Fixture', Icon: CalendarDays },
  { to: '/tabla', name: 'Tabla', Icon: ListOrdered },
] as const;

export function LeagueShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const { data } = useSuspenseQuery(leagueOptions());
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const unread = useChatNotifications();
  useMarketRealtime(data.userId);
  const profile = data.profiles.find((item) => item.id === data.userId);
  const name = profile?.username ?? profile?.display_name ?? 'Jugador';

  async function logout() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: '/auth', replace: true });
  }

  return (
    <div className="league-layout">
      <aside className="sidebar">
        <Link to="/mi-equipo"><Brand /></Link>
        <div className="season">
          <Trophy size={18} />
          <span>
            {'Liga Argentum'}
            <small>{'PRO EVOLUTION SOCCER\u00a0'}</small>
          </span>
          <span className="live-dot" />
        </div>
        <span className="nav-label">TU CAMPEONATO</span>
        <nav>
          {links.map(({ to, name: linkName, Icon }) => (
            <Link key={to} to={to} activeProps={{ className: 'active' }}>
              <Icon size={20} />
              <span>{linkName}</span>
              {linkName === 'Chat' && unread > 0 ? (
                <span className="nav-badge" aria-label={`${unread} mensajes sin leer`}>
                  {unread > 99 ? '99+' : unread}
                </span>
              ) : (
                linkName === 'Tabla' && (
                  <span className="soon-dot" />
                )
              )}
            </Link>
          ))}
          {canManage(data.role) && (
            <>
              <span className="nav-label admin-label">GESTIÓN DE LA LIGA</span>
              <Link to="/admin" activeProps={{ className: 'active' }}>
                <Settings2 size={20} />
                <span>Panel de admin</span>
              </Link>
            </>
          )}
        </nav>
        <div className="sidebar-bottom">
          <div className="user-avatar">{name.slice(0, 2).toUpperCase()}</div>
          <div>
            <b>{name}</b>
            <small>{canManage(data.role) ? 'Administrador' : 'Jugador'}</small>
          </div>
          <button onClick={logout} aria-label="Cerrar sesión"><LogOut size={19} /></button>
        </div>
      </aside>
      <main className="league-main">
        <header className="league-header">
          <span>LA LIGA <ChevronRight size={14} /> <b>{title}</b></span>
          <NoticeBell/><span className="pill"><span>{name}</span><span className="live-dot" /> PES 6</span>
        </header>
        <div className="page-content">
          <span className="eyebrow">LIGA ARGENTUM</span>
          <div className="page-heading">
            <div><h1>{title}</h1><p>{subtitle}</p></div>
            <span className="pill">TEMPORADA ACTUAL</span>
          </div>
          {children}
          <footer className="inner-footer">El juego nos une. La historia la escribís vos.</footer>
        </div>
      </main>
    </div>
  );
}

export function LoadError() {
  const router = useRouter();
  return (
    <div className="error-state">
      <h2>No pudimos cargar la liga</h2>
      <p>Revisá tu conexión e intentá nuevamente.</p>
      <button className="primary-button" onClick={() => router.invalidate()}>Reintentar</button>
    </div>
  );
}

export function Missing() {
  return <p>Esta página no existe.</p>;
}
