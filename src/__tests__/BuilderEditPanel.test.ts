import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { h, defineComponent } from 'vue'
import BuilderEditPanel from '../components/BuilderEditPanel.vue'
import { provideBuilderRegistry } from '../state/builderRegistry'
import { provideBuilderI18n } from '../state/builderI18n'
import { provideBuilderOptions } from '../state/builderOptions'
import { FieldType } from '../types/field-types'
import type { FormDataField } from '../types/form-data'
import type { BuilderOptions } from '../types/builder-options'

const fullRegistry = {
  getDefaultAttrs: (type: string) => {
    const map: Record<string, string[]> = {
      [FieldType.Text]: ['required', 'label', 'description', 'placeholder', 'name', 'className', 'value', 'access', 'subtype', 'maxlength'],
      [FieldType.Select]: ['required', 'label', 'description', 'placeholder', 'name', 'className', 'access', 'multiple', 'values'],
      [FieldType.Button]: ['label', 'subtype', 'style', 'className', 'name', 'value', 'access'],
      [FieldType.CheckboxGroup]: ['required', 'label', 'description', 'name', 'className', 'access', 'toggle', 'inline', 'other', 'values'],
      [FieldType.RadioGroup]: ['required', 'label', 'description', 'name', 'className', 'access', 'inline', 'other', 'values'],
      [FieldType.Autocomplete]: ['required', 'label', 'name', 'access', 'values'],
      [FieldType.Header]: ['label', 'subtype', 'className', 'access'],
    }
    return map[type] ?? ['label']
  },
  getDefinition: () => undefined,
  getAllTypes: () => [] as string[],
  getSubtypes: () => [] as string[],
  isActive: () => false,
  resolveComponent: () => undefined,
}

function createWrapper(
  field: FormDataField,
  disabledAttrs: string[] = [],
  withRegistry = true,
  fieldId = 'internal-1',
): ReturnType<typeof mount> {
  const ParentComponent = defineComponent({
    setup() {
      if (withRegistry) {
        provideBuilderRegistry(fullRegistry)
        provideBuilderI18n({ t: (key: string) => key })
      }
    },
    render() {
      return h(BuilderEditPanel, { field, fieldId, disabledAttrs })
    },
  })

  return mount(ParentComponent, { attachTo: document.body })
}

