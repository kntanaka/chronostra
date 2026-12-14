import assert from 'node:assert/strict';
import { build } from 'esbuild';

// Deliberately use a pre-1.13 host: no declarative methods on PluginSettingTab.
// Render the new definitions separately to exercise both host entry points.
const mock = `
export const rows = [];
export class PluginSettingTab { containerEl = { empty() { rows.length = 0; } }; }
export class Setting {
  constructor() { rows.push(this); }
  setName(name) { this.name = name; return this; }
  setDesc(desc) { this.desc = desc; return this; }
  addText(fn) { return this.add(fn); }
  addToggle(fn) { return this.add(fn); }
  addDropdown(fn) { return this.add(fn); }
  addButton(fn) { return this.add(fn); }
  add(fn) {
    const control = {
      setPlaceholder() { return this; }, setValue(value) { this.value = value; return this; },
      addOption() { return this; }, setButtonText() { return this; },
      onChange(fn) { this.change = fn; return this; }, onClick(fn) { this.click = fn; return this; },
    };
    this.control = control; fn(control); return this;
  }
}
`;
const result = await build({
  stdin: { contents: "export * from './src/settings'; export { rows, Setting } from 'obsidian';", resolveDir: process.cwd() },
  bundle: true, platform: 'node', format: 'esm', write: false,
  plugins: [{ name: 'settings-host', setup(b) {
    b.onResolve({ filter: /^obsidian$/ }, () => ({ path: 'obsidian', namespace: 'test-host' }));
    b.onLoad({ filter: /.*/, namespace: 'test-host' }, () => ({ contents: mock, loader: 'js' }));
  } }],
});
const { ChronostraSettingTab, DEFAULT_SETTINGS, rows, Setting } = await import(
  `data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`
);
for (const mode of ['declarative', 'legacy']) {
  let saves = 0, opens = 0;
  const plugin = { settings: structuredClone(DEFAULT_SETTINGS),
    async saveSettings() { saves++; }, async activateView() { opens++; } };
  const tab = new ChronostraSettingTab({}, plugin);
  rows.length = 0;
  const definitions = tab.getSettingDefinitions();
  assert.equal(rows.length, 0, 'Search indexing must not render UI or save settings');
  assert.equal(saves, 0);
  assert.equal(definitions.length, 8);
  assert.ok(definitions.every(d => d.name && d.desc));
  if (mode === 'legacy') tab.display();
  else for (const d of definitions) d.render(new Setting().setName(d.name).setDesc(d.desc));
  assert.equal(rows.length, 8);
  const control = name => rows.find(r => r.name === name).control;
  await control('Target file').change('Plans.md');
  await control('Birth date').change('20040706');
  await control('Timeline display').change('both');
  await control('Timeline start year').change('2060');
  assert.equal(plugin.settings.timelineEndYear, 2060);
  await control('Timeline end year').change('2050');
  assert.equal(plugin.settings.timelineEndYear, 2060);
  await control('Timeline start year').change('invalid');
  await control('Row borders').change(false);
  await control('Summary meta').change(true);
  control('Open chronostra view').click();
  assert.equal(opens, 1);
  assert.equal(saves, 7);
  assert.equal(plugin.settings.targetFilePath, 'Plans.md');
  assert.equal(plugin.settings.birthDate, '20040706');
  assert.equal(plugin.settings.timelineDisplay, 'both');
  assert.equal(plugin.settings.showRowBorders, false);
  assert.equal(plugin.settings.showSummaryMeta, true);
}
console.log('Settings: searchable definitions and legacy rendering preserve all controls and persistence.');
