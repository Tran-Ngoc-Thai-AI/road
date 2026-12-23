import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // để dist/ chạy được ở bất kỳ thư mục con nào
  server: { hmr: false }, // tải lại giữa chặng đua sẽ làm mất ván chơi
  build: { chunkSizeWarningLimit: 900 }, // Three.js chiếm gần hết, khoảng 130 KB sau nén
});
