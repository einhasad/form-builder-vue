<script setup lang="ts">
import { ref } from 'vue'
import { FormBuilder, FieldType } from '../../src'
import type { FormDataField, BuilderOptions, ConfirmRequest } from '../../src'

const formData = ref<FormDataField[]>([])

const controlPosition = ref<'left' | 'right'>('left')
const showActionButtons = ref(true)
const editOnAdd = ref(false)
const fieldRemoveWarn = ref(false)

const hideHidden = ref(true)
const hideButton = ref(false)

const disableLabelAttr = ref(false)

const optionValues = ref<NonNullable<BuilderOptions['optionValues']>>('edit')

const yesNoPreset: BuilderOptions['fields'] = [
  {
    type: FieldType.RadioGroup,
    label: 'Yes / No',
    values: [
      { label: 'Yes', value: 'yes', selected: true },
      { label: 'No', value: 'no', selected: false },
    ],
  },
]

const hostNotify = ref(false)
const hostMessages = ref<string[]>([])

const hostNotifyCallbacks = {
  warning: (message: string) => hostMessages.value.push(`warning: ${message}`),
  success: (message: string) => hostMessages.value.push(`success: ${message}`),
}

const hostConfirm = ref(false)
const hostQuestion = ref<{ text: string; answer: (confirmed: boolean) => void } | null>(null)

function askHost(request: ConfirmRequest): Promise<boolean> {
  hostQuestion.value?.answer(false)
  return new Promise((resolve) => {
    hostQuestion.value = {
      text: request.action === 'remove' ? `Remove "${request.field?.label ?? ''}"?` : 'Clear all fields?',
      answer: (confirmed) => {
        hostQuestion.value = null
        resolve(confirmed)
      },
    }
  })
}

function resolvedDisableFields(): FieldType[] {
  const out: FieldType[] = []
  if (hideHidden.value) out.push(FieldType.Hidden)
  if (hideButton.value) out.push(FieldType.Button)
  return out
}

function resolvedDisabledAttrs(): string[] {
  return disableLabelAttr.value ? ['label'] : []
}

function resolvedOptions(): Partial<BuilderOptions> {
  return {
    controlPosition: controlPosition.value,
    showActionButtons: showActionButtons.value,
    editOnAdd: editOnAdd.value,
    fieldRemoveWarn: fieldRemoveWarn.value,
    disableFields: resolvedDisableFields(),
    disabledAttrs: resolvedDisabledAttrs(),
    optionValues: optionValues.value,
    fields: yesNoPreset,
    confirm: hostConfirm.value ? askHost : undefined,
    notify: hostNotify.value ? hostNotifyCallbacks : undefined,
  }
}
</script>

<template>
  <p class="demo-lead">
    A selection of <code>BuilderOptions</code> is wired up below:
    <code>controlPosition</code>, <code>showActionButtons</code>, <code>editOnAdd</code>,
    <code>fieldRemoveWarn</code>, <code>disableFields</code>, <code>disabledAttrs</code>,
    <code>optionValues</code> (edit the options of a Select or Radio Group and watch the JSON below),
    <code>confirm</code> (the page answers with its own Yes / No bar instead of <code>window.confirm</code>)
    <code>fields</code> (the &ldquo;Yes / No&rdquo; preset at the end of the panel)
    and <code>notify</code> (press Clear to see the builder's messages listed under the options).
    Flip a toggle and watch the live instance react.
  </p>

  <div class="demo-stack">
    <div class="preview-window">
      <div class="preview-chrome">
        <span class="preview-dot" /><span class="preview-dot" /><span class="preview-dot" />
        <span style="flex: 1" />
        <span class="caps preview-chrome-label">options</span>
      </div>
      <div class="demo-opts">
        <label>
          <span>controlPosition</span>
          <select v-model="controlPosition" class="demo-input" data-qa="opt-controlPosition">
            <option value="left">left</option>
            <option value="right">right</option>
          </select>
        </label>

        <label>
          <span>optionValues</span>
          <select v-model="optionValues" class="demo-input" data-qa="opt-optionValues">
            <option value="edit">edit</option>
            <option value="hidden">hidden</option>
            <option value="fromLabel">fromLabel</option>
          </select>
        </label>

        <label>
          <input v-model="showActionButtons" type="checkbox" data-qa="opt-showActionButtons" />
          showActionButtons
        </label>

        <label>
          <input v-model="editOnAdd" type="checkbox" data-qa="opt-editOnAdd" />
          editOnAdd
        </label>

        <label>
          <input v-model="fieldRemoveWarn" type="checkbox" data-qa="opt-fieldRemoveWarn" />
          fieldRemoveWarn
        </label>

        <label>
          <input v-model="hideHidden" type="checkbox" data-qa="opt-hideHidden" />
          disableFields: Hidden
        </label>

        <label>
          <input v-model="hideButton" type="checkbox" data-qa="opt-hideButton" />
          disableFields: Button
        </label>

        <label>
          <input v-model="disableLabelAttr" type="checkbox" data-qa="opt-disableLabel" />
          disabledAttrs: label
        </label>

        <label>
          <input v-model="hostConfirm" type="checkbox" data-qa="opt-confirm" />
          confirm: host dialog
        </label>

        <label>
          <input v-model="hostNotify" type="checkbox" data-qa="opt-notify" />
          notify: list messages
        </label>
      </div>
      <div v-if="hostNotify" class="demo-log" role="status" data-qa="host-messages">
        <div v-if="hostMessages.length === 0" class="demo-log-empty">(no messages yet)</div>
        <div v-for="(message, index) in hostMessages" :key="index" data-qa="host-message">{{ message }}</div>
      </div>
    </div>

    <div class="preview-window" data-qa="builder-wrapper" :data-qa-position="controlPosition">
      <div class="preview-chrome">
        <span class="preview-dot" /><span class="preview-dot" /><span class="preview-dot" />
        <span style="flex: 1" />
        <span class="caps preview-chrome-label">live instance</span>
      </div>
      <div
        v-if="hostQuestion"
        class="demo-toolbar"
        role="alertdialog"
        aria-labelledby="host-confirm-text"
        data-qa="host-confirm"
      >
        <span id="host-confirm-text" data-qa="host-confirm-text">{{ hostQuestion.text }}</span>
        <button type="button" class="demo-btn primary" data-qa="host-confirm-yes" @click="hostQuestion.answer(true)">Yes</button>
        <button type="button" class="demo-btn" data-qa="host-confirm-no" @click="hostQuestion.answer(false)">No</button>
      </div>
      <div class="preview-window-body">
        <FormBuilder v-model="formData" :options="resolvedOptions()" />
      </div>
    </div>

    <div class="preview-window">
      <div class="preview-chrome">
        <span class="preview-dot" /><span class="preview-dot" /><span class="preview-dot" />
        <span style="flex: 1" />
        <span class="caps preview-chrome-label">v-model</span>
      </div>
      <pre class="demo-pre" data-qa="options-model-json">{{ JSON.stringify(formData, null, 2) }}</pre>
    </div>
  </div>
</template>
