<script setup lang="ts">
import { computed, useId } from 'vue'
import type { FormDataField, FormValueOption } from '../types/form-data'
import type { BuilderOptions } from '../types/builder-options'
import { useBuilderOptions } from '../state/builderOptions'
import { useBuilderRegistry } from '../state/builderRegistry'
import { useBuilderI18n } from '../state/builderI18n'
import { FieldType, SUBTYPE_MAP } from '../types/field-types'
import { optionValueFromLabel } from '../utils/optionValue'

const DEFAULT_BUTTON_STYLES = ['default', 'danger', 'info', 'primary', 'success', 'warning']
const BOOLEAN_ATTRS = new Set(['required', 'multiple', 'toggle', 'inline', 'other', 'access', 'requireValidOption'])
const GROUP_ATTRS = new Set(['style', 'values'])

/** The field to edit. */
const props = defineProps<{
  /** The field to edit. */
  field: FormDataField
  /** Stable builder identity of the field (its `internalId`), used as the `fieldId` of emitted updates. */
  fieldId: string
  /** Attributes that should not be editable. */
  disabledAttrs: string[]
}>()

const emit = defineEmits<(e: 'update:field', payload: { fieldId: string; updates: Partial<FormDataField> }) => void>()

const registry = useBuilderRegistry()
const i18n = useBuilderI18n()
const builderOptions = useBuilderOptions()
const idPrefix = useId()
const selectedMarkerName = `${idPrefix}-selected`

const buttonStyles = computed<string[]>(() =>
  builderOptions?.buttonStyles ?? DEFAULT_BUTTON_STYLES,
)

const optionValues = computed<NonNullable<BuilderOptions['optionValues']>>(() =>
  builderOptions?.optionValues ?? 'edit',
)

const attrs = computed<string[]>(() => {
  if (!registry) {
    return ['label']
  }
  return registry.getDefaultAttrs(props.field.type)
})

const filteredAttrs = computed<string[]>(() => {
  return attrs.value.filter((attr) => !props.disabledAttrs.includes(attr))
})

const isSingleChoice = computed<boolean>(() => {
  const { type } = props.field
  return type === FieldType.RadioGroup
    || type === FieldType.Autocomplete
    || (type === FieldType.Select && props.field.multiple !== true)
})

function getLabel(key: string): string {
  if (i18n) {
    return i18n.t(key)
  }
  return key
}

function inputId(attr: string): string {
  return `${idPrefix}-attr-${attr}`
}

function labelFor(attr: string): string | undefined {
  return GROUP_ATTRS.has(attr) ? undefined : inputId(attr)
}

function groupLabelId(attr: string): string | undefined {
  return GROUP_ATTRS.has(attr) ? `${idPrefix}-label-${attr}` : undefined
}

function updateAttr(attr: string, value: unknown): void {
  emit('update:field', { fieldId: props.fieldId, updates: { [attr]: value } })
}

function valueFromLabel(index: number, label: string): string {
  const otherValues = getOptions().map((opt) => opt.value)
  otherValues.splice(index, 1)
  return optionValueFromLabel(label, index, otherValues)
}

function updateOptionLabel(index: number, label: string): void {
  const derived = optionValues.value === 'fromLabel' ? { value: valueFromLabel(index, label) } : {}
  const updated = getOptions().map((opt, i) =>
    i === index ? { ...opt, label, ...derived } : opt,
  )
  updateAttr('values', updated)
}

function updateOptionValue(index: number, value: string): void {
  const updated = getOptions().map((opt, i) =>
    i === index ? { ...opt, value } : opt,
  )
  updateAttr('values', updated)
}

function shownSelectedIndex(options: FormValueOption[]): number {
  const selected = options.map((opt) => Boolean(opt.selected))
  return props.field.type === FieldType.Autocomplete ? selected.indexOf(true) : selected.lastIndexOf(true)
}

function withOnlySelected(options: FormValueOption[], index: number): FormValueOption[] {
  return options.map((opt, i) => (opt.selected && i !== index ? { ...opt, selected: false } : opt))
}

function isMarkerChecked(option: FormValueOption, index: number): boolean {
  return isSingleChoice.value ? index === shownSelectedIndex(getOptions()) : Boolean(option.selected)
}

function updateOptionSelected(index: number, selected: boolean): void {
  const options = isSingleChoice.value ? withOnlySelected(getOptions(), index) : getOptions()
  updateAttr('values', options.map((opt, i) => (i === index ? { ...opt, selected } : opt)))
}

