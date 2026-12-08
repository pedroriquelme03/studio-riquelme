import React from 'react';
import { UserIcon, BellIcon } from './icons';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

// Importar a imagem como módulo
const iconPath = '/icone-dourado.png';

// Datas de agendamento vêm como 'YYYY-MM-DD' (sem fuso). new Date('YYYY-MM-DD') é
// interpretado como meia-noite UTC e, no Brasil (UTC-3), vira o dia anterior.
const formatYmdBR = (value?: string | null): string => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value || ''));
  if (m) return `${m[3]}/${m[2]}/${m[1]}`;
  const d = value ? new Date(value) : null;
  return d && !isNaN(d.getTime()) ? d.toLocaleDateString('pt-BR') : '';
};

const Header: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [clientLoggedIn, setClientLoggedIn] = React.useState(false);
  const [showNotif, setShowNotif] = React.useState(false);
  const [notifLoading, setNotifLoading] = React.useState(false);
  const [notifItems, setNotifItems] = React.useState<Array<any>>([]);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/client-auth', { credentials: 'same-origin' });
        const data = await res.json().catch(() => null);
        if (!cancelled) setClientLoggedIn(Boolean(data?.authenticated));
      } catch {
        if (!cancelled) setClientLoggedIn(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const loadNotifications = async () => {
    setNotifLoading(true);
    try {
      const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const res = await fetch(`/api/notifications?since=${encodeURIComponent(since)}`);
      const data = await res.json();
      if (res.ok && data?.ok) {
        setNotifItems(data.items || []);
      } else {
        setNotifItems([]);
      }
    } catch {
      setNotifItems([]);
    } finally {
      setNotifLoading(false);
    }
  };
  return (
    <header className="bg-surface-raised/90 backdrop-blur-sm sticky top-0 z-50 border-b border-line shadow-sm">
      <div className="container mx-auto flex items-center justify-between p-4">
        <div className="flex items-center gap-3 min-w-0">
          <Link to="/" title="Início" className="inline-block shrink-0">
            <img 
              src={iconPath} 
              alt="Studio Riquelme" 
              className="h-8 w-8 md:h-10 md:w-10 object-contain cursor-pointer"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.style.display = 'none';
              }}
            />
          </Link>
          <h1 className="min-w-0 text-sm sm:text-base md:text-lg font-bold tracking-wider leading-tight">
            <span className="text-white">Agendamento Online</span>
            <br />
            <span className="gold-text">Studio Riquelme</span>
          </h1>
        </div>

        <div className="flex items-center">
          {isAuthenticated ? (
            <button
              type="button"
              aria-label="Notificações"
              title="Notificações"
              className="inline-flex items-center justify-center text-white hover:text-gold transition-colors"
              onClick={() => { setShowNotif(true); loadNotifications(); }}
            >
              <BellIcon className="w-6 h-6" />
            </button>
          ) : (
            <Link
              to={clientLoggedIn ? '/meus-agendamentos' : '/login-cliente'}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-gold px-3 py-2 text-sm font-bold shadow-md hover:brightness-110"
              title="Acessar meus agendamentos"
            >
              <UserIcon className="w-4 h-4" />
              <span>Minha conta</span>
            </Link>
          )}
        </div>
      </div>

      {isAuthenticated && showNotif && (
        <div className="fixed inset-0 z-50 flex items-start justify-end p-4">
          <div className="absolute inset-0 bg-black/30" onClick={() => setShowNotif(false)} />
          <div className="relative w-full max-w-md bg-surface-raised rounded-2xl border border-line shadow-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-bold text-white">Notificações (últimas 24h)</h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={loadNotifications}
                  className="text-sm px-3 py-1 border border-line rounded hover:bg-surface-overlay text-white"
                  disabled={notifLoading}
                >
                  {notifLoading ? 'Atualizando...' : 'Atualizar'}
                </button>
                <button onClick={() => setShowNotif(false)} className="text-zinc-400 hover:text-zinc-200">✕</button>
              </div>
            </div>
            <div className="max-h-[70vh] overflow-y-auto">
              {!notifLoading && notifItems.length === 0 && (
                <div className="text-zinc-300 text-sm">Sem notificações recentes.</div>
              )}
              <ul className="divide-y divide-line">
                {notifItems.map((n, idx) => (
                  <li key={n.id || idx} className="py-2 text-sm">
                    {n.type === 'booking' && (
                      <div className="flex items-center justify-between">
                        <div className="text-white">
                          <span className="font-semibold">Novo agendamento</span> — {n.client_name || 'Cliente'} em {formatYmdBR(n.date)} às {String(n.time || '').slice(0,5)}
                        </div>
                        <div className="text-xs text-zinc-400">{new Date(n.at).toLocaleString('pt-BR')}</div>
                      </div>
                    )}
                    {n.type === 'cancellation' && (
                      <div className="flex items-center justify-between">
                        <div className="text-white">
                          <span className="font-semibold text-red-300">Cancelamento</span> — {n.client_name || 'Cliente'} ( {formatYmdBR(n.date)} às {String(n.time || '').slice(0,5)} )
                        </div>
                        <div className="text-xs text-zinc-400">{new Date(n.at).toLocaleString('pt-BR')}</div>
                      </div>
                    )}
                    {n.type === 'reschedule_request' && (
                      <div className="flex items-center justify-between">
                        <div className="text-white">
                          <span className="font-semibold">Solicitação de troca</span> — para {formatYmdBR(n.requested_date)} às {String(n.requested_time || '').slice(0,5)} ({n.status === 'pending' ? 'Pendente' : n.status === 'approved' ? 'Aprovada' : 'Negada'})
                        </div>
                        <div className="text-xs text-zinc-400">{new Date(n.at).toLocaleString('pt-BR')}</div>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;
