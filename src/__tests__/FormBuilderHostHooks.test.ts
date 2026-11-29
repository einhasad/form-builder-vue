import { describe, it, expect, vi, afterEach } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import FormBuilder from '../components/FormBuilder.vue'
import { FieldType } from '../types/field-types'
import type { FormDataField } from '../types/form-data'
import type { BuilderOptions } from '../types/builder-options'
import type { ConfirmRequest } from '../types/common'

const twoFields = (): FormDataField[] => [
  { type: FieldType.Text, label: 'A', name: 'a' },
  { type: FieldType.Text, label: 'B', name: 'b' },
]

function mountBuilder(options: Partial<BuilderOptions>, modelValue: FormDataField[] = twoFields()): ReturnType<typeof mount> {
  return mount(FormBuilder, { props: { modelValue, options } }) as ReturnType<typeof mount>
}

function deferredAnswer(): { confirm: (request: ConfirmRequest) => Promise<boolean>; requests: ConfirmRequest[]; answer: (value: boolean) => void } {
  const requests: ConfirmRequest[] = []
  const resolvers: ((value: boolean) => void)[] = []
  return {
    requests,
    confirm: async (request) => {
      requests.push(request)
      return new Promise<boolean>((resolve) => {
        resolvers.push(resolve)
      })
    },
    answer: (value) => {
      resolvers.shift()?.(value)
    },
  }
}

function fieldCount(wrapper: ReturnType<typeof mount>): number {
  return wrapper.findAll('[data-qa="builder-field"]').length
}

