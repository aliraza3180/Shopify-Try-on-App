import { authenticatedFetch } from "@shopify/app-bridge/utilities";
import { useAppBridge } from "@shopify/app-bridge-react";

/**
 * A hook that returns an authenticated fetch function.
 * Automatically includes session tokens for Shopify API requests.
 *
 * @returns {Function} An authenticated fetch function that injects session tokens.
 */
export function useAuthenticatedFetch() {
  const app = useAppBridge();

  return authenticatedFetch(app);
}
