import { ModalStatusClassName, aWrapper, aDivElement, type aElement } from "./elements";
import { aDOM } from "./dom";
import { ModalMountError } from "../core/error";
import { random_string } from "../core/tools";

/**
 * Modal のグローバル制御（スタック管理）
 * - 「一番上の Modal だけ」overlay click / Esc で閉じる
 * - CSS を触らない前提で、root 要素に inline z-index を当てる
 */
export class ModalManager {
    /** 開いている Modal の id スタック（末尾が top） */
    private static stack: string[] = [];
    /** グローバルリスナーが入っているか */
    private static installed = false;
    /** id -> close 関数 */
    private static closers: Map<string, () => void> = new Map();

    /**
     * グローバルイベント（overlay click / Esc）を1回だけ登録する
     */
    static install_global_listeners(): void {
        if (this.installed) return;

        // overlay click（top のみ閉じる）
        document.addEventListener("click", (ev) => {
            const t = ev.target as HTMLElement | null;
            if (!t) return;

            const top = this.top_id();
            if (!top) return;

            if (t.id === `${top}-cs`) {
                const close = this.closers.get(top);
                if (close) close();
            }
        });

        // Esc（top のみ閉じる）
        document.addEventListener("keydown", (ev) => {
            if (ev.key !== "Escape") return;

            const top = this.top_id();
            if (!top) return;

            const root = document.getElementById(top);
            if (!root) return;

            // 開いてる時だけ閉じる
            if (root.classList.contains(ModalStatusClassName)) {
                const close = this.closers.get(top);
                if (close) close();
            }
        });

        this.installed = true;
    }

    /**
     * Modal の close 関数を登録する
     * @param id Modal root の id
     * @param close_fn Modal を閉じる関数
     */
    static register(id: string, close_fn: () => void): void {
        this.closers.set(id, close_fn);
    }

    /**
     * Modal を完全に管理対象から外す
     * - closers から削除
     * - stack から削除
     * @param id Modal root の id
     */
    static unregister(id: string): void {
        this.closers.delete(id);
        this.stack = this.stack.filter((x) => x !== id);
        this.apply_zindex();
    }

    /**
     * Modal を最上位に積む（既にあれば末尾に移動）
     * @param id Modal root の id
     */
    static push(id: string): void {
        this.stack = this.stack.filter((x) => x !== id);
        this.stack.push(id);
        this.apply_zindex();
    }

    /**
     * Modal をスタックから取り除く（閉じた時に呼ぶ）
     * @param id Modal root の id
     */
    static remove(id: string): void {
        this.stack = this.stack.filter((x) => x !== id);
        this.apply_zindex();
    }

    /**
     * スタック最上位の Modal id を返す
     */
    static top_id(): string | null {
        return this.stack.length ? this.stack[this.stack.length - 1] : null;
    }

    /**
     * スタック順に z-index を inline で割り当てる
     * - CSS を触らない前提
     */
    private static apply_zindex(): void {
        this.stack.forEach((id, i) => {
            const root = document.getElementById(id);
            if (!root) return;
            root.style.zIndex = String(900 + i);
        });
    }
    // ModalManager class に追記

    static close_top(n: number = 1): void {
        const times = Math.max(0, Math.floor(n));
        for (let i = 0; i < times; i++) {
            const top = this.top_id();
            if (!top) return;
        
            const close = this.closers.get(top);
            if (!close) {
                // close関数が無いのは異常なので強制的に外す
                this.remove(top);
                continue;
            }
        
            const before = top;
            close();
        
            // close() が stack から外してくれない実装だった場合の保険
            if (this.top_id() === before) {
                this.remove(before);
            }
        }
    }
    
    /**
     * 下から keep 枚を残して、それより上を全部閉じる
     * keep=0 なら全部閉じる
     */
    static close_to(keep: number): void {
        const k = Math.max(0, Math.floor(keep));
    
        // stack.length が k になるまで top を閉じ続ける
        while (this.stack.length > k) {
            this.close_top(1);
            if (this.stack.length > 0 && this.top_id() === null) break; // 念のため
        }
    }
    
