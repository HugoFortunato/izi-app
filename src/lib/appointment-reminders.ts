import { APPOINTMENT_STATUS } from "@/lib/appointment-status";
import { createAdminClient } from "@/utils/supabase/admin";
import { sendPushNotification } from "@/lib/web-push";

const WINDOW_START_MS = 5 * 60 * 1000;
const WINDOW_END_MS = 15 * 60 * 1000;

function saoPauloParts(now = new Date()) {
  const stamp = now.toLocaleString("sv-SE", { timeZone: "America/Sao_Paulo" });
  const [date, time] = stamp.split(" ");

  return { date, time: time.slice(0, 5) };
}

function nextDay(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + 1));

  return next.toISOString().slice(0, 10);
}

function appointmentTimestamp(date: string, time: string) {
  return new Date(`${date}T${time}:00-03:00`).getTime();
}

export async function sendDueAppointmentReminders() {
  const admin = createAdminClient();
  const { date: today } = saoPauloParts();
  const tomorrow = nextDay(today);
  const now = Date.now();

  const { data: appointments, error } = await admin
    .from("appointments")
    .select(
      "id, professional_id, client_name, date, time, reason, reminder_sent_at"
    )
    .in("date", [today, tomorrow])
    .eq("status", APPOINTMENT_STATUS.scheduled)
    .is("reminder_sent_at", null);

  if (error) {
    throw new Error(error.message);
  }

  const due = (appointments ?? []).filter((row) => {
    const startsAt = appointmentTimestamp(row.date, row.time);
    const delta = startsAt - now;

    return delta >= WINDOW_START_MS && delta <= WINDOW_END_MS;
  });

  let sent = 0;

  for (const appointment of due) {
    const { data: subscriptions } = await admin
      .from("push_subscriptions")
      .select("id, endpoint, p256dh, auth")
      .eq("professional_id", appointment.professional_id);

    if (!subscriptions?.length) {
      continue;
    }

    const payload = {
      title: "Próximo atendimento",
      body: `Em 10 min · ${appointment.client_name}${
        appointment.reason ? ` · ${appointment.reason}` : ""
      }`,
      url: "/appointments",
    };

    let delivered = false;

    for (const subscription of subscriptions) {
      try {
        await sendPushNotification(
          {
            endpoint: subscription.endpoint,
            keys: { p256dh: subscription.p256dh, auth: subscription.auth },
          },
          payload
        );
        delivered = true;
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;

        if (status === 404 || status === 410) {
          await admin
            .from("push_subscriptions")
            .delete()
            .eq("id", subscription.id);
        }
      }
    }

    if (delivered) {
      await admin
        .from("appointments")
        .update({ reminder_sent_at: new Date().toISOString() })
        .eq("id", appointment.id);
      sent += 1;
    }
  }

  return { checked: appointments?.length ?? 0, due: due.length, sent };
}
