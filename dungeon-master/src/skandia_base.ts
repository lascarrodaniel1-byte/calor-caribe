// Interruptor de la Salida de Skandia (docs/MUNDO.md): los encuentros de skandios en la costa de Velmora.
// Solo `nuevaPartida` escribe `reglas_skandia`; `normalizarPartida` nunca lo activa. Sin él, el sorteo fuera de Skandia no cambia.
export const VERSION_REGLAS_SKANDIA = 1;
export const reglasSkandia = (x?: { reglas_skandia?: number }): boolean => (x?.reglas_skandia ?? 0) >= 1;
