const snapshot = {
  "date": "2026-12-22",
  "data": {
    "anchor": {
      "trials": {
        "Chrome": [
          "Chrome 110",
          "Chromium 110 소스에서 실험 플래그를 확인했습니다.",
          "https://raw.githubusercontent.com/chromium/chromium/110.0.5481.77/third_party/blink/renderer/platform/runtime_enabled_features.json5"
        ],
        "Firefox": [
          "Nightly · 145",
          "Firefox 145 소스에 Nightly 전용 활성화 조건이 있습니다.",
          "https://raw.githubusercontent.com/mozilla-firefox/firefox/FIREFOX_145_0_RELEASE/modules/libpref/init/StaticPrefList.yaml"
        ],
        "Safari": [
          "STP 플래그",
          "Safari Technology Preview에서 확인된 기록입니다.",
          "https://webkit.org/blog/16458/announcing-interop-2025/"
        ]
      },
      "name": "CSS Anchor Positioning",
      "category": "레이아웃",
      "description": "다른 요소를 기준으로 툴팁이나 팝오버의 위치를 지정할 수 있어요.",
      "history": [
        [
          "2021-02-08",
          "다른 요소를 기준으로 배치하는 방법 논의",
          "https://github.com/w3c/csswg-drafts/issues/5952"
        ],
        [
          "2022-05-17",
          "CSS Anchor Positioning 제안 소개",
          "https://github.com/w3c/csswg-drafts/issues/7282"
        ],
        [
          "2022-09-16",
          "편집 초안 작성 의결 기록",
          "https://github.com/w3c/csswg-drafts/issues/7282#issuecomment-1249591201"
        ],
        [
          "2023-06-29",
          "조사한 발행본에서 문법 확인",
          "https://www.w3.org/TR/2023/WD-css-anchor-position-1-20230629/"
        ],
        [
          "2022-05-13",
          "CSS Anchor Positioning · ChromeStatus 등록",
          "https://chromestatus.com/feature/5124922471874560"
        ]
      ],
      "events": [
        [
          "2024-05-14",
          "Chrome 125에서 anchor-name 지원 시작",
          "https://github.com/mdn/browser-compat-data/tree/main/css",
          "browser"
        ],
        [
          "2026-01-13",
          "Firefox 147에서 anchor-name 지원 시작",
          "https://github.com/mdn/browser-compat-data/tree/main/css",
          "browser"
        ],
        [
          "2025-09-15",
          "Safari 26에서 anchor-name 지원 시작",
          "https://github.com/mdn/browser-compat-data/tree/main/css",
          "browser"
        ],
        [
          "2026-11-03",
          "Chrome 157에서 position-visibility: anchor-valid 지원 시작",
          "https://github.com/mdn/browser-compat-data/tree/main/css",
          "browser"
        ],
        [
          "2026-12-08",
          "Firefox 162에서 position-visibility: anchor-valid 지원 시작",
          "https://github.com/mdn/browser-compat-data/tree/main/css",
          "browser"
        ],
        [
          "2026-09-14",
          "Safari 27에서 position-visibility: anchor-valid 지원 시작",
          "https://github.com/mdn/browser-compat-data/tree/main/css",
          "browser"
        ],
        [
          "2026-12-08",
          "Baseline Newly available 도달",
          "https://api.webstatus.dev/v1/features/anchor-positioning",
          "low"
        ]
      ],
      "support": [
        [
          "Chrome",
          "157",
          96.3
        ],
        [
          "Firefox",
          "162",
          82.5
        ],
        [
          "Safari",
          "27",
          92.6
        ]
      ],
      "spec": "https://drafts.csswg.org/css-anchor-position-1/#anchoring",
      "url": "https://api.webstatus.dev/v1/features/anchor-positioning",
      "usage": "11.041"
    },
    "balance": {
      "trials": {
        "Chrome": [
          "Chrome 113",
          "Chromium 113 소스에서 실험 플래그를 확인했습니다.",
          "https://raw.githubusercontent.com/chromium/chromium/113.0.5672.63/third_party/blink/renderer/platform/runtime_enabled_features.json5"
        ],
        "Firefox": [
          "Nightly · 120",
          "Firefox 120 소스에 Nightly 전용 활성화 조건이 있습니다.",
          "https://raw.githubusercontent.com/mozilla-firefox/firefox/FIREFOX_120_0_RELEASE/modules/libpref/init/StaticPrefList.yaml"
        ],
        "Safari": null
      },
      "name": "text-wrap: balance",
      "category": "타이포그래피",
      "description": "여러 줄로 나뉜 제목의 줄 길이를 고르게 맞출 수 있어요.",
      "history": [
        [
          "2013-01-30",
          "Adobe의 Balance Text 제안",
          "https://lists.w3.org/Archives/Public/www-style/2013Jan/0597.html"
        ],
        [
          "2015-09-22",
          "조사한 발행본에서 문법 확인",
          "https://www.w3.org/TR/2015/WD-css-text-4-20150922/"
        ]
      ],
      "events": [
        [
          "2023-05-30",
          "Chrome 114에서 지원 시작",
          "https://github.com/mdn/browser-compat-data/tree/main/css",
          "browser"
        ],
        [
          "2023-12-19",
          "Firefox 121에서 지원 시작",
          "https://github.com/mdn/browser-compat-data/tree/main/css",
          "browser"
        ],
        [
          "2024-05-13",
          "Safari 17.5에서 지원 시작",
          "https://github.com/mdn/browser-compat-data/tree/main/css",
          "browser"
        ],
        [
          "2024-05-13",
          "Baseline Newly available 도달",
          "https://api.webstatus.dev/v1/features/text-wrap-balance",
          "low"
        ],
        [
          "2026-11-13",
          "Baseline Widely available 도달",
          "https://api.webstatus.dev/v1/features/text-wrap-balance",
          "high"
        ]
      ],
      "support": [
        [
          "Chrome",
          "114",
          67.6
        ],
        [
          "Firefox",
          "121",
          73
        ],
        [
          "Safari",
          "17.5",
          59.5
        ]
      ],
      "spec": "https://drafts.csswg.org/css-text-4/#valdef-text-wrap-style-balance",
      "url": "https://api.webstatus.dev/v1/features/text-wrap-balance",
      "usage": "4.097"
    },
    "sibling": {
      "trials": {
        "Chrome": [
          "Chrome 137",
          "Chromium 137 소스에서 실험 플래그를 확인했습니다.",
          "https://raw.githubusercontent.com/chromium/chromium/137.0.7151.55/third_party/blink/renderer/platform/runtime_enabled_features.json5"
        ],
        "Firefox": [
          "Nightly · 153",
          "Firefox 153 소스에 Nightly 전용 활성화 조건이 있습니다.",
          "https://raw.githubusercontent.com/mozilla-firefox/firefox/FIREFOX_153_0_RELEASE/modules/libpref/init/StaticPrefList.yaml"
        ],
        "Safari": [
          "STP 플래그",
          "Safari Technology Preview에서 확인된 기록입니다.",
          "https://bugs.webkit.org/show_bug.cgi?id=294895"
        ]
      },
      "name": "sibling-index()",
      "category": "함수",
      "description": "형제 요소 중 현재 요소가 몇 번째인지 CSS에서 읽을 수 있어요.",
      "history": [
        [
          "2017-10-13",
          "형제 요소의 순서를 구하는 함수 논의",
          "https://github.com/w3c/csswg-drafts/issues/1869"
        ],
        [
          "2019-12-04",
          "sibling-count()와 sibling-index() 제안",
          "https://github.com/w3c/csswg-drafts/issues/4559"
        ],
        [
          "2023-07-19",
          "CSS Values 5에 추가하기로 의결한 기록",
          "https://github.com/w3c/csswg-drafts/issues/4559#issuecomment-1642880894"
        ],
        [
          "2024-09-03",
          "조사한 발행본에서 문법 확인",
          "https://www.w3.org/TR/2024/WD-css-values-5-20240903/"
        ],
        [
          "2025-02-27",
          "CSS sibling-index() and sibling-count() · ChromeStatus 등록",
          "https://chromestatus.com/feature/6225478530367488"
        ]
      ],
      "events": [
        [
          "2025-06-24",
          "Chrome 138에서 지원 시작",
          "https://github.com/mdn/browser-compat-data/tree/main/css",
          "browser"
        ],
        [
          "2026-08-18",
          "Firefox 154에서 지원 시작",
          "https://github.com/mdn/browser-compat-data/tree/main/css",
          "browser"
        ],
        [
          "2025-12-12",
          "Safari 26.2에서 지원 시작",
          "https://github.com/mdn/browser-compat-data/tree/main/css",
          "browser"
        ],
        [
          "2026-08-18",
          "Baseline Newly available 도달",
          "https://api.webstatus.dev/v1/features/sibling-count",
          "low"
        ]
      ],
      "support": [
        [
          "Chrome",
          "138",
          91.3
        ],
        [
          "Firefox",
          "154",
          34.8
        ],
        [
          "Safari",
          "26.2",
          60.9
        ]
      ],
      "spec": "https://drafts.csswg.org/css-values-5/#tree-counting",
      "url": "https://api.webstatus.dev/v1/features/sibling-count",
      "usage": "0.091"
    },
    "has": {
      "trials": {
        "Chrome": [
          "Chrome 101",
          "Chromium 101 소스에서 실험 플래그를 확인했습니다.",
          "https://raw.githubusercontent.com/chromium/chromium/101.0.4951.41/third_party/blink/renderer/platform/runtime_enabled_features.json5"
        ],
        "Firefox": [
          "Firefox 103",
          "Firefox 103의 설정 플래그가 과거 호환성 기록에 남아 있습니다.",
          "https://github.com/mdn/browser-compat-data/commit/bbd7f7616a622c0326b65bac15ca2e301c46765e"
        ],
        "Safari": [
          "STP 137",
          "Safari Technology Preview에서 확인된 기록입니다.",
          "https://webkit.org/blog/13096/css-has-pseudo-class/"
        ]
      },
      "name": ":has()",
      "category": "선택자",
      "description": "특정 자식이나 형제 요소가 있는 요소를 선택할 수 있어요.",
      "history": [
        [
          "1999-11-30",
          "부모 선택자에 대한 선행 논의",
          "https://lists.w3.org/Archives/Public/www-style/1999Nov/0241.html"
        ],
        [
          "2014-01-27",
          ":has() 문법 논의",
          "https://lists.w3.org/Archives/Public/www-style/2014Jan/0607.html"
        ],
        [
          "2014-02-19",
          ":has() 채택 의결",
          "https://lists.w3.org/Archives/Public/www-style/2014Feb/0617.html"
        ],
        [
          "2018-02-01",
          "조사한 발행본에서 문법 확인",
          "https://www.w3.org/TR/2018/WD-selectors-4-20180201/"
        ],
        [
          "2021-05-11",
          ":has() pseudo class · ChromeStatus 등록",
          "https://chromestatus.com/feature/5794378545102848"
        ]
      ],
      "events": [
        [
          "2022-09-02",
          "Chrome 105에서 지원 시작",
          "https://github.com/mdn/browser-compat-data/tree/main/css",
          "browser"
        ],
        [
          "2023-12-19",
          "Firefox 121에서 지원 시작",
          "https://github.com/mdn/browser-compat-data/tree/main/css",
          "browser"
        ],
        [
          "2022-03-14",
          "Safari 15.4에서 지원 시작",
          "https://github.com/mdn/browser-compat-data/tree/main/css",
          "browser"
        ],
        [
          "2023-12-19",
          "Baseline Newly available 도달",
          "https://api.webstatus.dev/v1/features/has",
          "low"
        ],
        [
          "2026-06-19",
          "Baseline Widely available 도달",
          "https://api.webstatus.dev/v1/features/has",
          "high"
        ]
      ],
      "support": [
        [
          "Chrome",
          "105",
          94.7
        ],
        [
          "Firefox",
          "121",
          98.9
        ],
        [
          "Safari",
          "15.4",
          89.5
        ]
      ],
      "spec": "https://drafts.csswg.org/selectors-4/#relational",
      "url": "https://api.webstatus.dev/v1/features/has",
      "usage": "57.548"
    },
    "nesting": {
      "trials": {
        "Chrome": [
          "Chrome 110",
          "Chromium 110 소스에서 실험 플래그를 확인했습니다.",
          "https://raw.githubusercontent.com/chromium/chromium/110.0.5481.77/third_party/blink/renderer/platform/runtime_enabled_features.json5"
        ],
        "Firefox": [
          "Nightly · 115",
          "Firefox 115 소스에 Nightly 전용 활성화 조건이 있습니다.",
          "https://raw.githubusercontent.com/mozilla-firefox/firefox/FIREFOX_115_0_RELEASE/modules/libpref/init/StaticPrefList.yaml"
        ],
        "Safari": [
          "STP 162",
          "Safari Technology Preview에서 확인된 기록입니다.",
          "https://webkit.org/blog/13813/try-css-nesting-today-in-safari-technology-preview/"
        ]
      },
      "name": "CSS Nesting",
      "category": "문법",
      "description": "스타일 규칙 안에 다른 규칙을 중첩해 선택자의 반복을 줄일 수 있어요.",
      "history": [
        [
          "2012-01-09",
          "선택자 중첩에 대한 선행 논의",
          "https://lists.w3.org/Archives/Public/www-style/2012Jan/0382.html"
        ],
        [
          "2018-07-05",
          "편집 초안 작성 의결 기록",
          "https://github.com/w3c/csswg-drafts/issues/998#issuecomment-402672406"
        ],
        [
          "2021-08-31",
          "조사한 발행본에서 문법 확인",
          "https://www.w3.org/TR/2021/WD-css-nesting-1-20210831/"
        ],
        [
          "2023-10-02",
          "Relaxed CSS Nesting · ChromeStatus 등록",
          "https://chromestatus.com/feature/5070369895743488"
        ],
        [
          "2022-10-03",
          "CSS Nesting · ChromeStatus 등록",
          "https://chromestatus.com/feature/5800613594529792"
        ]
      ],
      "events": [
        [
          "2023-12-05",
          "Chrome 120에서 지원 시작",
          "https://github.com/mdn/browser-compat-data/tree/main/css",
          "browser"
        ],
        [
          "2023-04-04",
          "Chrome 112에서 부분 지원 시작",
          "https://github.com/mdn/browser-compat-data/tree/main/css",
          "browser"
        ],
        [
          "2023-08-29",
          "Firefox 117에서 지원 시작",
          "https://github.com/mdn/browser-compat-data/tree/main/css",
          "browser"
        ],
        [
          "2023-12-11",
          "Safari 17.2에서 지원 시작",
          "https://github.com/mdn/browser-compat-data/tree/main/css",
          "browser"
        ],
        [
          "2023-05-18",
          "Safari 16.5에서 부분 지원 시작",
          "https://github.com/mdn/browser-compat-data/tree/main/css",
          "browser"
        ],
        [
          "2023-12-11",
          "Baseline Newly available 도달",
          "https://api.webstatus.dev/v1/features/nesting",
          "low"
        ],
        [
          "2026-06-11",
          "Baseline Widely available 도달",
          "https://api.webstatus.dev/v1/features/nesting",
          "high"
        ]
      ],
      "support": [
        [
          "Chrome",
          "120",
          98
        ],
        [
          "Firefox",
          "117",
          100
        ],
        [
          "Safari",
          "17.2",
          96.1
        ]
      ],
      "spec": "https://drafts.csswg.org/css-nesting-1/",
      "url": "https://api.webstatus.dev/v1/features/nesting",
      "usage": "9.612"
    }
  }
}
