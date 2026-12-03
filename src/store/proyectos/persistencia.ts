/**
 * Pide al navegador que no borre el almacenamiento local (IndexedDB) cuando
 * falte espacio. Sin esto, Safari puede eliminar datos de webs no instaladas
 * tras 7 días sin uso.
 */
export async function pedirAlmacenamientoPersistente(): Promise<boolean> {
  try {
    if (!navigator.storage?.persist) return false;
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

export async function estadoAlmacenamiento(): Promise<{ persistente: boolean; usado?: number; cuota?: number }> {
  try {
    const persistente = (await navigator.storage?.persisted?.()) ?? false;
    const e = await navigator.storage?.estimate?.();
    return { persistente, ...(e?.usage !== undefined ? { usado: e.usage } : {}), ...(e?.quota !== undefined ? { cuota: e.quota } : {}) };
  } catch {
    return { persistente: false };
  }
}
