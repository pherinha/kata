# Arquitetura

Visão geral para quem vai mexer no código. O projeto é um site estático (Eleventy) em JavaScript puro, empacotado como app Android pelo Capacitor.

## Fluxo de uma figurinha

```text
foto  →  editor-engine (Konva)  →  export  →  storage  →  native (Android)
         recorte, borda, texto     WebP ≤ 100 KB   relicário     WhatsApp
```

1. **Editor** (`src/assets/js/editor-engine/`): único módulo que importa o Konva. Expõe `createEditor(host, { onHistory })`. É carregado sob demanda, em um chunk separado, quando o usuário abre o editor.
2. **Exportação** (`src/assets/js/export/`): `budget-loop.js` faz uma busca binária de qualidade (converge em até 7 tentativas) para caber em 100 KB. `validate.js` confere os limites, `webp-encoder.js` codifica, `thumb.js` gera a miniatura de 160 px e `tray.js` o ícone de 96 × 96.
3. **Armazenamento** (`src/assets/js/storage/`): `repo.js` guarda relicários e figurinhas e não depende de plataforma. Recebe um adaptador chave-valor `{ get, set, del, keys(prefixo) }`: `idb-adapter.js` no navegador e no app, `memory-adapter.js` nos testes. As chaves usam os prefixos `pack:`, `sticker:`, `blob:` e `thumb:`.
4. **Ponte nativa** (`src/assets/js/native/`): `pack-json.js` valida o relicário e monta o `pack.json`. `whatsapp.js` grava os arquivos e chama o plugin Android. Fora do Android, devolve `unsupported` e a interface oferece compartilhar ou baixar.

## Telas e navegação

Uma página só (`src/index.liquid`), com as telas em `src/_includes/screens/` e a lógica de cada uma em `src/assets/js/screens/`. O roteador (`app/router.js`) usa o hash da URL: `#home`, `#editor`, `#relicario/<id>` e `#ajustes`. Rotas por hash são o que permite hospedar em qualquer subpasta, como o GitHub Pages.

## Fonte única de verdade

- **Limites do WhatsApp:** `src/_data/whatsappLimits.json`. O código importa esse arquivo, e o build o publica em `/assets/limits.json`.
- **Cores:** `src/_data/tokens.json` gera `tokens.css` (tema claro, escuro e automático). `scripts/contrast.mjs` confere os pares de contraste pelo WCAG 2.2 e **falha o build** se algum não passar.

## Build

`eleventy.config.js` roda o esbuild antes de cada build do Eleventy: um bundle ES module com divisão de código, minificado só no build final. As fontes WOFF2 são copiadas de `@fontsource` por `scripts/build-fonts.mjs` (sem Google Fonts em tempo de execução).

## Android

Em `android/app/src/main/java/app/katapegma/kata/`:

- `KataStickersPlugin`: plugin do Capacitor chamado `KataStickers`. Métodos: `isWhatsAppInstalled`, `packFilesExist`, `isPackAdded` e `addPack`.
- `KataStickerProvider`: ContentProvider em `${applicationId}.stickercontentprovider` que o WhatsApp consulta. Lê os pacotes de `files/kata/packs/<identifier>/` e exige a permissão `com.whatsapp.sticker.READ`.
- `MainActivity`: registra o plugin.

Os arquivos `android/app/src/main/assets/public/`, `capacitor.config.json`, `capacitor.plugins.json` e `res/xml/config.xml` são gerados pelo `cap sync` e não ficam no repositório.

## Regras que o código segue

- Nada de framework. Módulos ES pequenos, um assunto por arquivo.
- O Konva só é importado em `editor-engine/`.
- `repo.js` não conhece IndexedDB nem Capacitor.
- Lógica que dá para testar sem navegador fica em funções puras (ver `tests/`).
- O app não faz requisições de rede.
