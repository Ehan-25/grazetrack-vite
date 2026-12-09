import { readFileSync } from 'node:fs';

export default readFileSync(new URL('./style.css', import.meta.url), 'utf8');
