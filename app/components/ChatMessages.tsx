'use client';

/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Copy, Pencil, ThumbsUp, ThumbsDown, Volume2, RefreshCw, Check,
} from 'lucide-react';
import type { Message } from '../lib/types';

type Props = {
  messages: Message[];
  busy: boolean;
  onCopy: (text: string, label?: string) => void;
  onSpeak: (text: string, index: number) => void;
  speakingIndex: number | null;
  onResendFrom: (userIndex: number, newText: string) => void;
};

function textOf(node: any): string {
  if (node == null || typeof node === 'boolean' || typeof node === 'undefined') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (typeof node === 'object' && 'props' in node) return textOf(node.props?.children);
  return '';
}

export default function ChatMessages(props: Props) {
  const { messages, busy } = props;
  const [editingIndex, setEditingIndex] = useState(-1);
  const [editText, setEditText] = useState('');
  const [feedback, setFeedback] = useState<Record<number, 'up' | 'down'>>({});

  useEffect(() => { setEditingIndex(-1); }, [messages.length]);

  const lastAssistantIndex = (() => {
    for (let i = messages.length - 1; i >= 0; i--) if (messages[i].role === 'assistant') return i;
    return -1;
  })();

  return (
    <div className="msg-col">
      {messages.map((message, i) => {
        const isLast = i === messages.length - 1;
        const thinking = message.role === 'assistant' && !message.content && busy && isLast;

        if (message.role === 'user') {
          if (editingIndex === i) {
            return (
              <div className="msg user" key={i}>
                <div className="edit-box">
                  <textarea
                    value={editText}
                    rows={Math.min(10, Math.max(2, editText.split('\n').length))}
                    onChange={(e) => setEditText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                        e.preventDefault();
                        setEditingIndex(-1);
                        props.onResendFrom(i, editText);
                      }
                      if (e.key === 'Escape') setEditingIndex(-1);
                    }}
                    autoFocus
                  />
                  <div className="edit-actions">
                    <button className="btn btn-ghost" onClick={() => setEditingIndex(-1)}>Cancelar</button>
                    <button
                      className="btn btn-primary"
                      disabled={!editText.trim()}
                      onClick={() => { setEditingIndex(-1); props.onResendFrom(i, editText); }}
                    >
                      Enviar
                    </button>
                  </div>
                </div>
              </div>
            );
          }
          return (
            <div className="msg user" key={i}>
              <div className="bubble">{message.content}</div>
              {!busy && (
                <div className="msg-actions">
                  <button className="action-btn" title="Copiar" aria-label="Copiar mensagem" onClick={() => props.onCopy(message.content, 'Mensagem copiada.')}>
                    <Copy size={15} />
                  </button>
                  <button className="action-btn" title="Editar mensagem" aria-label="Editar mensagem" onClick={() => { setEditingIndex(i); setEditText(message.content); }}>
                    <Pencil size={15} />
                  </button>
                </div>
              )}
            </div>
          );
        }

        return (
          <div className="msg" key={i}>
            {thinking ? (
              <div className="thinking-dot" aria-label="Gerando resposta" />
            ) : (
              <>
                <div className="md assistant-body">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      pre({ children }) {
                        const codeEl: any = Array.isArray(children) ? children[0] : children;
                        const className: string = codeEl?.props?.className || '';
                        const lang = /language-([\w-]+)/.exec(className)?.[1] ?? '';
                        const raw = textOf(codeEl?.props?.children);
                        return (
                          <div className="codeblock">
                            <div className="codeblock-head">
                              <span>{lang || 'código'}</span>
                              <button className="codeblock-copy" onClick={() => props.onCopy(raw, 'Código copiado.')}>
                                <Check size={14} />
                                Copiar
                              </button>
                            </div>
                            <pre>{children}</pre>
                          </div>
                        );
                      },
                      a({ children, href }) {
                        return <a href={href} target="_blank" rel="noreferrer">{children}</a>;
                      },
                    }}
                  >
                    {message.content}
                  </ReactMarkdown>
                </div>
                {message.content && (
                  <div className="msg-actions visible">
                    <button className="action-btn" title="Copiar resposta" aria-label="Copiar resposta" onClick={() => props.onCopy(message.content, 'Resposta copiada.')}>
                      <Copy size={15} />
                    </button>
                    <button
                      className={`action-btn ${feedback[i] === 'up' ? 'on' : ''}`}
                      title="Boa resposta"
                      aria-label="Boa resposta"
                      onClick={() => setFeedback((f) => ({ ...f, [i]: f[i] === 'up' ? undefined : 'up' } as any))}
                    >
                      <ThumbsUp size={15} />
                    </button>
                    <button
                      className={`action-btn ${feedback[i] === 'down' ? 'on' : ''}`}
                      title="Resposta ruim"
                      aria-label="Resposta ruim"
                      onClick={() => setFeedback((f) => ({ ...f, [i]: f[i] === 'down' ? undefined : 'down' } as any))}
                    >
                      <ThumbsDown size={15} />
                    </button>
                    <button
                      className={`action-btn ${props.speakingIndex === i ? 'on' : ''}`}
                      title="Ler em voz alta"
                      aria-label="Ler em voz alta"
                      onClick={() => props.onSpeak(message.content, i)}
                    >
                      <Volume2 size={15} />
                    </button>
                    {i === lastAssistantIndex && !busy && (
                      <button
                        className="action-btn"
                        title="Regenerar"
                        aria-label="Regenerar resposta"
                        onClick={() => {
                          for (let j = i - 1; j >= 0; j--) {
                            if (messages[j].role === 'user') { props.onResendFrom(j, messages[j].content); return; }
                          }
                        }}
                      >
                        <RefreshCw size={15} />
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
