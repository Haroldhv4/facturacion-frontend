import { describe, it, expect } from "vitest";
import { paths, resolve, validator } from "./model";
import { modules, allowed } from "./modules";
describe("contratos y permisos", () => {
  it("todas las acciones existen en OpenAPI", () => {
    for (const m of modules)
      for (const a of m.actions)
        expect(paths[a.path]?.[a.method]).toBeDefined();
  });
  it("cubre todas las operaciones excepto autenticación y contexto centralizados", () => {
    const exposed = new Set(
      modules.flatMap((m) =>
        m.actions.map((a) => paths[a.path][a.method].operationId),
      ),
    );
    const specializedSri = [
      "certificateStatus", "configuration", "sign",
      "queryAuthorization", "processing", "attempts", "ridePdf",
    ];
    const operations = Object.values(paths).flatMap((ops) => Object.values(ops));
    for (const op of operations)
      expect(
        exposed.has(op.operationId) ||
        ["login", "refresh", "logout", "contexts"].includes(op.operationId) ||
        specializedSri.includes(op.operationId),
      ).toBe(true);
    for (const id of specializedSri)
      expect(operations.some((op) => op.operationId === id)).toBe(true);
  });
  it("direcciones e invitaciones no usan el esquema de proveedores", () => {
    const address = resolve(
      paths["/api/v1/companies/{company}/customers/{customer}/addresses"].post
        .requestBody!.content["application/json"].schema,
    );
    expect(address.properties?.label).toBeDefined();
    expect(address.properties?.identification).toBeUndefined();
    const invite = resolve(
      paths["/api/v1/companies/{company}/invitations"].post.requestBody!
        .content["application/json"].schema,
    );
    expect(Object.keys(invite.properties!)).toEqual(["email"]);
  });
  it("valida importes positivos e identificadores", () => {
    expect(
      validator({ type: "number", exclusiveMinimum: 0 }).safeParse(0).success,
    ).toBe(false);
    expect(
      validator({ type: "string", format: "uuid" }).safeParse("other").success,
    ).toBe(false);
  });
  it("distingue compras de ventas y permisos de escritura", () => {
    const a = modules
      .find((m) => m.id === "documents")!
      .actions.find((a) => a.method === "post")!;
    expect(allowed(a, ["commercial:read"], "SALE")).toBe(false);
    expect(allowed(a, ["purchase:write"], "PURCHASE")).toBe(true);
    expect(allowed(a, ["purchase:write"], "SALE")).toBe(false);
  });
  it("no concede acceso por rol inexistente", () => {
    const a = modules.find((m) => m.id === "users")!.actions[0];
    expect(allowed(a, [])).toBe(false);
    expect(allowed(a, ["user:manage"])).toBe(true);
  });
});
it("acepta null del backend solo en propiedades opcionales", () => {
  const schema = {
    type: "object",
    required: ["name"],
    properties: {
      name: { type: "string" },
      address: { type: "string", maxLength: 300 },
    },
  };
  expect(validator(schema).parse({ name: "Sucursal", address: null })).toEqual({
    name: "Sucursal",
    address: undefined,
  });
  expect(
    validator(schema).safeParse({ name: null, address: null }).success,
  ).toBe(false);
});
