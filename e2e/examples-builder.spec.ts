import { test, expect } from '@playwright/test'

test.describe('examples · FormBuilder basic', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('#/examples/builder-basic')
  })

  test('route is selected in sidebar', async ({ page }) => {
    await expect(page.locator('[data-qa="sidebar-formbuilder"]')).toHaveClass(/is-active/)
    await expect(page.locator('[data-qa="example-title"]')).toContainText('FormBuilder · basic v-model')
  })

  test('control panel lists every documented field type', async ({ page }) => {
    // From README Field Types list: 14 built-ins
    const controlItems = page.locator('[data-qa="control-item"]')
    await expect(controlItems).toHaveCount(14)
  })

  test('clicking a control adds a field and updates v-model', async ({ page }) => {
    await expect(page.locator('[data-qa="field-count"]')).toHaveText('Fields: 0')
    await expect(page.locator('[data-qa="stage-empty"]')).toBeVisible()

    // Click the text control
    await page.locator('[data-qa="control-item"][data-type="text"]').click()
    await expect(page.locator('[data-qa="field-count"]')).toHaveText('Fields: 1')
    await expect(page.locator('[data-qa="builder-field"]')).toHaveCount(1)

    // JSON preview reflects the new field
    const json = await page.locator('[data-qa="model-json"]').innerText()
    expect(json).toContain('"type": "text"')
    expect(json).toContain('"className": "form-control"')
  })

  test('remove button deletes a field', async ({ page }) => {
    await page.locator('[data-qa="control-item"][data-type="text"]').click()
    await expect(page.locator('[data-qa="builder-field"]')).toHaveCount(1)
    await page.locator('[data-qa="field-remove-btn"]').first().click()
    await expect(page.locator('[data-qa="builder-field"]')).toHaveCount(0)
    await expect(page.locator('[data-qa="field-count"]')).toHaveText('Fields: 0')
  })

  test('edit toggle opens the edit panel', async ({ page }) => {
    await page.locator('[data-qa="control-item"][data-type="text"]').click()
    await page.locator('[data-qa="field-edit-btn"]').first().click()
    await expect(page.locator('[data-qa="field-edit-btn"]').first()).toHaveClass(/field-edit-active/)
  })

  test('fields and edit rows carry their type, name and attribute as data attributes', async ({ page }) => {
    await page.locator('[data-qa="control-item"][data-type="number"]').click()
    const field = page.locator('[data-qa="builder-field"][data-field-type="number"]')
    await expect(field).toHaveCount(1)
    await expect(field).toHaveAttribute('data-field-name', /^number-\d+-0$/)

    await field.locator('[data-qa="field-edit-btn"]').click()
    await field.locator('[data-qa="edit-attr"][data-attr="label"] [data-qa="attr-text"]').fill('Fuel')
    await expect(field.locator('[data-qa="preview-label"]')).toHaveText('Fuel')
    await field.locator('[data-qa="edit-attr"][data-attr="required"] [data-qa="attr-checkbox"]').check()
    await expect(field.locator('[data-qa="preview-required"]')).toBeVisible()
  })

  test('copy action duplicates a field', async ({ page }) => {
    await page.locator('[data-qa="control-item"][data-type="text"]').click()
    await expect(page.locator('[data-qa="builder-field"]')).toHaveCount(1)
    await page.locator('[data-qa="field-copy-btn"]').first().click()
    await expect(page.locator('[data-qa="builder-field"]')).toHaveCount(2)
  })

  test('single-choice field marks its selected option with radios that can be cleared', async ({ page }) => {
    await page.locator('[data-qa="control-item"][data-type="radio-group"]').click()
    await page.locator('[data-qa="field-edit-btn"]').first().click()
    const markers = page.locator('[data-qa="edit-panel"] [data-qa="option-selected"]')
    await expect(markers).toHaveCount(2)
    await expect(markers.first()).toHaveAttribute('type', 'radio')

    await markers.nth(0).click()
    await expect(markers.nth(0)).toBeChecked()
    await markers.nth(1).click()
    await expect(markers.nth(1)).toBeChecked()
    await expect(markers.nth(0)).not.toBeChecked()
    expect(await page.locator('[data-qa="model-json"]').innerText()).toMatch(/"value": "option-1",\s+"selected": false/)
    expect(await page.locator('[data-qa="model-json"]').innerText()).toMatch(/"value": "option-2",\s+"selected": true/)

    await markers.nth(1).click()
    await expect(markers.nth(1)).not.toBeChecked()
    expect(await page.locator('[data-qa="model-json"]').innerText()).not.toContain('"selected": true')
  })

  test('keyboard: Space on the selected radio clears it, Space on another radio selects it', async ({ page }) => {
    await page.locator('[data-qa="control-item"][data-type="radio-group"]').click()
    await page.locator('[data-qa="field-edit-btn"]').first().click()
    const markers = page.locator('[data-qa="edit-panel"] [data-qa="option-selected"]')
    const modelJson = page.locator('[data-qa="model-json"]')
    await markers.nth(0).click()
    await expect(markers.nth(0)).toBeChecked()

    await markers.nth(0).focus()
    await page.keyboard.press('Space')
    await expect(markers.nth(0)).not.toBeChecked()
    await expect(markers.nth(0)).toBeFocused()
    expect(await modelJson.innerText()).not.toContain('"selected": true')

    await page.keyboard.press('Space')
    await expect(markers.nth(0)).toBeChecked()
    expect(await modelJson.innerText()).toMatch(/"value": "option-1",\s+"selected": true/)

    await page.keyboard.press('Space')
    await expect(markers.nth(0)).not.toBeChecked()
    expect(await modelJson.innerText()).not.toContain('"selected": true')
  })

  test('switching a select from multiple to single keeps one selected option', async ({ page }) => {
    await page.locator('[data-qa="control-item"][data-type="select"]').click()
    await page.locator('[data-qa="field-edit-btn"]').first().click()
    const multiple = page.locator('[data-qa="edit-attr"][data-attr="multiple"] [data-qa="attr-checkbox"]')
    const markers = page.locator('[data-qa="edit-panel"] [data-qa="option-selected"]')
    const modelJson = page.locator('[data-qa="model-json"]')
    await multiple.check()
    await expect(markers.first()).toHaveAttribute('type', 'checkbox')
    await markers.nth(0).check()
    await markers.nth(1).check()
    expect((await modelJson.innerText()).match(/"selected": true/g)).toHaveLength(2)

    await multiple.uncheck()

    await expect(markers.first()).toHaveAttribute('type', 'radio')
    await expect(markers.nth(0)).not.toBeChecked()
    await expect(markers.nth(1)).toBeChecked()
    expect((await modelJson.innerText()).match(/"selected": true/g)).toHaveLength(1)
    expect(await modelJson.innerText()).toMatch(/"value": "option-2",\s+"selected": true/)
  })

  test('multi-choice field keeps checkboxes as selected markers', async ({ page }) => {
    await page.locator('[data-qa="control-item"][data-type="checkbox-group"]').click()
    await page.locator('[data-qa="field-edit-btn"]').first().click()
    const markers = page.locator('[data-qa="edit-panel"] [data-qa="option-selected"]')
    await expect(markers.first()).toHaveAttribute('type', 'checkbox')
    await markers.nth(0).check()
    await markers.nth(1).check()
    await expect(markers.nth(0)).toBeChecked()
    await expect(markers.nth(1)).toBeChecked()
  })

  test('save / clear buttons are visible', async ({ page }) => {
    await expect(page.locator('[data-qa="action-save"]')).toBeVisible()
    await expect(page.locator('[data-qa="action-clear"]')).toBeVisible()
  })

  test('clear removes every field', async ({ page }) => {
    for (const type of ['text', 'number', 'select']) {
      await page.locator(`[data-qa="control-item"][data-type="${type}"]`).click()
    }
    await expect(page.locator('[data-qa="builder-field"]')).toHaveCount(3)
    await page.locator('[data-qa="action-clear"]').click()
    await expect(page.locator('[data-qa="builder-field"]')).toHaveCount(0)
  })
})

