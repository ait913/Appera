// elements.ts
import {
    ElementArriblesTypeError,
    ElementAPVInvalidError,
    WrapperMountError,
} from "../core/error";
import { random_string } from "../core/tools";

// Variables
export const ModalStatusClassName = "active";

// --------------------
// types
// --------------------
export type HtmlArribles = Record<string, string | number | boolean | null | undefined>;

export type Arribles = Partial<{
    key: string; // 差分レンダ用キー
    id: string;
    classNames: string[];
    textContent: string;
    childElements: aElement[];
    name: string;
    value: string;
    apv: string;
    click_event: (apv: string) => void;
    htmlArribles: HtmlArribles;
}>;

// --------------------
// small guards / utils
// --------------------
function isPlainObject(v: unknown): v is Record<string, unknown> {
    return typeof v === "object" && v !== null && !Array.isArray(v);
}
function assertString(v: unknown, msg: string): asserts v is string {
    if (typeof v !== "string") throw new ElementArriblesTypeError(msg);
}
function assertStringArray(v: unknown, msg: string): asserts v is string[] {
    if (!Array.isArray(v) || !v.every((x) => typeof x === "string")) {
        throw new ElementArriblesTypeError(msg);
    }
}
function assertElementArray(v: unknown, msg: string): asserts v is aElement[] {
    if (!Array.isArray(v) || !v.every((x) => x instanceof aElement)) {
        throw new ElementArriblesTypeError(msg);
    }
}
function assertFunction(v: unknown, msg: string): asserts v is Function {
    if (typeof v !== "function") throw new ElementArriblesTypeError(msg);
}
function assertHtmlArribles(v: unknown, msg: string): asserts v is HtmlArribles {
    if (!isPlainObject(v)) throw new ElementArriblesTypeError(msg);
}
function setOrRemoveAttr(el: HTMLElement, name: string, value: string | null): void {
    if (value == null) el.removeAttribute(name);
    else el.setAttribute(name, value);
}
function headersEqual(a: string[], b: string[]): boolean {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
}

// --------------------
// aElement
// --------------------
export class aElement {
    tagName: string;

    key: string | null = null;
    id: string | null = null;
    classNames: string[] = [];
    textContent: string | null = null;
    childElements: aElement[] = [];
    name: string | null = null;
    value: string | null = null;

    apv: string | null = null;
    click_event: ((apv: string) => void) | null = null;

    htmlArribles: HtmlArribles = {};
    actual_element: HTMLElement | null = null;

    constructor(tagName: string, arribles: Arribles = {}) {
        this.tagName = tagName;
        this.set_arribles(arribles);
    }

    set_arribles(arribles: Arribles): void {
        for (const [item, value] of Object.entries(arribles)) {
            switch (item) {
                case "key":
                    assertString(value, "keyはString型である必要があります");
                    this.key = value;
                    break;

                case "id":
                    assertString(value, "idはString型である必要があります");
                    this.id = value;
                    break;

                case "classNames":
                    assertStringArray(value, "classNamesはString[]型である必要があります");
                    this.classNames = value;
                    break;

                case "textContent":
                    assertString(value, "textContentはString型である必要があります");
                    this.textContent = value;
                    break;

                case "childElements":
                    assertElementArray(value, "childElementsはaElement[]型である必要があります");
                    this.childElements = value;
                    break;

                case "name":
                    assertString(value, "nameはString型である必要があります");
                    this.name = value;
                    break;

                case "value":
                    assertString(value, "valueはString型である必要があります");
                    this.value = value;
                    break;

                case "apv":
                    if (value == null) break;
                    assertString(value, "apvはString型である必要があります");
                    this.apv = value;
                    break;

                case "click_event":
                    assertFunction(value, "click_eventはFunction型である必要があります");
                    this.click_event = value as any;

                    if (this.apv == null) this.apv = random_string(10);
                    break;

                case "htmlArribles":
                    assertHtmlArribles(value, "htmlArriblesはObject型である必要があります");
                    this.htmlArribles = value as HtmlArribles;
                    break;

                default:
                    throw new ElementArriblesTypeError(`指定された項目は存在しません : ${item}`);
            }
        }
    }

    appendChild(child: aElement): void {
        this.childElements.push(child);
    }

