import { ELEMENT_NOT_FOUND } from "./errors";
import type { Apv } from "./types";

export class apperaDoc {
    public static get_HTMLElement_id<T extends HTMLElement = HTMLElement>(id: string): T {
        const el = document.getElementById(id);
        if (!el) {
            throw new ELEMENT_NOT_FOUND(`指定されたIDのエレメントは存在しません ${id}`);
        }
        return el as T;
    }

    public static get_Elements_className(className: string): HTMLCollectionOf<Element> {
        const els = document.getElementsByClassName(className);
        if (els.length === 0) {
            throw new ELEMENT_NOT_FOUND(`指定されたクラスの要素は存在しません ${className}`);
        }
        return els;
    }

    public static get_HTMLElements_name(name: string): NodeListOf<HTMLElement> {
        const els = document.getElementsByName(name);
        if (els.length === 0) {
            throw new ELEMENT_NOT_FOUND(`指定された名前の要素は存在しません ${name}`);
        }
        return els as NodeListOf<HTMLElement>;
    }

    public static get_value_id(id: string): string {
        const el = this.get_HTMLElement_id(id);
        const v = el.getAttribute("value");
        return String(v);
    }

    public static get_dataset_id(id: string): string {
        const el = this.get_HTMLElement_id(id);
        return String((el as HTMLElement).dataset?.apv);
    }

    public static click_listener_from_className(className: string, event: (apv: Apv) => void): void {
        const elements = this.get_Elements_className(className);
        for (let i = 0; i < elements.length; i++) {
            const el = elements[i] as HTMLElement;
            const apv = (el.dataset?.apv ?? "") as Apv;
            el.addEventListener("click", () => event(apv));
        }
    }

    public static click_listener_from_id(id: string, event: (ev: MouseEvent) => void): void {
        const el = this.get_HTMLElement_id(id);
        el.addEventListener("click", event);
    }

    public static delete_click_listener(id: string, event: (ev: MouseEvent) => void): void {
        const el = this.get_HTMLElement_id(id);
        el.removeEventListener("click", event);
    }

    public static rewrite_textContent(id: string, textContent: string): void {
        const el = this.get_HTMLElement_id(id);
        el.textContent = textContent;
    }

    public static toggle_HTMLElement_class(id: string, toggle_class: string, state: boolean | null = null): void {
        const el = this.get_HTMLElement_id(id);
        if (state === null) {
            el.classList.toggle(toggle_class);
            return;
        }
        const has = el.classList.contains(toggle_class);
        if (state && !has) {
            el.classList.add(toggle_class);
        }
        if (!state && has) {
            el.classList.remove(toggle_class);
        }
    }

    public static check_state_HTMLElement_class(id: string, toggle_class: string): boolean {
        const el = this.get_HTMLElement_id(id);
        return el.classList.contains(toggle_class);
    }
}