    /**
     * 指定idまで閉じる
     * include=true: 指定idも閉じる（=そのidの一つ下がtopになるまで閉じる）
     * include=false: 指定idの上だけ閉じる（=指定idがtopになるまで閉じる）
     */
    static close_until(id: string, include: boolean = true): void {
        if (!this.stack.includes(id)) return;
    
        while (true) {
            const top = this.top_id();
            if (!top) return;
        
            if (top === id) {
                if (include) this.close_top(1);
                return;
            }
        
            this.close_top(1);
        }
    }
}

/**
 * Modal 本体
 * - render() で DOM を構築
 * - open()/close()/switch() で表示切り替え
 * - 最上位の Modal のみ Esc / overlay click で閉じられる（ModalManager）
 */
export class Modal {
    /** content に入れる要素 */
    childElements: aElement[];
    /** Modal root の id */
    id: string;
    /** Modal root element */
    element: aDivElement;
    /** ベース className（ct-modal など） */
    base_className: string;

    private wrapper: aWrapper | null = null;
    /** close 後に focus を戻すための要素 */
    private lastActive: HTMLElement | null = null;

    constructor(
        childElements: aElement[] | null = null,
        id: string | null = null,
        base_className: string | null = null
    ) {
        this.childElements = childElements ?? [];
        this.id = id ?? random_string(10);
        this.base_className = base_className ?? "ct-modal";

        this.element = new aDivElement({
            id: this.id,
            classNames: [`${this.base_className}-wrapper`],
        });

        // グローバルイベントは1回だけ
        ModalManager.install_global_listeners();
        // top だけ閉じるために close 関数を登録
        ModalManager.register(this.id, () => this.close());
    }

    /**
     * wrapper を生成する（DOM へのマウントは aWrapper 側の責務）
     */
    mount(): void {
        this.wrapper = new aWrapper(this.id);
    }

    /**
     * wrapper が存在するか（= mount 済みか）
     */
    isMounted(): boolean {
        return this.wrapper !== null;
    }

    /**
     * Modal の DOM を描画する
     * - overlay (cs) と content (ct) を構築して wrapper.render() へ渡す
     * @param childElements 上書きする content 要素（省略時は this.childElements）
     */
    render(childElements: aElement[] | null = null): void {
        const elements = childElements ?? this.childElements;

        if (!this.wrapper) this.mount();
        if (!this.wrapper) throw new ModalMountError("Wrapperがマウントできません");

        this.wrapper.render([
            new aDivElement({
                id: `${this.id}-cs`,
                classNames: [`${this.base_className}-cs`],
            }),
            new aDivElement({
                id: `${this.id}-ct`,
                classNames: [`${this.base_className}-ct`],
                childElements: elements,
            }),
        ]);
    }

    /**
     * Modal を開く
     * - アクティブ要素を保存
     * - スタック最上位へ（z-index も上がる）
     * - open クラス付与
     * - content をフォーカス可能にして focus
     */
    open(): void {
        if(!this.isMounted()) this.render()
        this.lastActive = document.activeElement as HTMLElement | null;

        ModalManager.push(this.id);

        aDOM.switch(this.id, ModalStatusClassName, true);

        const ct = document.getElementById(`${this.id}-ct`) as HTMLElement | null;
        if (ct) {
            if (!ct.hasAttribute("tabindex")) ct.setAttribute("tabindex", "-1");
            ct.focus();
        }
    }

    /**
     * Modal を閉じる
     * - open クラス除去
     * - スタックから外す
     * - 直前のフォーカスへ戻す
     */
    close(): void {
        aDOM.switch(this.id, ModalStatusClassName, false);

        ModalManager.remove(this.id);

        if (this.lastActive) {
            try {
                this.lastActive.focus();
            } catch { }
        }
        this.lastActive = null;
    }

    /**
     * 開閉トグル
     * - 現状の実装は維持（aDOM.switch の返り値に依存）
     */
    switch(): void {
        if (aDOM.switch(this.id, ModalStatusClassName)) this.close();
        else this.open();
    }

    /**
     * 使い捨て前提の破棄
     * - ModalManager 側の登録解除だけ行う（DOM除去は wrapper/aDOM 側の責務）
     */
    destroy(): void {
        ModalManager.unregister(this.id);
    }
}
