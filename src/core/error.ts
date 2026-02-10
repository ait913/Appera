// error.ts

// base error class
export class ApperaError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "ApperaError";
    }
}


// dom error classes
export class HTMLElementsNotFoundError extends ApperaError {
    constructor(message: string) {
        super(message);
        this.name = "HTMLElementsNotFoundError";
    }
}

// element error classes
export class ElementArriblesTypeError extends ApperaError {
    constructor(message: string) {
        super(message);
        this.name = "ElementArriblesTypeError";
    }
}
export class ElementAPVInvalidError extends ApperaError {
    constructor(message: string) {
        super(message);
        this.name = "ElementAPVInvalidError";
    }
}


export class WrapperMountError extends ApperaError {
    constructor(message: string) {
        super(message);
        this.name = "WrapperMountError";
    }
}


export class ModalMountError extends ApperaError {
    constructor(message: string) {
        super(message);
        this.name = "ModalMountError";
    }
}

// window element error classes
export class WindowArriblesTypeError extends ApperaError {
    constructor(message: string) {
        super(message);
        this.name = "WindowArriblesTypeError";
    }
}

// connection error classes
export class ConnectionError extends ApperaError {
    constructor(message: string) {
        super(message);
        this.name = "ConnectionError";
    }
}

export class TimeoutError extends ConnectionError {
    timeoutMs: number;

    constructor(message: string, timeoutMs: number) {
        super(message);
        this.name = "TimeoutError";
        this.timeoutMs = timeoutMs;
    }
}

export class NetworkError extends ConnectionError {
    cause: unknown;

    constructor(message: string, cause: unknown) {
        super(message);
        this.name = "NetworkError";
        this.cause = cause;
    }
}

export class HTTPError extends ConnectionError {
    status: number;
    url: string;
    bodyText: string | null;
    bodyJson: unknown | null;
    headers: Record<string, string>;

    constructor(params: {
        message: string;
        status: number;
        url: string;
        bodyText?: string | null;
        bodyJson?: unknown | null;
        headers?: Record<string, string>;
    }) {
        super(params.message);
        this.name = "HTTPError";
        this.status = params.status;
        this.url = params.url;
        this.bodyText = params.bodyText ?? null;
        this.bodyJson = params.bodyJson ?? null;
        this.headers = params.headers ?? {};
    }
}