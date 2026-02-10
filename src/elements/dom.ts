import { HTMLElementsNotFoundError } from "../core/error";

/**
 * DOM操作のユーティリティ
 * - 「見つからない」は例外で落とす（Apperaの方針に合わせる）
 */
export class aDOM {
    /**
     * data-apv から要素を取得
     * @throws HTMLElementsNotFoundError
     */
    static getElementByAPV(apv: string): HTMLElement {
        const el = document.querySelector(`[data-apv="${apv}"]`) as HTMLElement | null;
        if (!el) throw new HTMLElementsNotFoundError(`Element with APV "${apv}" not found.`);
        return el;
    }

    /** data-apv をセット */
    static setElementAPV(element: HTMLElement, apv: string): void {
        element.dataset.apv = apv;
    }

    /** data-apv を削除 */
    static removeElementAPV(element: HTMLElement): void {
        delete element.dataset.apv;
    }

    /**
     * id から要素を取得
     * @throws HTMLElementsNotFoundError
     */
    static getElementByID(id: string): HTMLElement {
        const el = document.getElementById(id);
        if (!el) throw new HTMLElementsNotFoundError(`Element with ID "${id}" not found.`);
        return el;
    }

    /**
     * class の状態取得/切替
     * - enable === null のとき: 状態を返す
     * - enable === true/false のとき: 付与/削除
     *
     * 返り値:
     * - enable === null -> boolean
     * - それ以外 -> void
     */
    static switch(id: string, className: string, enable: boolean | null = null): boolean | void {
        const el = this.getElementByID(id);

        if (enable === null) return el.classList.contains(className);

        if (enable) el.classList.add(className);
        else el.classList.remove(className);
    }

    /**
     * value を持つ要素から値を取得
     * - input/textarea/select を想定
     * @throws HTMLElementsNotFoundError
     * @throws TypeError valueを持たない要素だった場合
     */
    static getElementValue(id: string): string {
        const el = this.getElementByID(id);

        // HTMLElement には value が無いので型で絞る
        if (el instanceof HTMLInputElement) return el.value;
        if (el instanceof HTMLTextAreaElement) return el.value;
        if (el instanceof HTMLSelectElement) return el.value;

        throw new TypeError(`Element with ID "${id}" does not have a value property.`);
    }
}