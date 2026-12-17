import { describe, it, expect } from 'vitest'

import { mount } from '@vue/test-utils'
import App from '../App.vue'
import router from '../router'

describe('App', () => {
  it('keeps the main navigation available on the about route', async () => {
    await router.push('/about')
    const wrapper = mount(App, { global: { plugins: [router] } })

    expect(wrapper.get('main h1').text()).toBe('關於萌典字流')
    expect(wrapper.get('nav [aria-current="page"]').attributes('href')).toBe('/about')
    expect(wrapper.get('nav a[href="/"]').text()).toBe('字流')
    wrapper.unmount()
  })
})
