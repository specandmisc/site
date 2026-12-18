import { defineConfig } from "vite";
import viteBasepath from 'vite-basepath';
export default defineConfig({
  plugins: [viteBasepath()],
    base: "/site/"
});