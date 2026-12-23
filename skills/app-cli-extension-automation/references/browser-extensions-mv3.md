# Manifest V3 (MV3) Browser Extension Architecture

## 1. Core Structure
A modern Manifest V3 extension structure:
```
extension/
├── manifest.json
├── background/
│   └── service-worker.js
├── content/
│   ├── content-script.js
│   └── styles.css
├── popup/
│   ├── popup.html
│   ├── popup.js
│   └── popup.css
├── options/
│   ├── options.html
│   └── options.js
└── assets/
    └── icon-128.png
```

## 2. Manifest V3 Key Requirements
- **No Remote Code**: All executable code must be bundled within the extension package. No `eval()`, `new Function()`, or CDN scripts.
- **Background Service Workers**: MV3 replaces persistent background pages with ephemeral service workers. Store state in `chrome.storage.local` or `chrome.storage.session`, not in global variables.
- **Declarative Net Request**: Network modification must prefer `declarativeNetRequest` rules over blocking `webRequest`.

## 3. Permission Minimization
Only request permissions strictly necessary:
- Prefer `activeTab` over broad host permissions (`https://*/*`).
- Use `optional_permissions` requested on-demand during specific user interactions.
- Avoid `<all_urls>` unless explicitly justified and approved.

## 4. Message Passing
- **From Content to Background**:
  ```javascript
  chrome.runtime.sendMessage({ type: "FETCH_DATA", payload: 123 }, (response) => {
    console.log(response);
  });
  ```
- **From Background to Content**:
  ```javascript
  chrome.tabs.sendMessage(tabId, { type: "RENDER_OVERLAY", data });
  ```
