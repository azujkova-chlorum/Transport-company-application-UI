const { defineConfig } = require('@vue/cli-service');

const previewHost = process.env.DEV_ALLOWED_HOST;

module.exports = defineConfig({
  transpileDependencies: true,
  devServer: {
    ...(previewHost ? { allowedHosts: [previewHost] } : {}),
    proxy: {
      '/api': {
        target: process.env.API_PROXY_TARGET || 'http://127.0.0.1:8080'
      }
    }
  }
});
