import app from "./app";
import { verifyEmailTransport } from "./lib/email";

// Verify email transport on cold start (non-blocking).
void verifyEmailTransport();

export default app;
