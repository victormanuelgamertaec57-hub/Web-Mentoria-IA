import { initApplicationCore } from './application-core.js'
import { initPhone } from './phone.js'

const errors = {
  nombre: 'Escribe tu nombre.',
  whatsapp: 'Selecciona tu país y escribe un número de WhatsApp válido.',
  correo: 'Escribe un correo válido, por ejemplo, nombre@correo.com.',
  hoy: 'Cuéntame qué haces hoy y qué sabes de IA.',
  meta: 'Cuéntame qué quieres lograr en 90 días.',
}

async function send(form, whatsapp) {
  const data = new URLSearchParams(new FormData(form))
  data.set('whatsapp', whatsapp)
  for (const [name, value] of data) data.set(name, value.trim())
  const response = await fetch(form.action, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: data.toString(),
  })
  if (!response.ok) throw new Error('No se pudo enviar la aplicación')
}

export function initApplication() {
  const form = document.querySelector('#application-form')
  const steps = [...form.querySelectorAll('.form-step')]
  const fields = steps.map(step => step.querySelector('input, textarea'))
  const phone = form.querySelector('#whatsapp')
  const getPhoneNumber = initPhone(phone, () => showError(phone, ''))
  const back = form.querySelector('.back')
  const next = form.querySelector('[type="submit"]')
  const progress = form.querySelector('progress')
  const segments = form.querySelectorAll('.segments i')
  const setCoreStep = initApplicationCore(document.querySelector('.application-core canvas'))
  const count = form.querySelector('.step-count')
  const status = document.querySelector('#msg')
  const preview = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
  let current = 0
  let sending = false

  // The visual viewport can shrink independently of the layout viewport on phones.
  function fitKeyboard() {
    const viewport = window.visualViewport
    const field = fields[current]
    if (!viewport || document.activeElement !== field || form.hidden) return
    const top = field.getBoundingClientRect().top - viewport.offsetTop
    const bottom = next.getBoundingClientRect().bottom - viewport.offsetTop
    if (bottom > viewport.height - 12) {
      window.scrollBy(0, bottom - viewport.height + 12)
    } else if (top < 12) {
      window.scrollBy(0, top - 12)
    }
  }

  function showStep(index, focus = true) {
    const forward = index > current
    if (current !== index) {
      steps[current].style.setProperty('--exit', forward ? '-12%' : '12%')
      steps[index].style.setProperty('--entry', forward ? '12%' : '-12%')
      setCoreStep(index)
    }
    current = index
    steps.forEach((step, i) => {
      step.inert = step.hidden = i !== current
      segments[i].classList.toggle('active', i <= current)
    })
    back.hidden = current === 0
    next.textContent = current === steps.length - 1 ? 'Enviar mi aplicación →' : 'Siguiente →'
    progress.value = current + 1
    count.textContent = `${current + 1} de ${steps.length}`
    status.textContent = ''
    if (focus) {
      fields[current].focus({ preventScroll: true })
      requestAnimationFrame(fitKeyboard)
    }
  }

  function showError(field, message) {
    document.getElementById(field.id + '-error').textContent = message
    field.setAttribute('aria-invalid', Boolean(message))
  }

  function isValid(field) {
    if (field === phone) return Boolean(getPhoneNumber())
    return field.value.trim() && field.validity.valid
  }

  for (const field of fields) {
    field.addEventListener('keydown', event => {
      if (event.key !== 'Enter' || event.isComposing || event.shiftKey) return
      event.preventDefault()
      if (!event.repeat) form.requestSubmit()
    })
    field.addEventListener('input', () => {
      showError(field, '')
      status.textContent = ''
    })
  }

  window.visualViewport?.addEventListener('resize', fitKeyboard)
  form.addEventListener('focusin', () => requestAnimationFrame(fitKeyboard))
  back.addEventListener('click', () => showStep(current - 1))
  form.addEventListener('submit', async event => {
    event.preventDefault()
    if (sending) return
    const invalid = fields.slice(0, current + 1).findIndex(field => !isValid(field))
    if (invalid !== -1) {
      showStep(invalid)
      showError(fields[invalid], errors[fields[invalid].name])
      return
    }
    if (current < steps.length - 1) {
      showStep(current + 1)
      return
    }
    if (preview) {
      status.textContent = 'No se envió. Si es la vista previa, el formulario se activa al subir la página a internet.'
      return
    }
    sending = true
    next.disabled = back.disabled = true
    fields[current].readOnly = true
    form.setAttribute('aria-busy', 'true')
    status.textContent = 'Enviando…'
    try {
      await send(form, getPhoneNumber())
      form.reset()
      form.hidden = true
      const link = document.createElement('a')
      link.className = 'apply'
      link.href = 'https://wa.me/message/VFFRJ2BVQL2PN1'
      link.textContent = 'Abrir WhatsApp'
      status.replaceChildren('¡Recibida! Te llevo a WhatsApp…', link)
      status.classList.add('received')
      status.focus()
      const redirect = setTimeout(() => {
        window.location.href = link.href
      }, 2000)
      link.addEventListener('click', () => clearTimeout(redirect))
    } catch {
      status.textContent = 'No se envió. Revisa tu conexión e inténtalo de nuevo.'
    } finally {
      sending = false
      next.disabled = back.disabled = false
      fields[current].readOnly = false
      form.removeAttribute('aria-busy')
    }
  })

  form.noValidate = true
  showStep(0, false)
  form.hidden = false
}
