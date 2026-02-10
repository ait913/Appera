# Appera
Appera は軽量な仮想 DOM ユーティリティと UI ヘルパー群です。  
Nexom と組み合わせて、シンプルに UI と通信を構成することを目指しています。

## Install
```bash
npm install appera
```

## Environment
ブラウザ環境向けです。`document`/`HTMLElement` を使うため、Node では DOM を用意しない限り動きません。

## Usage
```ts
import { aDivElement, aWrapper, aDOM } from "appera";

const wrapper = new aWrapper("app");
const view = new aDivElement({
  id: "hello",
  classNames: ["hello"],
  textContent: "Hello Appera",
});

wrapper.render([view]);

// DOM utility
aDOM.switch("hello", "active", true);
```

### Connection
```ts
import { Connection } from "appera";

const conn = new Connection("https://api.example.com", {
  retry: { times: 3 },
});

// GET
const data = await conn.get<{ ok: boolean }>("/status");

// POST(JSON)
const created = await conn.json<{ id: string }>("/items", { name: "item" });
```

### Modal / Window
```ts
import {
  aDivElement,
  aH2Element,
  aPElement,
  aWindow,
} from "appera";

const windowUI = new aWindow({
  title: "Notice",
  contents: [
    new aH2Element("Hello"),
    new aPElement("This is a modal window."),
  ],
  submit: {
    OK: () => windowUI.close(),
  },
});

windowUI.open();
```

## Build
```bash
npm run build
```

## Publish (npm)
```bash
# 1) version bump
npm version patch

# 2) build
npm run build

# 3) publish
npm publish --access public
```

## License
MIT
