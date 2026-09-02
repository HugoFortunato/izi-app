import { NextResponse } from "next/server";

import { sendDueAppointmentReminders } from "@/lib/appointment-reminders";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isAuthorized(request: Request) {
  const secret = process.env.CRON_SECRET;

  if (!secret) {
    return false;
  }

  const header = request.headers.get("authorization");

  return header === `Bearer ${secret}`;
}

export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const result = await sendDueAppointmentReminders();

    return NextResponse.json(result);
  } catch (error) {
    console.error("Appointment reminders failed:", error);

    return NextResponse.json(
      { error: "Não foi possível enviar os avisos." },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  return POST(request);
}