test.describe('examples · FormBuilder options', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('#/examples/builder-options')
  })

  test('controlPosition toggles builder layout class', async ({ page }) => {
    const select = page.locator('[data-qa="opt-controlPosition"]')
    await expect(page.locator('[data-qa="builder-wrapper"]')).toHaveAttribute('data-qa-position', 'left')
    await expect(page.locator('.builder-layout')).not.toHaveClass(/control-right/)

    await select.selectOption('right')
    await expect(page.locator('.builder-layout')).toHaveClass(/control-right/)

    await select.selectOption('left')
    await expect(page.locator('.builder-layout')).not.toHaveClass(/control-right/)
  })

  test('showActionButtons hides the save/clear bar', async ({ page }) => {
    await expect(page.locator('[data-qa="builder-actions"]')).toBeVisible()
    await page.locator('[data-qa="opt-showActionButtons"]').uncheck()
    await expect(page.locator('[data-qa="builder-actions"]')).toHaveCount(0)
    await page.locator('[data-qa="opt-showActionButtons"]').check()
    await expect(page.locator('[data-qa="builder-actions"]')).toBeVisible()
  })

  test('disableFields removes types from the control panel', async ({ page }) => {
    // Hidden is hidden by default in this view; unchecking restores it.
    await expect(page.locator('[data-qa="control-item"]')).toHaveCount(13)

    await page.locator('[data-qa="opt-hideButton"]').check()
    await expect(page.locator('[data-qa="control-item"]')).toHaveCount(12)

    await page.locator('[data-qa="opt-hideHidden"]').uncheck()
    await page.locator('[data-qa="opt-hideButton"]').uncheck()
    await expect(page.locator('[data-qa="control-item"]')).toHaveCount(14)
  })

  test('disabledAttrs hides the "label" input in the edit panel', async ({ page }) => {
    await page.locator('[data-qa="control-item"][data-type="text"]').click()
    await page.locator('[data-qa="field-edit-btn"]').first().click()
    const editPanel = page.locator('[data-qa="edit-panel"]')
    await expect(editPanel).toBeVisible()
    await expect(editPanel.locator('[data-qa="edit-attr"][data-attr="label"]')).toHaveCount(1)

    await page.locator('[data-qa="field-edit-btn"]').first().click()
    await page.locator('[data-qa="opt-disableLabel"]').check()
    await page.locator('[data-qa="field-edit-btn"]').first().click()
    await expect(page.locator('[data-qa="edit-panel"]')).toBeVisible()
    await expect(page.locator('[data-qa="edit-panel"] [data-qa="edit-attr"][data-attr="label"]')).toHaveCount(0)
  })
})

