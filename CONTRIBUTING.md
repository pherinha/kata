# Contribuindo com o Kata

Obrigado pelo interesse! Este guia explica como rodar o projeto e o que esperamos de uma contribuição.

## Antes de começar

- Procure nas [issues](../../issues) se o assunto já foi tratado.
- Para mudanças grandes (nova tela, nova dependência, mudança de arquitetura), abra uma issue antes e converse sobre a ideia. Isso evita trabalho perdido.
- Bugs pequenos e correções de texto podem ir direto para um pull request.

## Ambiente

Node 22 ou superior. Para o Android, veja [docs/ANDROID.md](docs/ANDROID.md).

```bash
npm install
npm run dev     # http://localhost:8080
npm run build   # fontes, contraste, testes e site em _site/
```

O CI roda `npm run build` em todo pull request. Rode-o antes de enviar.

## O que esperamos do código

- **JavaScript puro**, módulos ES pequenos, sem framework. Veja as regras em [docs/ARQUITETURA.md](docs/ARQUITETURA.md).
- **Teste o que for lógica.** Funções puras ganham teste em `tests/` (`node --test`). Bug corrigido deve ganhar um teste que falharia sem a correção.
- **Limites do WhatsApp** só em `src/_data/whatsappLimits.json`. Não copie números para o código.
- **Cores** só em `src/_data/tokens.json`. Se mudar uma cor, `npm run check` precisa continuar passando nos dois temas.
- **Acessibilidade:** alvos de toque confortáveis, rótulos em controles só com ícone, foco visível.
- **Texto da interface em português do Brasil**, curto e direto.
- **Privacidade:** o app não faz requisições de rede e não coleta dados. Uma mudança que quebre isso não será aceita.

## Pull requests

1. Faça um fork e crie uma branch a partir da `main`.
2. Mantenha o PR focado em um assunto.
3. Descreva o que mudou e por quê. Em mudança visual, anexe capturas de tela (tema claro e escuro).
4. Em mudança que toca o Android ou o WhatsApp, diga em qual aparelho e versão do WhatsApp você testou.

## Relatando bugs

Use o modelo de issue. Ajuda muito saber: aparelho, versão do Android ou navegador, versão do Kata (em **Ajustes → Sobre**) e os passos para reproduzir. Para problemas com o WhatsApp, anexe o log (`adb logcat | grep -i -E "sticker|whatsapp"`).

## Testar em aparelhos

A integração com o WhatsApp é a parte que mais precisa de testes em aparelhos reais. Se você testou, mesmo sem corrigir nada, conte o resultado em uma issue. Veja a lista de pontos pendentes em [docs/ANDROID.md](docs/ANDROID.md#o-que-ainda-não-foi-verificado-em-aparelho).

## Publicando uma versão (mantenedores)

1. Atualize `version` em `package.json` e `versionName` e `versionCode` em `android/app/build.gradle`.
2. Registre as mudanças em [CHANGELOG.md](CHANGELOG.md).
3. Gere o APK assinado (veja [docs/ANDROID.md](docs/ANDROID.md#gerar-um-apk-ou-aab-assinado)).
4. Crie a tag `vX.Y.Z` e uma Release no GitHub com o APK anexado.

## Licença

Ao contribuir, você concorda que sua contribuição será distribuída sob a [licença MIT](LICENSE) do projeto.

Participar do projeto significa seguir o [Código de Conduta](CODE_OF_CONDUCT.md).
