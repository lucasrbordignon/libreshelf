import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

export default defineConfig({
  resolve: {
    alias: [
      {
        find: /^\.\/pdf\.js$/,
        replacement: fileURLToPath(new URL("./src/unsupported-pdf.js", import.meta.url)),
      },
    ],
  },
});
