'use client';

/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Plus, SlidersHorizontal, Mic, AudioLines, ArrowUp, Square, Paperclip,
  Image as ImageIcon, Globe, PenSquare, FileText, X,
} from 'lucide-react';
import type { Message } from '../lib/types';

type Props = {
  draft: string;
  onDraftChange: (value: string) => void;
  onSend: () => void;
  onStop: () => void;
  busy: boolean;
  attachment: string;
  onAttachmentChange: (name: string) => void;
  onToast: (message: string) => void;
  suggestions: Array<{ icon: ReactNode; title: string; prompt: string }>;
  showChips: boolean;
  autoFocus?: boolean;
};

export default function Composer(props: Props) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const recRef = useRef<any>(null);
  const [toolsMenu, setToolsMenu] = useState(false);
  const [listening, setListening] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [props.draft]);

  useEffect(() => {
    if (props.autoFocus) textareaRef.current?.focus();
  }, [props.autoFocus]);

  useEffect(() => {
    function onDocClick(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setToolsMenu(false);
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  function toggleListening() {
    if (listening) { recRef.current?.stop(); return; }
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      props.onToast('Entrada por voz não é suportada neste navegador.');
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'pt-BR';
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.onresult = (event: any) => {
      let transcript = '';
      for (const result of event.results) transcript += result[0].transcript;
      props.onDraftChange(transcript);
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    recRef.current = recognition;
    setListening(true);
    recognition.start();
  }

  return (
    <div className="composer-col" ref={rootRef}>
      <div className="composer">
        {props.attachment && (
          <div className="attach-chip">
            <FileText size={15} />
            <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {props.attachment}
            </span>
            <button onClick={() => props.onAttachmentChange('')} aria-label="Remover anexo">
              <X size={14} />
            </button>
          </div>
        )}
        <div className="composer-row">
          <input
            ref={fileRef}
            type="file"
            hidden
            onChange={(e) => {
              props.onAttachmentChange(e.target.files?.[0]?.name || '');
              e.target.value = '';
            }}
          />
          <button className="round-btn" title="Anexar arquivo" aria-label="Anexar arquivo" onClick={() => fileRef.current?.click()}>
            <Plus size={20} />
          </button>

          <textarea
            ref={textareaRef}
            className="composer-input"
            value={props.draft}
            placeholder="Pergunte qualquer coisa"
            rows={1}
            onChange={(e) => props.onDraftChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                props.onSend();
              }
            }}
          />

          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6 }}>
            <div className="pop-wrap">
              <button
                className="round-btn"
                title="Ferramentas"
                aria-label="Ferramentas"
                onClick={() => setToolsMenu((v) => !v)}
              >
                <SlidersHorizontal size={19} />
              </button>
              {toolsMenu && (
                <div className="menu menu-right" role="menu" aria-label="Ferramentas">
                  <button
                    className="menu-item"
                    onClick={() => { setToolsMenu(false); fileRef.current?.click(); }}
                  >
                    <Paperclip size={16} className="mi-icon" />
                    <span className="mi-main"><b>Fazer upload de um arquivo</b></span>
                  </button>
                  <button className="menu-item" onClick={() => setToolsMenu(false)}>
                    <Globe size={16} className="mi-icon" />
                    <span className="mi-main"><b>Pesquisar na web</b></span>
                    <span className="menu-badge">Em breve</span>
                  </button>
                  <button className="menu-item" onClick={() => setToolsMenu(false)}>
                    <ImageIcon size={16} className="mi-icon" />
                    <span className="mi-main"><b>Criar uma imagem</b></span>
                    <span className="menu-badge">Em breve</span>
                  </button>
                  <button className="menu-item" onClick={() => setToolsMenu(false)}>
                    <PenSquare size={16} className="mi-icon" />
                    <span className="mi-main"><b>Canvas</b></span>
                    <span className="menu-badge">Em breve</span>
                  </button>
                </div>
              )}
            </div>

            <button
              className={`round-btn ${listening ? 'listening' : ''}`}
              title="Ditado por voz"
              aria-label="Ditado por voz"
              onClick={toggleListening}
            >
              <Mic size={19} />
            </button>

            {props.draft.trim() || props.busy ? (
              <button
                className="send-btn"
                onClick={props.busy ? props.onStop : props.onSend}
                disabled={!props.busy && !props.draft.trim()}
                aria-label={props.busy ? 'Parar geração' : 'Enviar mensagem'}
                title={props.busy ? 'Parar geração' : 'Enviar'}
              >
                {props.busy ? <Square size={13} fill="currentColor" /> : <ArrowUp size={19} />}
              </button>
            ) : (
              <button
                className="round-btn"
                title="Modo voz"
                aria-label="Modo voz"
                onClick={toggleListening}
              >
                <AudioLines size={19} />
              </button>
            )}
          </div>
        </div>
      </div>

      {props.showChips && (
        <div className="chips">
          {props.suggestions.map((suggestion) => (
            <button
              key={suggestion.title}
              className="chip"
              onClick={() => {
                props.onDraftChange(suggestion.prompt);
                textareaRef.current?.focus();
              }}
            >
              {suggestion.icon}
              {suggestion.title}
            </button>
          ))}
        </div>
      )}

      <p className="disclaimer">O Open-Opus pode cometer erros. Verifique informações importantes.</p>
    </div>
  );
}
