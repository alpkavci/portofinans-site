import { defineConfig } from 'vite';

// Paketlenen js/css "_/" altına, görseller "assets/" altına: ikisinin önbellek süresi farklı.
export default defineConfig({
  build: { target: 'es2018', assetsDir: '_' },
});
