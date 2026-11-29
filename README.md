# Vue 3 Form Builder

Drag-and-drop form builder and renderer for Vue 3 — TypeScript-first, zero jQuery, zero runtime dependencies.

**[Live demo and docs](https://einhasad.github.io/form-builder-vue/)** · [npm](https://www.npmjs.com/package/@einhasad-vue/form-builder-vue) · [Issues](https://github.com/einhasad/form-builder-vue/issues)

[![npm version](https://img.shields.io/npm/v/@einhasad-vue/form-builder-vue.svg?logo=npm)](https://www.npmjs.com/package/@einhasad-vue/form-builder-vue)
[![npm downloads](https://img.shields.io/npm/dm/@einhasad-vue/form-builder-vue.svg)](https://www.npmjs.com/package/@einhasad-vue/form-builder-vue)
[![bundle size](https://img.shields.io/bundlephobia/minzip/@einhasad-vue/form-builder-vue?label=gzipped)](https://bundlephobia.com/package/@einhasad-vue/form-builder-vue)
[![types](https://img.shields.io/npm/types/@einhasad-vue/form-builder-vue)](https://www.npmjs.com/package/@einhasad-vue/form-builder-vue)
[![CI](https://github.com/einhasad/form-builder-vue/actions/workflows/ci.yml/badge.svg)](https://github.com/einhasad/form-builder-vue/actions/workflows/ci.yml)
[![license](https://img.shields.io/npm/l/@einhasad-vue/form-builder-vue.svg)](./LICENSE)
[![coverage](https://img.shields.io/badge/coverage-100%25-brightgreen)](./vite.config.ts)

## Size

Measured on a clean install of the published package. **`vue` is a peer dependency — the numbers below are the delta you pay on top of an existing Vue app**; Vue's own runtime is not counted because your app already has it. CSS is required for the builder's drag preview; the renderer works without it.

### What actually reaches the browser

| Import | Raw (min) | gzip | brotli |
|---|---:|---:|---:|
| `FormBuilder` + `FormRenderer` (everything) | 58 KB | **~17 KB** | ~15 KB |
| `FormRenderer` only (tree-shaken) | 28 KB | **~8 KB** | ~7 KB |
| `form-builder-vue.css` (required for builder UI) | 22 KB | **~4 KB** | ~3.5 KB |

Measured by bundling a consumer with `esbuild --bundle --minify` and `vue` marked external.

### What npm puts on disk

| | Size |
|---|---:|
| Tarball downloaded from the registry | **~58 KB** |
| `node_modules/@einhasad-vue/form-builder-vue/` (ESM + UMD + CSS + `.d.ts` + the `./testing` entry) | **~236 KB** |

Zero runtime dependencies — nothing transitive gets pulled in. Library is ESM, so modern bundlers tree-shake unused exports.

## Features

- Drag-and-drop form builder with live preview
- 14 built-in field types (text, select, checkbox-group, radio-group, date, file, header, paragraph, etc.)
- Form renderer for displaying saved forms and collecting user input
- v-model support on both builder and renderer
- Fully typed with TypeScript
- Customizable via options (disable fields, custom attrs, i18n, action buttons)
- Scoped styles, no global CSS pollution
- Zero jQuery dependency

## Installation

```bash
npm install @einhasad-vue/form-builder-vue
```

Requires Vue 3.5+ as a peer dependency.

## Usage

Import `@einhasad-vue/form-builder-vue/style.css` once in your app; the builder UI needs it.

### Form Builder

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { FormBuilder } from '@einhasad-vue/form-builder-vue'
import type { FormDataField } from '@einhasad-vue/form-builder-vue'
import '@einhasad-vue/form-builder-vue/style.css'

const formData = ref<FormDataField[]>([])
</script>

<template>
  <FormBuilder v-model="formData" />
</template>
```

### Form Renderer

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { FormRenderer } from '@einhasad-vue/form-builder-vue'
import type { FormDataField, UserDataMap } from '@einhasad-vue/form-builder-vue'
import '@einhasad-vue/form-builder-vue/style.css'

const formData = ref<FormDataField[]>([/* saved form data */])
const userData = ref<UserDataMap>({})
</script>

<template>
  <FormRenderer
    :form-data="formData"
    v-model="userData"
  />
</template>
```

## API

### FormBuilder Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `modelValue` | `FormDataField[]` | `[]` | Form fields (v-model) |
| `options` | `Partial<BuilderOptions>` | `{}` | Configuration overrides |

### FormBuilder Events

| Event | Payload | Description |
|-------|---------|-------------|
| `update:modelValue` | `FormDataField[]` | Fields changed |
| `field-added` | `{ fieldId, field }` | Field added (palette, drop or copy) |
| `field-removed` | `{ fieldId, field }` | Field removed |
| `field-updated` | `{ fieldId, field }` | Field updated |
| `field-moved` | `{ fieldId, fromIndex, toIndex }` | Field reordered |
| `field-selected` | `{ fieldId: string \| null }` | Field opened for editing (`null` when the edit panel closes) |
| `save` | `{ formData }` | Save button clicked or `save()` called |
| `clear` | — | Clear button clicked |
| `loaded` | — | Builder mounted |

### FormBuilder Exposed Methods

| Method | Description |
|--------|-------------|
| `getData(options?)` | Get current form data array. `getData({ pick: ['type', 'label', 'name', 'values'] })` returns only the listed attributes of every field (attributes a field does not have are skipped) |
| `setData(fields)` | Set form data |
| `addField(field, index?)` | Add a new field (appended when no index); returns its id |
| `removeField(id)` | Remove field by id; returns `false` when not found |
| `clearFields()` | Remove all fields |
| `save()` | Emits `save` and returns current form data (only the `persistAttrs` attributes when that option is set) |
| `getFieldIds()` | Field ids in stage order, for `removeField` / `toggleFieldEdit` |
| `getFieldTypes(activeOnly?)` | Registered field types; `activeOnly` drops `disableFields` |
| `toggleFieldEdit(id \| null)` | Open the edit panel for a field (`null` closes it) |
| `closeAllFieldEdit()` | Close the edit panel |
| `getCurrentFieldId()` | Id of the field being edited, or `null` |
| `setLocale(locale)` | Switch the UI language |

### FormRenderer Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `formData` | `FormDataField[]` | `[]` | Field definitions to render |
| `modelValue` | `UserDataMap` | `{}` | User answers (v-model) |
| `options` | `Partial<RendererOptions>` | `{}` | Configuration overrides |
| `disabled` | `boolean` | `false` | Disable all inputs |

### FormRenderer Events

| Event | Payload | Description |
|-------|---------|-------------|
| `update:modelValue` | `UserDataMap` | Answers changed (v-model) |
| `change` | `{ fieldName, value: string[] }` | A single field value changed |
| `render` | — | Form finished rendering |

### FormRenderer Exposed Methods

| Method | Description |
|--------|-------------|
| `userData()` | Current answers as `{ name, userData }[]` |
| `clear()` | Reset all answers |
| `setData(formData)` | Replace the rendered fields until the `formData` prop changes; answers of removed fields are dropped |
| `getElement(fieldName)` | The field's control element (wrapper `div` for groups and autocomplete), or `undefined` for unknown names |
| `validate()` | Check required, maxlength and number min/max; show errors under invalid fields (`aria-invalid`) and return `Record<string, string[]>` of messages by field name (`{}` when valid) |

`UserDataMap` is `Record<string, string[]>`: each field `name` maps to an array of strings.

### RendererOptions

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `disableHTMLLabels` | `boolean` | `false` | Not yet supported; labels always render as plain text |
| `notify` | `{ error, success, warning }` | no-op callbacks | Not yet supported |

### BuilderOptions

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `controlPosition` | `'left' \| 'right'` | `'right'` | Control panel side |
| `controlOrder` | `FieldType[]` | all types | Order of the controls in the panel |
| `disableFields` | `FieldType[]` | `[]` | Field types to hide |
| `showActionButtons` | `boolean` | `true` | Show Save/Clear buttons |
| `disabledAttrs` | `string[]` | `[]` | Attributes to disable in edit panel |
| `editOnAdd` | `boolean` | `false` | Open edit panel on field add |
| `fieldRemoveWarn` | `boolean` | `false` | Ask for confirmation (`window.confirm`) before removing a field. Not used when `confirm` is set |
| `confirm` | `(request: ConfirmRequest) => boolean \| Promise<boolean>` | `undefined` | Your own confirmation for removing a field (`{ action: 'remove', field }`) and for Clear (`{ action: 'clear' }`, asked only when the stage has fields). The builder waits for the answer; a repeated request asks again and only the latest answer counts. `removeField()` and `clearFields()` never ask |
| `notify` | `{ error?, success?, warning? }` — each `(message: string) => void` | `undefined` (silent) | Receives the builder's own messages: `warning` when Clear is used on an empty stage (`noFieldsToClear`), `success` after Clear removed the fields (`allFieldsRemoved`). `error` is accepted but the builder has no error messages yet. `clearFields()` stays silent |
| `optionValues` | `'edit' \| 'hidden' \| 'fromLabel'` | `'edit'` | Value input of each option in the edit panel: `'edit'` shows it; `'hidden'` removes it and leaves stored values alone (new options get `option-<n>`); `'fromLabel'` removes it and rewrites the value of an option whenever its label is edited |
| `persistAttrs` | `string[]` | `undefined` (all attributes) | Attributes kept in the data of the `save` event and the `save()` result, for backends that accept a fixed set. `v-model` and `getData()` still carry every attribute |
| `fields` | `CustomFieldPreset[]` | `[]` | Extra pre-configured controls in the panel |
| `buttonStyles` | `string[]` | `['default', 'danger', 'info', 'primary', 'success', 'warning']` | Style choices for Button fields |

`confirm` replaces `window.confirm` with the host's own dialog:

```ts
import type { BuilderOptions, ConfirmRequest } from '@einhasad-vue/form-builder-vue'

const options: Partial<BuilderOptions> = {
  confirm: ({ action, field }: ConfirmRequest) =>
    openMyDialog(action === 'remove' ? `Remove "${field?.label ?? ''}"?` : 'Clear all fields?'), // boolean | Promise<boolean>
}
```

The `clear` function passed to the `actions` slot asks too, and returns a promise that settles after the answer.

Settle the promise on cancel too (resolve `false`). A question is not a lock: when the user removes the same field again, or uses Clear again, while its question is still open, `confirm` is called again and only the answer to the latest question counts; an answer to a superseded question is ignored. Questions about different fields are independent, so a host with a single dialog resolves the question it replaces with `false`. An answer that arrives after the builder was unmounted is ignored: nothing is removed and `notify` is not called.

With `optionValues: 'fromLabel'` the value is the label in lower case with every run of other characters replaced by `-` (`"B - Minor Wear"` becomes `b-minor-wear`; letters and digits of any script are kept), made unique within the field with `-2`, `-3`, and `option-<position>` when nothing is left. Only the option whose label is edited changes, so loaded values stay as saved until then. Answers stored with the old value no longer match a relabelled option; use `'hidden'` when values must stay stable.

To save only what your backend accepts, either set `persistAttrs` (shapes the `save` event and `save()`), or call `getData({ pick })` yourself; the `getData` passed to the `actions` slot takes the same argument. Keep `v-model` unshaped: the builder needs every attribute to edit the form again.

`notify` routes the builder's messages to the host's toasts; the texts are the i18n keys `noFieldsToClear` ("There are no fields to clear") and `allFieldsRemoved` ("All fields were removed"):

```ts
const options: Partial<BuilderOptions> = {
  notify: {
    warning: (message) => toast.warning(message),
    success: (message) => toast.success(message),
  },
}
```

The `BuilderOptions` type also declares `defaultFields`, `disabledFieldButtons`, `disabledSubtypes`, `disableHTMLLabels`, `inputSets`, `roles`, `scrollToFieldOnAdd`, `sortableControls`, `actionButtons`, `disabledActionButtons`, `typeUserAttrs`, `typeUserDisabledAttrs` and `typeUserEvents`. They are accepted for compatibility with the original formBuilder but not yet supported.

### Field Types

`text`, `number`, `date`, `select`, `checkbox-group`, `radio-group`, `textarea`, `file`, `autocomplete`, `button`, `header`, `paragraph`, `hidden`, `checkbox`

`FormDataField.type` is typed `FieldType | string`, so a field of a custom type registered with `useFieldRegistry().register()` needs no cast. `min`, `max`, `step`, `maxlength` and `rows` are typed `string | number`: the edit panel writes strings, and numbers in saved JSON load, render, validate and save back as numbers. `selected` of an option is optional; a missing key means "not selected", and any truthy stored value (`1`, `"true"`) counts as selected in the edit panel, the preview and the renderer.

In the edit panel the "selected" marker of an option is a radio button for single-choice fields (`radio-group`, `autocomplete`, `select` without `multiple`) and a checkbox for multi-choice fields. Clicking the selected radio again, or pressing Space on it, clears it, so "no default" stays reachable with mouse and keyboard. Turning `multiple` off on a `select` that has several selected options keeps the last of them. Loaded data is never rewritten: when a single-choice field arrives with several selected options, the edit panel marks the one the rendered field shows (the last one for `radio-group` and `select`, the first one for `autocomplete`) and the data stays as stored until the user picks or clears an option, which leaves at most one selected.

## Composables

All internal composables are exported for advanced usage:

```ts
import {
  useFormBuilder,
  useFormRenderer,
  useFieldRegistry,
  useDragDrop,
  useI18n,
} from '@einhasad-vue/form-builder-vue'
```

`useFieldRegistry()` returns one global registry shared by every `FormBuilder` and `FormRenderer` in the app:

- Call `register(def, component)` before mounting so the type is in the control panel from the start.
- `def.type` can be any string, so `register()` can add custom field types as well as override built-ins. A custom type added from the palette is saved as `{ type, label, name, access: false }`.
- Registering an existing type (including a built-in) overrides it app-wide.
- Under SSR the registry is module state, so it is shared across requests; register types once at startup, not per request.

### Validation messages and i18n

`FormRenderer.validate()` builds its messages from i18n keys, so `useI18n().addMessages(locale, messages)` can translate or reword them. `{label}`, `{maxlength}`, `{min}` and `{max}` are filled in from the field:

| Key | Default (`en`) |
|-----|----------------|
| `validationRequired` | `{label} is required` |
| `validationMaxlength` | `{label} must be at most {maxlength} characters` |
| `validationMin` | `{label} must be at least {min}` |
| `validationMax` | `{label} must be at most {max}` |

`useFormRenderer(t?)` takes an optional translator `(key: string) => string` (defaults to `useI18n().t`) when you use the composable directly.

## Provide / inject helpers

The library shares configuration, state, field registry, and i18n with
descendant components through `provide`/`inject`. The injection keys are
module-private — consumers interact with them through paired helper
functions. Use these when mounting child pieces (e.g. `BuilderStage`) inside
custom wrappers, or when reading context from your own composables:

```ts
import {
  provideBuilderOptions, useBuilderOptions,
  provideBuilderState,   useBuilderState,
  provideBuilderRegistry, useBuilderRegistry,
  provideBuilderI18n,    useBuilderI18n,
  type BuilderRegistryContext,
  type BuilderI18nContext,
} from '@einhasad-vue/form-builder-vue'
```

Each `use*()` returns `undefined` if nothing was provided upstream, so
consumers can fall back cleanly.

## Theming

Scoped styles read their colors from CSS custom properties. Redefine them
on `.form-builder` (or any ancestor) to retheme without overriding
individual selectors. Key variables:

| Variable | Purpose | Default |
| --- | --- | --- |
| `--accent` | Primary accent — action buttons, focus rings | `#ffc833` |
| `--fb-control-accent` | `accent-color` for checkbox/radio inputs and `.toggle` `:checked` background | `var(--accent, #ffc833)` |
| `--fb-focus-ring` | Focus outline color of renderer controls | `var(--ink, #111)` |
| `--surface`, `--surface-sunk` | Panel / stage backgrounds | `#fff`, `#f3f0e8` |
| `--ink`, `--ink-2`, `--ink-3` | Primary / secondary / muted text | `#111`, `#3a3a3a`, `#6e6a63` |
| `--line`, `--line-2` | Subtle / medium borders | `#e8e4db`, `#d3cec1` |

## Testing

The builder marks its elements with `data-qa` plus data attributes that carry the field type, the field name and the attribute name, so tests do not depend on visible, translatable text:

| Selector | Element |
| --- | --- |
| `[data-qa="control-item"][data-type="text"]` | Control of a field type in the panel; presets from the `fields` option are `control-preset-item` with the same `data-type` |
| `[data-qa="builder-field"][data-field-type="text"]` | A field on the stage by its type |
| `[data-qa="builder-field"][data-field-name="full-name"]` | A field on the stage by its name (absent for header and paragraph, which have no name) |
| `[data-qa="builder-field"][data-field-label="Full name"]` | A field on the stage by its exact label |
| `[data-qa="edit-attr"][data-attr="label"]` | Row of one attribute in the edit panel; it holds `attr-text`, `attr-checkbox`, `attr-select` or `options-editor` |
| `[data-qa="field-edit-btn"]`, `[data-qa="field-copy-btn"]`, `[data-qa="field-remove-btn"]` | Action buttons of a field |
| `[data-qa="option-row"]` | One option in the options editor, with `option-selected`, `option-label`, `option-value`; `add-option` adds a row |
| `[data-qa="action-save"]`, `[data-qa="action-clear"]` | Default action buttons |

### Playwright helper

`@einhasad-vue/form-builder-vue/testing` exports `FormBuilderLocator`, a page object built on those hooks. It needs `@playwright/test` (an optional peer dependency, its supported range is the `peerDependencies` entry of this package; only its types are imported), has no runtime dependency and does not import Vue, so it never reaches your app bundle.

The entry is resolved through the package `exports` map, so a TypeScript test project needs `moduleResolution` set to `bundler`, `node16` or `nodenext`; the classic `node` (`node10`) resolution does not find `@einhasad-vue/form-builder-vue/testing`.

```ts
import { test, expect } from '@playwright/test'
import { FormBuilderLocator } from '@einhasad-vue/form-builder-vue/testing'

test('builds a question', async ({ page }) => {
  await page.goto('/my-builder-page')
  const builder = new FormBuilderLocator(page) // or a locator around one builder

  const question = await builder.addField('radio-group')
  await builder.openEdit(question)
  await builder.setLabel(question, 'Works?')
  await builder.setRequired(question, true)
  await builder.markCorrectOption(question, 1)
  await builder.copy(question)
  await builder.dragToTop(builder.fields.last())

  await expect(builder.fieldByLabel('Works?')).toHaveCount(2)
})
```

| Member | What it does |
| --- | --- |
| `new FormBuilderLocator(scope)` | `scope` is the `page`, or a locator on or around one builder |
| `controls`, `control(type)`, `preset(label)` | Panel controls; a field type; a preset from the `fields` option by its exact label |
| `fields`, `field(name)`, `fieldsOfType(type)`, `fieldByLabel(label)` | Fields on the stage |
| `addField(type)`, `addPreset(label)` | Click the control, wait for the new field and return its locator |
| `openEdit(field)`, `closeEdit(field)`, `editPanel(field)` | Edit panel of a field; opening and closing do nothing when already in that state |
| `attribute(field, attr)`, `readAttribute(field, attr)`, `setAttribute(field, attr, value)` | Row of one attribute; read or set it as `string` (text and subtype) or `boolean` (checkboxes) |
| `setLabel(field, label)`, `setRequired(field, required)` | Shortcuts for the two most used attributes |
| `options(field)`, `addOption(field)`, `setOptionLabel(field, index, label)` | Option rows of a choice field |
| `correctOptionMarkers(field)`, `markCorrectOption(field, index)`, `clearCorrectOption(field, index)` | The "selected" radios or checkboxes of the options; mark one, or clear a marked one (radio or checkbox) |
| `copy(field)` | Copy and wait for the new field |
| `clickRemove(field)`, `remove(field, confirm?)` | Click remove only, or click, run your `confirm` step (for example answering your dialog) and wait until the field is gone |
| `dragToTop(field)` | Drag the field by its header above the first field |
| `saveButton`, `clearButton` | The default action buttons |

## Development

```bash
npm run build          # Build library and the ./testing entry
npm run test           # Run tests
npm run test:coverage  # Run tests with 100% coverage thresholds
npm run typecheck      # TypeScript type checking
npm run lint           # ESLint
```

## License

MIT
