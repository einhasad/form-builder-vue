import { describe, it, expect } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import FormBuilder from '../components/FormBuilder.vue'
import type { FormDataField, FormValueOption } from '../types/form-data'
import type { BuilderOptions } from '../types/builder-options'
import { optionValueFromLabel } from '../utils/optionValue'

const question = (): FormDataField => ({
  type: 'radio-group',
  label: 'Condition',
  name: 'condition',
  values: [
    { label: 'Good', value: 'legacy-good-0', selected: true },
    { label: 'Bad', value: 'legacy-bad-1', selected: false },
  ],
})

interface BuilderApi {
  getData: () => FormDataField[]
  toggleFieldEdit: (fieldId: string | null) => void
  getFieldIds: () => string[]
}

async function openOptions(options: Partial<BuilderOptions>): Promise<ReturnType<typeof mount>> {
  const wrapper = mount(FormBuilder, { props: { modelValue: [question()], options }, attachTo: document.body }) as ReturnType<typeof mount>
  const api = wrapper.vm as unknown as BuilderApi
  api.toggleFieldEdit(api.getFieldIds()[0] ?? null)
  await flushPromises()
  return wrapper
}

function storedOptions(wrapper: ReturnType<typeof mount>): FormValueOption[] {
  return (wrapper.vm as unknown as BuilderApi).getData()[0]?.values ?? []
}

async function typeLabel(wrapper: ReturnType<typeof mount>, index: number, label: string): Promise<void> {
  await wrapper.findAll('[data-qa="option-label"]')[index]?.setValue(label)
  await flushPromises()
}

describe('optionValues option', () => {
  it('shows the value input by default and for edit', async () => {
    const byDefault = await openOptions({})
    expect(byDefault.findAll('[data-qa="option-value"]')).toHaveLength(2)
    byDefault.unmount()

    const edit = await openOptions({ optionValues: 'edit' })
    expect(edit.findAll('[data-qa="option-value"]')).toHaveLength(2)
    await typeLabel(edit, 0, 'Very good')
    expect(storedOptions(edit)[0]).toEqual({ label: 'Very good', value: 'legacy-good-0', selected: true })
    edit.unmount()
  })

  it('hidden renders no value input and never changes stored values', async () => {
    const wrapper = await openOptions({ optionValues: 'hidden' })

    expect(wrapper.findAll('[data-qa="option-value"]')).toHaveLength(0)
    expect(wrapper.findAll('[data-qa="option-label"]')).toHaveLength(2)

    await typeLabel(wrapper, 0, 'Very good')
    await wrapper.find('[data-qa="add-option"]').trigger('click')
    await flushPromises()

    expect(storedOptions(wrapper)).toEqual([
      { label: 'Very good', value: 'legacy-good-0', selected: true },
      { label: 'Bad', value: 'legacy-bad-1', selected: false },
      { label: 'Option 3', value: 'option-3', selected: false },
    ])
    wrapper.unmount()
  })

  it('fromLabel renders no value input and derives the value of the edited option from its label', async () => {
    const wrapper = await openOptions({ optionValues: 'fromLabel' })

    expect(wrapper.findAll('[data-qa="option-value"]')).toHaveLength(0)

    await typeLabel(wrapper, 0, 'A - Like New')

    expect(storedOptions(wrapper)).toEqual([
      { label: 'A - Like New', value: 'a-like-new', selected: true },
      { label: 'Bad', value: 'legacy-bad-1', selected: false },
    ])
    wrapper.unmount()
  })

  it('fromLabel keeps values unique within the field', async () => {
    const wrapper = await openOptions({ optionValues: 'fromLabel' })

    await typeLabel(wrapper, 0, 'Same')
    await typeLabel(wrapper, 1, 'Same')
    await wrapper.find('[data-qa="add-option"]').trigger('click')
    await flushPromises()
    await typeLabel(wrapper, 2, 'same!')

    expect(storedOptions(wrapper).map((option) => option.value)).toEqual(['same', 'same-2', 'same-3'])
    wrapper.unmount()
  })

  it('fromLabel does not count the edited option itself as a duplicate', async () => {
    const wrapper = await openOptions({ optionValues: 'fromLabel' })

    await typeLabel(wrapper, 0, 'Fine')
    await typeLabel(wrapper, 0, 'Fine ')

    expect(storedOptions(wrapper)[0]?.value).toBe('fine')
    wrapper.unmount()
  })

  it('fromLabel falls back to option-<position> for a label without letters or digits', async () => {
    const wrapper = await openOptions({ optionValues: 'fromLabel' })

    await typeLabel(wrapper, 1, ' ?! ')

    expect(storedOptions(wrapper)[1]).toEqual({ label: ' ?! ', value: 'option-2', selected: false })
    wrapper.unmount()
  })

  it('fromLabel gives a new option the value of its default label', async () => {
    const wrapper = await openOptions({ optionValues: 'fromLabel' })

    await wrapper.find('[data-qa="add-option"]').trigger('click')
    await flushPromises()

    expect(storedOptions(wrapper)[2]).toEqual({ label: 'Option 3', value: 'option-3', selected: false })
    wrapper.unmount()
  })

  it('follows a change of the option at runtime', async () => {
    const wrapper = await openOptions({ optionValues: 'hidden' })
    expect(wrapper.findAll('[data-qa="option-value"]')).toHaveLength(0)

    await wrapper.setProps({ options: { optionValues: 'edit' } })
    await flushPromises()

    expect(wrapper.findAll('[data-qa="option-value"]')).toHaveLength(2)
    wrapper.unmount()
  })
})

describe('optionValueFromLabel', () => {
  it('lowercases, joins words with dashes and trims separators', () => {
    expect(optionValueFromLabel('  B - Minor Wear & Tear  ', 0, [])).toBe('b-minor-wear-tear')
  })

  it('keeps letters and digits of any script', () => {
    expect(optionValueFromLabel('Très bien 2', 0, [])).toBe('très-bien-2')
    expect(optionValueFromLabel('Да / Нет', 0, [])).toBe('да-нет')
  })

  it('appends the first free number when the value is taken', () => {
    expect(optionValueFromLabel('Yes', 0, ['yes', 'yes-2'])).toBe('yes-3')
  })

  it('uses option-<position> when nothing is left of the label', () => {
    expect(optionValueFromLabel('', 4, [])).toBe('option-5')
    expect(optionValueFromLabel('---', 0, ['option-1'])).toBe('option-1-2')
  })
})
