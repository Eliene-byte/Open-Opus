# Open-Opus

Sua IA. Seus provedores. Seu controle — no estilo do ChatGPT atual.

Aplicação web em Next.js App Router, TypeScript e Tailwind CSS 4 para conversar com modelos de IA usando credenciais próprias e endpoints compatíveis com OpenAI. A interface replica o design do ChatGPT (tema claro/escuro, sidebar retrátil, composer em pílula, menus flutuantes, ações por mensagem), inspirada nos melhores clones open-source da comunidade (LibreChat, Open WebUI, LobeChat, NextChat, chatbot-ui).

## Requisitos

- Node.js 20.9+
- npm

## Executar localmente

```bash
npm install
npm run dev
```

Abra http://localhost:3000.

## Entrar com Discord (opcional) ou usar sem conta

Ao abrir o site, a tela de entrada oferece duas opções:

- **Entrar com Discord (OAuth2):** conversas, provedores e chaves ficam **salvos** entre sessões.
- **Continuar sem conta:** acesso completo dentro do limite — máximo de **5 conversas por visita**, e as conversas **não ficam salvas** entre sessões (apenas podem ser **exportadas** pelo botão de download na barra superior).

Para habilitar o login com Discord, crie um aplicativo em https://discord.com/developers/applications, adicione o redirect `<origem-do-site>/api/auth/discord/callback` em OAuth2 e configure as variáveis (copie `.env.example` para `.env.local`):

```
DISCORD_CLIENT_ID=seu_client_id
DISCORD_CLIENT_SECRET=seu_client_secret
```

Sem essas variáveis, o botão do Discord informa que o servidor não está configurado; o modo sem conta continua funcionando.

## Configurar um provedor

Na aplicação, abra **Provedores e modelos** (sidebar ou menu do seletor de modelos) e informe:

- **Nome:** nome para identificar a conexão.
- **Base URL:** endereço base da API, normalmente terminando em `/v1`.
- **API Key:** chave fornecida pelo serviço.
- **Modelo:** identificador exato do modelo disponibilizado pelo provedor.

O adaptador espera o endpoint `POST /chat/completions` e o formato de streaming SSE compatível com OpenAI. Exemplo de Base URL: `https://openrouter.ai/api/v1`.

## O que já está incluído

- Interface no padrão visual do ChatGPT atual, com tema **claro/escuro/sistema** persistido.
- Sidebar retrátil com histórico **agrupado por data** (Hoje, Ontem, Últimos 7/30 dias).
- Criação, renomeação inline e exclusão de conversas.
- Pesquisa de conversas com modal (Ctrl/Cmd + K).
- Seletor de modelos no topo com menu flutuante e confirmação de seleção.
- Configurações em modal com navegação lateral (Geral, Provedores e modelos).
- Cadastro, edição e remoção de provedores dentro das configurações.
- Chat com streaming, interrupção de geração e indicador de "pensando".
- Markdown completo (GFM): tabelas, listas, links e blocos de código com cabeçalho e botão de copiar.
- Ações por mensagem: copiar, **editar e reenviar**, avaliar, **ler em voz alta** (síntese de voz do navegador) e regenerar.
- Composer em pílula igual ao ChatGPT: anexo (+), **modo voz** (Web Speech API) e botão enviar/parar.
- Estado vazio com **saudações variadas** (uma diferente a cada visita/nova conversa) exibidas com **efeito de digitação de curva de velocidade profissional** e **cursor de texto piscando**.
- Tela de entrada com efeito de digitação e escolha entre **login com Discord** (histórico salvo) ou **modo convidado** (sem persistência, exportação disponível, limite de 5 conversas).
- Toasts de confirmação e atalhos de teclado (Ctrl+K busca, Ctrl+Shift+O nova conversa).
- Chaves e configurações salvas no localStorage do navegador.
- Endpoint servidor para encaminhar chamadas ao provedor configurado.

## Segurança e limitações atuais

Esta é uma base funcional, não uma réplica completa de todos os recursos do ChatGPT. Recursos como autenticação multiusuário, sincronização em nuvem, pesquisa na web, geração de imagens, canvas, projetos, memória e comparação paralela de modelos ainda precisam ser implementados.

As chaves são armazenadas no localStorage, sem criptografia em repouso. Elas são enviadas ao endpoint da aplicação para encaminhamento da chamada e não são persistidas pelo servidor. Não use esta versão como serviço público multiusuário sem implementar autenticação, isolamento de usuários, proteção contra SSRF e validação rigorosa de URLs, limites de uso, proteção contra abuso e uma estratégia segura de armazenamento de segredos.

O suporte inicial é para APIs compatíveis com OpenAI Chat Completions. APIs nativas de outros fornecedores podem exigir adaptadores específicos.
