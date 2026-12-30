import { defineConfig } from "vitest/config";
export default defineConfig({
  test: {
    environment: "node",
    include: ["firestore-tests/*.spec.ts"],
    testTimeout: 20000,
    hookTimeout: 30000,
  },
});
