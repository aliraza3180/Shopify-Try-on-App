import { Page, Layout, Card, Text, BlockStack, InlineStack, Icon, Box } from "@shopify/polaris";
import { ImageIcon, UploadIcon, CheckCircleIcon } from "@shopify/polaris-icons";

export default function HomePage() {
  return (
    <Page title="AI Virtual Try-On">
      <Layout>
        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <Text variant="headingLg" as="h2">
                Welcome to AI Virtual Try-On
              </Text>
              <Text variant="bodyMd" as="p" tone="subdued">
                Let your customers virtually try on your products before they buy.
                This app adds a Try-On block to your product pages that allows
                customers to upload their photo and see how your product looks on
                them.
              </Text>
            </BlockStack>
          </Card>
        </Layout.Section>

        <Layout.Section variant="oneThird">
          <Card>
            <BlockStack gap="300">
              <InlineStack gap="200" align="start" blockAlign="center">
                <Icon source={UploadIcon} tone="base" />
                <Text variant="headingMd" as="h3">1. Upload</Text>
              </InlineStack>
              <Text variant="bodyMd" as="p" tone="subdued">
                Customer uploads their photo through the product page block.
              </Text>
            </BlockStack>
          </Card>
        </Layout.Section>

        <Layout.Section variant="oneThird">
          <Card>
            <BlockStack gap="300">
              <InlineStack gap="200" align="start" blockAlign="center">
                <Icon source={ImageIcon} tone="base" />
                <Text variant="headingMd" as="h3">2. Process</Text>
              </InlineStack>
              <Text variant="bodyMd" as="p" tone="subdued">
                The product image is automatically combined with the customer photo using AI.
              </Text>
            </BlockStack>
          </Card>
        </Layout.Section>

        <Layout.Section variant="oneThird">
          <Card>
            <BlockStack gap="300">
              <InlineStack gap="200" align="start" blockAlign="center">
                <Icon source={CheckCircleIcon} tone="base" />
                <Text variant="headingMd" as="h3">3. Preview</Text>
              </InlineStack>
              <Text variant="bodyMd" as="p" tone="subdued">
                The generated try-on result is displayed instantly on the product page.
              </Text>
            </BlockStack>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <Card>
            <BlockStack gap="300">
              <Text variant="headingMd" as="h3">
                Setup Instructions
              </Text>
              <BlockStack gap="200">
                <Text variant="bodyMd" as="p">
                  1. Go to your Shopify Admin &rarr; Online Store &rarr; Themes
                </Text>
                <Text variant="bodyMd" as="p">
                  2. Click Customize on your active theme
                </Text>
                <Text variant="bodyMd" as="p">
                  3. Navigate to a Product page template
                </Text>
                <Text variant="bodyMd" as="p">
                  4. Add the &quot;AI Virtual Try-On&quot; block from the App blocks section
                </Text>
                <Text variant="bodyMd" as="p">
                  5. Save and publish your changes
                </Text>
              </BlockStack>
            </BlockStack>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
