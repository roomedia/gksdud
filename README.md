# gksdud (한영)

Korean-English keyboard layout converter for Claude Code. Auto-detects wrong IME input and provides bidirectional QWERTY ↔ Hangul conversion.

## Install

```bash
# Add marketplace (if not already added)
/plugin marketplace add https://github.com/roomedia/roomedia-plugins

# Install
/plugin install gksdud
```

## What it does

A `UserPromptSubmit` hook watches every prompt. When it detects a keyboard layout mismatch, it injects the corrected text as context so Claude can understand your intent.

| You typed | Converted | What happened |
|-----------|-----------|---------------|
| `ㅠㅕㅇ요` | `buddy` | Korean mode → meant English |
| `ㅡ먀ㅜㅁㅊ샤퍄쇼` | `MainActivity` | Korean mode → meant class name |
| `dhkswjs` | `완전` | English mode → meant Korean |

**Both directions are covered:**
- Korean → QWERTY (한글 자모를 영문 키로 변환)
- QWERTY → Korean (영문 키를 한글 음절로 조합)

Claude reads the conversion and decides which version the user intended.

## Usage

Just type naturally — the hook runs automatically on every prompt. No slash command needed for conversion.

### Layout configuration

```bash
/gksdud              # Show current layout
/gksdud sebeolsik    # Switch layout (if supported)
```

### Configuration

Copy `config.example.json` to `config.json` to customize:

```bash
cp config.example.json config.json
```

```json
{
  "layout": "dubeolsik"
}
```

If `config.json` doesn't exist, defaults to `dubeolsik` (두벌식).

## Supported layouts

- **dubeolsik** (두벌식) — standard Korean keyboard layout

### Adding a layout

Add a new entry to `LAYOUTS` in `hooks/gksdud-convert.js`:

```javascript
LAYOUTS.sebeolsik = {
  name: '세벌식',
  initialToKey: { /* 초성 → QWERTY key */ },
  medialToKey:  { /* 중성 → QWERTY key(s) */ },
  finalToKey:   { /* 종성 → QWERTY key(s) */ },
  jamoToKey:    { /* 호환자모 → QWERTY key(s) */ }
};
```

## Limitations

- **`/` slash commands** — Claude Code parses these before hooks run. Claude sees the conversion and invokes the intended skill on your behalf.
- **`@` file references** — interactive autocomplete bypasses hooks. Claude reads the conversion and locates the file directly.

## License

MIT
