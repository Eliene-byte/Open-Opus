"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  PanelLeftClose, PanelLeftOpen, Plus, Settings2, Paperclip, ArrowUp, Square,
  Copy, RefreshCw, MoreHorizontal, X, Check, ChevronDown, Sparkles, Trash2,
  Pencil, KeyRound, MessageSquare, Zap, Search, Download, FolderPlus, Sun, Moon,
  Menu, SlidersHorizontal
} from "lucide-react";

type Provider = { id: string; name: string; baseUrl: string; apiKey: string; model: string };
type Message = { role: "user" | "assistant"; content: string };
type Chat = { id: string; title: string; messages: Message[]; updatedAt: number; folder?: string; tags?: string[] };
const suggestions = [
  { icon: "✦", title: "Escreva e crie", prompt: "Me ajude a criar uma ideia original e bem estruturada." },
  { icon: "⌘", title: "Programe comigo", prompt: "Explique como estruturar um projeto moderno em Next.js." },
  { icon: "↗", title: "Aprenda algo novo", prompt: "Ensine um conceito interessante de ciência de forma simples." },
  { icon: "▤", title: "Analise um texto", prompt: "Quais são os passos para analisar um texto criticamente?" },
];
const makeId = () => Math.random().toString(36).slice(2, 10);

export default function Home() {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [activeProvider, setActiveProvider] = useState("");
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChat, setActiveChat] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [providerModal, setProviderModal] = useState(false);
  const [dropdown, setDropdown] = useState(false);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [providerForm, setProviderForm] = useState({ name: "OpenRouter", baseUrl: "https://openrouter.ai/api/v1", apiKey: "", model: "openai/gpt-4o-mini" });
  const [showKey, setShowKey] = useState(false);
  const [notice, setNotice] = useState("");
  const [attachment, setAttachment] = useState("");
  const [search, setSearch] = useState("");
  const [folder, setFolder] = useState("Todas");
  const [folders, setFolders] = useState<string[]>(["Trabalho", "Estudos", "Pessoal"]);
  const [lightMode, setLightMode] = useState(false);
  const [editingMessage, setEditingMessage] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const abortRef = useRef<AbortController | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const p = JSON.parse(localStorage.getItem("tecxas.providers") || "[]") as Provider[];
      const c = JSON.parse(localStorage.getItem("tecxas.chats") || "[]") as Chat[];
      setProviders(p); setChats(c); setFolders(JSON.parse(localStorage.getItem("tecxas.folders") || '["Trabalho","Estudos","Pessoal"]'));
      setLightMode(localStorage.getItem("tecxas.theme") === "light");
      if (p[0]) setActiveProvider(p[0].id);
      if (c[0]) setActiveChat(c[0].id);
    } catch { /* dados locais inválidos */ }
  }, []);
  useEffect(() => { localStorage.setItem("tecxas.providers", JSON.stringify(providers)); }, [providers]);
  useEffect(() => { localStorage.setItem("tecxas.chats", JSON.stringify(chats)); }, [chats]);
  useEffect(() => { localStorage.setItem("tecxas.folders", JSON.stringify(folders)); }, [folders]);
  useEffect(() => { localStorage.setItem("tecxas.theme", lightMode ? "light" : "dark"); }, [lightMode]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [activeChat, chats, busy]);

  const currentChat = chats.find(c => c.id === activeChat);
  const currentProvider = providers.find(p => p.id === activeProvider);
  const messages = currentChat?.messages || [];
  const sortedChats = useMemo(() => [...chats].filter(c => {
    const matchesSearch = !search || c.title.toLowerCase().includes(search.toLowerCase()) || c.messages.some(m => m.content.toLowerCase().includes(search.toLowerCase()));
    return matchesSearch && (folder === "Todas" || (c.folder || "Sem pasta") === folder);
  }).sort((a, b) => b.updatedAt - a.updatedAt), [chats, search, folder]);

  function newChat() { setActiveChat(""); setDraft(""); setNotice(""); setEditingMessage(null); }
  function saveProvider() {
    if (!providerForm.name.trim() || !providerForm.baseUrl.trim() || !providerForm.apiKey.trim() || !providerForm.model.trim()) { setNotice("Preencha todos os campos para conectar o provedor."); return; }
    const id = editingId || makeId();
    const item = { ...providerForm, id, baseUrl: providerForm.baseUrl.trim().replace(/\/+$/, "") };
    setProviders(old => editingId ? old.map(p => p.id === id ? item : p) : [...old, item]);
    setActiveProvider(id); setEditingId(""); setProviderModal(false); setNotice("");
    setProviderForm({ name: "", baseUrl: "", apiKey: "", model: "" });
  }
  function editProvider(p: Provider) { setProviderForm({ name: p.name, baseUrl: p.baseUrl, apiKey: p.apiKey, model: p.model }); setEditingId(p.id); setProviderModal(true); setDropdown(false); }
  function removeProvider(id: string) { const next = providers.filter(p => p.id !== id); setProviders(next); if (activeProvider === id) setActiveProvider(next[0]?.id || ""); }
  function updateChat(id: string, patch: Partial<Chat>) { setChats(old => old.map(c => c.id === id ? { ...c, ...patch, updatedAt: Date.now() } : c)); }
  function copyText(value: string) { navigator.clipboard?.writeText(value); setNotice("Texto copiado."); window.setTimeout(() => setNotice(""), 1800); }
  function exportChat(chat: Chat) {
    const body = chat.messages.map(m => `## ${m.role === "user" ? "Você" : "Tecxas"}\n\n${m.content}`).join("\n\n---\n\n");
    const blob = new Blob([`# ${chat.title}\n\n${body}`], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = `${chat.title.replace(/[^a-z0-9-_]/gi, "-") || "conversa"}.md`; a.click(); URL.revokeObjectURL(url);
  }
  function renameChat(chat: Chat) { const name = window.prompt("Nome da conversa:", chat.title); if (name?.trim()) updateChat(chat.id, { title: name.trim() }); }
  function deleteChat(id: string) { setChats(old => old.filter(c => c.id !== id)); if (activeChat === id) newChat(); }
  function createFolder() { const name = window.prompt("Nome da nova pasta:"); if (name?.trim() && !folders.includes(name.trim())) setFolders(old => [...old, name.trim()]); }
  function moveChat(chat: Chat) { const choice = window.prompt(`Mover para qual pasta?\n${["Sem pasta", ...folders].join("\n")}`, chat.folder || "Sem pasta"); if (choice && (choice === "Sem pasta" || folders.includes(choice))) updateChat(chat.id, { folder: choice === "Sem pasta" ? undefined : choice }); }

  async function sendMessage(text = draft, override?: { baseMessages: Message[]; chatId: string }) {
    const prompt = text.trim();
    if (!prompt || busy) return;
    if (!currentProvider) { setProviderModal(true); setNotice("Adicione um provedor para começar."); return; }
    const chatId = override?.chatId || activeChat || makeId();
    const prior = override?.baseMessages ?? (currentChat?.messages || []);
    const nextMessages: Message[] = [...prior, { role: "user", content: prompt }, { role: "assistant", content: "" }];
    const title = chats.find(c => c.id === chatId)?.title || prompt.slice(0, 42) || "Nova conversa";
    setChats(old => old.some(c => c.id === chatId)
      ? old.map(c => c.id === chatId ? { ...c, messages: nextMessages, updatedAt: Date.now() } : c)
      : [{ id: chatId, title, messages: nextMessages, updatedAt: Date.now() }, ...old]);
    setActiveChat(chatId); setDraft(""); setAttachment(""); setBusy(true); setNotice("");
    const controller = new AbortController(); abortRef.current = controller;
    let answer = "";
    try {
      const response = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, signal: controller.signal,
        body: JSON.stringify({ baseUrl: currentProvider.baseUrl, apiKey: currentProvider.apiKey, model: currentProvider.model, messages: [...prior, { role: "user", content: prompt }] }) });
      if (!response.ok) { const data = await response.json().catch(() => ({})); throw new Error(data.error || `Erro HTTP ${response.status}`); }
      if (!response.body) throw new Error("O navegador não recebeu um fluxo de resposta.");
      const reader = response.body.getReader(); const decoder = new TextDecoder(); let buffer = "";
      while (true) {
        const { value, done } = await reader.read(); if (done) break;
        buffer += decoder.decode(value, { stream: true }); const lines = buffer.split("\n"); buffer = lines.pop() || "";
        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim(); if (!payload || payload === "[DONE]") continue;
          try { const json = JSON.parse(payload); answer += json.choices?.[0]?.delta?.content || "";
            setChats(old => old.map(c => c.id === chatId ? { ...c, messages: [...prior, { role: "user", content: prompt }, { role: "assistant", content: answer }], updatedAt: Date.now() } : c));
          } catch { /* ignora eventos SSE auxiliares */ }
        }
      }
      if (!answer) setChats(old => old.map(c => c.id === chatId ? { ...c, messages: [...prior, { role: "user", content: prompt }, { role: "assistant", content: "O provedor encerrou a conexão sem enviar texto." }] } : c));
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) setChats(old => old.map(c => c.id === chatId ? { ...c, messages: [...prior, { role: "user", content: prompt }, { role: "assistant", content: `Não foi possível concluir a solicitação.\n\n${error instanceof Error ? error.message : "Erro desconhecido"}` }] } : c));
    } finally { setBusy(false); abortRef.current = null; textareaRef.current?.focus(); }
  }
  function regenerate() {
    if (!currentChat || busy || messages.length < 2) return;
    const lastUser = [...messages].map((m, i) => ({ ...m, i })).reverse().find(m => m.role === "user");
    if (!lastUser) return;
    const base = messages.slice(0, lastUser.i);
    void sendMessage(lastUser.content, { baseMessages: base, chatId: currentChat.id });
  }
  function beginEdit(index: number, content: string) { setEditingMessage(index); setEditDraft(content); }
  function submitEdit() {
    if (editingMessage === null || !currentChat || busy) return;
    const base = messages.slice(0, editingMessage);
    const prompt = editDraft; setEditingMessage(null); setEditDraft("");
    void sendMessage(prompt, { baseMessages: base, chatId: currentChat.id });
  }
  function stopGeneration() { abortRef.current?.abort(); }

  return (
    <main className={`app-shell ${lightMode ? "light-theme" : ""}`}>
      {sidebarOpen && <aside className="sidebar">
        <div className="sidebar-top"><button className="brand-mark" onClick={newChat} aria-label="Nova conversa"><span className="brand-symbol">t</span></button><button className="icon-button subtle" onClick={() => setSidebarOpen(false)} aria-label="Recolher menu"><PanelLeftClose size={19}/></button></div>
        <button className="new-chat" onClick={newChat}><Plus size={17}/><span>Nova conversa</span><span className="shortcut">Ctrl K</span></button>
        <div className="history-search"><Search size={15}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar conversas"/></div>
        <div className="history-heading"><span>Biblioteca</span><button onClick={createFolder} title="Criar pasta"><FolderPlus size={15}/></button></div>
        <div className="folder-list">
          <button className={folder === "Todas" ? "folder-active" : ""} onClick={() => setFolder("Todas")}><MessageSquare size={14}/> Todas as conversas <span>{chats.length}</span></button>
          {folders.map(f => <button key={f} className={folder === f ? "folder-active" : ""} onClick={() => setFolder(f)}><span className="folder-dot"/> {f}<span>{chats.filter(c => c.folder === f).length}</span></button>)}
        </div>
        <div className="history-label">Recentes</div>
        <div className="chat-list">
          {sortedChats.map(chat => <div className={`chat-row ${activeChat === chat.id ? "selected" : ""}`} key={chat.id}>
            <button className="chat-title" onClick={() => setActiveChat(chat.id)}><MessageSquare size={15}/><span>{chat.title}</span></button>
            <div className="chat-actions"><button className="mini-action" title="Renomear" onClick={() => renameChat(chat)}><Pencil size={13}/></button><button className="mini-action" title="Organizar" onClick={() => moveChat(chat)}><FolderPlus size={13}/></button><button className="mini-action" title="Exportar Markdown" onClick={() => exportChat(chat)}><Download size={13}/></button><button className="mini-action" title="Excluir" onClick={() => deleteChat(chat.id)}><Trash2 size={13}/></button></div>
          </div>)}
          {sortedChats.length === 0 && <p className="empty-history">Nenhuma conversa encontrada.</p>}
        </div>
        <div className="sidebar-bottom">
          <button className="settings-link" onClick={() => { setEditingId(""); setProviderForm({ name: "", baseUrl: "", apiKey: "", model: "" }); setProviderModal(true); }}><Settings2 size={17}/><span>Provedores e modelos</span></button>
          <button className="settings-link" onClick={() => setLightMode(v => !v)}>{lightMode ? <Moon size={17}/> : <Sun size={17}/>}<span>{lightMode ? "Tema escuro" : "Tema claro"}</span></button>
          <div className="sidebar-brand"><div className="avatar">T</div><div><strong>Tecxas API</strong><small>Workspace pessoal</small></div><MoreHorizontal size={18}/></div>
        </div>
      </aside>}
      <section className="main-panel">
        <header className="topbar">
          <div className="topbar-left">
            {!sidebarOpen && <button className="icon-button" onClick={() => setSidebarOpen(true)} aria-label="Abrir menu"><PanelLeftOpen size={19}/></button>}
            <div className="model-picker-wrap"><button className="model-picker" onClick={() => setDropdown(v => !v)}><span className="model-name">{currentProvider ? currentProvider.name : "Tecxas API"}</span><span className="model-sub">{currentProvider?.model || "Escolha um modelo"}</span><ChevronDown size={15}/></button>
              {dropdown && <div className="model-menu"><div className="menu-heading">Seus modelos</div>
                {providers.map(p => <div className="provider-option" key={p.id}><button onClick={() => { setActiveProvider(p.id); setDropdown(false); }}><span className="provider-dot"/><span><b>{p.name}</b><small>{p.model}</small></span>{activeProvider === p.id && <Check size={15}/>}</button><button className="option-edit" title="Editar provedor" onClick={() => editProvider(p)}><Settings2 size={14}/></button></div>)}
                <button className="add-provider-option" onClick={() => { setEditingId(""); setProviderForm({ name: "", baseUrl: "", apiKey: "", model: "" }); setProviderModal(true); setDropdown(false); }}><Plus size={15}/> Adicionar provedor</button>
              </div>}
            </div>
          </div>
          <div className="topbar-right"><span className="secure-label"><span/> Chaves neste navegador</span><button className="topbar-icon" title="Preferências" onClick={() => setProviderModal(true)}><SlidersHorizontal size={16}/></button></div>
        </header>
        <div className="conversation-scroll">
          {messages.length === 0 ? <div className="welcome"><div className="welcome-icon"><Sparkles size={24}/></div><h1>O que vamos criar hoje?</h1><p>Uma conversa. Vários modelos. Seu controle.</p>
            <div className="suggestion-grid">{suggestions.map(s => <button key={s.title} className="suggestion" onClick={() => sendMessage(s.prompt)}><span className="suggestion-icon">{s.icon}</span><strong>{s.title}</strong><small>{s.prompt}</small></button>)}</div>
            {providers.length === 0 && <button className="connect-cta" onClick={() => setProviderModal(true)}><KeyRound size={16}/> Conectar meu primeiro provedor</button>}
          </div> : <div className="messages-wrap">
            {messages.map((message, i) => <article className={`message ${message.role}`} key={i}>
              {message.role === "assistant" && <div className="assistant-avatar"><Sparkles size={15}/></div>}
              <div className="message-content">
                {editingMessage === i ? <div className="edit-message"><textarea value={editDraft} onChange={e => setEditDraft(e.target.value)}/><div><button onClick={() => setEditingMessage(null)}>Cancelar</button><button onClick={submitEdit}><Check size={14}/> Enviar edição</button></div></div> :
                  message.role === "user" ? <div className="user-bubble">{message.content}</div> :
                  <div className="markdown-body"><ReactMarkdown remarkPlugins={[remarkGfm]} components={{
                    pre({ children }) { return <pre className="code-block"><button className="code-copy" onClick={() => copyText(String((children as any)?.props?.children || ""))}><Copy size={13}/> Copiar</button>{children}</pre>; },
                    code({ children, className }) { return <code className={className}>{children}</code>; },
                    a({ children, href }) { return <a href={href} target="_blank" rel="noreferrer">{children}</a>; },
                  }}>{message.content}</ReactMarkdown>{busy && i === messages.length - 1 && !message.content && <span className="typing-cursor"/>}</div>}
                {message.role === "user" && editingMessage !== i && !busy && <div className="message-toolbar"><button onClick={() => beginEdit(i, message.content)} title="Editar mensagem"><Pencil size={14}/></button></div>}
                {message.role === "assistant" && message.content && <div className="message-toolbar"><button onClick={() => copyText(message.content)} title="Copiar"><Copy size={14}/></button>{i === messages.length - 1 && !busy && <button onClick={regenerate} title="Regenerar resposta"><RefreshCw size={14}/></button>}</div>}
              </div>
            </article>)}<div ref={bottomRef}/>
          </div>}
        </div>
        <div className="composer-area">
          {notice && <div className="notice">{notice}</div>}
          {attachment && <div className="attachment-chip">{attachment}<button onClick={() => setAttachment("")}><X size={13}/></button></div>}
          <div className="composer"><input ref={fileRef} type="file" hidden onChange={e => setAttachment(e.target.files?.[0]?.name || "")}/><button className="composer-tool" onClick={() => fileRef.current?.click()} title="Anexar arquivo"><Paperclip size={19}/></button>
            <textarea ref={textareaRef} value={draft} onChange={e => { setDraft(e.target.value); e.target.style.height = "auto"; e.target.style.height = Math.min(e.target.scrollHeight, 180) + "px"; }} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void sendMessage(); } }} placeholder="Pergunte qualquer coisa..." rows={1}/>
            <button className={`send-button ${busy ? "stop" : ""}`} onClick={busy ? stopGeneration : () => void sendMessage()} disabled={!busy && !draft.trim()} aria-label={busy ? "Parar geração" : "Enviar mensagem"}>{busy ? <Square size={14} fill="currentColor"/> : <ArrowUp size={19}/>}</button>
          </div><p className="disclaimer">O Tecxas API utiliza os provedores que você configurar. Custos e limites dependem de cada serviço.</p>
        </div>
      </section>
      {providerModal && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setProviderModal(false); }}><div className="provider-modal">
        <div className="modal-header"><div><div className="modal-kicker"><Zap size={14}/> CONFIGURAÇÃO</div><h2>{editingId ? "Editar provedor" : "Conectar um provedor"}</h2><p>Use suas próprias credenciais para acessar modelos de IA.</p></div><button className="icon-button" onClick={() => setProviderModal(false)}><X size={19}/></button></div>
        <div className="form-fields"><label>Nome do provedor<input value={providerForm.name} onChange={e => setProviderForm(p => ({ ...p, name: e.target.value }))} placeholder="Ex.: OpenRouter, OpenAI, Meu servidor"/></label><label>Base URL<input value={providerForm.baseUrl} onChange={e => setProviderForm(p => ({ ...p, baseUrl: e.target.value }))} placeholder="https://api.exemplo.com/v1"/></label><label>API Key<div className="key-input"><input type={showKey ? "text" : "password"} value={providerForm.apiKey} onChange={e => setProviderForm(p => ({ ...p, apiKey: e.target.value }))} placeholder="Cole sua chave de API"/><button onClick={() => setShowKey(v => !v)}>{showKey ? "Ocultar" : "Mostrar"}</button></div></label><label>Nome / ID do modelo<input value={providerForm.model} onChange={e => setProviderForm(p => ({ ...p, model: e.target.value }))} placeholder="Ex.: gpt-4o-mini"/></label></div>
        <div className="provider-help"><KeyRound size={15}/><span>As credenciais ficam no armazenamento local deste navegador. Nunca compartilhe sua API Key.</span></div>
        {notice && <p className="form-error">{notice}</p>}<div className="modal-footer"><button className="cancel-button" onClick={() => setProviderModal(false)}>Cancelar</button><button className="save-button" onClick={saveProvider}><Check size={16}/> {editingId ? "Salvar alterações" : "Conectar provedor"}</button></div>
        {providers.length > 0 && <div className="configured-list"><div className="configured-title">Provedores configurados</div>{providers.map(p => <div className="configured-row" key={p.id}><span className="provider-dot"/><span>{p.name} <small>{p.model}</small></span><button onClick={() => removeProvider(p.id)} title="Remover"><Trash2 size={14}/></button></div>)}</div>}
      </div></div>}
    </main>
  );
}
