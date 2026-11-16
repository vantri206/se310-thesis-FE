import type { AddressInput } from '../../services'

export const blankAddress: AddressInput = {
  recipientName: '',
  recipientPhone: '',
  addressLine: '',
  ward: '',
  district: '',
  province: '',
  postalCode: '',
  isDefault: false,
}
