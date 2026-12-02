import { platformMiddleware } from "@platform/sdk/middleware";

// /api/audit is called by apps with their app token, not by a browser session.
export default platformMiddleware({ tokenAuthenticated: ["/api/audit"] });

export const config = { matcher: ["/((?!_next/static|_next/image).*)"] };
