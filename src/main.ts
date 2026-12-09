import { buildLatest, buildSections, sectionCount, totalActive, type CategorySection, type ResourceRow } from './data'
import './style.css'

const TAG_CLASSES = ['tag-terracotta', 'tag-sage', 'tag-ochre'] as const

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text) node.textContent = text
  return node
}

function card(row: ResourceRow, tagClass: string, spanClass: string, delayClass = ''): HTMLElement {
  const wrap = el('div', `${spanClass} resource-card reveal ${delayClass}`.trim())
  wrap.dataset.search = `${row.name} ${row.authorName} ${row.description} ${row.category} ${row.subcategory}`.toLowerCase()
  const inner = row.link ? el('a', 'card-link-wrap') : el('div')
  if (row.link) {
    const a = inner as HTMLAnchorElement
    a.href = row.link
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
    a.setAttribute('aria-label', `打开 ${row.name}（新窗口）`)
  }
  // Tag shows the subcategory in Chinese when known, else the category.
  const tagText = row.subcategory ? (row.subcategoryCn || row.subcategory) : row.categoryCn || row.category
  if (tagText) {
    inner.appendChild(el('span', `category-tag ${tagClass}`, tagText))
  }
  inner.appendChild(el('h3', "text-lg font-['Syne'] font-semibold mb-3 resource-name", row.name))
  if (row.description) {
    inner.appendChild(el('p', 'text-sm text-[var(--text-secondary)] mb-3 leading-relaxed', row.description))
  }
  wrap.appendChild(inner)
  if (row.authorName) {
    const authorLine = el('div', 'author-line')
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
    wrap.appendChild(authorLine)
  }
  return wrap
}

function renderNav(sections: CategorySection[]) {
  const desktop = document.getElementById('desktop-nav')
  const mobile = document.getElementById('mobile-nav')
  const wanted: Array<[string, string]> = [
    ['Start Here', '从这里开始'],
    ['Agent Orchestration', '智能体编排'],
    ['Skills', '技能'],
    ['Observability & Monitoring', '可观测性'],
    ['Status Lines', '状态栏'],
    ['Security', '安全'],
  ]
  const picked = wanted
    .map(([name, label]) => ({ section: sections.find((s) => s.name === name), label }))
    .filter((x) => x.section)
  const navItems =
    picked.length > 0
      ? picked
      : sections.slice(0, 6).map((s) => ({ section: s, label: s.cnName }))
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
    img.alt = '最新添加的资源'
    img.loading = 'lazy'
    img.decoding = 'async'
    svgHost.appendChild(img)
  }
}

function renderSections(sections: CategorySection[]) {
  const main = document.getElementById('sections')
  if (!main) return
  const fragment = document.createDocumentFragment()
  sections.forEach((section, idx) => {
    const sec = el('section', 'py-24 px-6 lg:px-12 border-t border-[rgba(232,230,227,0.04)]')
    sec.id = section.slug
    sec.dataset.categorySection = section.slug
    const container = el('div', 'max-w-[1400px] mx-auto')
    const header = el('div', 'section-header')
    header.appendChild(el('span', 'section-number', String(idx + 1).padStart(2, '0')))
    header.appendChild(el('h2', 'section-title', section.cnName))
    container.appendChild(header)

    const count = sectionCount(section)
    container.appendChild(el('p', 'count-line', `共 ${count} 项`))

    const grid = el('div', 'asymmetric-grid')
    const addCards = (rows: ResourceRow[]) => {
      rows.forEach((row, i) => {
        const tag = TAG_CLASSES[(idx + i) % TAG_CLASSES.length]
        grid.appendChild(card(row, tag, 'col-span-4', `delay-${(i % 4) + 1}`))
      })
    }
    if (section.resources.length > 0) addCards(section.resources)
    container.appendChild(grid)

    const renderSub = (subCnName: string, rows: ResourceRow[]) => {
      if (rows.length === 0) return
      container.appendChild(el('h3', 'subcat-title', subCnName))
      const subGrid = el('div', 'asymmetric-grid')
      rows.forEach((row, i) => {
        const tag = TAG_CLASSES[(idx + i) % TAG_CLASSES.length]
        subGrid.appendChild(card(row, tag, 'col-span-4', `delay-${(i % 4) + 1}`))
      })
      container.appendChild(subGrid)
    }
    for (const sub of section.subcategories) renderSub(sub.cnName, sub.resources)
    for (const sub of section.extraSubcategories) renderSub(sub.cnName, sub.resources)

    if (count === 0) {
      container.appendChild(el('p', 'cat-empty', '（暂无条目）'))
    }
    sec.appendChild(container)
    fragment.appendChild(sec)
  })
  main.appendChild(fragment)
}

