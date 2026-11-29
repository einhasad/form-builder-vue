import type { Locator, Page } from '@playwright/test'

function qa(name: string): string {
  return `[data-qa="${name}"]`
}

function qaWith(name: string, attribute: string, value: string): string {
  return `${qa(name)}[${attribute}="${value.replace(/["\\]/g, '\\$&')}"]`
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export class FormBuilderLocator {
  readonly scope: Page | Locator

  constructor(scope: Page | Locator) {
    this.scope = scope
  }

  get controls(): Locator {
    return this.scope.locator(`${qa('control-item')}, ${qa('control-preset-item')}`)
  }

  control(type: string): Locator {
    return this.scope.locator(qaWith('control-item', 'data-type', type))
  }

  preset(label: string): Locator {
    return this.scope.locator(qa('control-preset-item'), { hasText: new RegExp(`^\\s*${escapeRegExp(label)}\\s*$`) })
  }

  get fields(): Locator {
    return this.scope.locator(qa('builder-field'))
  }

  field(name: string): Locator {
    return this.scope.locator(qaWith('builder-field', 'data-field-name', name))
  }

  fieldsOfType(type: string): Locator {
    return this.scope.locator(qaWith('builder-field', 'data-field-type', type))
  }

  fieldByLabel(label: string): Locator {
    return this.scope.locator(qaWith('builder-field', 'data-field-label', label))
  }

  get saveButton(): Locator {
    return this.scope.locator(qa('action-save'))
  }

  get clearButton(): Locator {
    return this.scope.locator(qa('action-clear'))
  }

  async addField(type: string): Promise<Locator> {
    return this.addWith(this.control(type))
  }

  async addPreset(label: string): Promise<Locator> {
    return this.addWith(this.preset(label))
  }

  editPanel(field: Locator): Locator {
    return field.locator(qa('edit-panel'))
  }

  attribute(field: Locator, attr: string): Locator {
    return this.editPanel(field).locator(qaWith('edit-attr', 'data-attr', attr))
  }

  async openEdit(field: Locator): Promise<void> {
    if (!(await this.isEditing(field))) {
      await field.locator(qa('field-edit-btn')).click()
    }
    await this.editPanel(field).waitFor({ state: 'visible' })
  }

  async closeEdit(field: Locator): Promise<void> {
    if (await this.isEditing(field)) {
      await field.locator(qa('field-edit-btn')).click()
    }
    await this.editPanel(field).waitFor({ state: 'detached' })
  }

  async readAttribute(field: Locator, attr: string): Promise<string | boolean> {
    const row = this.attribute(field, attr)
    const checkbox = row.locator(qa('attr-checkbox'))
    if (await checkbox.count() > 0) {
      return checkbox.isChecked()
    }
    return row.locator(`${qa('attr-text')}, ${qa('attr-select')}`).inputValue()
  }

  async setAttribute(field: Locator, attr: string, value: string | boolean): Promise<void> {
    const row = this.attribute(field, attr)
    if (typeof value === 'boolean') {
      await row.locator(qa('attr-checkbox')).setChecked(value)
      return
    }
    const select = row.locator(qa('attr-select'))
    if (await select.count() > 0) {
      await select.selectOption(value)
      return
    }
    await row.locator(qa('attr-text')).fill(value)
  }

  async setLabel(field: Locator, label: string): Promise<void> {
    await this.setAttribute(field, 'label', label)
  }

  async setRequired(field: Locator, required: boolean): Promise<void> {
    await this.setAttribute(field, 'required', required)
  }

  options(field: Locator): Locator {
    return this.editPanel(field).locator(qa('option-row'))
  }

  correctOptionMarkers(field: Locator): Locator {
    return this.options(field).locator(qa('option-selected'))
  }

  async addOption(field: Locator): Promise<Locator> {
    const before = await this.options(field).count()
    await this.editPanel(field).locator(qa('add-option')).click()
    const added = this.options(field).nth(before)
    await added.waitFor({ state: 'visible' })
    return added
  }

  async setOptionLabel(field: Locator, index: number, label: string): Promise<void> {
    await this.options(field).nth(index).locator(qa('option-label')).fill(label)
  }

  async markCorrectOption(field: Locator, index: number): Promise<void> {
    await this.correctOptionMarkers(field).nth(index).check()
  }

  async clearCorrectOption(field: Locator, index: number): Promise<void> {
    const marker = this.correctOptionMarkers(field).nth(index)
    if (await marker.isChecked()) {
      await marker.click()
    }
  }

  async copy(field: Locator): Promise<void> {
    const before = await this.fields.count()
    await field.locator(qa('field-copy-btn')).click()
    await this.fields.nth(before).waitFor({ state: 'visible' })
  }

  async clickRemove(field: Locator): Promise<void> {
    await field.locator(qa('field-remove-btn')).click()
  }

  async remove(field: Locator, confirm?: () => Promise<void>): Promise<void> {
    const before = await this.fields.count()
    await this.clickRemove(field)
    await confirm?.()
    await this.fields.nth(before - 1).waitFor({ state: 'detached' })
  }

  async dragToTop(field: Locator): Promise<void> {
    const handle = field.locator(qa('field-header'))
    await handle.hover()
    const box = await handle.boundingBox()
    if (!box) {
      throw new Error('The field is not laid out, cannot drag it.')
    }
    const { mouse } = this.page
    await mouse.down()
    await mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 5)
    await this.fields.first().hover()
    await mouse.up()
  }

  private get page(): Page {
    return 'page' in this.scope ? this.scope.page() : this.scope
  }

  private async isEditing(field: Locator): Promise<boolean> {
    return await field.locator(qa('field-edit-btn')).getAttribute('aria-pressed') === 'true'
  }

  private async addWith(control: Locator): Promise<Locator> {
    const before = await this.fields.count()
    await control.click()
    const added = this.fields.nth(before)
    await added.waitFor({ state: 'visible' })
    return added
  }
}
