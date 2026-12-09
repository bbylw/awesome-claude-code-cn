import { buildLatest, buildSections, totalActive, type ResourceRow } from './data'
import './style.css'

const TAG_CLASSES = ['tag-terracotta', 'tag-sage', 'tag-ochre'] as const

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text) node.textContent = text
  return node
}

function matches(row: ResourceRow, query: string): boolean {
  if (!query) return true
  const hay = `${row.name} ${row.authorName} ${row.description} ${row.category} ${row.subcategory}`.toLowerCase()
  return hay.includes(query)
}

function card(row: ResourceRow, tagClass: string, spanClass: string, delayClass = ''): HTMLElement {
  const wrap = el('div', `${spanClass} resource-card reveal ${delayClass}`.trim())
  wrap.dataset.name = row.name.toLowerCase()
  wrap.dataset.search = `${row.name} ${row.authorName} ${row.description}`.toLowerCase()
  wrap.dataset.category = row.category
  const inner = row.link ? el('a', 'card-link-wrap') : el('div')
  if (row.link) {
    const a = inner as HTMLAnchorElement
    a.href = row.link
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
  }
  if (row.subcategory) {
    inner.appendChild(el('span', `category-tag ${tagClass}`, row.subcategory))
  }
  inner.appendChild(el('h3', "text-lg font-['Syne'] font-semibold mb-3", row.name))
  if (row.description) {
    inner.appendChild(el('p', 'text-sm text-[var(--text-secondary)] mb-3 leading-relaxed', row.description))
  }
  wrap.appendChild(inner)
  if (row.authorName) {
    const author = el('div', 'author-line', `by ${row.authorName}`)
    wrap.appendChild(author)
  }
  return wrap
}

function renderNav(sections: ReturnType<typeof buildSections>) {
  const desktop = document.getElementById('desktop-nav')
  const mobile = document.getElementById('mobile-nav')
  const wanted: Array<[string, string]> = [
    ['Skills', '代理技能'],
    ['Agent Orchestration', '工作流程'],
    ['Observability & Monitoring', '工具'],
    ['Status Lines', '状态栏'],
    ['Security', '安全'],
    ['Alternative Clients', '替代客户端'],
  ]
  const picked = wanted
    .map(([name, label]) => ({ section: sections.find((s) => s.name === name), label }))
    .filter((x) => x.section)
  const navItems =
    picked.length > 0
      ? picked
      : sections.slice(0, 6).map((s) => ({ section: s, label: s.name }))
  for (const { section: s, label } of navItems) {
    if (!s) continue
    const a = el('a', 'nav-link', label)
    a.href = `#${s.slug}`
    desktop?.appendChild(a)
    const m = el('a', 'mobile-menu-link', label)
    m.href = `#${s.slug}`
    mobile?.appendChild(m)
  }
}

function renderLatest() {
  const host = document.getElementById('latest')
  if (!host) return
  const latest = buildLatest(6)
  latest.forEach((row, i) => {
    const tag = TAG_CLASSES[i % TAG_CLASSES.length]
    host.appendChild(card(row, tag, 'col-span-4', `delay-${(i % 4) + 1}`))
  })
  const svgHost = document.getElementById('recent-svg')
  if (svgHost) {
    const img = el('img', 'ticker-img')
    img.src = `${import.meta.env.BASE_URL}assets/recently-added.svg`
    img.alt = 'Recently Added Resources'
    img.loading = 'lazy'
    svgHost.appendChild(img)
  }
}