describe('FormBuilder confirm option', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('waits for the host answer before removing a field and never opens window.confirm', async () => {
    const windowConfirm = vi.spyOn(window, 'confirm')
    const host = deferredAnswer()
    const wrapper = mountBuilder({ confirm: host.confirm, fieldRemoveWarn: true })

    await wrapper.find('[data-qa="field-remove-btn"]').trigger('click')
    await flushPromises()

    expect(host.requests).toEqual([{ action: 'remove', field: { type: 'text', label: 'A', name: 'a' } }])
    expect(fieldCount(wrapper)).toBe(2)
    expect(wrapper.emitted('field-removed')).toBeUndefined()

    host.answer(true)
    await flushPromises()

    expect(fieldCount(wrapper)).toBe(1)
    expect(wrapper.emitted('field-removed')).toHaveLength(1)
    expect(windowConfirm).not.toHaveBeenCalled()
  })

  it('keeps the field when the host declines with a plain boolean', async () => {
    const confirm = vi.fn(() => false)
    const wrapper = mountBuilder({ confirm })

    await wrapper.find('[data-qa="field-remove-btn"]').trigger('click')
    await flushPromises()

    expect(confirm).toHaveBeenCalledTimes(1)
    expect(fieldCount(wrapper)).toBe(2)
    expect(wrapper.emitted('field-removed')).toBeUndefined()
  })

  it('removes the field when the host accepts with a plain boolean', async () => {
    const wrapper = mountBuilder({ confirm: () => true })

    await wrapper.find('[data-qa="field-remove-btn"]').trigger('click')
    await flushPromises()

    expect(fieldCount(wrapper)).toBe(1)
  })

  it('asks once while the answer for the same field is pending', async () => {
    const host = deferredAnswer()
    const wrapper = mountBuilder({ confirm: host.confirm })
    const removeButton = wrapper.find('[data-qa="field-remove-btn"]')

    await removeButton.trigger('click')
    await removeButton.trigger('click')
    await flushPromises()
    expect(host.requests).toHaveLength(1)

    host.answer(false)
    await flushPromises()
    await removeButton.trigger('click')
    await flushPromises()
    expect(host.requests).toHaveLength(2)
  })

  it('emits no field-removed when the field is gone before the host answers', async () => {
    const host = deferredAnswer()
    const wrapper = mountBuilder({ confirm: host.confirm })

    await wrapper.find('[data-qa="field-remove-btn"]').trigger('click')
    ;(wrapper.vm as unknown as { clearFields: () => void }).clearFields()
    host.answer(true)
    await flushPromises()

    expect(fieldCount(wrapper)).toBe(0)
    expect(wrapper.emitted('field-removed')).toBeUndefined()
  })

  it('lets the host be asked again after its confirm rejected', async () => {
    const errors: unknown[] = []
    const confirm = vi.fn<(request: ConfirmRequest) => Promise<boolean>>()
      .mockRejectedValueOnce(new Error('dialog failed'))
      .mockResolvedValueOnce(true)
    const wrapper = mount(FormBuilder, {
      props: { modelValue: twoFields(), options: { confirm } },
      global: { config: { errorHandler: (error) => { errors.push(error) } } },
    })

    await wrapper.find('[data-qa="field-remove-btn"]').trigger('click')
    await flushPromises()
    expect(errors).toEqual([new Error('dialog failed')])
    expect(fieldCount(wrapper)).toBe(2)

    await wrapper.find('[data-qa="field-remove-btn"]').trigger('click')
    await flushPromises()
    expect(fieldCount(wrapper)).toBe(1)
  })

  it('waits for the host answer before clearing', async () => {
    const host = deferredAnswer()
    const wrapper = mountBuilder({ confirm: host.confirm })

    await wrapper.find('[data-qa="action-clear"]').trigger('click')
    await wrapper.find('[data-qa="action-clear"]').trigger('click')
    await flushPromises()

    expect(host.requests).toEqual([{ action: 'clear' }])
    expect(fieldCount(wrapper)).toBe(2)
    expect(wrapper.emitted('clear')).toBeUndefined()

    host.answer(true)
    await flushPromises()

    expect(fieldCount(wrapper)).toBe(0)
    expect(wrapper.emitted('clear')).toHaveLength(1)
  })

  it('keeps the fields when the host declines the clear and asks again next time', async () => {
    const confirm = vi.fn(() => false)
    const wrapper = mountBuilder({ confirm })

    await wrapper.find('[data-qa="action-clear"]').trigger('click')
    await flushPromises()
    await wrapper.find('[data-qa="action-clear"]').trigger('click')
    await flushPromises()

    expect(confirm).toHaveBeenCalledTimes(2)
    expect(fieldCount(wrapper)).toBe(2)
    expect(wrapper.emitted('clear')).toBeUndefined()
  })

  it('does not ask before clearing an empty builder', async () => {
    const confirm = vi.fn(() => false)
    const wrapper = mountBuilder({ confirm }, [])

    await wrapper.find('[data-qa="action-clear"]').trigger('click')
    await flushPromises()

    expect(confirm).not.toHaveBeenCalled()
    expect(wrapper.emitted('clear')).toHaveLength(1)
  })

  it('asks through the clear function of the actions slot', async () => {
    const confirm = vi.fn(() => true)
    const wrapper = mount(defineComponent({
      render: () => h(FormBuilder, { modelValue: twoFields(), options: { confirm } }, {
        actions: ({ clear }: { clear: () => Promise<void> }) => h('button', { 'data-qa': 'host-clear', onClick: clear }),
      }),
    }))

    await wrapper.find('[data-qa="host-clear"]').trigger('click')
    await flushPromises()

    expect(confirm).toHaveBeenCalledWith({ action: 'clear' })
    expect(fieldCount(wrapper)).toBe(0)
  })

  it('does not ask for programmatic removeField and clearFields', () => {
    const confirm = vi.fn(() => false)
    const wrapper = mountBuilder({ confirm })
    const api = wrapper.vm as unknown as { removeField: (id: string) => boolean; clearFields: () => void; getFieldIds: () => string[]; getData: () => FormDataField[] }

    api.removeField(api.getFieldIds()[0] ?? '')
    expect(api.getData()).toHaveLength(1)
    api.clearFields()
    expect(api.getData()).toHaveLength(0)
    expect(confirm).not.toHaveBeenCalled()
  })
})

describe('FormBuilder remove and clear without the confirm option', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('removes synchronously inside the click', () => {
    const wrapper = mountBuilder({})

    void wrapper.find('[data-qa="field-remove-btn"]').trigger('click')

    expect(wrapper.emitted('field-removed')).toHaveLength(1)
  })

  it('clears synchronously inside the click and without a prompt', () => {
    const windowConfirm = vi.spyOn(window, 'confirm')
    const wrapper = mountBuilder({ fieldRemoveWarn: true })

    void wrapper.find('[data-qa="action-clear"]').trigger('click')

    expect(wrapper.emitted('clear')).toHaveLength(1)
    expect(windowConfirm).not.toHaveBeenCalled()
  })
})
