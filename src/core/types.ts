export type Apv = string;

export type ClickHandler = (apv: Apv) => void;

export type HtmlAttrValue = string | number | boolean | null | undefined;
export type HtmlAttrs = Record<string, HtmlAttrValue>;

/**
 * apperaElement 宣言用
 * - dataset: element.dataset.apv に入るAPV文字列
 * - click_event が指定された場合、dataset が未指定なら自動採番される
 */
export type ElementArribles = {
    id?: string;
    classNames?: string[];
    textContent?: string;
    childElements?: ApperaElementInstance[];
    name?: string;
    value?: string;
    dataset?: string;
    click_event?: ClickHandler;
    htmlArribles?: HtmlAttrs;
};

export type ApperaElementInstance = import("./element").apperaElement;