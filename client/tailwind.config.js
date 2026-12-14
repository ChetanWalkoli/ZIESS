/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Fraunces"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        cream: '#FFFBF5',
        peach: '#FFF3E6',
        warmblack: '#1A1A18',
        marigold: {
          DEFAULT: '#FF5C28',
          hover: '#E84A15',
          soft: '#FFF1E8',
        },
        sunflower: '#FFC53D',
        freshgreen: '#1DB87A',
        creatorpink: '#FF6B9D',
        ink: {
          DEFAULT: '#191817',
          body: '#5A5650',
          muted: '#9A948C',
        },
        beige: '#EDE6DA',
        warmborder: '#EDE6DA',
      },
      boxShadow: {
        cta: '0 4px 14px rgba(255, 92, 40, 0.25)',
        'cta-lg': '0 10px 24px rgba(255, 92, 40, 0.34)',
        lift: '0 20px 40px rgba(25, 24, 23, 0.08)',
        polaroid: '0 18px 38px rgba(25, 24, 23, 0.12)',
      },
      keyframes: {
        marquee: {
          '0%': { transform: 'translateX(0%)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        marching: {
          '0%': { backgroundPosition: '0 0, 100% 100%, 0 100%, 100% 0' },
          '100%': { backgroundPosition: '24px 0, calc(100% - 24px) 100%, 0 calc(100% - 24px), 100% 24px' },
        },
        handleHint: {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.12)' },
        },
        dotBounce: {
          '0%, 80%, 100%': { transform: 'translateY(0)' },
          '40%': { transform: 'translateY(-5px)' },
        },
      },
      animation: {
        marquee: 'marquee 28s linear infinite',
        shimmer: 'shimmer 1.6s ease-in-out infinite',
        'handle-hint': 'handleHint 1.4s ease-in-out 2',
        'dot-bounce': 'dotBounce 1s infinite ease-in-out',
      },
    },
  },
  plugins: [],
};
