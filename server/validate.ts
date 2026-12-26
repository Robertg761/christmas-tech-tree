import { deviceTypes, finishes, limits, type Finish, type GiftInput, type Kind } from '../src/lib/devices.js'
import { Problem } from './store.js'

export function fields(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Problem(400, 'Check the device details and try again.')
  return value as Record<string, unknown>
}

function clean(input: unknown, max: number, field: string, required = false): string {
  if (input === undefined && !required) return ''
  if (typeof input !== 'string') throw new Problem(400, 'Enter a valid ' + field + '.')
  const text = input.normalize('NFC').trim().replace(/\s+/gu, ' ')
  if (required && !text) throw new Problem(400, 'Enter a ' + field + '.')
  if (text.length > max) throw new Problem(400, 'Keep the ' + field + ' under ' + (max + 1) + ' characters.')
  if (/[\p{Cc}\u200b\u202a-\u202e\u2066-\u2069\ufeff]/u.test(text) || (text && !/[^\p{Cf}\s]/u.test(text)))
    throw new Problem(400, 'Remove invisible characters from the ' + field + '.')
  return text
}

export function validate(input: unknown): GiftInput {
  const body = fields(input)
  const kind = body.kind,
    finish = body.finish
  if (typeof kind !== 'string' || !Object.hasOwn(deviceTypes, kind))
    throw new Problem(400, 'Choose a device type.')
  if (typeof finish !== 'string' || !Object.hasOwn(finishes, finish))
    throw new Problem(400, 'Choose a color.')
  const specs = body.specs ?? []
  if (!Array.isArray(specs) || specs.length > limits.specs)
    throw new Problem(400, 'Add up to ' + limits.specs + ' specs.')
  return {
    name: clean(body.name, limits.name, 'device name', true),
    kind: kind as Kind,
    finish: finish as Finish,
    author: clean(body.author, limits.author, 'display name') || 'Anonymous',
    note: clean(body.note, limits.note, 'note'),
    specs: specs.map((spec) => {
      const { label, value } = fields(spec)
      return {
        label: clean(label, limits.label, 'spec name', true),
        value: clean(value, limits.value, 'spec value', true),
      }
    }),
  }
}
