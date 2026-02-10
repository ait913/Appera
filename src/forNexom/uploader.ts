import { Connection } from "../connection/connection";

export const DEFAULT_CHUNK_SIZE = 5 * 1024 * 1024;

// fixed default chunk size (5MB)
export function chunk_size(): number {
    return DEFAULT_CHUNK_SIZE;
}

export type UploadStatus =
    | "REGISTERING"
    | "INIT"
    | "UPLOADING"
    | "COMMITTING"
    | "DONE"
    | "ERROR";

export type UploadNotice = {
    status: UploadStatus;
    message?: string;
    public_id?: string;
    filename?: string;
    size?: number;
    total_chunks?: number;
    chunk?: number;
    bytesSent?: number;
    totalBytes?: number;
    percent?: number;
    error?: unknown;
};


export type UploadOptions = {
    filename?: string;
    chunkSize?: number;
    onNotify?: (note: UploadNotice) => void;
};

export type UploaderOptions = {
    retryTimes?: number;
    onNotify?: (note: UploadNotice) => void;
    chunkSize?: number;
    connection?: Connection;
};

function bytesToHex(buf: ArrayBuffer): string {
    const bytes = new Uint8Array(buf);
    let out = "";
    for (let i = 0; i < bytes.length; i++) {
        out += bytes[i].toString(16).padStart(2, "0");
    }
    return out;
}

async function sha256_hex(data: ArrayBuffer): Promise<string> {
    const digest = await crypto.subtle.digest("SHA-256", data);
    return bytesToHex(digest);
}

async function sha256_blob(blob: Blob): Promise<string> {
    const buf = await blob.arrayBuffer();
    return sha256_hex(buf);
}

function calc_total_chunks(size: number, chunkSize: number): number {
    if (size <= 0) return 1;
    return Math.max(1, Math.ceil(size / chunkSize));
}

export class MultiPartUploaderForNexom {
    private conn: Connection;
    private notify: ((note: UploadNotice) => void) | null;
    private defaultChunkSize: number;

    constructor(url: string, options: UploaderOptions = {}) {
        this.conn =
            options.connection ??
            new Connection(url, {
                retry: { times: options.retryTimes ?? 5 },
            });
        this.notify = options.onNotify ?? null;
        this.defaultChunkSize = options.chunkSize ?? chunk_size();
    }

    setNotify(fn: ((note: UploadNotice) => void) | null): void {
        this.notify = fn;
    }

    private emit(note: UploadNotice): void {
        if (this.notify) this.notify(note);
    }

    async upload(file: Blob, options: UploadOptions = {}): Promise<string> {
        const filename =
            file instanceof File ? file.name : options.filename;

        if (!filename) {
            throw new Error("filename is required for Blob uploads");
        }

        const size = file.size;
        const chunkSize = options.chunkSize ?? this.defaultChunkSize;
        const total_chunks = calc_total_chunks(size, chunkSize);

        this.emit({ status: "REGISTERING", filename, size, total_chunks });

        const fileHash = await sha256_blob(file);
        const reg = await this.conn.json<{ ok: boolean; public_id: string }>(
            "/register",
            {
                filename,
                size,
                total_chunks,
                sha256: fileHash,
            },
        );

        if (!reg || !reg.ok || !reg.public_id) {
            this.emit({ status: "ERROR", message: "register failed" });
            throw new Error("register failed");
        }

        const public_id = reg.public_id;
        this.emit({ status: "INIT", public_id, filename, size, total_chunks });

        let uploadedBytes = 0;
        for (let i = 0; i < total_chunks; i++) {
            const start = i * chunkSize;
            const end = Math.min(size, start + chunkSize);
            const chunk = file.slice(start, end);
            const chunkHash = await sha256_blob(chunk);

            const fd = new FormData();
            fd.append("public_id", public_id);
            // server expects 0-based chunk index
            fd.append("count", String(i));
            fd.append("sha256", chunkHash);
            fd.append("file", chunk, `${filename}.part${i + 1}`);

            const percent = size ? Math.floor((uploadedBytes / size) * 100) : 0;
            this.emit({
                status: "UPLOADING",
                public_id,
                filename,
                size,
                total_chunks,
                chunk: i,
                bytesSent: uploadedBytes,
                totalBytes: size,
                percent,
            });

            await this.conn.form("/uploads", fd);

            uploadedBytes += end - start;
            const percentDone = size ? Math.floor((uploadedBytes / size) * 100) : 100;
            this.emit({
                status: "UPLOADING",
                public_id,
                filename,
                size,
                total_chunks,
                chunk: i,
                bytesSent: uploadedBytes,
                totalBytes: size,
                percent: percentDone,
            });
        }

        this.emit({ status: "COMMITTING", public_id, filename, size, total_chunks });
        await this.conn.json("/commit", { public_id });

        this.emit({ status: "DONE", public_id, filename, size, total_chunks, percent: 100 });
        return public_id;
    }
}
