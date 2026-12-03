import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// The application source reads configuration through Node-style `process.env`
// keys (see src/lib/api.ts and src/lib/backend-api.ts). Vite does not expose
// `process.env` to the browser, so those keys are shimmed here to keep the
// existing logic untouched.
export default defineConfig(({ mode }) => {
  // Read `.env`/`.env.local` from the project root so the API base URL can be
  // configured from a file instead of exported shell variables.
  const env = loadEnv(mode, process.cwd(), '');
  const apiBaseUrl =
    env.VITE_API_BASE_URL ||
    process.env.VITE_API_BASE_URL ||
    env.NEXT_PUBLIC_API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    'http://localhost:4000/api';

  return {
    plugins: [react(), tailwindcss()],
    define: {
      'process.env.NODE_ENV': JSON.stringify(mode),
      'process.env.NEXT_PUBLIC_API_BASE_URL': JSON.stringify(apiBaseUrl),
    },
    server: {
      port: 5173,
    },
  };
});
