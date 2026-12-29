export const TABS = [
	{ label: 'Guides', href: '/', match: /^(?!\/(models|api)\/)/ },
	{ label: 'Models', href: '/models/', match: /^\/models\// },
	{ label: 'API reference', href: '/api/', match: /^\/api\// },
];
export const activeTab = (pathname) => TABS.find((tab) => tab.match.test(pathname)) ?? TABS[0];
