import Lenis from 'lenis'
import type { ResourceRow } from './data'

let lenis: Lenis | null = null
const reducedMotionQuery =
  typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null

/** 吸顶偏移：量真实高度。顶部栏 + 文档页移动端横向目录条（如果可见）。 */
export function anchorOffset(): number {
  const header = document.querySelector('.site-header')
  const headerH = header ? header.getBoundingClientRect().height : 65
  const bar = document.querySelector<HTMLElement>('.doc-mobile-bar')
  const barH = bar && getComputedStyle(bar).display !== 'none' ? bar.getBoundingClientRect().height : 0
  return -(headerH + barH + 12)
}

export function initLenis() {
  try {
    lenis = new Lenis({
      autoRaf: true,
      duration: 1.1,
      smoothWheel: true,
      anchors: false,
      allowNestedScroll: true,
    })
  } catch {
    lenis = null
  }
}

export function scrollToTarget(target: number | string | Element) {
  const offset = anchorOffset()
  if (reducedMotionQuery?.matches) {
    if (typeof target === 'number') window.scrollTo({ top: target })
    else {
      const found = typeof target === 'string' ? document.querySelector(target) : target
      if (found instanceof HTMLElement)
        window.scrollTo({ top: found.getBoundingClientRect().top + window.scrollY + offset })
    }
    return
  }
  if (lenis) {
    lenis.scrollTo(target as never, typeof target === 'number' ? { duration: 1.1 } : { offset, duration: 1.1 })
  } else if (typeof target === 'number') {
    window.scrollTo({ top: target, behavior: 'smooth' })
  } else {
    const found = typeof target === 'string' ? document.querySelector(target) : target
    found?.scrollIntoView({ behavior: 'smooth' })
  }
}

/** Upstream Date Added looks like 2026-12-04:22-33-50; show only the date part. */
export function formatDate(raw: string): string {
  const m = raw.match(/^\d{4}-\d{2}-\d{2}/)
  return m ? m[0] : raw
}

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  text = '',
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text) node.textContent = text
  return node
}

export function card(row: ResourceRow, delayClass = ''): HTMLElement {
  const wrap = el('article', `resource-card reveal ${delayClass}`.trim())
  wrap.dataset.search =
    `${row.name} ${row.authorName} ${row.description} ${row.categoryCn} ${row.subcategoryCn} ${row.category} ${row.subcategory}`.toLowerCase()

  const inner = row.link ? el('a', 'card-link-wrap') : el('div', 'card-link-wrap')
  if (row.link) {
    const a = inner as HTMLAnchorElement
    a.href = row.link
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
    a.setAttribute('aria-label', `打开 ${row.name}（新窗口）`)
  }

  const tags = el('div', 'card-tags')
  if (row.subcategoryCn) tags.appendChild(el('span', 'tag tag-sub', row.subcategoryCn))
  tags.appendChild(el('span', 'tag tag-main', row.categoryCn || row.category))
  if (row.dateAdded) tags.appendChild(el('span', 'tag tag-date', formatDate(row.dateAdded)))
  inner.appendChild(tags)

  inner.appendChild(el('h3', 'resource-name', row.name))
  if (row.description) inner.appendChild(el('p', 'resource-desc', row.description))
  wrap.appendChild(inner)

  const foot = el('div', 'card-foot')
  if (row.authorName) {
    const authorLine = el('span', 'author-line')
    authorLine.appendChild(document.createTextNode('作者：'))
    if (row.authorLink) {
      const a = el('a', 'author-link', row.authorName)
      a.href = row.authorLink
      a.target = '_blank'
      a.rel = 'noopener noreferrer'
      authorLine.appendChild(a)
    } else {
      authorLine.appendChild(document.createTextNode(row.authorName))
    }
    foot.appendChild(authorLine)
  } else {
    foot.appendChild(el('span', '', row.categoryCn || row.category))
  }
  if (row.link) foot.appendChild(el('span', 'card-arrow', '打开 ↗'))
  wrap.appendChild(foot)
  return wrap
}

/** Set aria-current on the active same-page link in a nav host. */
export function markCurrent(links: HTMLAnchorElement[], id: string) {
  for (const l of links) {
    if (l.dataset.target === id) l.setAttribute('aria-current', 'true')
    else l.removeAttribute('aria-current')
  }
}

/** Mobile drawer menu + same-page anchor handling via Lenis. */
export function wireMenu() {
  const toggle = document.getElementById('menu-toggle') as HTMLButtonElement | null
  const mobileMenu = document.getElementById('mobile-menu')
  const closeBtn = document.getElementById('close-menu') as HTMLButtonElement | null
  if (!toggle || !mobileMenu) return
  const backdrop = document.getElementById('menu-backdrop')
  const setOpen = (open: boolean) => {
    mobileMenu.classList.toggle('active', open)
    toggle.setAttribute('aria-expanded', String(open))
    mobileMenu.setAttribute('aria-hidden', String(!open))
    if (backdrop) backdrop.hidden = !open
    if (lenis) {
      if (open) lenis.stop()
      else lenis.start()
    }
    if (open) closeBtn?.focus()
    else toggle.focus()
  }
  toggle.addEventListener('click', () => setOpen(true))
  closeBtn?.addEventListener('click', () => setOpen(false))
  backdrop?.addEventListener('click', () => setOpen(false))
  mobileMenu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setOpen(false))
  })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mobileMenu.classList.contains('active')) {
      setOpen(false)
      toggle.focus()
    }
  })
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const href = (anchor as HTMLAnchorElement).getAttribute('href')
      if (!href || href.length === 1) return
      const target = document.querySelector(href)
      if (!target) return
      e.preventDefault()
      if (mobileMenu.classList.contains('active')) setOpen(false)
      // Let Lenis restart from the drawer stop above before scrolling.
      requestAnimationFrame(() => scrollToTarget(target as Element))
      history.pushState(null, '', href)
    })
  })
}

/** Back-to-top button, header shadow, and the reading progress bar. */
export function wireChrome() {
  const backTop = document.getElementById('back-top') as HTMLButtonElement | null
  const header = document.querySelector('.site-header')
  const progress = document.getElementById('scroll-progress')
  const onScroll = () => {
    const y = window.scrollY
    if (backTop) backTop.hidden = y < 700
    header?.classList.toggle('scrolled', y > 8)
    if (progress) {
      const max = document.documentElement.scrollHeight - window.innerHeight
      progress.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true })
  onScroll()
  backTop?.addEventListener('click', () => scrollToTarget(0))
}

export function observeReveals() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const nodes = document.querySelectorAll('.reveal')
  if (reduced || !('IntersectionObserver' in window)) {
    nodes.forEach((n) => ((n as HTMLElement).style.opacity = '1'))
    return
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          ;(entry.target as HTMLElement).style.opacity = '1'
          observer.unobserve(entry.target)
        }
      }
    },
    { threshold: 0.06, rootMargin: '0px 0px -30px 0px' },
  )
  nodes.forEach((node) => {
    ;(node as HTMLElement).style.opacity = '0'
    observer.observe(node)
  })
  requestAnimationFrame(() => {
    document.querySelectorAll('.reveal').forEach((node) => {
      const r = (node as HTMLElement).getBoundingClientRect()
      if (r.top < window.innerHeight) (node as HTMLElement).style.opacity = '1'
    })
  })
}
