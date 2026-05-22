import { Router } from "express";
import shopify from "../shopify.js";

const router = Router();

const PRODUCT_QUERY = `
  query getProduct($id: ID!) {
    product(id: $id) {
      id
      title
      featuredImage {
        url
        altText
      }
      images(first: 5) {
        edges {
          node {
            url
            altText
          }
        }
      }
    }
  }
`;

router.get("/products/:id/images", async (req, res) => {
  try {
    const session = res.locals.shopify.session;
    const client = new shopify.api.clients.Graphql({ session });

    const productId = `gid://shopify/Product/${req.params.id}`;

    const response = await client.request(PRODUCT_QUERY, {
      variables: { id: productId },
    });

    const product = response.data.product;

    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    return res.json({
      id: product.id,
      title: product.title,
      featuredImage: product.featuredImage?.url || null,
      images: product.images.edges.map((edge) => edge.node.url),
    });
  } catch (error) {
    console.error("Failed to fetch product images:", error);
    return res.status(500).json({ error: "Failed to fetch product images" });
  }
});

export default router;