function updateBooleanAttr(attr: string, checked: boolean): void {
  const options = getOptions()
  const becomesSingleChoice = attr === 'multiple' && !checked
  if (becomesSingleChoice && options.filter((opt) => opt.selected).length > 1) {
    const values = withOnlySelected(options, shownSelectedIndex(options))
    emit('update:field', { fieldId: props.fieldId, updates: { multiple: false, values } })
    return
  }
  updateAttr(attr, checked)
}

function onOptionSelectedChange(index: number, event: Event): void {
  updateOptionSelected(index, (event.target as HTMLInputElement).checked)
}

function onOptionSelectedClick(index: number, option: FormValueOption): void {
  if (isSingleChoice.value && isMarkerChecked(option, index)) {
    updateOptionSelected(index, false)
  }
}

let spaceClearedSelection = false

function onOptionSelectedSpaceDown(index: number, option: FormValueOption, event: KeyboardEvent): void {
  if (isSingleChoice.value && isMarkerChecked(option, index)) {
    event.preventDefault()
    spaceClearedSelection = true
    updateOptionSelected(index, false)
  }
}

function onOptionSelectedSpaceUp(event: KeyboardEvent): void {
  if (spaceClearedSelection) {
    event.preventDefault()
    spaceClearedSelection = false
  }
}

function onOptionSelectedBlur(): void {
  spaceClearedSelection = false
}

function nextOptionNumber(options: FormValueOption[]): number {
  const taken = new Set(options.map((opt) => opt.value))
  let next = options.length + 1
  while (taken.has(`option-${String(next)}`)) {
    next += 1
  }
  return next
}

function addOption(): void {
  const options = [...getOptions()]
  const count = String(nextOptionNumber(options))
  options.push({ label: `Option ${count}`, value: `option-${count}`, selected: false })
  updateAttr('values', options)
}

function removeOption(index: number): void {
  const options = [...getOptions()]
  options.splice(index, 1)
  updateAttr('values', options)
}

function moveOption(index: number, offset: number): void {
  const options = [...getOptions()]
  options.splice(index + offset, 0, ...options.splice(index, 1))
  updateAttr('values', options)
}

function getSubtypes(): string[] {
  const builtInSubtypes: Record<string, string[] | undefined> = SUBTYPE_MAP
  return builtInSubtypes[props.field.type] ?? []
}

function getSubtypeValue(): string {
  return props.field.subtype ?? getSubtypes()[0] ?? ''
}

function getOptions(): FormValueOption[] {
  return props.field.values ?? []
}
</script>

