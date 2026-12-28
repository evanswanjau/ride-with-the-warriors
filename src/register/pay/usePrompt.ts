import { useEffect, useState } from 'react';
import type { RiderReport } from '../../publicApi';
import { createPrompt, NEW_PROMPT, type PromptCalls, type PromptState } from './promptMachine';

export interface Prompt extends PromptState {
    /** Sends a prompt to this number (2547XXXXXXXX), unless one is on its way. */
    start: (phone: string) => Promise<void>;
    edit: () => void;
    /** A report was sent, or the item should be checked again. */
    reported: (report: RiderReport | null) => void;
}

/** One M-Pesa prompt (promptMachine.ts) for a page. Its checks stop when the page closes. */
export function usePrompt(calls: PromptCalls): Prompt {
    const [state, setState] = useState<PromptState>(() => ({ ...NEW_PROMPT, report: calls.report ?? null }));
    const [prompt] = useState(() => createPrompt(calls, setState));
    useEffect(() => { prompt.use(calls); });
    useEffect(() => {
        prompt.open();
        return prompt.close;
    }, [prompt]);
    return { ...state, start: prompt.start, edit: prompt.edit, reported: prompt.reported };
}
