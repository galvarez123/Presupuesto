// ==============================================================================
// BACKEND: API GATEWAY (FRONTERA LIMPIA BACKEND <-> FRONTEND)
// El Frontend solo llama a este Gateway; nunca ejecuta lógica de agentes directa.
// ==============================================================================

(function (root) {
  "use strict";

  const BackendApiGateway = {
    /**
     * Solicita al Maestro Orquestador la auditoría completa del sistema.
     */
    obtenerDiagnosticoMultiagentico() {
      if (!root.BACKEND_ORQUESTADOR) {
        throw new Error("Orquestador Maestro no disponible.");
      }
      const estado = root.FINANZAS_STATE || {};
      return root.BACKEND_ORQUESTADOR.ejecutarAuditoriaCompleta(estado);
    },

    /**
     * Valida una transacción entrante con el Agente Auditor de Cruces.
     */
    validarCruceTransaccion(txPayload) {
      if (!root.BACKEND_ORQUESTADOR) return { esCruce: false };
      return root.BACKEND_ORQUESTADOR.evaluarTransaccionEntrante(txPayload);
    }
  };

  root.BACKEND_API = BackendApiGateway;
})(typeof window !== "undefined" ? window : globalThis);
