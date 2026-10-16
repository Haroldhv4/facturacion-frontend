import { useState, useSyncExternalStore, useEffect } from "react";
import {
  NavLink,
  Routes,
  Route,
  Navigate,
  useNavigate,
} from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  LayoutDashboard,
  Building2,
  LogOut,
  Sun,
  Moon,
  Menu,
  ArrowUpRight,
  ShieldCheck,
} from "lucide-react";
import { login, logout, session, request } from "./api/client";
import { SchemaForm } from "./Form";
import { modules } from "./modules";
import { ErrorBox, Workspace } from "./Workspace";
import { CompanyRecovery } from "./CompanyRecovery";
import { today, money } from "./model";
import type { components } from "./api/generated";
type Company = components["schemas"]["CompanyContext"];
type Branch = components["schemas"]["BranchResponse"];
export default function App() {
  const tokens = useSyncExternalStore(session.subscribe, session.get);
  const qc = useQueryClient();
  useEffect(() => {
    if (!tokens) qc.clear();
  }, [tokens, qc]);
  return tokens ? <Shell /> : <Login />;
}
function Login() {
  const [error, setError] = useState<unknown>();
  const [busy, setBusy] = useState(false);
  return (
    <main className="login">
      <section className="login-story">
        <a className="brand" href="/">
          a
          <span>
            actúa<span className="brand-dot">.</span>
          </span>
        </a>
        <span className="eyebrow">GESTIÓN EMPRESARIAL · ECUADOR</span>
        <h1>
          Tu negocio,
          <br />
          en perspectiva.
        </h1>
        <p>
          Conecta tus operaciones, organiza tu equipo y lleva el control de cada
          decisión.
        </p>
        <div className="story-art">
          <div className="orbit" />
          <div className="art-card">
            <ShieldCheck size={28} />
            <h3>
              Un solo espacio.
              <br />
              Todas tus operaciones.
            </h3>
            <span>Empresas · Sucursales · Finanzas</span>
          </div>
        </div>
        <footer>Diseñado para el siguiente paso de tu empresa.</footer>
      </section>
      <section className="login-form">
        <div>
          <span className="eyebrow">BIENVENIDO A ACTÚA</span>
          <h2>Inicia sesión</h2>
          <p>Ingresa con tu cuenta empresarial para continuar.</p>
          <SchemaForm
            schema={{
              type: "object",
              required: ["email", "password"],
              properties: {
                email: { type: "string", format: "email", maxLength: 254 },
                password: { type: "string", maxLength: 72 },
              },
            }}
            busy={busy}
            submit="Entrar a mi espacio →"
            onSubmit={async (v) => {
              setBusy(true);
              setError(undefined);
              try {
                await login(String(v.email), String(v.password));
              } catch (e) {
                setError(e);
              } finally {
                setBusy(false);
              }
            }}
          />
          {error != null && <ErrorBox error={error} />}
          <p className="hint">
            ¿Necesitas acceso? Contacta al administrador de tu empresa. La
            recuperación por correo aún no está disponible.
          </p>
          <div className="secure">
            <ShieldCheck size={17} /> Sesión privada · Los tokens se conservan
            solo en memoria
          </div>
        </div>
      </section>
    </main>
  );
}
function Shell() {
  const [company, setCompany] = useState("");
  const [branch, setBranch] = useState("");
  const [branchDraft, setBranchDraft] = useState("");
  const [branchPage, setBranchPage] = useState(0);
  const [dark, setDark] = useState(false);
  const [menu, setMenu] = useState(false);
  const [logoutError, setLogoutError] = useState<unknown>();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const companies = useQuery({
    queryKey: ["companies"],
    queryFn: ({ signal }) =>
      request<Company[]>("/api/v1/me/companies", { signal }),
    retry: false,
  });
  const selected = companies.data?.find((c) => c.id === company);
  const permissions = selected?.permissions || [];
  const branches = useQuery({
    queryKey: ["branches", company, branchPage],
    queryFn: ({ signal }) =>
      request<{ content: Branch[]; totalElements: number }>(
        `/api/v1/companies/${company}/branches?page=${branchPage}&size=100`,
        { signal },
      ),
    enabled: !!company && permissions.includes("branch:read"),
    retry: false,
  });
  const changeCompany = async (value: string) => {
    await qc.cancelQueries();
    qc.removeQueries({ predicate: (q) => q.queryKey[0] !== "companies" });
    setCompany(value);
    setBranch("");
    setBranchDraft("");
    setBranchPage(0);
    navigate("/");
  };
  return (
    <div className={dark ? "app dark" : "app"}>
      <a className="skip" href="#main">
        Saltar al contenido
      </a>
      <aside className={menu ? "sidebar open" : "sidebar"}>
        <a className="brand" href="/">
          a
          <span>
            actúa<span className="brand-dot">.</span>
          </span>
        </a>
        <div className="workspace-label">TU ESPACIO DE TRABAJO</div>
        <nav aria-label="Navegación principal">
          <NavLink to="/" end onClick={() => setMenu(false)}>
            <LayoutDashboard size={18} /> Vista general
          </NavLink>
          {["Relaciones", "Operaciones", "Finanzas", "Administración"].map(
            (group) => (
              <div key={group}>
                <h3>{group}</h3>
                {modules
                  .filter(
                    (m) =>
                      m.group === group &&
                      (m.id === "organization" ||
                        !m.permission ||
                        permissions.includes(m.permission) ||
                        (m.id === "documents" &&
                          permissions.includes("purchase:read"))),
                  )
                  .map((m) => (
                    <NavLink
                      key={m.id}
                      to={"/" + m.id}
                      onClick={() => setMenu(false)}
                    >
                      <span className="nav-mark" />
                      {m.title}
                    </NavLink>
                  ))}
              </div>
            ),
          )}
        </nav>
        <div className="sidebar-foot">
          <span className="live-dot" /> Ecuador · USD
          <small>Gestión conectada a tu empresa</small>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <button
            className="icon mobile-menu"
            aria-label="Abrir navegación"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            <Menu size={21} />
          </button>
          <Building2 size={19} />
          <label className="sr-only" htmlFor="company">
            Empresa
          </label>
          <select
            id="company"
            value={company}
            onChange={(e) => void changeCompany(e.target.value)}
          >
            <option value="">Seleccionar empresa</option>
            {companies.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.legalName}
              </option>
            ))}
          </select>
          <label className="sr-only" htmlFor="branch">
            Sucursal
          </label>
          {permissions.includes("branch:read") ? (
            <select
              id="branch"
              value={branch}
              onChange={(e) => {
                void qc.cancelQueries();
                setBranch(e.target.value);
              }}
            >
              <option value="">Seleccionar sucursal</option>
              {branches.data?.content
                .filter((b) => b.status === "ACTIVE")
                .map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code} · {b.name}
                  </option>
                ))}
            </select>
          ) : (
            <input
              id="branch"
              placeholder="UUID de sucursal asignada"
              aria-label="Sucursal"
              title="Introduce el UUID de tu sucursal asignada y sal del campo. Tu rol no permite listar sucursales; el servidor verifica la asignación."
              value={branchDraft}
              onChange={(e) => {
                setBranchDraft(e.target.value);
                setBranch("");
              }}
              onBlur={() => {
                if (
                  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
                    branchDraft,
                  )
                ) {
                  void qc.cancelQueries();
                  setBranch(branchDraft);
                }
              }}
            />
          )}
          {branches.data && branches.data.totalElements > 100 && (
            <button
              onClick={() => {
                setBranch("");
                setBranchDraft("");
                setBranchPage(
                  (branchPage + 1) * 100 >= branches.data!.totalElements
                    ? 0
                    : branchPage + 1,
                );
              }}
            >
              Más sucursales
            </button>
          )}
          <div className="topbar-spacer" />
          <button
            className="icon"
            aria-label={dark ? "Modo claro" : "Modo oscuro"}
            onClick={() => setDark(!dark)}
          >
            {dark ? <Sun size={19} /> : <Moon size={19} />}
          </button>
          <button
            className="icon"
            aria-label="Cerrar sesión"
            onClick={() => void logout().catch(setLogoutError)}
          >
            <LogOut size={19} />
          </button>
        </header>
        <main id="main" tabIndex={-1}>
          {companies.isError && <ErrorBox error={companies.error} />}{" "}
          {branches.isError && <ErrorBox error={branches.error} />}{" "}
          {logoutError != null && <ErrorBox error={logoutError} />}
          <Routes>
            <Route
              path="/"
              element={
                <Dashboard
                  company={company}
                  branch={branch}
                  permissions={permissions}
                />
              }
            />
            {modules.map((module) => (
              <Route
                key={module.id}
                path={"/" + module.id}
                element={
                  company || ["account", "organization"].includes(module.id) ? (
                    <>
                      <Workspace
                        key={company + branch + module.id}
                        module={module}
                        company={company}
                        branch={branch}
                        permissions={permissions}
                      />
                      {module.id === "organization" && <CompanyRecovery />}
                    </>
                  ) : (
                    <div className="empty">
                      <h1>Selecciona una empresa</h1>
                      <p>Elige el contexto empresarial en la barra superior.</p>
                    </div>
                  )
                }
              />
            ))}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <footer className="main-footer">
          Actúa ERP <span>Información del contexto seleccionado · Ecuador</span>
        </footer>
      </div>
    </div>
  );
}
function Dashboard({
  company,
  branch,
  permissions,
}: {
  company: string;
  branch: string;
  permissions: string[];
}) {
  const [from, setFrom] = useState(today().slice(0, 8) + "01");
  const [to, setTo] = useState(today());
  const enabled =
    !!company && !!branch && permissions.includes("report:read") && from <= to;
  const query = useQuery({
    queryKey: ["dashboard", company, branch, from, to],
    queryFn: ({ signal }) =>
      request<components["schemas"]["Totals"]>(
        `/api/v1/companies/${company}/reports/totals?branchId=${branch}&kind=SALE&from=${from}&to=${to}`,
        { signal },
      ),
    enabled,
    retry: false,
  });
  return (
    <>
      <header className="page-title">
        <div>
          <span className="eyebrow">TU NEGOCIO, EN TIEMPO REAL</span>
          <h1>Vista general</h1>
          <p>Un panorama claro para tomar mejores decisiones.</p>
        </div>
        <NavLink className="primary link-button" to="/documents">
          Ir a operaciones <ArrowUpRight size={16} />
        </NavLink>
      </header>
      <section className="welcome">
        <div>
          <span className="eyebrow">CADA DECISIÓN CUENTA</span>
          <h2>
            Todo empieza con
            <br />
            una buena perspectiva.
          </h2>
          <p>Consulta tus resultados y mantén tus operaciones al día.</p>
        </div>
        <div className="welcome-symbol">
          a<span>↗</span>
        </div>
      </section>
      <div className="section-header">
        <h2>Resumen de ventas</h2>
        <div className="date-range">
          <label>
            Desde
            <input
              aria-label="Desde"
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </label>
          <label>
            Hasta
            <input
              aria-label="Hasta"
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </label>
        </div>
      </div>
      {!company || !branch ? (
        <div className="info">
          Selecciona empresa y sucursal para consultar indicadores reales.
        </div>
      ) : !permissions.includes("report:read") ? (
        <div className="info">Tu rol no incluye acceso a reportes.</div>
      ) : null}
      {query.isError && <ErrorBox error={query.error} />}
      <div className="metrics">
        {[
          ["total", "Ventas confirmadas"],
          ["paid", "Pagos registrados"],
          ["balance", "Saldo pendiente"],
          ["documents", "Documentos"],
        ].map(([key, title]) => (
          <section className="metric" key={key}>
            <span>{title}</span>
            <strong>
              {query.isFetching
                ? "…"
                : query.data
                  ? key === "documents"
                    ? query.data.documents
                    : money(
                        Number(query.data[key as keyof typeof query.data] || 0),
                      )
                  : "—"}
            </strong>
            <small>
              {query.data ? "Período seleccionado" : "Sin datos consultados"}
            </small>
          </section>
        ))}
      </div>
      <div className="section-header">
        <h2>Tu centro de operaciones</h2>
        <span>Accesos rápidos</span>
      </div>
      <div className="quick-grid">
        {modules
          .filter((m) => m.permission && permissions.includes(m.permission))
          .slice(0, 6)
          .map((m) => (
            <NavLink className="quick-card" key={m.id} to={"/" + m.id}>
              <span className="quick-icon">{m.title.charAt(0)}</span>
              <h3>{m.title}</h3>
              <p>{m.description}</p>
              <ArrowUpRight size={20} />
            </NavLink>
          ))}
      </div>
      <section className="panel">
        <h2>Primeros pasos</h2>
        <p>
          Configura la empresa y las sucursales, asigna roles, completa tu
          catálogo y registra las existencias iniciales. Luego podrás crear y
          confirmar tus documentos.
        </p>
        <NavLink to="/organization">Administrar empresa →</NavLink>
      </section>
    </>
  );
}
