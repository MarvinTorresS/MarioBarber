/** Lo que la página de reservas muestra después de cada intento. */
export type OnlineBookingState =
  | { status: "idle" }
  | {
      status: "error";
      /** Error general. */
      message?: string;
      /** Error de un campo concreto. */
      fieldErrors?: Partial<
        Record<
          "startsAt" | "serviceId" | "customerName" | "customerPhone",
          string
        >
      >;
    }
  | {
      status: "booked";
      /** Textos ya formateados en hora de Costa Rica. */
      customerName: string;
      serviceName: string;
      dayLabel: string;
      timeLabel: string;
      priceLabel: string;
    };

export type OnlineBookingAction = (
  previous: OnlineBookingState,
  formData: FormData,
) => Promise<OnlineBookingState>;
