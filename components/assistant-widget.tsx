'use client';

import { FormEvent, useState } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';
import { useLocale } from './locale-provider';

export function AssistantWidget() {
  const { locale, t } = useLocale();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<{ role: 'bot' | 'user'; text: string }[]>([
    { role: 'bot', text: t('assistantHello') },
  ]);

  async function send(event: FormEvent) {
    event.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    setInput('');
    setMessages((current) => [...current, { role: 'user', text }]);
    setBusy(true);
    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ message: text, locale }),
      });
      const data = await response.json();
      setMessages((current) => [...current, { role: 'bot', text: data.answer || data.message || t('lookupFail') }]);
    } catch {
      setMessages((current) => [...current, { role: 'bot', text: t('lookupFail') }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="assistant-root">
      {open && (
        <section className="assistant-panel" aria-label={t('assistantTitle')}>
          <header>
            <strong>{t('assistantTitle')}</strong>
            <button className="icon-button" type="button" aria-label={t('assistantClose')} onClick={() => setOpen(false)}><X size={16} /></button>
          </header>
          <div className="assistant-log">
            {messages.map((item, index) => <p key={`${item.role}-${index}`} className={item.role}>{item.text}</p>)}
          </div>
          <form onSubmit={send}>
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={t('assistantPlaceholder')} />
            <button className="btn btn-primary" type="submit" disabled={busy}><Send size={14} /> {t('assistantSend')}</button>
          </form>
        </section>
      )}
      <button className="assistant-fab" type="button" aria-label={t('assistantOpen')} onClick={() => setOpen((value) => !value)}>
        <MessageCircle size={20} />
      </button>
    </div>
  );
}
