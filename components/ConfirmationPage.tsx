
import React, { useState } from 'react';
import { Booking } from '../types';
import { CalendarIcon, ClockIcon, DollarSignIcon, CheckCircleIcon, UserIcon } from './icons';
import PhoneField from './PhoneField';
import { splitStoredPhone, storedPhone, type PhoneCountry } from '../lib/phone';

interface ConfirmationPageProps {
  booking: Booking;
  onNewBooking: () => void;
}

const ConfirmationPage: React.FC<ConfirmationPageProps> = ({ booking, onNewBooking }) => {
  const { services, date, time, client, promotion, bookingMode, cartItems } = booking;
  const isPromotion = bookingMode === 'promotion' && promotion;
  const items = (cartItems && cartItems.length > 0) ? cartItems : null;
  const totalDuration = isPromotion
    ? promotion.items.reduce((t, i) => t + (i.serviceDuration || 30), 0) + promotion.gapMinutes * Math.max(promotion.items.length - 1, 0)
    : items
      ? items.reduce((t, i) => t + i.service.duration, 0)
      : services.reduce((total, s) => total + s.duration, 0);
  const totalPrice = isPromotion
    ? promotion.totalPrice
    : items
      ? items.reduce((t, i) => t + i.service.price, 0)
      : services.reduce((total, s) => total + s.price, 0);

  const initialPhone = splitStoredPhone(client.phone || '');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [email, setEmail] = useState(client.email || '');
  const [phoneCountry, setPhoneCountry] = useState<PhoneCountry>(initialPhone.country);
  const [phone, setPhone] = useState(initialPhone.display);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [created, setCreated] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setIsSubmitting(true);
    try {
      const digits = storedPhone(phone, phoneCountry, { mobileOnly: true });
      if (!digits) {
        setFeedback('Informe um celular válido para o país selecionado.');
        return;
      }
      const mail = (email || '').trim().toLowerCase();
      if (!mail || !mail.includes('@')) {
        setFeedback('Informe um e-mail válido. Ele será usado para redefinir a senha.');
        return;
      }
      if (!password || password.length < 8) {
        setFeedback('A senha deve ter no mínimo 8 caracteres.');
        return;
      }

      // Registro em uma única chamada: a senha faz parte da criação da conta.
      // A API responde com o cookie de sessão do cliente.
      const res = await fetch('/api/client-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          action: 'register',
          name: client.name,
          phone: digits,
          email: mail,
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data?.error || 'Falha ao registrar conta');

      // Apenas para exibir o número; a autorização vem do cookie de sessão.
      localStorage.setItem('client_phone', digits);

      setFeedback('Conta criada! Você já pode acessar seu histórico com WhatsApp/e-mail e senha.');
      setCreated(true);
    } catch (err: any) {
      setFeedback(err?.message || 'Não foi possível criar a conta.');
    } finally {
      setIsSubmitting(false);
    }
  };
  
  return (
    <div className="max-w-2xl mx-auto text-center">
      <CheckCircleIcon className="w-20 h-20 text-green-500 mx-auto mb-4" />
      <h2 className="text-3xl font-bold gold-text mb-2">Agendamento Confirmado!</h2>
      <p className="text-zinc-200 mb-8">Obrigado, {client.name}. Seu horário está reservado.</p>

      <div className="bg-surface-raised p-6 md:p-8 rounded-2xl border border-line shadow-xl text-left space-y-6">
        <h3 className="text-xl font-bold text-white border-b border-line pb-3">Resumo do Agendamento</h3>
        
        <div>
          <h4 className="font-semibold text-gold mb-2">{isPromotion ? 'Promoção' : 'Serviços'}</h4>
          {isPromotion ? (
            <div>
              <p className="text-white font-medium">{promotion.name}</p>
              <ol className="mt-2 space-y-1 list-decimal list-inside text-zinc-200 text-sm">
                {promotion.items.map((item) => (
                  <li key={item.sortOrder}>
                    {item.serviceName} — {item.professionalName} (R$ {((promotion.totalPrice * item.pricePercent) / 100).toFixed(2)})
                  </li>
                ))}
              </ol>
            </div>
          ) : items ? (
            <ul className="space-y-3">
              {items.map((item) => (
                <li key={item.id} className="flex justify-between gap-3 text-zinc-200 text-sm border-b border-line/50 pb-2">
                  <div>
                    <span className="text-white font-medium">{item.service.name}</span>
                    {item.priceSelection && (
                      <p className="text-zinc-500 text-xs">Tamanho: {item.priceSelection.label}</p>
                    )}
                    {item.usePlanBenefit && (
                      <p className="text-green-400 text-xs">Incluso no plano mensal</p>
                    )}
                    <p className="text-zinc-400 text-xs mt-0.5">
                      {item.date.toLocaleDateString('pt-BR')} às {item.time}
                      {item.professionalName ? ` · ${item.professionalName}` : ''}
                    </p>
                  </div>
                  <span>R${item.service.price.toFixed(2)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="space-y-1">
              {services.map(s => (
                <li key={s.id} className="flex justify-between text-zinc-200">
                  <span>{s.name}</span>
                  <span>R${s.price.toFixed(2)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {!isPromotion && !items && (
        <div className="grid sm:grid-cols-2 gap-4 border-t border-line pt-4">
            <div className="flex items-center">
                <CalendarIcon className="w-5 h-5 mr-3 text-gold"/>
                <div>
                    <span className="text-sm text-zinc-300">Data</span>
                    <p className="font-semibold text-white">{date.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
                </div>
            </div>
            <div className="flex items-center">
                <ClockIcon className="w-5 h-5 mr-3 text-gold"/>
                <div>
                    <span className="text-sm text-zinc-300">Hora</span>
                    <p className="font-semibold text-white">{time}</p>
                </div>
            </div>
        </div>
        )}

        <div className="grid sm:grid-cols-2 gap-4 border-t border-line pt-4">
             <div className="flex items-center">
                <UserIcon className="w-5 h-5 mr-3 text-gold"/>
                <div>
                    <span className="text-sm text-zinc-300">Cliente</span>
                    <p className="font-semibold text-white">{client.name}</p>
                </div>
            </div>
             <div className="flex items-center">
                <DollarSignIcon className="w-5 h-5 mr-3 text-gold"/>
                <div>
                    <span className="text-sm text-zinc-300">Total</span>
                    <p className="font-semibold text-white">R${totalPrice.toFixed(2)}</p>
                </div>
            </div>
        </div>

        {/* Mensagem de WhatsApp temporariamente removida */}
      </div>

      {/* CTA: Criar conta para histórico */}
      <div className="mt-6 bg-surface-raised p-6 rounded-2xl border border-line shadow-xl text-left">
        <h3 className="text-lg font-semibold text-white mb-2">Quer acompanhar seu histórico de atendimentos?</h3>
        <p className="text-zinc-200 mb-4">
          Crie sua conta com seu WhatsApp e tenha acesso aos seus agendamentos.
        </p>
        <button
          onClick={() => setIsCreateOpen(true)}
          className="bg-gray-900 hover:bg-black text-white font-semibold py-2 px-4 rounded-lg transition-colors"
        >
          Criar conta com WhatsApp
        </button>
      </div>

      <div className="mt-8 flex flex-col gap-3">
        <a
          href="/login-cliente"
          className="inline-flex items-center justify-center bg-gold font-bold py-3 px-6 rounded-lg transition-colors duration-300 shadow-md"
        >
          Acessar minha conta
        </a>
        <button
          onClick={onNewBooking}
          className="inline-flex items-center justify-center border border-line bg-surface-raised hover:bg-surface-overlay text-white font-semibold py-3 px-6 rounded-lg transition-colors"
        >
          Agendar outro horário
        </button>
      </div>

      {/* Modal de criação de conta via WhatsApp */}
      {isCreateOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-md bg-surface-raised rounded-2xl border border-line shadow-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-xl font-bold text-white">Criar conta</h4>
              <button
                onClick={() => { setIsCreateOpen(false); setFeedback(null); }}
                className="text-zinc-400 hover:text-zinc-200"
                aria-label="Fechar"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateAccount} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-zinc-200 mb-1">Nome</label>
                <input
                  type="text"
                  value={client.name}
                  readOnly
                  className="w-full bg-surface-muted border border-line rounded-lg p-3 text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-200 mb-1">WhatsApp</label>
                <PhoneField
                  country={phoneCountry}
                  onCountryChange={setPhoneCountry}
                  value={phone}
                  onChange={setPhone}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-200 mb-1">E-mail *</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-surface-overlay border border-line rounded-lg p-3 text-white"
                  placeholder="seuemail@exemplo.com"
                  required
                />
                <p className="text-xs text-zinc-400 mt-1">Usado para redefinir a senha, se necessário.</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-200 mb-1">Senha</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-surface-overlay border border-line rounded-lg p-3 text-white"
                  placeholder="Crie uma senha (mín. 8 caracteres)"
                  minLength={8}
                  required
                />
              </div>

              {feedback && (
                <div className="bg-surface-overlay border border-line text-white px-4 py-3 rounded-lg text-sm">
                  {feedback}
                </div>
              )}

              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => { setIsCreateOpen(false); setFeedback(null); setCreated(false); }}
                  className="px-4 py-2 rounded-lg border border-line text-white bg-surface-raised hover:bg-surface-overlay"
                >
                  Fechar
                </button>
                {!created ? (
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 rounded-lg bg-gold text-white font-semibold hover:brightness-110 disabled:opacity-50"
                  >
                    {isSubmitting ? 'Criando...' : 'Criar conta'}
                  </button>
                ) : (
                  <a
                    href="/login-cliente"
                    className="px-4 py-2 rounded-lg bg-gray-900 text-white font-semibold hover:bg-black"
                  >
                    Acessar conta
                  </a>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ConfirmationPage;
