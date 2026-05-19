import type { App } from "@/app/api/[[...slugs]]/route";
import { treaty } from "@elysiajs/eden";

const baseUrl =
  typeof window !== "undefined"
    ? window.location.origin
    : "http://localhost:3000";

export const client = treaty<App>(baseUrl).api;
