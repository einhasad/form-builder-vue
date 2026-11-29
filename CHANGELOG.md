# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.5.0] - 2026-11-29

### Added

- `BuilderOptions.confirm` — `(request: ConfirmRequest) => boolean | Promise<boolean>`. When set, removing a field (`{ action: 'remove', field }`) and Clear (`{ action: 'clear' }`, only when the stage has fields) wait for the host's answer, and `fieldRemoveWarn` / `window.confirm` are not used. Without it nothing changes: `fieldRemoveWarn` asks with `window.confirm`, Clear does not ask. `removeField()` and `clearFields()` never ask. Settle the promise on cancel too: a repeated request for the same field or for Clear while its question is open calls `confirm` again, and only the answer to the latest question counts. An answer that arrives after the builder was unmounted is ignored. The `ConfirmRequest` type is exported; the `clear` function of the `actions` slot now returns a promise.
- `BuilderOptions.notify` is implemented (it was accepted but ignored): `warning` receives the `noFieldsToClear` message when Clear is used on an empty stage, `success` the `allFieldsRemoved` message after Clear removed the fields. Each callback is optional; without `notify` the builder stays silent as before. Both texts are new i18n keys.
- `BuilderOptions.optionValues: 'edit' | 'hidden' | 'fromLabel'` (default `'edit'`, today's behaviour). `'hidden'` removes the option value input from the edit panel and leaves stored values alone; `'fromLabel'` removes it and derives the value of an option from its label whenever the label is edited (lower case, other characters become `-`, unique within the field).
- `getData({ pick })` (exposed method, `actions` slot and `useFormBuilder().getData`) returns only the listed attributes of every field, and `BuilderOptions.persistAttrs` applies the same list to the `save` event and the `save()` result, so a host saves only what its backend accepts. `v-model` and `getData()` without arguments are unchanged. The `GetDataOptions` type is exported.
- Test hooks as data attributes: `data-type` on control items (and preset control items), `data-field-type`, `data-field-name` and `data-field-label` on builder fields, `data-attr` on edit-panel attribute rows. Existing `data-qa` values are unchanged.
- New entry `@einhasad-vue/form-builder-vue/testing` with `FormBuilderLocator`, a Playwright page object for the builder (add a field or preset, open the edit panel, read and set attributes, label, required, options, mark or clear the correct option, copy, remove, drag to top). Types, names, labels and attribute names passed to it are matched as text, so a double quote in a name is safe. `@playwright/test` is an optional peer dependency (>= 1.23, the first version whose types resolve through its `exports` map) used for types only; the entry has no runtime dependency and does not import Vue. TypeScript needs `moduleResolution` `bundler`, `node16` or `nodenext` to find the entry.
- `exports` lists `./package.json`.

### Changed

- **Behavior:** in the edit panel the "selected" marker of a single-choice field (`radio-group`, `autocomplete`, `select` without `multiple`) is a radio button instead of a checkbox; multi-choice fields keep checkboxes. Clicking the selected radio again, or pressing Space on it, clears it, so "no default" stays reachable with mouse and keyboard. Turning `multiple` off on a `select` with several selected options keeps the last of them; a single-choice field loaded with several selected options is not rewritten, the panel marks the option the rendered field shows (the last one for `radio-group` and `select`, the first one for `autocomplete`) until the user picks or clears an option. Stored data is unchanged. Remove workarounds that rewrite `input.type` of `[data-qa="option-selected"]`; tests that call `uncheck()` on that marker must click it instead (or use `clearCorrectOption` of the `./testing` entry).
- **Behavior:** the `clear` function of the `actions` slot returns `Promise<void>` instead of `void`, because it waits for `confirm`. Without `confirm` it still clears before it returns; code that reads the stage after calling it with `confirm` set must await it.
- **Behavior:** a host that already passed `notify` (it was accepted but ignored) now gets calls on Clear: `success` after the fields were removed, `warning` when the stage was already empty. Drop your own toast for Clear, or leave `success` / `warning` out of `notify`.
- **Package contents:** `dist/colors_and_type.css`, `dist/favicon.svg` and `dist/logomark.svg` left the npm package. They are assets of the demo site, were copied into `dist/` by mistake and were never part of `exports`. A direct file or CDN link to one of them (for example `…/form-builder-vue/dist/colors_and_type.css`) must pin `@0.4.0`.
- The options editor and the Button style list in the edit panel are labelled groups (`role="group"` + `aria-labelledby`), and the label and value inputs of every option have an accessible name (the `label` / `value` i18n texts).
- **Types:** `FormDataField.type` is `FieldType | string` (custom types registered with `useFieldRegistry().register()` no longer need a cast), and `min`, `max`, `step`, `maxlength` and `rows` are `string | number`. Saved data is unchanged: numbers loaded from stored JSON stay numbers, the edit panel still writes strings. TypeScript code that passes `field.type` where a `FieldType` is required (for example `SUBTYPE_MAP[field.type]`) or `field.min` where a `string` is required must narrow the value or wrap it in `String(...)`.
- **Types:** `FormValueOption.selected` is optional, because payloads saved by the original formBuilder omit it on unselected options; a missing key means "not selected", and any truthy stored value (`1`, `"true"`) counts as selected in the edit panel, the preview and the renderer, as in 0.4.0. TypeScript code that needs a `boolean` reads `Boolean(option.selected)`. Editing an option in the edit panel keeps its other keys as they were (an absent `selected` stays absent, unknown keys are kept); options of a new field always get `selected`.

### Fixed

- The edit panel no longer throws for a field of a custom type whose attributes include `subtype`; it shows an empty subtype list.

## [0.4.0] - 2026-11-26

### Added

- `FormBuilder` exposed `getFieldIds()` — field ids in stage order, for `removeField` / `toggleFieldEdit`.
- `FormRenderer` exposed `validate(): Record<string, string[]>` (required, maxlength, number min/max; `{}` when valid). Invalid fields show their message and get `aria-invalid` / `aria-describedby`.
- `FormRenderer` exposed `setData(formData)` and `getElement(fieldName)` (previously no-op stubs).
- Buttons with `subtype: 'reset'` reset the answers to the field defaults; `subtype: 'submit'` submits the enclosing `<form>`.
- `useFieldRegistry().register()` accepts custom field types (`ControlDefinition.type` is any string). A custom type added from the palette is saved as `{ type, label, name, access: false }`.
- Validation messages are i18n keys (`validationRequired`, `validationMaxlength`, `validationMin`, `validationMax`) with `{label}` / `{maxlength}` / `{min}` / `{max}` placeholders; `useFormRenderer(t?)` takes an optional translator (defaults to `useI18n().t`).
- CSS variable `--fb-focus-ring` sets the focus outline color of renderer controls (defaults to `var(--ink, #111)`).
- Accessibility: renderer labels are linked to their controls, checkbox/radio groups are labelled groups, and palette controls can be added with the keyboard.

### Changed

- **Behavior:** `controlPosition` is now rendered as named — `'right'` (the default) puts the control panel on the right, `'left'` on the left. Apps that passed the opposite value to compensate must swap it.
- **Behavior:** `useFieldRegistry` is one shared module-level registry. Types registered before mounting appear in every builder and renderer, and overrides of built-in types apply app-wide.
- New fields get the data-contract defaults (`required`, `className`, `access`, `subtype`, `multiple`, `values[].selected`, ...); header and paragraph fields get no `name`. Existing JSON loads without gaining or losing keys.
- Copied fields get a unique `name` and emit `field-added`.
- `field-selected` emits `{ fieldId: null }` when the edit panel closes.
- The exposed `save()` now emits `save` as well as returning the form data.
- `FormBuilder` no longer emits `update:modelValue` on mount.
- Dragging a field off the stage no longer deletes it.
- `editOnAdd` and `fieldRemoveWarn` are implemented (`fieldRemoveWarn` asks with `window.confirm`).
- Renderer buttons no longer write `"clicked"` into the user data.
- The renderer "Other" option and autocomplete store the typed text as the answer (no `other-<name>` value).

## [0.3.0] - 2026-04-23

### Added

- Paired `provide*()` / `use*()` helpers exported from the package root, replacing the raw `InjectionKey` export. Each injection key is now a module-private `Symbol` and consumers interact with it through functions:
  - `provideBuilderOptions` / `useBuilderOptions`
  - `provideBuilderState` / `useBuilderState`
  - `provideBuilderRegistry` / `useBuilderRegistry` (+ exported `BuilderRegistryContext` type)
  - `provideBuilderI18n` / `useBuilderI18n` (+ exported `BuilderI18nContext` type)
- `BuilderState.internalFields` — optional ref of `{ internalId, field }` pairs surfaced by `useFormBuilder`. Downstream components use the stable `internalId` instead of `field.name` so actions work on fields loaded without a `name` attribute.
- CSS variable `--fb-control-accent` (defaults to `var(--accent, #ffc833)`) controls the `accent-color` of native checkbox/radio inputs across `BuilderEditPanel`, `ControlCheckbox`, `ControlCheckboxGroup`, `ControlRadioGroup`, and the `:checked` background of `.toggle`-styled switches. Set it on any ancestor of `.form-builder` to retheme all checkboxes/radios without overriding individual selectors.

### Changed

- **Breaking:** `BUILDER_OPTIONS_KEY`, `FIELD_REGISTRY_KEY`, `I18N_KEY`, and `BUILDER_STATE_KEY` are no longer exported. Use the matching `provide*()` / `use*()` helpers instead. Callers that imported the raw keys from `@einhasad-vue/form-builder-vue` must switch to the helpers.

### Fixed

- `BuilderField` action buttons (edit / copy / remove) and drag source no longer gate on `field.name`. Fields loaded from persisted schemas without a `name` attribute can now be selected, duplicated, reordered, and removed. Selection / drag / remove all route through `internalId` internally; external drag data is still accepted keyed by `name` for backwards compatibility.

## [0.2.1] - 2026-04-23

### Fixed

- `BuilderEditPanel` scoped styles (`.attr-label`, `.edit-attr input[type="text"]`, `.edit-attr select`, `.style-btn`, `.option-label-input`, `.option-value-input`, `.remove-option-btn`, `.add-option-btn`) now read `background`, `border`, and `color` from CSS variables (`--surface`, `--line`, `--ink`, `--ink-2`, `--ink-3`, `--accent`) with the previous hex colors as fallbacks. This lets host apps theme the edit panel by redefining the variables on `.form-builder` — previously the hardcoded `#ccc` / `#fff` / `#555` / `#999` / `#1890ff` won on specificity and forced a light look in dark themes.

## [0.2.0] - 2026-04-23

### Added

- `BuilderOptions.buttonStyles` — configurable list of Button-field style options rendered in the edit panel. Each name is set as `data-style` on the rendered button and as a `btn-<name>` class in the edit panel, so host apps can theme new styles with matching CSS rules. Defaults to `['default', 'danger', 'info', 'primary', 'success', 'warning']`.

### Changed

- `ControlButton` no longer coerces unknown `style` values back to `"default"`. The value is passed through verbatim as `data-style` so custom styles defined via `buttonStyles` render correctly.

## [0.1.0] - 2026-04-19

### Added

- FormBuilder component with drag-and-drop field creation
- FormRenderer component for displaying and collecting form data
- 14 built-in field types (text, number, date, select, checkbox-group, radio-group, textarea, file, autocomplete, button, header, paragraph, hidden, checkbox)
- v-model support on both builder and renderer
- BuilderOptions for customization (control position, disabled fields/attrs, action buttons, i18n)
- Composables: useFormBuilder, useFormRenderer, useFieldRegistry, useDragDrop, useI18n
- Full TypeScript support with strict mode
- 100% test coverage with Vitest
- ESLint with vue and typescript-eslint rules
