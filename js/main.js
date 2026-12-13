import routes from './routes.js';

const mobileMediaQuery = window.matchMedia('(max-width: 1023px)');

export const store = Vue.reactive({
    dark: JSON.parse(localStorage.getItem('dark')) || false,
    isMobile: mobileMediaQuery.matches,
    toggleDark() {
        this.dark = !this.dark;
        localStorage.setItem('dark', JSON.stringify(this.dark));
    },
});

const handleMediaChange = (event) => {
    store.isMobile = event.matches;
};

if (mobileMediaQuery.addEventListener) {
    mobileMediaQuery.addEventListener('change', handleMediaChange);
} else if (mobileMediaQuery.addListener) {
    mobileMediaQuery.addListener(handleMediaChange);
}

const app = Vue.createApp({
    data: () => ({ store }),
});
const router = VueRouter.createRouter({
    history: VueRouter.createWebHashHistory(),
    routes,
});

app.use(router);

app.mount('#app');
