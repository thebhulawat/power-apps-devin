/** This service's own public base URL, set by the deploy pipeline. */
export const publicUrl = () => process.env.PUBLIC_URL ?? `http://localhost:${process.env.PORT ?? 3000}`;
