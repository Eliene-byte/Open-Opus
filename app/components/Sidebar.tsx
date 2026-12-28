'use client';

import { useEffect, useRef, useState } from 'react';
import { PanelLeft, SquarePen, Search, Pencil, Trash2, X } from 'lucide-react';
import type { Account } from '../lib/auth';
import type { Chat } from '../lib/types';

type Props = {
  open: boolean;
  chats: Chat[];
  account: Account | null;
  activeChatId: string;
  onSelectChat: (id: string) => void;
  onNewChat: () => void;
  onOpenSearch: () => void;
  onToggleSidebar: () => void;
  onRenameChat: (id: string, title: string) => void;
  onDeleteChat: (id: string) => void;
  onOpenSettings: () => void;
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
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="sb-logo-img" src="/logo-tecxas-api.jpg" alt="Tecxas API" />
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
          </button>
        </nav>

        <div className="sb-scroll">
          {props.chats.length === 0 && (
            <p className="sb-empty">Nenhuma conversa ainda.</p>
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
          <button className="account-row" onClick={props.onOpenSettings}>
            <span className="avatar-sm">
              {props.account?.kind === 'discord' && props.account.avatar
                ? // eslint-disable-next-line @next/next/no-img-element
                  <img className="avatar-img" src={props.account.avatar} alt="" />
                : 'C'}
            </span>
            <span className="account-info">
              <strong>{props.account?.kind === 'discord' ? props.account.name : 'Convidado'}</strong>
              <small>{props.account?.kind === 'discord' ? 'via Discord' : 'sem conta'}</small>
            </span>
            <PanelLeft size={16} className="account-dots" />
          </button>
        </div>
      </aside>
      {props.open && <div className="backdrop show" onClick={props.onToggleSidebar} aria-hidden="true" />}
    </>
  );
}
