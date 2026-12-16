import {defineConfig} from 'vitepress';
import {navBarRoutes} from './routes/navbar';
import {sidebarRoutes} from "./routes/sidebar/index.js";

export default defineConfig({
    title: 'PrivateAim',
    base: '/',
    head: [['link', {rel: 'icon', href: '/images/icon/favicon.ico'}]],
    ignoreDeadLinks: "localhostLinks",
    themeConfig: {
        search: {
            provider: 'local',
            options: {
                _render(src, env, md) {
                    const html = md.render(src, env);
                    if (env.relativePath.startsWith('versions')) return '';
                    const area = env.relativePath.match(/^guide\/(user|admin|deployment)\//)?.[1];
                    if (!area) return html;
                    return html.replace(/<h1[^>]*>/, h1 => `${h1}${area.toUpperCase()} › `);
                },
                miniSearch: {
                    options: {
                        processTerm: (term) => {
                            const word = term.toLowerCase();
                            const parts = [word];
                            for (let i = 1; i < word.length - 3; i++) parts.push(word.slice(i));
                            return parts;
                        }

                    },
                    searchOptions: {
                        processTerm: (term) => term.toLowerCase(),
                        combineWith: 'AND',
                        prefix: true,
                        fuzzy: false,
                        boost: {
                            title: 4, titles: 2, text: 1
                        }
                    }
                }
            }},
        socialLinks: [
            {icon: 'github', link: 'https://github.com/PrivateAim'},
            {icon: 'discord', link: 'https://discord.gg/yCTX7ePnhb'},
        ],
        editLink: {
            pattern: 'https://github.com/PrivateAim/documentation/edit/master/src/:path',
            text: 'Edit this page on GitHub'
        },
        logo: {
            light: '/images/icon/icon_flame_dark.png',
            dark: '/images/icon/icon_flame_light.png'
        },
        siteTitle: false,
        nav: navBarRoutes,
        sidebar: sidebarRoutes,
        footer: {
            copyright: 'Copyright © 2023-present PrivateAim Consortia'
        }
    }
});
