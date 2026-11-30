// App registry: one import + one registerApp line per app.
import { registerApp } from "@/platform/registry";
import { refundsApp } from "./refunds/manifest";

registerApp(refundsApp);
