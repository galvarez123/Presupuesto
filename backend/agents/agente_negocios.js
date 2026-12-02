// ==============================================================================
// BACKEND: AGENTE ESPECIALISTA EN NEGOCIOS (MAGIA CON K & PAPEL B2B)
// Responsabilidad: Auditar ventas, cobranzas, gastos operativos y verificar
// que ambos negocios operen en reinversión 100% sin mezclarse con finanzas personales.
// ==============================================================================

(function (root) {
  "use strict";

  const AgenteNegocios = {
    id: "AGENTE_NEGOCIOS",
    nombre: "Agente de Negocios (Magia con K & Papel)",
    rol: "Control Operativo y Fiscal de Emprendimientos",

    /**
     * Analiza el desempeño mensual de Magia con K y Papel B2B.
     * @param {Object} contexto - { mesActivo, tunelLive, transacciones }
     */
    auditar(contexto) {
      const { mesActivo, tunelLive, transacciones } = contexto;

      const txNegociosMes = (transacciones || []).filter(t =>
        String(t.fecha || "").substring(0, 7) === mesActivo &&
        (t.entidad_codigo === "MAGIA_CON_K" || t.entidad_codigo === "PAPEL")
      );

      let gastoOperativoMagia = 0;
      let gastoOperativoPapel = 0;

      txNegociosMes.forEach(t => {
        const monto = Number(t.monto_usd_bcv || t.monto_usd_real || t.monto_origen || 0);
        if (t.entidad_codigo === "MAGIA_CON_K") gastoOperativoMagia += monto;
        if (t.entidad_codigo === "PAPEL") gastoOperativoPapel += monto;
      });

      const magiaMes = (tunelLive?.magia_con_k?.por_mes || []).find(m => m.mes === mesActivo) || tunelLive?.magia_con_k || {};
      const papelMes = (tunelLive?.papel?.por_mes || []).find(m => m.mes === mesActivo) || tunelLive?.papel || {};

      const ventasMagiaUsd = Number(magiaMes.ingresos_brutos_usd || 0);
      const cobradoPapelUsd = Number(papelMes.total_cobrado_usd || 0);

      const alertas = [];
      if (gastoOperativoMagia > ventasMagiaUsd && ventasMagiaUsd > 0) {
        alertas.push({
          nivel: "ADVERTENCIA",
          entidad: "MAGIA_CON_K",
          mensaje: `Magia con K tiene egresos ($${gastoOperativoMagia.toFixed(2)}) superiores a sus ventas del mes ($${ventasMagiaUsd.toFixed(2)}).`
        });
      }

      return {
        agente: this.id,
        estado: alertas.length > 0 ? "ATENCION_FLUJO" : "OPERATIVO",
        resumen: {
          mes: mesActivo,
          magiaConK: {
            ventasUsd: ventasMagiaUsd,
            unidades: Number(magiaMes.unidades_vendidas || 0),
            gastosOperativosUsd: Number(gastoOperativoMagia.toFixed(2)),
            salarioSocioUsd: 0
          },
          papelB2B: {
            cobradoUsd: cobradoPapelUsd,
            facturadoUsd: Number(papelMes.total_facturado_usd || 0),
            gastosOperativosUsd: Number(gastoOperativoPapel.toFixed(2)),
            salarioSocioUsd: 0
          }
        },
        alertas
      };
    }
  };

  root.BACKEND_AGENTE_NEGOCIOS = AgenteNegocios;
})(typeof window !== "undefined" ? window : globalThis);
