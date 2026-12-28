'use client';

import { useEffect, useMemo, useState } from 'react';
import { Search, MessageSquare } from 'lucide-react';
import type { Chat } from '../lib/types';

type Props = {
  open: boolean;
  chats: Chat[];
  onSelect: (id: string) => void;
  onClose: () => void;
};

function shortDate(ts: number): string {
  return new Date(ts).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}

export default function SearchDialog(props: Props) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (props.open) setQuery('');
  }, [props.open]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') props.onClose();
    }
    if (props.open) document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [props.open, props]);

  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    const sorted = [...props.chats].sort((a, b) => b.updatedAt - a.updatedAt);
    if (!term) return sorted;
    return sorted.filter((chat) => {
      const inTitle = chat.title.toLowerCase().includes(term);
      const inContent = chat.messages.some((m) => m.content.toLowerCase().includes(term));
      return inTitle || inContent;
    });
  }, [props.chats, query]);

  if (!props.open) return null;

  return (
    <div className="overlay" style={{ placeItems: 'stretch' }}>
      <div className="panel search-panel" role="dialog" aria-label="Pesquisar conversas">
        <div className="search-input-row">
          <Search size={18} />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Pesquisar conversas..."
          />
        </div>
        <div className="search-results">
          {results.length === 0 && (
            <p className="search-empty">{query ? 'Nenhuma conversa encontrada.' : 'Nenhuma conversa ainda.'}</p>
          )}
          {results.map((chat) => (
            <button
              key={chat.id}
              className="search-row"
              onClick={() => { props.onSelect(chat.id); props.onClose(); }}
            >
              <MessageSquare size={16} />
              <span className="sr-title">{chat.title}</span>
              <span className="sr-date">{shortDate(chat.updatedAt)}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
