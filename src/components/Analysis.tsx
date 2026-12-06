"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Area, CartesianGrid, Cell, ComposedChart, Legend, Line, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Forecast = { mes: string; estimado: number; minimo: number; maximo: number; tendencia: string; cambioMensualPct: number };
type Employee = { codigo: string; nombre: string; area: string; actuales: number; enElMes: number | null; ultimos90: number; probabilidad: number; proyeccion: string };
type Data = { meses: string[]; mes: string; riesgo: { valor: number; nivel: string; pendientes: number }; pronostico: Forecast | null; errorPronostico: number | null; serie: Array<{ mes: string; incidencias: number; dias: number }>; porPrioridad: Array<{ prioridad: string; n: number; pct: number; riesgoDemora: number }>; empleados: Employee[]; validacion: { auc: number | null; esperado: number; observado: number }; resumen: string; modelos: Record<string, string> };
export const PRIORITY_COLORS: Record<string, string> = { "Crítica": "#D63031", Alta: "#F39C12", Media: "#F5C400", Baja: "#00B894" };
export const LEVEL_TONE: Record<string, string> = { Alto: "#D63031", Medio: "#F39C12", Bajo: "#00B894" };
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "set", "oct", "nov", "dic"];
export const monthName = (mes: string) => { const [y, m] = mes.split("-").map(Number); return `${MESES[m - 1]} ${y}`; };

export function RiskGauge({ value, level }: { value: number; level: string }) {
  return <div style={{ display: "flex", alignItems: "center", gap: 16 }}><div style={{ fontSize: 30, width: 56, height: 56, borderRadius: 12, background: "#F5F7FB", display: "grid", placeItems: "center" }} aria-hidden="true">⚠</div><div style={{ flex: 1 }}><div style={{ fontSize: 26, fontWeight: 700, color: LEVEL_TONE[level] }}>{level} · {value.toFixed(0)}%</div><div style={{ position: "relative", height: 10, borderRadius: 5, background: "linear-gradient(90deg,#00B894,#F5C400,#F39C12,#D63031)", marginTop: 8 }}><div style={{ position: "absolute", left: `${Math.min(100, value * 2)}%`, top: -4, width: 4, height: 18, background: "#1E2433", borderRadius: 2 }}/></div><div className="subtle" style={{ fontSize: 12, marginTop: 6 }}>Probabilidad de que una incidencia nueva supere 8 h (escala 0–50 %)</div></div></div>;
}

export default function Analysis() {
  const [data, setData] = useState<Data | null>(null); const [error, setError] = useState(""); const [mes, setMes] = useState("");
  const load = useCallback(async () => { setError(""); try { const r = await fetch(`/api/analisis${mes ? `?mes=${mes}` : ""}`, { cache: "no-store" }); const d = await r.json(); if (!r.ok) throw new Error(d.error); setData(d); } catch (e) { setError(e instanceof Error ? e.message : "No se pudo cargar el análisis."); } }, [mes]);
  useEffect(() => { void load(); }, [load]);
  const chart = data ? [...data.serie.map((p, i) => ({ mes: monthName(p.mes), real: p.incidencias, proyeccion: i === data.serie.length - 1 && data.pronostico ? p.incidencias : undefined })), ...(data.pronostico ? [{ mes: monthName(data.pronostico.mes), real: undefined, proyeccion: data.pronostico.estimado }] : [])] : [];
  return <><div className="page-head"><div><h1>Análisis predictivo de incidencias</h1><div className="subtle">Modelos de machine learning entrenados con el historial de incidencias para anticipar volumen, demoras y usuarios con más probabilidad de reportar.</div></div><label className="subtle">Filtro de mes <select className="select" value={mes} onChange={(e) => setMes(e.target.value)}><option value="">Todas las incidencias</option>{data?.meses.map((m) => <option key={m} value={m}>{monthName(m)}</option>)}</select></label></div>
    {error && <div className="alert" style={{ marginBottom: 14 }}>{error}</div>}
    {!data ? <div className="panel empty">Calculando análisis…</div> : <>
      <div className="help" style={{ marginBottom: 17 }}><strong>Análisis del modelo:</strong> {data.resumen}</div>
      <div className="grid2">
        <section className="panel"><h2>Riesgo de demora</h2><RiskGauge value={data.riesgo.valor} level={data.riesgo.nivel}/><div className="subtle" style={{ marginTop: 10 }}>{data.riesgo.pendientes} incidencias pendientes en total. Revisa cada una en <Link href="/prioridades">Priorización</Link>.</div></section>
        <section className="panel"><h2>Incidencias estimadas</h2>{!data.pronostico ? <div className="empty">Se necesitan al menos 3 meses de datos.</div> : <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><div><div style={{ fontSize: 40, fontWeight: 800, color: "#0B1E6D" }}>{data.pronostico.estimado}</div><div>Próximo mes · {monthName(data.pronostico.mes)}</div><div className="subtle" style={{ fontSize: 12 }}>Rango probable {data.pronostico.minimo}–{data.pronostico.maximo} · tendencia {data.pronostico.tendencia}{data.errorPronostico != null ? ` · error medio validado ${data.errorPronostico.toFixed(1)} %` : ""}</div></div><div style={{ fontSize: 34 }} aria-hidden="true">📅</div></div>}</section>
      </div>
      <div className="grid2">
        <section className="panel"><h2>Tendencia de incidencias</h2><div className="chartbox"><ResponsiveContainer width="100%" height="100%"><ComposedChart data={chart} margin={{ top: 6, right: 14, left: -14, bottom: 2 }}><CartesianGrid strokeDasharray="3 3" stroke="#edf0f5"/><XAxis dataKey="mes" tick={{ fontSize: 11 }} axisLine={false} tickLine={false}/><YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false}/><Tooltip/><Legend wrapperStyle={{ fontSize: 12 }}/><Area type="monotone" dataKey="real" name="Registradas" stroke="#2F6FDE" fill="#2F6FDE" fillOpacity={0.18} strokeWidth={2.5} dot={{ r: 3 }}/><Line type="monotone" dataKey="proyeccion" name="Proyección" stroke="#D63031" strokeDasharray="6 4" strokeWidth={2.5} dot={{ r: 5, fill: "#D63031" }} connectNulls/></ComposedChart></ResponsiveContainer></div><div className="subtle" style={{ fontSize: 12 }}>El mes en curso incluye solo los días transcurridos.</div></section>
        <section className="panel"><h2>Probabilidad por prioridad</h2><div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}><div style={{ width: 210, height: 210 }}><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data.porPrioridad} dataKey="n" nameKey="prioridad" innerRadius={52} outerRadius={92} paddingAngle={2}>{data.porPrioridad.map((p) => <Cell key={p.prioridad} fill={PRIORITY_COLORS[p.prioridad]}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer></div><table className="data-table" style={{ flex: 1, minWidth: 220 }}><thead><tr><th>Prioridad</th><th>Participación</th><th>Riesgo de superar 8 h</th></tr></thead><tbody>{data.porPrioridad.map((p) => <tr key={p.prioridad}><td><span style={{ display: "inline-block", width: 10, height: 10, borderRadius: 2, background: PRIORITY_COLORS[p.prioridad], marginRight: 6 }}/>{p.prioridad}</td><td>{p.pct.toFixed(1)}%</td><td>{p.riesgoDemora.toFixed(0)}%</td></tr>)}</tbody></table></div><div className="subtle" style={{ fontSize: 12 }}>{data.mes ? `Incidencias de ${monthName(data.mes)}.` : "Incidencias de los últimos 90 días."}</div></section>
      </div>
      <Recurrences/>
    </>}</>;
}

