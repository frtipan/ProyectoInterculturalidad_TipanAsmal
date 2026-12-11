import { readFileSync } from "node:fs";
import { defineConfig } from "vite";

const environment = (globalThis as typeof globalThis & {
  process?: { env?: Record<string, string | undefined> };
}).process?.env ?? {};
const keyPath = environment.OBRAAR_HTTPS_KEY;
const certificatePath = environment.OBRAAR_HTTPS_CERT;
if (Boolean(keyPath) !== Boolean(certificatePath)) {
  throw new Error("Configura OBRAAR_HTTPS_KEY y OBRAAR_HTTPS_CERT juntos para activar HTTPS.");
}
const https = keyPath && certificatePath
  ? { key: readFileSync(keyPath), cert: readFileSync(certificatePath) }
  : undefined;

export default defineConfig({
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    https
  },
  preview: {
    host: true,
    port: 4173,
    strictPort: true,
    https
  }
});
