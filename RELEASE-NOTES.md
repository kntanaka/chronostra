## Chronostra 0.1.15

- Fixed the mobile detail screen overlapping the iOS status bar by respecting both the WebView and Obsidian top safe-area insets.
- Avoided adding duplicate spacing when Obsidian already positions the workspace below the status bar.
- Added a regression test for edge-to-edge and pre-inset workspaces, including resizing and safe-area changes.

No data format changes or migration are required.
