import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { it, expect, vi } from "vitest";
import { SchemaForm } from "./Form";
it("valida campos y envía datos tipados", async () => {
  const submit = vi.fn();
  render(
    <SchemaForm
      schema={{
        type: "object",
        required: ["amount"],
        properties: { amount: { type: "number", exclusiveMinimum: 0 } },
      }}
      onSubmit={submit}
    />,
  );
  await userEvent.type(screen.getByLabelText(/Importe/), "0");
  await userEvent.click(screen.getByRole("button", { name: "Continuar" }));
  expect(submit).not.toHaveBeenCalled();
  await userEvent.clear(screen.getByLabelText(/Importe/));
  await userEvent.type(screen.getByLabelText(/Importe/), "25");
  await userEvent.click(screen.getByRole("button", { name: "Continuar" }));
  expect(submit).toHaveBeenCalledWith({ amount: 25 });
});
it("bloquea el envío durante una operación", () => {
  render(<SchemaForm schema={{ type: "object" }} busy onSubmit={vi.fn()} />);
  expect(screen.getByRole("button")).toBeDisabled();
});