test.describe('examples · FormBuilder confirm option', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('#/examples/builder-options')
    await page.locator('[data-qa="opt-confirm"]').check()
    await page.locator('[data-qa="control-item"][data-type="text"]').click()
    await expect(page.locator('[data-qa="builder-field"]')).toHaveCount(1)
  })

  test('remove waits for the host answer', async ({ page }) => {
    await page.locator('[data-qa="field-remove-btn"]').click()
    await expect(page.locator('[data-qa="host-confirm-text"]')).toHaveText('Remove "Text Field"?')
    await expect(page.locator('[data-qa="builder-field"]')).toHaveCount(1)

    await page.locator('[data-qa="host-confirm-no"]').click()
    await expect(page.locator('[data-qa="host-confirm"]')).toHaveCount(0)
    await expect(page.locator('[data-qa="builder-field"]')).toHaveCount(1)

    await page.locator('[data-qa="field-remove-btn"]').click()
    await page.locator('[data-qa="host-confirm-yes"]').click()
    await expect(page.locator('[data-qa="builder-field"]')).toHaveCount(0)
  })

  test('a second remove replaces the open question and only its field is removed', async ({ page }) => {
    await page.locator('[data-qa="control-item"][data-type="number"]').click()
    const fields = page.locator('[data-qa="builder-field"]')
    await expect(fields).toHaveCount(2)

    await fields.nth(0).locator('[data-qa="field-remove-btn"]').click()
    await expect(page.locator('[data-qa="host-confirm-text"]')).toHaveText('Remove "Text Field"?')
    await fields.nth(1).locator('[data-qa="field-remove-btn"]').click()
    await expect(page.locator('[data-qa="host-confirm-text"]')).toHaveText('Remove "Number"?')
    await page.locator('[data-qa="host-confirm-yes"]').click()

    await expect(fields).toHaveCount(1)
    await expect(fields).toHaveAttribute('data-field-type', 'text')
    await expect(page.locator('[data-qa="host-confirm"]')).toHaveCount(0)

    await fields.locator('[data-qa="field-remove-btn"]').click()
    await page.locator('[data-qa="host-confirm-yes"]').click()
    await expect(fields).toHaveCount(0)
  })

  test('removing the same field again while its question is open asks again', async ({ page }) => {
    const removeButton = page.locator('[data-qa="field-remove-btn"]')
    await removeButton.click()
    await removeButton.click()
    await expect(page.locator('[data-qa="host-confirm-text"]')).toHaveText('Remove "Text Field"?')

    await page.locator('[data-qa="host-confirm-no"]').click()
    await expect(page.locator('[data-qa="builder-field"]')).toHaveCount(1)

    await removeButton.click()
    await page.locator('[data-qa="host-confirm-yes"]').click()
    await expect(page.locator('[data-qa="builder-field"]')).toHaveCount(0)
  })

  test('clear waits for the host answer', async ({ page }) => {
    await page.locator('[data-qa="action-clear"]').click()
    await expect(page.locator('[data-qa="host-confirm-text"]')).toHaveText('Clear all fields?')
    await expect(page.locator('[data-qa="builder-field"]')).toHaveCount(1)

    await page.locator('[data-qa="host-confirm-yes"]').click()
    await expect(page.locator('[data-qa="builder-field"]')).toHaveCount(0)
  })
})

