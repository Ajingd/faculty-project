/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
          950: '#172554',
        },
        surface: {
          50: '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#cbd5e1',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      borderRadius: {
        'fluid-xs': 'clamp(0.25rem, 0.2rem + 0.1vw, 0.375rem)',
        'fluid-sm': 'clamp(0.375rem, 0.3rem + 0.15vw, 0.5rem)',
        'fluid-md': 'clamp(0.5rem, 0.4rem + 0.2vw, 0.75rem)',
        'fluid-lg': 'clamp(0.75rem, 0.6rem + 0.3vw, 1rem)',
        'fluid-xl': 'clamp(1rem, 0.8rem + 0.5vw, 1.25rem)',
        'fluid-2xl': 'clamp(1.25rem, 1rem + 0.6vw, 1.5rem)',
      },
      spacing: {
        'fluid-xs': 'clamp(0.25rem, 0.2rem + 0.15vw, 0.375rem)',
        'fluid-sm': 'clamp(0.5rem, 0.4rem + 0.25vw, 0.75rem)',
        'fluid-md': 'clamp(0.75rem, 0.6rem + 0.5vw, 1.25rem)',
        'fluid-lg': 'clamp(1rem, 0.8rem + 0.75vw, 1.75rem)',
        'fluid-xl': 'clamp(1.5rem, 1.2rem + 1vw, 2.5rem)',
        'fluid-2xl': 'clamp(2rem, 1.5rem + 1.5vw, 3.5rem)',
      },
      fontSize: {
        'fluid-xs': ['clamp(0.7rem, 0.65rem + 0.15vw, 0.75rem)', { lineHeight: '1.5' }],
        'fluid-sm': ['clamp(0.8rem, 0.75rem + 0.2vw, 0.875rem)', { lineHeight: '1.5' }],
        'fluid-base': ['clamp(0.875rem, 0.82rem + 0.25vw, 1rem)', { lineHeight: '1.6' }],
        'fluid-lg': ['clamp(1rem, 0.9rem + 0.4vw, 1.125rem)', { lineHeight: '1.5' }],
        'fluid-xl': ['clamp(1.125rem, 1rem + 0.5vw, 1.25rem)', { lineHeight: '1.4' }],
        'fluid-2xl': ['clamp(1.375rem, 1.1rem + 1vw, 1.75rem)', { lineHeight: '1.3' }],
        'fluid-3xl': ['clamp(1.75rem, 1.3rem + 1.5vw, 2.25rem)', { lineHeight: '1.2' }],
        'fluid-4xl': ['clamp(2.25rem, 1.6rem + 2vw, 3rem)', { lineHeight: '1.1' }],
      },
      boxShadow: {
        'fluid-xs': 'var(--shadow-xs)',
        'fluid-sm': 'var(--shadow-sm)',
        'fluid-md': 'var(--shadow-md)',
        'fluid-lg': 'var(--shadow-lg)',
        'fluid-xl': 'var(--shadow-xl)',
        'fluid-2xl': 'var(--shadow-2xl)',
        'glow': 'var(--shadow-glow)',
        'glow-lg': 'var(--shadow-glow-lg)',
        'inner-soft': 'inset 0 2px 4px rgba(0,0,0,0.04)',
      },
      animation: {
        'fade-in': 'fadeIn 300ms ease-out both',
        'fade-in-up': 'fadeInUp 400ms ease-out both',
        'fade-in-down': 'fadeInDown 400ms ease-out both',
        'fade-in-left': 'fadeInLeft 400ms ease-out both',
        'scale-in': 'scaleIn 300ms cubic-bezier(0.34, 1.56, 0.64, 1) both',
        'slide-in-right': 'slideInRight 300ms ease-out both',
        'slide-in-left': 'slideInLeft 300ms ease-out both',
        'float': 'float 3s ease-in-out infinite',
        'pulse-soft': 'pulse-soft 2s ease-in-out infinite',
        'shimmer': 'shimmer 1.5s ease-in-out infinite',
      },
      backdropBlur: {
        'xs': '2px',
      },
      transitionTimingFunction: {
        'spring': 'cubic-bezier(0.34, 1.56, 0.64, 1)',
        'smooth': 'cubic-bezier(0.4, 0, 0.2, 1)',
      },
    },
  },
  plugins: [],
}
