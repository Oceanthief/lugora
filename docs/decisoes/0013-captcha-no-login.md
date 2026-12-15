# 0013. Captcha no login por código (Cloudflare Turnstile)

- **Status:** aceita (Fatia 4.2)
- **Data:** 2026-12-15

## Contexto

Qualquer pessoa pode pedir um código de acesso para qualquer e-mail (ADR 0009). A auditoria de 15/12/2026 (achado S1) mostrou que, sem uma proteção contra robôs, um script consegue:

- gastar a cota de envio do Resend, e aí ninguém mais recebe o código;
- fazer o Lugora mandar e-mails para endereços de outras pessoas, o que dá ao remetente fama de spam e manda os próximos e-mails para o lixo eletrônico;
- travar o login de todo mundo. O Auth do Supabase conta os pedidos por IP, e todos chegam pelo mesmo servidor da Vercel (ADR 0012).

O Supabase Auth já confere o captcha sozinho: basta ligá-lo no painel e mandar o token em `signInWithOtp`. Ele aceita dois serviços, o hCaptcha e o Cloudflare Turnstile.

## Opções consideradas

1. **Cloudflare Turnstile:** é grátis e quase sempre invisível, sem figuras para resolver. Não precisa de biblioteca: é um script da Cloudflare. Precisa de uma conta grátis na Cloudflare. A Cloudflare recebe o IP e dados do navegador de quem abre a tela de entrar.
2. **hCaptcha:** também é grátis e aceito pelo Supabase. Às vezes pede para a pessoa resolver figuras, o que atrapalha mais no celular. Ele também recebe o IP e dados do navegador.
3. **Só um limite no servidor (por e-mail e por IP):** não depende de ninguém de fora. Mas um robô com muitos IPs passa, e a Vercel exige guardar as contagens num banco ou num serviço à parte.

## Decisão

Opção 1, aprovada pelo Victor em 15/12/2026.

- **No app:** o componente `Turnstile` (`web/src/components/turnstile.tsx`) carrega o script da Cloudflare e mostra o widget nas duas telas do login, a do e-mail e a do código.
- **O token:** vai num campo escondido do formulário. A Server Action o repassa ao Supabase ao pedir e ao conferir o código. Cada token vale uma vez, então o widget recomeça depois de cada envio.
- **Onde liga:** só onde existe a chave do site (`NEXT_PUBLIC_TURNSTILE_SITE_KEY`), ou seja, na Vercel. No PC e no CI a chave fica vazia: não há widget e o Supabase local não pede captcha. Assim, os testes de fluxo não dependem da Cloudflare.
- **A chave secreta** só existe no painel do Supabase (Authentication > Attack Protection). Ela não passa pelo Claude nem entra no repositório.

## Consequências

- **Ordem na nuvem:** primeiro o widget aparece no preview, com a chave do site na Vercel. Só depois o captcha é ligado no Supabase. Na ordem contrária, o login trava, porque o Supabase passa a exigir um token que o app ainda não manda.
- **Endereços do widget:** o Turnstile só funciona nos endereços cadastrados no painel da Cloudflare. Cada branch tem o seu endereço de preview na Vercel, e a produção (Fatia 10) entra na lista quando tiver domínio.
- **Política de privacidade:** a seção "Quem ajuda o Lugora a funcionar" cita a Cloudflare.
- **Política de scripts (CSP):** quando ela chegar (auditoria de 15/12, S3), precisa liberar `https://challenges.cloudflare.com` para scripts e quadros (`script-src` e `frame-src`).
- **Testar no PC com captcha:** dá para usar as chaves de teste da Cloudflare, que sempre passam: `1x00000000000000000000AA` (site) e `1x0000000000000000000000000000000AA` (secreta). A secreta vai em `[auth.captcha]` do `supabase/config.toml`, só no PC, sem commit.
- **Não resolve:** o limite de login dividido entre todos (ADR 0012) continua no portão do beta, mas fica bem mais difícil abusar dele.
