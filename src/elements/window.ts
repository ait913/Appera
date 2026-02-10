import { aElement, aDivElement, aButtonElement, Arribles } from "./elements";
import { Modal } from "./modal";
import { WindowArriblesTypeError } from "../core/error";
import { random_string } from "../core/tools";
import type { SubmitHandler } from "../core/types";

/**
 * ボタン押下時に実行されるハンドラ
 * - null の場合、そのボタンは描画されない
 */
export type { SubmitHandler };

/**
 * submit 領域に配置されるボタン定義
 * key   : ボタンに表示されるテキスト
 * value : クリック時に実行される関数 or null
 */
export type Submit = Record<string, SubmitHandler | null>;

/**
 * aWindowElement に渡す属性
 * Window 本体とは分離された「見た目用」の属性群
 */
export type WindowElementArribles = Partial<{
    title: string | null;
    contents: aElement[] | null;
    submit: Submit | null;
    className: string;
}>;

/**
 * Window の見た目（DOM構造）を担当するクラス
 * - 状態を持つが、Modal の制御は行わない
 */
export class aWindowElement {
    title: string | null;
    contents: aElement[] | null;
    submit: Submit | null;
    className: string;

    constructor(
        title: string | null = null,
        contents: aElement[] | null = null,
        submit: Submit | null = null,
        className: string | null = null
    ) {
        this.title = title;
        this.contents = contents;
        this.submit = submit;
        this.className = className ?? "ct-window";
    }

    /** タイトルのみ更新 */
    update_title(title: string | null) {
        this.title = title;
    }

    /** コンテンツのみ更新 */
    update_contents(contents: aElement[] | null) {
        this.contents = contents;
    }

    /** submit 定義のみ更新 */
    update_submit(submit: Submit | null) {
        this.submit = submit;
    }

    /** すべてまとめて更新 */
    updates(
        title: string | null,
        contents: aElement[] | null,
        submit: Submit | null
    ) {
        this.title = title;
        this.contents = contents;
        this.submit = submit;
    }

    /**
     * Window の DOM を生成する
     * - title / contents / submit は存在するものだけ描画
     */
    render(): aDivElement {
        const window_element = new aDivElement({
            classNames: [`${this.className}-container`],
        });

        if (this.title) {
            window_element.appendChild(
                new aDivElement({
                    textContent: this.title,
                    classNames: [`${this.className}-title`],
                })
            );
        }

        if (this.contents) {
            window_element.appendChild(
                new aDivElement({
                    classNames: [`${this.className}-contents`],
                    childElements: this.contents,
                })
            );
        }

        if (this.submit) {
            const entries = Object.entries(this.submit).filter(
                ([, handler]) => handler !== null
            );

            if (entries.length) {
                const submit_element = new aDivElement({
                    classNames: [`${this.className}-submit`],
                });

                let isPrimary = true;
                for (const [name, handler] of entries) {
                    //const arribles: Arribles = {classNames:[]};
                    //if (isPrimary) {
                    //    arribles["classNames"]?.push("primary");
                    //    isPrimary = false;
                    //}

                    submit_element.appendChild(
                        new aButtonElement({label:name, click_event:handler as () => void})
                    );
                        
                }

                window_element.appendChild(submit_element);
            }
        }

        return window_element;
    }
}

/**
 * aWindow に渡される初期化用属性
 * - 実行時型チェックが行われる
 */
export type WindowArribles = Partial<{
    id: string | null;
    base_className: string | null;
    title: string | null;
    contents: aElement[] | null;
    submit: Submit | null;
}>;

/* ====================
 * type guards
 * ==================== */

/** string | null 判定 */
function isStringOrNull(v: unknown): v is string | null {
    return v === null || typeof v === "string";
}

/** aElement[] | null 判定 */
function isAElementArrayOrNull(v: unknown): v is aElement[] | null {
    return v === null || (Array.isArray(v) && v.every(e => e instanceof aElement));
}

