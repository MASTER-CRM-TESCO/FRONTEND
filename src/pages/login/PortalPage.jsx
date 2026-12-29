// The page around a login page that was copied from an original portal. The copy keeps the
// portal's own markup, styles, icons and fonts, so it must not mix with the styles of Master CRM:
// it is drawn inside a shadow root, where neither can reach the other. What belongs to the page as
// a whole (background, scrollbar, fonts) is set here and taken back when the login page closes.
import { useState, useCallback, useLayoutEffect } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'

const THIN = (w, c, r) => `html.portal-login::-webkit-scrollbar,html.portal-login ::-webkit-scrollbar{width:${w}px;height:${w}px}html.portal-login::-webkit-scrollbar-thumb,html.portal-login ::-webkit-scrollbar-thumb{background:${c};border-radius:${r}}`
export const SCROLLBAR = { hrms: THIN(5, '#e2e8f0', '4px'), erm: THIN(6, '#E7EAF0', '9999px') }

// The font style sheets that Master CRM uses, linked in the page or imported by its own styles.
const GOOGLE = 'https://fonts.googleapis.com/'
function fontSheets() {
  const found = []
  for (const sheet of document.styleSheets) {
    if (sheet.href?.startsWith(GOOGLE)) found.push(sheet.media)
    else { try { for (const r of sheet.cssRules) if (r.href?.startsWith(GOOGLE)) found.push(r.media) } catch { /* a sheet of another site */ } }
  }
  return found.filter((m) => !m.mediaText)
}

export default function PortalPage({ css, fonts, background, scrollbar = '', children }) {
  const nav = useNavigate()
  const [root, setRoot] = useState(null)
  const host = useCallback((el) => { if (el) setRoot(el.shadowRoot || el.attachShadow({ mode: 'open' })) }, [])
  useLayoutEffect(() => {
    const html = document.documentElement, { body } = document
    // Fonts only load from the page itself. The ones of Master CRM are set aside meanwhile, as they
    // hold weights that some portals do not have and that would change how their text looks.
    const ours = fontSheets()
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: fonts })
    const style = Object.assign(document.createElement('style'), { textContent: scrollbar })
    document.head.append(link, style)
    ours.forEach((m) => { m.mediaText = 'not all' })
    html.classList.add('portal-login')
    const was = body.style.background
    body.style.background = background
    window.scrollTo(0, 0)
    return () => {
      link.remove(); style.remove()
      ours.forEach((m) => { m.mediaText = '' })
      html.classList.remove('portal-login')
      body.style.background = was
    }
  }, [fonts, background, scrollbar])
  // The logo leads back to the Master CRM home page.
  const home = (e) => { if (e.target.closest?.('[data-home]')) nav('/') }
  return <>
    <div ref={host} />
    {root && createPortal(<><style>{`:host{all:initial;display:block}${css}`}</style><div className="pl-html"><div className="pl-body"><div className="pl-root" onClick={home}>{children}</div></div></div></>, root)}
  </>
}
