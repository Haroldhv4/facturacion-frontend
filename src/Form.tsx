import { ReferenceInput } from "./References";
import { useState, useRef, useId } from "react";
import { useForm, FormProvider, useFormContext } from "react-hook-form";
import { label, enumLabels, resolve, validator, type Schema } from "./model";
function Field({
  name,
  schema,
  required,
}: {
  name: string;
  schema: Schema;
  required?: boolean;
}) {
  const s = resolve(schema);
  const descriptionId = useId();
  const {
    register,
    formState: { errors },
    getValues,
    setValue,
  } = useFormContext();
  const [count, setCount] = useState(() =>
    Math.max(1, Array.isArray(getValues(name)) ? getValues(name).length : 1),
  );
  const formArrayRemove = () => {
    setValue(name, (getValues(name) || []).slice(0, count - 1));
    setCount(count - 1);
  };
  const leaf = name.split(".").pop()!;
  const title =
    s.title ||
    (/^\d+$/.test(leaf)
      ? `${s.type === "object" ? "Línea" : label(name.split(".")[0])} ${Number(leaf) + 1}`
      : label(leaf));
  const error = name.split(".").reduce<any>((a, k) => a?.[k], errors);
  if (s.type === "object")
    return (
      <fieldset>
        <legend>{title}</legend>
        {Object.entries(s.properties || {}).map(([k, v]) => (
          <Field
            key={k}
            name={`${name}.${k}`}
            schema={v}
            required={s.required?.includes(k)}
          />
        ))}
      </fieldset>
    );
  if (s.type === "array")
    return (
      <fieldset>
        <legend>{title}</legend>
        {error?.message && <small role="alert">{String(error.message)}</small>}
        {Array.from({ length: count }, (_, i) => (
          <Field
            key={i}
            name={`${name}.${i}`}
            schema={s.items || { type: "string" }}
            required
          />
        ))}
        <button
          type="button"
          onClick={() => setCount(count + 1)}
          disabled={count >= (s.maxItems || 100)}
        >
          + Agregar
        </button>
        {count > 0 && (
          <button
            type="button"
            onClick={() => {
              formArrayRemove();
            }}
          >
            Quitar última línea
          </button>
        )}
      </fieldset>
    );
  return (
    <label className={s.type === "boolean" ? "checkbox" : "field"}>
      {title}
      {required && s.type !== "boolean" ? " *" : ""}
      {s.format === "uuid" || name === "roleCode" ? (
        <ReferenceInput name={name} invalid={!!error} />
      ) : s.enum ? (
        <select {...register(name)} aria-invalid={!!error}>
          <option value="">Seleccionar…</option>
          {s.enum.map((v) => (
            <option key={v} value={v}>
              {enumLabels[v] || v}
            </option>
          ))}
        </select>
      ) : (
        <input
          {...register(name, {
            valueAsNumber: s.type === "number" || s.type === "integer",
          })}
          type={
            s.type === "boolean"
              ? "checkbox"
              : s.type === "number" || s.type === "integer"
                ? "number"
                : s.format === "date"
                  ? "date"
                  : s.format === "email"
                    ? "email"
                    : /password/i.test(name)
                      ? "password"
                      : "text"
          }
          inputMode={s.inputMode}
          aria-describedby={s.description ? descriptionId : undefined}
          step="any"
          autoComplete={/password/i.test(name) ? "new-password" : "off"}
          aria-invalid={!!error}
          readOnly={name === "version"}
          maxLength={s.maxLength}
        />
      )}{" "}
      {s.description && <small id={descriptionId}>{s.description}</small>}
      {error?.message && <small role="alert">{String(error.message)}</small>}
    </label>
  );
}
export function SchemaForm({
  schema,
  defaults,
  onSubmit,
  busy,
  submit = "Continuar",
}: {
  schema: Schema;
  defaults?: Record<string, unknown>;
  onSubmit: (v: Record<string, unknown>) => void | Promise<void>;
  busy?: boolean;
  submit?: string;
}) {
  const submitting = useRef(false);
  const form = useForm({
    defaultValues: defaults || {},
    shouldUnregister: true,
  });
  const s = resolve(schema);
  return (
    <FormProvider {...form}>
      <form
        onSubmit={form.handleSubmit(async (v) => {
          if (busy || submitting.current) return;
          for (const [key, value] of Object.entries(s.properties || {})) {
            if (resolve(value).type === "array" && v[key] === undefined)
              v[key] = [];
          }
          form.clearErrors();
          const result = validator(s).safeParse(v);
          if (!result.success) {
            result.error.issues.forEach((e) =>
              form.setError(e.path.join("."), {
                message:
                  "Revisa este campo: valor requerido o formato inválido.",
              }),
            );
            return;
          }
          submitting.current = true;
          try {
            await onSubmit(result.data as Record<string, unknown>);
          } finally {
            submitting.current = false;
          }
        })}
      >
        <div className="form-grid">
          {Object.entries(s.properties || {})
            .filter(([k]) => k !== "requestId")
            .map(([k, v]) => (
              <Field
                key={k}
                name={k}
                schema={v}
                required={s.required?.includes(k)}
              />
            ))}
        </div>
        <button className="primary" disabled={busy}>
          {busy ? "Procesando…" : submit}
        </button>
      </form>
    </FormProvider>
  );
}
