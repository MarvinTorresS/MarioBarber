"use client";

/**
 * Formulario para agendar una cita. Tres preguntas en una sola pantalla:
 * ¿cuándo?, ¿qué se hace? y ¿quién viene?
 *
 * Si Mario llegó tocando un turno libre, la hora ya viene elegida y el
 * servicio más barato también: le basta con escribir el nombre y agendar.
 */
import { useRouter } from "next/navigation";
import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
  type SubmitEvent,
} from "react";

import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { PixelButton } from "@/components/ui/pixel-button";
import { cn } from "@/lib/cn";
import { playSound, unlockSound } from "@/lib/sound";

import { createAppointment, type NewAppointmentState } from "../../actions";
import { formatDayLabel, formatHudDay } from "../format";
import { CustomerFields } from "./customer-fields";
import { DayPicker } from "./day-picker";
import type { ServiceOption } from "./form-model";
import { FormSection } from "./form-section";
import { ServicePicker } from "./service-picker";
import { TimeSlotPicker } from "./time-slot-picker";

export type NewAppointmentFormProps = {
  date: string;
  today: string;
  isOpen: boolean;
  /** Al menos uno; la página se encarga del caso sin servicios. */
  services: ServiceOption[];
  /** Turno tocado en la agenda (ISO) o `null`. */
  initialStartsAt: string | null;
};

const initialState: NewAppointmentState = {};

/**
 * Next guarda el estado de las páginas al salir de ellas (`cacheComponents`),
 * así que al volver a "Agendar" aparecería el nombre del cliente anterior.
 * `bfcacheId` cambia en cada visita nueva pero NO al cambiar de día (`?date=`):
 * usado como `key`, el formulario empieza limpio en cada cita y no pierde lo
 * escrito cuando Mario busca otro día.
 */
export function NewAppointmentForm(props: NewAppointmentFormProps) {
  const { bfcacheId } = useRouter();
  return <AppointmentForm key={bfcacheId} {...props} />;
}

function AppointmentForm({
  date,
  today,
  isOpen,
  services,
  initialStartsAt,
}: NewAppointmentFormProps) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const announcedState = useRef(initialState);
  const [state, formAction, isSaving] = useActionState(
    createAppointment,
    initialState,
  );
  const [isChangingDay, startDayChange] = useTransition();
  const [pickedServiceId, setPickedServiceId] = useState(services[0].id);
  const [pickedStart, setPickedStart] = useState(initialStartsAt);
  const [isPickingTime, setIsPickingTime] = useState(initialStartsAt === null);

  // Valores DERIVADOS, no estados aparte: la lista de turnos cambia al elegir
  // otro servicio u otro día, y la hora elegida solo vale si sigue en ella.
  const service =
    services.find(({ id }) => id === pickedServiceId) ?? services[0];
  const slot =
    service.slots.find(({ startsAt }) => startsAt === pickedStart) ?? null;
  // Al elegir una hora libre, el error de la hora deja de tener sentido.
  const timeError = slot ? undefined : state.fieldErrors?.startsAt;
  const lostSlot = pickedStart !== null && !slot && !timeError;

  // Si el servidor devolvió errores, lleva a Mario al primero: el botón está
  // abajo y el campo con el problema puede haber quedado fuera de la vista.
  useEffect(() => {
    formRef.current
      ?.querySelector<HTMLElement>("[data-invalid], input[aria-invalid='true']")
      ?.focus();
  }, [state]);

  // El servidor solo responde aquí cuando algo falló (si todo sale bien,
  // redirige). La `ref` evita repetir el sonido del mismo error: Next conserva
  // esta página al salir y vuelve a correr los efectos al regresar.
  useEffect(() => {
    if (announcedState.current === state) return;
    announcedState.current = state;
    playSound("error");
  }, [state]);

  function changeDay(nextDate: string) {
    setPickedStart(null);
    setIsPickingTime(true);
    // El día vive en la URL, igual que en la agenda. `replace` evita llenar el
    // botón "atrás" con cada día revisado.
    startDayChange(() => {
      router.replace(`/appointments/new?date=${nextDate}`, { scroll: false });
    });
  }

  /**
   * React REINICIA el formulario cuando termina una acción pasada por `action`.
   * Los radios volverían al primer servicio aunque la pantalla mostrara otro, y
   * se guardaría una cita equivocada. Al enviar nosotros los datos dentro de
   * una transición, no hay reinicio. `action` queda de respaldo por si Mario
   * toca el botón antes de que cargue el JavaScript.
   */
  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    // Dentro del toque, para que el resultado pueda sonar cuando llegue.
    unlockSound();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-1 flex-col gap-8"
    >
      <FormSection title="¿Cuándo?" error={timeError}>
        {slot && !isPickingTime ? (
          <Card className="flex items-center gap-3 px-4 py-3">
            <input type="hidden" name="startsAt" value={slot.startsAt} />
            <p className="min-w-0 flex-1">
              <span className="block font-display text-3xl leading-tight font-bold">
                {slot.label}
              </span>
              <span className="block text-lg leading-tight text-muted">
                {formatDayLabel(date)}
              </span>
            </p>
            <PixelButton onClick={() => setIsPickingTime(true)}>
              Cambiar
            </PixelButton>
          </Card>
        ) : (
          <div className="flex flex-col gap-4">
            <DayPicker date={date} today={today} onChange={changeDay} />
            {/* Mientras llegan los turnos del otro día, los viejos se apagan y
                no se pueden tocar. */}
            <div
              aria-busy={isChangingDay}
              inert={isChangingDay}
              className={cn(
                "transition-opacity duration-150",
                isChangingDay && "opacity-40",
              )}
            >
              {lostSlot && (
                <p role="status" className="mb-3 text-lg font-bold">
                  Esa hora ya no está disponible para este servicio. Elige otra.
                </p>
              )}
              {service.slots.length > 0 ? (
                <TimeSlotPicker
                  slots={service.slots}
                  selected={slot?.startsAt ?? null}
                  onSelect={setPickedStart}
                />
              ) : (
                <p className="rounded-2xl border-[3px] border-dashed border-muted px-4 py-5 text-lg">
                  {isOpen
                    ? "No quedan turnos libres este día. Prueba con otro."
                    : "Este día no se trabaja. Prueba con otro."}
                </p>
              )}
            </div>
          </div>
        )}
      </FormSection>

      <FormSection title="¿Qué se hace?" error={state.fieldErrors?.serviceId}>
        <ServicePicker
          services={services}
          selected={service.id}
          onSelect={setPickedServiceId}
        />
      </FormSection>

      <FormSection title="¿Quién viene?">
        <CustomerFields state={state} />
      </FormSection>

      {/* `sticky` + `mt-auto`: siempre a la vista, y al final del formulario
          descansa en su lugar sin tapar nada. */}
      <div className="sticky bottom-0 -mx-5 mt-auto flex flex-col gap-3 border-t-[3px] border-ink bg-background px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {state.message && <Notice tone="error">{state.message}</Notice>}
        <p className="text-center text-lg leading-tight font-bold">
          {slot
            ? `${formatHudDay(date)} · ${slot.label} · ${service.name}`
            : "Falta elegir la hora"}
        </p>
        <PixelButton
          type="submit"
          variant="primary"
          size="lg"
          disabled={isSaving || isChangingDay}
          aria-busy={isSaving}
        >
          {isSaving ? "Guardando…" : "Agendar"}
        </PixelButton>
      </div>
    </form>
  );
}
