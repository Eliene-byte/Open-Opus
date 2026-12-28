'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Image as ImageIcon, AlignLeft, BarChart3, AudioLines, Code,
} from 'lucide-react';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import ChatMessages from './components/ChatMessages';
import Composer from './components/Composer';
import SearchDialog from './components/SearchDialog';
import SettingsDialog from './components/SettingsDialog';
import type { Chat, Message, Provider, SettingsTab, ThemeMode } from './lib/types';

const suggestions = [
  { icon: <ImageIcon size={16} />, title: 'Criar uma imagem', prompt: 'Descreva uma cena memorável em detalhes como um prompt de imagem.' },
  { icon: <AlignLeft size={16} />, title: 'Resumir um texto', prompt: 'Resuma os pontos principais de um texto sobre produtividade.' },
  { icon: <BarChart3 size={16} />, title: 'Analisar dados', prompt: 'Quais passos seguir para analisar um conjunto de dados com clareza?' },
  { icon: <AudioLines size={16} />, title: 'Conversar por voz', prompt: 'Explique de forma simples como funciona o reconhecimento de voz.' },
  { icon: <Code size={16} />, title: 'Programar comigo', prompt: 'Explique como estruturar um projeto moderno em Next.js.' },
];

function makeId() {
  return Math.random().toString(36).slice(2, 10);
}

export default function Home() {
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

  const abortRef = useRef<AbortController | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  /* ---------------- carga e persistência local ---------------- */

  useEffect(() => {
    try {
      const savedProviders = JSON.parse(localStorage.getItem('tecxas.providers') || '[]') as Provider[];
      const savedChats = JSON.parse(localStorage.getItem('tecxas.chats') || '[]') as Chat[];
      setProviders(savedProviders);
      setChats(savedChats);
      if (savedProviders[0]) setActiveProviderId(savedProviders[0].id);
      if (savedChats[0]) setActiveChatId(savedChats[0].id);
    } catch {
      /* dados locais inválidos: seguir com estado vazio */
    }
    try {
      const savedTheme = (localStorage.getItem('op.theme') as ThemeMode) || 'system';
      setTheme(savedTheme);
    } catch {
      setTheme('system');
    }
    if (typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches) {
      setSidebarOpen(false);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('tecxas.providers', JSON.stringify(providers));
  }, [providers]);

  useEffect(() => {
    localStorage.setItem('tecxas.chats', JSON.stringify(chats));
  }, [chats]);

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

  /* ---------------- conversas ---------------- */

  function newChat() {
    setActiveChatId('');
    setDraft('');
    setAttachment('');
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

  /* ---------------- compartilhar / exportar ---------------- */

  function conversationToMarkdown(chat: Chat): string {
    const lines = [`# ${chat.title}`, ''];
    for (const message of chat.messages) {
      lines.push(message.role === 'user' ? '**Você:**' : '**Open-Opus:**');
      lines.push('', message.content, '');
    }
    return lines.join('\n');
  }

  function exportChat() {
    if (!currentChat) return;
    download(`open-opus-${currentChat.title.slice(0, 24).replace(/[^\w-]+/g, '-').toLowerCase() || 'conversa'}.md`, conversationToMarkdown(currentChat));
    toast('Conversa exportada.');
  }

  function copyConversation() {
    if (!currentChat) return;
    copyText(conversationToMarkdown(currentChat), 'Conversa copiada.');
  }

  function exportAll() {
    download('open-opus-dados.json', JSON.stringify({ chats, providers }, null, 2), 'application/json');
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
  }, []);

  const emptyChat = messages.length === 0;

  return (
    <main className="app">
      <Sidebar
        open={sidebarOpen}
        chats={sortedChats}
        activeChatId={activeChatId}
        onSelectChat={(id) => { setActiveChatId(id); if (window.matchMedia('(max-width: 768px)').matches) setSidebarOpen(false); }}
        onNewChat={newChat}
        onOpenSearch={() => setSearchOpen(true)}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        onRenameChat={renameChat}
        onDeleteChat={deleteChat}
        onOpenSettings={() => { setSettingsTab('provedores'); setSettingsOpen(true); }}
        onUpgradeClick={() => toast('Os planos pagos não fazem parte desta versão.')}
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
          onCopyChat={copyConversation}
          canShare={!!currentChat && messages.length > 0}
        />

        {emptyChat ? (
          <div className="hero">
            <div className="hero-inner">
              <h1 className="hero-title">Estou à sua disposição.</h1>
              <Composer
                draft={draft}
                onDraftChange={setDraft}
                onSend={sendMessage}
                onStop={stopGeneration}
                busy={busy}
                attachment={attachment}
                onAttachmentChange={setAttachment}
                onToast={toast}
                suggestions={suggestions}
                showChips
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
              suggestions={suggestions}
              showChips={false}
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
        onThemeChange={applyTheme}
        onSaveProvider={saveProvider}
        onRemoveProvider={removeProvider}
        onExportAll={exportAll}
        onDeleteAll={deleteAll}
        onClose={() => setSettingsOpen(false)}
      />

      {notice && <div className="toast" role="status">{notice}</div>}
    </main>
  );
}
