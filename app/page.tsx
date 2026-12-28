'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import ChatMessages from './components/ChatMessages';
import Composer from './components/Composer';
import SearchDialog from './components/SearchDialog';
import SettingsDialog from './components/SettingsDialog';
import WelcomeGate from './components/WelcomeGate';
import TypingText from './components/TypingText';
import { b64urlDecode, clearAccount, readAccount, saveAccount, type Account } from './lib/auth';
import type { Chat, Message, Provider, SettingsTab, ThemeMode } from './lib/types';

/* Saudações variadas, no estilo do ChatGPT — uma diferente a cada visita/nova conversa */
const greetings = [
  'Em que posso ajudar?',
  'O que está em sua mente?',
  'Por onde começamos hoje?',
  'Pronto quando você estiver.',
  'O que vamos criar agora?',
  'Está com pressa? Vamos ao ponto.',
  'Qual ideia vamos explorar?',
  'Em que está pensando?',
];

/* Limites do modo convidado */
const MAX_GUEST_CHATS = 5;

function randomGreeting(current = ''): string {
  const options = greetings.filter((g) => g !== current);
  return options[Math.floor(Math.random() * options.length)];
}

function makeId() {
  return Math.random().toString(36).slice(2, 10);
}

type AuthState = 'loading' | 'gate' | 'ready';

