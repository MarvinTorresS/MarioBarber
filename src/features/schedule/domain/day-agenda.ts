/**
 * Construcción de la agenda de un día.
 *
 * Igual que `booking/domain/slots.ts`, todo aquí es PURO: recibe los datos ya
 * cargados y la hora actual (`now`) como parámetros. No sabe que existe
 * Supabase ni React, así que se prueba con datos en memoria.
 *
 * La idea: recorremos el horario de Mario en pasos de 30 minutos (la "grilla")
 * y en cada paso preguntamos "¿hay algo aquí?". Si hay una cita o un bloqueo,
 * se agrega UNA fila para ese elemento (aunque dure 1 hora y ocupe 2 pasos);
 * si no hay nada, se agrega un turno libre.
 */
import { addMinutes } from "date-fns";

import {
  ACTIVE_STATUSES,
  SLOT_STEP_MINUTES,
} from "@/features/booking/domain/booking-rules";
import {
  businessDayRange,
  businessTimeOnDay,
  parseBusinessDate,
  toBusinessDate,
} from "@/features/booking/domain/business-time";
import { rangesOverlap } from "@/features/booking/domain/slots";
import type { WorkingHours } from "@/features/booking/domain/types";

import type {
  AgendaAppointment,
  AgendaRow,
  AppointmentTiming,
  DayAgenda,
  TimeBlock,
} from "./types";

type BuildDayAgendaInput = {
  /** Día a mostrar, "YYYY-MM-DD" en Costa Rica. */
  date: string;
  workingHours: readonly WorkingHours[];
  /** Citas del día (de cualquier estado; aquí se filtran las activas). */
  appointments: readonly AgendaAppointment[];
  blocks: readonly TimeBlock[];
  now: Date;
};

/** Un elemento que ocupa tiempo en la agenda: una cita o un bloqueo. */
type Occupant =
  | { kind: "appointment"; start: Date; end: Date; item: AgendaAppointment }
  | { kind: "block"; start: Date; end: Date; item: TimeBlock };

export function buildDayAgenda({
  date,
  workingHours,
  appointments,
  blocks,
  now,
}: BuildDayAgendaInput): DayAgenda | null {
  const day = parseBusinessDate(date);
  const dayRange = businessDayRange(date);
  if (!day || !dayRange) return null;

  // 1) Lo que ocupa tiempo ese día. Las citas canceladas o "no vino" liberan
  //    el espacio, así que no aparecen en la lista (su turno se ve libre).
  const activeAppointments = appointments.filter((a) =>
    ACTIVE_STATUSES.includes(a.status),
  );
  const occupants: Occupant[] = [
    ...activeAppointments.map((item): Occupant => ({
      kind: "appointment",
      start: item.startsAt,
      end: item.endsAt,
      item,
    })),
    ...blocks.map((item): Occupant => ({
      kind: "block",
      start: item.startsAt,
      end: item.endsAt,
      item,
    })),
  ]
    .filter((o) => rangesOverlap(o, dayRange))
    .sort((a, b) => a.start.getTime() - b.start.getTime());

  const rows: AgendaRow[] = [];
  // Un `Set` recuerda qué elementos ya tienen fila, para no repetir una cita
  // de 1 hora en los dos pasos de 30 minutos que ocupa.
  const placed = new Set<Occupant>();

  // 2) Recorremos la grilla del horario (si ese día se trabaja).
  const hours = workingHours.find((wh) => wh.weekday === day.getDay());
  if (hours) {
    const opening = businessTimeOnDay(day, hours.startTime);
    const closing = businessTimeOnDay(day, hours.endTime);

    for (
      let start: Date = opening;
      addMinutes(start, SLOT_STEP_MINUTES).getTime() <= closing.getTime();
      start = addMinutes(start, SLOT_STEP_MINUTES)
    ) {
      const slot = { start, end: addMinutes(start, SLOT_STEP_MINUTES) };
      const here = occupants.filter((o) => rangesOverlap(o, slot));

      if (here.length === 0) {
        rows.push({
          kind: "free",
          start: new Date(slot.start.getTime()),
          end: new Date(slot.end.getTime()),
          isPast: slot.start.getTime() < now.getTime(),
        });
        continue;
      }
      for (const occupant of here) {
        if (placed.has(occupant)) continue;
        placed.add(occupant);
        rows.push(toRow(occupant, now));
      }
    }
  }

  // 3) Lo que quedó fuera del horario (una cita que Mario anotó a las 19:30
  //    o un domingo) igual debe verse: nunca escondemos una cita.
  for (const occupant of occupants) {
    if (!placed.has(occupant)) rows.push(toRow(occupant, now));
  }
  // `sort` es estable: con la misma hora se respeta el orden de llegada.
  rows.sort((a, b) => a.start.getTime() - b.start.getTime());

  const isToday = toBusinessDate(now) === date;

  return {
    date,
    isToday,
    isOpen: Boolean(hours),
    rows,
    next: isToday ? findNextAppointment(activeAppointments, now) : null,
    summary: {
      booked: activeAppointments.length,
      completed: activeAppointments.filter((a) => a.status === "completed")
        .length,
      freeSlots: rows.filter((r) => r.kind === "free" && !r.isPast).length,
    },
  };
}

/**
 * La cita que Mario tiene que atender ahora o la próxima.
 *
 * Es la primera cita CONFIRMADA (todavía sin atender) que aún no termina. Si
 * una cita ya terminó y nadie marcó "Llegó", la saltamos: tener al cliente de
 * las 9:00 pegado en la tarjeta a las 3 de la tarde no le sirve a Mario.
 */
export function findNextAppointment(
  appointments: readonly AgendaAppointment[],
  now: Date,
): AgendaAppointment | null {
  return (
    appointments
      .filter(
        (a) => a.status === "confirmed" && a.endsAt.getTime() > now.getTime(),
      )
      .toSorted((a, b) => a.startsAt.getTime() - b.startsAt.getTime())[0] ??
    null
  );
}

function timingOf(start: Date, end: Date, now: Date): AppointmentTiming {
  if (end.getTime() <= now.getTime()) return "past";
  if (start.getTime() <= now.getTime()) return "current";
  return "upcoming";
}

function toRow(occupant: Occupant, now: Date): AgendaRow {
  if (occupant.kind === "block") {
    return {
      kind: "block",
      start: occupant.start,
      end: occupant.end,
      reason: occupant.item.reason ?? null,
    };
  }
  return {
    kind: "appointment",
    start: occupant.start,
    end: occupant.end,
    appointment: occupant.item,
    timing: timingOf(occupant.start, occupant.end, now),
  };
}
