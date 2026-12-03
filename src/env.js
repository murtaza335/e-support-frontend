import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
  /**
   * Specify your server-side environment variables schema here. This way you can ensure the app
   * isn't built with invalid env vars.
   */
  server: {
    NODE_ENV: z.enum(["development", "test", "production"]),
    // Where the dev server forwards /v2/* (development only). Include the /v2 for the
    // real server; use a bare address for a local backend that serves from /api.
    V2_PROXY_TARGET: z.string().url().default("https://esupport.nust.edu.pk/v2"),
  },

  /**
   * Specify your client-side environment variables schema here. This way you can ensure the app
   * isn't built with invalid env vars. To expose them to the client, prefix them with
   * `NEXT_PUBLIC_`.
   */
  client: {
    // v2 API base. Same-origin by default so cookies match (guide section 1).
    NEXT_PUBLIC_V2_API_BASE: z.string().default("/v2/api"),
    // v2 socket: connect straight to the server, no cookie needed.
    NEXT_PUBLIC_V2_SOCKET_URL: z.string().default("https://esupport.nust.edu.pk"),
    NEXT_PUBLIC_V2_SOCKET_PATH: z.string().default("/v2/socket.io"),
  },

  /**
   * You can't destruct `process.env` as a regular object in the Next.js edge runtimes (e.g.
   * middlewares) or client-side so we need to destruct manually.
   */
  runtimeEnv: {
    NODE_ENV: process.env.NODE_ENV,
    V2_PROXY_TARGET: process.env.V2_PROXY_TARGET,
    NEXT_PUBLIC_V2_API_BASE: process.env.NEXT_PUBLIC_V2_API_BASE,
    NEXT_PUBLIC_V2_SOCKET_URL: process.env.NEXT_PUBLIC_V2_SOCKET_URL,
    NEXT_PUBLIC_V2_SOCKET_PATH: process.env.NEXT_PUBLIC_V2_SOCKET_PATH,
  },
  /**
   * Run `build` or `dev` with `SKIP_ENV_VALIDATION` to skip env validation. This is especially
   * useful for Docker builds.
   */
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
  /**
   * Makes it so that empty strings are treated as undefined. `SOME_VAR: z.string()` and
   * `SOME_VAR=''` will throw an error.
   */
  emptyStringAsUndefined: true,
});
