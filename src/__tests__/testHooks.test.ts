import { describe, it, expect } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import FormBuilder from '../components/FormBuilder.vue'
import { FieldType } from '../types/field-types'
import type { FormDataField } from '../types/form-data'
import type { BuilderOptions } from '../types/builder-options'

const fields = (): FormDataField[] => [
  { type: FieldType.Header, subtype: 'h1', label: 'Section', access: false },
  { type: FieldType.Text, label: 'Full name', name: 'full-name', access: false },
  { type: FieldType.RadioGroup, label: 'Works?', name: 'works', access: false, values: [{ label: 'Yes', value: 'yes', selected: true }] },
]

function mountBuilder(options: Partial<BuilderOptions> = {}): ReturnType<typeof mount> {
  return mount(FormBuilder, { props: { modelValue: fields(), options }, attachTo: document.body }) as ReturnType<typeof mount>
}

async function openEdit(wrapper: ReturnType<typeof mount>, index: number): Promise<void> {
  const api = wrapper.vm as unknown as { toggleFieldEdit: (id: string | null) => void; getFieldIds: () => string[] }
  api.toggleFieldEdit(api.getFieldIds()[index] ?? null)
  await flushPromises()
}

describe('stable test hooks', () => {
  it('puts the field type on every control item as data-type', () => {
    const wrapper = mountBuilder()

    const types = wrapper.findAll('[data-qa="control-item"]').map((item) => item.attributes('data-type'))

    expect(types).toEqual(Object.values(FieldType))
    expect(wrapper.find('[data-qa="control-item"][data-type="radio-group"]').text()).toBe('Radio Group')
    wrapper.unmount()
  })

  it('puts the field type on preset control items as data-type', () => {
    const wrapper = mountBuilder({ fields: [{ type: FieldType.RadioGroup, label: 'Yes/No' }, { type: FieldType.CheckboxGroup, label: 'ABF' }] })

    const presets = wrapper.findAll('[data-qa="control-preset-item"]')

    expect(presets.map((item) => item.attributes('data-type'))).toEqual(['radio-group', 'checkbox-group'])
    wrapper.unmount()
  })

  it('puts type and name on every builder field and omits data-field-name for a nameless field', () => {
    const wrapper = mountBuilder()

    const stageFields = wrapper.findAll('[data-qa="builder-field"]')

    expect(stageFields.map((field) => field.attributes('data-field-type'))).toEqual(['header', 'text', 'radio-group'])
    expect(stageFields.map((field) => field.attributes('data-field-name'))).toEqual([undefined, 'full-name', 'works'])
    expect(stageFields.map((field) => field.attributes('data-field-label'))).toEqual(['Section', 'Full name', 'Works?'])
    expect(wrapper.find('[data-qa="builder-field"][data-field-name="works"] [data-qa="preview-label"]').text()).toBe('Works?')
    wrapper.unmount()
  })

  it('follows a renamed field', async () => {
    const wrapper = mountBuilder()
    await openEdit(wrapper, 1)

    await wrapper.find('[data-qa="edit-attr"][data-attr="name"] [data-qa="attr-text"]').setValue('renamed')
    await flushPromises()

    expect(wrapper.find('[data-qa="builder-field"][data-field-name="renamed"]').exists()).toBe(true)
    expect(wrapper.find('[data-qa="builder-field"][data-field-name="full-name"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('puts the attribute name on every edit-panel row as data-attr', async () => {
    const wrapper = mountBuilder({ disabledAttrs: ['access'] })
    await openEdit(wrapper, 1)

    const rows = wrapper.findAll('[data-qa="edit-panel"] [data-qa="edit-attr"]')

    expect(rows.map((row) => row.attributes('data-attr'))).toEqual(['required', 'label', 'description', 'placeholder', 'name', 'className', 'value', 'subtype', 'maxlength'])
    expect((wrapper.find('[data-qa="edit-attr"][data-attr="label"] [data-qa="attr-text"]').element as HTMLInputElement).value).toBe('Full name')
    expect(wrapper.find('[data-qa="edit-attr"][data-attr="required"] [data-qa="attr-checkbox"]').exists()).toBe(true)
    wrapper.unmount()
  })

  it('marks the options row of a choice field with data-attr="values"', async () => {
    const wrapper = mountBuilder()
    await openEdit(wrapper, 2)

    expect(wrapper.findAll('[data-qa="edit-attr"][data-attr="values"] [data-qa="option-row"]')).toHaveLength(1)
    wrapper.unmount()
  })
})