    appendClassNames(classNames: string[]): void {
        assertStringArray(classNames, "classNamesはString[]型である必要があります");
        this.classNames.push(...classNames);
    }

    /**
     * DOM生成（イベントは委譲なので addEventListener しない）
     * - 全ノードに actual_element をセットする
     */
    instantiation(): { htmlElement: HTMLElement } {
        const build = (ae: aElement): HTMLElement => {
            const el = document.createElement(ae.tagName);

            if (ae.id != null) el.id = ae.id;
            for (const c of ae.classNames) {
                if (!c) continue;
                el.classList.add(c);
            }

            // 子がいる場合 textContent は差分側で管理（事故防止）
            if (ae.childElements.length === 0 && ae.textContent != null) el.textContent = ae.textContent;

            if (ae.name != null) el.setAttribute("name", ae.name);
            if (ae.value != null) el.setAttribute("value", ae.value);

            if (ae.apv != null) (el as any).dataset.apv = ae.apv;

            for (const [k, v] of Object.entries(ae.htmlArribles)) {
                if (v === undefined || v === false) continue;
                if (v === null || v === true) el.setAttribute(k, "");
                else el.setAttribute(k, String(v));
            }

            ae.actual_element = el;

            for (const child of ae.childElements) {
                el.appendChild(build(child));
            }

            return el;
        };

        const htmlElement = build(this);
        this.actual_element = htmlElement;
        return { htmlElement };
    }
}

// --------------------
// inherited elements
// --------------------
export class aDivElement extends aElement {
    constructor(arribles: Arribles = {}) {
        super("div", arribles);
    }
}

export class aH1Element extends aElement {
    constructor(textContent: string | null = null, arribles: Arribles = {}) {
        if (textContent) arribles["textContent"] = textContent;
        super("h1", arribles);
    }
}
export class aH2Element extends aElement {
    constructor(textContent: string | null = null, arribles: Arribles = {}) {
        if (textContent) arribles["textContent"] = textContent;
        super("h2", arribles);
    }
}
export class aH3Element extends aElement {
    constructor(textContent: string | null = null, arribles: Arribles = {}) {
        if (textContent) arribles["textContent"] = textContent;
        super("h3", arribles);
    }
}
export class aH4Element extends aElement {
    constructor(textContent: string | null = null, arribles: Arribles = {}) {
        if (textContent) arribles["textContent"] = textContent;
        super("h4", arribles);
    }
}
export class aPElement extends aElement {
    constructor(textContent: string | null = null, arribles: Arribles = {}) {
        if (textContent) arribles["textContent"] = textContent;
        super("p", arribles);
    }
}

export type FormSubmitContext = {
    event: SubmitEvent;
    form: HTMLFormElement;
    data: FormData;
};

export type SubmitHandler = (ctx: FormSubmitContext) => void | Promise<void>;

export class aFormElement extends aElement {
    private _onSubmit: SubmitHandler | null = null;

    // ★「どのDOMにバインドしたか」を保持
    private _boundFormEl: HTMLFormElement | null = null;

    constructor(formArribles: {
        id?: string;
        name?: string;
        method?: "get" | "post";
        action?: string;
        onSubmit?: SubmitHandler;
        childElements?: aElement[];
        arribles?: Arribles;
    }) {
        const arribles = formArribles["arribles"] ?? {};

        if (formArribles.id) arribles["id"] = formArribles.id;
        if (formArribles.name) arribles["name"] = formArribles.name;

        if (formArribles.method) {
            arribles["htmlArribles"] = {
                ...(arribles["htmlArribles"] ?? {}),
                method: formArribles.method,
            };
        }
        if (formArribles.action) {
            arribles["htmlArribles"] = {
                ...(arribles["htmlArribles"] ?? {}),
                action: formArribles.action,
            };
        }
        if (formArribles.childElements) arribles["childElements"] = formArribles.childElements;

        super("form", arribles);

        if (formArribles.onSubmit) this.onSubmit(formArribles.onSubmit);
    }

    onSubmit(handler: SubmitHandler): this {
        this._onSubmit = handler;
        this.bindSubmit(); // ★「Once」じゃなく「今のDOMに付いてるか」を見る
        return this;
    }

