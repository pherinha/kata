<p align="center">
  <img src="docs/img/icone.png" alt="Ícone do Kata: a letra grega κ em creme sobre fundo vinho" width="112">
</p>

<h1 align="center">Kata</h1>

<p align="center">
  <em>Instantes que você quer guardar.</em><br>
  Crie figurinhas a partir das suas fotos e leve-as para o WhatsApp. Sem conta, sem servidor, sem rastreio.
</p>

<p align="center">
  <a href="LICENSE"><img alt="Licença MIT" src="https://img.shields.io/badge/licen%C3%A7a-MIT-5E1224"></a>
  <img alt="Node 22 ou superior" src="https://img.shields.io/badge/node-%E2%89%A5%2022-5E1224">
  <img alt="Plataformas: Web e Android" src="https://img.shields.io/badge/plataformas-web%20%7C%20Android-5E1224">
</p>

<p align="center">
  <img src="docs/img/telas.png" alt="Telas do Kata nos temas claro e escuro: lista de relicários e editor de figurinhas" width="100%">
</p>

**Kata** (do grego *κατάπηγμα*, "aquilo que foi cravado no lugar") é um editor de figurinhas que roda inteiro no seu aparelho. Você escolhe uma foto, recorta, coloca borda e texto, e o app entrega o arquivo já dentro dos limites do WhatsApp. As figurinhas ficam guardadas em **relicários** (os pacotes) e, no Android, um toque adiciona o relicário ao WhatsApp.

É um projeto de código aberto pensado para **uso e instalação próprios**: você pode abrir a versão web, instalar o APK ou compilar o app você mesmo.

## O que ele faz

- **Editor:** recorte quadrado, em círculo ou livre; borda; vários textos (claro ou escuro) que você arrasta e redimensiona com pinça; desfazer e refazer.
- **Exportação automática:** WebP 512 × 512 com até 100 KB. O app procura sozinho a maior qualidade que cabe no limite.
- **Relicários:** de 3 a 30 figurinhas por relicário, 1 a 3 emojis por figurinha, ícone da bandeja (96 × 96) escolhido por você, desfazer ao apagar.
- **Rascunho automático:** se você fechar o editor no meio, retoma de onde parou.
- **Android:** adiciona o relicário direto ao WhatsApp ou ao WhatsApp Business.
- **Web:** compartilha as figurinhas pelo menu de compartilhamento do navegador (quando ele aceita arquivos) ou deixa você baixar uma a uma.
- **Tema:** claro, escuro ou automático, com contraste verificado pelo WCAG a cada build.
- **Privado por construção:** fotos e figurinhas nunca saem do aparelho. O código do app não faz nenhuma requisição de rede. Veja a [política de privacidade](PRIVACY.md).

## Como usar

| Forma | Para quem | Adiciona direto ao WhatsApp? |
| --- | --- | --- |
| **Versão web** | Quem só quer experimentar o editor | Não. Compartilha ou baixa os arquivos |
| **APK Android** | Quem quer o app completo, sem compilar | Sim |
| **Compilar do código** | Quem quer modificar ou auditar o app | Sim |

### Versão web

