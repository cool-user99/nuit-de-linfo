import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        // Isole les grosses dépendances dans leurs propres chunks, mis en cache séparément
        // du code applicatif : évite de ré-télécharger framer-motion/lucide-react à chaque
        // déploiement, et fait disparaître l'avertissement de taille du chunk principal.
        manualChunks: {
          'framer-motion': ['framer-motion'],
          'lucide-react': ['lucide-react'],
        },
      },
    },
  },
});
