import { createApp } from 'vue';
import App from './App.vue';
import './styles/main.css';
if (new URLSearchParams(location.search).has('physics')) {
  import('./components/PhysicsLab.vue').then(({default: Lab}) => createApp(Lab).mount('#app'));
} else createApp(App).mount('#app');
