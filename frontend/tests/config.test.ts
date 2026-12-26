import { it, expect } from 'vitest'
import { publicConfig } from '../src/config'
it('accepts local defaults and rejects embedded credentials', () => {
  expect(publicConfig(undefined).apiUrl).toMatch(/127\.0\.0\.1/)
  expect(() => publicConfig('https://user@example.invalid')).toThrow('VITE_API_URL')
})
