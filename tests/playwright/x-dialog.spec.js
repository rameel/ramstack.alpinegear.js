import { expect, test } from "@playwright/test";
import { set_data, set_html } from "./assets/utils";

test("x-dialog: open and close without a panel do not throw", async ({ page }) => {
    const errors = [];
    page.on("pageerror", e => errors.push(e));

    await set_html(page, `
        <div x-data="{ events: [] }">
            <div id="dlg"
                 x-dialog
                 @beforeclose="events.push('beforeclose')"
                 @close="events.push('close')"></div>
            <span id="events" x-text="events.join(',')"></span>
        </div>`);

    const result = await page.evaluate(async () => {
        const dlg = document.getElementById("dlg");
        const initial_open = dlg.open;
        dlg.close("yes");
        const shown = await dlg.show();
        return { initial_open, shown, after_open: dlg.open };
    });

    expect(errors).toHaveLength(0);
    expect(result).toEqual({ initial_open: false, shown: undefined, after_open: false });
    await expect(page.locator("#events")).toHaveText("");
});

test("x-dialog: close on an already closed dialog is a no-op", async ({ page }) => {
    await set_html(page, `
        <div x-data="{ events: [] }">
            <div id="dlg"
                 x-dialog
                 @beforeclose="events.push('beforeclose')"
                 @close="events.push('close')">
                <dialog id="panel" x-dialog:panel>Content</dialog>
            </div>
            <span id="events" x-text="events.join(',')"></span>
        </div>`);

    const open = await page.evaluate(() => {
        const dlg = document.getElementById("dlg");
        dlg.close("yes");
        return dlg.open;
    });

    expect(open).toBe(false);
    await expect(page.locator("#events")).toHaveText("");
});

test("x-dialog: opens with trigger and closes with action", async ({ page }) => {
    await set_html(page, `
        <div x-data="{ events: [] }">
            <div id="dlg"
                 x-dialog
                 @open="events.push('open')"
                 @beforeclose="events.push('beforeclose:' + $event.detail.value)"
                 @close:yes="events.push('close:yes:' + $event.detail.value)"
                 @close="events.push('close:' + $event.detail.value)">
                <button id="trigger" x-dialog:trigger>Open</button>
                <span id="state" x-text="open"></span>

                <dialog id="panel" x-dialog:panel>
                    <button id="yes" x-dialog:action value="Yes">Yes</button>
                </dialog>
            </div>
            <span id="events" x-text="events.join('|')"></span>
        </div>`);

    await expect(page.locator("#panel")).toBeHidden();
    await expect(page.locator("#state")).toHaveText("false");

    await page.locator("#trigger").click();
    await expect(page.locator("#panel")).toBeVisible();
    await expect(page.locator("#state")).toHaveText("true");
    await expect(page.locator("#events")).toHaveText("open");
    expect(await page.evaluate(() => document.getElementById("dlg").open)).toBe(true);

    await page.locator("#yes").click();
    await expect(page.locator("#panel")).toBeHidden();
    await expect(page.locator("#state")).toHaveText("false");
    await expect(page.locator("#events")).toHaveText("open|beforeclose:Yes|close:yes:Yes|close:Yes");
    expect(await page.evaluate(() => document.getElementById("dlg").open)).toBe(false);
});

test("x-dialog:modal: imperative show() resolves with return value", async ({ page }) => {
    await set_html(page, `
        <div x-data>
            <div id="dlg" x-dialog:modal>
                <dialog id="panel" x-dialog:panel>
                    <button id="confirm" x-dialog:action value="confirm">Confirm</button>
                </dialog>
            </div>
        </div>`);

    await page.evaluate(() => {
        window.__dialog_promise = document.getElementById("dlg").show();
    });

    await expect(page.locator("#panel")).toBeVisible();
    expect(await page.evaluate(() => document.getElementById("panel").matches(":modal"))).toBe(true);

    await page.locator("#confirm").click();
    await expect(page.locator("#panel")).toBeHidden();

    const value = await page.evaluate(() => window.__dialog_promise);
    expect(value).toBe("confirm");
});

test("x-dialog: beforeclose can cancel closing", async ({ page }) => {
    await set_html(page, `
        <div id="wrapper" x-data="{ prevent: true, closed: 0 }">
            <div id="dlg"
                 x-dialog:modal
                 @beforeclose="if (prevent) $event.preventDefault()"
                 @close="closed++">
                <button id="trigger" x-dialog:trigger>Open</button>
                <dialog id="panel" x-dialog:panel>
                    <button id="close" x-dialog:action value="ok">OK</button>
                </dialog>
            </div>
            <span id="closed" x-text="closed"></span>
        </div>`);

    await page.locator("#trigger").click();
    await expect(page.locator("#panel")).toBeVisible();

    await page.locator("#close").click();
    await expect(page.locator("#panel")).toBeVisible();
    await expect(page.locator("#closed")).toHaveText("0");

    await set_data(page.locator("#wrapper"), { prevent: false });
    await page.locator("#close").click();
    await expect(page.locator("#panel")).toBeHidden();
    await expect(page.locator("#closed")).toHaveText("1");
});

test("x-dialog: closes via form method='dialog'", async ({ page }) => {
    await set_html(page, `
        <div x-data="{ events: [] }">
            <div id="dlg"
                 x-dialog:modal
                 @close:save="events.push('close:save:' + $event.detail.value)"
                 @close="events.push('close:' + $event.detail.value)">
                <dialog id="panel" x-dialog:panel>
                    <form method="dialog">
                        <button id="save" value="save">Save</button>
                    </form>
                </dialog>
            </div>
            <span id="events" x-text="events.join('|')"></span>
        </div>`);

    await page.evaluate(() => {
        window.__dialog_promise = document.getElementById("dlg").show();
    });

    await expect(page.locator("#panel")).toBeVisible();
    await page.locator("#save").click();
    await expect(page.locator("#panel")).toBeHidden();

    const value = await page.evaluate(() => window.__dialog_promise);
    expect(value).toBe("save");
    await expect(page.locator("#events")).toHaveText("close:save:save|close:save");
});

test("x-dialog: warns when x-dialog:panel is not a dialog element", async ({ page }) => {
    const warnings = [];
    page.on("console", msg => {
        if (msg.type() === "warning") {
            warnings.push(msg.text());
        }
    });

    await set_html(page, `
        <div x-data>
            <div id="dlg" x-dialog>
                <div x-dialog:panel></div>
            </div>
        </div>`);

    const open = await page.evaluate(() => {
        const dlg = document.getElementById("dlg");
        dlg.close();
        return dlg.open;
    });

    expect(warnings).toEqual(["alpinegear.js: x-dialog:panel should be used on a <dialog> element"]);
    expect(open).toBe(false);
});