export default function Home() {
  const [authState, setAuthState] = useState<AuthState>('loading');
  const [account, setAccount] = useState<Account | null>(null);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [activeProviderId, setActiveProviderId] = useState('');
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChatId, setActiveChatId] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('geral');
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [attachment, setAttachment] = useState('');
  const [notice, setNotice] = useState('');
  const [theme, setTheme] = useState<ThemeMode>('system');
  const [speakingIndex, setSpeakingIndex] = useState<number | null>(null);
  const [greeting, setGreeting] = useState('');
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  /* ---------------- carga inicial: conta, dados e tema ---------------- */

  useEffect(() => {
    function toastInicial(message: string) {
      setNotice(message);
      noticeTimer.current = setTimeout(() => setNotice(''), 3500);
    }

    try {
      const params = new URLSearchParams(window.location.search);
      const auth = params.get('auth');
      let acc: Account | null = null;

      if (auth) {
        const userB64 = params.get('user');
        if (auth === 'discord' && userB64) {
          try {
            const profile = JSON.parse(b64urlDecode(userB64)) as { id: string; n: string; a: string };
            acc = { kind: 'discord', id: profile.id, name: profile.n, avatar: profile.a };
            saveAccount(acc);
          } catch {
            acc = null;
          }
        }
        window.history.replaceState(null, '', window.location.pathname);
        if (!acc) toastInicial('Não foi possível entrar com o Discord. Verifique a configuração do servidor e tente novamente.');
      }

      if (!acc) acc = readAccount();

      const savedTheme = (localStorage.getItem('op.theme') as ThemeMode) || 'system';
      setTheme(savedTheme);

      if (!acc) {
        setGreeting(randomGreeting());
        setAuthState('gate');
        return;
      }

      setAccount(acc);
      setGreeting(randomGreeting());

      /* Somente contas conectadas têm histórico persistido */
      if (acc.kind === 'discord') {
        const savedProviders = JSON.parse(localStorage.getItem('tecxas.providers') || '[]') as Provider[];
        const savedChats = JSON.parse(localStorage.getItem('tecxas.chats') || '[]') as Chat[];
        setProviders(savedProviders);
        setChats(savedChats);
        if (savedProviders[0]) setActiveProviderId(savedProviders[0].id);
        if (savedChats[0]) setActiveChatId(savedChats[0].id);
      }

      if (typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches) {
        setSidebarOpen(false);
      }
      setAuthState('ready');
    } catch {
      setAuthState('gate');
    }
  }, []);

  /* ---------------- persistência (somente conta Discord) ---------------- */

  useEffect(() => {
    if (account?.kind !== 'discord') return;
    localStorage.setItem('tecxas.providers', JSON.stringify(providers));
  }, [providers, account]);

  useEffect(() => {
    if (account?.kind !== 'discord') return;
    localStorage.setItem('tecxas.chats', JSON.stringify(chats));
  }, [chats, account]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeChatId, chats, busy]);

  /* ---------------- dados derivados ---------------- */

  const currentChat = chats.find((c) => c.id === activeChatId);
  const currentProvider = providers.find((p) => p.id === activeProviderId);
  const messages = currentChat?.messages || [];
  const sortedChats = useMemo(() => [...chats].sort((a, b) => b.updatedAt - a.updatedAt), [chats]);

  /* ---------------- utilidades ---------------- */

  function toast(message: string) {
    setNotice(message);
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(''), 2200);
  }

  function copyText(text: string, label = 'Copiado.') {
    navigator.clipboard?.writeText(text);
    toast(label);
  }

  function applyTheme(mode: ThemeMode) {
    setTheme(mode);
    try {
      localStorage.setItem('op.theme', mode);
      const dark = mode === 'dark' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      document.documentElement.dataset.theme = dark ? 'dark' : 'light';
      document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    } catch {
      /* localStorage indisponível */
    }
  }

  function download(name: string, content: string, type = 'text/markdown') {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = name;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function toggleSpeak(text: string, index: number) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      toast('Seu navegador não suporta leitura em voz alta.');
      return;
    }
    if (speakingIndex === index) {
      window.speechSynthesis.cancel();
      setSpeakingIndex(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'pt-BR';
    utterance.onend = () => setSpeakingIndex(null);
    utterance.onerror = () => setSpeakingIndex(null);
    setSpeakingIndex(index);
    window.speechSynthesis.speak(utterance);
  }

  /* ---------------- entrada e conta ---------------- */

  function enterAsGuest() {
    const guest: Account = { kind: 'guest' };
    saveAccount(guest);
    setAccount(guest);
    setGreeting(randomGreeting());
    setBannerDismissed(false);
    setAuthState('ready');
  }

  function logout() {
    clearAccount();
    setAccount(null);
    setChats([]);
    setProviders([]);
    setActiveChatId('');
    setActiveProviderId('');
    setDraft('');
    setAttachment('');
    setAuthState('gate');
  }

  /* ---------------- conversas ---------------- */

  function newChat() {
    setActiveChatId('');
    setDraft('');
    setAttachment('');
    setGreeting(randomGreeting());
  }

  function renameChat(id: string, title: string) {
    setChats((old) => old.map((c) => (c.id === id ? { ...c, title } : c)));
  }

  function deleteChat(id: string) {
    setChats((old) => old.filter((c) => c.id !== id));
    if (activeChatId === id) newChat();
  }

  function chatTitleFor(base: Message[]): string {
    const first = base.find((m) => m.role === 'user')?.content || 'Nova conversa';
    return first.slice(0, 42) || 'Nova conversa';
  }

  async function runCompletion(chatId: string, base: Message[]) {
    if (!currentProvider) {
      setSettingsTab('provedores');
      setSettingsOpen(true);
      toast('Adicione um provedor para começar.');
      return;
    }
    const placeholder: Message[] = [...base, { role: 'assistant', content: '' }];
    setChats((old) => {
      const exists = old.some((c) => c.id === chatId);
      if (!exists) {
        return [{ id: chatId, title: chatTitleFor(base), messages: placeholder, updatedAt: Date.now() }, ...old];
      }
      return old.map((c) => (c.id === chatId ? { ...c, messages: placeholder, updatedAt: Date.now() } : c));
    });
    setActiveChatId(chatId);
    setDraft('');
    setAttachment('');
    setBusy(true);

    const controller = new AbortController();
    abortRef.current = controller;
    let answer = '';

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          baseUrl: currentProvider.baseUrl,
          apiKey: currentProvider.apiKey,
          model: currentProvider.model,
          messages: base,
        }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error((data as { error?: string }).error || `Erro HTTP ${response.status}`);
      }
      if (!response.body) throw new Error('O navegador não recebeu um fluxo de resposta.');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          if (!line.startsWith('data:')) continue;
          const payload = line.slice(5).trim();
          if (payload === '[DONE]') continue;
          try {
            const json = JSON.parse(payload);
            answer += (json as { choices?: Array<{ delta?: { content?: string } }> }).choices?.[0]?.delta?.content || '';
            setChats((old) => old.map((c) => (
              c.id === chatId
                ? { ...c, messages: [...base, { role: 'assistant', content: answer }] }
                : c
            )));
          } catch {
            /* linhas SSE não-JSON são ignoradas */
          }
        }
      }
      if (!answer) answer = 'O provedor encerrou a conexão sem enviar texto.';
      setChats((old) => old.map((c) => (
        c.id === chatId ? { ...c, messages: [...base, { role: 'assistant', content: answer }] } : c
      )));
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        setChats((old) => old.map((c) => (
          c.id === chatId
            ? { ...c, messages: [...base, { role: 'assistant', content: answer || '_Geração interrompida._' }] }
            : c
        )));
      } else {
        const detail = error instanceof Error ? error.message : 'Erro desconhecido';
        setChats((old) => old.map((c) => (
          c.id === chatId
            ? { ...c, messages: [...base, { role: 'assistant', content: `Não foi possível concluir a solicitação.\n\n${detail}` }] }
            : c
        )));
      }
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  }

  function sendMessage() {
    const prompt = draft.trim();
    if (!prompt || busy) return;
    if (!activeChatId && account?.kind === 'guest' && chats.length >= MAX_GUEST_CHATS) {
      toast(`Sem conta você pode ter até ${MAX_GUEST_CHATS} conversas por visita. Entre com o Discord para salvar e criar mais.`);
      return;
    }
    const chatId = activeChatId || makeId();
    const prior = currentChat?.messages || [];
    runCompletion(chatId, [...prior, { role: 'user', content: prompt }]);
  }

  function resendFrom(userIndex: number, newText: string) {
    if (!currentChat || busy) return;
    const base = [...currentChat.messages.slice(0, userIndex), { role: 'user' as const, content: newText }];
    runCompletion(currentChat.id, base);
  }

  function stopGeneration() {
    abortRef.current?.abort();
  }

  /* ---------------- exportação (disponível a todos) ---------------- */

  function conversationToMarkdown(chat: Chat): string {
    const lines = [`# ${chat.title}`, ''];
    for (const message of chat.messages) {
      lines.push(message.role === 'user' ? '**Você:**' : '**Tecxas API:**');
      lines.push('', message.content, '');
    }
    return lines.join('\n');
  }

  function exportChat() {
    if (!currentChat) return;
    const safeName = currentChat.title.slice(0, 24).replace(/[^\w-]+/g, '-').toLowerCase() || 'conversa';
    download(`tecxas-api-${safeName}.md`, conversationToMarkdown(currentChat));
    toast('Conversa exportada.');
  }

  function exportAll() {
    download('tecxas-api-dados.json', JSON.stringify({ chats, providers }, null, 2), 'application/json');
    toast('Dados exportados.');
  }

  function deleteAll() {
    if (!window.confirm('Excluir todas as conversas? Esta ação não pode ser desfeita.')) return;
    setChats([]);
    newChat();
    toast('Todas as conversas foram excluídas.');
  }

  /* ---------------- provedores ---------------- */

  function saveProvider(form: { name: string; baseUrl: string; apiKey: string; model: string }, editingId: string): boolean {
    if (!form.name.trim() || !form.baseUrl.trim() || !form.apiKey.trim() || !form.model.trim()) return false;
    const id = editingId || makeId();
    const item: Provider = { ...form, id, baseUrl: form.baseUrl.trim().replace(/\/+$/, '') };
    setProviders((old) => (editingId ? old.map((p) => (p.id === id ? item : p)) : [...old, item]));
    setActiveProviderId(id);
    return true;
  }

  function removeProvider(id: string) {
    setProviders((old) => {
      const next = old.filter((p) => p.id !== id);
      if (activeProviderId === id) setActiveProviderId(next[0]?.id || '');
      return next;
    });
  }

  /* ---------------- atalhos de teclado ---------------- */

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const meta = event.ctrlKey || event.metaKey;
      if (authState !== 'ready') return;
      if (meta && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen((v) => !v);
      }
      if (meta && event.shiftKey && event.key.toLowerCase() === 'o') {
        event.preventDefault();
        newChat();
      }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  /* ---------------- tela de entrada (gate) ---------------- */

  if (authState === 'gate') return <WelcomeGate onGuest={enterAsGuest} />;
  if (authState !== 'ready') return <main className="gate" />;

  const emptyChat = messages.length === 0;
  const isGuest = account?.kind === 'guest';

  return (
    <main className="app">
      <Sidebar
        open={sidebarOpen}
        chats={sortedChats}
        account={account}
        activeChatId={activeChatId}
        onSelectChat={(id) => { setActiveChatId(id); if (window.matchMedia('(max-width: 768px)').matches) setSidebarOpen(false); }}
        onNewChat={newChat}
        onOpenSearch={() => setSearchOpen(true)}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        onRenameChat={renameChat}
        onDeleteChat={deleteChat}
        onOpenSettings={() => { setSettingsTab('geral'); setSettingsOpen(true); }}
      />

      <section className="main-panel">
        <TopBar
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen((v) => !v)}
          providers={providers}
          activeProvider={currentProvider}
          onSelectProvider={setActiveProviderId}
          onOpenSettings={() => { setSettingsTab('provedores'); setSettingsOpen(true); }}
          onExportChat={exportChat}
          canExport={messages.length > 0}
        />

        {isGuest && !bannerDismissed && (
          <div className="guest-banner">
            <span>
              Sem conta: as conversas não ficam salvas — exporte-as para guardar.{' '}
              <a href="/api/auth/discord">Entrar com Discord</a>
            </span>
            <button onClick={() => setBannerDismissed(true)} aria-label="Dispensar aviso">
              <X size={14} />
            </button>
          </div>
        )}

        {emptyChat ? (
          <div className="hero">
            <div className="hero-inner">
              <h1 className="hero-title">{greeting && <TypingText key={greeting} text={greeting} startDelay={250} />}</h1>
              <Composer
                draft={draft}
                onDraftChange={setDraft}
                onSend={sendMessage}
                onStop={stopGeneration}
                busy={busy}
                attachment={attachment}
                onAttachmentChange={setAttachment}
                onToast={toast}
                autoFocus
              />
            </div>
          </div>
        ) : (
          <>
            <div className="chat-scroll">
              <ChatMessages
                messages={messages}
                busy={busy}
                onCopy={copyText}
                onSpeak={toggleSpeak}
                speakingIndex={speakingIndex}
                onResendFrom={resendFrom}
              />
              <div ref={bottomRef} />
            </div>
            <Composer
              draft={draft}
              onDraftChange={setDraft}
              onSend={sendMessage}
              onStop={stopGeneration}
              busy={busy}
              attachment={attachment}
              onAttachmentChange={setAttachment}
              onToast={toast}
            />
          </>
        )}
      </section>

      <SearchDialog
        open={searchOpen}
        chats={sortedChats}
        onSelect={(id) => setActiveChatId(id)}
        onClose={() => setSearchOpen(false)}
      />

      <SettingsDialog
        open={settingsOpen}
        initialTab={settingsTab}
        providers={providers}
        theme={theme}
        account={account}
        onThemeChange={applyTheme}
        onSaveProvider={saveProvider}
        onRemoveProvider={removeProvider}
        onExportAll={exportAll}
        onDeleteAll={deleteAll}
        onLogout={logout}
        onClose={() => setSettingsOpen(false)}
      />

      {notice && <div className="toast" role="status">{notice}</div>}
    </main>
  );
}
