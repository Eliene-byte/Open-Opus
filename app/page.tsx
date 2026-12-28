"use client";

import { useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  PanelLeftClose, PanelLeftOpen, Plus, Settings2, Paperclip, ArrowUp, Square,
  Copy, RefreshCw, MoreHorizontal, X, Check, ChevronDown, Sparkles, Bot,
  Trash2, Pencil, KeyRound, ExternalLink, MessageSquare, Zap
} from 'lucide-react';

type Provider = { id: string; name: string; baseUrl: string; apiKey: string; model: string };
type Message = { role: 'user' | 'assistant'; content: string };
type Chat = { id: string; title: string; messages: Message[]; updatedAt: number };

const starterProviders: Provider[] = [];
const suggestions = [
  { icon: '✦', title: 'Escreva e crie', prompt: 'Me ajude a criar uma ideia original e bem estruturada.' },
  { icon: '⌘', title: 'Programe comigo', prompt: 'Explique como estruturar um projeto moderno em Next.js.' },
  { icon: '↗', title: 'Aprenda algo novo', prompt: 'Ensine um conceito interessante de ciência de forma simples.' },
  { icon: '▤', title: 'Analise um texto', prompt: 'Quais são os passos para analisar um texto criticamente?' },
];

function makeId() { return Math.random().toString(36).slice(2, 10); }