function renderHeroTicker() {
  const host = document.getElementById('hero-ticker')
  if (!host) return
  const img = el('img', 'ticker-img')
  img.src = `${import.meta.env.BASE_URL}assets/repo-ticker.svg`
  img.alt = 'GitHub 上精选的 Claude Code 项目'
  img.loading = 'lazy'
  img.decoding = 'async'
  host.appendChild(img)
}

function wireMenu() {
  const toggle = document.getElementById('menu-toggle') as HTMLButtonElement | null
  const mobileMenu = document.getElementById('mobile-menu')
  const closeBtn = document.getElementById('close-menu') as HTMLButtonElement | null
  if (!toggle || !mobileMenu) return
  const setOpen = (open: boolean) => {
    mobileMenu.classList.toggle('active', open)
    toggle.setAttribute('aria-expanded', String(open))
    mobileMenu.setAttribute('aria-hidden', String(!open))
    if (open) closeBtn?.focus()
  }
  toggle.addEventListener('click', () => setOpen(true))
  closeBtn?.addEventListener('click', () => setOpen(false))
  mobileMenu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setOpen(false))
  })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mobileMenu.classList.contains('active')) {
      setOpen(false)
      toggle.focus()
    }
  })
  // Smooth-scroll for in-page anchors (respecting prefers-reduced-motion via CSS).
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const href = (anchor as HTMLAnchorElement).getAttribute('href')
      if (href && href.length > 1) {
        const target = document.querySelector(href)
        if (target) {
          e.preventDefault()
          target.scrollIntoView()
          history.pushState(null, '', href)
        }
      }
    })
  })
}

function observeReveals() {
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
    { threshold: 0.08, rootMargin: '0px 0px -40px 0px' },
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

function wireSearch() {
  const input = document.getElementById('search') as HTMLInputElement | null
  const resultInfo = document.getElementById('search-result')
  const clearBtn = document.getElementById('search-clear') as HTMLButtonElement | null
  if (!input) return
  let debounce = 0
  const apply = () => {
    const q = input.value.trim().toLowerCase()
    const terms = q.split(/\s+/).filter(Boolean)
    let hits = 0
    document.querySelectorAll<HTMLElement>('[data-search]').forEach((node) => {
      const hay = node.dataset.search ?? ''
      const hit = terms.length === 0 || terms.every((t) => hay.includes(t))
      node.style.display = hit ? '' : 'none'
      if (hit && q) hits++
    })
    // Hide category sections with no visible cards.
    document.querySelectorAll<HTMLElement>('[data-category-section]').forEach((sec) => {
      if (!q) {
        sec.style.display = ''
        return
      }
      const anyVisible = sec.querySelector('[data-search]:not([style*="none"])')
      sec.style.display = anyVisible ? '' : 'none'
    })
    if (resultInfo) {
      resultInfo.textContent = q ? `找到 ${hits} 项` : ''
    }
    if (clearBtn) clearBtn.hidden = !q
  }
  input.addEventListener('input', () => {
    window.clearTimeout(debounce)
    debounce = window.setTimeout(apply, 120)
  })
  clearBtn?.addEventListener('click', () => {
    input.value = ''
    apply()
    input.focus()
  })
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && input.value) {
      input.value = ''
      apply()
    }
  })
}

function init() {
  const sections = buildSections()
  renderNav(sections)
  renderHeroTicker()
  renderLatest()
  renderSections(sections)
  wireMenu()
  observeReveals()
  wireSearch()
  const heroDesc = document.getElementById('hero-desc')
  if (heroDesc) {
    heroDesc.textContent = `当前同步 ${totalActive()} 个上游活跃条目，与中文 README 使用同一数据源。一个精心策划的技能、智能体、插件、钩子和其他令人惊叹的工具列表，用于增强您的 Claude Code 工作流程。`
  }
}

init()
