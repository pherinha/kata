# Política de privacidade

*Última atualização: 9 de dezembro de 2026.*

O Kata foi feito para que as suas fotos e figurinhas fiquem com você.

## O que o Kata coleta

**Nada.** O Kata não tem conta, não tem servidor próprio, não usa análise de uso, anúncios nem rastreadores. O código do app não faz requisições de rede.

## Onde ficam os seus dados

- **Fotos:** são abertas e processadas no seu aparelho. O Kata não as envia a lugar nenhum.
- **Figurinhas e relicários:** ficam no armazenamento local do app (IndexedDB do navegador ou do WebView do Android). Apagar o relicário no app, limpar os dados do site ou desinstalar o app remove esses dados.
- **Rascunho do editor:** uma cópia reduzida da foto e os ajustes ficam no armazenamento local para você poder retomar. Em **Ajustes** você pode apagá-lo.
- **Preferências** (tema, vibração): ficam no armazenamento local.

## Quando você adiciona um relicário ao WhatsApp (Android)

O Kata grava uma cópia do relicário na pasta privada do app (`files/kata/packs/`). Ao confirmar a adição, o WhatsApp lê essa pasta pelo provider do Kata, protegido por uma permissão que só o WhatsApp possui. O que o WhatsApp faz com as figurinhas depois segue os termos e a política de privacidade dele, que o Kata não controla.

## Permissões do Android

- **Internet:** declarada pelo modelo padrão do Capacitor. O código do Kata não a usa para enviar nem receber dados.
- **Consulta ao WhatsApp:** o app verifica se o WhatsApp e o WhatsApp Business estão instalados, para saber para onde enviar o relicário.

O Android pode incluir os dados do app no backup automático do aparelho, conforme as configurações do seu sistema.

## Crianças

O Kata não coleta dados de ninguém, inclusive de crianças.

## Mudanças nesta política

Qualquer mudança será publicada neste arquivo, com a data atualizada.

## Contato

Abra uma issue neste repositório.
