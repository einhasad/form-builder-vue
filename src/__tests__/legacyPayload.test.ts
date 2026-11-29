import { describe, it, expect } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import FormBuilder from '../components/FormBuilder.vue'
import FormRenderer from '../components/FormRenderer.vue'
import BuilderStage from '../components/BuilderStage.vue'
import BuilderControlPanel from '../components/BuilderControlPanel.vue'
import { useFormRenderer } from '../composables/useFormRenderer'
import { defaultAnswer } from '../utils/defaultAnswer'
import type { FormDataField } from '../types/form-data'

const LEGACY_JSON = '[{"name":"radio-group-1595402784301","type":"radio-group","label":"Turn signal works?","inline":false,"values":[{"label":"Yes","value":"yes","selected":true},{"label":"No","value":"no"}],"required":false,"description":"Check both sides"},{"max":10,"min":5,"name":"number-1595402795535","type":"number","label":"Fuel in the tank (liters)","required":true,"className":"form-control"},{"name":"checkbox-group-1606311092123","type":"checkbox-group","label":"Side panel condition","inline":false,"toggle":false,"values":[{"label":"A - Like New","value":"a-like-new-0","selected":true},{"label":"B - Minor Wear","value":"b-minor-wear-1","selected":true},{"label":"F - Damaged","value":"f-damaged-2"}],"required":false,"className":"radio-multiple"}]'

function legacyFields(): FormDataField[] {
  return JSON.parse(LEGACY_JSON) as FormDataField[]
}

interface BuilderApi {
  getData: () => FormDataField[]
  toggleFieldEdit: (fieldId: string | null) => void
  getFieldIds: () => string[]
}

function builderApi(wrapper: ReturnType<typeof mount>): BuilderApi {
  return wrapper.vm as unknown as BuilderApi
}

function emitFrom(component: { vm: unknown }, event: string, payload: unknown): void {
  (component.vm as { $emit: (name: string, value: unknown) => void }).$emit(event, payload)
}

