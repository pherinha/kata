# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/). O projeto segue [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [Não lançado]

### Adicionado
- Documentação para publicação: README, guia do Android, arquitetura, política de privacidade, guia de contribuição.
- CI no GitHub Actions (build e testes, compilação Android) e publicação da versão web no GitHub Pages.

### Alterado
- Node 22 passa a ser o mínimo (exigência do CLI do Capacitor 8).

## [0.9.1]

### Adicionado
- Editor de figurinhas: recorte quadrado, em círculo e livre; borda; vários textos com arrastar, pinça de tamanho e rotação, teclado e controle de tamanho.
- Exportação em WebP 512 × 512 com até 100 KB, com busca binária de qualidade.
- Relicários (pacotes) de 3 a 30 figurinhas, com 1 a 3 emojis por figurinha e miniatura de 160 px.
- Rascunho do editor salvo automaticamente e retomável.
- Armazenamento local em IndexedDB.
- Temas claro, escuro e automático, com contraste verificado pelo WCAG no build.
- Android (Capacitor 8): adição direta ao WhatsApp e ao WhatsApp Business por plugin e provider próprios.
- Compartilhamento de figurinhas pela Web Share API na versão web.
