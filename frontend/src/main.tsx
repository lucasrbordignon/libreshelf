import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-700.css";
import "@fontsource/eb-garamond/latin-400.css";
import "@fontsource/literata/latin-400.css";
import "@fontsource/atkinson-hyperlegible/latin-400.css";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./styles.css";

const root = document.getElementById("root");
if (!root) throw new Error("Missing application root");
createRoot(root).render(<App />);
