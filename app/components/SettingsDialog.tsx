'use client';

import { useEffect, useState } from 'react';
import {
  X, SlidersHorizontal, Server, Info, Plus, Trash2, Pencil, KeyRound,
  Download, AlertTriangle, Check,
} from 'lucide-react';
import type { Provider, SettingsTab, ThemeMode } from '../lib/types';

type Props = {
  open: boolean;
  initialTab: SettingsTab;
  providers: Provider[];
  theme: ThemeMode;
  onThemeChange: (mode: ThemeMode) => void;
  onSaveProvider: (form: { name: string; baseUrl: string; apiKey: string; model: string }, editingId: string) => boolean;
  onRemoveProvider: (id: string) => void;
  onExportAll: () => void;
  onDeleteAll: () => void;
  onClose: () => void;
};

const tabs: Array<{ id: SettingsTab; label: string; icon: typeof SlidersHorizontal }> = [
  { id: 'geral', label: 'Geral', icon: SlidersHorizontal },
  { id: 'provedores', label: 'Provedores e modelos', icon: Server },
  { id: 'sobre', label: 'Sobre', icon: Info },
];

const emptyForm = { name: '', baseUrl: '', apiKey: '', model: '' };

export default function SettingsDialog(props: Props) {
  const [tab, setTab] = useState<SettingsTab>(props.initialTab);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (props.open) setTab(props.initialTab);
  }, [props.open, props.initialTab]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') props.onClose();
    }
    if (props.open) document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [props.open, props]);

  if (!props.open) return null;

  function startEdit(provider: Provider) {
    setEditingId(provider.id);
    setForm({ name: provider.name, baseUrl: provider.baseUrl, apiKey: provider.apiKey, model: provider.model });
    setError('');
  }

  function submit() {
    const ok = props.onSaveProvider(form, editingId);
    if (ok) {
      setForm(emptyForm);
      setEditingId('');
      setError('');
    } else {
      setError('Preencha todos os campos para conectar o provedor.');
    }
  }

  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) props.onClose(); }}>
      <div className="panel settings-panel" role="dialog" aria-label="Configurações">
        <nav className="settings-nav" aria-label="Seções de configuração">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`settings-nav-item ${tab === id ? 'active' : ''}`}
              onClick={() => setTab(id)}
            >
              <Icon size={17} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="settings-content">
          <div className="settings-head">
            <h2 className="settings-title">{tabs.find((t) => t.id === tab)?.label}</h2>
            <button className="settings-close" onClick={props.onClose} aria-label="Fechar configurações">
              <X size={17} />
            </button>
          </div>

          {tab === 'geral' && (
            <>
              <div className="settings-row">
                <div>
                  <div className="sr-label">Tema</div>
                  <div className="sr-hint">Personalize a aparência da interface.</div>
                </div>
                <select
                  className="select"
                  value={props.theme}
                  onChange={(e) => props.onThemeChange(e.target.value as ThemeMode)}
                  aria-label="Tema"
                >
                  <option value="system">Sistema</option>
                  <option value="light">Claro</option>
                  <option value="dark">Escuro</option>
                </select>
              </div>
              <div className="settings-row">
                <div>
                  <div className="sr-label">Idioma</div>
                  <div className="sr-hint">Idioma da interface.</div>
                </div>
                <select className="select" disabled aria-label="Idioma">
                  <option>Português (Brasil)</option>
                </select>
              </div>
              <div className="settings-row">
                <div>
                  <div className="sr-label">Exportar dados</div>
                  <div className="sr-hint">Baixe suas conversas e provedores em um arquivo .json.</div>
                </div>
                <button className="btn btn-ghost" onClick={props.onExportAll}>
                  <Download size={15} />
                  Exportar
                </button>
              </div>
              <div className="settings-row">
                <div>
                  <div className="sr-label">Excluir todas as conversas</div>
                  <div className="sr-hint">Esta ação não pode ser desfeita.</div>
                </div>
                <button className="btn btn-danger" onClick={props.onDeleteAll}>
                  <AlertTriangle size={15} />
                  Excluir
                </button>
              </div>
            </>
          )}

          {tab === 'provedores' && (
            <>
              {props.providers.length === 0 && (
                <p className="search-empty" style={{ padding: '10px 0', textAlign: 'left' }}>
                  Nenhum provedor conectado. Adicione um abaixo para começar.
                </p>
              )}
              {props.providers.map((provider) => (
                <div className="provider-card" key={provider.id}>
                  <span className="provider-dot" />
                  <div className="provider-card-main">
                    <b>{provider.name}</b>
                    <small>{provider.model} · {provider.baseUrl}</small>
                  </div>
                  <div className="provider-card-actions">
                    <button className="icon-ghost" onClick={() => startEdit(provider)} title="Editar" aria-label="Editar provedor">
                      <Pencil size={14} />
                    </button>
                    <button className="icon-ghost" onClick={() => { props.onRemoveProvider(provider.id); if (editingId === provider.id) { setEditingId(''); setForm(emptyForm); } }} title="Remover" aria-label="Remover provedor">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}

              <form
                className="form"
                onSubmit={(e) => { e.preventDefault(); submit(); }}
              >
                <div className="field">
                  <label className="field-label" htmlFor="p-name">Nome do provedor</label>
                  <input id="p-name" className="input" value={form.name} placeholder="Ex.: OpenRouter, OpenAI, Meu servidor" onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="p-url">Base URL</label>
                  <input id="p-url" className="input" value={form.baseUrl} placeholder="https://api.exemplo.com/v1" onChange={(e) => setForm((f) => ({ ...f, baseUrl: e.target.value }))} />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="p-key">API Key</label>
                  <div className="key-row">
                    <input
                      id="p-key"
                      className="input"
                      type={showKey ? 'text' : 'password'}
                      value={form.apiKey}
                      placeholder="Cole sua chave de API"
                      onChange={(e) => setForm((f) => ({ ...f, apiKey: e.target.value }))}
                    />
                    <button type="button" className="key-toggle" onClick={() => setShowKey((v) => !v)}>
                      {showKey ? 'Ocultar' : 'Mostrar'}
                    </button>
                  </div>
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="p-model">Nome / ID do modelo</label>
                  <input id="p-model" className="input" value={form.model} placeholder="Ex.: gpt-4o-mini" onChange={(e) => setForm((f) => ({ ...f, model: e.target.value }))} />
                </div>
                <p className="form-help">
                  <KeyRound size={14} />
                  As credenciais ficam no armazenamento local deste navegador. Nunca compartilhe sua API Key.
                </p>
                {error && <p className="form-error">{error}</p>}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  {editingId && (
                    <button type="button" className="btn btn-ghost" onClick={() => { setEditingId(''); setForm(emptyForm); setError(''); }}>
                      Cancelar
                    </button>
                  )}
                  <button type="submit" className="btn btn-primary">
                    <Check size={15} />
                    {editingId ? 'Salvar alterações' : 'Conectar provedor'}
                  </button>
                </div>
              </form>
            </>
          )}

          {tab === 'sobre' && (
            <div className="about-list" style={{ marginTop: 18 }}>
              <p>
                <strong>Open-Opus</strong> — sua IA, seus provedores, seu controle.
                Interface inspirada no ChatGPT, construída em Next.js, TypeScript e Tailwind CSS 4.
              </p>
              <p>
                Converse com qualquer API compatível com o formato Chat Completions da OpenAI
                usando suas próprias credenciais. O histórico e as chaves ficam salvos apenas
                neste navegador.
              </p>
              <p>
                <strong>Versão</strong> 1.0 · <strong>Armazenamento</strong> local (localStorage) ·{' '}
                <strong>Streaming</strong> SSE com interrupção de geração
              </p>
              <p style={{ fontSize: 13, color: 'var(--text-3)' }}>
                Este projeto é uma interface independente e não é afiliado à OpenAI.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
