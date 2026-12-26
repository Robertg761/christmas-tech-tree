import { deviceTypes, finishes, limits, type Finish, type GiftInput, type Kind } from '../src/lib/devices.js'
import { isProduct, products, type Shape } from '../src/lib/products.js'
import { networkIds, networks, parseTag, type Tags } from '../src/lib/tags.js'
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

function cleanTags(input: unknown): Tags | undefined {
  if (input === undefined) return
  const fieldsByNetwork = fields(input)
  const tags: Tags = {}
  for (const network of networkIds) {
    const raw = fieldsByNetwork[network]
    if (raw === undefined) continue
    const tag = typeof raw === 'string' ? parseTag(network, raw) : null
    if (tag === null)
      throw new Problem(400, 'Enter a valid ' + networks[network].label + ' username or profile link.')
    if (tag) tags[network] = tag
  }
  return Object.keys(tags).length ? tags : undefined
}

export function validate(input: unknown): GiftInput {
  const body = fields(input)
  const kind = body.kind,
    finish = body.finish
  if (typeof kind !== 'string' || !Object.hasOwn(deviceTypes, kind))
    throw new Problem(400, 'Choose a device type.')
  if (typeof finish !== 'string' || !Object.hasOwn(finishes, finish))
    throw new Problem(400, 'Choose a color.')
  const model = body.model
  if (
    model !== undefined &&
    (typeof model !== 'string' || (isProduct(model) ? products[model].kind !== kind : model !== kind))
  ) {
    throw new Problem(400, 'Choose a model for this type of device.')
  }
  const specs = body.specs ?? []
  if (!Array.isArray(specs) || specs.length > limits.specs)
    throw new Problem(400, 'Add up to ' + limits.specs + ' specs.')
  return {
    name: clean(body.name, limits.name, 'device name', true),
    kind: kind as Kind,
    finish: finish as Finish,
    model: model as Shape | undefined,
    tags: cleanTags(body.tags),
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
