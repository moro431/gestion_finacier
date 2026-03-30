/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#003d82",        // Bleu marine principal
        secondary: "#1e5a96",      // Bleu professionnel
        accent: {
          50: "#faf8f3",
          500: "#d4a574",          // Or/Bronze
          600: "#c49563",          // Or/Bronze plus foncé
          700: "#b08552",          // Or/Bronze encore plus foncé
        },
        neutral: {
          50: "#fafafa",
          100: "#f5f5f5",
          200: "#e5e5e5",
          300: "#d4d4d4",
          400: "#a3a3a3",
          500: "#737373",
          600: "#525252",
          700: "#404040",
          800: "#262626",
          900: "#171717",
        },
      },
      backgroundImage: {
        'gradient-primary': 'linear-gradient(135deg, #003d82 0%, #1e5a96 100%)',
        'gradient-secondary': 'linear-gradient(135deg, #d4a574 0%, #1e5a96 100%)',
      },
      boxShadow: {
        'glass': '0 8px 32px 0 rgba(0, 61, 130, 0.12)',
        'soft': '0 2px 15px -3px rgba(0, 61, 130, 0.05), 0 10px 20px -2px rgba(0, 61, 130, 0.03)',
      },
    },
    screens: {
      xxs:"360px",
      xs: "480px",
      ss: "620px",
      sm: "768px",
      md: "1060px",
      lg: "1200px",
      xl: "1700px",
    },
  },
  plugins: [],
}
