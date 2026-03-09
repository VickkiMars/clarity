# Clarify

A Chrome extension that reformats AI chat responses into swipeable dark-themed cards, making long markdown outputs easier to read and navigate.

## What it does

Clarify watches for completed responses on supported AI chat sites and splits the markdown content at each heading into individual cards. Cards are displayed in a horizontally scrollable row by default, with a toggle to switch to a vertical stack.

## Supported sites

Built-in support for **ChatGPT**, **Claude**, and **Gemini**. Additional sites can be added from the extension popup.

## Layout

- **Horizontal** — cards scroll left/right; navigate with touchpad swipe, mouse wheel, or touch
- **Vertical** — cards stack top-to-bottom; toggle with the button above each response

## Installation

1. Go to `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked** and select this folder

## Adding a site

Click the Clarify toolbar icon, enter a domain (e.g. `perplexity.ai`), and press **Add**. The extension activates on that site immediately.

## Files

| File | Purpose |
|---|---|
| `content.js` | Detects responses, injects cards and controls |
| `mdutils.js` | Splits HTML at headings and wraps sections in card divs |
| `styles.css` | Dark neumorphic card theme, layout classes |
| `popup.html/js/css` | Settings UI for managing allowed sites |
| `manifest.json` | Extension manifest (MV3) |
