"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { monthName, PRIORITY_COLORS, RiskGauge } from "./Analysis";
import QuickQuery from "./QuickQuery";

type Named = { name: string; value: number };
type Metrics = { indicadores: Record<string, { valor?: number | null; promedio?: number | null; mediana?: number | null; n: number; unidad: string }>; totalIncidencias: number; pendientes: number; overdueOpen: number; byStatus: Named[]; byCategory: Named[]; byPriority: Named[]; byArea: Array<Named & { pct: number }>; resolutionByCategory: Array<{ name: string; horas: number; n: number }>; trend: Named[]; trendUnit: string; monthly: Array<{ month: string; median: number; n: number }>; byTechnician: Array<{ tecnico: string; abiertas: number; vencidas: number }>; today: { registradas: number; cerradas: number } };
type Prediction = { riesgo: { valor: number; nivel: string }; pronostico: { mes: string; estimado: number; minimo: number; maximo: number; tendencia: string } | null; empleados: Array<{ codigo: string; nombre: string; probabilidad: number }> };
const STATUS_COLORS: Record<string, string> = { Abierto: "#2F6FDE", Asignado: "#7B5CD6", "En proceso": "#F5C400", Resuelto: "#00B894", Cerrado: "#9AA3B5" };
const hasValue = (value: number | null | undefined) => value != null && Number.isFinite(value);
const EMPTY = "Aún sin registros";
const dataValue = (value: number | null | undefined, unit: string) => !hasValue(value) ? EMPTY : unit === "min" ? `${value!.toFixed(1)} min` : `${value!.toFixed(1)}%`;
function startDefault() { const date = new Date(); date.setMonth(date.getMonth() - 12); return date.toISOString().slice(0, 10); }
function Donut({ data, colors }: { data: Named[]; colors: Record<string, string> }) {
  return data.length ? <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data} dataKey="value" nameKey="name" innerRadius="52%" outerRadius="82%" paddingAngle={1}>{data.map((d) => <Cell key={d.name} fill={colors[d.name] ?? "#5268c7"}/>)}</Pie><Tooltip/><Legend layout="vertical" align="right" verticalAlign="middle" iconType="square" wrapperStyle={{ fontSize: 12 }}/></PieChart></ResponsiveContainer> : <div className="empty">No hay incidencias en este periodo.</div>;
}
export default function Dashboard() {
  const [data, setData] = useState<Metrics | null>(null); const [error, setError] = useState(""); const [busy, setBusy] = useState(true); const [from, setFrom] = useState(startDefault); const [to, setTo] = useState(new Date().toISOString().slice(0, 10)); const [origin, setOrigin] = useState("todos");
  const [prediction, setPrediction] = useState<Prediction | null>(null);
  const load = useCallback(async () => { setBusy(true); setError(""); try { const query = new URLSearchParams({ desde: from, hasta: to }); if (origin !== "todos") query.set("origen", origin); const response = await fetch(`/api/indicadores?${query}`, { cache: "no-store" }); const json = await response.json(); if (!response.ok) throw new Error(json.error || "Error al cargar"); setData(json); } catch (e) { setError(e instanceof Error ? e.message : "No se pudo cargar el tablero."); } finally { setBusy(false); } }, [from, to, origin]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    void fetch("/api/analisis", { cache: "no-store" }).then((r) => r.ok ? r.json() : null).then((d) => d && setPrediction(d)).catch(() => {});
  }, []);
  const operation = data ? [
    ["Incidencias del periodo", String(data.totalIncidencias), "Registradas entre las fechas elegidas", ""],
    ["Pendientes", String(data.pendientes), "Abiertas, asignadas o en proceso", ""],
    ["Más de 24 h sin cierre", String(data.overdueOpen), "Requieren seguimiento", data.overdueOpen > 0 ? "red" : ""],
    ["Hoy", `${data.today.registradas} / ${data.today.cerradas}`, "Registradas / resueltas hoy", ""],
  ] : [];
  const kpis = data ? [
    ["Tiempo promedio de atención", dataValue(data.indicadores.I2.promedio, "min"), hasValue(data.indicadores.I2.promedio) ? `${data.indicadores.I2.n} cerradas · mediana ${dataValue(data.indicadores.I2.mediana, "min")}` : "Se calcula al resolver o cerrar incidencias", "", "Σ tiempos de atención de incidencias cerradas ÷ número de incidencias cerradas."],
    ["Tiempo de generación de reportes", dataValue(data.indicadores.I1.valor, "min"), hasValue(data.indicadores.I1.valor) ? `${data.indicadores.I1.n} reportes generados` : "Se registra al descargar un reporte", "/reportes", "Σ tiempos de generación ÷ número de reportes."],
    ["Consultas respondidas en ≤ 3 s", dataValue(data.indicadores.I3.valor, "%"), hasValue(data.indicadores.I3.valor) ? `${data.indicadores.I3.n} consultas al tablero` : "Se registra cada vez que se abre el tablero", "", "(Consultas actualizadas respondidas en ≤ 3 s ÷ total de consultas) × 100."],
    ["Precisión verificada", dataValue(data.indicadores.I4.valor, "%"), hasValue(data.indicadores.I4.valor) ? `${data.indicadores.I4.n} verificaciones` : "Registra una verificación en Verificaciones", "/verificaciones", "(Verificaciones con diferencia ≤ 1 % ÷ total de verificaciones) × 100."],
    ["Actividades a tiempo", dataValue(data.indicadores.I5.valor, "%"), hasValue(data.indicadores.I5.valor) ? `${data.indicadores.I5.n} actividades programadas` : "Programa actividades del equipo técnico", "/actividades", "(Actividades ejecutadas a tiempo ÷ actividades programadas no canceladas) × 100."],
    ["Acierto de la categoría sugerida", dataValue(data.indicadores.ML.valor, "%"), hasValue(data.indicadores.ML.valor) ? `${data.indicadores.ML.n} categorías confirmadas` : "Se calcula al confirmar categorías de incidencias nuevas", "/incidencias", "(Categorías sugeridas correctas ÷ categorías confirmadas) × 100."],
  ] : [];
  const trendLabel = (name: string) => data?.trendUnit === "día" ? name.slice(8, 10) : monthName(name);
  const grid3 = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 17, marginBottom: 17 } as const;
  return <>
    <div className="page-head"><div><h1>Tablero de operaciones</h1><div className="subtle">Estado de la mesa de ayuda e indicadores de desempeño del equipo técnico.</div></div></div>
    {error && <div className="alert" role="alert">{error}</div>}
    {data && data.overdueOpen > 0 && <div className="alert-strip"><span><strong>{data.overdueOpen} incidencias</strong> sin cierre hace más de 24 horas</span><Link href="/incidencias" className="btn danger">Ver incidencias</Link></div>}
    {busy && !data ? <div className="panel empty">Cargando tablero…</div> : data && <>
      <QuickQuery desde={from} hasta={to} origen={origin} onDesdeChange={setFrom} onHastaChange={setTo} onOrigenChange={setOrigin}/>
      <section className="cards" aria-label="Operación">{operation.map(([title, value, foot, tone]) => <article className="card" key={title}><div className="accent"/><div className="metric-label">{title}</div><div className="metric-value" style={tone === "red" ? { color: "#D63031" } : undefined}>{value}</div><div className="metric-foot">{foot}</div></article>)}</section>
      <div style={grid3}>
        <section className="panel"><h2>Incidencias por estado</h2><div className="chartbox">{<Donut data={data.byStatus} colors={STATUS_COLORS}/>}</div></section>
        <section className="panel"><h2>Incidencias por prioridad</h2><div className="chartbox"><Donut data={data.byPriority} colors={PRIORITY_COLORS}/></div></section>
        <section className="panel"><h2>Incidencias por categoría</h2><div className="chartbox">{data.byCategory.length ? <ResponsiveContainer width="100%" height="100%"><BarChart data={data.byCategory} layout="vertical" margin={{ top: 3, right: 12, left: 8, bottom: 3 }}><CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#edf0f5"/><XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} axisLine={false} tickLine={false}/><YAxis type="category" dataKey="name" width={118} tick={{ fontSize: 11 }} axisLine={false} tickLine={false}/><Tooltip/><Bar dataKey="value" name="Casos" fill="#5268c7" radius={[0,5,5,0]}/></BarChart></ResponsiveContainer> : <div className="empty">No hay incidencias en este periodo.</div>}</div></section>
      </div>
      <div className="grid2">
        <section className="panel"><h2>Tendencia de incidencias</h2><div className="panel-note">Registradas por {data.trendUnit}</div><div className="chartbox">{data.trend.length ? <ResponsiveContainer width="100%" height="100%"><AreaChart data={data.trend.map((t) => ({ ...t, label: trendLabel(t.name) }))} margin={{ top: 6, right: 8, left: -20, bottom: 2 }}><CartesianGrid strokeDasharray="3 3" stroke="#edf0f5"/><XAxis dataKey="label" tick={{ fontSize: 11 }} axisLine={false} tickLine={false}/><YAxis allowDecimals={false} tick={{ fontSize: 11 }} axisLine={false} tickLine={false}/><Tooltip labelFormatter={(_, p) => p?.[0]?.payload?.name ?? ""}/><Area type="monotone" dataKey="value" name="Incidencias" stroke="#2F6FDE" fill="#2F6FDE" fillOpacity={0.85} dot={{ r: 2.5 }}/></AreaChart></ResponsiveContainer> : <div className="empty">No hay incidencias en este periodo.</div>}</div></section>
        <section className="panel"><h2>Tiempo promedio de resolución por categoría</h2><div style={{ overflow: "auto", maxHeight: 290 }}>{data.resolutionByCategory.length ? <table className="data-table"><thead><tr><th>Categoría</th><th style={{ textAlign: "right" }}>Tiempo promedio</th></tr></thead><tbody>{data.resolutionByCategory.map((c) => <tr key={c.name}><td>{c.name}</td><td style={{ textAlign: "right" }}>{c.horas.toFixed(1)} horas</td></tr>)}</tbody></table> : <div className="empty">Aún no hay incidencias resueltas.</div>}</div></section>
      </div>
      <div style={{ marginBottom: 17 }}>
        <section className="panel"><div className="panel-head"><div><h2>Análisis predictivo</h2><div className="panel-note">Machine learning sobre el historial de incidencias</div></div><Link href="/analisis" className="btn gold">Ver análisis completo →</Link></div>{!prediction ? <div className="empty">Calculando…</div> : <div className="stack"><RiskGauge value={prediction.riesgo.valor} level={prediction.riesgo.nivel}/>{prediction.pronostico && <div><span style={{ fontSize: 28, fontWeight: 800, color: "#0B1E6D" }}>{prediction.pronostico.estimado}</span> <span>incidencias estimadas para {monthName(prediction.pronostico.mes)}</span><div className="subtle" style={{ fontSize: 12 }}>Rango {prediction.pronostico.minimo}–{prediction.pronostico.maximo} · tendencia {prediction.pronostico.tendencia}</div></div>}{prediction.empleados[0] && <div className="subtle">Mayor probabilidad de reportar en 30 días: <strong>{prediction.empleados[0].nombre}</strong> ({prediction.empleados[0].probabilidad.toFixed(0)} %)</div>}</div>}</section>
      </div>
      <h2 style={{ margin: "20px 0 10px" }}>Indicadores de desempeño</h2>
      <section className="cards" aria-label="Indicadores de desempeño">{kpis.map(([title, value, foot, href, formula]) => <article className="card" key={title}><div className="accent"/><div className="metric-label">{title}</div><div className="metric-value" style={value === EMPTY ? { fontSize: 18, color: "#6b7385" } : undefined}>{value}</div><div className="metric-foot">{href && value === EMPTY ? <Link href={href}>{foot} →</Link> : foot}</div><details style={{ marginTop: 8, fontSize: 12 }}><summary style={{ cursor: "pointer", color: "#2F6FDE" }}>¿Cómo se calcula?</summary><div className="subtle" style={{ marginTop: 6 }}>{formula}</div></details></article>)}</section>
      <div className="grid2">
        <section className="panel"><div className="panel-head"><div><h2>Mediana mensual de atención</h2><div className="panel-note">Minutos desde el registro hasta la resolución o cierre</div></div></div><div className="chartbox">{data.monthly.length ? <ResponsiveContainer width="100%" height="100%"><LineChart data={[...data.monthly].sort((a, b) => a.month.localeCompare(b.month))} margin={{ top: 5, right: 15, left: -17, bottom: 3 }}><CartesianGrid strokeDasharray="3 3" stroke="#edf0f5"/><XAxis dataKey="month" tick={{ fontSize: 11 }} axisLine={false} tickLine={false}/><YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false}/><Tooltip formatter={(value) => [`${Number(value).toFixed(1)} min`, "Mediana"]}/><Line type="monotone" dataKey="median" stroke="#10256f" strokeWidth={3} dot={{ r: 4, fill: "#f5c400", stroke: "#10256f", strokeWidth: 2 }}/></LineChart></ResponsiveContainer> : <div className="empty">Aún no hay incidencias resueltas en este periodo.</div>}</div></section>
        <section className="panel"><div className="panel-head"><div><h2>Pendientes por técnico</h2><div className="panel-note">Casos abiertos y con más de 24 h</div></div></div>{!data.byTechnician.length ? <div className="empty">No hay incidencias pendientes.</div> : <div style={{ overflowX: "auto", maxHeight: 260 }}><table className="data-table"><thead><tr><th>Técnico</th><th>Pendientes</th><th>+24 h</th></tr></thead><tbody>{data.byTechnician.map((row) => <tr key={row.tecnico}><td>{row.tecnico}</td><td>{row.abiertas}</td><td>{row.vencidas ? <span className="badge red">{row.vencidas}</span> : 0}</td></tr>)}</tbody></table></div>}</section>
      </div>
    </>}
  </>;
}
