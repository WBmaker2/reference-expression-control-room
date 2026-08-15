import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import ControlRoom from "../app/ControlRoom";
import "../app/globals.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ControlRoom />
  </StrictMode>,
);
