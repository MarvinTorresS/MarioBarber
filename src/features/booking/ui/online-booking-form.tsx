"use client";

/**
 * Formulario público de reserva. Usa las mismas piezas que el de Mario
 * (servicios, días y horas), en el orden en que piensa un cliente: qué quiero,
 * cuándo puedo y quién soy.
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

import { Notice } from "@/components/ui/notice";
import { PixelButton } from "@/components/ui/pixel-button";
import { PixelInput } from "@/components/ui/pixel-input";

import { BookingConfirmation } from "./booking-confirmation";
import { formatHudDay } from "./format";
import { FormSection } from "./form-section";
import type {
  OnlineBookingAction,
  OnlineBookingState,
} from "./online-booking-state";
import type { ServiceOption } from "./service-options";
import { ServicePicker } from "./service-picker";
import { TimePicker } from "./time-picker";

type OnlineBookingFormProps = {
  /**
   * La Server Action llega como prop: `booking` no conoce las notificaciones ni
   * la clave secreta; eso lo conecta la página (`app/(public)/booking`).
   */
  action: OnlineBookingAction;
  date: string;
  today: string;
  lastDate: string;
  isOpen: boolean;
  /** Al menos uno; la página se encarga del caso sin servicios. */
  services: ServiceOption[];
};

/**
 * El `key` cambia en cada visita (`bfcacheId`, ver el formulario de Mario) y al
 * tocar "Reservar otra cita": React descarta todo y el formulario empieza limpio.
 */
export function OnlineBookingForm(props: OnlineBookingFormProps) {
  const router = useRouter();
  const [attempt, setAttempt] = useState(0);

  return (
    <BookingForm
      key={`${router.bfcacheId}-${attempt}`}
      {...props}
      onRestart={() => {
        setAttempt((current) => current + 1);
        // Trae los turnos de nuevo: el que se acaba de reservar ya no está.
        router.refresh();
      }}
    />
  );
}

const initialState: OnlineBookingState = { status: "idle" };

function BookingForm({
  action,
  date,
  today,
  lastDate,
  isOpen,
  services,
  onRestart,
}: OnlineBookingFormProps & { onRestart: () => void }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, isSaving] = useActionState(action, initialState);
  const [isChangingDay, startDayChange] = useTransition();
  const [pickedServiceId, setPickedServiceId] = useState(services[0].id);
  const [pickedStart, setPickedStart] = useState<string | null>(null);

  // Derivados, igual que en el formulario de Mario: la hora elegida solo vale si
  // sigue en la lista del servicio y el día actuales.
  const service =
    services.find(({ id }) => id === pickedServiceId) ?? services[0];
  const slot =
    service.slots.find(({ startsAt }) => startsAt === pickedStart) ?? null;
  const errors = state.status === "error" ? state.fieldErrors : undefined;
  const timeError = slot ? undefined : errors?.startsAt;

  // Lleva a la persona al primer error: puede haber quedado fuera de la vista.
  useEffect(() => {
    formRef.current
      ?.querySelector<HTMLElement>("[data-invalid], input[aria-invalid='true']")
      ?.focus();
  }, [state]);

  if (state.status === "booked") {
    return <BookingConfirmation booking={state} onBookAnother={onRestart} />;
  }

  function changeDay(nextDate: string) {
    setPickedStart(null);
    startDayChange(() => {
      router.replace(`/booking?date=${nextDate}`, { scroll: false });
    });
  }

  // `onSubmit` con transición y no solo `action`: React reiniciaría los radios
  // tras un error y se guardaría otro servicio (ver el formulario de Mario).
  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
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
      <FormSection title="¿Qué te hacemos?" error={errors?.serviceId}>
        <ServicePicker
          services={services}
          selected={service.id}
          onSelect={setPickedServiceId}
        />
      </FormSection>

      <FormSection title="¿Cuándo vienes?" error={timeError}>
        <TimePicker
          date={date}
          today={today}
          lastDate={lastDate}
          isOpen={isOpen}
          slots={service.slots}
          selected={slot?.startsAt ?? null}
          lostSlot={pickedStart !== null && !slot && !timeError}
          isChangingDay={isChangingDay}
          onChangeDay={changeDay}
          onSelect={setPickedStart}
        />
      </FormSection>

      <FormSection title="¿Quién eres?">
        <div className="flex flex-col gap-5">
          {/* `autoComplete`: el teléfono ofrece los datos de su dueño y casi no
              hay que escribir. */}
          <PixelInput
            label="Nombre"
            name="customerName"
            autoComplete="name"
            autoCapitalize="words"
            enterKeyHint="next"
            maxLength={60}
            error={errors?.customerName}
            placeholder="Carlos Pérez"
            className="scroll-mb-64"
          />
          <PixelInput
            label="Teléfono"
            name="customerPhone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            enterKeyHint="done"
            error={errors?.customerPhone}
            placeholder="8888 8888"
            className="scroll-mb-64"
          />
          <p className="text-lg text-muted">
            Solo lo usa la barbería, por si hay que avisarte algo de tu cita.
          </p>
        </div>
      </FormSection>

      <div className="sticky bottom-0 -mx-5 mt-auto flex flex-col gap-3 border-t-[3px] border-ink bg-background px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {state.status === "error" && state.message && (
          <Notice tone="error">{state.message}</Notice>
        )}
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
          {isSaving ? "Reservando…" : "Reservar"}
        </PixelButton>
      </div>
    </form>
  );
}
