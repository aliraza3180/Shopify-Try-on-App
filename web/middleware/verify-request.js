import shopify from "../shopify.js";

const TEST_GRAPHQL_QUERY = `{ shop { name } }`;

export default function verifyRequest(app, { returnHeader = true } = {}) {
  return async (req, res, next) => {
    const sessionId = await shopify.api.session.getCurrentId({
      isOnline: true,
      rawRequest: req,
      rawResponse: res,
    });

    const session = await shopify.config.sessionStorage.loadSession(sessionId);

    if (session?.isActive(shopify.api.config.scopes)) {
      try {
        const client = new shopify.api.clients.Graphql({ session });
        await client.request(TEST_GRAPHQL_QUERY);
        res.locals.shopify = { session };
        return next();
      } catch (e) {
        if (e instanceof Response && e.status === 401) {
          // re-auth
        }
      }
    }

    if (returnHeader) {
      if (!session) {
        res.status(403);
        return res.send({ errors: [{ message: "No session found" }] });
      }
      res.status(403);
      return res.send({ errors: [{ message: "Session expired" }] });
    }

    res.redirect(`/api/auth?shop=${session?.shop ?? req.query.shop}`);
  };
}