    toFormData(): FormData {
        const form = this.getForm();
        return new FormData(form);
    }

    /**
     * - DOMがまだ無ければ何もしない
     * - DOMが変わってたら付け直す
     * - 同じDOMなら二重バインドしない
     */
    bindSubmit(): void {
        if (this._onSubmit == null) return;

        const form = this.actual_element;
        if (!(form instanceof HTMLFormElement)) return;

        // 既にこのDOMにバインド済みなら何もしない
        if (this._boundFormEl === form) return;

        // 新しいDOMにバインド
        form.addEventListener("submit", async (event) => {
            if (!this._onSubmit) return;
            event.preventDefault();
            const data = new FormData(form);
            await this._onSubmit({ event, form, data });
        });

        this._boundFormEl = form;
    }

    private getForm(): HTMLFormElement {
        const el = this.actual_element;
        if (!(el instanceof HTMLFormElement)) {
            throw new Error("aFormElement is not instantiated/mounted yet.");
        }
        return el;
    }
}

export class aInputElement extends aElement {
    constructor(inputArribles : {
        type?: string;
        id?: string;
        name?: string;
        placeholder?: string;
        autocomplete?: string;
        arribles?: Arribles;
    }) {
        const arribles = inputArribles["arribles"] ?? {};

        if( inputArribles.id ) arribles["id"] = inputArribles.id;
        if( inputArribles.name ) arribles["name"] = inputArribles.name;
        if( inputArribles.type ) arribles["htmlArribles"] = { ...(arribles["htmlArribles"] ?? {}), type: inputArribles.type };
        if( inputArribles.placeholder ) arribles["htmlArribles"] = { ...(arribles["htmlArribles"] ?? {}), placeholder: inputArribles.placeholder };
        if( inputArribles.autocomplete ) arribles["htmlArribles"] = { ...(arribles["htmlArribles"] ?? {}), autocomplete: inputArribles.autocomplete };
        super("input", arribles);
    }
}

export class aImgElement extends aElement {
    constructor(src: string, alt: string, arribles: Arribles | null = null) {
        const _arribles = arribles ?? {}

        _arribles["htmlArribles"] = { ...(_arribles["htmlArribles"] ?? {}), src : src };
        _arribles["htmlArribles"] = { ...(_arribles["htmlArribles"] ?? {}), alt : alt };
        
        super("img", _arribles);
    }
}
export class aLinkElement extends aElement {
    constructor(label: string, link: string, arribles: Arribles | null = null) {
        const _arribles = arribles ?? {}

        _arribles["textContent"] = label;
        _arribles["htmlArribles"] = { ...(_arribles["htmlArribles"] ?? {}), href : link };
        
        super("a", _arribles);
    }
}

export type Hundler = (apv: string) => void;
export class aButtonElement extends aElement {
    constructor(buttonArribles : {
        type?: string;
        id?: string;
        name?: string;
        label?: string;
        click_event?: Hundler;
        arribles?: Arribles;
    }) {
        const arribles = buttonArribles["arribles"] ?? {};

        if( buttonArribles.id ) arribles["id"] = buttonArribles.id;
        if( buttonArribles.name ) arribles["name"] = buttonArribles.name;
        if( buttonArribles.label ) arribles["textContent"] = buttonArribles.label;
        if( buttonArribles.click_event ) arribles["click_event"] = buttonArribles.click_event;
        if( buttonArribles.type ) arribles["htmlArribles"] = { ...(arribles["htmlArribles"] ?? {}), type: buttonArribles.type };

        super("button", arribles);
    }
}

// --------------------
// aWrapper (diff + delegated click)
// --------------------
export class aWrapper {
    wrapped_dom_id: string;
    wrapped_elements: aElement[] | null;
    mounted_dom: HTMLElement | null;

    // click委譲：apv -> handler
    private handler_map: Map<string, (apv: string) => void> = new Map();
    private delegated_ready = false;

    constructor(wrapped_dom_id: string, wrapped_elements: aElement[] | null = null) {
        this.wrapped_dom_id = wrapped_dom_id;
        this.wrapped_elements = wrapped_elements;
        this.mounted_dom = null;

        this.mount();
        this.ensure_delegated_click();
    }

