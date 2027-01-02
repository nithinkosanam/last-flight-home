import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { App } from './App'

test('renders the project name as the landing heading', () => {
  expect(renderToStaticMarkup(<App />)).toContain('<h1>Last Flight Home</h1>')
})
