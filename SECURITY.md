# Segurança

## Versões com suporte

Só a versão mais recente recebe correções de segurança.

## Como relatar uma vulnerabilidade

**Não abra uma issue pública.** Use o relato privado do GitHub: na aba **Security** do repositório, clique em **Report a vulnerability**.

Inclua, se puder:

- o que acontece e qual o impacto;
- passos para reproduzir;
- versão do Kata, do Android e do WhatsApp envolvidas.

Respondemos assim que possível. Por ser um projeto mantido por voluntários, não há prazo garantido.

## O que interessa especialmente

- O `KataStickerProvider` expõe arquivos para o WhatsApp. Falhas que permitam a outro app ler arquivos do Kata, ou sair da pasta `files/kata/packs/` (travessia de caminho), são prioridade.
- Qualquer caminho em que fotos ou figurinhas saiam do aparelho sem ação do usuário.
