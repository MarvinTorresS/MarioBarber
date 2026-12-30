"use client";

/**
 * "¿Quién viene?": escribir un cliente nuevo o tocar uno ya registrado.
 *
 * Reutilizar al cliente evita tener cinco "Carlos" repetidos y conserva su
 * historial en un solo lugar.
 */
import { useState } from "react";

import { PixelButton } from "@/components/ui/pixel-button";
import { PixelInput } from "@/components/ui/pixel-input";
import type { Customer } from "@/features/booking/domain/types";

import type { NewAppointmentState } from "../../actions";
import { formatPhone } from "@/features/booking/ui/format";
import { useCustomerSearch } from "./use-customer-search";

type SearchField = "name" | "phone";

export function CustomerFields({ state }: { state: NewAppointmentState }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [selected, setSelected] = useState<Customer | null>(null);
  // Se busca con el campo que Mario tocó de último, y ahí salen las sugerencias.
  const [searchField, setSearchField] = useState<SearchField>("name");
  // El error de un campo se quita en cuanto Mario lo corrige: recordamos en qué
  // respuesta del servidor lo editó. Un nuevo intento trae otra respuesta (otro
  // objeto), y ahí el error puede volver a salir.
  const [nameEditedIn, setNameEditedIn] = useState<NewAppointmentState>();
  const [phoneEditedIn, setPhoneEditedIn] = useState<NewAppointmentState>();
  const nameError =
    nameEditedIn === state ? undefined : state.fieldErrors?.customerName;
  const phoneError =
    phoneEditedIn === state ? undefined : state.fieldErrors?.customerPhone;

  const query = searchField === "name" ? name : phone;
  const matches = useCustomerSearch(selected ? "" : query);

  if (selected) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border-[3px] border-ink bg-surface px-4 py-3">
        {/* Campos ocultos: viajan con el formulario igual que los visibles. */}
        <input type="hidden" name="customerId" value={selected.id} />
        <input type="hidden" name="customerName" value={selected.name} />
        <input
          type="hidden"
          name="customerPhone"
          value={selected.phone ?? ""}
        />
        <div className="min-w-0 flex-1" role="status">
          <p className="font-display text-xl font-bold break-words">
            {selected.name}
          </p>
          <p className="text-lg text-muted">
            {selected.phone ? formatPhone(selected.phone) : "Sin teléfono"}
          </p>
        </div>
        <PixelButton onClick={() => setSelected(null)}>Cambiar</PixelButton>
      </div>
    );
  }

  const suggestions = (
    <CustomerSuggestions customers={matches} onSelect={setSelected} />
  );

  return (
    <div className="flex flex-col gap-5">
      <div>
        <PixelInput
          label="Nombre"
          name="customerName"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setSearchField("name");
            setNameEditedIn(state);
          }}
          error={nameError}
          maxLength={60}
          // Sin autocompletar: el teléfono sugeriría el nombre del propio Mario.
          autoComplete="off"
          autoCapitalize="words"
          enterKeyHint="next"
          placeholder="Carlos Pérez"
          className="scroll-mb-64"
        />
        {searchField === "name" && suggestions}
      </div>
      <div>
        <PixelInput
          label="Teléfono (opcional)"
          name="customerPhone"
          type="tel"
          inputMode="tel"
          value={phone}
          onChange={(event) => {
            setPhone(event.target.value);
            setSearchField("phone");
            setPhoneEditedIn(state);
          }}
          error={phoneError}
          autoComplete="off"
          enterKeyHint="done"
          placeholder="8888 8888"
          className="scroll-mb-64"
        />
        {searchField === "phone" && suggestions}
      </div>
    </div>
  );
}

function CustomerSuggestions({
  customers,
  onSelect,
}: {
  customers: Customer[];
  onSelect: (customer: Customer) => void;
}) {
  return (
    // El contenedor `status` existe siempre, vacío o no: los lectores de
    // pantalla solo anuncian cambios en regiones que ya estaban en la página.
    <div role="status">
      {customers.length > 0 && (
        <div className="mt-3 rounded-2xl border-[3px] border-dashed border-muted p-2">
          <p className="px-2 pb-1 text-lg text-muted">¿Es alguno de estos?</p>
          <ul className="flex flex-col">
            {customers.map((customer) => (
              <li key={customer.id}>
                <button
                  type="button"
                  onClick={() => onSelect(customer)}
                  className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl px-2 text-left active:bg-coin/40"
                >
                  <span className="min-w-0 truncate font-display text-xl font-bold">
                    {customer.name}
                  </span>
                  <span className="shrink-0 text-lg text-muted">
                    {customer.phone
                      ? formatPhone(customer.phone)
                      : "Sin teléfono"}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
