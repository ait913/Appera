// connection.ts (generics-enabled)

import { TimeoutError, NetworkError, HTTPError } from "../core/error";
import { Request } from "./request";
import type { HeadersMap } from "../core/types";
import { ResponsePack } from "./response";

export type RetryOptions = {
    times: number;
    baseDelayMs: number;
    maxDelayMs: number;
    jitter?: boolean;
};

export type ConnectionOptions = {
    defaultHeaders?: HeadersMap;
    timeoutMs?: number;

    retry?: Partial<RetryOptions>;
    retryOn?: (res?: ResponsePack, err?: unknown) => boolean;

    credentials?: RequestCredentials;
    mode?: RequestMode;
    cache?: RequestCache;
};

function normalizeBaseUrl(url: string): string {
    return url.replace(/\/+$/, "");
}

function joinUrl(baseUrl: string, path: string): string {
    const p = path.startsWith("/") ? path : `/${path}`;
    return `${baseUrl}${p}`;
}

function sleep(ms: number): Promise<void> {
    return new Promise((r) => setTimeout(r, ms));
}

function clamp(n: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, n));
}

function calcBackoffMs(attempt: number, opt: RetryOptions): number {
    const raw = opt.baseDelayMs * Math.pow(2, attempt - 1);
    let delay = Math.min(opt.maxDelayMs, raw);
    if (opt.jitter) delay = delay * (0.5 + Math.random());
    return Math.floor(delay);
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
    return typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof FormData);
}

function shouldRetryDefault(res?: ResponsePack, err?: unknown): boolean {
    if (err) return true;
    if (!res) return false;
    return [429, 502, 503, 504].includes(res.status);
}

/**
 * Request / ResponsePack を基準に動く Connection
 */
export class Connection {
    private baseUrl: string;
    private defaultHeaders: HeadersMap;
    private timeoutMs: number;

    private retry: RetryOptions;
    private retryOn: (res?: ResponsePack, err?: unknown) => boolean;

    private credentials: RequestCredentials;
    private mode: RequestMode;
    private cache: RequestCache;

    constructor(url: string, options: ConnectionOptions = {}) {
        this.baseUrl = normalizeBaseUrl(url);

        this.defaultHeaders = options.defaultHeaders ?? {};
        this.timeoutMs = options.timeoutMs ?? 15_000;

        const r = options.retry ?? {};
        this.retry = {
            times: clamp(r.times ?? 0, 0, 10),
            baseDelayMs: clamp(r.baseDelayMs ?? 300, 0, 60_000),
            maxDelayMs: clamp(r.maxDelayMs ?? 5_000, 0, 120_000),
            jitter: r.jitter ?? true,
        };

        this.retryOn = options.retryOn ?? shouldRetryDefault;

        this.credentials = options.credentials ?? "same-origin";
        this.mode = options.mode ?? "cors";
        this.cache = options.cache ?? "no-store";
    }

    setBaseUrl(url: string): void {
        this.baseUrl = normalizeBaseUrl(url);
    }

    setHeader(key: string, value: string): void {
        this.defaultHeaders[key] = value;
    }

    removeHeader(key: string): void {
        delete this.defaultHeaders[key];
    }

    async send(req: Request): Promise<ResponsePack> {
        return this.sendWithRetry(req);
    }

    /** GET: 成功なら json/text を返す（T指定可）、失敗なら例外 */
    async get<T = unknown>(path: string, header: HeadersMap = {}): Promise<T> {
        const res = await this.send(Request.get(path, header));
        if (!res.ok) throw this.toHttpError(res);
        return (res.json() ?? res.text()) as T;
    }

    /** POST: 成功なら json/text を返す（T指定可）、失敗なら例外 */
    async post<T = unknown>(path: string, body: unknown, header: HeadersMap = {}): Promise<T> {
        const res = await this.send(Request.post(path, body, header));
        if (!res.ok) throw this.toHttpError(res);
        return (res.json() ?? res.text()) as T;
    }

    /** POST(FormData) のラッパー */
    async form<T = unknown>(path: string, formData: FormData, header: HeadersMap = {}): Promise<T> {
        return this.post<T>(path, formData, header);
    }

    /** POST(JSON) のラッパー */
    async json<T = unknown>(path: string, jsonBody: Record<string, unknown>, header: HeadersMap = {}): Promise<T> {
        return this.post<T>(path, jsonBody, header);
    }

    // --------------------
    // internal
    // --------------------
    private mergeHeaders(extra: HeadersMap): HeadersMap {
        return { ...this.defaultHeaders, ...extra };
    }

    private toHttpError(res: ResponsePack): HTTPError {
        return new HTTPError({
            message: `HTTP Error: ${res.status}`,
            status: res.status,
            url: res.url,
            bodyText: res.text(),
            bodyJson: res.json(),
            headers: res.headers,
        });
    }

    private async sendWithRetry(req: Request): Promise<ResponsePack> {
        const tries = 1 + this.retry.times;

        let lastRes: ResponsePack | undefined;
        let lastErr: unknown = null;

        for (let attempt = 1; attempt <= tries; attempt++) {
            try {
                const res = await this.fetchOnce(req);
                lastRes = res;

                if (!res.ok) {
                    if (attempt < tries && this.retryOn(res, undefined)) {
                        await sleep(calcBackoffMs(attempt, this.retry));
                        continue;
                    }
                    return res;
                }

                return res;
            } catch (err) {
                lastErr = err;

                if (attempt < tries && this.retryOn(lastRes, err)) {
                    await sleep(calcBackoffMs(attempt, this.retry));
                    continue;
                }
                throw err;
            }
        }

        throw lastErr ?? new NetworkError("Unknown network error", null);
    }

    private async fetchOnce(req: Request): Promise<ResponsePack> {
        const url = joinUrl(this.baseUrl, req.normalizedPath());
        const headers = this.mergeHeaders(req.headers);

        const init: RequestInit = {
            method: req.method,
            headers,
            credentials: this.credentials,
            mode: this.mode,
            cache: this.cache,
        };

        if (req.method === "POST") {
            const body = req.body;

            if (body instanceof FormData) {
                init.body = body;
            } else if (typeof body === "string" || body instanceof Blob || body instanceof ArrayBuffer) {
                init.body = body as any;
            } else if (isPlainObject(body)) {
                init.body = JSON.stringify(body);
                if (!("Content-Type" in headers) && !("content-type" in headers)) {
                    (init.headers as HeadersMap)["Content-Type"] = "application/json";
                }
            } else if (body === undefined || body === null) {
                init.body = null as any;
            } else {
                init.body = JSON.stringify(body);
                if (!("Content-Type" in headers) && !("content-type" in headers)) {
                    (init.headers as HeadersMap)["Content-Type"] = "application/json";
                }
            }
        }

        const ctrl = new AbortController();
        init.signal = ctrl.signal;
        const timer = setTimeout(() => ctrl.abort(), this.timeoutMs);

        try {
            const res = await fetch(url, init);
            return await ResponsePack.fromFetch(res);
        } catch (err) {
            if (ctrl.signal.aborted) {
                throw new TimeoutError(`Request timeout: ${this.timeoutMs}ms`, this.timeoutMs);
            }
            throw new NetworkError("Network error (fetch failed)", err);
        } finally {
            clearTimeout(timer);
        }
    }
}