/** Submit | null 判定 */
function isSubmitOrNull(v: unknown): v is Submit | null {
    if (v === null) return true;
    if (typeof v !== "object" || Array.isArray(v)) return false;

    for (const [, handler] of Object.entries(v as Record<string, unknown>)) {
        if (handler !== null && typeof handler !== "function") return false;
    }
    return true;
}

/**
 * Window コンポーネントの本体
 * - Modal を内包し、開閉制御を行う
 * - aWindowElement は描画専用として分離
 */
export class aWindow {
    /** Modal の root element */
    element: aDivElement;

    private id: string | null = null;
    private base_className: string | null = null;
    private title: string | null = null;
    private contents: aElement[] | null = null;
    private submit: Submit | null = null;

    private windowElement: aWindowElement;
    private modal: Modal;

    constructor(arribles: WindowArribles) {
        this.set_arribles(arribles);

        this.windowElement = new aWindowElement(
            this.title,
            this.contents,
            this.submit,
            this.base_className
        );

        this.modal = new Modal(
            [this.windowElement.render()],
            this.id,
            this.base_className
        );

        this.element = this.modal.element;
    }

    /**
     * submit 定義を正規化する
     * - handler が null の場合は close() を割り当てる
     */
    private normalize_submit(submit: Submit | null): Submit | null {
        if (!submit) return null;

        const s: Submit = {};
        for (const [name, handler] of Object.entries(submit)) {
            s[name] = handler ?? (() => this.modal.close());
        }
        return s;
    }

    /**
     * WindowArribles を検証・適用する
     * - 不正な型が来た場合は例外を投げる
     */
    private set_arribles(arribles: WindowArribles) {
        for (const [key, value] of Object.entries(arribles)) {
            switch (key) {
                case "id":
                case "title":
                    if (!isStringOrNull(value)) {
                        throw new WindowArriblesTypeError(
                            `${key} は string | null である必要があります`
                        );
                    }
                    (this as any)[key] = value;
                    break;

                case "base_className":
                    if (!isStringOrNull(value)) {
                        throw new WindowArriblesTypeError(
                            "base_className は string | null である必要があります"
                        );
                    }
                    this.base_className = value ?? random_string(10);
                    break;

                case "contents":
                    if (!isAElementArrayOrNull(value)) {
                        throw new WindowArriblesTypeError(
                            "contents は aElement[] | null である必要があります"
                        );
                    }
                    this.contents = value;
                    break;

                case "submit":
                    if (!isSubmitOrNull(value)) {
                        throw new WindowArriblesTypeError(
                            "submit は Submit 型である必要があります"
                        );
                    }
                    this.submit = this.normalize_submit(value);
                    break;
            }
        }
    }

    /** Window を開く */
    open() {
        if (!this.modal.isMounted()) this.modal.render();
        this.modal.open();
    }

    /** Window を閉じる */
    close() {
        this.modal.close();
    }

    /** 開閉をトグル */
    switch() {
        this.modal.switch();
    }

    /** title 更新 */
    update_title(title: string | null) {
        this.title = title;
        this.windowElement.update_title(title);
        this.render();
    }

    /** contents 更新 */
    update_contents(contents: aElement[] | null) {
        this.contents = contents;
        this.windowElement.update_contents(contents);
        this.render();
    }

    /** submit 更新 */
    update_submit(submit: Submit | null) {
        const s = this.normalize_submit(submit);
        this.submit = s;
        this.windowElement.update_submit(s);
        this.render();
    }

    /** まとめて更新 */
    updates(
        title: string | null,
        contents: aElement[] | null,
        submit: Submit | null
    ) {
        const s = this.normalize_submit(submit);
        this.title = title;
        this.contents = contents;
        this.submit = s;
        this.windowElement.updates(title, contents, s);
        this.render();
    }

    /** 再描画 */
    render() {
        this.modal.render([this.windowElement.render()]);
    }
}
