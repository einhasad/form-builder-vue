import { test, expect } from '@playwright/test'
import { FormBuilderLocator } from '../src/testing'

test.describe('testing entry · FormBuilderLocator', () => {
  let builder: FormBuilderLocator

  test.beforeEach(async ({ page }) => {
    await page.goto('#/examples/builder-basic')
    builder = new FormBuilderLocator(page.locator('[data-qa="form-builder"]'))
  })

  test('adds fields by type and finds them by type, name and label', async () => {
    const text = await builder.addField('text')
    const radio = await builder.addField('radio-group')

    await expect(builder.fields).toHaveCount(2)
    await expect(builder.controls).toHaveCount(14)
    await expect(text).toHaveAttribute('data-field-type', 'text')
    await expect(builder.fieldsOfType('radio-group')).toHaveCount(1)
    await expect(builder.fieldByLabel('Radio Group')).toHaveCount(1)
    const name = await radio.getAttribute('data-field-name')
    await expect(builder.field(name ?? '')).toHaveCount(1)
  })

  test('opens and closes the edit panel idempotently and reads and sets attributes', async () => {
    const field = await builder.addField('text')

    await builder.openEdit(field)
    await builder.openEdit(field)
    await expect(builder.editPanel(field)).toBeVisible()

    expect(await builder.readAttribute(field, 'label')).toBe('Text Field')
    expect(await builder.readAttribute(field, 'required')).toBe(false)
    expect(await builder.readAttribute(field, 'subtype')).toBe('text')

    await builder.setLabel(field, 'Full name')
    await builder.setRequired(field, true)
    await builder.setAttribute(field, 'subtype', 'email')
    await builder.setAttribute(field, 'placeholder', 'you@example.com')

    await expect(builder.fieldByLabel('Full name')).toHaveCount(1)
    expect(await builder.readAttribute(field, 'required')).toBe(true)
    expect(await builder.readAttribute(field, 'subtype')).toBe('email')
    await expect(builder.attribute(field, 'placeholder').locator('input')).toHaveValue('you@example.com')

    await builder.closeEdit(field)
    await builder.closeEdit(field)
    await expect(builder.editPanel(field)).toHaveCount(0)
  })

  test('edits options and marks the correct one', async ({ page }) => {
    const field = await builder.addField('radio-group')
    await builder.openEdit(field)

    await expect(builder.options(field)).toHaveCount(2)
    const added = await builder.addOption(field)
    await expect(added).toBeVisible()
    await builder.setOptionLabel(field, 2, 'Maybe')
    await builder.markCorrectOption(field, 2)
    await builder.markCorrectOption(field, 1)

    await expect(builder.correctOptionMarkers(field).nth(1)).toBeChecked()
    await expect(builder.correctOptionMarkers(field).nth(2)).not.toBeChecked()
    await expect(page.locator('[data-qa="model-json"]')).toContainText('"label": "Maybe"')
  })

  test('clears the correct option of single-choice and multi-choice fields', async ({ page }) => {
    const modelJson = page.locator('[data-qa="model-json"]')
    const radios = await builder.addField('radio-group')
    await builder.openEdit(radios)
    await builder.markCorrectOption(radios, 1)

    await builder.clearCorrectOption(radios, 0)
    await expect(builder.correctOptionMarkers(radios).nth(1)).toBeChecked()
    await builder.clearCorrectOption(radios, 1)
    await expect(builder.correctOptionMarkers(radios).nth(1)).not.toBeChecked()
    expect(await modelJson.innerText()).not.toContain('"selected": true')

    await builder.closeEdit(radios)
    const checkboxes = await builder.addField('checkbox-group')
    await builder.openEdit(checkboxes)
    await builder.markCorrectOption(checkboxes, 0)
    await builder.clearCorrectOption(checkboxes, 0)
    await expect(builder.correctOptionMarkers(checkboxes).nth(0)).not.toBeChecked()
  })

  test('finds a field whose name has a double quote', async () => {
    const field = await builder.addField('text')
    await builder.openEdit(field)

    await builder.setAttribute(field, 'name', 'size "5"')

    await expect(builder.field('size "5"')).toHaveAttribute('data-field-type', 'text')
    await expect(builder.fieldsOfType('text"], [data-qa="builder-field')).toHaveCount(0)
  })

  test('copies and removes a field', async () => {
    const field = await builder.addField('number')

    await builder.copy(field)
    await expect(builder.fields).toHaveCount(2)

    await builder.remove(builder.fields.last())
    await expect(builder.fields).toHaveCount(1)

    await builder.clickRemove(field)
    await expect(builder.fields).toHaveCount(0)
  })

  test('drags a field to the top', async () => {
    await builder.addField('text')
    await builder.addField('number')
    const last = await builder.addField('date')

    await builder.dragToTop(last)

    await expect(builder.fields.first()).toHaveAttribute('data-field-type', 'date')
    await expect(builder.fields).toHaveCount(3)
  })

  test('default action buttons are reachable', async () => {
    await builder.addField('text')
    await expect(builder.saveButton).toBeVisible()
    await builder.clearButton.click()
    await expect(builder.fields).toHaveCount(0)
  })
})

test.describe('testing entry · presets and host confirm', () => {
  test('adds a field from a preset found by its label', async ({ page }) => {
    await page.goto('#/examples/builder-options')
    const builder = new FormBuilderLocator(page)

    const field = await builder.addPreset('Yes / No')

    await expect(field).toHaveAttribute('data-field-type', 'radio-group')
    await expect(builder.fieldByLabel('Yes / No')).toHaveCount(1)
    await builder.openEdit(field)
    await expect(builder.correctOptionMarkers(field).first()).toBeChecked()
  })


  test('remove runs the host confirmation step before waiting for the field to go', async ({ page }) => {
    await page.goto('#/examples/builder-options')
    await page.locator('[data-qa="opt-confirm"]').check()
    const builder = new FormBuilderLocator(page)
    const field = await builder.addField('text')

    await builder.remove(field, async () => {
      await page.locator('[data-qa="host-confirm-yes"]').click()
    })

    await expect(builder.fields).toHaveCount(0)
  })
})
