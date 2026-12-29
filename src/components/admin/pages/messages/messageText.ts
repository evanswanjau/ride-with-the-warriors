/** Small readings of a message's text. The server fills in the names (services/bulkMessages.ts). */
const NAMES = /\{\s*(firstName|lastName|bibNumber)\s*\}/gi;

/** Only the {names} a text uses: enough for the server to know whether two people get the same words. */
export const namesIn = (text: string): string => [...new Set((text.match(NAMES) ?? []).map(n => n.replace(/\s/g, '').toLowerCase()))].sort().join('');

/** The letters an SMS holds 160 of; one other sign (an emoji, a curly quote) and it holds 70. */
const PLAIN = /^[\n\r @£$¥èéùìòÇØøÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ!"#¤%&'()*+,\-./0-9:;<=>?¡A-ZÄÖÑÜ§¿a-zäöñüà^{}\\[\]~|€]*$/;
const DOUBLE = /[\^{}\\[\]~|€]/g;

/** About how long the SMS is, with a usual name where a {name} stands, and how many SMS it takes. */
export function smsLength(message: string): { length: number; parts: number; plain: boolean } {
    const text = message.trim().replace(NAMES, 'Wanjiku');
    const plain = PLAIN.test(text);
    const length = text.length + (plain ? (text.match(DOUBLE)?.length ?? 0) : 0);
    const [one, many] = plain ? [160, 153] : [70, 67];
    return { length, parts: length <= one ? 1 : Math.ceil(length / many), plain };
}

export const people = (n: number): string => `${n.toLocaleString()} ${n === 1 ? 'person' : 'people'}`;
export const BY = { sms: 'SMS', email: 'email', both: 'SMS and email' } as const;
/** Counted by email and phone number, not by person. */
export function leftOutWords(n: number, mode: keyof typeof BY): string {
    const [one, many] = { sms: ['phone number', 'phone numbers'], email: ['email', 'emails'], both: ['email or phone number', 'emails and phone numbers'] }[mode];
    return `${n.toLocaleString()} ${n === 1 ? one : many} left out: unsubscribed.`;
}
export const CONTACT = { sms: 'phone number', email: 'email', both: 'phone number or email' } as const;