function renderSections(sections: ReturnType<typeof buildSections>) {
  const main = document.getElementById('sections')
  if (!main) return
  sections.forEach((section, idx) => {
    const sec = el('section', 'py-24 px-6 lg:px-12 border-t border-[rgba(232,230,227,0.04)]')
    sec.id = section.slug
    sec.dataset.category = section.name.toLowerCase()
    const container = el('div', 'max-w-[1400px] mx-auto')
    const header = el('div', 'section-header')
    header.appendChild(el('span', 'section-number', String(idx + 1).padStart(2, '0')))
    header.appendChild(el('h2', 'section-title', section.name))
    container.appendChild(header)

    const count = section.resources.length
      + section.subcategories.reduce((n, s) => n + s.resources.length, 0)
      + section.extraSubcategories.reduce((n, s) => n + s.resources.length, 0)
    container.appendChild(el('p', 'count-line', `共 ${count} 项`))

    const grid = el('div', 'asymmetric-grid')
    const addCards = (rows: ResourceRow[]) => {
      rows.forEach((row, i) => {
        const span = i % 3 === 0 ? 'col-span-4' : 'col-span-4'
        const tag = TAG_CLASSES[(idx + i) % TAG_CLASSES.length]
        grid.appendChild(card(row, tag, span, i % 5 === 0 ? 'reveal' : `delay-${(i % 4) + 1}`))
      })
    }
    if (section.resources.length > 0) addCards(section.resources)
    container.appendChild(grid)

    const renderSub = (subName: string, rows: ResourceRow[]) => {
      if (rows.length === 0) return
      container.appendChild(el('h3', 'subcat-title', subName))
      const subGrid = el('div', 'asymmetric-grid')
      rows.forEach((row, i) => {
        const tag = TAG_CLASSES[(idx + i) % TAG_CLASSES.length]
        subGrid.appendChild(card(row, tag, 'col-span-4', `delay-${(i % 4) + 1}`))
      })
      container.appendChild(subGrid)
    }
    for (const sub of section.subcategories) renderSub(sub.name, sub.resources)
    for (const sub of section.extraSubcategories) renderSub(sub.name, sub.resources)

    if (count === 0) {
      container.appendChild(el('p', 'cat-empty', '（暂无条目）'))
    }
    sec.appendChild(container)
    main.appendChild(sec)
  })
}

function renderHeroTicker() {
  const host = document.getElementById('hero-ticker')
  if (!host) return
  const img = el('img', 'ticker-img')
  img.src = `${import.meta.env.BASE_URL}assets/repo-ticker.svg`
  img.alt = 'Featured Claude Code Projects'
  img.loading = 'lazy'
  host.appendChild(img)
}

function wireMenuAndReveal() {
  const toggle = document.getElementById('menu-toggle')
  const mobileMenu = document.getElementById('mobile-menu')
  const closeBtn = document.getElementById('close-menu')
  toggle?.addEventListener('click', () => mobileMenu?.classList.add('active'))
  closeBtn?.addEventListener('click', () => mobileMenu?.classList.remove('active'))
  mobileMenu?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => mobileMenu.classList.remove('active'))
  })

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const href = (anchor as HTMLAnchorElement).getAttribute('href')
      if (href && href.length > 1) {
        const target = document.querySelector(href)
        if (target) {
          e.preventDefault()
          target.scrollIntoView({ behavior: 'smooth' })
        }
      }
    })
  })

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          ;(entry.target as HTMLElement).style.opacity = '1'
          observer.unobserve(entry.target)
        }
      }
    },
    { threshold: 0.1, rootMargin: '0px 0px -50px 0px' },
  )
  document.querySelectorAll('.reveal').forEach((node) => {
    ;(node as HTMLElement).style.opacity = '0'
    observer.observe(node)
  })
  // Cards already in view on load: reveal immediately after a tick.
  requestAnimationFrame(() => {
    document.querySelectorAll('.reveal').forEach((node) => {
      const r = (node as HTMLElement).getBoundingClientRect()
      if (r.top < window.innerHeight) (node as HTMLElement).style.opacity = '1'
    })
  })
}

function wireSearch(sections: ReturnType<typeof buildSections>) {
  const input = document.getElementById('search') as HTMLInputElement | null
  if (!input) return
  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase()
    document.querySelectorAll<HTMLElement>('[data-search]').forEach((node) => {
      const hit = matches(
        { name: node.dataset.name ?? '', authorName: '', description: node.dataset.search ?? '', category: node.dataset.category ?? '', subcategory: '' } as ResourceRow,
        q,
      )
      node.style.display = hit ? '' : 'none'
    })
    void sections
  })
}

function init() {
  const sections = buildSections()
  renderNav(sections)
  renderHeroTicker()
  renderLatest()
  renderSections(sections)
  const heroDesc = document.getElementById('hero-desc')
  if (heroDesc) {
    heroDesc.textContent = `当前同步 ${totalActive()} 个上游活跃条目（csv: THE_RESOURCES_TABLE_NEW.csv，config: data/config.yaml）。一个精心策划的技能、代理、插件、钩子和其他令人惊叹的工具列表，用于增强您的 Claude Code 工作流程。`
  }
  wireMenuAndReveal()
  wireSearch(sections)
}

init()
