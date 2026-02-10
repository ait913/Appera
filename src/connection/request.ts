import type { HeadersMap } from "../core/types";
export type { HeadersMap };

export type HTTPMethod = "GET" | "POST";

export type RequestInitLike = {
    method: HTTPMethod;
    path: string;                // "/login" or "login"
    headers?: HeadersMap;
    body?: unknown;              // GETは基本undefined
};

/**
 * Connection が処理しやすい形に整えた「リクエスト表現」
 * - baseUrl と結合して最終URLを作るのは Connection の責務
 */
export class Request {
    method: HTTPMethod;
    path: string;
    headers: HeadersMap;
    body: unknown;

    constructor(init: RequestInitLike) {
        this.method = init.method;
        this.path = init.path;
        this.headers = init.headers ?? {};
        this.body = init.body;
    }

    static get(path: string, headers: HeadersMap = {}): Request {
        return new Request({ method: "GET", path, headers });
    }

    static post(path: string, body: unknown, headers: HeadersMap = {}): Request {
        return new Request({ method: "POST", path, body, headers });
    }

    /** pathに必ず先頭 "/" を付ける */
    normalizedPath(): string {
        return this.path.startsWith("/") ? this.path : `/${this.path}`;
    }
}
