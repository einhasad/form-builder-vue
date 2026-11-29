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

  it('asks again while the answer for the same field is pending and ignores the superseded answer', async () => {
    const host = deferredAnswer()
    const wrapper = mountBuilder({ confirm: host.confirm })
    const removeButton = wrapper.find('[data-qa="field-remove-btn"]')

    await removeButton.trigger('click')
    await removeButton.trigger('click')
    await flushPromises()
    expect(host.requests).toHaveLength(2)

    host.answer(true)
    await flushPromises()
    expect(fieldCount(wrapper)).toBe(2)

    host.answer(true)
    await flushPromises()
    expect(fieldCount(wrapper)).toBe(1)
    expect(wrapper.emitted('field-removed')).toHaveLength(1)
  })

  it('ignores a superseded answer that arrives after the newer question was declined', async () => {
    const answers: ((confirmed: boolean) => void)[] = []
    const wrapper = mountBuilder({ confirm: async () => new Promise<boolean>((resolve) => { answers.push(resolve) }) })
    const removeButton = wrapper.find('[data-qa="field-remove-btn"]')
    await removeButton.trigger('click')
    await removeButton.trigger('click')

    answers[1]?.(false)
    await flushPromises()
    answers[0]?.(true)
    await flushPromises()

    expect(fieldCount(wrapper)).toBe(2)
    expect(wrapper.emitted('field-removed')).toBeUndefined()
  })

  it('keeps the remove button working for a host whose promise never settles on cancel', async () => {
    const confirm = vi.fn<(request: ConfirmRequest) => Promise<boolean>>()
      .mockReturnValueOnce(new Promise<boolean>(() => undefined))
      .mockResolvedValueOnce(true)
    const wrapper = mountBuilder({ confirm })
    const removeButton = wrapper.find('[data-qa="field-remove-btn"]')

    await removeButton.trigger('click')
    await flushPromises()
    await removeButton.trigger('click')
    await flushPromises()

    expect(confirm).toHaveBeenCalledTimes(2)
    expect(fieldCount(wrapper)).toBe(1)
  })

  it('answers questions about different fields independently', async () => {
    const host = deferredAnswer()
    const wrapper = mountBuilder({ confirm: host.confirm })
    const removeButtons = wrapper.findAll('[data-qa="field-remove-btn"]')
    await removeButtons[0]?.trigger('click')
    await removeButtons[1]?.trigger('click')

    host.answer(false)
    host.answer(true)
    await flushPromises()

    expect(wrapper.findAll('[data-qa="builder-field"]').map((field) => field.attributes('data-field-name'))).toEqual(['a'])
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
    await flushPromises()

    expect(host.requests).toEqual([{ action: 'clear' }])
    expect(fieldCount(wrapper)).toBe(2)
    expect(wrapper.emitted('clear')).toBeUndefined()

    host.answer(true)
    await flushPromises()

    expect(fieldCount(wrapper)).toBe(0)
    expect(wrapper.emitted('clear')).toHaveLength(1)
  })

  it('asks again when Clear is used while its question is pending and clears once, on the latest answer', async () => {
    const host = deferredAnswer()
    const wrapper = mountBuilder({ confirm: host.confirm })

    await wrapper.find('[data-qa="action-clear"]').trigger('click')
    await wrapper.find('[data-qa="action-clear"]').trigger('click')
    await flushPromises()
    expect(host.requests).toEqual([{ action: 'clear' }, { action: 'clear' }])

    host.answer(true)
    await flushPromises()
    expect(fieldCount(wrapper)).toBe(2)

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

  it('ignores a Clear answer that arrives after the builder was unmounted', async () => {
    const host = deferredAnswer()
    const notify = { success: vi.fn(), warning: vi.fn() }
    const wrapper = mountBuilder({ confirm: host.confirm, notify })
    const api = wrapper.vm as unknown as { getData: () => FormDataField[] }
    await wrapper.find('[data-qa="action-clear"]').trigger('click')

    wrapper.unmount()
    host.answer(true)
    await flushPromises()

    expect(notify.success).not.toHaveBeenCalled()
    expect(notify.warning).not.toHaveBeenCalled()
    expect(api.getData()).toEqual(twoFields())
  })

  it('ignores a remove answer that arrives after the builder was unmounted', async () => {
    const host = deferredAnswer()
    const wrapper = mountBuilder({ confirm: host.confirm })
    const api = wrapper.vm as unknown as { getData: () => FormDataField[] }
    await wrapper.find('[data-qa="field-remove-btn"]').trigger('click')

    wrapper.unmount()
    host.answer(true)
    await flushPromises()

    expect(api.getData()).toEqual(twoFields())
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

describe('FormBuilder notify option', () => {
  function notifySpies(): { error: ReturnType<typeof vi.fn>; success: ReturnType<typeof vi.fn>; warning: ReturnType<typeof vi.fn> } {
    return { error: vi.fn(), success: vi.fn(), warning: vi.fn() }
  }

  it('warns that there is nothing to clear on an empty stage and still emits clear', async () => {
    const notify = notifySpies()
    const wrapper = mountBuilder({ notify }, [])

    await wrapper.find('[data-qa="action-clear"]').trigger('click')

    expect(notify.warning.mock.calls).toEqual([['There are no fields to clear']])
    expect(notify.success).not.toHaveBeenCalled()
    expect(notify.error).not.toHaveBeenCalled()
    expect(wrapper.emitted('clear')).toHaveLength(1)
  })

  it('reports success after Clear removed the fields', async () => {
    const notify = notifySpies()
    const wrapper = mountBuilder({ notify })

    await wrapper.find('[data-qa="action-clear"]').trigger('click')

    expect(notify.success.mock.calls).toEqual([['All fields were removed']])
    expect(notify.warning).not.toHaveBeenCalled()
    expect(fieldCount(wrapper)).toBe(0)
  })

  it('stays silent when the host declines the clear', async () => {
    const notify = notifySpies()
    const wrapper = mountBuilder({ notify, confirm: () => false })

    await wrapper.find('[data-qa="action-clear"]').trigger('click')
    await flushPromises()

    expect(notify.success).not.toHaveBeenCalled()
    expect(notify.warning).not.toHaveBeenCalled()
  })

  it('reports success once the host confirmed the clear', async () => {
    const notify = notifySpies()
    const wrapper = mountBuilder({ notify, confirm: async () => Promise.resolve(true) })

    await wrapper.find('[data-qa="action-clear"]').trigger('click')
    await flushPromises()

    expect(notify.success).toHaveBeenCalledTimes(1)
  })

  it('accepts a notify object with only some callbacks', async () => {
    const warning = vi.fn()
    const onlyWarning = mountBuilder({ notify: { warning } })
    await onlyWarning.find('[data-qa="action-clear"]').trigger('click')
    expect(fieldCount(onlyWarning)).toBe(0)
    expect(warning).not.toHaveBeenCalled()

    const success = vi.fn()
    const onlySuccess = mountBuilder({ notify: { success } }, [])
    await onlySuccess.find('[data-qa="action-clear"]').trigger('click')
    expect(onlySuccess.emitted('clear')).toHaveLength(1)
    expect(success).not.toHaveBeenCalled()
  })

  it('stays silent for the exposed clearFields()', () => {
    const notify = notifySpies()
    const wrapper = mountBuilder({ notify })

    ;(wrapper.vm as unknown as { clearFields: () => void }).clearFields()

    expect(notify.success).not.toHaveBeenCalled()
    expect(notify.warning).not.toHaveBeenCalled()
  })
})

describe('FormBuilder persistence shaping', () => {
  const stored = (): FormDataField[] => [
    { type: FieldType.Text, required: false, label: 'A', className: 'form-control', name: 'a', access: false, subtype: 'text' },
    { type: FieldType.Header, subtype: 'h1', label: 'H', access: false },
  ]
  const picked = [{ type: 'text', label: 'A', name: 'a' }, { type: 'header', label: 'H' }]

  interface PersistApi {
    getData: (options?: { pick?: string[] }) => FormDataField[]
    save: () => FormDataField[]
  }

  it('exposed getData({ pick }) returns only the picked attributes and getData() everything', () => {
    const api = mountBuilder({}, stored()).vm as unknown as PersistApi

    expect(api.getData({ pick: ['type', 'label', 'name'] })).toEqual(picked)
    expect(JSON.stringify(api.getData())).toBe(JSON.stringify(stored()))
  })

  it('passes getData with pick support to the actions slot', async () => {
    const saved: FormDataField[][] = []
    const wrapper = mount(defineComponent({
      render: () => h(FormBuilder, { modelValue: stored() }, {
        actions: ({ getData }: { getData: (options?: { pick?: string[] }) => FormDataField[] }) =>
          h('button', { 'data-qa': 'host-save', onClick: () => { saved.push(getData({ pick: ['type', 'label', 'name'] })) } }),
      }),
    }))

    await wrapper.find('[data-qa="host-save"]').trigger('click')

    expect(saved).toEqual([picked])
  })

  it('persistAttrs shapes the save event and the save() result but not getData() or v-model', async () => {
    const wrapper = mountBuilder({ persistAttrs: ['type', 'label', 'name'] }, stored())
    const api = wrapper.vm as unknown as PersistApi

    await wrapper.find('[data-qa="action-save"]').trigger('click')
    expect(wrapper.emitted('save')?.[0]?.[0]).toEqual({ formData: picked })

    expect(api.save()).toEqual(picked)
    expect(wrapper.emitted('save')?.[1]?.[0]).toEqual({ formData: picked })

    expect(JSON.stringify(api.getData())).toBe(JSON.stringify(stored()))
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('saves every attribute without persistAttrs', async () => {
    const wrapper = mountBuilder({}, stored())

    await wrapper.find('[data-qa="action-save"]').trigger('click')

    expect(JSON.stringify(wrapper.emitted('save')?.[0]?.[0])).toBe(JSON.stringify({ formData: stored() }))
  })
})
