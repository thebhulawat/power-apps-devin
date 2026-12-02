import { handleAuth } from "@workos-inc/authkit-nextjs";
import { publicUrl } from "./urls";

/** `export const GET = authCallback()` in each app's src/app/callback/route.ts. */
export const authCallback = () => handleAuth({ baseURL: publicUrl() });
