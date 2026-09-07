"use client";

import React, {
  useState,
  useEffect,
  forwardRef,
  useImperativeHandle,
} from "react";
import { format, parseISO } from "date-fns";
import { Trash2 } from "lucide-react";

import { createClient } from "@/utils/supabase/client";
import { isoDateMonthDaySuffix, toIsoDateString } from "@/lib/calendar-dates";
import {
  APPOINTMENT_STATUS,
  type AppointmentListFilter,
} from "@/lib/appointment-status";
import { findOwnProfessionalId } from "@/lib/own-professional";
import { buildWhatsAppUrl } from "@/lib/whatsapp-messages";

import { Card, CardContent } from "./ui/card";
import EditAppointmentCard from "./edit-appointment-card";
import { toast } from "sonner";

interface Appointment {
  id: string;
  client_name: string;
  client_phone: string;
  date: string;
  time: string;
  professional_id: string;
  reason?: string;
  status?: string;
}

export interface AppointmentsCardRef {
  deleteByVoice: (name?: string, time?: string) => Promise<boolean>;
  refresh: () => void;
}

function formatPhone(phone: string): string {
  if (!phone) return "";

  const numbers = phone.replace(/\D/g, "");

  if (numbers.length === 10) {
    return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 6)}-${numbers.slice(6)}`;
  } else if (numbers.length === 11) {
    return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 7)}-${numbers.slice(7)}`;
  }

  return phone;
}

function clientWhatsAppUrl(appointment: Appointment): string | null {
  const time = appointment.time.slice(0, 5);
  const day = format(parseISO(appointment.date), "dd/MM/yyyy");
  const reason = appointment.reason?.trim();
  const message = reason
    ? `Olá ${appointment.client_name}! Sobre o horário de ${day} às ${time} (${reason}).`
    : `Olá ${appointment.client_name}! Sobre o horário de ${day} às ${time}.`;

  return buildWhatsAppUrl(appointment.client_phone, message);
}

function AppointmentPhone({ appointment }: { appointment: Appointment }) {
  const whatsappUrl = clientWhatsAppUrl(appointment);
  const className = "flex items-center gap-2";
  const content = (
    <>
      <svg
        className="h-4 w-4 flex-shrink-0"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
        />
      </svg>
      <span className="truncate">{formatPhone(appointment.client_phone)}</span>
    </>
  );

  if (!whatsappUrl) {
    return <div className={className}>{content}</div>;
  }

  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={`${className} text-zinc-400 transition-colors hover:text-zinc-100`}
      aria-label={`WhatsApp ${appointment.client_name}`}
    >
      {content}
    </a>
  );
}

function matchesListFilter(
  row: Appointment,
  listFilter: AppointmentListFilter
): boolean {
  const status = row.status || APPOINTMENT_STATUS.scheduled;

  return status === listFilter;
}

async function loadAppointmentsForDay(
  supabase: ReturnType<typeof createClient>,
  professionalId: string,
  date: string,
  listFilter: AppointmentListFilter,
  order: "asc" | "desc"
): Promise<Appointment[]> {
  const suffix = isoDateMonthDaySuffix(date);

  let query = supabase
    .from("appointments")
    .select("*")
    .eq("professional_id", professionalId);

  query = suffix ? query.like("date", `%${suffix}`) : query.eq("date", date);

  let { data, error } = await query.order("time", {
    ascending: order === "asc",
  });

  if (error && suffix) {
    const exact = await supabase
      .from("appointments")
      .select("*")
      .eq("professional_id", professionalId)
      .eq("date", date)
      .order("time", { ascending: order === "asc" });

    data = exact.data;
    error = exact.error;
  }

  if (error) {
    console.error("Erro ao carregar agendamentos:", error.message);
    return [];
  }

  return ((data ?? []) as Appointment[]).filter((row) =>
    matchesListFilter(row, listFilter)
  );
}

const AppointmentsCard = forwardRef<
  AppointmentsCardRef,
  {
    order: "asc" | "desc";
    currentDate: string | undefined;
    listFilter: AppointmentListFilter;
  }
