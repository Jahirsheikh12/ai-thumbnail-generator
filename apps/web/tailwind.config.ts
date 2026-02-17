import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#121212",
        cloud: "#f2f1eb",
        ember: "#d04721",
        pine: "#1f4b43",
        amber: "#eda31e"
      },
      boxShadow: {
        card: "0 14px 40px rgba(18, 18, 18, 0.15)"
      }
    }
  },
  plugins: []
} satisfies Config;
