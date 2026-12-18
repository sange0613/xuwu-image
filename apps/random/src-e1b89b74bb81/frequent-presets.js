// 常用封面模板。按收到的先后顺序追加，已有模板的编号保持不变。
// 字段、图层和测试说明见 常用封面模板.md。
const designs = [
]

export const frequentPresets = designs.map(design => ({
  font: 'auto',
  ...design,
  source: 'recommendation',
  group: '常用封面模板',
  composition: design.id,
  fields: Object.keys(design.copy),
  photoCount: new Set(design.elements.filter(item => item.type === 'photo').map(item => item.slot ?? 0)).size,
}))
