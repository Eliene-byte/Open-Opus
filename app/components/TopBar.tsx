'use client';

import { useEffect, useRef, useState } from 'react';
import { PanelLeft, ChevronDown, Check, Share, Copy, Download, Settings2 } from 'lucide-react';
import OpenAILogo from './OpenAILogo';
import type { Provider } from '../lib/types';

type Props = {
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  providers: Provider[];
  activeProvider: Provider | undefined;
  onSelectProvider: (id: string) => void;
  onOpenSettings: () => void;
  onExportChat: () => void;
  onCopyChat: () => void;
  canShare: boolean;
};

export default function TopBar(props: Props) {
  const [modelMenu, setModelMenu] = useState(false);
  const [shareMenu, setShareMenu] = useState(false);
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    function onDocClick(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setModelMenu(false);
        setShareMenu(false);
      }
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  return (
    <header className="topbar" ref={rootRef}>
      <div className="tb-left">
        {!props.sidebarOpen && (
          <button className="tb-icon-btn" onClick={props.onToggleSidebar} aria-label="Abrir menu" title="Abrir menu">
            <PanelLeft size={18} />
          </button>
        )}
        <div className="pop-wrap">
          <button
            className="model-btn"
            onClick={() => setModelMenu((v) => !v)}
            aria-haspopup="listbox"
            aria-expanded={modelMenu}
            title={props.activeProvider ? props.activeProvider.model : 'Escolher modelo'}
          >
            <span>{props.activeProvider ? props.activeProvider.name : 'Open-Opus'}</span>
            <ChevronDown size={16} />
          </button>

          {modelMenu && (
            <div className="menu menu-top" style={{ width: 320 }} role="listbox" aria-label="Escolher modelo">
              <div className="menu-head">Modelos</div>
              {props.providers.length === 0 && (
                <p className="menu-empty">Nenhum provedor configurado ainda.</p>
              )}
              {props.providers.map((provider) => (
                <button
                  key={provider.id}
                  className="menu-item"
                  onClick={() => { props.onSelectProvider(provider.id); setModelMenu(false); }}
                >
                  <span className="mi-icon"><OpenAILogo size={16} /></span>
                  <span className="mi-main">
                    <b>{provider.name}</b>
                    <small>{provider.model}</small>
                  </span>
                  {props.activeProvider?.id === provider.id && <Check size={16} className="menu-check" />}
                </button>
              ))}
              <button
                className="menu-foot"
                onClick={() => { setModelMenu(false); props.onOpenSettings(); }}
              >
                <Settings2 size={16} />
                Gerenciar provedores
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="tb-right">
        {props.canShare && (
          <div className="pop-wrap">
            <button
              className="share-btn"
              onClick={() => setShareMenu((v) => !v)}
              aria-haspopup="menu"
              aria-expanded={shareMenu}
            >
              <Share size={15} />
              <span>Compartilhar</span>
            </button>
            {shareMenu && (
              <div className="menu menu-right" role="menu" aria-label="Compartilhar conversa">
                <button className="menu-item" onClick={() => { setShareMenu(false); props.onExportChat(); }}>
                  <Download size={16} className="mi-icon" />
                  <span className="mi-main"><b>Exportar como Markdown</b></span>
                </button>
                <button className="menu-item" onClick={() => { setShareMenu(false); props.onCopyChat(); }}>
                  <Copy size={16} className="mi-icon" />
                  <span className="mi-main"><b>Copiar conversa</b></span>
                </button>
              </div>
            )}
          </div>
        )}
        <button className="avatar-btn" onClick={props.onOpenSettings} aria-label="Abrir configurações" title="Configurações">
          E
        </button>
      </div>
    </header>
  );
}