>(function AppointmentsCard({ order, currentDate, listFilter }, ref) {
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [appointments, setAppointments] = useState<Appointment[]>([]);

  const today = toIsoDateString();

  const fetchAppointments = async () => {
    setLoading(true);

    try {
      const { data: auth } = await supabase.auth.getUser();

      if (!auth.user) {
        setAppointments([]);
        return;
      }

      const professionalId = await findOwnProfessionalId(supabase, auth.user);

      if (!professionalId) {
        setAppointments([]);
        return;
      }

      const date = currentDate ?? today;
      const rows = await loadAppointmentsForDay(
        supabase,
        professionalId,
        date,
        listFilter,
        order
      );

      setAppointments(rows);
    } catch (error) {
      console.error("Erro ao carregar agendamentos:", error);
      setAppointments([]);
    } finally {
      setLoading(false);
    }
  };

  const deleteAppointment = async (appointmentId: string) => {
    try {
      await supabase.from("appointments").delete().eq("id", appointmentId);

      fetchAppointments();
    } catch {
      toast.error("Erro ao deletar agendamento:");
    }
  };

  const deleteByVoice = async (
    name?: string,
    time?: string
  ): Promise<boolean> => {
    let appointment: Appointment | undefined;

    if (name) {
      appointment = appointments.find((a) =>
        a.client_name.toLowerCase().includes(name.toLowerCase())
      );
    } else if (time) {
      appointment = appointments.find((a) =>
        a.time.startsWith(time.slice(0, 2))
      );
    }

    if (appointment) {
      await deleteAppointment(appointment.id);
      return true;
    }

    return false;
  };

  useImperativeHandle(ref, () => ({
    deleteByVoice,
    refresh: fetchAppointments,
  }));

  const isAppointmentPast = (date: string, time: string) => {
    const now = new Date();
    const brazilDateTime = now.toLocaleString("sv-SE", {
      timeZone: "America/Sao_Paulo",
    });
    const [today, timeWithSeconds] = brazilDateTime.split(" ");
    const currentTime = timeWithSeconds.slice(0, 5);

    if (date < today) return true;
    if (date === today && time < currentTime) return true;
    return false;
  };

  useEffect(() => {
    fetchAppointments();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order, currentDate, listFilter]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="animate-pulse flex flex-col gap-4">
          <div className="h-20 rounded-lg bg-white/10"></div>
          <div className="h-20 rounded-lg bg-white/10"></div>
          <div className="h-20 rounded-lg bg-white/10"></div>
          <div className="h-20 rounded-lg bg-white/10"></div>
        </div>
      </div>
    );
  }

  if (appointments?.length === 0) {
    return (
      <div className="text-center py-12">
        <h3 className="mb-2 text-lg tracking-tight text-zinc-100">
          Nenhum{" "}
          {listFilter === APPOINTMENT_STATUS.canceled
            ? "cancelado"
            : "agendamento"}{" "}
          encontrado
        </h3>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {appointments.map((appointment) => {
        const canceled = appointment.status === APPOINTMENT_STATUS.canceled;
        const past = isAppointmentPast(appointment.date, appointment.time);
        const badge = canceled
          ? {
              label: "Cancelado",
              className: "border-red-400/20 bg-red-400/10 text-red-200",
            }
          : past
            ? {
                label: "Realizado",
                className: "border-zinc-500/30 bg-white/5 text-zinc-400",
              }
            : {
                label: "Agendado",
                className:
                  "border-emerald-400/20 bg-emerald-400/10 text-emerald-200",
              };

        return (
          <Card
            key={appointment.id}
            className={`w-full rounded-2xl border border-white/10 bg-white/[0.03] shadow-none transition-colors hover:border-white/20`}
          >
            <CardContent className="p-4 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2 sm:gap-4 mb-3">
                    <h3 className="text-base font-medium tracking-tight text-zinc-100 sm:text-lg">
                      {appointment.client_name}
                    </h3>
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-xs ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                    {!canceled ? (
                      <div className="ml-auto sm:hidden">
                        <Trash2
                          className="h-5 w-5 cursor-pointer text-red-400 hover:text-red-300"
                          onClick={() => deleteAppointment(appointment.id)}
                        />
                      </div>
                    ) : null}
                  </div>

                  <div className="flex flex-col gap-3 text-sm text-zinc-400 sm:flex-row sm:flex-wrap sm:gap-6">
                    <div className="flex items-center gap-2">
                      <svg
                        className="w-4 h-4 flex-shrink-0"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                        />
                      </svg>
                      <span className="truncate">
                        {format(parseISO(appointment.date), "dd/MM/yyyy")}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <svg
                        className="w-4 h-4 flex-shrink-0"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>

                      {canceled || past ? (
                        <span className="font-mono text-sm text-zinc-300">
                          {appointment.time.slice(0, 5)}
                        </span>
                      ) : (
                        <EditAppointmentCard
                          appointment={appointment}
                          onUpdate={fetchAppointments}
                        />
                      )}
                    </div>

                    {appointment.reason && (
                      <div className="flex items-center gap-2">
                        <svg
                          className="w-4 h-4 flex-shrink-0"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                          />
                        </svg>
                        <span className="truncate text-sm font-medium text-zinc-300">
                          {appointment.reason}
                        </span>
                      </div>
                    )}

                    {appointment.client_phone ? (
                      <AppointmentPhone appointment={appointment} />
                    ) : null}
                  </div>
                </div>

                {!canceled ? (
                  <div className="hidden sm:block">
                    <Trash2
                      className="h-5 w-5 flex-shrink-0 cursor-pointer text-red-400 hover:text-red-300"
                      onClick={() => deleteAppointment(appointment.id)}
                    />
                  </div>
                ) : null}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
});

export default AppointmentsCard;
