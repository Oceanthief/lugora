# 0017. Envio de fotos: o navegador reduz, o servidor limpa

- **Status:** proposta
- **Data:** 2026-12-22

## Contexto

A seção 7.6 descreve o fluxo de uma foto: o servidor lê o EXIF (data e GPS) só para sugerir, recodifica em WebP sem metadados, gera a miniatura e salva. A foto original nunca é guardada. Até 3 fotos por visita, até 10 MB cada no envio.

Dois limites atrapalham esse fluxo como está escrito:

- **A Vercel recusa pedidos acima de 4,5 MB** ([limites das funções](https://vercel.com/docs/functions/limitations)). O limite de 20 MiB existe, mas só nos planos pagos. Uma foto de celular costuma passar de 4,5 MB.
- **O app não tem a chave `service_role`** (regra do `CLAUDE.md`). O arquivo é salvo com a sessão da pessoa, então o banco e o Storage precisam das regras de acesso certas.

Também pesou um fato dos celulares: o Android novo e o iPhone (na foto tirada na hora) às vezes tiram o GPS da foto antes de entregá-la ao navegador. Aí, só a data pode ser sugerida.

## Opções consideradas

1. **Enviar a foto original para uma pasta temporária e processar depois:** segue o fluxo da seção 7.6 ao pé da letra. Contra: a foto com GPS ficaria guardada, mesmo que por minutos, o que a seção 7.6 proíbe.
2. **Pagar o plano da Vercel com 20 MiB:** contra: custo fixo para um projeto de portfólio, e o envio de 10 MB pelo celular continua lento.
3. **O navegador lê a data e o GPS e reduz a foto; o servidor recodifica e confere:** a foto que viaja já é pequena e, ao ser redesenhada, deixa os metadados para trás. O servidor não confia nisso e recodifica de novo.

## Decisão

**Opção 3.**

- **No navegador:**
  - O app aceita JPEG, PNG e WebP de até 10 MB (`photo_max_upload_mb`). O iPhone converte o HEIC em JPEG ao entregar a foto.
  - A biblioteca `exifreader` lê só a data (`DateTimeOriginal`) e o GPS, dos primeiros 256 KB do arquivo. Ela é carregada só quando a pessoa escolhe uma foto.
  - A foto é redesenhada em JPEG com até 2048 px no lado maior, abaixo de 4 MB.
- **As sugestões:**
  - A data da foto entra no campo, sem a hora. Se a pessoa já mexeu na data, ela vira um botão, "Usar a data da foto".
  - O GPS da foto lista os lugares perto de onde ela foi tirada, só para quem ligou "Localização precisa do celular", o mesmo consentimento do "Perto de você" (decisão do Victor, 17/12/2026). A posição vai no corpo do pedido e ninguém a guarda.
- **No servidor** (`POST /api/fotos`, uma rota, e não uma Server Action, por receber um arquivo):
  - Confere a origem do pedido, a sessão, o tamanho (até 4 MB) e o texto alternativo (até 250 letras).
  - O `sharp` aplica a orientação da câmera, recodifica em WebP com até 1600 px (qualidade 75) e gera a miniatura de 320 × 320 px. Antes de salvar, confere que não sobrou EXIF, XMP, IPTC nem perfil de cor; se sobrar, a foto não é salva.
  - Primeiro cadastra a foto em `photos`, depois sobe os dois arquivos. Se o envio falhar, desfaz o cadastro.
- **No banco** (`20261217200015_create_photos`):
  - O caminho dos arquivos é calculado pelo banco a partir dos ids (`<pessoa>/<visita>/<foto>.webp`). Ninguém o escolhe.
  - Um gatilho confere se a visita é da pessoa, aplica o limite de 3 fotos (`photo_max_per_visit`), põe a posição e desliga a galeria em visita que não é pública.
  - A pasta `photos` do Storage é privada e só aceita WebP de até 2 MB. Cada pessoa só mexe na própria pasta, e só entra arquivo de foto já cadastrada. Os links das fotos são temporários (1 hora).
  - A foto não muda depois de enviada. Errou: tira e envia de novo.
  - Pela API, a foto só sai do cadastro depois que os arquivos dela saem do Storage. Sem essa trava, daria para cadastrar, subir, tirar só o cadastro e repetir, e o limite de 3 fotos não valeria para o espaço ocupado (achado da revisão de segurança automática). Um envio e uma exclusão ao mesmo tempo pegam a mesma trava da foto (advisory lock): quem chega depois espera e só então confere. Testado com duas conexões ao mesmo tempo, nos dois sentidos.

## Consequências

- A regra "nenhum metadado no arquivo salvo" vale mesmo para quem chama a rota sem o app: o teste de fluxo envia a foto original, com GPS, direto ao servidor e confere o arquivo salvo (teste de aceitação 8).
- Quem chama a API do Storage direto, com o próprio login, consegue subir um WebP com metadados na própria pasta, no lugar de uma foto cadastrada. Seriam os dados dessa própria pessoa, em fotos que hoje só ela vê. Fechar isso exigiria a chave `service_role` no app, o que a regra proíbe.
- Ainda sobra uma brecha pequena (terceira rodada da revisão automática): a API do Storage confere as regras num passo e grava o arquivo em outro, e um link de envio assinado pode ser usado depois da conferência. Alguém com o próprio login, mexendo direto na API e com precisão, ainda consegue deixar arquivos sem cadastro na própria pasta. Os freios são o limite de escritas (60 a cada 5 minutos) e os 2 MB por arquivo. Fechar de vez exigiria um gatilho no Storage, que a nuvem não deixa criar. A conferência da nuvem conta os arquivos da pasta `photos` sem cadastro; antes de abrir ao público, entra uma limpeza deles.
- Excluir uma conta apaga as fotos do banco, mas não os arquivos do Storage. A tela de excluir conta, que vem antes de o app abrir ao público, precisa apagá-los.
- Por enquanto, só a dona vê as próprias fotos. Quando o perfil e o feed chegarem (Fatias 8 e 9), as regras de leitura de `photos` e da pasta passam a seguir as da visita.
- O plano grátis do Storage tem 1 GB: com cerca de 250 KB por foto e miniatura, cabem umas 4 mil fotos.
- "Visita verificada" pela foto (seção 7.6) ficou de fora: o GPS lido no celular pode ser falsificado, e o roadmap não tem essa tarefa.
