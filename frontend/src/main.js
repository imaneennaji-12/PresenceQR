import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import './composables/theme'
import './theme-sombre.css'

const app = createApp(App)

app.use(createPinia())
app.use(router)

app.mount('#app')
