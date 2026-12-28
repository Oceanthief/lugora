# Guia da nuvem de homologação

Passo a passo para pôr o Lugora no ar no preview da Vercel, com o banco de homologação do Supabase (Fatia 4.2). Cada passo diz quem faz:

- **Você** faz o que envolve senha, chave secreta ou conta nova. Isso não passa pelo Claude.
- **O Claude** faz o resto e confere cada passo.

Siga a ordem. Alguns passos dependem do anterior; o mais importante é o 7, em que o captcha só é ligado depois que o widget aparece no preview.

## As peças

| Peça | Para quê | Onde fica |
| --- | --- | --- |
| Supabase `lugora-homologacao` | Banco, login e limites da API | painel do Supabase |
| Resend | Entrega o e-mail com o código de 6 dígitos | resend.com |
| Vercel | Publica o app num endereço com HTTPS (o preview) | vercel.com |
| Cloudflare Turnstile | Captcha da tela de entrar (ADR 0013) | dash.cloudflare.com |

## 1. Reativar o projeto (você)

O plano grátis pausa o projeto depois de 7 dias sem uso. No painel do Supabase, abra o `lugora-homologacao` e clique em **Resume project** (não em "Upgrade to Pro", que é o plano pago). Leva alguns minutos.

Não mexa no outro projeto da conta, o "Oceanthief's Project".

## 2. Aplicar as migrações (Claude)

O Claude roda, na raiz:

```powershell
npx supabase db push --linked
```

Se o comando pedir a senha do banco, quem roda é você, no seu terminal. O `db push` não envia o `seed.sql`: os dados fictícios ficam só no PC.

## 3. E-mail pelo Resend (você)

1. Crie a conta no Resend e uma chave em **API Keys**, com permissão **Sending access**.
2. No painel do Supabase: **Authentication > Emails > SMTP Settings**, ligue o SMTP próprio e preencha:
   - Host: `smtp.resend.com` · Porta: `465` · Usuário: `resend` · Senha: a chave do Resend
   - Remetente: `onboarding@resend.dev` · Nome: `Lugora`

Sem domínio próprio, o Resend só entrega para o e-mail da sua conta. Com outro endereço, a tela mostra "Não conseguimos enviar o código", e o log do Auth no Supabase mostra o erro 550 "You can only send testing emails to your own email address". Para testar com outra pessoa, o Lugora precisa de um domínio (Fatia 10).

## 4. Configuração do login (Claude)

O Claude roda `npx supabase config push`. Ele mostra a diferença antes de aplicar, e o Claude confere que ela traz os templates de e-mail, a validade de 10 minutos, os limites e a confirmação de e-mail (ADR 0009), e que **não** mexe no SMTP nem no captcha. As duas seções estão comentadas no `config.toml` de propósito, para o `config push` não apagar o que você digitou no painel.

## 5. Testes do banco e carga dos dados (você)

Os dois usam a senha do banco, então quem roda é você. O script `pipelines/preparar-nuvem.ps1` faz tudo: roda os testes do banco na nuvem e carrega países, cidades e lugares de JF.

1. Abra o Docker Desktop e espere ele ficar pronto.
2. No VS Code, abra o terminal (menu **Terminal > New Terminal**) e cole:

   ```powershell
   powershell -ExecutionPolicy Bypass -File pipelines\preparar-nuvem.ps1
   ```

3. Digite a senha do banco quando ele pedir. Ela não aparece enquanto você digita. Não lembra? No painel do Supabase, botão **Connect > Reset database password**.
4. Espere o **Resumo** no fim (alguns minutos) e mande as linhas dele para o Claude.

A senha vai só na variável `PGPASSWORD` do próprio script, que a CLI do Supabase e o DuckDB leem: fica fora do endereço do banco e da linha de comando, não é salva em arquivo nenhum e é apagada no fim. A conexão exige criptografia (`sslmode=require`), e o script troca a senha por `****` em tudo o que imprime.

