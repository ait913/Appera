export function random_string(len: number): string {
    const alphabet = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    const n = Math.max(0, Math.floor(len));
    let out = "";
    for (let i = 0; i < n; i++) {
        const idx = Math.floor(Math.random() * alphabet.length);
        out += alphabet[idx];
    }
    return out;
}
