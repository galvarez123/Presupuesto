// ==============================================================================
// BACKEND: AGENTE ESPECIALISTA EN GASTOS PERSONALES
// Responsabilidad: Auditar el presupuesto mensual ($1,000 USD salario externo),
// vigilar topes por categoría (Casa, Mercado, Escuela, Carro, Deudas, Esparcimiento)
// y detectar desviaciones o sobres en riesgo.
// ==============================================================================

(function (root) {
  "use strict";

  const AgentePersonal = {
    id: "AGENTE_PERSONAL",
    nombre: "Agente de Gastos Personales",
    rol: "Auditor de Presupuesto Familiar ($1,000/mes)",

    /**
     * Analiza las transacciones y categorías personales del mes activo.
     * @param {Object} contexto - { mesActivo, salarioMensualUsd, categorias, transacciones }
     */
    auditar(contexto) {
      const { mesActivo, salarioMensualUsd, categorias, transacciones } = contexto;

      const txPersonalesMes = (transacciones || []).filter(t =>
        String(t.fecha || "").substring(0, 7) === mesActivo &&
        t.entidad_codigo === "PERSONAL" &&
        (t.tipo_movimiento === "GASTO_PERSONAL" ||
         t.tipo_movimiento === "APORTE_SOBRE" ||
         t.tipo_movimiento === "GASTO_CRUZADO_NEGOCIO_PAGA_SOCIO")
      );

      const gastoPorCat = {};
      (categorias || []).forEach(c => { gastoPorCat[c.codigo] = 0; });

      let totalGastadoUsd = 0;
      txPersonalesMes.forEach(t => {
        const monto = Number(t.monto_usd_bcv || t.monto_usd_real || t.monto_origen || 0);
        totalGastadoUsd += monto;
        if (t.categoria_codigo) {
          gastoPorCat[t.categoria_codigo] = (gastoPorCat[t.categoria_codigo] || 0) + monto;
        }
      });

      const totalPresupuestado = (categorias || []).reduce((acc, c) => acc + (Number(c.presupuesto_mensual_usd) || 0), 0);
      const disponible = Number((salarioMensualUsd - totalGastadoUsd).toFixed(2));
      const alertas = [];

      (categorias || []).forEach(c => {
        const tope = Number(c.presupuesto_mensual_usd) || 0;
        const gastado = Number(gastoPorCat[c.codigo] || 0);
        if (tope > 0 && gastado > tope) {
          alertas.push({
            nivel: "CRITICO",
            categoria: c.nombre,
            mensaje: `Exceso en ${c.icono || ""} ${c.nombre}: gastado $${gastado.toFixed(2)} vs tope $${tope.toFixed(2)} (+$${(gastado - tope).toFixed(2)}).`
          });
        } else if (tope > 0 && (gastado / tope) >= 0.85) {
          alertas.push({
            nivel: "ADVERTENCIA",
            categoria: c.nombre,
            mensaje: `${c.icono || ""} ${c.nombre} al ${Math.round((gastado / tope) * 100)}% del tope ($${gastado.toFixed(2)} / $${tope.toFixed(2)}).`
          });
        }
      });

      return {
        agente: this.id,
        estado: alertas.some(a => a.nivel === "CRITICO") ? "ALERTA_EXCESO" : "SALUDABLE",
        resumen: {
          mes: mesActivo,
          salarioBaseUsd: salarioMensualUsd,
          totalPresupuestadoUsd: Number(totalPresupuestado.toFixed(2)),
          totalGastadoUsd: Number(totalGastadoUsd.toFixed(2)),
          disponibleRealUsd: disponible,
          cantidadMovimientos: txPersonalesMes.length
        },
        gastoPorCategoria: gastoPorCat,
        alertas
      };
    }
  };

  root.BACKEND_AGENTE_PERSONAL = AgentePersonal;
})(typeof window !== "undefined" ? window : globalThis);
