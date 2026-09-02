# Aviso 10 minutos antes do agendamento

Push no celular do profissional, sem WhatsApp automático e sem custo por envio.

O profissional autoriza **uma vez**. Um cron externo pergunta ao izi a cada poucos minutos se existe horário daqui a ~10 min. Se existir e ainda não foi avisado, o celular recebe a notificação.

## Fluxo

```mermaid
flowchart TD
  subgraph setup ["1. Ligar o aviso — uma vez"]
    A[Profissional abre o painel no celular] --> B{Navegador pede permissão?}
    B -->|Recusou| Z[Sem aviso nesse aparelho]
    B -->|Aceitou| C[Celular gera um endereço de push]
    C --> D[izi guarda esse endereço no Supabase]
    D --> E[Pronto. Não precisa deixar o painel aberto]
  end

  subgraph clock ["2. O relógio — a cada 1–5 min"]
    F[Cron gratuito chama /api/reminders/appointments] --> G[Rota busca agendamentos em horário de Brasília]
    G --> H{Tem horário daqui a 5–15 min?}
    H -->|Não| I[Não faz nada]
    H -->|Sim| J{Já avisou esse horário?}
    J -->|Já avisou| I
    J -->|Ainda não| K{Profissional tem push ligado?}
    K -->|Não| I
    K -->|Sim| L[Servidor manda o push]
    L --> M[Celular mostra: Em 10 min · cliente · serviço]
    M --> N[Marca reminder_sent_at]
  end

  subgraph day ["No dia a dia"]
    P[Cliente marca / reagenda / cancela] --> Q[Agendamento no banco muda]
    Q --> F
  end
```

Reagendar zera `reminder_sent_at` para o novo horário poder avisar de novo.

## SQL (rodar no Supabase antes de testar)

Arquivo: [`docs/sql/push-subscriptions.sql`](../sql/push-subscriptions.sql)

## Variáveis de ambiente

Gerar chaves:

```bash
npx web-push generate-vapid-keys
openssl rand -hex 24
```

No `.env.local` e na Vercel:

```env
NEXT_PUBLIC_VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
VAPID_SUBJECT=mailto:contato@iziapp.co
CRON_SECRET=
```

`NEXT_PUBLIC_VAPID_PUBLIC_KEY` vai para o navegador. As outras ficam só no servidor.

## Testar no celular

Push de verdade exige **HTTPS** (ou localhost no próprio aparelho). No celular, use o deploy da Vercel — `http://SEU-IP:3000` quase nunca libera Push.

1. Rode o SQL no Supabase.
2. Coloque as envs na Vercel (as mesmas do `.env.local`) e faça o deploy.
3. No celular, abra o izi no Chrome (Android) ou Safari (iPhone 16.4+ com o site na tela inicial).
4. Entre na conta → avatar → **Configurações da conta** → **Avisos**.
5. Toque em **Ativar avisos** e aceite a permissão.
6. Toque em **Enviar aviso de teste**. O celular deve mostrar a notificação mesmo com o site em segundo plano.

Para o aviso de 10 minutos (não só o teste):

1. Na Vercel, as quatro envs (`NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `CRON_SECRET`) têm que ser as **mesmas** do `.env.local`. Sem o `CRON_SECRET` no deploy, o cron toma 401.
2. Cadastre o relógio no [cron-job.org](https://cron-job.org) (conta gratuita):
   - **Create cronjob**
   - **Title:** `izi reminders`
   - **URL:** `https://www.iziapp.co/api/reminders/appointments`
   - **Schedule:** every 5 minutes (`*/5 * * * *`)
   - **Request method:** POST
   - **Request headers:** `Authorization` = `Bearer ` + o valor de `CRON_SECRET` no `.env.local` (um espaço depois de Bearer)
   - Salve e use **Run now** uma vez. Status 200 e um JSON `{ "checked", "due", "sent" }` = bateu.
3. Marque um horário 10 min à frente e espere a próxima batida.

A Vercel Hobby só roda cron **1 vez por dia**. Por isso o relógio de 5 min fica no cron-job.org, não no `vercel.json`. `localhost` o cron-job.org não alcança.

## Arquivos

- [`src/app/api/reminders/appointments/route.ts`](../../src/app/api/reminders/appointments/route.ts)
- [`src/app/(private)/account/actions.ts`](<../../src/app/(private)/account/actions.ts>)
- [`src/components/push-alerts-panel.tsx`](../../src/components/push-alerts-panel.tsx)
- [`public/sw.js`](../../public/sw.js)