Veja os passos de publicação em [Publicar a versão web](#publicar-a-versão-web-github-pages). Para rodar na sua máquina, siga [Desenvolvimento](#desenvolvimento).

### APK Android

Baixe o `.apk` mais recente na aba **Releases** do repositório e abra no celular. O Android vai pedir para permitir a instalação de apps de fontes externas. Para atualizar, instale a nova versão por cima, sempre vinda da mesma origem (o Android recusa atualizações assinadas com outra chave).

### Compilar do código

Siga [Desenvolvimento](#desenvolvimento) e o guia [docs/ANDROID.md](docs/ANDROID.md).

## Desenvolvimento

**Requisitos:** Node 22 ou superior. Para o Android, também JDK 21, Android Studio e o SDK 36 (o Android Studio instala os dois primeiros e baixa o SDK).

```bash
git clone https://github.com/pherinha/kata.git
cd kata
npm install
npm run dev        # http://localhost:8080, com recarga automática
```

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Gera as fontes e sobe o Eleventy com o bundle do JavaScript |
| `npm run build` | Gera as fontes, verifica o contraste (WCAG), roda os testes e escreve `_site/` |
| `npm test` | Roda só os testes (`node --test`) |
| `npm run check` | Só a verificação de contraste dos temas |
| `npm run cap:sync` | Build do site e `cap sync android` |
| `npm run android` | `cap:sync` e abre o projeto no Android Studio |

As fontes (EB Garamond e Figtree) vêm dos pacotes `@fontsource` e são copiadas para `src/assets/fonts/` pelo `npm run fonts`. Por isso a pasta não está no repositório.

### Publicar a versão web (GitHub Pages)

O repositório já traz o workflow `.github/workflows/pages.yml`. Depois de enviar o código:

1. Abra **Settings → Pages** e, em **Source**, escolha **GitHub Actions**.
2. Faça um push na branch `main`. O site fica em `https://pherinha.github.io/kata/`.

O app usa caminhos relativos e rotas por `#`, então funciona em subpasta sem configuração extra. A versão web não tem service worker: precisa de conexão na primeira abertura e não funciona offline. O app Android embute todos os arquivos e funciona offline.

## Estrutura do projeto

```text
kata/
├── src/                      Site estático (Eleventy)
│   ├── index.liquid          Página única
│   ├── _includes/            Layout e telas (home, editor, relicário, ajustes)
│   ├── _data/                tokens.json (cores), whatsappLimits.json (limites)
│   └── assets/
│       ├── css/              Estilos; tokens.css é gerado a partir de tokens.json
│       ├── img/              Ícones do app
│       └── js/
│           ├── app/          Roteador, tema, toast, diálogos, preferências
│           ├── screens/      Uma tela por arquivo
│           ├── editor-engine/  Motor de edição (único módulo que conhece o Konva)
│           ├── export/       Busca de qualidade, validação, WebP, ícone da bandeja
│           ├── storage/      Relicários e figurinhas (IndexedDB ou memória)
│           └── native/       Ponte com o WhatsApp, pack.json, vibração
├── android/                  Projeto Android (Capacitor 8)
│   └── app/src/main/java/app/katapegma/kata/
│                             Plugin e provider que falam com o WhatsApp
├── assets/                   Imagens-fonte de ícone e splash
├── scripts/                  Fontes, verificação de contraste, geração de ícones
├── tests/                    Testes automatizados (node --test)
├── docs/                     Guias e imagens da documentação
└── .github/                  CI, publicação no Pages, modelos de issue e PR
```

Para entender como as peças se encaixam, leia [docs/ARQUITETURA.md](docs/ARQUITETURA.md).

## Tecnologias

Eleventy 3, CSS puro e JavaScript sem framework (módulos ES, bundle com esbuild). Editor de imagem com [Konva](https://konvajs.org/), carregado só quando você abre o editor. Dados em IndexedDB via [idb-keyval](https://github.com/jakearchibald/idb-keyval). Android com [Capacitor](https://capacitorjs.com/) 8 e um plugin próprio em Java.

## Limites do WhatsApp

Definidos em um só lugar, [`src/_data/whatsappLimits.json`](src/_data/whatsappLimits.json), e publicados também em `/assets/limits.json`.

| Item | Limite |
| --- | --- |
| Figurinha | WebP 512 × 512, até 100 KB |
| Ícone da bandeja | 96 × 96, até 50 KB |
| Figurinhas por relicário | de 3 a 30 |
| Emojis por figurinha | de 1 a 3 |

## Status

O Kata está em **beta** (versão 0.9). O editor, o armazenamento e a exportação têm testes automatizados. A integração com o WhatsApp no Android compila e gera APK, mas alguns pontos ainda aguardam confirmação em aparelhos reais. A lista está em [docs/ANDROID.md](docs/ANDROID.md#o-que-ainda-não-foi-verificado-em-aparelho). Relatos de teste em outros aparelhos e versões do WhatsApp ajudam muito.

Fora do escopo por enquanto: iOS, figurinhas animadas.

## Contribuindo

Contribuições são bem-vindas, de relatos de bugs a código. Leia [CONTRIBUTING.md](CONTRIBUTING.md) antes de abrir um pull request. Para vulnerabilidades, veja [SECURITY.md](SECURITY.md).

## Licença

[MIT](LICENSE). As dependências têm licenças próprias (Konva, Capacitor, Eleventy e esbuild: MIT; idb-keyval: Apache-2.0). As fontes EB Garamond e Figtree seguem a SIL Open Font License 1.1.

## Aviso

Kata é um projeto independente. Não é afiliado, patrocinado nem endossado pela WhatsApp LLC ou pela Meta Platforms, Inc. *WhatsApp* é marca registrada dos seus titulares e é citada aqui apenas para indicar compatibilidade. A interface do provider de figurinhas segue a do [app de exemplo oficial](https://github.com/WhatsApp/stickers).
