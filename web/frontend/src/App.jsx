import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AppProvider } from "@shopify/polaris";
import "@shopify/polaris/build/esm/styles.css";
import { NavigationMenu } from "@shopify/app-bridge-react";
import translations from "@shopify/polaris/locales/en.json";
import HomePage from "./pages/HomePage";
import TryOnPage from "./pages/TryOnPage";

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider i18n={translations}>
        <NavigationMenu
          navigationLinks={[
            { label: "Try-On", destination: "/try-on" },
          ]}
        />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/try-on" element={<TryOnPage />} />
        </Routes>
      </AppProvider>
    </BrowserRouter>
  );
}
