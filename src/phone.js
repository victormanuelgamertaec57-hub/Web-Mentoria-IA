import { getCountries, getCountryCallingCode, parsePhoneNumberFromString } from 'libphonenumber-js/min'

function flag(country) {
  return String.fromCodePoint(...Array.from(country, letter => letter.charCodeAt(0) + 127397))
}

function normalize(value) {
  return value.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
}

function initPicker(input, onChange) {
  const trigger = document.querySelector('#whatsapp-country')
  const dialog = document.querySelector('#country-picker')
  const search = dialog.querySelector('#country-search')
  const list = dialog.querySelector('#country-list')
  const empty = dialog.querySelector('.country-empty')
  const viewport = window.visualViewport
  const names = new Intl.DisplayNames('es', { type: 'region' })
  const countries = getCountries().sort((a, b) => names.of(a).localeCompare(names.of(b), 'es'))
  let selected = 'CO'
  let results = []

  const options = countries.map(country => {
    const row = document.createElement('li')
    row.setAttribute('role', 'option')
    row.tabIndex = -1
    const symbol = document.createElement('span')
    symbol.className = 'phone-flag'
    symbol.setAttribute('aria-hidden', 'true')
    symbol.textContent = flag(country)
    const code = document.createElement('span')
    code.className = 'phone-code'
    code.textContent = '+' + getCountryCallingCode(country)
    row.append(symbol, names.of(country), code)
    row.addEventListener('click', () => {
      choose(country)
      dialog.close()
      onChange()
      input.focus()
    })
    list.append(row)
    return { country, row, name: normalize(names.of(country)), code: code.textContent }
  })

  function choose(country) {
    selected = country
    const code = '+' + getCountryCallingCode(country)
    trigger.querySelector('.phone-flag').textContent = flag(country)
    trigger.querySelector('.phone-code').textContent = code
    trigger.setAttribute('aria-label', `País e indicativo de WhatsApp, ${names.of(country)} ${code}`)
    for (const option of options) {
      option.row.setAttribute('aria-selected', option.country === country)
    }
  }

  function filter() {
    const query = normalize(search.value)
    const digits = query.replace(/^\+/, '')
    results = []
    for (const option of options) {
      const match = option.name.includes(query) || option.code.slice(1).startsWith(digits)
      option.row.hidden = !match
      option.row.tabIndex = -1
      if (match) results.push(option.row)
    }
    empty.hidden = results.length > 0
    if (results.length) {
      const first = query ? results[0] : list.querySelector('[aria-selected="true"]')
      first.tabIndex = 0
      list.scrollTop = first.offsetTop
    }
  }

  function fitViewport() {
    if (!dialog.open || !viewport) return
    const { height, offsetTop } = viewport
    dialog.style.setProperty('--viewport-height', height + 'px')
    dialog.style.setProperty('--viewport-center', offsetTop + height / 2 + 'px')
    dialog.style.setProperty('--viewport-bottom', innerHeight - offsetTop - height + 'px')
  }

  trigger.addEventListener('click', () => {
    search.value = ''
    trigger.focus({ preventScroll: true })
    dialog.showModal()
    fitViewport()
    filter()
    search.focus({ preventScroll: true })
  })
  viewport?.addEventListener('resize', fitViewport)
  viewport?.addEventListener('scroll', fitViewport)
  dialog.querySelector('button').addEventListener('click', () => dialog.close())
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return
    const rect = dialog.getBoundingClientRect()
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close()
  })
  search.addEventListener('input', filter)
  dialog.addEventListener('keydown', event => {
    if (event.isComposing) return
    if (event.key === 'Escape') {
      event.preventDefault()
      dialog.close()
      return
    }
    const { target, key } = event
    const fromSearch = target === search
    if (!results.length || (!fromSearch && !list.contains(target))) return
    const active = list.querySelector('[tabindex="0"]')
    const index = results.indexOf(active)
    if (key === 'Enter' || (!fromSearch && key === ' ')) {
      event.preventDefault()
      active.click()
      return
    }
    let next
    if (key === 'ArrowDown') next = fromSearch ? index : Math.min(index + 1, results.length - 1)
    if (key === 'ArrowUp') next = fromSearch ? results.length - 1 : Math.max(index - 1, 0)
    if (!fromSearch && key === 'Home') next = 0
    if (!fromSearch && key === 'End') next = results.length - 1
    if (next === undefined) return
    event.preventDefault()
    active.tabIndex = -1
    results[next].tabIndex = 0
    results[next].focus()
  })
  choose(selected)
  return { choose, get country() { return selected } }
}

export function initPhone(input, onChange) {
  const picker = initPicker(input, onChange)
  function getNumber() {
    const value = input.value.trim().replace(/^00/, '+')
    if (!/^\+?[\d\s().-]+$/.test(value)) return
    const phone = parsePhoneNumberFromString(value, { defaultCountry: picker.country, extract: false })
    if (!phone?.isValid()) return

    if (value.startsWith('+')) {
      // Shared calling codes can identify a country from the area code.
      const countries = phone.getPossibleCountries()
      const country = phone.country || (countries.includes(picker.country) ? picker.country : countries[0])
      if (!country) return
      picker.choose(country)
      input.value = phone.nationalNumber
    }
    return phone.number
  }

  input.addEventListener('input', getNumber)
  return getNumber
}
