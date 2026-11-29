import { describe, it, expect, afterEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import type { Locator, Page } from '@playwright/test'
import FormBuilder from '../components/FormBuilder.vue'
import { FormBuilderLocator } from '../testing'
import { FieldType } from '../types/field-types'
import type { FormDataField } from '../types/form-data'
import type { BuilderOptions } from '../types/builder-options'

interface Box { x: number; y: number; width: number; height: number }

class DomPage {
  readonly mouseLog: string[] = []
  box: Box | null = { x: 10, y: 20, width: 100, height: 30 }
  readonly mouse = {
    down: async (): Promise<void> => {
      this.mouseLog.push('down')
      return Promise.resolve()
    },
    move: async (x: number, y: number): Promise<void> => {
      this.mouseLog.push(`move ${String(x)},${String(y)}`)
      return Promise.resolve()
    },
    up: async (): Promise<void> => {
      this.mouseLog.push('up')
      return Promise.resolve()
    },
  }

  constructor(private readonly root: Element) {}

  locator(selector: string, options: { hasText?: RegExp } = {}): DomLocator {
    return new DomLocator(this, () => [this.root], selector, options.hasText)
  }
}

class DomLocator {
  constructor(
    private readonly owner: DomPage,
    private readonly parents: () => Element[],
    private readonly selector?: string,
    private readonly hasText?: RegExp,
  ) {}

  private matchesIn(parent: Element): Element[] {
    if (this.selector === undefined) {
      return [parent]
    }
    return Array.from(parent.querySelectorAll(this.selector))
      .filter((element) => !this.hasText || this.hasText.test(element.textContent))
  }

  private all(): Element[] {
    return this.parents().flatMap((parent) => this.matchesIn(parent))
  }

  private one(): HTMLElement {
    const [element] = this.all()
    if (!element) {
      throw new Error(`no element for ${String(this.selector)}`)
    }
    return element as HTMLElement
  }

  page(): DomPage {
    return this.owner
  }

  locator(selector: string, options: { hasText?: RegExp } = {}): DomLocator {
    return new DomLocator(this.owner, () => this.all(), selector, options.hasText)
  }

  nth(index: number): DomLocator {
    return new DomLocator(this.owner, () => this.all().slice(index, index + 1))
  }

  first(): DomLocator {
    return this.nth(0)
  }

  async count(): Promise<number> {
    return Promise.resolve(this.all().length)
  }

  async click(): Promise<void> {
    this.one().click()
    await flushPromises()
  }

  async fill(value: string): Promise<void> {
    const input = this.one() as HTMLInputElement
    input.value = value
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await flushPromises()
  }

  async inputValue(): Promise<string> {
    return Promise.resolve((this.one() as HTMLInputElement).value)
  }

  async isChecked(): Promise<boolean> {
    return Promise.resolve((this.one() as HTMLInputElement).checked)
  }

  async setChecked(checked: boolean): Promise<void> {
    if ((this.one() as HTMLInputElement).checked !== checked) {
      await this.click()
    }
  }

  async check(): Promise<void> {
    await this.setChecked(true)
  }

  async selectOption(value: string): Promise<void> {
    const select = this.one() as HTMLSelectElement
    select.value = value
    select.dispatchEvent(new Event('change', { bubbles: true }))
    await flushPromises()
  }

  async getAttribute(name: string): Promise<string | null> {
    return Promise.resolve(this.one().getAttribute(name))
  }

  async waitFor({ state }: { state: 'visible' | 'detached' }): Promise<void> {
    await flushPromises()
    const present = this.all().length > 0
    if (present !== (state === 'visible')) {
      throw new Error(`expected ${String(this.selector)} to be ${state}`)
    }
  }

  async hover(): Promise<void> {
    this.owner.mouseLog.push(`hover ${this.one().getAttribute('data-qa') ?? ''} of ${this.one().closest('[data-field-type]')?.getAttribute('data-field-type') ?? ''}`)
    return Promise.resolve()
  }

  async boundingBox(): Promise<Box | null> {
    return Promise.resolve(this.owner.box)
  }
}

const stored = (): FormDataField[] => [
  { type: FieldType.Text, required: false, label: 'Full name', className: 'form-control', name: 'full-name', access: false, subtype: 'text' },
  { type: FieldType.RadioGroup, required: true, label: 'Works?', description: 'Both sides', name: 'works', access: false, values: [{ label: 'Yes', value: 'yes', selected: true }, { label: 'No', value: 'no', selected: false }] },
]

const presets: BuilderOptions['fields'] = [
  { type: FieldType.RadioGroup, label: 'Yes/No', values: [{ label: 'Yes', value: 'yes', selected: true }, { label: 'No', value: 'no', selected: false }] },
  { type: FieldType.CheckboxGroup, label: 'Yes/No/Maybe' },
]

let mounted: ReturnType<typeof mount> | undefined

function setup(options: Partial<BuilderOptions> = {}): { builder: FormBuilderLocator; page: DomPage; data: () => FormDataField[] } {
  mounted = mount(FormBuilder, { props: { modelValue: stored(), options: { fields: presets, ...options } }, attachTo: document.body }) as ReturnType<typeof mount>
  const wrapper = mounted
  const page = new DomPage(document.body)
  return {
    builder: new FormBuilderLocator(page.locator('[data-qa="form-builder"]') as unknown as Locator),
    page,
    data: () => (wrapper.vm as unknown as { getData: () => FormDataField[] }).getData(),
  }
}

async function typeOf(field: Locator): Promise<string | null> {
  return field.getAttribute('data-field-type')
}

describe('FormBuilderLocator', () => {
  afterEach(() => {
    mounted?.unmount()
    mounted = undefined
  })

  it('finds controls, presets and fields by type, name and label', async () => {
    const { builder } = setup()

    expect(await builder.controls.count()).toBe(Object.values(FieldType).length + 2)
    expect(await builder.control('number').count()).toBe(1)
    expect(await builder.preset('Yes/No').count()).toBe(1)
    expect(await builder.fields.count()).toBe(2)
    expect(await typeOf(builder.field('works'))).toBe('radio-group')
    expect(await builder.fieldsOfType('text').count()).toBe(1)
    expect(await typeOf(builder.fieldByLabel('Works?'))).toBe('radio-group')
    expect(await builder.fieldByLabel('Works').count()).toBe(0)
    expect(await builder.fieldByLabel('Full name').count()).toBe(1)
    expect(await builder.saveButton.count()).toBe(1)
    expect(await builder.clearButton.count()).toBe(1)
  })

  it('finds a field whose label has quotes and backslashes', async () => {
    const { builder } = setup()
    const field = builder.field('full-name')
    await builder.openEdit(field)

    await builder.setLabel(field, 'Size 5" \\ 6"')

    expect(await builder.fieldByLabel('Size 5" \\ 6"').getAttribute('data-field-name')).toBe('full-name')
  })

  it('accepts a page as scope', async () => {
    const { page } = setup()
    const builder = new FormBuilderLocator(page as unknown as Page)

    expect(await typeOf(builder.fieldByLabel('Full name'))).toBe('text')
  })

  it('adds a field from a control and from a preset and returns the new field', async () => {
    const { builder, data } = setup()

    expect(await typeOf(await builder.addField('number'))).toBe('number')
    expect(await typeOf(await builder.addPreset('Yes/No'))).toBe('radio-group')

    expect(data().map((field) => field.label)).toEqual(['Full name', 'Works?', 'Number', 'Yes/No'])
  })

  it('opens and closes the edit panel only when needed', async () => {
    const { builder } = setup()
    const field = builder.field('full-name')

    await builder.openEdit(field)
    await builder.openEdit(field)
    expect(await builder.editPanel(field).count()).toBe(1)

    await builder.closeEdit(field)
    await builder.closeEdit(field)
    expect(await builder.editPanel(field).count()).toBe(0)
  })

  it('reads text, select and checkbox attributes', async () => {
    const { builder } = setup()
    const field = builder.field('full-name')
    await builder.openEdit(field)

    expect(await builder.readAttribute(field, 'label')).toBe('Full name')
    expect(await builder.readAttribute(field, 'subtype')).toBe('text')
    expect(await builder.readAttribute(field, 'required')).toBe(false)
  })

  it('sets text, select and checkbox attributes', async () => {
    const { builder, data } = setup()
    const field = builder.field('full-name')
    await builder.openEdit(field)

    await builder.setLabel(field, 'Name')
    await builder.setRequired(field, true)
    await builder.setAttribute(field, 'subtype', 'email')
    await builder.setAttribute(field, 'placeholder', 'you@example.com')

    expect(data()[0]).toMatchObject({ label: 'Name', required: true, subtype: 'email', placeholder: 'you@example.com' })
  })

  it('edits options and marks the correct one', async () => {
    const { builder, data } = setup()
    const field = builder.field('works')
    await builder.openEdit(field)

    expect(await builder.options(field).count()).toBe(2)
    expect(await builder.correctOptionMarkers(field).count()).toBe(2)
    await builder.addOption(field)
    await builder.setOptionLabel(field, 2, 'Maybe')
    await builder.markCorrectOption(field, 2)

    expect(data()[1]?.values).toEqual([
      { label: 'Yes', value: 'yes', selected: false },
      { label: 'No', value: 'no', selected: false },
      { label: 'Maybe', value: 'option-3', selected: true },
    ])
  })

  it('clears the correct option of a single-choice field and leaves an unmarked one alone', async () => {
    const { builder, data } = setup()
    const field = builder.field('works')
    await builder.openEdit(field)

    await builder.clearCorrectOption(field, 1)
    expect(data()[1]?.values?.map((option) => option.selected)).toEqual([true, false])

    await builder.clearCorrectOption(field, 0)
    expect(data()[1]?.values?.map((option) => option.selected)).toEqual([false, false])
  })

  it('clears a correct option of a multi-choice field', async () => {
    const { builder, data } = setup()
    const field = await builder.addPreset('Yes/No/Maybe')
    await builder.openEdit(field)
    await builder.markCorrectOption(field, 0)
    await builder.markCorrectOption(field, 1)

    await builder.clearCorrectOption(field, 0)

    expect(data()[2]?.values?.map((option) => option.selected).slice(0, 2)).toEqual([false, true])
  })

  it('finds a field whose name has a double quote and a backslash', async () => {
    const { builder } = setup()
    const field = builder.field('full-name')
    await builder.openEdit(field)

    await builder.setAttribute(field, 'name', 'size "5\\6"')

    expect(await builder.field('size "5\\6"').getAttribute('data-field-label')).toBe('Full name')
  })

  it('treats a double quote in a type or an attribute name as text, not as selector syntax', async () => {
    const { builder } = setup()
    const field = builder.field('full-name')
    await builder.openEdit(field)

    expect(await builder.control('text"], [data-qa="control-item').count()).toBe(0)
    expect(await builder.fieldsOfType('text"], [data-qa="builder-field').count()).toBe(0)
    expect(await builder.attribute(field, 'label"], [data-qa="edit-attr').count()).toBe(0)
  })

  it('copies a field', async () => {
    const { builder, data } = setup()

    await builder.copy(builder.field('full-name'))

    expect(data().map((field) => field.name)).toEqual(['full-name', 'full-name-copy', 'works'])
  })

  it('removes a field and waits until it is gone', async () => {
    const { builder, data } = setup()

    await builder.remove(builder.field('full-name'))

    expect(data().map((field) => field.name)).toEqual(['works'])
  })

  it('runs the host confirmation step between the click and the wait', async () => {
    let answer: (confirmed: boolean) => void = () => undefined
    const { builder, data } = setup({ confirm: async () => new Promise<boolean>((resolve) => { answer = resolve }) })

    await builder.remove(builder.field('works'), async () => {
      expect(data()).toHaveLength(2)
      answer(true)
      return Promise.resolve()
    })

    expect(data().map((field) => field.name)).toEqual(['full-name'])
  })

  it('clickRemove only clicks, so a pending host confirmation keeps the field', async () => {
    const { builder, data } = setup({ confirm: async () => new Promise<boolean>(() => undefined) })

    await builder.clickRemove(builder.field('works'))

    expect(data()).toHaveLength(2)
  })

  it('drags a field by its header onto the first field', async () => {
    const { builder, page } = setup()

    await builder.dragToTop(builder.field('works'))

    expect(page.mouseLog).toEqual(['hover field-header of radio-group', 'down', 'move 60,40', 'hover builder-field of text', 'up'])
  })

  it('drags with the mouse of the page it was scoped to', async () => {
    const { page } = setup()
    const builder = new FormBuilderLocator(page as unknown as Page)

    await builder.dragToTop(builder.field('works'))

    expect(page.mouseLog).toEqual(['hover field-header of radio-group', 'down', 'move 60,40', 'hover builder-field of text', 'up'])
  })

  it('refuses to drag a field that has no layout box', async () => {
    const { builder, page } = setup()
    page.box = null

    await expect(builder.dragToTop(builder.field('works'))).rejects.toThrow('The field is not laid out, cannot drag it.')
    expect(page.mouseLog).toEqual(['hover field-header of radio-group'])
  })
})
