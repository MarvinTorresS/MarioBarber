/**
 * Lista de servicios activos (Server Component asíncrono).
 *
 * Este componente es el que "arma" las capas: crea el cliente de Supabase,
 * se lo pasa al repositorio y el repositorio al caso de uso. Ni el caso de uso
 * ni el dominio saben que existe Supabase.
 *
 * Como lee cookies (a través del cliente de servidor), sus datos solo existen
 * en el momento de la petición; por eso la página lo envuelve en <Suspense>.
 */
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { listActiveServices } from "../application/list-active-services";
import { SupabaseServiceRepository } from "../infrastructure/supabase-service-repository";

/**
 * Formato de colones de Costa Rica, sin decimales: 5000 → "₡5 000".
 * Se crea una sola vez fuera del componente porque construir un
 * `Intl.NumberFormat` es relativamente costoso.
 */
const crcFormatter = new Intl.NumberFormat("es-CR", {
  style: "currency",
  currency: "CRC",
  maximumFractionDigits: 0,
});

type ActiveServiceListProps = {
  /** Color del texto principal (viene del tema activo). */
  textColor: string;
  /** Color para resaltar el precio (viene del tema activo). */
  priceColor: string;
};

export async function ActiveServiceList({
  textColor,
  priceColor,
}: ActiveServiceListProps) {
  const supabase = await createSupabaseServerClient();
  const services = await listActiveServices(
    new SupabaseServiceRepository(supabase),
  );

  if (services.length === 0) {
    return (
      <p className="text-xl" style={{ color: textColor }}>
        No hay servicios disponibles por ahora.
      </p>
    );
  }

  return (
    <ul className="flex w-full max-w-md flex-col gap-4">
      {services.map((service) => (
        <li
          key={service.id}
          className="flex items-center justify-between gap-4 rounded-lg border-2 bg-white px-5 py-4"
          style={{ borderColor: textColor }}
        >
          <div className="flex flex-col">
            <span className="text-2xl font-bold" style={{ color: textColor }}>
              {service.name}
            </span>
            <span className="text-lg text-neutral-700">
              {service.durationMinutes} min
            </span>
          </div>
          <span className="text-2xl font-bold" style={{ color: priceColor }}>
            {crcFormatter.format(service.priceCrc)}
          </span>
        </li>
      ))}
    </ul>
  );
}
