'use client';

import { useEffect, useRef, useState } from 'react';
import { PanelLeft, ChevronDown, Check, Settings2, Download } from 'lucide-react';
import type { Provider } from '../lib/types';

type Props = {
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  providers: Provider[];
  activeProvider: Provider | undefined;
  onSelectProvider: (id: string) => void;
  onOpenSettings: () => void;
  onExportChat: () => void;
  canExport: boolean;
};

export default function TopBar(props: Props) {
  const [modelMenu, setModelMenu] = useState(false);
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    function onDocClick(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setModelMenu(false);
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
            <span>{props.activeProvider ? props.activeProvider.name : 'Tecxas API'}</span>
            <ChevronDown size={16} />
          </button>

          {modelMenu && (
            <div className="menu menu-top" style={{ width: 320 }} role="listbox" aria-label="Escolher modelo">
              {props.providers.length === 0 && (
                <p className="menu-empty">Nenhum provedor configurado ainda.</p>
              )}
              {props.providers.map((provider) => (
                <button
                  key={provider.id}
                  className="menu-item"
                  onClick={() => { props.onSelectProvider(provider.id); setModelMenu(false); }}
                >
                  <span className="mi-icon">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className="mi-logo-img" src="/logo-tecxas-api.jpg" alt="" />
                  </span>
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
        {props.canExport && (
          <button className="tb-icon-btn" onClick={props.onExportChat} title="Exportar conversa (.md)" aria-label="Exportar conversa">
            <Download size={17} />
          </button>
        )}
        <button className="avatar-btn" onClick={props.onOpenSettings} aria-label="Abrir configurações" title="Configurações">
          E
        </button>
      </div>
    </header>
  );
}