<template>
  <!-- eslint-disable vue/no-bare-strings-in-template -->
  <div
    class="edit-panel"
    data-qa="edit-panel"
  >
    <div class="edit-panel-body">
      <div
        v-for="attr in filteredAttrs"
        :key="attr"
        class="edit-attr"
        data-qa="edit-attr"
        :data-attr="attr"
      >
        <label
          :id="groupLabelId(attr)"
          :for="labelFor(attr)"
          class="attr-label"
          data-qa="attr-label"
        >
          {{ getLabel(attr) }}
        </label>

        <!-- Boolean attributes -->
        <template v-if="BOOLEAN_ATTRS.has(attr)">
          <input
            :id="inputId(attr)"
            type="checkbox"
            :checked="Boolean(props.field[attr as keyof FormDataField])"
            data-qa="attr-checkbox"
            @change="updateBooleanAttr(attr, ($event.target as HTMLInputElement).checked)"
          >
        </template>

        <!-- Subtype select -->
        <template v-else-if="attr === 'subtype'">
          <select
            :id="inputId(attr)"
            :value="getSubtypeValue()"
            data-qa="attr-select"
            @change="updateAttr('subtype', ($event.target as HTMLSelectElement).value)"
          >
            <option
              v-for="subtype in getSubtypes()"
              :key="subtype"
              :value="subtype"
            >
              {{ subtype }}
            </option>
          </select>
        </template>

        <!-- Style (button styles) -->
        <template v-else-if="attr === 'style'">
          <div
            class="style-buttons"
            role="group"
            :aria-labelledby="groupLabelId(attr)"
            data-qa="attr-style-buttons"
          >
            <button
              v-for="style in buttonStyles"
              :key="style"
              type="button"
              class="style-btn"
              :class="[`btn-${style}`, { active: props.field.style === style || (!props.field.style && style === buttonStyles[0]) }]"
              :data-qa="`style-btn-${style}`"
              @click="updateAttr('style', style)"
            >
              {{ getLabel(style) }}
            </button>
          </div>
        </template>

        <!-- Options/values editor -->
        <template v-else-if="attr === 'values'">
          <div
            class="options-editor"
            role="group"
            :aria-labelledby="groupLabelId(attr)"
            data-qa="options-editor"
          >
            <div
              v-for="(option, idx) in getOptions()"
              :key="idx"
              class="option-row"
              data-qa="option-row"
            >
              <input
                :type="isSingleChoice ? 'radio' : 'checkbox'"
                :name="isSingleChoice ? selectedMarkerName : undefined"
                :checked="isMarkerChecked(option, idx)"
                :aria-label="getLabel('selected')"
                data-qa="option-selected"
                @change="onOptionSelectedChange(idx, $event)"
                @click="onOptionSelectedClick(idx, option)"
                @keydown.space="onOptionSelectedSpaceDown(idx, option, $event)"
                @keyup.space="onOptionSelectedSpaceUp"
                @blur="onOptionSelectedBlur"
              >
              <input
                type="text"
                :value="option.label"
                :aria-label="getLabel('label')"
                class="option-label-input"
                data-qa="option-label"
                @input="updateOptionLabel(idx, ($event.target as HTMLInputElement).value)"
              >
              <input
                v-if="optionValues === 'edit'"
                type="text"
                :value="option.value"
                :aria-label="getLabel('value')"
                class="option-value-input"
                data-qa="option-value"
                @input="updateOptionValue(idx, ($event.target as HTMLInputElement).value)"
              >
              <button
                type="button"
                class="option-icon-btn"
                :aria-label="getLabel('moveUp')"
                :title="getLabel('moveUp')"
                :disabled="idx === 0"
                data-qa="move-option-up"
                @click="moveOption(idx, -1)"
              >
                ↑
              </button>
              <button
                type="button"
                class="option-icon-btn"
                :aria-label="getLabel('moveDown')"
                :title="getLabel('moveDown')"
                :disabled="idx === getOptions().length - 1"
                data-qa="move-option-down"
                @click="moveOption(idx, 1)"
              >
                ↓
              </button>
              <button
                type="button"
                class="option-icon-btn"
                :aria-label="getLabel('removeOption')"
                :title="getLabel('removeOption')"
                data-qa="remove-option"
                @click="removeOption(idx)"
              >
                ✕
              </button>
            </div>
            <button
              type="button"
              class="add-option-btn"
              data-qa="add-option"
              @click="addOption"
            >
              + {{ getLabel('addOption') }}
            </button>
          </div>
        </template>

        <!-- Text attributes -->
        <template v-else>
          <input
            :id="inputId(attr)"
            type="text"
            :value="String(props.field[attr as keyof FormDataField] ?? '')"
            data-qa="attr-text"
            @input="updateAttr(attr, ($event.target as HTMLInputElement).value)"
          >
        </template>
      </div>
    </div>
  </div>
  <!-- eslint-enable vue/no-bare-strings-in-template -->
</template>

<style scoped>
.edit-panel {
  margin-top: 8px;
}

.edit-panel-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.edit-attr {
  margin-bottom: 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.attr-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--ink-2, #555);
}

.edit-attr input[type="text"],
.edit-attr select {
  padding: 6px 8px;
  border: 1px solid var(--line, #ccc);
  border-radius: 4px;
  font-size: 14px;
  background: var(--surface, #fff);
  color: var(--ink, #111);
}

.edit-attr input[type="checkbox"],
.edit-attr input[type="radio"] {
  width: 18px;
  height: 18px;
  accent-color: var(--fb-control-accent, var(--accent, #ffc833));
}

.options-editor input[type="checkbox"],
.options-editor input[type="radio"] {
  accent-color: var(--fb-control-accent, var(--accent, #ffc833));
}

.style-buttons {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}

.style-btn {
  padding: 4px 8px;
  border: 1px solid var(--line, #ccc);
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  background: var(--surface, #fff);
  color: var(--ink, #111);
}

.style-btn.active {
  outline: 2px solid var(--accent, #1890ff);
  outline-offset: 1px;
}

.options-editor {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.option-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.option-label-input,
.option-value-input {
  flex: 1;
  padding: 4px 6px;
  border: 1px solid var(--line, #ccc);
  border-radius: 4px;
  font-size: 13px;
  background: var(--surface, #fff);
  color: var(--ink, #111);
}

.option-icon-btn {
  border: none;
  background: none;
  cursor: pointer;
  color: var(--ink-3, #6e6a63);
  font-size: 14px;
}

.option-icon-btn:disabled {
  cursor: default;
  opacity: 0.35;
}

.add-option-btn {
  padding: 4px 8px;
  border: 1px dashed var(--line, #ccc);
  border-radius: 4px;
  background: var(--surface, #fff);
  color: var(--ink, #111);
  cursor: pointer;
  font-size: 13px;
}
</style>
