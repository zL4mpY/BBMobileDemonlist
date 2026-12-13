import { store } from '../main.js';
import { fetchLeaderboard, fetchPlayers } from '../content.js';
import { localize } from '../util.js';

import Spinner from '../components/Spinner.js';

export default {
    components: {
        Spinner,
    },
    data: () => ({
        leaderboard: [],
        players: {},
        loading: true,
        searchQuery: "",
        selected: 0,
        playerPopupOpen: false,
        hasSelectedOnMobile: false,
        err: [],
        store,
    }),
    template: `
        <main v-if="loading">
            <Spinner></Spinner>
        </main>
        <main v-else class="page-leaderboard-container">
            <div class="page-leaderboard">
                <div class="error-container">
                    <p class="error" v-if="err.length > 0">
                        Leaderboard may be incorrect, as the following levels could not be loaded: {{ err.join(', ') }}
                    </p>
                </div>
                <div class="board-container">
                    <div class="search-bar">
                        <input id="search-bar" type="text" v-model="searchQuery" placeholder="Search players..." />
                    </div>
                    <table class="board" v-if="filteredLeaderboard.length">
                        <tr v-for="ientry in filteredLeaderboard" :key="ientry.user">
                            <td class="rank">
                                <p class="type-label-lg">#{{ getPlayerIndex(ientry) + 1 }}</p>
                            </td>
                            <td class="total">
                                <p class="type-label-lg">{{ localize(ientry.total) }}</p>
                            </td>
                            <td class="user" :class="{ 'active': isPlayerActive(ientry) }">
                                <button @click="selectPlayer(ientry)" class="user-btn">
                                    <template v-for="uInfo in [getUserData(ientry.user)]">
                                        <img v-if="uInfo.country" 
                                            :src="getFlagUrl(uInfo.country)" 
                                            :alt="uInfo.country + ' flag'" 
                                            class="flag-icon" 
                                            loading="lazy">
                                        <span class="type-label-lg">{{ uInfo.name }}</span>
                                    </template>
                                </button>
                            </td>
                        </tr>
                    </table>
                    <p v-if="filteredLeaderboard.length === 0">No players match your search.</p>
                </div>
                <div
                    class="player-container"
                    :class="{ 'mobile-popup-overlay': isPlayerPopupOpen }"
                    v-if="entry && (!store.isMobile || isPlayerPopupOpen)"
                    @click.self="closePopup"
                >
                    <div
                        class="popup-card"
                        :role="isPlayerPopupOpen ? 'dialog' : undefined"
                        :aria-modal="isPlayerPopupOpen ? 'true' : undefined"
                        :aria-label="isPlayerPopupOpen ? getUserData(entry.user).name : undefined"
                    >
                        <div class="popup-header">
                            <span class="type-title-sm popup-title">
                                #{{ selected + 1 }} — {{ getUserData(entry.user).name }}
                            </span>
                            <button type="button" class="popup-close" @click="closePopup" aria-label="Close player info">&times;</button>
                        </div>
                        <div class="player popup-body">
                            <h1 class="player-title">
                                #{{ selected + 1 }} 
                                <template v-for="uInfo in [getUserData(entry.user)]">
                                    <img v-if="uInfo.country" 
                                        :src="getFlagUrl(uInfo.country)" 
                                        :alt="uInfo.country + ' flag'" 
                                        class="flag-icon-large" 
                                        loading="lazy">
                                    {{ uInfo.name }}
                                    <p class="username">@{{ entry.user }}</p>
                                </template>
                            </h1>
                            
                            <h3>{{ localize(entry.total) }} points</h3>
                            
                            <h2 v-if="entry.verified.length > 0">Verified ({{ entry.verified.length }})</h2>
                            <table class="table" v-if="entry.verified.length > 0">
                                <tr v-for="(score, idx) in entry.verified" :key="'v-'+idx">
                                    <td class="rank"><p>#{{ score.rank }}</p></td>
                                    <td class="level">
                                        <a class="type-label-lg" target="_blank" :href="score.link">{{ score.level }}</a>
                                    </td>
                                    <td class="score"><p>+{{ localize(score.score) }}</p></td>
                                </tr>
                            </table>

                            <h2 v-if="entry.completed.length > 0">Completed ({{ entry.completed.length }})</h2>
                            <table class="table" v-if="entry.completed.length > 0">
                                <tr v-for="(score, idx) in entry.completed" :key="'c-'+idx">
                                    <td class="rank"><p>#{{ score.rank }}</p></td>
                                    <td class="level">
                                        <a class="type-label-lg" target="_blank" :href="score.link">{{ score.level }}</a>
                                    </td>
                                    <td class="score"><p>+{{ localize(score.score) }}</p></td>
                                </tr>
                            </table>

                            <h2 v-if="entry.progressed.length > 0">Progressed ({{ entry.progressed.length }})</h2>
                            <table class="table" v-if="entry.progressed.length > 0">
                                <tr v-for="(score, idx) in entry.progressed" :key="'p-'+idx">
                                    <td class="rank"><p>#{{ score.rank }}</p></td>
                                    <td class="level">
                                        <a class="type-label-lg" target="_blank" :href="score.link">{{ score.percent }}% {{ score.level }}</a>
                                    </td>
                                    <td class="score"><p>+{{ localize(score.score) }}</p></td>
                                </tr>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </main>
    `,
    computed: {
        isPlayerPopupOpen() {
            return this.store.isMobile && this.playerPopupOpen && Boolean(this.entry);
        },
        entry() {
            return this.leaderboard[this.selected];
        },
        filteredLeaderboard() {
            if (!this.searchQuery) return this.leaderboard;
            return this.leaderboard.filter((user) => {
                if (!user) return false;
                return ((user.user.toLowerCase().includes(this.searchQuery.toLowerCase())) || (this.getUserData(user.user).name.toLowerCase().includes(this.searchQuery.toLowerCase())))
            })
        },
    },
    watch: {
        'store.isMobile'(isMobile) {
            if (!isMobile) {
                this.playerPopupOpen = false;
            }
        },
    },
    async mounted() {
        window.addEventListener('keydown', this.handleKeydown);
        const [leaderboard, err] = await fetchLeaderboard();
        const players = await fetchPlayers();
        this.leaderboard = leaderboard;
        this.players = players;
        this.err = err;
        // Hide loading spinner
        this.loading = false;
    },
    beforeUnmount() {
        window.removeEventListener('keydown', this.handleKeydown);
    },
    methods: {
        localize,
        handleKeydown(event) {
            if (event.key === 'Escape' && this.playerPopupOpen) {
                this.closePopup();
            }
        },
        getPlayerIndex(entry) {
            return this.leaderboard.indexOf(entry);
        },
        isPlayerActive(entry) {
            if (this.store.isMobile && !this.hasSelectedOnMobile) return false;
            return this.selected === this.getPlayerIndex(entry);
        },
        selectPlayer(entry) {
            const index = this.getPlayerIndex(entry);
            if (index === -1) return;
            this.selected = index;
            if (this.store.isMobile) {
                this.hasSelectedOnMobile = true;
                this.playerPopupOpen = true;
            }
        },
        closePopup() {
            this.playerPopupOpen = false;
        },
        getUserData(username) {
            if (!username) return { name: "Unknown", country: null };

            if (this.players[username]) {
                return {
                    name: this.players[username].nickname || username,
                    country: this.players[username].country || null
                };
            }

            const lowerUser = username.toLowerCase();
            const matchedKey = Object.keys(this.players).find(k => k.toLowerCase() === lowerUser);
            
            if (matchedKey) {
                return {
                    name: this.players[matchedKey].nickname || username,
                    country: this.players[matchedKey].country || null
                };
            }

            return { name: username, country: null };
        },
        getFlagUrl(countryCode) {
            if (!countryCode) return "";
            
            return `https://flagcdn.com/w80/${countryCode.toLowerCase()}.png`;
        }
    },
};