describe('legacy payload with numeric min/max and options without a selected key', () => {
  it('loads into the builder and comes back byte-identical without an update on mount', () => {
    const wrapper = mount(FormBuilder, { props: { modelValue: legacyFields() } })

    expect(JSON.stringify(builderApi(wrapper).getData())).toBe(LEGACY_JSON)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('keeps the untouched fields byte-identical and min/max numeric after editing another field', async () => {
    const wrapper = mount(FormBuilder, { props: { modelValue: legacyFields() } })
    const [firstId] = builderApi(wrapper).getFieldIds()
    emitFrom(wrapper.findComponent(BuilderStage), 'field-updated', { fieldId: firstId, updates: { label: 'Changed' } })
    await flushPromises()

    const data = builderApi(wrapper).getData()
    const expected = legacyFields()
    expect(data[0]?.label).toBe('Changed')
    expect(JSON.stringify(data.slice(1))).toBe(JSON.stringify(expected.slice(1)))
    expect(data[1]?.min).toBe(5)
    expect(data[1]?.max).toBe(10)
  })

  it('shows numeric min and max in the edit panel', async () => {
    const wrapper = mount(FormBuilder, { props: { modelValue: legacyFields() }, attachTo: document.body })
    builderApi(wrapper).toggleFieldEdit(builderApi(wrapper).getFieldIds()[1] ?? null)
    await flushPromises()

    const values = wrapper.findAll('[data-qa="edit-panel"] [data-qa="attr-text"]').map((input) => (input.element as HTMLInputElement).value)
    expect(values).toContain('5')
    expect(values).toContain('10')
    wrapper.unmount()
  })

  it('renders and validates numeric min and max', () => {
    const wrapper = mount(FormRenderer, { props: { formData: legacyFields(), modelValue: { 'number-1595402795535': ['3'] } } })
    const input = wrapper.find('input[type="number"]')
    expect(input.attributes('min')).toBe('5')
    expect(input.attributes('max')).toBe('10')

    const errors = (wrapper.vm as unknown as { validate: () => Record<string, string[]> }).validate()
    expect(errors['number-1595402795535']).toEqual(['Fuel in the tank (liters) must be at least 5'])
  })
})

describe('schema types accept custom type strings and numeric attributes', () => {
  const signature: FormDataField = { type: 'signature', label: 'Signature', name: 'signature-1' }
  const range: FormDataField = { type: 'number', subtype: 'range', label: 'Range', name: 'range-1', min: 10, max: 20, step: 5 }
  const notes: FormDataField = { type: 'textarea', label: 'Notes', name: 'notes-1', rows: 6, maxlength: 4 }

  it('round-trips a field of a custom type through the builder', () => {
    const wrapper = mount(FormBuilder, { props: { modelValue: [signature] } })

    expect(builderApi(wrapper).getData()).toEqual([{ type: 'signature', label: 'Signature', name: 'signature-1' }])
  })

  it('uses numeric min, max and step for the range default', () => {
    expect(defaultAnswer(range)).toEqual(['15'])
  })

  it('renders numeric rows and maxlength and validates the numeric maxlength', () => {
    const wrapper = mount(FormRenderer, { props: { formData: [notes] } })
    const textarea = wrapper.find('textarea')
    expect(textarea.attributes('rows')).toBe('6')
    expect(textarea.attributes('maxlength')).toBe('4')

    const renderer = useFormRenderer()
    renderer.setAnswers({ 'notes-1': ['too long'] })
    renderer.validate([notes])
    expect(renderer.errors.value['notes-1']).toEqual(['Notes must be at most 4 characters'])
  })

  it('reports a numeric max in the validation message', () => {
    const renderer = useFormRenderer()
    renderer.setAnswers({ 'range-1': ['25'] })
    renderer.validate([{ ...range, subtype: 'number' }])
    expect(renderer.errors.value['range-1']).toEqual(['Range must be at most 20'])
  })
})

describe('options stored with a truthy non-boolean selected flag', () => {
  const STORED_JSON = '[{"type":"checkbox-group","label":"Condition","name":"condition","values":[{"label":"A","value":"a","selected":1},{"label":"B","value":"b"},{"label":"C","value":"c","selected":"true"}]},{"type":"radio-group","label":"Works?","name":"works","values":[{"label":"Yes","value":"yes","selected":"true"},{"label":"No","value":"no"}]}]'

  function storedFields(): FormDataField[] {
    return JSON.parse(STORED_JSON) as FormDataField[]
  }

  it('answers with those options in the renderer', () => {
    expect(storedFields().map((field) => defaultAnswer(field))).toEqual([['a', 'c'], ['yes']])
  })

  it('shows them as selected in the edit panel and keeps the stored data byte-identical', async () => {
    const wrapper = mount(FormBuilder, { props: { modelValue: storedFields() }, attachTo: document.body })
    const shownAsSelected: boolean[][] = []

    for (const fieldId of builderApi(wrapper).getFieldIds()) {
      builderApi(wrapper).toggleFieldEdit(fieldId)
      await flushPromises()
      shownAsSelected.push(wrapper.findAll('[data-qa="edit-panel"] [data-qa="option-selected"]').map((marker) => (marker.element as HTMLInputElement).checked))
      builderApi(wrapper).toggleFieldEdit(fieldId)
      await flushPromises()
    }

    expect(shownAsSelected).toEqual([[true, false, true], [true, false]])
    expect(JSON.stringify(builderApi(wrapper).getData())).toBe(STORED_JSON)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    wrapper.unmount()
  })
})

describe('single-choice fields stored with several selected options', () => {
  const STORED_JSON = '[{"type":"autocomplete","label":"Make","name":"make","values":[{"label":"Audi","value":"audi"},{"label":"BMW","value":"bmw","selected":true},{"label":"Cadillac","value":"cadillac","selected":true}]}]'

  async function openStoredField(): Promise<ReturnType<typeof mount>> {
    const wrapper = mount(FormBuilder, { props: { modelValue: JSON.parse(STORED_JSON) as FormDataField[] }, attachTo: document.body })
    builderApi(wrapper).toggleFieldEdit(builderApi(wrapper).getFieldIds()[0] ?? null)
    await flushPromises()
    return wrapper
  }

  function markedOptionLabels(wrapper: ReturnType<typeof mount>): string[] {
    return wrapper.findAll('[data-qa="edit-panel"] [data-qa="option-row"]')
      .filter((row) => row.find<HTMLInputElement>('[data-qa="option-selected"]').element.checked)
      .map((row) => row.find<HTMLInputElement>('[data-qa="option-label"]').element.value)
  }

  it('marks in the edit panel the option the autocomplete preview shows, and keeps the stored data byte-identical', async () => {
    const wrapper = await openStoredField()

    const previewText = wrapper.find<HTMLInputElement>('[data-qa="field-preview"] [data-qa="autocomplete-input"]').element.value
    expect(previewText).toBe('BMW')
    expect(markedOptionLabels(wrapper)).toEqual([previewText])
    expect(JSON.stringify(builderApi(wrapper).getData())).toBe(STORED_JSON)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    wrapper.unmount()
  })
})

describe('options without a selected key', () => {
  const question: FormDataField = {
    type: 'radio-group',
    label: 'Works?',
    name: 'works',
    values: [{ label: 'Yes', value: 'yes', selected: true }, { label: 'No', value: 'no' }],
  }

  async function openQuestion(): Promise<ReturnType<typeof mount>> {
    const wrapper = mount(FormBuilder, { props: { modelValue: [question] }, attachTo: document.body })
    builderApi(wrapper).toggleFieldEdit(builderApi(wrapper).getFieldIds()[0] ?? null)
    await flushPromises()
    return wrapper
  }

  it('answers with the selected option in the renderer', () => {
    expect(defaultAnswer(question)).toEqual(['yes'])
  })

  it('does not add a selected key when the label of such an option is edited', async () => {
    const wrapper = await openQuestion()

    await wrapper.findAll('[data-qa="option-label"]')[1]?.setValue('Nope')

    expect(JSON.stringify(builderApi(wrapper).getData()[0]?.values)).toBe('[{"label":"Yes","value":"yes","selected":true},{"label":"Nope","value":"no"}]')
    expect(Object.keys(builderApi(wrapper).getData()[0]?.values?.[1] ?? {})).toEqual(['label', 'value'])
    wrapper.unmount()
  })

  it('does not add a selected key when the value of such an option is edited', async () => {
    const wrapper = await openQuestion()

    await wrapper.findAll('[data-qa="option-value"]')[1]?.setValue('nope')

    expect(JSON.stringify(builderApi(wrapper).getData()[0]?.values)).toBe('[{"label":"Yes","value":"yes","selected":true},{"label":"No","value":"nope"}]')
    expect(Object.keys(builderApi(wrapper).getData()[0]?.values?.[1] ?? {})).toEqual(['label', 'value'])
    wrapper.unmount()
  })

  it('leaves an unselected option without the key untouched when another option is marked', async () => {
    const threeOptions: FormDataField = { ...question, values: [...(question.values ?? []), { label: 'Maybe', value: 'maybe' }] }
    const wrapper = mount(FormBuilder, { props: { modelValue: [threeOptions] }, attachTo: document.body })
    builderApi(wrapper).toggleFieldEdit(builderApi(wrapper).getFieldIds()[0] ?? null)
    await flushPromises()

    await wrapper.findAll('[data-qa="option-selected"]')[1]?.setValue(true)

    expect(JSON.stringify(builderApi(wrapper).getData()[0]?.values)).toBe('[{"label":"Yes","value":"yes","selected":false},{"label":"No","value":"no","selected":true},{"label":"Maybe","value":"maybe"}]')
    wrapper.unmount()
  })

  it('gives the options of a new field from a preset without the key selected: false', async () => {
    const wrapper = mount(FormBuilder, {
      props: { modelValue: [], options: { fields: [{ type: 'radio-group', label: 'Yes/No', values: [{ label: 'Yes', value: 'yes', selected: true }, { label: 'No', value: 'no' }] }] } },
    })

    emitFrom(wrapper.findComponent(BuilderControlPanel), 'control-click', { type: 'radio-group', preset: { type: 'radio-group', label: 'Yes/No', values: [{ label: 'Yes', value: 'yes', selected: true }, { label: 'No', value: 'no' }] } })
    await flushPromises()

    expect(builderApi(wrapper).getData()[0]?.values).toEqual([{ label: 'Yes', value: 'yes', selected: true }, { label: 'No', value: 'no', selected: false }])
    expect(Object.keys(builderApi(wrapper).getData()[0]?.values?.[1] ?? {})).toEqual(['label', 'value', 'selected'])
  })
})
