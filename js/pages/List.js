import { store } from "../main.js";
import { embed } from "../util.js";
import { score } from "../score.js";
import { fetchEditors, fetchList, fetchRules, fetchPlayers } from "../content.js";

import Spinner from "../components/Spinner.js";
import LevelAuthors from "../components/List/LevelAuthors.js";

const roleIconMap = {
    owner: "crown",
    admin: "user-gear",
    mod: "user-shield",
    helper: "user-shield",
    dev: "code",
    trial: "user-lock",
};

export default {
    components: { Spinner, LevelAuthors },
    template: `
        <main v-if="loading">
            <Spinner></Spinner>
        </main>
        <main v-else class="page-list">
            <div class="list-container" id="list-container">
                <div class="search-bar">
                     <input id="search-bar" type="text" v-model="searchQuery" placeholder="Search levels..." />
                </div>
                <table class="list" v-if="filteredList.length">
                    <tr v-for="([level, err], i) in filteredList" :key="i" :id="'level-' + getRank(level)">
                        <td class="rank">
                            <p v-if="getRank(level) <= 100" class="type-label-lg">#{{ getRank(level) }}</p>
                            <p v-else class="type-label-lg">Legacy</p>
                        </td>
                        <td class="level" :class="{ 'active': selected == getRank(level)-1, 'error': !level }">
                            <button @click="selected = getRank(level)-1">
                                <span class="type-label-lg">{{ level?.name || \`Error (\${err}.json)\` }}</span>
                            </button>
                        </td>
                    </tr>
                </table>
                <button class="button" @click="showInList()" v-if="filteredList.length > 0 && searchQuery.replace(' ', '') != ''">Show in the list</button>
                <p v-if="filteredList.length === 0">No levels match your search.</p>
            </div>
            <div class="level-container" v-if="selectedLevel">
                <div class="level">
                    <h1>{{ selectedLevel.name }}</h1>
                    <LevelAuthors :author="selectedLevel.author" :creators="selectedLevel.creators" :verifier="selectedLevel.verifier"></LevelAuthors>
                    <iframe class="video" id="videoframe" :src="video" frameborder="0"></iframe>
                    <ul class="stats">
                        <li>
                            <div class="type-title-sm">Points when completed</div>
                            <p>{{ score(selected + 1, 100, selectedLevel.percentToQualify) }}</p>
                        </li>
                        <li>
                            <div class="type-title-sm">ID</div>
                            <p>{{ selectedLevel.id }}</p>
                        </li>
                    </ul>
                    <h2>Records</h2>
                    <p v-if="selected + 1 <= 100"><strong>{{ selectedLevel.percentToQualify }}%</strong> or better to qualify</p>
                    <p v-else>This level does not accept new records.</p>
                    <table class="records">
                        <tr v-for="record in selectedLevel.records" class="record">
                            <td class="percent">
                                <p>{{ record.percent }}%</p>
                            </td>
                            <td class="user">
                                <template v-for="userInfo in [getUserData(record.user)]">
                                    
                                    <a v-if="record.link != 'none'" :href="record.link" target="_blank" class="type-label-lg user-link">
                                        <img v-if="userInfo.country" 
                                            :src="getFlagUrl(userInfo.country)" 
                                            :alt="userInfo.country + ' flag'" 
                                            class="flag-icon" 
                                            loading="lazy">
                                        {{ userInfo.name }}
                                    </a>
                                    
                                    <p v-else class="type-label-lg user-text">
                                        <img v-if="userInfo.country" 
                                            :src="getFlagUrl(userInfo.country)" 
                                            :alt="userInfo.country + ' flag'" 
                                            class="flag-icon" 
                                            loading="lazy">
                                        {{ userInfo.name }}
                                    </p>
                                    
                                </template>
                            </td>

                            <!-- <td class="user">
                                <a v-if="record.link != 'none'" :href="record.link" target="_blank" class="type-label-lg">{{ record.user }}</a>
                                <p v-else class="type-label-lg">{{ record.user }}</p>
                            </td> -->

                            <td class="mobile">
                                <img v-if="record.mobile" :src="\`/assets/phone-landscape\${store.dark ? '-dark' : ''}.svg\`" alt="Mobile">
                            </td>
                            <td class="hz">
                                <p>{{ record.hz }}Hz</p>
                            </td>
                        </tr>
                    </table>
                </div>
            </div>
            <div class="meta-container">
                <div class="meta">
                    <div class="errors" v-show="errors.length > 0">
                        <p class="error" v-for="error of errors">{{ error }}</p>
                    </div>
                    <div class="og">
                        <p class="type-label-md">Website layout made by <a href="https://tsl.pages.dev/" target="_blank">TheShittyList</a></p>
                    </div>
                    <template v-if="editors">
                        <h3>List Editors</h3>
                        <ol class="editors">
                            <li v-for="editor in editors">
                                <img :src="\`/assets/\${roleIconMap[editor.role]}\${store.dark ? '-dark' : ''}.svg\`" :alt="editor.role">
                                <a v-if="editor.link" class="type-label-lg link" target="_blank" :href="editor.link">{{ editor.name }} (@{{ editor.ign }})</a>
                                <p v-else>{{ editor.name }} (@{{editor.ign}})</p>
                            </li>
                        </ol>
                    </template>

                    <template v-for="(rule, rIndex) in rules" :key="'rule-' + rIndex" class="rule-block">
                        <component :is="'h' + rule.severity">{{ rule.name }}</component>
                        <template v-for="(item, iIndex) in rule.content">
                            <p v-if="!item.content" :key="'str-' + iIndex">
                              {{ item }}
                            </p>
                          <template v-else>
                            <component :is="'h' + item.severity" :key="'sub-h-' + iIndex">
                              {{ item.name }}
                            </component>
                            <p v-for="(subItem, sIndex) in item.content" :key="'sub-p-' + iIndex + '-' + sIndex">
                              {{ subItem }}
                            </p>
                          </template>
                        </template>
                    </template>
                </div>
            </div>
        </main>
    `,
    data: () => ({
        list: [],
        editors: [],
        rules: [],
        players: {},
        loading: true,
        selected: 0,
        errors: [],
        searchQuery: "",
        roleIconMap,
        store
    }),
    computed: {
        filteredList() {
            if (!this.searchQuery) return this.list;
            return this.list.filter(([level, err]) => {
                if (!level || !level.name) return false;
                return level.name.toLowerCase().includes(this.searchQuery.toLowerCase());
            });
        },

        selectedLevel() {
            return this.list[this.selected]
                ? this.list[this.selected][0]
                : null;
        },

        video() {
            if (!this.selectedLevel.showcase) {
                return embed(this.selectedLevel.verification);
            }

            return embed(
                this.toggledShowcase
                    ? this.selectedLevel.showcase
                    : this.selectedLevel.verification
            );
        }
    },
    async mounted() {
        // Hide loading spinner
        this.list = await fetchList();
        this.editors = await fetchEditors();
        this.rules = await fetchRules();
        this.players = await fetchPlayers();

        // Error handling
        if (!this.list) {
            this.errors = [
                "Failed to load list. Retry in a few minutes or notify list staff.",
            ];
        } else {
            this.errors.push(
                ...this.list
                    .filter(([_, err]) => err)
                    .map(([_, err]) => {
                        return `Failed to load level. (${err}.json)`;
                    })
            );
            if (!this.editors) {
                this.errors.push("Failed to load list editors.");
            }
            if (!this.rules) {
                this.errors.push("Failed to load list rules.");
            }
        }

        this.loading = false;
    },
    methods: {
        embed,
        score,
        getRank(level) {
            if (!this.selectedLevel) return this.selected + 1;
            return (
                this.list.findIndex(
                (item) => item[0] && item[0].id === level.id
                ) + 1
            );
        },
        showInList() {
            let elementId = "level-" + this.getRank(this.selectedLevel)
            document.getElementById("search-bar").value = ""
            this.searchQuery = ""

            setTimeout(() => {
                let element = document.getElementById(elementId)
                document.getElementById("list-container").scrollTop = element.offsetTop
            }, 100);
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
            
            return `https://flagcdn.com/w40/${countryCode.toLowerCase()}.png`;
        }
    },
};
