import { MODULE_ERROR } from "./errors";
import { apperaTools } from "./tools";
import { apperaDoc } from "./doc";
import type { Apv, ClickHandler, ElementArribles, HtmlAttrs } from "./types";

type CreateResult = {
    htmlElement: HTMLElement;
    click_events: Record<Apv, ClickHandler>;
};

export class apperaElement {
    public tagName: string;
    public arribles: ElementArribles;

    public id: string | null = null;
    public classNames: string[] = [];
    public textContent: string | null = null;
    public childElements: apperaElement[] = [];
    public name: string | null = null;
    public value: string | null = null;
    public dataset: string | null = null; // apv
    public click_event: ClickHandler | null = null;
    public htmlArribles: HtmlAttrs = {};

    public actual_element: HTMLElement | null = null;

    public constructor(tagName: string, arribles: ElementArribles = {}) {
        this.tagName = tagName;
        this.arribles = arribles;
        this.set_arribles(arribles);
    }

    public set_arribles(arribles: ElementArribles): void {
        for (const [item, value] of Object.entries(arribles)) {
            switch (item) {
                case "id":
                    if (!apperaTools.isString(value)) {
                        throw new MODULE_ERROR(`${item}はString型である必要があります`);
                    }
                    this.id = value;
                    break;

                case "classNames":
                    if (!apperaTools.isStringArray(value)) {
                        throw new MODULE_ERROR(`${item}はString[]型である必要があります`);
                    }
                    this.classNames = [...value];
                    break;

                case "textContent":
                    if (!apperaTools.isString(value)) {
                        throw new MODULE_ERROR(`${item}はString型である必要があります`);
                    }
                    this.textContent = value;
                    break;

                case "childElements":
                    if (!Array.isArray(value) || !value.every((v) => v instanceof apperaElement)) {
                        throw new MODULE_ERROR(`${item}はapperaElement[]型である必要があります`);
                    }
                    this.childElements = [...value];
                    break;

                case "name":
                    if (!apperaTools.isString(value)) {
                        throw new MODULE_ERROR(`${item}はString型である必要があります`);
                    }
                    this.name = value;
                    break;

                case "value":
                    if (!apperaTools.isString(value)) {
                        throw new MODULE_ERROR(`${item}はString型である必要があります`);
                    }
                    this.value = value;
                    break;

                case "dataset":
                    if (value == null) {
                        break;
                    }
                    if (!apperaTools.isString(value)) {
                        throw new MODULE_ERROR(`${item}はString型である必要があります`);
                    }
                    this.dataset = value;
                    break;

                case "click_event":
                    if (typeof value !== "function") {
                        throw new MODULE_ERROR(`${item}はFunction型である必要があります`);
                    }
                    this.click_event = value as ClickHandler;

                    // 既存互換: listener class + apv 自動生成
                    if (!this.classNames.includes("c4_listener")) {
                        this.classNames.push("c4_listener");
                    }
                    if (this.dataset == null) {
                        this.dataset = apperaTools.random_string(10);
                    }
                    break;

                case "htmlArribles":
                    if (!apperaTools.isObject(value)) {
                        throw new MODULE_ERROR(`${item}はObject型である必要があります`);
                    }
                    this.htmlArribles = value as HtmlAttrs;
                    break;

                default:
                    throw new MODULE_ERROR(`指定された項目は存在しません : ${item}`);
            }
        }
    }

    public appendChild(child: apperaElement): void {
        this.childElements.push(child);
    }

    public appendClassNames(classNames: string[]): void {
        if (!apperaTools.isStringArray(classNames)) {
            throw new MODULE_ERROR("classNamesはString[]型である必要があります");
        }
        this.classNames.push(...classNames);
    }

    /**
     * DOMを生成して返す（挿入はしない）
     */
    public create(): CreateResult {
        const click_events: Record<Apv, ClickHandler> = {};

        const applyBasic = (node: apperaElement): HTMLElement => {
            const el = document.createElement(node.tagName);

            if (node.id != null) {
                el.id = node.id;
            }
            if (node.classNames.length) {
                node.classNames.forEach((c) => el.classList.add(c));
            }
            if (node.textContent != null) {
                el.textContent = node.textContent;
            }

            if (node.name != null) {
                el.setAttribute("name", node.name);
            }
            if (node.value != null) {
                el.setAttribute("value", node.value);
            }

            if (node.dataset != null) {
                el.dataset.apv = node.dataset;
            }

            // FIX: Object に length は無いので keys で判定
            if (Object.keys(node.htmlArribles).length) {
                for (const [k, v] of Object.entries(node.htmlArribles)) {
                    if (v === null || v === undefined) {
                        el.setAttribute(k, "");
                        continue;
                    }
                    if (v === false) {
                        // false は「付けない」に寄せる
                        continue;
                    }
                    if (v === true) {
                        el.setAttribute(k, "");
                        continue;
                    }
                    el.setAttribute(k, String(v));
                }
            }

            return el;
        };

        const walk = (node: apperaElement): HTMLElement => {
            const el = applyBasic(node);

            if (node.click_event && node.dataset) {
                click_events[node.dataset as Apv] = node.click_event;
            }

            for (const child of node.childElements) {
                el.appendChild(walk(child));
            }
            return el;
        };

        const root = walk(this);
        this.actual_element = root;

        return {
            htmlElement: root,
            click_events: click_events,
        };
    }

    /**
     * 指定IDの親要素へ挿入（クリックイベントは「従来互換」で登録）
     * NOTE: 全描画運用だと多重登録しやすいので、将来的には delegation を推奨
     */
    public insertForId(parentId: string): void {
        const parent = apperaDoc.get_HTMLElement_id(parentId);
        const created = this.create();

        parent.appendChild(created.htmlElement);

        const entries = Object.entries(created.click_events);
        if (!entries.length) {
            return;
        }

        // 既存互換：c4_listener に対して apv一致で発火
        for (const [apv, fn] of entries) {
            apperaDoc.click_listener_from_className("c4_listener", (click_apv) => {
                if (click_apv === apv) {
                    fn(apv);
                }
            });
        }
    }
}

/**
 * Array拡張（互換用）
 */
export class apperaElements extends Array<apperaElement> {
    public constructor(...items: apperaElement[]) {
        super(...items);
    }
}

/**
 * 互換：div
 */
export class apperaDivElement extends apperaElement {
    public constructor(arribles: ElementArribles = {}) {
        super("div", arribles);
    }
}

/**
 * 互換：img
 */
export class apperaImgElement extends apperaElement {
    public constructor(src: string, classNames: string[] = []) {
        super("img", {
            classNames: classNames,
            htmlArribles: { src: src },
        });
    }
}

/**
 * 互換：a
 */
export class apperaLinkElement extends apperaElement {
    public constructor(href: string, classNames: string[] = [], childElements: apperaElement[] = [], download: string | null = null) {
        const cn = [...classNames, "c4_p_a"];
        const attrs: Record<string, string | null> = { href: href };
        if (download) {
            attrs["download"] = download;
        }
        super("a", {
            classNames: cn,
            childElements: childElements,
            htmlArribles: attrs,
        });
    }
}