/**
 * POST /api/customers/search: sugerencias de clientes mientras Mario escribe.
 *
 * ¿Por qué un Route Handler y no una Server Action? Las acciones son para
 * CAMBIAR datos y Next las ejecuta de una en una; esto solo lee, y el
 * navegador necesita poder cancelar una búsqueda vieja cuando empieza otra.
 *
 * ¿Por qué POST si solo lee? Con GET, el nombre o el teléfono del cliente iría
 * en la URL, y las URL quedan guardadas en los registros del servidor.
 */
import { NextResponse } from "next/server";
import { z } from "zod";

import { getCurrentBarber } from "@/features/auth/infrastructure/current-barber";
import { searchCustomers } from "@/features/booking/application/search-customers";
import { SupabaseCustomerDirectory } from "@/features/booking/infrastructure/supabase-customer-directory";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const bodySchema = z.object({ query: z.string() });

export async function POST(request: Request) {
  // Aquí no sirve `requireBarber()`: redirige a /login, y quien llama es un
  // `fetch` que espera JSON. Un 401 dice lo mismo de forma clara.
  const barber = await getCurrentBarber();
  if (!barber) return NextResponse.json({ customers: [] }, { status: 401 });

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json({ customers: [] }, { status: 400 });
  }

  const directory = new SupabaseCustomerDirectory(
    await createSupabaseServerClient(),
    barber.id,
  );
  const customers = await searchCustomers(directory, body.data.query);
  return NextResponse.json({ customers });
}
