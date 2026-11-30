# 專案筆記

## 每次修改都要另存日期副本（使用者要求）

改完檔案、驗證通過後，把**這次改過的檔案**傳給：

```
node tools/_dated_copy.js js/teacher.js cloud/leaderboard.gs ...
```

會複製成 `版本備份/YYYY-MM-DD/<原路徑>/<檔名>_YYYY-MM-DD.<副檔名>`（台北時間；同一天再存會覆蓋成當天最新版）。
原檔名不改（index.html 靠原檔名載入）。`版本備份/` 已加進 .gitignore。不給參數會抓 git 所有未提交的改動。

## 本機測試

- `node _srv.js` → http://localhost:8765（fetch 才能讀 `data/*.json`）。
- 直接用檔案總管雙擊 `index.html`（file://）也能玩：檢測卷與派對消息會改用 `<script>` 載入 `data/site-data.js`（fetch 在 file:// 會被瀏覽器擋掉）。

## data/site-data.js（產生的檔案，勿手編）

`data/exam-index.json`、其列出的 `by-*.json`、或 `data/party-news.json` 更新後，要重跑：

```
node tools/_pack_data.js
```

產生 `data/site-data.js`（`window.MF_SITE_EXAMS` + `window.MF_PARTY_NEWS`），並一起部署／同步到 OneDrive，file:// 開啟的裝置才拿得到新考卷。

## 驗證檢測卷載入

```
node _srv.js &        # 先開伺服器
node tools/_check_exams.js   # 用無頭 Chrome 測 http:// 與 file:// 三種開法
```

預期：每種開法都 `exams:72`、`papersShown:69`、`news:3`。

## 老師專區頁（teacher.html）

- `teacher.html` 是獨立頁面（老師直接開網址，不用進遊戲），載入 `js/gas-config.js`（與遊戲共用的 GAS 設定/傳送）、`data/level-names.js`、`js/teacher-page.js`（shim：`$`/modal/toast/sfx/ST/advLv/名稱表），最後載 `js/teacher.js` 重用整個老師專區介面。
- `data/level-names.js` 是產生的檔案（勿手編）：關卡 AREAS、題庫 BANK_BY、徽章 MCAT/ZCAT 的中文名稱。關卡或題庫有改動時，開著 `node _srv.js` 重跑 `node tools/_dump_names.js`。
- 驗證：`node tools/_check_tpage.js`（mock gasSend 跑完整流程）。

## 帳號與金鑰

- 新裝置第一次開啟 → `lbLogin(1)` 登入閘（建立角色／金鑰找回／帳號密碼）。
- 建好角色 → `lbIssueKey()` 自動 `bind` 領取登入碼並顯示，同時 `syTick('bind')` 把整份存檔上傳 GAS。
- 已領金鑰後 `ST.lbCode` 有值；`welcomeGate` 對沒有金鑰的舊帳號會顯示「領取金鑰」。
- `node tools/_check_login.js` 用 mock 的 gasSend 驗證整條流程（不會動到真的雲端）。

## 依單元套用工具（js/math-tools.js 結尾的 `UNIT_TOOLS`）

- 每個單元（`年級-單元`，取自 `BANK_BY[id].group` 開頭）列出可用工具 `fam`；挑到單元外的工具會改用單元工具，換玩法與工具箱推薦也只留單元內的工具。
- `strict: 1`（5-2、6-1、6-3）：連題目自帶的積木配圖也不加，一律用單元工具當主要互動。因數倍數單元依題意挑工具（`UNIT_PICK_FM`），數字太大會改用短除法板（`unitFmFit`）。
- 多空格題每一格的計算小幫手（`mdSlotGo`）不受影響。
- 檢查：`node tools/_probe_unit_tools.js [年級,...]` 開無頭 Chrome 跑每一題，結果寫到 `tools/results/_unit_tools.json`（每題的主要工具 `mx`／`tb` 與換玩法 `games`）。

## 圖片裁切工具（LINE 貼圖裁切器，使用者指定）

