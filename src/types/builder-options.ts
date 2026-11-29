import type { FieldType } from './field-types'
import type { FormDataField } from './form-data'
import type { ActionButton, ConfirmRequest, CustomFieldPreset, InputSet, NotifyCallbacks, UserAttrDef } from './common'
import type { FieldEvents } from './field-event'

/** Configuration options for the FormBuilder component. */
export interface BuilderOptions {
  controlOrder: FieldType[]
  controlPosition: 'left' | 'right'
  defaultFields: FormDataField[]
  disabledAttrs: string[]
  disabledFieldButtons: Record<string, string[]>
  disabledSubtypes: Record<string, string[]>
  disableFields: FieldType[]
  disableHTMLLabels: boolean
  editOnAdd: boolean
  fields: CustomFieldPreset[]
  fieldRemoveWarn: boolean
  confirm?: (request: ConfirmRequest) => boolean | Promise<boolean>
  inputSets: InputSet[]
  roles: Record<string, string>
  scrollToFieldOnAdd: boolean
  sortableControls: boolean
  showActionButtons: boolean
  actionButtons: ActionButton[]
  disabledActionButtons: string[]
  notify?: Partial<NotifyCallbacks>
  typeUserAttrs: Record<string, Record<string, UserAttrDef>>
  typeUserDisabledAttrs: Record<string, string[]>
  typeUserEvents: Record<string, FieldEvents>
  optionValues?: 'edit' | 'hidden' | 'fromLabel'
  persistAttrs?: string[]
  /**
   * Style names rendered as buttons in the edit panel for the `style`
   * attribute (Button field). Each name is set as `data-style` on the
   * rendered button and as a `btn-<name>` class in the edit panel, so
   * host apps can theme new styles with matching CSS rules.
   */
  buttonStyles: string[]
}