test.describe('examples · FormBuilder optionValues option', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('#/examples/builder-options')
    await page.locator('[data-qa="control-item"][data-type="radio-group"]').click()
    await page.locator('[data-qa="field-edit-btn"]').first().click()
  })

  test('edit shows the value input, hidden removes it and keeps the stored value', async ({ page }) => {
    await expect(page.locator('[data-qa="option-value"]')).toHaveCount(2)

    await page.locator('[data-qa="opt-optionValues"]').selectOption('hidden')
    await expect(page.locator('[data-qa="option-value"]')).toHaveCount(0)
    await page.locator('[data-qa="option-label"]').first().fill('Brand new')
    await expect(page.locator('[data-qa="options-model-json"]')).toContainText('"label": "Brand new"')
    await expect(page.locator('[data-qa="options-model-json"]')).toContainText('"value": "option-1"')
  })

  test('fromLabel derives the value from the edited label', async ({ page }) => {
    await page.locator('[data-qa="opt-optionValues"]').selectOption('fromLabel')
    await expect(page.locator('[data-qa="option-value"]')).toHaveCount(0)
    await page.locator('[data-qa="option-label"]').first().fill('A - Like New')
    await expect(page.locator('[data-qa="option-label"]').first()).toHaveValue('A - Like New')
    await expect(page.locator('[data-qa="options-model-json"]')).toContainText('"value": "a-like-new"')
    await expect(page.locator('[data-qa="options-model-json"]')).toContainText('"value": "option-2"')
  })
})

test.describe('examples · FormBuilder notify option', () => {
  test('Clear reports nothing to clear, then success after removing fields', async ({ page }) => {
    await page.goto('#/examples/builder-options')
    await page.locator('[data-qa="opt-notify"]').check()

    await page.locator('[data-qa="action-clear"]').click()
    await expect(page.locator('[data-qa="host-message"]')).toHaveText(['warning: There are no fields to clear'])

    await page.locator('[data-qa="control-item"][data-type="text"]').click()
    await page.locator('[data-qa="action-clear"]').click()
    await expect(page.locator('[data-qa="host-message"]')).toHaveText([
      'warning: There are no fields to clear',
      'success: All fields were removed',
    ])
  })
})