Por que os testes não rodam pelo Claude: sem a senha, o `test db` entra na nuvem com um usuário temporário que não tem as permissões do `postgres`, e os testes falham por falta de permissão. Com a senha, eles entram como o `postgres`, igual ao PC.

Os polígonos ocupam cerca de 285 MB, e o plano grátis permite 500 MB. Depois da carga, o Claude mede o tamanho do banco.

**Atualização mensal da base de lugares** (Fatia 10): o mesmo script, com `-Atualizar` e a release, leva os lugares para a release nova do Overture pelo changelog. Não roda testes nem precisa do Docker. Primeiro com `-Simular`, para ver o que faria; depois sem. Se o PowerShell disser que não acha o `python`, passe o caminho dele em `-Python`.

```powershell
powershell -ExecutionPolicy Bypass -File pipelines\preparar-nuvem.ps1 -Atualizar 2026-11-18.0 -Simular
```

## 6. Captcha e variáveis da Vercel (você)

1. **Widget do Turnstile:** no painel da Cloudflare, **Turnstile > Add widget**, modo **Managed**. Em **Hostnames**, ponha o endereço do preview da branch, sem `https://`. O Claude passa o endereço certo quando o preview estiver no ar. Copie a **chave do site** (Site Key). A chave secreta você só usa no passo 7.
2. **Variáveis da Vercel:** em **Settings > Environment Variables**, tipo **Config** (não Secret: as três são públicas) e ambiente **Preview**. Não crie ambientes novos em **Environments**: são pagos.

   | Variável | Valor |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://jawfgzqqxoyrpyqtpfow.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | a chave publicável (painel do Supabase, **Project Settings > API Keys**) |
   | `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | a chave do site do Turnstile |

   As três são públicas: aparecem no navegador de quem usa o app. A `service_role` e a chave secreta do Turnstile nunca vão para a Vercel.
3. Variável nova só vale no próximo deploy: na Vercel, **Deployments**, no último deploy da branch, **⋯ > Redeploy**. Abra `/entrar` no preview e confira que o quadrinho da Cloudflare aparece acima do botão.

## 7. Ligar o captcha no Supabase (você)

Só depois do passo 6.3. No painel do Supabase: **Authentication > Attack Protection**, ligue **Enable Captcha protection**, escolha **Turnstile by Cloudflare** e cole a chave secreta do widget.

Se ligar antes, o login trava: o Supabase passa a exigir um token que o app ainda não manda.

## 8. Conferências (Claude)

- O resultado dos testes do banco que você rodou no passo 5.
- O limite de escritas (ADR 0012) está ligado na nuvem e responde 429.
- Um pedido de código sem captcha é recusado (o Claude manda o pedido sem token e confere a recusa).

## 9. No celular (você)

1. Abra o preview no celular. Ele é protegido pelo login da Vercel: entre com a sua conta da Vercel primeiro.
2. Entre no Lugora com o código que chega no seu e-mail. Você chega ao seu perfil.
3. Toque em Registrar e em **Usar minha localização**. Aparecem os lugares perto de você.
4. Cronometre um registro, do toque em Registrar até salvar. A meta é menos de 20 segundos.

## Testar o captcha no PC

As chaves de teste da Cloudflare sempre passam e funcionam em qualquer endereço, inclusive `localhost`:

1. Em `web/.env.local`: `NEXT_PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA`.
2. Em `supabase/config.toml`, descomente `[auth.captcha]` com `enabled = true`, `provider = "turnstile"` e `secret = "1x0000000000000000000000000000000AA"`. Rode `npx supabase stop` e `npx supabase start`.
3. Depois do teste, desfaça o passo 2 sem commit (`git checkout supabase/config.toml`) e apague a linha do passo 1.

## Endereços

O Turnstile só funciona nos endereços cadastrados no widget, e cada branch tem o seu endereço de preview. Ao trocar de branch, acrescente o endereço novo no widget. A produção entra na lista na Fatia 10, quando tiver domínio.
