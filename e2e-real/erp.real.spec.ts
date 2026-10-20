import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import {
  API,
  base,
  key,
  day,
  login,
  nav,
  context,
  fields,
  operation,
  seed,
  ruc,
  email,
  password,
} from "./helpers";

test.describe("Aceptación HTTP real @real", () => {
  test("organización, edición, validación, persistencia, aislamiento y accesibilidad", async ({
    page,
    request,
  }) => {
    const session = await login(page);
    const api = new API(request, session.accessToken);
    await nav(page, "Empresa y sucursales");
    const company = await operation(
      page,
      "Crear empresa",
      { ruc: ruc(), legalName: "Empresa sintética UI" },
      "/companies",
    );
    await expect(page.locator('[name="legalName"]').first()).toHaveValue("");
    await context(page, company.id);
    await nav(page, "Empresa y sucursales");
    await page
      .getByRole("button", { name: "Nueva sucursal", exact: true })
      .click();
    const code = page.getByLabel(/Código de establecimiento SRI/);
    await code.fill("A01");
    await fields(page, { name: "Sucursal sintética" });
    await page.getByRole("button", { name: "Revisar operación" }).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    const branch = await operation(
      page,
      "Nueva sucursal",
      { code: "001", name: "Sucursal sintética" },
      "/branches",
    );
    expect(branch.code).toBe("001");
    await expect(code).toHaveValue("");
    await expect(
      page.getByRole("cell", { name: "Sucursal sintética", exact: true }),
    ).toBeVisible();
    await page.getByLabel("Sucursal", { exact: true }).selectOption(branch.id);
    await page
      .getByRole("button", { name: "Consultar sucursales", exact: true })
      .click();
    await page.getByRole("button", { name: "Consultar", exact: true }).click();
    await page
      .getByRole("button", { name: "Seleccionar", exact: true })
      .click();
    await operation(
      page,
      "Editar sucursal",
      { name: "Sucursal editada" },
      "/branches/" + branch.id,
      "PUT",
    );
    expect(
      (await api.call("GET", "/companies/" + company.id + "/branches"))
        .content[0].name,
    ).toBe("Sucursal editada");
    await page
      .getByRole("button", { name: "Consultar empresa", exact: true })
      .click();
    await page.getByRole("button", { name: "Consultar", exact: true }).click();
    await page
      .getByRole("button", { name: "Seleccionar", exact: true })
      .click();
    await operation(
      page,
      "Editar empresa",
      { legalName: "Empresa editada UI" },
      "/companies/" + company.id,
      "PUT",
    );
    expect((await api.call("GET", "/companies/" + company.id)).legalName).toBe(
      "Empresa editada UI",
    );

    await nav(page, "Clientes");
    const values = {
      personType: "NATURAL",
      identificationType: "PASSPORT",
      identification: "QA-" + key().slice(0, 8),
      legalName: "Cliente persistido",
      status: "ACTIVE",
    };
    const customer = await operation(
      page,
      "Nuevo cliente",
      values,
      "/customers",
    );
    await expect(page.locator('[name="legalName"]')).toHaveValue("");
    await expect(
      page.getByRole("cell", { name: "Cliente persistido", exact: true }),
    ).toBeVisible();
    // A real duplicate from PostgreSQL must preserve the form.
    await page
      .getByRole("button", { name: "Nuevo cliente", exact: true })
      .click();
    await fields(page, values);
    const conflict = page.waitForResponse(
      (r) => r.url().endsWith("/customers") && r.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Revisar operación" }).click();
    await page.getByRole("button", { name: "Confirmar operación" }).click();
    expect((await conflict).status()).toBe(409);
    await expect(page.locator('[name="legalName"]')).toHaveValue(
      values.legalName,
    );
    await expect(page.getByRole("alert")).toBeVisible();

    await page.reload();
    await expect(
      page.getByRole("button", { name: /Entrar a mi espacio/ }),
    ).toBeVisible();
    await login(page);
    await context(page, company.id, branch.id);
    await nav(page, "Clientes");
    await page.getByRole("button", { name: "Consultar", exact: true }).click();
    await expect(
      page.getByRole("cell", { name: "Cliente persistido", exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Seleccionar", exact: true })
      .click();
    await operation(
      page,
      "Editar cliente",
      { legalName: "Cliente editado" },
      "/customers/" + customer.id,
      "PUT",
    );
    await expect(page.locator('[name="legalName"]')).toHaveValue(
      "Cliente editado",
    );
    expect(
      (
        await api.call(
          "GET",
          "/companies/" + company.id + "/customers/" + customer.id,
        )
      ).legalName,
    ).toBe("Cliente editado");

    const other = await api.call("POST", "/companies", {
      ruc: ruc(),
      legalName: "Otra empresa sintética",
    });
    await page.reload();
    await login(page);
    await context(page, other.id);
    await nav(page, "Clientes");
    await page.getByRole("button", { name: "Consultar", exact: true }).click();
    await expect(page.getByText("No hay registros")).toBeVisible();
    await expect(
      page.getByText("Cliente editado", { exact: true }),
    ).toHaveCount(0);
    expect(
      (
        await api.response(
          "GET",
          "/companies/" + other.id + "/customers/" + customer.id,
        )
      ).status(),
    ).toBe(404);
    const accessibility = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    expect(accessibility.violations).toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
    expect(
      await page.evaluate(() =>
        Object.keys(localStorage)
          .concat(Object.keys(sessionStorage))
          .filter((k) => /token|password/i.test(k)),
      ),
    ).toEqual([]);
    await page.getByRole("button", { name: "Cerrar sesión" }).click();
    await expect(
      page.getByRole("button", { name: /Entrar a mi espacio/ }),
    ).toBeVisible();
  });

  test("catálogo a compra, inventario, cotización/pedido/venta, pagos, reportes y SRI offline", async ({
    page,
    request,
  }) => {
    const auth = await login(page);
    const api = new API(request, auth.accessToken);
    const { company, branch, root } = await seed(api);
    // Re-login obtains the freshly persisted company directory; no mocks or storage injection.
    await page.reload();
    await login(page);
    await context(page, company.id, branch.id);
    await nav(page, "Proveedores");
    const supplier = await operation(
      page,
      "Nuevo proveedor",
      {
        identificationType: "PASSPORT",
        identification: "QA-SUPPLIER",
        legalName: "Proveedor sintético",
      },
      "/suppliers",
    );
    await nav(page, "Clientes");
    const customer = await operation(
      page,
      "Nuevo cliente",
      {
        personType: "NATURAL",
        identificationType: "PASSPORT",
        identification: "QA-BUYER",
        legalName: "Comprador sintético",
        address: "Dirección de prueba",
      },
      "/customers",
    );
    await nav(page, "Productos");
    const category = await operation(
      page,
      "Crear categoría / unidad",
      { kind: "categories", code: "QA", name: "Categoría QA" },
      "/catalog/lookups/categories",
    );
    const unit = await operation(
      page,
      "Crear categoría / unidad",
      { kind: "units", code: "UNIT", name: "Unidad QA" },
      "/catalog/lookups/units",
    );
    const tax = await operation(
      page,
      "Nuevo impuesto",
      {
        code: "SYNTHETIC_ZERO",
        name: "Fixture IVA cero",
        sriTaxCode: "2",
        sriPercentageCode: "0",
        rate: 0,
        validFrom: "2000-01-01",
      },
      "/catalog/tax-rates",
    );
    const product = await operation(
      page,
      "Nuevo producto",
      {
        sku: "QA-PRODUCT",
        name: "Producto QA",
        kind: "PRODUCT",
        categoryId: category.id,
        unitId: unit.id,
        price: 10,
        "taxRateIds.0": tax.id,
      },
      "/catalog/products",
    );
    expect(
      (await api.call("GET", root + "/catalog/products/" + product.id)).price,
    ).toBe(10);
    await page
      .getByRole("button", { name: "Seleccionar", exact: true })
      .click();
    await operation(
      page,
      "Editar producto",
      { name: "Producto editado" },
      "/catalog/products/" + product.id,
      "PUT",
    );
    expect(
      (await api.call("GET", root + "/catalog/products/" + product.id)).name,
    ).toBe("Producto editado");
    const service = await operation(
      page,
      "Nuevo producto",
      {
        sku: "QA-SERVICE",
        name: "Servicio QA",
        kind: "SERVICE",
        categoryId: category.id,
        unitId: unit.id,
        price: 5,
        "taxRateIds.0": tax.id,
      },
      "/catalog/products",
    );
    expect(
      (await api.call("GET", root + "/catalog/products/" + service.id)).kind,
    ).toBe("SERVICE");
    await nav(page, "Inventario");
    const warehouse = await operation(
      page,
      "Nueva bodega",
      { code: "MAIN", name: "Bodega QA" },
      "/inventory/warehouses",
    );
    const target = await operation(
      page,
      "Nueva bodega",
      { code: "SECOND", name: "Bodega destino" },
      "/inventory/warehouses",
    );
    await operation(
      page,
      "Ajustar existencias",
      {
        warehouse: warehouse.id,
        productId: product.id,
        delta: 2,
        unitCost: 10,
        reason: "Ajuste sintético",
      },
      "/adjustments",
    );
    await operation(
      page,
      "Transferir entre bodegas",
      {
        sourceWarehouseId: warehouse.id,
        targetWarehouseId: target.id,
        productId: product.id,
        quantity: 1,
        reason: "Transferencia sintética",
      },
      "/inventory/transfers",
    );
    expect(
      (
        await api.call(
          "GET",
          root + "/inventory/warehouses/" + target.id + "/stock",
        )
      )[0].quantity,
    ).toBe(1);
    await nav(page, "Compras y ventas");
    const docFields = {
      warehouseId: warehouse.id,
      partyId: supplier.id,
      kind: "PURCHASE",
      "lines.0.productId": product.id,
      "lines.0.quantity": 5,
      "lines.0.unitPrice": 10,
      "lines.0.discount": 0,
    };
    const purchase = await operation(
      page,
      "Nuevo documento",
      docFields,
      "/documents",
    );
    await operation(
      page,
      "Confirmar documento",
      { id: purchase.id },
      "/confirm",
    );
    const received = await operation(
      page,
      "Recibir mercadería",
      {
        id: purchase.id,
        "lines.0.lineId": purchase.lines[0].id,
        "lines.0.quantity": 5,
      },
      "/receipts",
    );
    expect(received.status).toBe("RECEIVED");
    const quote = await operation(
      page,
      "Nuevo documento",
      {
        ...docFields,
        kind: "QUOTE",
        partyId: customer.id,
        "lines.0.quantity": 2,
      },
      "/documents",
    );
    await operation(page, "Confirmar documento", { id: quote.id }, "/confirm");
    const order = await operation(
      page,
      "Convertir documento",
      { id: quote.id, targetKind: "ORDER" },
      "/convert",
    );
    await operation(page, "Confirmar documento", { id: order.id }, "/confirm");
    const sale = await operation(
      page,
      "Convertir documento",
      { id: order.id, targetKind: "SALE" },
      "/convert",
    );
    await operation(page, "Confirmar documento", { id: sale.id }, "/confirm");
    expect(
      (
        await api.call(
          "GET",
          root + "/inventory/warehouses/" + warehouse.id + "/stock",
        )
      )[0].quantity,
    ).toBe(4);
    const ledger = await api.call(
      "GET",
      root + "/inventory/warehouses/" + warehouse.id + "/kardex/" + product.id,
    );
    expect(ledger.length).toBe(4);

    await nav(page, "Pagos");
    const method = await operation(
      page,
      "Nuevo método",
      { code: "QA", name: "Método sintético", sriCode: "01" },
      "/payments/methods",
    );
    const paymentRequest = page.waitForRequest(
      (r) =>
        r.method() === "POST" &&
        r.url().endsWith("/payments/documents/" + sale.id),
    );
    const payment = await operation(
      page,
      "Registrar pago",
      {
        document: sale.id,
        methodId: method.id,
        amount: 7,
        reference: "Pago QA",
      },
      "/payments/documents/" + sale.id,
    );
    const body = (await paymentRequest).postDataJSON();
    const replay = await api.call(
      "POST",
      root + "/payments/documents/" + sale.id,
      body,
    );
    expect(replay.id).toBe(payment.id);
    expect(
      (await api.call("GET", root + "/documents/" + sale.id)).balance,
    ).toBe(13);
    expect(
      (
        await api.response("POST", root + "/payments/documents/" + sale.id, {
          ...body,
          amount: 8,
        })
      ).status(),
    ).toBe(409);
    expect(
      (
        await api.response("POST", root + "/payments/documents/" + sale.id, {
          ...body,
          requestId: key(),
          amount: 14,
        })
      ).status(),
    ).toBe(409);
    await operation(
      page,
      "Registrar pago",
      { document: sale.id, methodId: method.id, amount: 13 },
      "/payments/documents/" + sale.id,
    );
    expect(
      (await api.call("GET", root + "/documents/" + sale.id)).balance,
    ).toBe(0);
    await operation(
      page,
      "Reversar pago",
      { id: payment.id, reason: "Reverso sintético" },
      "/payments/" + payment.id + "/void",
    );
    expect(
      (await api.call("GET", root + "/documents/" + sale.id)).balance,
    ).toBe(7);
    const totals = await api.call(
      "GET",
      root +
        "/reports/totals?branchId=" +
        branch.id +
        "&kind=SALE&from=" +
        day() +
        "&to=" +
        day(),
    );
    expect(totals).toMatchObject({
      total: 20,
      paid: 13,
      balance: 7,
      documents: 1,
    });
    await nav(page, "Reportes");
    await fields(page, { from: day(), to: day(), kind: "SALE" });
    await page.getByRole("button", { name: "Consultar", exact: true }).click();
    await expect(page.locator(".results tbody tr")).toHaveCount(1);
    for (const report of ["products", "parties", "taxes"]) {
      expect(
        (
          await api.call(
            "GET",
            root +
              "/reports/" +
              report +
              "?branchId=" +
              branch.id +
              "&kind=SALE&from=" +
              day() +
              "&to=" +
              day(),
          )
        ).length,
      ).toBe(1);
    }
    await nav(page, "Facturación SRI");
    await operation(
      page,
      "Configurar emisión",
      {
        environment: 1,
        emissionPoint: "001",
        matrixAddress: "Matriz sintética",
        branchAddress: "Sucursal sintética",
        accountingRequired: false,
        providerRuc: company.ruc,
        fiscalProfile: "GENERAL_NON_SPECIAL_NON_WITHHOLDING",
        fiscalValidFrom: "2026-01-01",
      },
      "/configuration",
      "PUT",
    );
    const issuance = page.waitForRequest(
      (r) => r.method() === "POST" && r.url().endsWith("/sri/invoices"),
    );
    const invoice = await operation(
      page,
      "Generar factura",
      { saleId: sale.id, environment: 1, paymentMethodId: method.id },
      "/sri/invoices",
    );
    expect(invoice.status).toBe("GENERATED");
    expect(invoice.accessKey).toMatch(/^\d{49}$/);
    expect(
      (
        await api.call(
          "POST",
          root + "/sri/invoices",
          (await issuance).postDataJSON(),
        )
      ).id,
    ).toBe(invoice.id);
    const xml = await api.response(
      "GET",
      root + "/sri/invoices/" + invoice.id + "/artifacts/GENERATED",
    );
    expect(xml.ok()).toBeTruthy();
    expect(await xml.text()).toContain("<ambiente>1</ambiente>");
    await page
      .getByRole("button", { name: "Descargar XML", exact: true })
      .click();
    await fields(page, { id: invoice.id, type: "GENERATED" });
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Consultar", exact: true }).click();
    expect((await download).suggestedFilename()).toBe("comprobante.xml");
    expect(
      (
        await api.response(
          "GET",
          root + "/sri/invoices/" + invoice.id + "/ride",
        )
      ).ok(),
    ).toBeFalsy();
    const audit = await api.call("GET", root + "/audit?size=100");
    expect(
      audit.content.some((e: any) => e.operation === "payment.post"),
    ).toBeTruthy();
    const concurrent = await Promise.all(
      [1, 2].map(() =>
        api.response(
          "POST",
          root + "/inventory/warehouses/" + warehouse.id + "/adjustments",
          {
            requestId: key(),
            productId: product.id,
            delta: -3,
            unitCost: 10,
            reason: "Concurrencia sintética",
          },
        ),
      ),
    );
    expect(concurrent.map((r) => r.status()).sort()).toEqual([200, 409]);
    expect(
      (
        await api.call(
          "GET",
          root + "/inventory/warehouses/" + warehouse.id + "/stock",
        )
      )[0].quantity,
    ).toBe(1);
    const other = await seed(api);
    for (const resource of [
      "/catalog/products/" + product.id,
      "/suppliers/" + supplier.id,
      "/documents/" + sale.id,
      "/payments/documents/" + sale.id,
      "/inventory/warehouses/" + warehouse.id + "/stock",
      "/sri/invoices/" + invoice.id,
    ]) {
      expect(
        (await api.response("GET", other.root + resource)).status(),
        resource,
      ).toBe(404);
    }
  });

  test("roles, membresía, sucursal, HTTP inválido y renovación/revocación reales", async ({
    page,
    request,
  }) => {
    const auth = await login(page);
    const api = new API(request, auth.accessToken);
    const { company, branch, root } = await seed(api);
    const second = await api.call("POST", root + "/branches", {
      code: "002",
      name: "Sin asignación",
    });
    await page.reload();
    await login(page);
    await context(page, company.id, branch.id);
    await nav(page, "Usuarios y roles");
    const operatorEmail = "operator-" + key() + "@example.test";
    const operator = await operation(
      page,
      "Crear usuario",
      { email: operatorEmail, password, fullName: "Operador QA" },
      "/users",
    );
    const credentials = await api.call("POST", "/auth/login", {
      email: operatorEmail,
      password,
    });
    const limited = new API(request, credentials.accessToken);
    expect((await limited.response("GET", root + "/customers")).status()).toBe(
      403,
    );
    await operation(
      page,
      "Asignar rol",
      { user: operator.id, roleCode: "REPORT_VIEWER" },
      "/roles",
      "PUT",
    );
    await operation(
      page,
      "Asignar sucursal",
      { user: operator.id, branch: branch.id },
      "/branches/" + branch.id,
      "PUT",
    );
    const reportUrl = (b: string) =>
      root +
      "/reports/totals?branchId=" +
      b +
      "&kind=SALE&from=" +
      day() +
      "&to=" +
      day();
    expect((await limited.response("GET", reportUrl(branch.id))).status()).toBe(
      200,
    );
    expect((await limited.response("GET", reportUrl(second.id))).status()).toBe(
      403,
    );
    expect(
      (
        await limited.response("POST", root + "/customers", {
          personType: "NATURAL",
          identificationType: "PASSPORT",
          identification: "QA-DENIED",
          legalName: "Denied",
          status: "ACTIVE",
          version: 0,
        })
      ).status(),
    ).toBe(403);
    expect(
      (
        await api.response("POST", root + "/branches", {
          code: "ABC",
          name: "Invalid",
        })
      ).status(),
    ).toBe(400);
    expect((await request.get(base + "/api/v1/me/companies")).status()).toBe(
      401,
    );
    const renew = await request.post(base + "/api/v1/auth/refresh", {
      data: { refreshToken: credentials.refreshToken },
    });
    expect(renew.status()).toBe(200);
    const rotated = await renew.json();
    expect(rotated.accessToken).not.toBe(credentials.accessToken);
    expect(
      (
        await new API(request, rotated.accessToken).response(
          "GET",
          "/me/companies",
        )
      ).status(),
    ).toBe(200);
    expect(
      (
        await request.post(base + "/api/v1/auth/refresh", {
          data: { refreshToken: credentials.refreshToken },
        })
      ).status(),
    ).toBe(401);
    expect(
      (
        await new API(request, rotated.accessToken).response(
          "GET",
          "/me/companies",
        )
      ).status(),
    ).toBe(401);
    await page.getByRole("button", { name: "Cerrar sesión" }).click();
    await login(page, operatorEmail);
    await context(page, company.id, branch.id);
    await expect(
      page
        .getByRole("navigation")
        .getByRole("link", { name: "Usuarios y roles", exact: true }),
    ).toHaveCount(0);
    await page.goto("/users");
    await expect(
      page.getByRole("button", { name: "Crear usuario", exact: true }),
    ).toHaveCount(0);
    // Logout is separately verified against a server-issued session, not only UI state.
    const fresh = await request.post(base + "/api/v1/auth/login", {
      data: { email, password },
    });
    const freshTokens = await fresh.json();
    const logout = new API(request, freshTokens.accessToken);
    await logout.call("POST", "/auth/logout");
    expect((await logout.response("GET", "/me/companies")).status()).toBe(401);
  });
});
