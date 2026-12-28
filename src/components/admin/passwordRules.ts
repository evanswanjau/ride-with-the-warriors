const MIN_PASSWORD = 10;

/** What is wrong with a new password typed twice. The server asks for the same length. */
export function passwordMistakes(password: string, confirm: string): { password: string | null; confirm: string | null } {
    const short = password.length < MIN_PASSWORD;
    return {
        password: short ? `Use at least ${MIN_PASSWORD} characters.` : null,
        confirm: !short && password !== confirm ? 'The two passwords are different.' : null,
    };
}
