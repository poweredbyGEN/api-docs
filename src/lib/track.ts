// Names and choices only. Never a key, an ID, a prompt or a response.
export const track = (event: string, params: Record<string, string | number> = {}) => (window as any).gtag?.('event', event, params);
