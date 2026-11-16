import { money } from '../domain'

export const Price = ({ value }: { value: number }) => <strong className="price">{money(value)}</strong>