export default function Home() {
  const [providers, setProviders] = useState<Provider[]>(starterProviders);
  const [activeProvider, setActiveProvider] = useState('');
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChat, setActiveChat] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [providerModal, setProviderModal] = useState(false);
  const [dropdown, setDropdown] = useState(false);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState('');
  const [providerForm, setProviderForm] = useState({ name: 'OpenRouter', baseUrl: 'https://openrouter.ai/api/v1', apiKey: '', model: 'openai/gpt-4o-mini' });
  const [showKey, setShowKey] = useState(false);
  const [notice, setNotice] = useState('');
  const [attachment, setAttachment] = useState('');
  const abortRef = useRef<AbortController | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const p = JSON.parse(localStorage.getItem('tecxas.providers') || '[]') as Provider[];
      const c = JSON.parse(localStorage.getItem('tecxas.chats') || '[]') as Chat[];
      setProviders(p); setChats(c);
      if (p[0]) setActiveProvider(p[0].id);
      if (c[0]) setActiveChat(c[0].id);
    } catch { /* ignore invalid local data */ }
  }, []);

  useEffect(() => { localStorage.setItem('tecxas.providers', JSON.stringify(providers)); }, [providers]);
  useEffect(() => { localStorage.setItem('tecxas.chats', JSON.stringify(chats)); }, [chats]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [activeChat, chats, busy]);

  const currentChat = chats.find(c => c.id === activeChat);
  const currentProvider = providers.find(p => p.id === activeProvider);
  const sortedChats = useMemo(() => [...chats].sort((a, b) => b.updatedAt - a.updatedAt), [chats]);

  function newChat() { setActiveChat(''); setDraft(''); setNotice(''); }
  function saveProvider() {
    if (!providerForm.name.trim() || !providerForm.baseUrl.trim() || !providerForm.apiKey.trim() || !providerForm.model.trim()) {
      setNotice('Preencha todos os campos para conectar o provedor.'); return;
    }
    const id = editingId || makeId();
    const item = { ...providerForm, id, baseUrl: providerForm.baseUrl.trim().replace(/\/+$/, '') };
    setProviders(old => editingId ? old.map(p => p.id === id ? item : p) : [...old, item]);
    setActiveProvider(id); setEditingId(''); setProviderModal(false); setNotice('');
    setProviderForm({ name: '', baseUrl: '', apiKey: '', model: '' });
  }
  function editProvider(provider: Provider) {
    setProviderForm({ name: provider.name, baseUrl: provider.baseUrl, apiKey: provider.apiKey, model: provider.model });
    setEditingId(provider.id); setProviderModal(true); setDropdown(false);
  }
  function removeProvider(id: string) {
    const next = providers.filter(p => p.id !== id);
    setProviders(next); if (activeProvider === id) setActiveProvider(next[0]?.id || '');
  }
  function updateChat(id: string, messages: Message[]) {
    setChats(old => old.map(c => c.id === id ? { ...c, messages, updatedAt: Date.now() } : c));
  }

  async function sendMessage(text = draft) {
    const prompt = text.trim();
    if (!prompt || busy) return;
    if (!currentProvider) { setProviderModal(true); setNotice('Adicione um provedor para começar.'); return; }
    const chatId = activeChat || makeId();
    const prior = currentChat?.messages || [];
    const nextMessages: Message[] = [...prior, { role: 'user', content: prompt }, { role: 'assistant', content: '' }];
    if (!activeChat) {
      setChats(old => [{ id: chatId, title: prompt.slice(0, 42) || 'Nova conversa', messages: nextMessages, updatedAt: Date.now() }, ...old]);
      setActiveChat(chatId);
    } else updateChat(chatId, nextMessages);
    setDraft(''); setAttachment(''); setBusy(true); setNotice('');
    const controller = new AbortController(); abortRef.current = controller;
    try {
      const response = await fetch('/api/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: controller.signal,
        body: JSON.stringify({
          baseUrl: currentProvider.baseUrl, apiKey: currentProvider.apiKey, model: currentProvider.model,
          messages: [...prior, { role: 'user', content: prompt }],
        }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || `Erro HTTP ${response.status}`);
      }
      if (!response.body) throw new Error('O navegador não recebeu um fluxo de resposta.');
      const reader = response.body.getReader(); const decoder = new TextDecoder();
      let buffer = ''; let answer = '';
      while (true) {
        const { value, done } = await reader.read(); if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n'); buffer = lines.pop() || '';
        for (const line of lines) {
          if (!line.startsWith('data:')) continue;
          const payload = line.slice(5).trim(); if (payload === '[DONE]') continue;
          try {
            const json = JSON.parse(payload);
            answer += json.choices?.[0]?.delta?.content || '';
            updateChat(chatId, [...prior, { role: 'user', content: prompt }, { role: 'assistant', content: answer }]);
          } catch { /* ignore non-JSON SSE lines */ }
        }
      }
      if (!answer) updateChat(chatId, [...prior, { role: 'user', content: prompt }, { role: 'assistant', content: 'O provedor encerrou a conexão sem enviar texto.' }]);
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        const partial = chats.find(c => c.id === chatId)?.messages || nextMessages;
        updateChat(chatId, partial);
      } else {
        updateChat(chatId, [...prior, { role: 'user', content: prompt }, { role: 'assistant', content: `Não foi possível concluir a solicitação.\n\n${error instanceof Error ? error.message : 'Erro desconhecido'}` }]);
      }
    } finally { setBusy(false); abortRef.current = null; textareaRef.current?.focus(); }
  }

  function stopGeneration() { abortRef.current?.abort(); }
  function copyText(text: string) { navigator.clipboard?.writeText(text); setNotice('Texto copiado.'); setTimeout(() => setNotice(''), 1800); }
  function renameChat(chat: Chat) {
    const name = window.prompt('Nome da conversa:', chat.title);
    if (name?.trim()) setChats(old => old.map(c => c.id === chat.id ? { ...c, title: name.trim() } : c));
  }
  function deleteChat(id: string) { setChats(old => old.filter(c => c.id !== id)); if (activeChat === id) newChat(); }

  const messages = currentChat?.messages || [];

  return (
    <main className="app-shell">
      {sidebarOpen && <aside className="sidebar">
        <div className="sidebar-top">
          <button className="brand-mark" onClick={newChat} aria-label="Nova conversa"><span className="brand-symbol">t</span></button>
          <button className="icon-button subtle" onClick={() => setSidebarOpen(false)} aria-label="Recolher menu"><PanelLeftClose size={19}/></button>
        </div>
        <button className="new-chat" onClick={newChat}><Plus size={17}/> <span>Nova conversa</span><span className="shortcut">⌘ K</span></button>
        <div className="history-label">Recentes</div>
        <div className="chat-list">
          {sortedChats.map(chat => <div className={`chat-row ${activeChat === chat.id ? 'selected' : ''}`} key={chat.id}>
            <button className="chat-title" onClick={() => setActiveChat(chat.id)}><MessageSquare size={15}/><span>{chat.title}</span></button>
            <div className="chat-actions">
              <button className="mini-action" title="Renomear" onClick={() => renameChat(chat)}><Pencil size={13}/></button>
              <button className="mini-action" title="Excluir" onClick={() => deleteChat(chat.id)}><Trash2 size={13}/></button>
            </div>
          </div>)}
          {sortedChats.length === 0 && <p className="empty-history">Suas conversas aparecerão aqui.</p>}
        </div>
        <div className="sidebar-bottom">
          <button className="settings-link" onClick={() => { setEditingId(''); setProviderForm({ name: '', baseUrl: '', apiKey: '', model: '' }); setProviderModal(true); }}><Settings2 size={17}/><span>Provedores e modelos</span></button>
          <div className="sidebar-brand"><div className="avatar">T</div><div><strong>Tecxas API</strong><small>Workspace pessoal</small></div><MoreHorizontal size={18}/></div>
        </div>
      </aside>}

      <section className="main-panel">
        <header className="topbar">
          <div className="topbar-left">
            {!sidebarOpen && <button className="icon-button" onClick={() => setSidebarOpen(true)} aria-label="Abrir menu"><PanelLeftOpen size={19}/></button>}
            <div className="model-picker-wrap">
              <button className="model-picker" onClick={() => setDropdown(v => !v)}>
                <span className="model-name">{currentProvider ? currentProvider.name : 'Tecxas API'}</span>
                <span className="model-sub">{currentProvider?.model || 'Escolha um modelo'}</span><ChevronDown size={15}/>
              </button>
              {dropdown && <div className="model-menu">
                <div className="menu-heading">Seus modelos</div>
                {providers.map(p => <div className="provider-option" key={p.id}>
                  <button onClick={() => { setActiveProvider(p.id); setDropdown(false); }}><span className="provider-dot"/><span><b>{p.name}</b><small>{p.model}</small></span>{activeProvider === p.id && <Check size={15}/>}</button>
                  <button className="option-edit" title="Editar provedor" onClick={() => editProvider(p)}><Settings2 size={14}/></button>
                </div>)}
                <button className="add-provider-option" onClick={() => { setEditingId(''); setProviderForm({ name: '', baseUrl: '', apiKey: '', model: '' }); setProviderModal(true); setDropdown(false); }}><Plus size={15}/> Adicionar provedor</button>
              </div>}
            </div>
          </div>
          <div className="topbar-right"><span className="secure-label"><span/> Chaves armazenadas neste navegador</span></div>
        </header>

        <div className="conversation-scroll">
          {messages.length === 0 ? <div className="welcome">
            <div className="welcome-icon"><Sparkles size={24}/></div>
            <h1>O que vamos criar hoje?</h1>
            <p>Uma conversa. Vários modelos. Seu controle.</p>
            <div className="suggestion-grid">
              {suggestions.map(s => <button key={s.title} className="suggestion" onClick={() => sendMessage(s.prompt)}><span className="suggestion-icon">{s.icon}</span><strong>{s.title}</strong><small>{s.prompt}</small></button>)}
            </div>
            {providers.length === 0 && <button className="connect-cta" onClick={() => setProviderModal(true)}><KeyRound size={16}/> Conectar meu primeiro provedor</button>}
          </div> : <div className="messages-wrap">
            {messages.map((message, i) => <article className={`message ${message.role}`} key={i}>
              {message.role === 'assistant' && <div className="assistant-avatar"><Sparkles size={15}/></div>}
              <div className="message-content">
                {message.role === 'user' ? <div className="user-bubble">{message.content}</div> :
                  <div className="markdown-body"><ReactMarkdown remarkPlugins={[remarkGfm]} components={{
                    pre({ children }) { return <pre className="code-block"><button className="code-copy" onClick={() => copyText(String((children as any)?.props?.children || ''))}><Copy size={13}/> Copiar</button>{children}</pre>; },
                    code({ children, className }) { return <code className={className}>{children}</code>; },
                    a({ children, href }) { return <a href={href} target="_blank" rel="noreferrer">{children}</a>; },
                  }}>{message.content || (busy && i === messages.length - 1 ? ' ' : '')}</ReactMarkdown>{busy && i === messages.length - 1 && !message.content && <span className="typing-cursor"/>}</div>}
                {message.role === 'assistant' && message.content && <div className="message-toolbar">
                  <button onClick={() => copyText(message.content)} title="Copiar"><Copy size={14}/></button>
                  {i === messages.length - 1 && !busy && <button onClick={() => sendMessage(messages.filter(m => m.role === 'user').at(-1)?.content || '')} title="Regenerar"><RefreshCw size={14}/></button>}
                </div>}
              </div>
            </article>)}
            <div ref={bottomRef}/>
          </div>}
        </div>

        <div className="composer-area">
          {notice && <div className="notice">{notice}</div>}
          {attachment && <div className="attachment-chip">{attachment}<button onClick={() => setAttachment('')}><X size={13}/></button></div>}
          <div className="composer">
            <input ref={fileRef} type="file" hidden onChange={e => setAttachment(e.target.files?.[0]?.name || '')}/>
            <button className="composer-tool" onClick={() => fileRef.current?.click()} title="Anexar arquivo"><Paperclip size={19}/></button>
            <textarea ref={textareaRef} value={draft} onChange={e => { setDraft(e.target.value); e.target.style.height = 'auto'; e.target.style.height = Math.min(e.target.scrollHeight, 180) + 'px'; }} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }} placeholder="Pergunte qualquer coisa..." rows={1}/>
            <button className={`send-button ${busy ? 'stop' : ''}`} onClick={busy ? stopGeneration : () => sendMessage()} disabled={!busy && !draft.trim()} aria-label={busy ? 'Parar geração' : 'Enviar mensagem'}>{busy ? <Square size={14} fill="currentColor"/> : <ArrowUp size={19}/>}</button>
          </div>
          <p className="disclaimer">O Tecxas API utiliza os provedores que você configurar. Custos e limites dependem de cada serviço.</p>
        </div>
      </section>

      {providerModal && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setProviderModal(false); }}>
        <div className="provider-modal">
          <div className="modal-header"><div><div className="modal-kicker"><Zap size={14}/> CONFIGURAÇÃO</div><h2>{editingId ? 'Editar provedor' : 'Conectar um provedor'}</h2><p>Use suas próprias credenciais para acessar modelos de IA.</p></div><button className="icon-button" onClick={() => setProviderModal(false)}><X size={19}/></button></div>
          <div className="form-fields">
            <label>Nome do provedor<input value={providerForm.name} onChange={e => setProviderForm(p => ({ ...p, name: e.target.value }))} placeholder="Ex.: OpenRouter, OpenAI, Meu servidor"/></label>
            <label>Base URL<input value={providerForm.baseUrl} onChange={e => setProviderForm(p => ({ ...p, baseUrl: e.target.value }))} placeholder="https://api.exemplo.com/v1"/></label>
            <label>API Key<div className="key-input"><input type={showKey ? 'text' : 'password'} value={providerForm.apiKey} onChange={e => setProviderForm(p => ({ ...p, apiKey: e.target.value }))} placeholder="Cole sua chave de API"/><button onClick={() => setShowKey(v => !v)}>{showKey ? 'Ocultar' : 'Mostrar'}</button></div></label>
            <label>Nome / ID do modelo<input value={providerForm.model} onChange={e => setProviderForm(p => ({ ...p, model: e.target.value }))} placeholder="Ex.: gpt-4o-mini"/></label>
          </div>
          <div className="provider-help"><KeyRound size={15}/><span>As credenciais ficam no armazenamento local deste navegador. Nunca compartilhe sua API Key.</span></div>
          {notice && <p className="form-error">{notice}</p>}
          <div className="modal-footer"><button className="cancel-button" onClick={() => setProviderModal(false)}>Cancelar</button><button className="save-button" onClick={saveProvider}><Check size={16}/> {editingId ? 'Salvar alterações' : 'Conectar provedor'}</button></div>
          {providers.length > 0 && <div className="configured-list"><div className="configured-title">Provedores configurados</div>{providers.map(p => <div className="configured-row" key={p.id}><span className="provider-dot"/><span>{p.name} <small>{p.model}</small></span><button onClick={() => removeProvider(p.id)} title="Remover"><Trash2 size={14}/></button></div>)}</div>}
        </div>
      </div>}
    </main>
  );
}
