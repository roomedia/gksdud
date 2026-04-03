---
name: gksdud
description: 한영 키보드 레이아웃 변환. 한글 입력 상태에서 친 영문을 자동 감지/변환. /gksdud 또는 /한영 으로 레이아웃 설정 변경.
user_invocable: true
---

# gksdud (한영)

키보드 레이아웃 변환 스킬. 한글 모드에서 영문을 치면 자동으로 QWERTY 변환을 제공한다.

## 작동 방식

1. `UserPromptSubmit` 훅이 모든 사용자 입력을 감시
2. 한글 문자가 포함된 경우 현재 레이아웃 기준으로 QWERTY 변환
3. 변환 결과가 `additionalContext`로 주입됨
4. **변환 결과에서 의미 있는 영문이 보이면** → 사용자가 한영 전환을 깜빡한 것. 변환된 영문을 의도로 해석
5. **변환 결과가 무의미한 영문 나열이면** → 원문 한국어가 진짜 의도. 변환 무시

## 변환 예시

| 한글 입력 | QWERTY 변환 | 판단 |
|-----------|-------------|------|
| `ㅠㅕㅇ요` | `buddy` | 의미 있는 영문 → 영문 의도 |
| `ㅡ먀ㅜㅁㅊ샤퍄쇼` | `MainActivity` | 클래스명 → 영문 의도 |
| `/ㄴㄷㅈ` | `/new` | 슬래시 커맨드 → 영문 의도 |
| `@ㄱㄷㅁㅇㅡㄷ` | `@README` | 파일 참조 → 영문 의도 |
| `이 파일 수정해줘` | `dl vkdlf tnwjdgoWn` | 무의미 → 한국어 원문이 의도 |

## /gksdud 호출 시 동작

사용자가 `/gksdud` (또는 한글 모드에서 `/한영`)을 호출하면:

### 인자 없이: 상태 확인
현재 레이아웃과 지원 레이아웃 목록을 보여줌.
- `~/.claude/skills/gksdud/config.json` 읽어서 현재 layout 확인
- 지원 목록: dubeolsik (두벌식)
- 향후 추가 가능: sebeolsik (세벌식), cheonjiin (천지인), qwertz (QWERTZ) 등

### 인자와 함께: 레이아웃 변경
`/gksdud <layout>` — config.json의 layout 값을 변경.

예: `/gksdud sebeolsik` → config.json을 `{"layout": "sebeolsik"}`으로 수정.
단, 해당 레이아웃이 `hooks/gksdud-convert.js`의 LAYOUTS에 정의되어 있어야 함.
없는 레이아웃 요청 시 사용자에게 안내하고, 추가 방법을 알려줌.

## 설치 방법

### 1. 스킬 디렉토리 복사
```bash
cp -r gksdud ~/.claude/skills/
chmod +x ~/.claude/skills/gksdud/hooks/gksdud-convert.js
```

### 2. settings.json에 훅 등록
`~/.claude/settings.json` → `hooks.UserPromptSubmit` 배열에 추가:
```json
{
  "matcher": "",
  "hooks": [
    {
      "type": "command",
      "command": "node \"$HOME/.claude/skills/gksdud/hooks/gksdud-convert.js\"",
      "timeout": 3
    }
  ]
}
```

## 한계

- **`/` 슬래시 커맨드**: Claude Code가 훅보다 먼저 파싱하므로 자동 실행 불가.
  → Claude가 변환 결과를 보고 해당 스킬을 **대신 호출**.
- **`@` 파일 참조**: 인터랙티브 자동완성이라 훅 개입 불가.
  → Claude가 변환 결과로 **파일을 직접 찾아 읽음**.

## 레이아웃 추가 방법

`hooks/gksdud-convert.js`의 `LAYOUTS` 객체에 새 레이아웃 추가:

```javascript
LAYOUTS.sebeolsik = {
  name: '세벌식',
  initialToKey: { /* 초성 → QWERTY key */ },
  medialToKey:  { /* 중성 → QWERTY key(s) */ },
  finalToKey:   { /* 종성 → QWERTY key(s) */ },
  jamoToKey:    { /* 호환자모 → QWERTY key(s) */ }
};
```

각 테이블은 해당 레이아웃에서 한글 자모가 물리적으로 어떤 QWERTY 키에 배치되는지를 정의한다.
