/** The words and checks of "I paid, but got no confirmation" (PaymentReport.tsx), apart from the screen. */
import { codeMistake, parseKes } from '../../utils/moneyInput';
import { PHONE_HINT, isKenyanPhone } from '../fields';
import type { PromptState } from './promptMachine';

export const REPORT_LINK = 'I paid, but got no confirmation';
export const SENT_TITLE = 'We got your details.';
export const SENT_NEXT = 'Do not pay again. We will confirm once we have checked.';

/** Not while the prompt is fresh: M-Pesa may still answer. After a "no" from us, also before one. */
export const mayReport = ({ status, report }: Pick<PromptState, 'status' | 'report'>, always = false) =>
    status === 'late' || status === 'checking' || (status !== 'waiting' && status !== 'sending' && status !== 'busy' && (always || report?.status === 'REJECTED'));

/** What is wrong with each field; no keys when it can be sent. The server checks the same. */
export function reportMistakes({ code, amount, phone }: { code: string; amount: string; phone: string }): { code?: string; amount?: string; phone?: string } {
    const wrongCode = codeMistake(code);
    return {
        ...(wrongCode && { code: wrongCode }),
        ...(!parseKes(amount) && { amount: 'Enter whole shillings, like 2000.' }),
        ...(!isKenyanPhone(phone) && { phone: PHONE_HINT }),
    };
}
