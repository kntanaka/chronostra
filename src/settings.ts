import { PluginSettingTab, Setting, App } from 'obsidian';
import type { SettingDefinitionRender } from 'obsidian';
import type ChronostraPlugin from './main';

export type TimelineDisplay = 'year' | 'age' | 'both';

export interface ChronostraSettings {
  targetFilePath: string;
  expandedIds: string[];
  birthDate: string; // e.g. '20040706', stored locally only
  timelineDisplay: TimelineDisplay;
  timelineStartYear: number;
  timelineEndYear: number;
  showRowBorders: boolean;
  showSummaryMeta: boolean;
  zenMode: boolean;
}

/** Preserve the relationship between each setting key and its value type. */
export type SettingsChange = <K extends keyof ChronostraSettings>(key: K, value: ChronostraSettings[K]) => void;

export const DEFAULT_SETTINGS: ChronostraSettings = {
  targetFilePath: 'Future Plan.md',
  expandedIds: [],
  birthDate: '',
  timelineDisplay: 'year',
  timelineStartYear: 2025,
  timelineEndYear: 2050,
  showRowBorders: true,
  showSummaryMeta: false,
  zenMode: false,
};

type SearchableSetting = Omit<SettingDefinitionRender, 'render'> & {
  render: (setting: Setting) => void;
};

export class ChronostraSettingTab extends PluginSettingTab {
  plugin: ChronostraPlugin;

  constructor(app: App, plugin: ChronostraPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  getSettingDefinitions(): SearchableSetting[] {
    return [
      {
        name: 'Open chronostra view',
        desc: 'Dedicated table pane (ribbon icon or command palette: Open chronostra)',
        render: (setting) => {
          setting.addButton((button) =>
            button.setButtonText('Open').onClick(() => {
              void this.plugin.activateView().catch((error: unknown) => {
                console.error('Chronostra: Failed to activate view from settings', error);
              });
            })
          );
        },
      },
      {
        name: 'Target file',
        desc: 'Markdown file with a future-data code block (see examples/Future plan.md in the repo)',
        render: (setting) => {
          setting.addText((text) =>
            text
              .setPlaceholder('Future Plan.md')
              .setValue(this.plugin.settings.targetFilePath)
              .onChange(async (value) => {
                this.plugin.settings.targetFilePath = value;
                await this.plugin.saveSettings();
              })
          );
        },
      },
      {
        name: 'Birth date',
        desc: 'Used to calculate age for timeline display (stored locally only, never synced)',
        render: (setting) => {
          setting.addText((text) =>
            text
              .setPlaceholder('YYYYMMDD')
              .setValue(this.plugin.settings.birthDate)
              .onChange(async (value) => {
                this.plugin.settings.birthDate = value;
                await this.plugin.saveSettings();
              })
          );
        },
      },
      {
        name: 'Timeline display',
        desc: 'Show years or age in the timeline header',
        render: (setting) => {
          setting.addDropdown((dropdown) =>
            dropdown
              .addOption('year', 'Year')
              .addOption('age', 'Age')
              .addOption('both', 'Year (age)')
              .setValue(this.plugin.settings.timelineDisplay)
              .onChange(async (value) => {
                this.plugin.settings.timelineDisplay = value as TimelineDisplay;
                await this.plugin.saveSettings();
              })
          );
        },
      },
      {
        name: 'Timeline start year',
        desc: 'First year shown in the timeline grid',
        render: (setting) => {
          setting.addText((text) =>
            text
              .setPlaceholder('2025')
              .setValue(String(this.plugin.settings.timelineStartYear))
              .onChange(async (value) => {
                const parsed = parseInt(value, 10);
                if (Number.isNaN(parsed)) return;
                this.plugin.settings.timelineStartYear = parsed;
                if (this.plugin.settings.timelineEndYear < parsed) {
                  this.plugin.settings.timelineEndYear = parsed;
                }
                await this.plugin.saveSettings();
              })
          );
        },
      },
      {
        name: 'Timeline end year',
        desc: 'Last year shown in the timeline grid',
        render: (setting) => {
          setting.addText((text) =>
            text
              .setPlaceholder('2050')
              .setValue(String(this.plugin.settings.timelineEndYear))
              .onChange(async (value) => {
                const parsed = parseInt(value, 10);
                if (Number.isNaN(parsed)) return;
                this.plugin.settings.timelineEndYear = Math.max(
                  parsed,
                  this.plugin.settings.timelineStartYear
                );
                await this.plugin.saveSettings();
              })
          );
        },
      },
      {
        name: 'Row borders',
        desc: 'Show horizontal border lines between rows',
        render: (setting) => {
          setting.addToggle((toggle) =>
            toggle
              .setValue(this.plugin.settings.showRowBorders)
              .onChange(async (value) => {
                this.plugin.settings.showRowBorders = value;
                await this.plugin.saveSettings();
              })
          );
        },
      },
      {
        name: 'Summary meta',
        desc: 'Show summary text like item, in-progress, done, and note counts',
        render: (setting) => {
          setting.addToggle((toggle) =>
            toggle
              .setValue(this.plugin.settings.showSummaryMeta)
              .onChange(async (value) => {
                this.plugin.settings.showSummaryMeta = value;
                await this.plugin.saveSettings();
              })
          );
        },
      },
    ];
  }

  /** Obsidian before 1.13 renders the same definitions through the legacy API. */
  display(): void {
    this.containerEl.empty();
    for (const definition of this.getSettingDefinitions()) {
      const setting = new Setting(this.containerEl)
        .setName(definition.name)
        .setDesc(definition.desc ?? '');
      definition.render(setting);
    }
  }
}
