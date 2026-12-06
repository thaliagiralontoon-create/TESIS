"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

type Metrics = { exactitud: number; f1_macro: number; kappa: number; n_entrenamiento: number; n_prueba: number };
type ModelData = { modelo: null | { version: string; algoritmo: string; metricas: Metrics }; historial: Array<{ version: string; activo: boolean; web: boolean }> };

export default function ModelPanel() {
  const [data, setData] = useState<ModelData | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    void fetch("/api/modelo", { cache: "no-store" }).then(async response => {
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudo cargar el modelo.");
      if (alive) setData(result);
    }).catch(e => { if (alive) setError(e instanceof Error ? e.message : "No se pudo cargar el modelo."); });
    return () => { alive = false; };
  }, []);
  const active = data?.historial.find(item => item.activo);
  return <>
    <div className="page-head"><div><h1>Modelo ML</h1><div className="subtle">Estado del modelo de clasificación y resultados de su evaluación.</div></div><Link href="/modelo/entrenar" className="btn gold">Entrenar modelo</Link></div>
    {error ? <div className="alert" role="alert">{error}</div> : !data ? <div className="panel empty">Cargando información del modelo…</div> : <>
      <section className="panel" style={{marginBottom:17}}><div className="panel-head"><div><h2>Modelo en uso</h2><div className="panel-note">Sugiere una categoría; el técnico confirma la decisión.</div></div>{active && <span className="badge green">Activo</span>}</div>
        {active ? <><strong>{active.version}</strong><div className="subtle" style={{marginTop:5}}>{active.web ? "Entrenado en el sistema" : "Modelo registrado"}</div></> : <div className="subtle">No hay una versión activa registrada en la base de datos.</div>}
      </section>
      <section className="panel"><div className="panel-head"><div><h2>Resultados de la prueba</h2><div className="panel-note">{data.modelo ? `Modelo de referencia ${data.modelo.version} · ${data.modelo.metricas.n_prueba} casos de prueba` : "Resultados del modelo de referencia."}</div></div></div>
        {!data.modelo ? <div className="empty">No hay resultados de prueba disponibles.</div> : <><div className="kpi-list"><article className="card"><div className="metric-label">Exactitud</div><div className="metric-value">{(data.modelo.metricas.exactitud*100).toFixed(2)}%</div><div className="metric-foot">Proporción de categorías acertadas</div></article><article className="card"><div className="metric-label">F1 macro</div><div className="metric-value">{data.modelo.metricas.f1_macro.toFixed(3)}</div><div className="metric-foot">Desempeño promedio entre categorías</div></article><article className="card"><div className="metric-label">Kappa</div><div className="metric-value">{data.modelo.metricas.kappa.toFixed(3)}</div><div className="metric-foot">Acuerdo ajustado por azar</div></article></div>
          <div className="help" style={{marginTop:14}}>Estos resultados corresponden a la prueba del modelo de referencia, no necesariamente a la versión activa. La calidad puede variar con casos nuevos; el técnico siempre confirma la categoría.</div></>}
      </section>
    </>}
  </>;
}
