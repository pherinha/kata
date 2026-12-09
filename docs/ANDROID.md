# Kata no Android

O app Android é o site do Kata empacotado com o Capacitor, mais um plugin e um provider em Java que conversam com o WhatsApp. É só no Android que o botão **Adicionar ao WhatsApp** funciona.

## Pré-requisitos

- Node 22 ou superior (o CLI do Capacitor 8 exige).
- JDK 21 (o Capacitor 8 compila com Java 21). O Android Studio recente já traz um.
- Android Studio com o Android SDK 36.
- Um celular Android com depuração USB ativada e o WhatsApp instalado. A adição ao WhatsApp não pode ser testada em um emulador sem WhatsApp.

## Rodar no celular

```bash
npm install
npm run android        # build do site, cap sync e abre o Android Studio
```

No Android Studio, espere o Gradle sincronizar, escolha o celular e clique em **Run**.

O `appId` está em `capacitor.config.json`. Se você publicar uma versão própria, troque também o pacote Java em `android/app/src/main/java/` e o `namespace` e o `applicationId` em `android/app/build.gradle`.

## Como a integração com o WhatsApp funciona

1. **Adicionar ao WhatsApp** (`src/assets/js/native/whatsapp.js`) valida o relicário: de 3 a 30 figurinhas, emojis e tamanho dos arquivos.
2. O app grava a pasta `files/kata/packs/<identifier>/` pelo Filesystem do Capacitor: `tray.png` (96 × 96), um `<id>.webp` por figurinha e, por último, o `pack.json`.
3. `KataStickersPlugin.addPack` dispara o intent `ENABLE_STICKER_PACK`. O WhatsApp então lê tudo pelo `KataStickerProvider`, um ContentProvider protegido pela permissão `com.whatsapp.sticker.READ`.
4. O `image_data_version` muda a cada edição do relicário, o que faz o WhatsApp atualizar pacotes já adicionados.

O `pack.json` é o último arquivo gravado de propósito: é ele que o provider usa para saber que o pacote está completo.

## Primeiro teste (nesta ordem)

1. Crie um relicário com 3 figurinhas e toque em **Adicionar ao WhatsApp**. O WhatsApp deve abrir pedindo confirmação.
2. Se aparecer "O app não achou os arquivos": liste o que foi gravado com

   ```bash
   adb shell run-as app.katapegma.kata ls -R files/kata/packs
   ```

3. Se o WhatsApp abrir mas recusar o pacote, capture o log e anexe ao relato do problema:

   ```bash
   adb logcat | grep -i -E "sticker|whatsapp"
   ```

4. Para depurar a interface, abra `chrome://inspect` no Chrome do computador com o celular conectado.

## O que ainda não foi verificado em aparelho

Estes pontos seguem o padrão do app de exemplo oficial do WhatsApp, mas aguardam confirmação em aparelhos reais:

- **Colunas do provider:** `sticker_pack_publisher_email`, `sticker_pack_publisher_website`, `sticker_pack_privacy_policy_website` e `sticker_accessibility_text` seguem o padrão do exemplo oficial, mas não foram conferidas no código-fonte dele. Os demais nomes foram conferidos.
- **"Pacote já adicionado"** (`isPackAdded`): usa o provider de verificação do WhatsApp. É preciso confirmar em aparelho.
- **Diretório de dados:** o JavaScript grava em `Directory.Data`. O método `packFilesExist` existe justamente para acusar se o provider não enxerga esses arquivos.

Se você testar, conte o resultado (aparelho, versão do Android, versão do WhatsApp) em uma issue.

## Gerar um APK ou AAB assinado

A assinatura usa uma chave sua. **Nunca** coloque o arquivo `.jks` nem as senhas no repositório (o `.gitignore` já bloqueia `*.jks`, `*.keystore` e `keystore.properties`).

1. No Android Studio: **Build → Generate Signed Bundle / APK**.
2. Crie uma keystore nova (guarde-a em local seguro, com backup) ou use a existente.
3. Escolha **APK** para distribuir pelo GitHub Releases, ou **Android App Bundle** para a Play Store.

Guarde bem a keystore. Quem instalou o APK só consegue atualizar para versões assinadas com a mesma chave. Um APK de debug (`./gradlew assembleDebug`) usa uma chave de depuração diferente em cada computador e serve só para testes.

Antes de gerar uma versão, alinhe os números de versão: `version` em `package.json` e `versionName` e `versionCode` em `android/app/build.gradle`.

## Publicar na Play Store (opcional)

Código aberto e Play Store não se excluem. Se for publicar:

- Não use "WhatsApp" no nome do app nem no ícone.
- Você precisará de uma política de privacidade pública. O arquivo [PRIVACY.md](../PRIVACY.md) serve de base.
- iOS fica fora do escopo por enquanto.
