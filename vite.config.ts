import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // để dist/ chạy được ở bất kỳ thư mục con nào
  assetsInclude: ['**/*.glb'], // test đọc thẳng file model
  build: { chunkSizeWarningLimit: 900 }, // Three.js chiếm gần hết, khoảng 130 KB sau nén
});