type Recurrence = { fallas: Array<{ id: string; titulo: string; categoria: string; casos: number; usuarios: number; medianaMin: number | null; pctMas8h: number | null; ultimos90: number; previos90: number; repuesto: string | null }>; masLargas: Array<{ id: number; codigo: string; titulo: string; prioridad: string; minutos: number }>; reincidentes: Array<{ persona: string; area: string; falla: string; enTreintaDias: number; total: number; ultima: string; recomendacion: string }> };
const hours = (m: number | null) => m == null ? "—" : m < 60 ? `${Math.round(m)} min` : m < 1440 ? `${(m / 60).toFixed(1)} h` : `${(m / 1440).toFixed(1)} días`;
function Recurrences() {
  const [data, setData] = useState<Recurrence | null>(null); const [error, setError] = useState("");
  useEffect(() => { void fetch("/api/recurrencias", { cache: "no-store" }).then(async (r) => { const d = await r.json(); if (!r.ok) throw new Error(d.error); setData(d); }).catch((e) => setError(e instanceof Error ? e.message : "No se pudo cargar.")); }, []);
  if (error) return <div className="alert" style={{ marginTop: 17 }}>{error}</div>;
  if (!data) return <div className="panel empty" style={{ marginTop: 17 }}>Buscando fallas recurrentes…</div>;
  return <>
    <h2 style={{ margin: "26px 0 10px" }}>Fallas recurrentes</h2>
    <section className="panel"><div className="panel-head"><div><h2>Fallas que más se repiten</h2><div className="panel-note">Agrupadas por tipo de falla con el buscador del asistente ML</div></div></div><div style={{ overflow: "auto", maxHeight: 420 }}><table className="data-table"><thead><tr><th>Tipo de falla</th><th>Casos</th><th>Personas</th><th>Últimos 90 días</th><th>Tiempo típico</th><th>% más de 8 h</th><th>Repuesto habitual</th></tr></thead><tbody>{data.fallas.map((f) => <tr key={f.id}><td><strong>{f.titulo}</strong><div className="subtle" style={{ fontSize: 12 }}>{f.categoria}</div></td><td>{f.casos}</td><td>{f.usuarios}</td><td>{f.ultimos90} {f.previos90 > 0 && <span className={`badge ${f.ultimos90 > f.previos90 ? "red" : "green"}`}>{f.ultimos90 > f.previos90 ? "▲" : "▼"} vs {f.previos90}</span>}</td><td>{hours(f.medianaMin)}</td><td>{f.pctMas8h == null ? "—" : `${f.pctMas8h.toFixed(1)}%`}</td><td>{f.repuesto ?? "—"}</td></tr>)}</tbody></table></div></section>
    <div style={{ marginTop: 17 }}>
      <section className="panel"><div className="panel-head"><div><h2>Incidencias más largas</h2><div className="panel-note">Mayor tiempo desde el registro hasta la resolución</div></div></div><div style={{ overflow: "auto", maxHeight: 380 }}><table className="data-table"><thead><tr><th>Incidencia</th><th>Prioridad</th><th>Duración</th></tr></thead><tbody>{data.masLargas.map((r) => <tr key={r.id}><td><Link href={`/incidencias/${r.id}`}><strong>{r.codigo}</strong></Link> <span className="subtle">{r.titulo}</span></td><td>{r.prioridad}</td><td>{hours(r.minutos)}</td></tr>)}</tbody></table></div></section>
    </div>
  </>;
}
