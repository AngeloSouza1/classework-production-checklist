import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import ProductionChecklist from "./ProductionChecklist";
import "./styles.css";

createRoot(document.getElementById("root")).render(<StrictMode><ProductionChecklist /></StrictMode>);
