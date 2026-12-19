export const APP_NAME = "Gym App";

const raw = (import.meta.env.VITE_API_URL as string | undefined) ?? "http://localhost:8787";
export const API_URL = raw.replace(/\/+$/, "");
