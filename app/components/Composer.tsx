'use client';

import { useEffect, useRef, useState } from 'react';
import { Plus, AudioLines, ArrowUp, Square, FileText, X } from 'lucide-react';

type Props = {
  draft: string;
  onDraftChange: (value: string) => void;
  onSend: () => void;
  onStop: () => void;
  busy: boolean;
  attachment: string;
  onAttachmentChange: (name: string) => void;
  onToast: (message: string) => void;
  autoFocus?: boolean;
};

export default function Composer(props: Props) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const recRef = useRef<Record<string, unknown> | null>(null);
  const [listening, setListening] = useState(false);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [props.draft]);

  useEffect(() => {
    if (props.autoFocus) textareaRef.current?.focus();
  }, [props.autoFocus]);

  function toggleListening() {
    if (listening) {
      (recRef.current as { stop?: () => void } | null)?.stop?.();
      return;
    }
    const windowRef = window as unknown as {
      SpeechRecognition?: unknown;
      webkitSpeechRecognition?: unknown;
    };
    const SpeechRecognition = windowRef.SpeechRecognition ?? windowRef.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      props.onToast('Entrada por voz não é suportada neste navegador.');
      return;
    }
    const recognition = new (SpeechRecognition as new () => Record<string, unknown>)();
    recognition.lang = 'pt-BR';
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.onresult = (event: unknown) => {
      const results = (event as { results: ArrayLike<ArrayLike<{ transcript: string }>> }).results;
      let transcript = '';
      for (let i = 0; i < results.length; i++) transcript += results[i][0].transcript;
      props.onDraftChange(transcript);
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    recRef.current = recognition;
    setListening(true);
    (recognition as { start: () => void }).start();
  }

  return (
    <div className="composer-col">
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

          {props.busy ? (
            <button className="send-btn" onClick={props.onStop} aria-label="Parar geração" title="Parar geração">
              <Square size={13} fill="currentColor" />
            </button>
          ) : props.draft.trim() ? (
            <button className="send-btn" onClick={props.onSend} aria-label="Enviar mensagem" title="Enviar">
              <ArrowUp size={19} />
            </button>
          ) : (
            <button
              className={`round-btn ${listening ? 'listening' : ''}`}
              title="Modo voz"
              aria-label="Modo voz"
              onClick={toggleListening}
            >
              <AudioLines size={19} />
            </button>
          )}
        </div>
      </div>

      <p className="disclaimer">O Tecxas API pode cometer erros. Verifique informações importantes.</p>
    </div>
  );
}
