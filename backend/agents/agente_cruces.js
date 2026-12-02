// ==============================================================================
// BACKEND: AGENTE AUDITOR DE CRUCES PATRIMONIALES
// Responsabilidad: Detectar y alertar inmediatamente cuando se utiliza dinero
// PERSONAL para pagar algo de MAGIA CON K / PAPEL, o dinero de los NEGOCIOS
// para pagar un gasto PERSONAL.
// ==============================================================================

(function (root) {
  "use strict";

  const AgenteCruces = {
    id: "AGENTE_CRUCES",
    nombre: "Agente Auditor de Cruces",
    rol: "Vigilante de Frontera Personal <-> Negocios",

    /**
     * Evalúa una transacción individual para detectar si cruza bolsillos.
     */
    detectarCruceEnTransaccion(tx) {
      if (!tx) return { esCruce: false };

      if (tx.tipo_movimiento === "GASTO_CRUZADO_SOCIO_PAGA_NEGOCIO" ||
          (tx.es_bolsillo_cruzado && tx.entidad_pagadora_cruce === "PERSONAL")) {
        return {
          esCruce: true,
          direccion: "PERSONAL_PAGA_NEGOCIO",
          alerta: `⚠️ Dinero PERSONAL usado para ${tx.entidad_codigo}: $${Number(tx.monto_usd_real || tx.monto_origen || 0).toFixed(2)} USD ("${tx.concepto}"). El negocio debe reembolsarte.`
        };
      }

      if (tx.tipo_movimiento === "GASTO_CRUZADO_NEGOCIO_PAGA_SOCIO" ||
          (tx.entidad_codigo === "PERSONAL" && (tx.cuenta_origen === "CAJA_MAGIA" || tx.cuenta_origen === "CAJA_PAPEL")) ||
          (tx.entidad_codigo === "PERSONAL" && tx.es_bolsillo_cruzado && tx.entidad_pagadora_cruce)) {
        const origenNeg = tx.entidad_pagadora_cruce || (tx.cuenta_origen === "CAJA_MAGIA" ? "MAGIA_CON_K" : "PAPEL");
        return {
          esCruce: true,
          direccion: "NEGOCIO_PAGA_PERSONAL",
          alerta: `⚠️ Dinero de ${origenNeg} usado en gasto PERSONAL: $${Number(tx.monto_usd_real || tx.monto_origen || 0).toFixed(2)} USD ("${tx.concepto}"). Descontar de tu bolsillo.`
        };
      }

      return { esCruce: false };
    },

    /**
     * Audita todos los cruces pendientes y transacciones cruzadas.
     * @param {Object} contexto - { crucesPatrimoniales, transacciones }
     */
    auditar(contexto) {
      const { crucesPatrimoniales, transacciones } = contexto;
      const pendientes = (crucesPatrimoniales || []).filter(c => c.estado === "PENDIENTE");

      let personalPrestoANegocios = 0;
      let negociosPagaronPersonal = 0;
      const detalleCruces = [];

      pendientes.forEach(c => {
        const monto = Number(c.monto_usd_real || 0);
        if (c.direccion === "SOCIO_PRESTA_A_NEGOCIO") {
          personalPrestoANegocios += monto;
          detalleCruces.push({
            id: c.id,
            fecha: c.fecha,
            tipo: "PERSONAL -> " + c.emprendimiento_codigo,
            montoUsd: monto,
            concepto: c.concepto,
            accionSugerida: `${c.emprendimiento_codigo} debe transferir $${monto.toFixed(2)} USD a tu cuenta personal.`
          });
        } else {
          negociosPagaronPersonal += monto;
          detalleCruces.push({
            id: c.id,
            fecha: c.fecha,
            tipo: c.emprendimiento_codigo + " -> PERSONAL",
            montoUsd: monto,
            concepto: c.concepto,
            accionSugerida: `Reponer $${monto.toFixed(2)} USD a la caja de ${c.emprendimiento_codigo}.`
          });
        }
      });

      // También revisar si hay transacciones recientes marcadas como cruce
      const alertasTiempoReal = [];
      (transacciones || []).forEach(tx => {
        const res = this.detectarCruceEnTransaccion(tx);
        if (res.esCruce) alertasTiempoReal.push(res.alerta);
      });

      const saldoNetoAFavorPersonal = Number((personalPrestoANegocios - negociosPagaronPersonal).toFixed(2));

      return {
        agente: this.id,
        estado: pendientes.length > 0 ? "CRUCE_DETECTADO" : "FRONTERA_LIMPIA",
        resumen: {
          crucesPendientesCount: pendientes.length,
          personalPrestoANegociosUsd: Number(personalPrestoANegocios.toFixed(2)),
          negociosPagaronPersonalUsd: Number(negociosPagaronPersonal.toFixed(2)),
          saldoNetoAFavorPersonalUsd: saldoNetoAFavorPersonal
        },
        detalleCruces,
        alertas: alertasTiempoReal
      };
    }
  };

  root.BACKEND_AGENTE_CRUCES = AgenteCruces;
})(typeof window !== "undefined" ? window : globalThis);
