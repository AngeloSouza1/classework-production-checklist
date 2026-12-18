import { createClient } from "@neon/neon-js";

const configured = Boolean(import.meta.env.VITE_NEON_AUTH_URL && import.meta.env.VITE_NEON_DATA_API_URL);
export const neon = configured ? createClient({ auth: { url: import.meta.env.VITE_NEON_AUTH_URL }, dataApi: { url: import.meta.env.VITE_NEON_DATA_API_URL } }) : null;
export { configured };
