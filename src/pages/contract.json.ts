import { readFileSync } from 'node:fs';
/** Which Rails contract this site was built from; scripts/check-live.mjs compares it. */
export const GET = () => new Response(readFileSync('.generated/contract.json', 'utf8'), { headers: { 'Content-Type': 'application/json' } });
