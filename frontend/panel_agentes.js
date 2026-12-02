// ==============================================================================
// FRONTEND: CONTROLADOR DE UI DEL CENTRO DE MANDO MULTIAGÉNTICO
// Responsabilidad: Renderizar en el DOM los resultados devueltos por
// window.BACKEND_API (sin lógica de negocio ni cálculos contables en el Front).
// ==============================================================================

(function () {
  "use strict";

  function fmtUSD(val) {
    const n = Number(val) || 0;
    return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function renderPanelMultiagentico() {
    const container = document.getElementById("multiagent-dashboard-content");
    if (!container) return;

    if (!window.BACKEND_API || typeof window.BACKEND_API.obtenerDiagnosticoMultiagentico !== "function") {
      container.innerHTML = `<div style="color:#f87171; padding:16px;">⚠️ Backend API Gateway no inicializado.</div>`;
      return;
    }

    const diag = window.BACKEND_API.obtenerDiagnosticoMultiagentico();
    const { veredictoMaestro, reportes, mesActivo } = diag;
    const { personal, negocios, cruces } = reportes;

    const badgeEstadoPersonal = personal.estado === "SALUDABLE"
      ? `<span class="pill-tag pill-green">🟢 Saludable</span>`
      : `<span class="pill-tag pill-red">🔴 Exceso Detectado</span>`;

    const badgeEstadoNegocios = negocios.estado === "OPERATIVO"
      ? `<span class="pill-tag pill-blue">🔵 Operativo</span>`
      : `<span class="pill-tag pill-amber">🟡 Atención Flujo</span>`;

    const badgeEstadoCruces = cruces.estado === "FRONTERA_LIMPIA"
      ? `<span class="pill-tag pill-green">✅ Frontera Limpia</span>`
      : `<span class="pill-tag pill-amber">⚠️ ${cruces.resumen.crucesPendientesCount} Cruces Pendientes</span>`;

    const alertasPersonalHtml = personal.alertas.length > 0
      ? personal.alertas.map(a => `<div style="font-size:12px; padding:6px 8px; border-radius:6px; margin-top:6px; background:${a.nivel === "CRITICO" ? "rgba(239,68,68,0.16)" : "rgba(245,158,11,0.14)"}; color:${a.nivel === "CRITICO" ? "#fca5a5" : "#fde68a"};">${a.mensaje}</div>`).join("")
      : `<div style="font-size:12px; color:#34d399; margin-top:8px;">✅ Todas las categorías personales dentro del tope mensual.</div>`;

    const alertasNegociosHtml = negocios.alertas.length > 0
      ? negocios.alertas.map(a => `<div style="font-size:12px; padding:6px 8px; border-radius:6px; margin-top:6px; background:rgba(245,158,11,0.14); color:#fde68a;">${a.mensaje}</div>`).join("")
      : `<div style="font-size:12px; color:#38bdf8; margin-top:8px;">✅ Ambos negocios operando sin alertas de flujo en ${mesActivo}.</div>`;

    const detalleCrucesHtml = cruces.detalleCruces.length > 0
      ? cruces.detalleCruces.map(c => `
          <div style="background:#090d16; border:1px solid rgba(245,158,11,0.35); border-radius:8px; padding:10px; margin-top:8px;">
            <div style="display:flex; justify-content:space-between; font-size:12px; font-weight:800; color:#fbbf24;">
              <span>⚡ ${c.tipo}</span>
              <span>${fmtUSD(c.montoUsd)} USD</span>
            </div>
            <div style="font-size:12px; color:#f8fafc; margin-top:4px;">${c.concepto}</div>
            <div style="font-size:11px; color:#94a3b8; margin-top:4px;">👉 ${c.accionSugerida}</div>
          </div>
        `).join("")
      : `<div style="font-size:12px; color:#34d399; margin-top:8px;">✅ No hay dinero cruzado entre tus cuentas personales y tus negocios.</div>`;

    container.innerHTML = `
      <!-- BANNER DEL MAESTRO ORQUESTADOR -->
      <div style="background:linear-gradient(135deg, rgba(99,102,241,0.18) 0%, rgba(16,185,129,0.12) 100%); border:1px solid #6366f1; border-radius:12px; padding:16px; margin-bottom:18px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <div>
            <div style="font-size:11px; font-weight:800; color:#a5b4fc; text-transform:uppercase; letter-spacing:0.5px;">
              🧠 Maestro Orquestador (${mesActivo}) &bull; Arquitectura Separada: Backend (/backend) &harr; Frontend (/frontend)
            </div>
            <div style="font-size:15.5px; font-weight:800; color:#f8fafc; margin-top:4px;">
              ${veredictoMaestro}
            </div>
          </div>
          <button type="button" class="sync-action-btn" style="background:#6366f1; color:#ffffff; border:none;" onclick="window.renderPanelMultiagentico()">
            🔄 Ejecutar Auditoría Ahora
          </button>
        </div>
      </div>

      <!-- LOS 3 AGENTES ESPECIALISTAS -->
      <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(290px, 1fr)); gap:14px;">
        <!-- AGENTE 1: GASTOS PERSONALES -->
        <div class="budget-block-card" style="border-top: 3px solid #10b981;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <h3 style="font-size:14.5px; font-weight:800; color:#f8fafc;">👤 ${personal.agente}</h3>
            ${badgeEstadoPersonal}
          </div>
          <div style="font-size:12.5px; color:#cbd5e1; background:#0f172a; padding:10px; border-radius:8px; border:1px solid var(--border);">
            <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
              <span style="color:#94a3b8;">Salario Externo Base:</span>
              <strong>${fmtUSD(personal.resumen.salarioBaseUsd)}</strong>
            </div>
            <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
              <span style="color:#94a3b8;">Gastado en el Mes:</span>
              <strong style="color:#38bdf8;">${fmtUSD(personal.resumen.totalGastadoUsd)}</strong>
            </div>
            <div style="display:flex; justify-content:space-between;">
              <span style="color:#94a3b8;">Disponible Real:</span>
              <strong style="color:${personal.resumen.disponibleRealUsd >= 0 ? "#34d399" : "#f87171"};">${fmtUSD(personal.resumen.disponibleRealUsd)}</strong>
            </div>
          </div>
          ${alertasPersonalHtml}
        </div>

        <!-- AGENTE 2: NEGOCIOS -->
        <div class="budget-block-card" style="border-top: 3px solid #a855f7;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <h3 style="font-size:14.5px; font-weight:800; color:#f8fafc;">🏢 ${negocios.agente}</h3>
            ${badgeEstadoNegocios}
          </div>
          <div style="font-size:12.5px; color:#cbd5e1; background:#0f172a; padding:10px; border-radius:8px; border:1px solid var(--border);">
            <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
              <span style="color:#94a3b8;">🔮 Magia con K (Ventas / Gastos):</span>
              <strong>${fmtUSD(negocios.resumen.magiaConK.ventasUsd)} / ${fmtUSD(negocios.resumen.magiaConK.gastosOperativosUsd)}</strong>
            </div>
            <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
              <span style="color:#94a3b8;">📄 Papel B2B (Cobrado / Gastos):</span>
              <strong>${fmtUSD(negocios.resumen.papelB2B.cobradoUsd)} / ${fmtUSD(negocios.resumen.papelB2B.gastosOperativosUsd)}</strong>
            </div>
            <div style="display:flex; justify-content:space-between;">
              <span style="color:#94a3b8;">Sueldo Socio Asignado:</span>
              <strong style="color:#34d399;">$0.00 (Reinversión 100%)</strong>
            </div>
          </div>
          ${alertasNegociosHtml}
        </div>

        <!-- AGENTE 3: AUDITOR DE CRUCES -->
        <div class="budget-block-card" style="border-top: 3px solid #f59e0b;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <h3 style="font-size:14.5px; font-weight:800; color:#f8fafc;">⚡ ${cruces.agente}</h3>
            ${badgeEstadoCruces}
          </div>
          <div style="font-size:12.5px; color:#cbd5e1; background:#0f172a; padding:10px; border-radius:8px; border:1px solid var(--border);">
            <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
              <span style="color:#94a3b8;">Personal pagó por Negocios:</span>
              <strong style="color:#34d399;">+${fmtUSD(cruces.resumen.personalPrestoANegociosUsd)}</strong>
            </div>
            <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
              <span style="color:#94a3b8;">Negocios pagaron Personal:</span>
              <strong style="color:#fbbf24;">-${fmtUSD(cruces.resumen.negociosPagaronPersonalUsd)}</strong>
            </div>
            <div style="display:flex; justify-content:space-between; padding-top:4px; border-top:1px dashed var(--border);">
              <span style="color:#f8fafc; font-weight:700;">Balance Neto a tu Favor:</span>
              <strong style="color:#38bdf8;">${fmtUSD(cruces.resumen.saldoNetoAFavorPersonalUsd)}</strong>
            </div>
          </div>
          ${detalleCrucesHtml}
        </div>
      </div>
    `;
  }

  window.renderPanelMultiagentico = renderPanelMultiagentico;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(renderPanelMultiagentico, 150));
  } else {
    setTimeout(renderPanelMultiagentico, 150);
  }
})();
