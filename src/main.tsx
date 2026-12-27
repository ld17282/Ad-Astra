import "@fontsource-variable/dm-sans";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AdAstra } from "./ad-astra/AdAstra";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <main>
      <AdAstra />
    </main>
  </StrictMode>,
);
