export const APP_NAME = "Gym App";

const raw = (import.meta.env.VITE_API_URL as string | undefined) ?? "http://localhost:3000";
export const API_URL = raw.replace(/\/+$/, "");
