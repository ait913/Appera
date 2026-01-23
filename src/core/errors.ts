export class ERROR extends Error {
    public constructor(message: string) {
        super(message);
        this.name = "ERROR";
    }
}

export class CONNECTION_NOT_FAILED extends ERROR {
    public constructor(message: string) {
        super(message);
        this.name = "CONNECTION_NOT_FAILED";
    }
}

export class ELEMENT_NOT_FOUND extends ERROR {
    public constructor(message: string) {
        super(message);
        this.name = "ELEMENT_NOT_FOUND";
    }
}

export class MODULE_ERROR extends ERROR {
    public constructor(message: string) {
        super(message);
        this.name = "MODULE_ERROR";
    }
}