    add_element(element: aElement): void {
        if (this.wrapped_elements == null) this.wrapped_elements = [];
        this.wrapped_elements.push(element);
    }

    mount(): void {
        const dom = document.getElementById(this.wrapped_dom_id);
        if (dom == null) throw new WrapperMountError(`指定されたIDの要素が見つかりません: ${this.wrapped_dom_id}`);
        this.mounted_dom = dom;
    }

    private ensure_delegated_click(): void {
        if (this.mounted_dom == null) throw new WrapperMountError("Wrapperがマウントされていません");
        if (this.delegated_ready) return;

        this.mounted_dom.addEventListener("click", (ev) => {
            const t = ev.target as HTMLElement | null;
            if (!t) return;

            const hit = t.closest("[data-apv]") as HTMLElement | null;
            if (!hit) return;

            const apv = (hit as any).dataset?.apv as string | undefined;
            if (!apv) return;

            this.handler_map.get(apv)?.(apv);
        });

        this.delegated_ready = true;
    }

    // --------------------
    // handler collection
    // --------------------
    private collect_apv_and_handlers(root: aElement, apvs: string[], handlers: Map<string, (apv: string) => void>): void {
        if (root.click_event != null) {
            if (root.apv == null) throw new ElementAPVInvalidError("click_eventがある要素はapvが必須です");
            apvs.push(root.apv);
            handlers.set(root.apv, root.click_event);
        }
        for (const c of root.childElements) this.collect_apv_and_handlers(c, apvs, handlers);
    }

    private assert_unique_apv(apvs: string[]): void {
        const seen = new Set<string>();
        const dup = new Set<string>();
        for (const apv of apvs) {
            if (seen.has(apv)) dup.add(apv);
            else seen.add(apv);
        }
        if (dup.size !== 0) throw new ElementAPVInvalidError(`apvが重複しています: ${Array.from(dup).join(", ")}`);
    }

    private refresh_handlers(elements: aElement[] | null): void {
        const apvs: string[] = [];
        const next_map = new Map<string, (apv: string) => void>();

        if (elements) {
            for (const el of elements) this.collect_apv_and_handlers(el, apvs, next_map);
        }

        this.assert_unique_apv(apvs);
        this.handler_map = next_map;
    }

    // --------------------
    // diff helpers
    // --------------------
    private resolve_node_key(ae: aElement, index: number): string {
        return ae.key ?? ae.id ?? ae.apv ?? `__index:${index}`;
    }

    private assert_unique_sibling_keys(list: aElement[]): void {
        const seen = new Set<string>();
        const dup = new Set<string>();

        list.forEach((ae, i) => {
            const k = this.resolve_node_key(ae, i);
            if (seen.has(k)) dup.add(k);
            else seen.add(k);
        });

        if (dup.size !== 0) {
            throw new ElementArriblesTypeError(`同一階層でkeyが重複しています: ${Array.from(dup).join(", ")}`);
        }
    }

    private patch_classnames(el: HTMLElement, next: string[]): void {
        el.className = "";
        for (const c of next) el.classList.add(c);
    }

    private is_form_value_element(el: HTMLElement): el is HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement {
        const tag = el.tagName.toLowerCase();
        return tag === "input" || tag === "textarea" || tag === "select";
    }

    private is_focused_within(el: HTMLElement): boolean {
        const ae = document.activeElement as HTMLElement | null;
        if (!ae) return false;
        return el === ae || el.contains(ae);
    }

