import { BASE } from './base.mjs';
export const TABS = [
	{ label: 'Guides', href: '/', match: /^(?!\/(models|functions|endpoints)\/)/ },
	{ label: 'Models', href: '/models/', match: /^\/(models|functions)\// },
	{ label: 'API reference', href: '/endpoints/', match: /^\/endpoints\// },
];
export const pathOf = (pathname) => (pathname.startsWith(BASE) ? pathname.slice(BASE.length) : pathname) || '/';
export const activeTab = (pathname) => TABS.find((tab) => tab.match.test(pathOf(pathname))) ?? TABS[0];