- `node tools/_linecut.js <圖> [--cols=N --rows=M --out=WxH --margin=N --tol=N --nobg --notrim --auto --prefix=x --outdir=d --fmt=webp]` — 驅動 `tools/linecut/sticker.html`（xxsunxxsun.github.io/line-Cut_Picture 同款演算法）：格線/自動偵測貼圖、智慧置中、邊緣去背+容許度、輸出 webp/png。
- 使用者的整張貼圖大圖預設用這個切；需先開 `node _srv.js`。

## 世界編輯器・主題換裝（js/theme.js + js/tadmin.js）

- `TSLOTS`（theme.js）註冊可換裝槽位；渲染處標 `data-ts="槽位id"`，引擎在 `setScreen`/`modal` 後跑 `themeApply` 做換圖/隱藏/移位/新增裝飾。位置一律底圖百分比（原點左上）。
- 主題檔：`data/themes.js`（`window.MF_THEMES`，打包離線用）→ 雲端 `theme.json` doc 覆蓋 → `localStorage mfv-themes`（草稿/本機發布）。老師後台「🎨 主題」分頁（管理員限定）編輯＋發布。
- 新增素材檔後重跑 `node tools/_mk_assets.js` 更新 `data/asset-index.js`（編輯器圖片下拉用）。
- 發布鏈：一鍵套用 → `gasSend({action:'themeset'})`（管理員 tok，leaderboard.gs 已加）＋匯出 `themes.js` 放 data/。驗證 `node tools/_check_theme.js`。
- 圖片槽位渲染時也走 `themeArt(slot, fallback)`（village.js 背景、xq 地圖 bg）——優先序：主題 > 聖誕活動 > 平日。

## 主題換裝編輯器（js/theme.js 引擎＋js/tadmin.js 編輯器）

- 跟老師專區**分開**：入口 `themeEditor()`——遊戲上方 🎨 按鈕（只有老師專區管理員登入後才顯示，`themeBtnSync`）或獨立頁 `theme.html`。需管理員帳號（沿用 `TCH` 登入；`tLoginForm(msg, after, title)` 可指定登入後去處）。
- 改了 JS/CSS 一定要把 `index.html`/`teacher.html`/`theme.html` 裡對應的 `?v=` 版本號改掉，否則瀏覽器會一直用快取舊檔。
- 預覽框（iframe）網址不變時不重建；存草稿會呼叫 iframe 內的 `themeRerender()` 原地重畫。
- 檢查：`node tools/_check_theme.js`、`_check_bghide.js`、`_check_rerender.js`、`_check_tereload.js`、`_check_tesplit.js`（都要先開 `node _srv.js`）。

## 冒險 RPG（js/adv.js，第一條路線）

- 設計：村莊＝生活與學習，冒險地圖＝探索與戰鬥；數學操作直接改變戰況（破盾要分數條對齊、料理要依份數放料、合成要算需要/缺多少）。
- 存檔 `ST.adv = { bag, hp(5), hpT, q{main,done,dk,dr,cmp,soupN}, gt(採集CD), log }`；胡蘿蔔共用農場倉庫 `ST.farm.barn.carrot`。
- 入口：`advHomeEntry()`（goHome 包裝）在兔耳拱門旁插 `.adv-guild`（data-ts="adv.guild"，主題可搬/藏）；小屋 htop 插「🍳 料理台」。
- 畫面：advGuild（委託/出發/背包/食材鋪/比價/紀錄/多人預留）、advMap('tree'|'port')（螢幕名 advtree/advport，怪物 data-advmon、採集 data-advnode、據點 data-advspot）、advBattle（advbattle）。
- 戰鬥機關依年級：`ADV_FP` 分數池（3同分母/4等值/5異分母，盾格數=最小公倍數 L）、低年級 band='nl' 數線跳格。答錯→史萊姆反擊 -1 HP＋指出哪裡沒對齊；藤編盾擋 1 次；HP 每 10 分鐘回 1。
- 素材：`assets/adv/`（adv_tree.jpg 底圖、linecut 切的 arch/fire/forge/cook/chest/door）。底圖走 `themeArt('adv.bg.<map>')`，可用主題換。
- 多人（世界王/交易/聊天）決定沿用 GAS，尚未實作；advspot lock 版先留位。
- 驗證：`node tools/_check_adv.js` 跑完整路線（委託→破盾→料理→合成→獎勵＋nl/5年級機關）。
