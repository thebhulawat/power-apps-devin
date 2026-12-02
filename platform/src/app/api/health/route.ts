export const GET = () => Response.json({ ok: true, version: process.env.GIT_SHA ?? "dev" });
