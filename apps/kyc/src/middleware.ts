import { platformMiddleware } from "@platform/sdk/middleware";

// Every route requires a WorkOS session. The policy check fails the build if this file is missing.
export default platformMiddleware();

export const config = { matcher: ["/((?!_next/static|_next/image).*)"] };
