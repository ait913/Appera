import type { HeadersMap } from "../core/types";
export type { HeadersMap };

function headersToObject(h: Headers): HeadersMap {
    const o: HeadersMap = {};
    h.forEach((v, k) => (o[k] = v));
    return o;
}

/**
 * fetch Response をアプリ側で扱いやすくしたラッパー
 * - body は text と json を「両方保持」できる（エラー時に特に便利）
 */
export class ResponsePack {
    url: string;
    status: number;
    headers: HeadersMap;

    private _text: string | null;
    private _json: unknown | null;

    constructor(params: {
        url: string;
        status: number;
        headers: HeadersMap;
        text?: string | null;
        json?: unknown | null;
    }) {
        this.url = params.url;
        this.status = params.status;
        this.headers = params.headers;
        this._text = params.text ?? null;
        this._json = params.json ?? null;
    }

    get ok(): boolean {
        return this.status >= 200 && this.status < 300;
    }

    text(): string | null {
        return this._text;
    }

    json<T = unknown>(): T | null {
        return this._json as T | null;
    }

    /**
     * fetch Response から ResponsePack を作る
     * - JSONっぽければ parse を試す（壊れてたら text だけ残す）
     * - 空ボディは null
     */
    static async fromFetch(res: globalThis.Response): Promise<ResponsePack> {
        const url = res.url;
        const status = res.status;
        const headers = headersToObject(res.headers);

        const ct = (res.headers.get("content-type") ?? "").toLowerCase();

        let text: string | null = null;
        let json: unknown | null = null;

        // まず text として読む（1回しか読めないので）
        const raw = await res.text();
        text = raw.length ? raw : null;

        if (text && (ct.includes("application/json") || ct.includes("+json"))) {
            try {
                json = JSON.parse(text);
            } catch {
                json = null;
            }
        }

        return new ResponsePack({ url, status, headers, text, json });
    }
}
