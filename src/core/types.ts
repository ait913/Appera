export type HeadersMap = Record<string, string>;

export type FormSubmitContext = {
    event: SubmitEvent;
    form: HTMLFormElement;
    data: FormData;
};

// Window submit handlers don't need ctx; form handlers do.
export type SubmitHandler = (ctx?: FormSubmitContext) => void | Promise<void>;
