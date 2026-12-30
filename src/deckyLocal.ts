export function pluginBackend(name: string, scope: any = globalThis): any {
  const backend = scope?.DeckyBackend;
  const loaded = scope?.DeckyPluginLoader?.plugins;
  return typeof backend?.call === 'function' && Array.isArray(loaded) && loaded.some((p) => p?.name === name) ? backend : undefined;
}

export async function callLocal(backend: any, plugin: string, method: string, ...args: unknown[]): Promise<any> {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      backend.call('loader/call_plugin_method', plugin, method, ...args),
      new Promise<undefined>((resolve) => { timeout = setTimeout(resolve, 1500); }),
    ]);
  } finally { if (timeout !== undefined) clearTimeout(timeout); }
}