describe('BuilderEditPanel', () => {
  it('renders edit panel', () => {
    const wrapper = createWrapper({
      type: FieldType.Text,
      label: 'Name',
      name: 'name-field',
      access: false,
    })

    expect(wrapper.find('[data-qa="edit-panel"]').exists()).toBe(true)
  })

  it('renders text attribute inputs', () => {
    const wrapper = createWrapper({
      type: FieldType.Text,
      label: 'Name',
      name: 'name-field',
      description: 'Enter name',
      placeholder: 'Name...',
      className: 'form-control',
      access: false,
    })

    const attrs = wrapper.findAll('[data-qa="edit-attr"]')
    expect(attrs.length).toBeGreaterThan(0)

    const textInputs = wrapper.findAll('[data-qa="attr-text"]')
    expect(textInputs.length).toBeGreaterThan(0)
  })

  it('renders checkbox for boolean attributes', () => {
    const wrapper = createWrapper({
      type: FieldType.Text,
      label: 'Name',
      name: 'name-field',
      required: true,
      access: true,
    })

    const checkboxes = wrapper.findAll('[data-qa="attr-checkbox"]')
    expect(checkboxes.length).toBeGreaterThan(0)
  })

  it('emits update:field when checkbox changed', async () => {
    const wrapper = createWrapper({
      type: FieldType.Text,
      label: 'Name',
      name: 'name-field',
      required: false,
      access: false,
    })

    const panel = wrapper.findComponent(BuilderEditPanel)
    const checkboxes = wrapper.findAll('[data-qa="attr-checkbox"]')
    const checkbox = checkboxes[0]
    if (checkbox) {
      await checkbox.setValue(true)
      expect(panel.emitted('update:field')).toBeTruthy()
    }
  })

  it('emits update:field when text input changed', async () => {
    const wrapper = createWrapper({
      type: FieldType.Text,
      label: 'Name',
      name: 'name-field',
      access: false,
    })

    const panel = wrapper.findComponent(BuilderEditPanel)
    const textInputs = wrapper.findAll('[data-qa="attr-text"]')
    const textInput = textInputs[0]
    if (textInput) {
      await textInput.setValue('New Label')
      expect(panel.emitted('update:field')).toBeTruthy()
    }
  })

  it('renders subtype select when available', () => {
    const wrapper = createWrapper({
      type: FieldType.Text,
      label: 'Name',
      name: 'name-field',
      access: false,
    })

    const selects = wrapper.findAll('[data-qa="attr-select"]')
    expect(selects.length).toBeGreaterThan(0)
  })

  it('renders style buttons for button type', () => {
    const wrapper = createWrapper({
      type: FieldType.Button,
      label: 'Submit',
      name: 'btn',
      style: 'default',
      subtype: 'button',
      access: false,
    })

    expect(wrapper.find('[data-qa="attr-style-buttons"]').exists()).toBe(true)
    const styleBtns = wrapper.findAll('[data-qa="attr-style-buttons"] button')
    expect(styleBtns).toHaveLength(6)
  })

  it('emits update:field when style button clicked', async () => {
    const wrapper = createWrapper({
      type: FieldType.Button,
      label: 'Submit',
      name: 'btn',
      style: 'default',
      subtype: 'button',
      access: false,
    })

    const panel = wrapper.findComponent(BuilderEditPanel)
    const styleBtns = wrapper.findAll('[data-qa="attr-style-buttons"] button')
    const btn = styleBtns[1]
    if (btn) {
      await btn.trigger('click')
      expect(panel.emitted('update:field')).toBeTruthy()
    }
  })

  it('renders options editor for select type', () => {
    const wrapper = createWrapper({
      type: FieldType.Select,
      label: 'Color',
      name: 'color',
      access: false,
      values: [
        { label: 'Red', value: 'red', selected: false },
        { label: 'Blue', value: 'blue', selected: true },
      ],
    })

    expect(wrapper.find('[data-qa="options-editor"]').exists()).toBe(true)
    expect(wrapper.findAll('[data-qa="option-row"]')).toHaveLength(2)
  })

  it('emits update:field when option label changed', async () => {
    const wrapper = createWrapper({
      type: FieldType.Select,
      label: 'Color',
      name: 'color',
      access: false,
      values: [
        { label: 'Red', value: 'red', selected: false },
      ],
    })

    const panel = wrapper.findComponent(BuilderEditPanel)
    const labelInput = wrapper.find('[data-qa="option-label"]')
    await labelInput.setValue('Green')

    expect(panel.emitted('update:field')).toBeTruthy()
  })

  it('emits update:field when option value changed', async () => {
    const wrapper = createWrapper({
      type: FieldType.Select,
      label: 'Color',
      name: 'color',
      access: false,
      values: [
        { label: 'Red', value: 'red', selected: false },
      ],
    })

    const panel = wrapper.findComponent(BuilderEditPanel)
    const valueInput = wrapper.find('[data-qa="option-value"]')
    await valueInput.setValue('green')

    expect(panel.emitted('update:field')).toBeTruthy()
  })

  it('emits update:field when option selected changed', async () => {
    const wrapper = createWrapper({
      type: FieldType.Select,
      label: 'Color',
      name: 'color',
      access: false,
      values: [
        { label: 'Red', value: 'red', selected: false },
      ],
    })

    const panel = wrapper.findComponent(BuilderEditPanel)
    const selectedCheckbox = wrapper.find('[data-qa="option-selected"]')
    await selectedCheckbox.setValue(true)

    expect(panel.emitted('update:field')).toBeTruthy()
  })

  it('adds a new option', async () => {
    const wrapper = createWrapper({
      type: FieldType.Select,
      label: 'Color',
      name: 'color',
      access: false,
      values: [
        { label: 'Red', value: 'red', selected: false },
      ],
    })

    const panel = wrapper.findComponent(BuilderEditPanel)

    await wrapper.find('[data-qa="add-option"]').trigger('click')

    expect(panel.emitted('update:field')).toBeTruthy()
  })

  it('removes an option', async () => {
    const wrapper = createWrapper({
      type: FieldType.Select,
      label: 'Color',
      name: 'color',
      access: false,
      values: [
        { label: 'Red', value: 'red', selected: false },
        { label: 'Blue', value: 'blue', selected: false },
      ],
    })

    const panel = wrapper.findComponent(BuilderEditPanel)

    await wrapper.find('[data-qa="remove-option"]').trigger('click')

    expect(panel.emitted('update:field')).toBeTruthy()
  })

  it('filters out disabled attrs', () => {
    const wrapper = createWrapper({
      type: FieldType.Text,
      label: 'Name',
      name: 'name-field',
      access: false,
    }, ['required', 'access'])

    const attrs = wrapper.findAll('[data-qa="edit-attr"]')
    const attrLabels = attrs.map(a => a.find('[data-qa="attr-label"]').text())
    expect(attrLabels).not.toContain('required')
    expect(attrLabels).not.toContain('access')
  })

  it('renders with no registry', () => {
    const wrapper = createWrapper({
      type: FieldType.Text,
      label: 'Name',
      name: 'name-field',
      access: false,
    }, [], false)

    const attrs = wrapper.findAll('[data-qa="edit-attr"]')
    expect(attrs).toHaveLength(1)
    const firstAttr = attrs[0]
    expect(firstAttr?.find('[data-qa="attr-label"]').text()).toBe('label')
  })

  it('renders checkbox group with toggle and inline', () => {
    const wrapper = createWrapper({
      type: FieldType.CheckboxGroup,
      label: 'Colors',
      name: 'colors',
      access: false,
      toggle: false,
      inline: false,
      values: [],
    })

    const checkboxes = wrapper.findAll('[data-qa="attr-checkbox"]')
    expect(checkboxes.length).toBeGreaterThanOrEqual(2)
  })

  it('emits update:field when subtype select changed', async () => {
    const wrapper = createWrapper({
      type: FieldType.Text,
      label: 'Name',
      name: 'name-field',
      access: false,
    })

    const panel = wrapper.findComponent(BuilderEditPanel)
    const selects = wrapper.findAll('[data-qa="attr-select"]')
    if (selects.length > 0) {
      const select = selects[0]
      if (select) {
        await select.setValue('text')
        expect(panel.emitted('update:field')).toBeTruthy()
      }
    }
  })

  it('emits update:field keyed by the fieldId prop when field has no name', async () => {
    const wrapper = createWrapper({
      type: FieldType.Text,
      label: 'Name',
      access: false,
    }, [], true, 'internal-7')

    const panel = wrapper.findComponent(BuilderEditPanel)
    const textInputs = wrapper.findAll('[data-qa="attr-text"]')
    if (textInputs.length > 0) {
      const input = textInputs[0]
      if (input) {
        await input.setValue('New Value')
        const emitted = panel.emitted('update:field')
        const payload = emitted?.[0]?.[0] as { fieldId: string }
        expect(payload.fieldId).toBe('internal-7')
      }
    }
  })

  it('renders options editor with undefined values and adds option', async () => {
    const wrapper = createWrapper({
      type: FieldType.Select,
      label: 'Color',
      name: 'color',
      access: false,
    })

    const panel = wrapper.findComponent(BuilderEditPanel)
    expect(wrapper.find('[data-qa="options-editor"]').exists()).toBe(true)
    expect(wrapper.findAll('[data-qa="option-row"]')).toHaveLength(0)

    await wrapper.find('[data-qa="add-option"]').trigger('click')
    expect(panel.emitted('update:field')).toBeTruthy()
  })

  it('renders style buttons with undefined style and marks default active', () => {
    const wrapper = createWrapper({
      type: FieldType.Button,
      label: 'Submit',
      name: 'btn',
      subtype: 'button',
      access: false,
    })

    const defaultBtn = wrapper.find('[data-qa="style-btn-default"]')
    expect(defaultBtn.classes()).toContain('active')
  })

  it('covers multi-option update branches', async () => {
    const wrapper = createWrapper({
      type: FieldType.Select,
      label: 'Color',
      name: 'color',
      access: false,
      values: [
        { label: 'Red', value: 'red', selected: false },
        { label: 'Blue', value: 'blue', selected: true },
      ],
    })

    const panel = wrapper.findComponent(BuilderEditPanel)

    // Change label of first option (map covers false branch for second option)
    const labelInputs = wrapper.findAll('[data-qa="option-label"]')
    await labelInputs[0].setValue('Green')
    expect(panel.emitted('update:field')).toBeTruthy()

    // Change value of first option (map covers false branch for second option)
    const valueInputs = wrapper.findAll('[data-qa="option-value"]')
    await valueInputs[0].setValue('green')
    expect(panel.emitted('update:field')).toBeTruthy()

    // Change selected of first option (map covers false branch for second option)
    const selectedRadios = wrapper.findAll('[data-qa="option-selected"]')
    await selectedRadios[1].trigger('click')
    expect(lastValues(wrapper)?.map((o) => o.selected)).toEqual([false, false])
  })

  function lastUpdates(wrapper: ReturnType<typeof mount>): Partial<FormDataField> {
    const emitted = wrapper.findComponent(BuilderEditPanel).emitted('update:field') ?? []
    const payload = emitted[emitted.length - 1]?.[0] as { fieldId: string; updates: Partial<FormDataField> } | undefined
    return payload?.updates ?? {}
  }

  function lastValues(wrapper: ReturnType<typeof mount>): FormDataField['values'] {
    return lastUpdates(wrapper).values
  }

  const threeOptions = (): NonNullable<FormDataField['values']> => [
    { label: 'Option 1', value: 'option-1', selected: true },
    { label: 'Option 2', value: 'option-2', selected: false },
    { label: 'Option 3', value: 'option-3', selected: false },
  ]

  it('emits attribute edits keyed by internal fieldId even when names are duplicated', async () => {
    const wrapper = createWrapper({ type: FieldType.Text, label: 'Dup', name: 'dup', access: false }, [], true, 'internal-42')
    await wrapper.find('[data-qa="attr-text"]').setValue('x')
    const emitted = wrapper.findComponent(BuilderEditPanel).emitted('update:field')
    expect((emitted?.[0]?.[0] as { fieldId: string }).fieldId).toBe('internal-42')
  })

  it('edits a nameless header field through its fieldId', async () => {
    const wrapper = createWrapper({ type: FieldType.Header, subtype: 'h1', label: 'Preset', access: false }, [], true, 'hdr-1')
    await wrapper.find('[data-qa="attr-text"]').setValue('Renamed')
    const emitted = wrapper.findComponent(BuilderEditPanel).emitted('update:field')
    expect(emitted?.[0]?.[0]).toEqual({ fieldId: 'hdr-1', updates: { label: 'Renamed' } })
  })

  it('does not offer an empty Default subtype and never writes subtype ""', async () => {
    const wrapper = createWrapper({ type: FieldType.Text, label: 'Name', name: 'n', access: false })
    const select = wrapper.find('[data-qa="attr-select"]')
    const optionValues = select.findAll('option').map((o) => o.attributes('value'))
    expect(optionValues).not.toContain('')
    expect((select.element as HTMLSelectElement).value).toBe('text')
    await select.setValue('email')
    expect(lastUpdates(wrapper)).toEqual({ subtype: 'email' })
  })

  it('shows the stored subtype as selected', () => {
    const wrapper = createWrapper({ type: FieldType.Header, subtype: 'h3', label: 'H', access: false })
    expect((wrapper.find('[data-qa="attr-select"]').element as HTMLSelectElement).value).toBe('h3')
  })

  it.each([
    { type: FieldType.RadioGroup, multiple: undefined },
    { type: FieldType.Select, multiple: false },
    { type: FieldType.Autocomplete, multiple: undefined },
  ])('keeps a single selected option for single-choice $type', async ({ type, multiple }) => {
    const wrapper = createWrapper({ type, label: 'L', name: 'n', access: false, multiple, values: threeOptions() })
    await wrapper.findAll('[data-qa="option-selected"]')[1]?.setValue(true)
    expect(lastValues(wrapper)?.map((o) => o.selected)).toEqual([false, true, false])
  })

  it('allows several selected options for multiple select and checkbox group', async () => {
    for (const field of [
      { type: FieldType.Select, multiple: true },
      { type: FieldType.CheckboxGroup },
    ]) {
      const wrapper = createWrapper({ ...field, label: 'L', name: 'n', access: false, values: threeOptions() })
      await wrapper.findAll('[data-qa="option-selected"]')[2]?.setValue(true)
      expect(lastValues(wrapper)?.map((o) => o.selected)).toEqual([true, false, true])
    }
  })

  const severalSelected = (): NonNullable<FormDataField['values']> => [
    { label: 'Option 1', value: 'option-1', selected: true },
    { label: 'Option 2', value: 'option-2' },
    { label: 'Option 3', value: 'option-3', selected: true },
  ]

  function multipleCheckbox(wrapper: ReturnType<typeof mount>): ReturnType<ReturnType<typeof mount>['find']> {
    return wrapper.find('[data-attr="multiple"] [data-qa="attr-checkbox"]')
  }

  it('switching a select from multiple to single keeps only the last selected option, in the same update', async () => {
    const wrapper = createWrapper({ type: FieldType.Select, label: 'L', name: 'n', access: false, multiple: true, values: severalSelected() })

    await multipleCheckbox(wrapper).setValue(false)

    expect(wrapper.findComponent(BuilderEditPanel).emitted('update:field')).toHaveLength(1)
    expect(lastUpdates(wrapper)).toEqual({
      multiple: false,
      values: [
        { label: 'Option 1', value: 'option-1', selected: false },
        { label: 'Option 2', value: 'option-2' },
        { label: 'Option 3', value: 'option-3', selected: true },
      ],
    })
  })

  it('switching a select from multiple to single leaves the options alone when at most one is selected', async () => {
    const wrapper = createWrapper({ type: FieldType.Select, label: 'L', name: 'n', access: false, multiple: true, values: threeOptions() })

    await multipleCheckbox(wrapper).setValue(false)

    expect(lastUpdates(wrapper)).toEqual({ multiple: false })
  })

  it('switching a select from single to multiple leaves the options alone', async () => {
    const wrapper = createWrapper({ type: FieldType.Select, label: 'L', name: 'n', access: false, multiple: false, values: severalSelected() })

    await multipleCheckbox(wrapper).setValue(true)

    expect(lastUpdates(wrapper)).toEqual({ multiple: true })
  })

  it('does not rewrite loaded single-choice data that has several selected options and shows the last one', () => {
    const wrapper = createWrapper({ type: FieldType.RadioGroup, label: 'L', name: 'n', access: false, values: severalSelected() })

    expect(wrapper.findComponent(BuilderEditPanel).emitted('update:field')).toBeUndefined()
    expect(wrapper.findAll('[data-qa="option-selected"]').map((marker) => (marker.element as HTMLInputElement).checked)).toEqual([false, false, true])
  })

  it('shows the last selected option for a single select loaded with several selected options, like the rendered select', () => {
    const wrapper = createWrapper({ type: FieldType.Select, label: 'L', name: 'n', access: false, values: severalSelected() })

    expect(checkedMarkers(wrapper)).toEqual([false, false, true])
    expect(wrapper.findComponent(BuilderEditPanel).emitted('update:field')).toBeUndefined()
  })

  it('shows the first selected option for an autocomplete loaded with several selected options, like the rendered control', () => {
    const wrapper = createWrapper({ type: FieldType.Autocomplete, label: 'L', name: 'n', access: false, values: severalSelected() })

    expect(checkedMarkers(wrapper)).toEqual([true, false, false])
    expect(wrapper.findComponent(BuilderEditPanel).emitted('update:field')).toBeUndefined()
  })

  it('shows the first option stored with a truthy flag for an autocomplete', () => {
    const wrapper = createWrapper({ type: FieldType.Autocomplete, label: 'L', name: 'n', access: false, values: storedTruthyFlags() })

    expect(checkedMarkers(wrapper)).toEqual([true, false, false])
  })

  it('clearing the shown radio of an autocomplete loaded with several selected options leaves none selected', async () => {
    const wrapper = createWrapper({ type: FieldType.Autocomplete, label: 'L', name: 'n', access: false, values: severalSelected() })

    await wrapper.findAll('[data-qa="option-selected"]')[0]?.trigger('click')

    expect(wrapper.findComponent(BuilderEditPanel).emitted('update:field')).toHaveLength(1)
    expect(lastValues(wrapper)).toEqual([
      { label: 'Option 1', value: 'option-1', selected: false },
      { label: 'Option 2', value: 'option-2' },
      { label: 'Option 3', value: 'option-3', selected: false },
    ])
  })

  it('picking the stored but not shown option of such an autocomplete selects only it, with a single update', async () => {
    const wrapper = createWrapper({ type: FieldType.Autocomplete, label: 'L', name: 'n', access: false, values: severalSelected() })

    await wrapper.findAll('[data-qa="option-selected"]')[2]?.trigger('click')

    expect(wrapper.findComponent(BuilderEditPanel).emitted('update:field')).toHaveLength(1)
    expect(lastValues(wrapper)).toEqual([
      { label: 'Option 1', value: 'option-1', selected: false },
      { label: 'Option 2', value: 'option-2' },
      { label: 'Option 3', value: 'option-3', selected: true },
    ])
  })

  it('clearing the shown radio in loaded single-choice data with several selected leaves none selected', async () => {
    const wrapper = createWrapper({ type: FieldType.RadioGroup, label: 'L', name: 'n', access: false, values: severalSelected() })

    await wrapper.findAll('[data-qa="option-selected"]')[2]?.trigger('click')

    expect(lastValues(wrapper)).toEqual([
      { label: 'Option 1', value: 'option-1', selected: false },
      { label: 'Option 2', value: 'option-2' },
      { label: 'Option 3', value: 'option-3', selected: false },
    ])
  })

  it('picking a stored but not shown option in loaded single-choice data selects it with a single update', async () => {
    const wrapper = createWrapper({ type: FieldType.RadioGroup, label: 'L', name: 'n', access: false, values: severalSelected() })

    await wrapper.findAll('[data-qa="option-selected"]')[0]?.trigger('click')

    expect(wrapper.findComponent(BuilderEditPanel).emitted('update:field')).toHaveLength(1)
    expect(lastValues(wrapper)?.map((o) => o.selected)).toEqual([true, undefined, false])
  })

  it('picking an option in loaded single-choice data with several selected leaves only that one', async () => {
    const wrapper = createWrapper({ type: FieldType.RadioGroup, label: 'L', name: 'n', access: false, values: severalSelected() })

    await wrapper.findAll('[data-qa="option-selected"]')[1]?.setValue(true)

    expect(lastValues(wrapper)).toEqual([
      { label: 'Option 1', value: 'option-1', selected: false },
      { label: 'Option 2', value: 'option-2', selected: true },
      { label: 'Option 3', value: 'option-3', selected: false },
    ])
  })

  const storedTruthyFlags = (): NonNullable<FormDataField['values']> => JSON.parse(
    '[{"label":"Option 1","value":"option-1","selected":1},{"label":"Option 2","value":"option-2"},{"label":"Option 3","value":"option-3","selected":"true"}]',
  ) as NonNullable<FormDataField['values']>

  const storedWithFlag = (flag: string): NonNullable<FormDataField['values']> => JSON.parse(
    `[{"label":"Option 1","value":"option-1"},{"label":"Option 2","value":"option-2","selected":${flag}},{"label":"Option 3","value":"option-3"}]`,
  ) as NonNullable<FormDataField['values']>

  function checkedMarkers(wrapper: ReturnType<typeof mount>): boolean[] {
    return wrapper.findAll('[data-qa="option-selected"]').map((marker) => (marker.element as HTMLInputElement).checked)
  }

  it('shows options of a multi-choice field stored with selected: 1 or "true" as selected, without rewriting them', () => {
    const wrapper = createWrapper({ type: FieldType.CheckboxGroup, label: 'L', name: 'n', access: false, values: storedTruthyFlags() })

    expect(checkedMarkers(wrapper)).toEqual([true, false, true])
    expect(wrapper.findComponent(BuilderEditPanel).emitted('update:field')).toBeUndefined()
  })

  it.each(['1', '"true"'])('shows the option of a single-choice field stored with selected: %s as selected, without rewriting it', (flag) => {
    const wrapper = createWrapper({ type: FieldType.RadioGroup, label: 'L', name: 'n', access: false, values: storedWithFlag(flag) })

    expect(checkedMarkers(wrapper)).toEqual([false, true, false])
    expect(wrapper.findComponent(BuilderEditPanel).emitted('update:field')).toBeUndefined()
  })

  it.each(['1', '"true"'])('clears the shown radio of an option stored with selected: %s when it is clicked', async (flag) => {
    const wrapper = createWrapper({ type: FieldType.RadioGroup, label: 'L', name: 'n', access: false, values: storedWithFlag(flag) })

    await wrapper.findAll('[data-qa="option-selected"]')[1]?.trigger('click')

    expect(JSON.stringify(lastValues(wrapper))).toBe('[{"label":"Option 1","value":"option-1"},{"label":"Option 2","value":"option-2","selected":false},{"label":"Option 3","value":"option-3"}]')
  })

  it('keeps selected: 1 and "true" as stored when another attribute of an option is edited', async () => {
    const wrapper = createWrapper({ type: FieldType.CheckboxGroup, label: 'L', name: 'n', access: false, values: storedTruthyFlags() })

    await wrapper.findAll('[data-qa="option-label"]')[1]?.setValue('Changed')

    expect(JSON.stringify(lastValues(wrapper))).toBe('[{"label":"Option 1","value":"option-1","selected":1},{"label":"Changed","value":"option-2"},{"label":"Option 3","value":"option-3","selected":"true"}]')
  })

  it('switching a select from multiple to single keeps the last option stored with a truthy flag, as stored', async () => {
    const wrapper = createWrapper({ type: FieldType.Select, label: 'L', name: 'n', access: false, multiple: true, values: storedTruthyFlags() })

    await multipleCheckbox(wrapper).setValue(false)

    expect(JSON.stringify(lastUpdates(wrapper))).toBe('{"multiple":false,"values":[{"label":"Option 1","value":"option-1","selected":false},{"label":"Option 2","value":"option-2"},{"label":"Option 3","value":"option-3","selected":"true"}]}')
  })

  it('clicking the selected radio of a single-choice field again leaves none selected', async () => {
    const wrapper = createWrapper({ type: FieldType.RadioGroup, label: 'L', name: 'n', access: false, values: threeOptions() })
    await wrapper.findAll('[data-qa="option-selected"]')[0]?.trigger('click')
    expect(lastValues(wrapper)?.map((o) => o.selected)).toEqual([false, false, false])
  })

  it('Space on the selected radio of a single-choice field leaves none selected', async () => {
    const wrapper = createWrapper({ type: FieldType.RadioGroup, label: 'L', name: 'n', access: false, values: threeOptions() })
    const selectedRadio = wrapper.findAll('[data-qa="option-selected"]')[0]?.element as HTMLInputElement
    const keydown = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })
    const keyup = new KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true })

    selectedRadio.dispatchEvent(keydown)
    selectedRadio.dispatchEvent(keyup)
    await wrapper.vm.$nextTick()

    expect(lastValues(wrapper)?.map((o) => o.selected)).toEqual([false, false, false])
    expect(wrapper.findComponent(BuilderEditPanel).emitted('update:field')).toHaveLength(1)
    expect(keydown.defaultPrevented).toBe(true)
    expect(keyup.defaultPrevented).toBe(true)
  })

  it('Space on an unselected radio is left to the browser, which selects it', () => {
    const wrapper = createWrapper({ type: FieldType.RadioGroup, label: 'L', name: 'n', access: false, values: threeOptions() })
    const unselectedRadio = wrapper.findAll('[data-qa="option-selected"]')[1]?.element as HTMLInputElement
    const keydown = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })
    const keyup = new KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true })

    unselectedRadio.dispatchEvent(keydown)
    unselectedRadio.dispatchEvent(keyup)

    expect(wrapper.findComponent(BuilderEditPanel).emitted('update:field')).toBeUndefined()
    expect(keydown.defaultPrevented).toBe(false)
    expect(keyup.defaultPrevented).toBe(false)
  })

  it('Space on a selected checkbox of a multi-choice field is left to the browser', () => {
    const wrapper = createWrapper({ type: FieldType.CheckboxGroup, label: 'L', name: 'n', access: false, values: threeOptions() })
    const selectedCheckbox = wrapper.findAll('[data-qa="option-selected"]')[0]?.element as HTMLInputElement
    const keydown = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })

    selectedCheckbox.dispatchEvent(keydown)

    expect(wrapper.findComponent(BuilderEditPanel).emitted('update:field')).toBeUndefined()
    expect(keydown.defaultPrevented).toBe(false)
  })

  it('only the Space release that follows a cleared radio is swallowed', async () => {
    const wrapper = createWrapper({ type: FieldType.RadioGroup, label: 'L', name: 'n', access: false, values: threeOptions() })
    const selectedRadio = wrapper.findAll('[data-qa="option-selected"]')[0]?.element as HTMLInputElement
    selectedRadio.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }))
    selectedRadio.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true }))
    await wrapper.vm.$nextTick()
    const nextKeyup = new KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true })

    selectedRadio.dispatchEvent(nextKeyup)

    expect(nextKeyup.defaultPrevented).toBe(false)
  })

  it('a Space release after focus left the cleared radio is not swallowed', async () => {
    const wrapper = createWrapper({ type: FieldType.RadioGroup, label: 'L', name: 'n', access: false, values: threeOptions() })
    const [selectedRadio, otherRadio] = wrapper.findAll('[data-qa="option-selected"]').map((marker) => marker.element as HTMLInputElement)
    selectedRadio?.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }))
    selectedRadio?.dispatchEvent(new FocusEvent('blur'))
    await wrapper.vm.$nextTick()
    const keyupElsewhere = new KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true })

    otherRadio?.dispatchEvent(keyupElsewhere)

    expect(keyupElsewhere.defaultPrevented).toBe(false)
  })

  it('clicking an unselected radio selects it with a single update', async () => {
    const wrapper = createWrapper({ type: FieldType.RadioGroup, label: 'L', name: 'n', access: false, values: threeOptions() })
    await wrapper.findAll('[data-qa="option-selected"]')[1]?.trigger('click')
    expect(wrapper.findComponent(BuilderEditPanel).emitted('update:field')).toHaveLength(1)
    expect(lastValues(wrapper)?.map((o) => o.selected)).toEqual([false, true, false])
  })

  it.each([
    { type: FieldType.RadioGroup, multiple: undefined },
    { type: FieldType.Select, multiple: false },
    { type: FieldType.Autocomplete, multiple: undefined },
  ])('marks the selected option of single-choice $type with radios sharing one name', ({ type, multiple }) => {
    const wrapper = createWrapper({ type, label: 'L', name: 'n', access: false, multiple, values: threeOptions() })
    const markers = wrapper.findAll('[data-qa="option-selected"]')
    expect(markers.map((marker) => marker.attributes('type'))).toEqual(['radio', 'radio', 'radio'])
    const names = new Set(markers.map((marker) => marker.attributes('name')))
    expect(names.size).toBe(1)
    expect([...names][0]).toBeTruthy()
    expect(markers.map((marker) => (marker.element as HTMLInputElement).checked)).toEqual([true, false, false])
    expect(markers.map((marker) => marker.attributes('aria-label'))).toEqual(['selected', 'selected', 'selected'])
  })

  it.each([
    { type: FieldType.Select, multiple: true },
    { type: FieldType.CheckboxGroup, multiple: undefined },
  ])('marks selected options of multi-choice $type with unnamed checkboxes', ({ type, multiple }) => {
    const wrapper = createWrapper({ type, label: 'L', name: 'n', access: false, multiple, values: threeOptions() })
    const markers = wrapper.findAll('[data-qa="option-selected"]')
    expect(markers.map((marker) => marker.attributes('type'))).toEqual(['checkbox', 'checkbox', 'checkbox'])
    expect(markers.map((marker) => marker.attributes('name'))).toEqual([undefined, undefined, undefined])
  })

  it('gives the radios of two fields different names so they do not share one radio group', () => {
    const field = (label: string): FormDataField =>
      ({ type: FieldType.RadioGroup, label, name: 'same-name', access: false, values: threeOptions() })
    const TwoPanels = defineComponent({
      setup() {
        provideBuilderRegistry(fullRegistry)
      },
      render() {
        return [
          h(BuilderEditPanel, { field: field('First'), fieldId: 'a', disabledAttrs: [] }),
          h(BuilderEditPanel, { field: field('Second'), fieldId: 'b', disabledAttrs: [] }),
        ]
      },
    })
    const names = new Set(mount(TwoPanels).findAll('[data-qa="option-selected"]').map((marker) => marker.attributes('name')))
    expect(names.size).toBe(2)
  })

  it('gives the label and value inputs of every option an accessible name', () => {
    const wrapper = createWrapper({ type: FieldType.Select, label: 'L', name: 'n', access: false, values: threeOptions() })

    expect(wrapper.findAll('[data-qa="option-label"]').map((input) => input.attributes('aria-label'))).toEqual(['label', 'label', 'label'])
    expect(wrapper.findAll('[data-qa="option-value"]').map((input) => input.attributes('aria-label'))).toEqual(['value', 'value', 'value'])
  })

  it('labels the options editor and the style buttons as groups named by their attribute label', () => {
    const options = createWrapper({ type: FieldType.RadioGroup, label: 'L', name: 'n', access: false, values: threeOptions() })
    const editor = options.find('[data-qa="options-editor"]')
    expect(editor.attributes('role')).toBe('group')
    expect(options.find(`[id="${editor.attributes('aria-labelledby') ?? ''}"]`).text()).toBe('values')

    const button = createWrapper({ type: FieldType.Button, label: 'B', name: 'b', access: false })
    const styles = button.find('[data-qa="attr-style-buttons"]')
    expect(styles.attributes('role')).toBe('group')
    expect(button.find(`[id="${styles.attributes('aria-labelledby') ?? ''}"]`).text()).toBe('style')
  })

  it('stores the same option shape after marking a radio as it did with a checkbox', async () => {
    const wrapper = createWrapper({ type: FieldType.RadioGroup, label: 'L', name: 'n', access: false, values: threeOptions() })
    await wrapper.findAll('[data-qa="option-selected"]')[2]?.setValue(true)
    expect(lastValues(wrapper)).toEqual([
      { label: 'Option 1', value: 'option-1', selected: false },
      { label: 'Option 2', value: 'option-2', selected: false },
      { label: 'Option 3', value: 'option-3', selected: true },
    ])
  })

  it('gives a new option a unique value after an option was removed', async () => {
    const wrapper = createWrapper({
      type: FieldType.Select,
      label: 'L',
      name: 'n',
      access: false,
      values: [
        { label: 'Option 2', value: 'option-2', selected: false },
        { label: 'Option 3', value: 'option-3', selected: false },
      ],
    })
    await wrapper.find('[data-qa="add-option"]').trigger('click')
    const values = lastValues(wrapper)?.map((o) => o.value)
    expect(values).toEqual(['option-2', 'option-3', 'option-4'])
    expect(lastValues(wrapper)?.[2]).toEqual({ label: 'Option 4', value: 'option-4', selected: false })
  })

  it('moves an option up and down', async () => {
    const wrapper = createWrapper({ type: FieldType.Select, label: 'L', name: 'n', access: false, values: threeOptions() })
    await wrapper.findAll('[data-qa="move-option-up"]')[1]?.trigger('click')
    expect(lastValues(wrapper)?.map((o) => o.value)).toEqual(['option-2', 'option-1', 'option-3'])
    await wrapper.findAll('[data-qa="move-option-down"]')[1]?.trigger('click')
    expect(lastValues(wrapper)?.map((o) => o.value)).toEqual(['option-1', 'option-3', 'option-2'])
  })

  it('disables moving the first option up and the last option down', () => {
    const wrapper = createWrapper({ type: FieldType.Select, label: 'L', name: 'n', access: false, values: threeOptions() })
    expect(wrapper.findAll('[data-qa="move-option-up"]')[0]?.attributes('disabled')).toBeDefined()
    expect(wrapper.findAll('[data-qa="move-option-down"]')[2]?.attributes('disabled')).toBeDefined()
    expect(wrapper.findAll('[data-qa="move-option-up"]')[1]?.attributes('disabled')).toBeUndefined()
  })

  it('every attr label for= points to an existing element and ids are unique per panel', () => {
    const wrapper = mount(defineComponent({
      setup() {
        provideBuilderRegistry(fullRegistry)
        provideBuilderI18n({ t: (key: string) => key })
      },
      render() {
        return [
          h(BuilderEditPanel, { field: { type: FieldType.Button, label: 'B', name: 'b', access: false }, fieldId: 'a', disabledAttrs: [] }),
          h(BuilderEditPanel, { field: { type: FieldType.Select, label: 'S', name: 's', access: false, values: threeOptions() }, fieldId: 'b', disabledAttrs: [] }),
          h(BuilderEditPanel, { field: { type: FieldType.Select, label: 'S', name: 's', access: false, values: threeOptions() }, fieldId: 'c', disabledAttrs: [] }),
        ]
      },
    }), { attachTo: document.body })
    const labels = wrapper.findAll('label[for]')
    expect(labels.length).toBeGreaterThan(0)
    for (const label of labels) {
      expect(document.getElementById(label.attributes('for') ?? '')).not.toBeNull()
    }
    const ids = wrapper.findAll('[id]').map((el) => el.attributes('id'))
    expect(new Set(ids).size).toBe(ids.length)
    wrapper.unmount()
  })

  it('uses button styles from builder options', () => {
    const wrapper = mount(defineComponent({
      setup() {
        provideBuilderRegistry(fullRegistry)
        provideBuilderOptions({ buttonStyles: ['primary', 'link'] } as BuilderOptions)
      },
      render() {
        return h(BuilderEditPanel, { field: { type: FieldType.Button, label: 'B', name: 'b', access: false }, fieldId: 'a', disabledAttrs: [] })
      },
    }))
    expect(wrapper.find('[data-qa="style-btn-link"]').exists()).toBe(true)
    expect(wrapper.find('[data-qa="style-btn-default"]').exists()).toBe(false)
    expect(wrapper.find('[data-qa="style-btn-primary"]').classes()).toContain('active')
  })

  it('renders an empty subtype select for a custom type string', () => {
    const wrapper = mount(defineComponent({
      setup() {
        provideBuilderRegistry({ ...fullRegistry, getDefaultAttrs: () => ['subtype'] })
      },
      render() {
        return h(BuilderEditPanel, { field: { type: 'signature', label: 'Sign', name: 's' }, fieldId: 'a', disabledAttrs: [] })
      },
    }))
    const select = wrapper.find('[data-qa="attr-select"]')
    expect(select.exists()).toBe(true)
    expect(select.findAll('option')).toHaveLength(0)
  })

  it('renders an empty subtype select for a type without subtypes', () => {
    const wrapper = mount(defineComponent({
      setup() {
        provideBuilderRegistry({ ...fullRegistry, getDefaultAttrs: () => ['subtype'] })
      },
      render() {
        return h(BuilderEditPanel, { field: { type: FieldType.CheckboxGroup, label: 'C', name: 'c', access: false }, fieldId: 'a', disabledAttrs: [] })
      },
    }))
    const select = wrapper.find('[data-qa="attr-select"]')
    expect(select.findAll('option')).toHaveLength(0)
    expect((select.element as HTMLSelectElement).value).toBe('')
  })
})
