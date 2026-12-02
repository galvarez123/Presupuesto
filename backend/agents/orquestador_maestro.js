// ==============================================================================
// BACKEND: MAESTRO ORQUESTADOR MULTIAGÉNTICO
// Responsabilidad: Coordinar a los 3 agentes especialistas (Personal, Negocios
// y Auditor de Cruces), enrutar eventos y generar un diagnóstico unificado.
// ==============================================================================

(function (root) {
  "use strict";

  const OrquestadorMaestro = {
    id: "ORQUESTADOR_MAESTRO",
    nombre: "Maestro Orquestador Financiero",

    /**
     * Ejecuta una auditoría coordinada de los 3 agentes especialistas.
     * @param {Object} estadoGlobal - Estado actual del sistema (FINANZAS_STATE o DB)
     */
    ejecutarAuditoriaCompleta(estadoGlobal) {
      const agPersonal = root.BACKEND_AGENTE_PERSONAL;
      const agNegocios = root.BACKEND_AGENTE_NEGOCIOS;
      const agCruces = root.BACKEND_AGENTE_CRUCES;

      if (!agPersonal || !agNegocios || !agCruces) {
        throw new Error("Faltan agentes especialistas por inicializar en el Backend.");
      }

      const mesActivo = estadoGlobal.mesActivo || "2026-10";
      const salarioMensualUsd = Number(
        estadoGlobal.entidades?.find(e => e.codigo === "PERSONAL")?.sueldo_fundador_mensual_usd ||
        estadoGlobal.salarioExternoMensualUsd ||
        1000
      );

      // 1. Delegar en paralelo a cada agente especialista
      const reportePersonal = agPersonal.auditar({
        mesActivo,
        salarioMensualUsd,
        categorias: estadoGlobal.categorias || [],
        transacciones: estadoGlobal.transacciones || []
      });

      const reporteNegocios = agNegocios.auditar({
        mesActivo,
        tunelLive: estadoGlobal.tunelLive || {},
        transacciones: estadoGlobal.transacciones || []
      });

      const reporteCruces = agCruces.auditar({
        crucesPatrimoniales: estadoGlobal.crucesPatrimoniales || [],
        transacciones: estadoGlobal.transacciones || []
      });

      // 2. Consolidar veredicto del Maestro Orquestador
      const hayCruces = reporteCruces.resumen.crucesPendientesCount > 0;
      const hayExcesoPersonal = reportePersonal.estado === "ALERTA_EXCESO";

      let veredictoMaestro = "✅ Sistema equilibrado: tus finanzas personales y tus negocios están separados.";
      if (hayCruces && hayExcesoPersonal) {
        veredictoMaestro = "🚨 Atención prioritaria: tienes excesos en categorías personales y dinero cruzado pendiente con tus negocios.";
      } else if (hayCruces) {
        const neto = reporteCruces.resumen.saldoNetoAFavorPersonalUsd;
        veredictoMaestro = neto >= 0
          ? `⚠️ Cruce detectado: tus negocios te deben $${neto.toFixed(2)} USD netos por gastos pagados con tu dinero personal.`
          : `⚠️ Cruce detectado: usaste $${Math.abs(neto).toFixed(2)} USD de tus negocios para gastos personales.`;
      } else if (hayExcesoPersonal) {
        veredictoMaestro = "⚠️ Alerta de Presupuesto: superaste el tope mensual en una o más categorías personales.";
      }

      return {
        timestamp: new Date().toISOString(),
        mesActivo,
        orquestador: this.id,
        veredictoMaestro,
        reportes: {
          personal: reportePersonal,
          negocios: reporteNegocios,
          cruces: reporteCruces
        }
      };
    },

    /**
     * Evalúa una nueva transacción antes/después de guardarla para alertar cruces al instante.
     */
    evaluarTransaccionEntrante(tx) {
      const agCruces = root.BACKEND_AGENTE_CRUCES;
      if (!agCruces) return { esCruce: false };
      return agCruces.detectarCruceEnTransaccion(tx);
    }
  };

  root.BACKEND_ORQUESTADOR = OrquestadorMaestro;
})(typeof window !== "undefined" ? window : globalThis);
