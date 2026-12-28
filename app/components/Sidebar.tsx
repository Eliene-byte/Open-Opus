'use client';

import { useEffect, useRef, useState } from 'react';
import {
  PanelLeft, SquarePen, Search, Server, Sparkles, Pencil, Trash2, X,
} from 'lucide-react';
import OpenAILogo from './OpenAILogo';
import type { Chat } from '../lib/types';

type Props = {
  open: boolean;
  chats: Chat[];
  activeChatId: string;
  onSelectChat: (id: string) => void;
  onNewChat: () => void;
  onOpenSearch: () => void;
  onToggleSidebar: () => void;
  onRenameChat: (id: string, title: string) => void;
  onDeleteChat: (id: string) => void;
  onOpenSettings: () => void;
  onUpgradeClick: () => void;
};

const dayMs = 86_400_000;

function groupOf(updatedAt: number): string {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const today = start.getTime();
  if (updatedAt >= today) return 'Hoje';
  if (updatedAt >= today - dayMs) return 'Ontem';
  if (updatedAt >= today - 7 * dayMs) return 'Últimos 7 dias';
  if (updatedAt >= today - 30 * dayMs) return 'Últimos 30 dias';
  return 'Mais antigas';
}

export default function Sidebar(props: Props) {
  const [renamingId, setRenamingId] = useState('');
  const [renameValue, setRenameValue] = useState('');
  const renameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (renamingId) renameRef.current?.focus();
  }, [renamingId]);

  const groups: Array<[string, Chat[]]> = [];
  for (const chat of props.chats) {
    const label = groupOf(chat.updatedAt);
    if (!groups.length || groups[groups.length - 1][0] !== label) groups.push([label, []]);
    groups[groups.length - 1][1].push(chat);
  }

  function commitRename() {
    if (renamingId && renameValue.trim()) props.onRenameChat(renamingId, renameValue.trim());
    setRenamingId('');
  }

  return (
    <>
      <aside className={`sidebar ${props.open ? 'open' : 'closed'}`} aria-label="Histórico de conversas">
        <div className="sb-head">
          <button className="sb-logo" onClick={props.onNewChat} title="Nova conversa" aria-label="Nova conversa">
            <OpenAILogo size={22} />
          </button>
          <button className="sb-close" onClick={props.onToggleSidebar} aria-label="Fechar menu" title="Fechar menu">
            <X size={19} />
          </button>
        </div>

        <nav className="sb-nav">
          <button className="sb-item" onClick={props.onNewChat}>
            <SquarePen size={18} />
            <span>Nova conversa</span>
          </button>
          <button className="sb-item" onClick={props.onOpenSearch}>
            <Search size={18} />
            <span>Pesquisar conversas</span>
            <span className="sb-kbd">Ctrl K</span>
          </button>
          <button className="sb-item" onClick={props.onOpenSettings}>
            <Server size={18} />
            <span>Provedores e modelos</span>
          </button>
        </nav>

        <div className="sb-section">
          <span className="sb-section-label">Chats</span>
          <button className="sb-section-btn" onClick={props.onOpenSearch} aria-label="Pesquisar conversas" title="Pesquisar conversas">
            <Search size={15} />
          </button>
        </div>

        <div className="sb-scroll">
          {props.chats.length === 0 && (
            <p className="sb-empty">Suas conversas aparecerão aqui.</p>
          )}
          {groups.map(([label, chats]) => (
            <div key={label}>
              <div className="sb-group">{label}</div>
              {chats.map((chat) => (
                <div
                  key={chat.id}
                  className={`sb-chat ${chat.id === props.activeChatId ? 'selected' : ''}`}
                >
                  {renamingId === chat.id ? (
                    <input
                      ref={renameRef}
                      className="sb-rename"
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      onBlur={commitRename}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitRename();
                        if (e.key === 'Escape') setRenamingId('');
                      }}
                    />
                  ) : (
                    <>
                      <button className="sb-chat-title" onClick={() => props.onSelectChat(chat.id)} title={chat.title}>
                        <span>{chat.title}</span>
                      </button>
                      <div className="sb-chat-actions">
                        <button
                          className="sb-mini"
                          title="Renomear"
                          aria-label="Renomear conversa"
                          onClick={() => { setRenamingId(chat.id); setRenameValue(chat.title); }}
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          className="sb-mini"
                          title="Excluir"
                          aria-label="Excluir conversa"
                          onClick={() => props.onDeleteChat(chat.id)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>

        <div className="sb-footer">
          <button className="upgrade-row" onClick={props.onUpgradeClick}>
            <span className="upgrade-ico"><Sparkles size={15} /></span>
            <span>Fazer upgrade do plano</span>
          </button>
          <button className="account-row" onClick={props.onOpenSettings}>
            <span className="avatar-sm">E</span>
            <span className="account-info">
              <strong>Eliene</strong>
              <small>Plano gratuito</small>
            </span>
            <PanelLeft size={16} className="account-dots" />
          </button>
        </div>
      </aside>
      {props.open && <div className="backdrop show" onClick={props.onToggleSidebar} aria-hidden="true" />}
    </>
  );
}
