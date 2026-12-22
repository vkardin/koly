import type { Hub } from "./hub";

export interface Env {
  HUB: DurableObjectNamespace<Hub>;
  BOT_TOKEN: string;
  /** Where the mini app is published, ending in "/". */
  APP_URL: string;
  /** The published schedules, ending in "/". */
  DATA_URL: string;
  /** Only for local tests. */
  TELEGRAM_API?: string;
}
