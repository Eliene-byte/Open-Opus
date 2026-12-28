# Tecxas API

Sua IA. Seus provedores. Seu controle.

Aplicação web em Next.js App Router, TypeScript e Tailwind CSS 4 para conversar com modelos de IA usando credenciais próprias e endpoints compatíveis com OpenAI.

## Requisitos

- Node.js 20.9+
- npm

## Executar localmente

```bash
npm install
npm run dev
```

Abra http://localhost:3000.

## Configurar um provedor

Na aplicação, abra **Provedores e modelos** e informe:

- **Nome:** nome para identificar a conexão.
- **Base URL:** endereço base da API, normalmente terminando em `/v1`.
- **API Key:** chave fornecida pelo serviço.
- **Modelo:** identificador exato do modelo disponibilizado pelo provedor.

O adaptador inicial espera o endpoint `POST /chat/completions` e o formato de streaming SSE compatível com OpenAI. Exemplo de Base URL: `https://openrouter.ai/api/v1`.

## O que já está incluído

- Interface escura responsiva com sidebar recolhível.
- Criação e histórico local de conversas.
- Renomear e excluir conversas.
- Cadastro, edição e remoção de provedores.
- Seletor de provedor/modelo.
- Chaves e configurações salvas no localStorage do navegador.
- Chat com streaming, interrupção de geração e Markdown.
- Cópia de respostas e blocos de código.
- Endpoint servidor para encaminhar chamadas ao provedor configurado.

## Segurança e limitações atuais

Esta é uma base funcional inicial, não uma réplica completa de todos os recursos do ChatGPT. Recursos como autenticação multiusuário, sincronização em nuvem, pesquisa na web, geração de imagens, voz, ferramentas, execução de código, projetos, memória e comparação paralela de modelos ainda precisam ser implementados.

As chaves são armazenadas no localStorage, sem criptografia em repouso. Elas são enviadas ao endpoint da aplicação para encaminhamento da chamada e não são persistidas pelo servidor. Não use esta versão como serviço público multiusuário sem implementar autenticação, isolamento de usuários, proteção contra SSRF e validação rigorosa de URLs, limites de uso, proteção contra abuso e uma estratégia segura de armazenamento de segredos.

O suporte inicial é para APIs compatíveis com OpenAI Chat Completions. APIs nativas de outros fornecedores podem exigir adaptadores específicos.
