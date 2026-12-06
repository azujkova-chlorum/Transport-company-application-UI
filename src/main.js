import { createApp } from 'vue'
import App from './App.vue'
import './assets/theme.css'
import router from '@/utils/Router'
import VueApexCharts from "vue3-apexcharts";
import VueResizeObserver from "vue-resize-observer";

const app = createApp(App);
app.use(router);
app.use(VueResizeObserver);
app.use(VueApexCharts);
document.title = 'АвтоПарк: ТО';
app.mount('#app');