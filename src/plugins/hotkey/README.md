# @ramstack/alpinegear-hotkey
[![NPM](https://img.shields.io/npm/v/@ramstack/alpinegear-hotkey)](https://www.npmjs.com/package/@ramstack/alpinegear-hotkey)
[![MIT](https://img.shields.io/github/license/rameel/ramstack.alpinegear.js)](https://github.com/rameel/ramstack.alpinegear.js/blob/main/LICENSE)

`@ramstack/alpinegear-hotkey` is a plugin for [Alpine.js](https://alpinejs.dev/) that provides the `x-hotkey` directive.

This directive allows you to easily handle keyboard shortcuts within your Alpine.js components or application.

Uses [@ramstack/hotkey](https://github.com/rameel/ramstack.hotkey.js) package under the hood.

## Installation

### Using CDN
To include the CDN version of this plugin, add the following `<script>` tag before the core `alpine.js` file:

```html
<!-- alpine.js plugin -->
<script src="https://cdn.jsdelivr.net/npm/@ramstack/alpinegear-hotkey@1/alpinegear-hotkey.min.js" defer></script>

<!-- alpine.js -->
<script src="https://cdn.jsdelivr.net/npm/alpinejs@3/dist/cdn.min.js" defer></script>
```

### Using NPM
Alternatively, you can install the plugin via `npm`:

```bash
npm install --save @ramstack/alpinegear-hotkey
```

Then initialize it in your bundle:

```js
import Alpine from "alpinejs";
import hotkey from "@ramstack/alpinegear-hotkey";

Alpine.plugin(hotkey);
Alpine.start();
```

## Usage
Define a hotkey combination using the directive by specifying key modifiers (`Ctrl`, `Alt`, `Shift`, `Meta`)
and a key joined with `+` (e.g., `ctrl+alt+shift+s`).

Here's a simple example:

```html
<div x-data x-hotkey.shift+f.window="console.log($event.hotkey)">
  Hello, World!
</div>
```

> [!TIP]
> Hotkeys are **case-insensitive**. Letters `A`–`Z`, digits `0`–`9`, standard [code values for keyboard events](https://developer.mozilla.org/en-US/docs/Web/API/UI_Events/Keyboard_event_code_values),
> and aliases supported by [@ramstack/hotkey](https://github.com/rameel/ramstack.hotkey.js#hotkey-format) (such as `Esc`, `Del`, `Up`, `Cmd`, `Option`) can be used.
>
> Because HTML attributes and Alpine modifiers use `.`, `,`, `=`, and `/`, use key names (`period`, `comma`, `equal`, `slash`, etc.) instead of punctuation aliases in `x-hotkey`.

### Event Object

The `x-hotkey` directive provides access to the native event object via the magic `$event` property.

```html
<div x-data x-hotkey.shift+f.window="console.log($event)"></div>
```

Also, the `x-hotkey` automatically passes the event object as the first argument to the method handler:

```html
<div x-data x-hotkey.shift+f.window="e => console.log(e)"></div>

<!--  OR  -->
<div x-data x-hotkey.shift+f.window="handle"></div>

<script>
  function handle(e) {
    console.log(e);
  }
</script>
```

### Event Modifiers
To simplify common tasks like calling `event.preventDefault()` or `event.stopPropagation()`,
the `x-hotkey` directive supports following event modifiers:
* `.prevent` - calls `event.preventDefault()` before calling the event handler.
* `.stop` - call `event.stopPropagation()`, stopping the event from propagating further.
* `.passive` - indicates that the handler will never call `event.preventDefault()`.
* `.capture` - calling the event handler in the capture phase instead of the bubbling phase.
* `.once` - ensures the event handler is called only once.
* `.trusted` - ensures that only trusted events are handled.

```html
<!-- prevent the default behavior for the keyboard event -->
<div x-hotkey.ctrl+s.prevent="save($event)"></div>

<!-- the event's propagation will be stopped -->
<div x-hotkey.ctrl+s.stop="save($event)"></div>

<!-- modifiers can be chained -->
<div x-hotkey.ctrl+s.prevent.stop.trusted="save($event)"></div>
```

### Global Event Listening
Use the `window` or `document` modifiers to listen for hotkeys globally, across the entire page:

```html
<div x-hotkey.ctrl+s.window.prevent="save($event)"></div>
```

### Defining Alternative Hotkeys
You can assign multiple hotkeys to a single action by separating them with a dot (`.`).
For instance, in the example below, the same action is triggered by both `Ctrl + Shift + S` and `Alt + U`.

To determine which hotkey triggered the event, use the `hotkey` property from the event object.
This property contains the string representation of the hotkey.

```html
<div x-data x-hotkey.ctrl+shift+f.alt+u.window="console.log($event.hotkey)">
  Hello, World!
</div>
```

### Specific Events Listening
To change the event that `x-hotkey` listens for, use a directive argument.
By default, the event is `keydown`, or you can specify `keyup`:

```html
<div x-hotkey:keyup.alt+u="console.log('Search...')"></div>
```

### Text Fields
Hotkeys without `Ctrl`, `Alt`, or `Meta` on character-producing keys (such as `r`, `shift+r`, or `space`)
do not trigger while typing in an editable field (`input`, `textarea`, `select`, or `contenteditable`),
unless `x-hotkey` is registered on that field itself. Combinations with `Ctrl`, `Alt`, `Meta`, or keys like `Esc` and `Enter`
still trigger in text fields.

### Exclude Elements

If you want to prevent hotkey handling from being triggered by specific elements,
add the `data-hotkey-ignore` attribute to those elements:

```html
<div x-hotkey.shift+k="...">
  ...
  <!-- Ignoring hotkeys from the input element -->
  <input type="text" data-hotkey-ignore>
</div>
```

You can also exclude a group of elements by applying the attribute to their parent:

```html
<div x-hotkey.shift+k="...">
  ...

  <!-- Ignoring hotkeys from all elements within the form -->
  <form data-hotkey-ignore>
  ...
  </form>
</div>
```

## Source code
You can find the source code for this plugin on GitHub:

https://github.com/rameel/ramstack.alpinegear.js/tree/main/src/plugins/hotkey


## Related packages
This package is part of **[AlpineGear](https://github.com/rameel/ramstack.alpinegear.js)** —
a collection of utilities and directives for [Alpine.js](https://alpinejs.dev).

You can find the full list of related packages and their documentation here:
https://github.com/rameel/ramstack.alpinegear.js


## Contributions
Bug reports and contributions are welcome.

## License
This package is released as open source under the **MIT License**.
See the [LICENSE](https://github.com/rameel/ramstack.alpinegear.js/blob/main/LICENSE) file for more details.