test.describe('examples · FormBuilder events', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('#/examples/builder-events')
  })

  test('loaded fires on mount', async ({ page }) => {
    // The event log should already contain a "loaded" entry once mounted.
    await expect(page.locator('[data-qa="log-loaded"]')).toBeVisible()
  })

  test('field-added, field-updated and update:modelValue fire on add', async ({ page }) => {
    await page.locator('[data-qa="control-item"][data-type="text"]').click()
    await expect(page.locator('[data-qa="log-field-added"]').first()).toBeVisible()
    await expect(page.locator('[data-qa="log-update:modelValue"]').first()).toBeVisible()
  })

  test('field-removed fires on remove', async ({ page }) => {
    await page.locator('[data-qa="control-item"][data-type="text"]').click()
    await page.locator('[data-qa="field-remove-btn"]').first().click()
    await expect(page.locator('[data-qa="log-field-removed"]').first()).toBeVisible()
  })

  test('field-selected fires on edit toggle', async ({ page }) => {
    await page.locator('[data-qa="control-item"][data-type="text"]').click()
    await page.locator('[data-qa="field-edit-btn"]').first().click()
    await expect(page.locator('[data-qa="log-field-selected"]').first()).toBeVisible()
  })

  test('save and clear events fire from action buttons', async ({ page }) => {
    await page.locator('[data-qa="action-save"]').click()
    await expect(page.locator('[data-qa="log-save"]').first()).toBeVisible()
    await page.locator('[data-qa="action-clear"]').click()
    await expect(page.locator('[data-qa="log-clear"]').first()).toBeVisible()
  })

  test('log-clear button resets the log', async ({ page }) => {
    await page.locator('[data-qa="action-save"]').click()
    await expect(page.locator('[data-qa="log-count"]')).not.toHaveText('Entries: 0')
    await page.locator('[data-qa="log-clear"]').click()
    await expect(page.locator('[data-qa="log-count"]')).toHaveText('Entries: 0')
  })
})

test.describe('examples · FormBuilder methods', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('#/examples/builder-methods')
  })

  test('addField() pushes a field to the stage', async ({ page }) => {
    await expect(page.locator('[data-qa="m-count"]')).toHaveText('Fields: 0')
    await page.locator('[data-qa="m-addField"]').click()
    await expect(page.locator('[data-qa="m-count"]')).toHaveText('Fields: 1')
    await expect(page.locator('[data-qa="builder-field"]')).toHaveCount(1)
  })

  test('setData(preset) replaces the field list', async ({ page }) => {
    await page.locator('[data-qa="m-addField"]').click()
    await expect(page.locator('[data-qa="builder-field"]')).toHaveCount(1)
    await page.locator('[data-qa="m-setData"]').click()
    await expect(page.locator('[data-qa="builder-field"]')).toHaveCount(3)
    await expect(page.locator('[data-qa="m-count"]')).toHaveText('Fields: 3')
  })

  test('removeField(first) drops the first entry', async ({ page }) => {
    await page.locator('[data-qa="m-setData"]').click()
    await page.locator('[data-qa="m-removeFirst"]').click()
    await expect(page.locator('[data-qa="builder-field"]')).toHaveCount(2)
  })

  test('clearFields() empties the stage', async ({ page }) => {
    await page.locator('[data-qa="m-setData"]').click()
    await page.locator('[data-qa="m-clearFields"]').click()
    await expect(page.locator('[data-qa="builder-field"]')).toHaveCount(0)
    await expect(page.locator('[data-qa="stage-empty"]')).toBeVisible()
  })

  test('getData({ pick }) returns only the picked attributes', async ({ page }) => {
    await page.locator('[data-qa="m-setData"]').click()
    await page.locator('[data-qa="m-getData-pick"]').click()
    const output = page.locator('[data-qa="saved-output"]')
    await expect(output).toContainText('"name": "name-preset"')
    await expect(output).not.toContainText('className')
    await expect(output).not.toContainText('access')
  })

  test('save() returns the form data JSON', async ({ page }) => {
    await page.locator('[data-qa="m-setData"]').click()
    await page.locator('[data-qa="m-save"]').click()
    await expect(page.locator('[data-qa="saved-output"]')).toContainText('"type": "header"')
    await expect(page.locator('[data-qa="saved-output"]')).toContainText('"label": "Your name"')
  })
})
