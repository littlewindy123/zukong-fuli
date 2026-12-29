// The standalone page and the public replay share ?lang=zh and ?lang=en.
const words = {
  studio: ['足型工作室', 'Foot Studio'],
  undo: ['撤销', 'Undo'],
  redo: ['重做', 'Redo'],
  reset: ['重置', 'Reset'],
  resetAll: ['重置全部', 'Reset all'],
  save: ['导出图片', 'Export'],
  exportPNG: ['导出 PNG 图片', 'Export PNG'],
  viewport: ['可旋转的三维足部模型', 'Interactive 3D foot model'],
  left: ['左足', 'Left'],
  right: ['右足', 'Right'],
  detail: ['聚焦足趾', 'Frame toes'],
  orbit: ['旋转视角', 'Orbit'],
  pan: ['平移视图', 'Pan'],
  fit: ['视图居中', 'Frame all'],
  wire: ['网格叠加', 'Wireframe'],
  spin: ['自动旋转', 'Auto-rotate'],
  free: ['自由', 'Free'],
  top: ['俯视', 'Top'],
  inner: ['内侧', 'Inner'],
  outer: ['外侧', 'Outer'],
  sole: ['足底', 'Sole'],
  drag: ['拖动旋转', 'Drag to orbit'],
  zoom: ['滚轮缩放', 'Scroll to zoom'],
  move: ['右键平移', 'Right-drag to pan'],
  transport: ['动作预览', 'Animation preview'],
  play: ['播放动作', 'Play animation'],
  pause: ['暂停动作', 'Pause animation'],
  clip: ['五趾屈伸', 'Toe flexion'],
  timeline: ['动作时间', 'Timeline'],
  seconds: ['秒', 'seconds'],
  rig: ['关节', 'Joints'],
  rigHelp: ['显示五趾的运动链', 'Show toe joints'],
  shape: ['足型调整', 'Shape'],
  clear: ['重置本页', 'Reset tab'],
  body: ['整体', 'Foot'],
  toes: ['足趾', 'Toes'],
  look: ['外观', 'Appearance'],
  study: ['回勾示例', 'Curl study'],
  presets: ['基础脚型', 'Presets'],
  egyptian: ['埃及型', 'Egyptian'],
  greek: ['希腊型', 'Greek'],
  roman: ['罗马型', 'Roman'],
  clayHint: ['切回日光或暮蓝可调整材质', 'Switch to Daylight or Dusk to edit materials'],
  restoreDaylight: ['恢复日光', 'Use Daylight'],
  lighting: ['预览模式', 'Preview mode'],
  daylight: ['日光', 'Daylight'],
  midnight: ['暮蓝', 'Dusk'],
  clay: ['白模', 'Clay'],
  skin: ['模型肤色', 'Skin tone'],
  pattern: ['甲面图案', 'Nail design'],
  solid: ['纯色', 'Solid'],
  french: ['法式', 'French'],
  moon: ['星月', 'Lunar'],
  nail: ['趾甲颜色', 'Nail color'],
  proportions: ['整体比例', 'Proportions'],
  individual: ['单趾调整', 'Individual toes'],
  length: ['足长', 'Foot length'],
  width: ['前掌宽度', 'Forefoot width'],
  arch: ['足弓高度', 'Arch height'],
  rise: ['脚背高度', 'Instep height'],
  anklePadding: ['脚踝粗细', 'Ankle width'],
  toesLength: ['整体趾长', 'Toe length'],
  toesFullness: ['足趾粗细', 'Toe thickness'],
  toeGapScale: ['趾间距', 'Toe spacing'],
  bigtoeLength: ['拇趾长度', 'Big toe length'],
  indextoeLength: ['第二趾长度', 'Second toe length'],
  middletoeLength: ['第三趾长度', 'Third toe length'],
  ringtoeLength: ['第四趾长度', 'Fourth toe length'],
  littletoeLength: ['小趾长度', 'Little toe length'],
  finish: ['表面光泽', 'Gloss'],
  footFat: ['整体饱满度', 'Fullness'],
  heelPadding: ['足跟饱满度', 'Heel fullness'],
  ballPadding: ['前掌饱满度', 'Forefoot fullness'],
  webgl: ['此视图需要 WebGL 2。请在桌面 Chrome 或 Edge 中开启图形加速后重新打开。', 'This view requires WebGL 2. Enable hardware acceleration in Chrome or Edge and reopen the page.'],
  rigSuffix: ['示意', ''],
}

let language = Number(new URLSearchParams(location.search).get('lang') === 'en')
export const t = key => words[key][language]

function label(el, text) {
  if (el.tagName === 'BUTTON') el.title = el.dataset.key ? text + ' (' + el.dataset.key + ')' : text
  el.setAttribute('aria-label', text)
}

// Only translate marked text nodes. Sliders, SVGs and keyboard focus stay intact.
export function translate(root) {
  for (const el of root.querySelectorAll('[data-text]')) {
    el.textContent = t(el.dataset.text)
    const button = el.closest('button:not([data-label])')
    if (button) label(button, el.textContent)
  }
  for (const el of root.querySelectorAll('[data-label]')) {
    const suffix = el.dataset.index === undefined ? '' : ' ' + (Number(el.dataset.index) + 1)
    label(el, t(el.dataset.label) + suffix)
  }
}

export function setupLanguage(onChange) {
  const button = document.getElementById('lang')
  function apply() {
    document.documentElement.lang = language ? 'en' : 'zh-CN'
    document.title = 'Forma · ' + t('studio')
    button.lang = language ? 'zh-CN' : 'en'
    button.textContent = language ? '简中' : 'EN'
    label(button, language ? '切换到简体中文' : 'Switch to English')
    translate(document)
  }
  button.onclick = () => {
    language = 1 - language
    apply()
    onChange?.()
    if (location.protocol === 'https:' || location.protocol === 'http:') {
      const url = new URL(location.href)
      url.searchParams.set('lang', language ? 'en' : 'zh')
      history.replaceState(history.state, '', url)
    }
  }
  apply()
}
