import { MODULE_ERROR } from "./errors";

export class apperaTools {
    public static isAsync(func: Function): boolean {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return (func as any)?.constructor?.name === "AsyncFunction";
    }

    public static random_string(length: number): string {
        const S = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789|_?,-^¥";
        const N = Math.max(0, length | 0);
        const bytes = crypto.getRandomValues(new Uint8Array(N));
        return Array.from(bytes).map((n) => S[n % S.length]).join("");
    }

    /**
     * 既存互換: "A::B,C::D" を {A:B, C:D} に
     * 注意: 値に "," や "::" を含むと壊れる（将来はJSON化推奨）
     */
    public static ex_data_pass(args: string): Record<string, string> {
        const data: Record<string, string> = {};
        const parts = (args ?? "").split(",");
        for (const part of parts) {
            const [name, value] = part.split("::");
            if (!name) {
                continue;
            }
            data[name] = value ?? "";
        }
        return data;
    }

    public static get_cookie(key: string): string | null {
        const cookie_string = document.cookie.split(";");
        for (const record of cookie_string) {
            const [k, v] = record.split("=");
            if ((k ?? "").trim() === key) {
                return (v ?? "").trim();
            }
        }
        return null;
    }

    public static set_cookie(key: string, value: string, maxAge: number): void {
        document.cookie = `${key}=${value}; Max-Age=${maxAge};`;
    }

    public static assert(condition: unknown, message: string): asserts condition {
        if (!condition) {
            throw new MODULE_ERROR(message);
        }
    }

    public static isString(v: unknown): v is string {
        return typeof v === "string";
    }

    public static isStringArray(v: unknown): v is string[] {
        return Array.isArray(v) && v.every((x) => typeof x === "string");
    }

    public static isObject(v: unknown): v is Record<string, unknown> {
        return typeof v === "object" && v !== null && !Array.isArray(v);
    }
}