// ==UserScript==
// @name          Always on FocusRedmentaFix
// @namespace     https://github.com/daijro/always-on-focus
// @author        daijro
// @version       2.0.0
// @description   Prevents websites from knowing that you switched tabs or unfocused the window
// @match         *://*/*
// @updateURL     https://raw.githubusercontent.com/bivorzk/always-on-focus/main/alwaysonfocus.user.js
// @downloadURL   https://raw.githubusercontent.com/bivorzk/always-on-focus/main/alwaysonfocus.user.js
// @run-at        document-start
// @grant         none
// ==/UserScript==

(function () {
    "use strict";

    const pageWindow = typeof unsafeWindow === "undefined" ? window : unsafeWindow;
    const pageDocument = pageWindow.document;

    function defineProperty(target, property, value) {
        try {
            Object.defineProperty(target, property, {
                configurable: true,
                get: () => value,
            });
        } catch (_) {
            // Some browser implementations protect one of the visibility properties.
        }
    }

    // Page Visibility API aliases used by modern and legacy browsers.
    const documentPrototype = Object.getPrototypeOf(pageDocument);
    for (const property of [
        "hidden",
        "mozHidden",
        "msHidden",
        "webkitHidden",
    ]) {
        defineProperty(pageDocument, property, false);
        try {
            if (Object.getOwnPropertyDescriptor(documentPrototype, property)) {
                Object.defineProperty(documentPrototype, property, {
                    configurable: true,
                    get: () => false,
                });
            }
        } catch (_) {
            // Fall back to the document instance property.
        }
    }

    defineProperty(pageDocument, "visibilityState", "visible");
    defineProperty(pageDocument, "webkitVisibilityState", "visible");
    defineProperty(documentPrototype, "visibilityState", "visible");
    defineProperty(documentPrototype, "webkitVisibilityState", "visible");
    defineProperty(documentPrototype, "hidden", false);

    try {
        pageDocument.hasFocus = () => true;
        pageWindow.hasFocus = () => true;
        pageDocument.onvisibilitychange = null;
        pageWindow.onblur = null;
        pageWindow.onfocus = null;
        pageWindow.onfocusin = null;
        pageWindow.onfocusout = null;
        pageWindow.blurred = false;
    } catch (_) {
        // Assignment can fail on read-only browser globals.
    }

    const interactiveSelector =
        "input, textarea, select, button, a[href], [contenteditable]:not([contenteditable='false']), " +
        "[role='textbox'], [tabindex]";

    function isInteractiveTarget(target) {
        if (!target || target === pageWindow || target === pageDocument) {
            return false;
        }
        return typeof target.matches === "function" &&
            target.matches(interactiveSelector);
    }

    const blockedEvents = new Set([
        "visibilitychange",
        "webkitvisibilitychange",
        "mozvisibilitychange",
        "msvisibilitychange",
        "blur",
        "focus",
        "focusin",
        "focusout",
        "mouseleave",
        "mouseout",
        "pointerleave",
        "pointerout",
    ]);

    function eventHandler(event) {
        if (!blockedEvents.has(event.type)) {
            return;
        }

        if (
            ["blur", "focus", "focusin", "focusout"].includes(event.type) &&
            isInteractiveTarget(event.target)
        ) {
            return;
        }

        if (
            ["mouseleave", "mouseout", "pointerleave", "pointerout"].includes(event.type) &&
            event.target !== pageWindow &&
            event.target !== pageDocument &&
            event.target !== pageDocument.documentElement &&
            event.target !== pageDocument.body
        ) {
            return;
        }

        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
    }

    // Capture these events before site handlers can observe or store focus state.
    for (const target of [pageWindow, pageDocument]) {
        for (const eventName of blockedEvents) {
            target.addEventListener(eventName, eventHandler, true);
        }
    }
})();
