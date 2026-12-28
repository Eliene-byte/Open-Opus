'use client';

import TypingText from './TypingText';
import DiscordLogo from './DiscordLogo';

type Props = {
  onGuest: () => void;
};

export default function WelcomeGate({ onGuest }: Props) {
  return (
    <main className="gate">
      <div className="gate-inner">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="gate-logo-img" src="/logo-tecxas-api.jpg" alt="Tecxas API" />
        <h1 className="gate-title">
          <TypingText text="Sua IA. Seus provedores. Seu controle." startDelay={500} />
        </h1>
        <p className="gate-sub">Converse com os modelos que você conectar — no estilo do ChatGPT.</p>

        <div className="gate-actions">
          <a className="gate-discord" href="/api/auth/discord">
            <DiscordLogo size={21} />
            Entrar com Discord
          </a>
          <button className="gate-guest" onClick={onGuest}>
            Continuar sem conta
          </button>
        </div>

        <p className="gate-note">
          Sem conta você pode conversar e <strong>exportar</strong> as conversas, mas elas{' '}
          <strong>não ficam salvas</strong> entre sessões e há limite de 5 conversas por visita.
          Entrando com o Discord, tudo fica salvo.
        </p>
      </div>
    </main>
  );
}
