import { useState, useCallback } from "react";
import {
  Page,
  Layout,
  Card,
  BlockStack,
  InlineStack,
  Text,
  Button,
  DropZone,
  Thumbnail,
  Banner,
  Spinner,
  TextField,
  Box,
} from "@shopify/polaris";
import { useAuthenticatedFetch } from "../hooks/useAuthenticatedFetch";

const ACCEPTED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

export default function TryOnPage() {
  const fetch = useAuthenticatedFetch();

  const [userImage, setUserImage] = useState(null);
  const [userImagePreview, setUserImagePreview] = useState(null);
  const [productImageUrl, setProductImageUrl] = useState("");
  const [resultImage, setResultImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleDropZone = useCallback((_dropFiles, acceptedFiles) => {
    const file = acceptedFiles[0];
    if (file) {
      setUserImage(file);
      setUserImagePreview(URL.createObjectURL(file));
      setResultImage(null);
      setError(null);
    }
  }, []);

  const handleProductUrlChange = useCallback((value) => {
    setProductImageUrl(value);
    setResultImage(null);
    setError(null);
  }, []);

  const handleTryOn = useCallback(async () => {
    if (!userImage || !productImageUrl) {
      setError("Please upload your image and provide a product image URL.");
      return;
    }

    setLoading(true);
    setError(null);
    setResultImage(null);

    try {
      const formData = new FormData();
      formData.append("userImage", userImage);
      formData.append("productImage", productImageUrl);

      const response = await fetch("/api/try-on", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Try-on request failed");
      }

      const data = await response.json();
      setResultImage(data.resultImage);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [userImage, productImageUrl, fetch]);

  const handleReset = useCallback(() => {
    setUserImage(null);
    setUserImagePreview(null);
    setProductImageUrl("");
    setResultImage(null);
    setError(null);
  }, []);

  const uploadedFileMarkup = userImagePreview ? (
    <InlineStack gap="400" align="center" blockAlign="center">
      <Thumbnail source={userImagePreview} alt="User upload" size="large" />
      <Text variant="bodySm" as="p" tone="subdued">
        {userImage?.name}
      </Text>
    </InlineStack>
  ) : (
    <DropZone.FileUpload actionTitle="Upload image" actionHint="or drag and drop (PNG, JPG, WebP)" />
  );

  return (
    <Page
      title="Try-On Tester"
      subtitle="Test the virtual try-on flow from the admin"
      primaryAction={{
        content: "Reset",
        onAction: handleReset,
        disabled: loading,
      }}
    >
      <Layout>
        {error && (
          <Layout.Section>
            <Banner tone="critical" onDismiss={() => setError(null)}>
              <p>{error}</p>
            </Banner>
          </Layout.Section>
        )}

        <Layout.Section variant="oneHalf">
          <Card>
            <BlockStack gap="400">
              <Text variant="headingMd" as="h2">
                Customer Image
              </Text>
              <DropZone
                accept={ACCEPTED_IMAGE_TYPES.join(",")}
                type="image"
                onDrop={handleDropZone}
                allowMultiple={false}
              >
                {uploadedFileMarkup}
              </DropZone>
            </BlockStack>
          </Card>
        </Layout.Section>

        <Layout.Section variant="oneHalf">
          <Card>
            <BlockStack gap="400">
              <Text variant="headingMd" as="h2">
                Product Image
              </Text>
              <TextField
                label="Product Image URL"
                value={productImageUrl}
                onChange={handleProductUrlChange}
                placeholder="https://cdn.shopify.com/..."
                autoComplete="off"
              />
              {productImageUrl && (
                <Box padding="200">
                  <img
                    src={productImageUrl}
                    alt="Product preview"
                    style={{
                      maxWidth: "100%",
                      maxHeight: 200,
                      objectFit: "contain",
                      borderRadius: 8,
                    }}
                  />
                </Box>
              )}
            </BlockStack>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <InlineStack align="center">
            <Button
              variant="primary"
              size="large"
              onClick={handleTryOn}
              disabled={!userImage || !productImageUrl || loading}
              loading={loading}
            >
              Generate Try-On
            </Button>
          </InlineStack>
        </Layout.Section>

        {loading && (
          <Layout.Section>
            <Card>
              <InlineStack align="center" blockAlign="center" gap="300">
                <Spinner size="large" />
                <Text variant="bodyMd" as="p">
                  Processing your try-on image...
                </Text>
              </InlineStack>
            </Card>
          </Layout.Section>
        )}

        {resultImage && (
          <Layout.Section>
            <Card>
              <BlockStack gap="400">
                <Text variant="headingMd" as="h2">
                  Try-On Result
                </Text>
                <Box padding="400">
                  <img
                    src={resultImage}
                    alt="Try-on result"
                    style={{
                      maxWidth: "100%",
                      borderRadius: 12,
                      boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
                    }}
                  />
                </Box>
                <Banner tone="success">
                  <p>Try-on image generated successfully!</p>
                </Banner>
              </BlockStack>
            </Card>
          </Layout.Section>
        )}
      </Layout>
    </Page>
  );
}
