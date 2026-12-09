// One line icon per category, drawn as inline SVG (stroke style).
// Icons are decorative: the category name is next to them, so they stay
// hidden from screen readers.

const svg = (inner: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${inner}</svg>`

const ICONS: Record<string, { icon: string; tint: number }> = {
  // 从这里开始 — compass
  'start-here': {
    tint: 0,
    icon: svg(
      '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/><circle cx="12" cy="12" r="0.6" fill="currentColor" stroke="none"/>',
    ),
  },
  // 来自 Anthropic — sparkle starburst
  'from-anthropic': {
    tint: 3,
    icon: svg(
      '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/>',
    ),
  },
  // 文档、知识与学习 — open book
  'documentation-knowledge-learning': {
    tint: 1,
    icon: svg(
      '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V4a2 2 0 0 0-2-2H6.5A2.5 2.5 0 0 0 4 4.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
    ),
  },
  // 开源贡献与维护 — git branch
  'open-source-contribution-maintenance': {
    tint: 5,
    icon: svg(
      '<circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="8" r="2.5"/><path d="M6 8.5v7M18 10.5c0 4-6 3.5-9 5"/>',
    ),
  },
  // 研究与科学探究 — flask
  'research-scientific-inquiry': {
    tint: 4,
    icon: svg(
      '<path d="M9 3h6M10 3v5.5L5 18a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 18l-5-9.5V3"/><path d="M7.5 14h9"/>',
    ),
  },
  // 提供商、运行时与集成基础设施 — plug
  'providers-runtime-integration-infrastructure': {
    tint: 1,
    icon: svg('<path d="M9 2v6M15 2v6M6 8h12v3a6 6 0 0 1-12 0z"/><path d="M12 17v5"/>'),
  },
  // 远程控制、通知与语音输入输出 — bell
  'remote-control-notifications-voice-io': {
    tint: 3,
    icon: svg(
      '<path d="M6 9a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    ),
  },
  // 替代客户端 — monitor
  'alternative-clients': {
    tint: 5,
    icon: svg('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>'),
  },
  // 状态栏 — activity line
  'status-lines': {
    tint: 0,
    icon: svg('<path d="M3 12h4l2.5-6 4 12L16 12h5"/>'),
  },
  // 改造与定制 — sliders
  mods: {
    tint: 4,
    icon: svg(
      '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    ),
  },
  // 设计与 UI/UX — pen tool
  'design-uiux': {
    tint: 4,
    icon: svg(
      '<path d="m12 19 7-7 3 3-7 7-3-3z"/><path d="m18 13-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="m2 2 7.586 7.586"/><circle cx="11" cy="11" r="2"/>',
    ),
  },
  // 写作与文笔质量 — feather pen
  'writing-prose-quality': {
    tint: 3,
    icon: svg(
      '<path d="M20.2 3.8a6 6 0 0 0-8.5 0L5 10.5V19h8.5l6.7-6.7a6 6 0 0 0 0-8.5z"/><path d="m16 8-9.5 9.5"/><path d="M17.5 15H9"/>',
    ),
  },
  // 创意媒体 — image
  'creative-media': {
    tint: 0,
    icon: svg(
      '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="m4 18 5-5 3 3 4-4 4 4"/>',
    ),
  },
  // 基础设施与 DevOps — box
  'infrastructure-devops': {
    tint: 1,
    icon: svg(
      '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
    ),
  },
  // 安全 — shield with check
  security: {
    tint: 2,
    icon: svg(
      '<path d="M12 3 5 5.5v5.7c0 4.6 3 7.6 7 9.3 4-1.7 7-4.7 7-9.3V5.5z"/><path d="m9 11.5 2 2 4-4"/>',
    ),
  },
  // 智能体编排 — nodes
  'agent-orchestration': {
    tint: 5,
    icon: svg(
      '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="M8.2 7.2 10 15.8M15.8 7.2 14 15.8M8.5 6h7"/>',
    ),
  },
  // 技能 — sparkles
  skills: {
    tint: 0,
    icon: svg(
      '<path d="M11 3l1.6 4.4L17 9l-4.4 1.6L11 15l-1.6-4.4L5 9l4.4-1.6z"/><path d="M18.5 14l.8 2.2L21.5 17l-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/><path d="M5 15l.7 1.8L7.5 17.5l-1.8.7L5 20l-.7-1.8-1.8-.7 1.8-.7z"/>',
    ),
  },
  // 记忆与上下文持久化 — database
  'memory-context-persistence': {
    tint: 1,
    icon: svg(
      '<ellipse cx="12" cy="5.5" rx="7.5" ry="2.8"/><path d="M4.5 5.5v13c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8v-13"/><path d="M4.5 12c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8"/>',
    ),
  },
  // 可观测性与监控 — eye
  'observability-monitoring': {
    tint: 5,
    icon: svg(
      '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    ),
  },
  // 配置 — gear
  configuration: {
    tint: 2,
    icon: svg(
      '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/>',
    ),
  },
  // 测试 — test tube with check
  testing: {
    tint: 2,
    icon: svg(
      '<path d="M10 3h4M10 3v5l-4.2 9.1A2 2 0 0 0 7.6 20h8.8a2 2 0 0 0 1.8-2.9L14 8V3"/><path d="m9.5 14.5 2 2 4-4"/>',
    ),
  },
  // 代码检查 — list with checks
  linting: {
    tint: 3,
    icon: svg(
      '<path d="m3.5 6 1.5 1.5L7.5 5M11 6h10M3.5 13l1.5 1.5L7.5 12M11 13h10M3.5 20l1.5 1.5L7.5 19M11 20h10"/>',
    ),
  },
  // 多用途 — grid
  'multi-purpose': {
    tint: 4,
    icon: svg(
      '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    ),
  },
  // 列表与合集 — list
  'lists-collections': {
    tint: 1,
    icon: svg(
      '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.1" fill="currentColor" stroke="none"/><circle cx="4.5" cy="12" r="1.1" fill="currentColor" stroke="none"/><circle cx="4.5" cy="18" r="1.1" fill="currentColor" stroke="none"/>',
    ),
  },
}

const FALLBACK = {
  tint: 0,
  icon: svg(
    '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  ),
}

/** Decorative icon chip for a category slug. */
export function categoryIcon(slug: string, variant = ''): HTMLSpanElement {
  const { icon, tint } = ICONS[slug] ?? FALLBACK
  const span = document.createElement('span')
  span.className = `cat-tile-icon cat-icon-${variant} tint-${tint}`.trim()
  span.setAttribute('aria-hidden', 'true')
  span.innerHTML = icon
  return span
}