    private patch_attrs(prev: aElement | null, next: aElement, el: HTMLElement): void {
        // id
        if ((prev?.id ?? null) !== next.id) {
            if (next.id == null) el.removeAttribute("id");
            else el.id = next.id;
        }

        // classNames（順序も含めて完全同期）
        const prev_cls = prev?.classNames ?? [];
        const next_cls = next.classNames ?? [];
        if (!headersEqual(prev_cls, next_cls)) this.patch_classnames(el, next_cls);

        // apv
        if ((prev?.apv ?? null) !== next.apv) {
            if (next.apv == null) delete (el as any).dataset.apv;
            else (el as any).dataset.apv = next.apv;
        }

        // name/value
        if ((prev?.name ?? null) !== next.name) setOrRemoveAttr(el, "name", next.name);

        if ((prev?.value ?? null) !== next.value) {
            if (this.is_form_value_element(el)) {
                // フォーカス中は value 潰さない
                if (!this.is_focused_within(el) && next.value != null) el.value = next.value;
                setOrRemoveAttr(el, "value", next.value);
            } else {
                setOrRemoveAttr(el, "value", next.value);
            }
        }

        // textContent（子が無い時だけ）
        if (next.childElements.length === 0) {
            const prev_txt = prev?.textContent ?? null;
            const next_txt = next.textContent ?? null;
            if (prev_txt !== next_txt) el.textContent = next_txt ?? "";
        }

        // htmlArribles
        const prev_obj = prev?.htmlArribles ?? {};
        const next_obj = next.htmlArribles ?? {};

        // remove
        for (const k of Object.keys(prev_obj)) {
            const v = next_obj[k];
            if (v === undefined || v === false || !(k in next_obj)) el.removeAttribute(k);
        }
        // apply
        for (const [k, v] of Object.entries(next_obj)) {
            if (v === undefined || v === false) {
                el.removeAttribute(k);
                continue;
            }
            if (v === null || v === true) el.setAttribute(k, "");
            else el.setAttribute(k, String(v));
        }
    }

    private create_dom_from(next: aElement): HTMLElement {
        const { htmlElement } = next.instantiation();
        return htmlElement;
    }

    private reconcile_node(prev: aElement | null, next: aElement, parent: HTMLElement, before: ChildNode | null): HTMLElement {
        const prev_el = prev?.actual_element ?? null;

        // tagName違い or prevなし -> 新規
        if (prev == null || prev_el == null || prev.tagName !== next.tagName) {
            const created = this.create_dom_from(next);
            parent.insertBefore(created, before);
            next.actual_element = created;
            return created;
        }

        // reuse
        const el = prev_el;
        next.actual_element = el;

        this.patch_attrs(prev, next, el);
        this.reconcile_children(prev.childElements ?? [], next.childElements ?? [], el);

        return el;
    }

    private reconcile_children(prev_children: aElement[], next_children: aElement[], parent: HTMLElement): void {
        this.assert_unique_sibling_keys(prev_children);
        this.assert_unique_sibling_keys(next_children);

        const prev_map = new Map<string, aElement>();
        prev_children.forEach((c, i) => prev_map.set(this.resolve_node_key(c, i), c));

        let cursor: ChildNode | null = parent.firstChild;

        next_children.forEach((next_c, i) => {
            const k = this.resolve_node_key(next_c, i);
            const prev_c = prev_map.get(k) ?? null;

            const resolved_el = this.reconcile_node(prev_c, next_c, parent, cursor);
            cursor = resolved_el.nextSibling;

            if (prev_c) prev_map.delete(k);
        });

        // remove rest
        for (const [, prev_c] of prev_map) {
            const el = prev_c.actual_element;
            if (el && el.parentNode === parent) parent.removeChild(el);
        }
    }
    private collect_forms(root: aElement, forms: aFormElement[]): void {
        if (root instanceof aFormElement) forms.push(root);
        for (const c of root.childElements) this.collect_forms(c, forms);
    }

    private bind_forms_once(elements: aElement[]): void {
        const forms: aFormElement[] = [];
        for (const el of elements) this.collect_forms(el, forms);
        for (const f of forms) f.bindSubmit();
    }

    // --------------------
    // public render
    // --------------------
    render(elements: aElement[]): void {
        if (this.mounted_dom == null) throw new WrapperMountError("Wrapperがマウントされていません");
        this.ensure_delegated_click();

        // handler更新
        this.refresh_handlers(elements);

        // 初回
        if (this.wrapped_elements == null) {
            this.wrapped_elements = elements;
            this.mounted_dom.textContent = "";
            for (const element of elements) {
                const { htmlElement } = element.instantiation();
                this.mounted_dom.appendChild(htmlElement);
            }
            this.bind_forms_once(elements);
            return;
        }

        // 差分
        const prev = this.wrapped_elements ?? [];
        const next = elements ?? [];
        this.reconcile_children(prev, next, this.mounted_dom);

        this.wrapped_elements = elements;

        this.bind_forms_once(elements);
    }
}
