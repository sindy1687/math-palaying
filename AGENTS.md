# 專案筆記

## 每次修改都要另存日期副本（使用者要求）

改完檔案、驗證通過後，把**這次改過的檔案**傳給：

```
node tools/_dated_copy.js js/teacher.js cloud/leaderboard.gs ...
```

會複製成 `版本備份/YYYY-MM-DD/<原路徑>/<原檔名>`（只有資料夾帶日期，檔名保持原樣；台北時間；同一天再存會覆蓋成當天最新版）。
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

## 換裝系統（森林衣櫥，js/dress.js）

- **系列完整圖制**：`ST.equippedSet='base'|'sunflower'|'lavender'|...`、`ST.ownedSets`（集齊該系列全部單件才解鎖，`setUnlocked`）。`ST.clothes` 仍記錄已擁有單件（工坊逐件製作）；`ST.outfit` 是舊欄位，僅遷移用（`setFullOf`）。
- `openDress()` 是「先預覽、按裝備並返回才寫入」的系列切換介面：大預覽＋左右箭頭在 `LOOK_LIST`（base＋`OUTFIT_FULL` 各筆）間切換，未解鎖系列顯示剪影＋🔒＋前往工坊；取消/關閉不改存檔。
- **完整穿搭圖**：`OUTFIT_FULL` 每筆 `{id,set,have:{girl,boy}}`，圖檔 `assets/avatar/full_{id}_{girl|boy}.webp`（560×880 同畫布）。`have` 設 1 才會註冊 def（`FULL_DEFS`）並生效；未就位時預覽/穿戴回落基礎底圖。新系列＝切好圖＋加一筆；同系列第二種穿搭（洋裝/吊帶褲版）可加成獨立 entry。
- **渲染**：`animal()` 的 IMGCH 分支對 `kid`/`kidboy` 用 `kidLook(kind,i,o)` 解析底圖（`o.set` 是試穿預覽覆寫，否則讀 `ST.equippedSet`）；kid 不走疊層。所有頭像/農場/排行榜呼叫點不用改。
- 基礎角色只有兩種：女生 `kid`（`base_body_girl.webp`）、男生 `kidboy`（`base_body_boy.webp`）。`ST.gender='girl'|'boy'` 由 avatar 決定（stFix 把舊動物 avatar 遷移成 kid）。`avVB(kind)` 給圓形頭像的緊 viewBox（kid 頭部佔比小）。
- **動物疊裝保留**：`animal()` 的 `o.wear`/`o.me`＋`wearSvg`＋`HAT_A` 錨點仍生效（只對非 kid 角色），WEARS 的 w/by/dy/ty/fit 參數都在，單件圖同時當工坊 icon 用。
- 入口：個人資料卡「👗 換裝」、背包分類列、工坊「👗 去換裝」。
- 驗證：開著 `node _srv.js`，`node tools/_check_dress.js --shot` 跑 20+ 項流程檢查＋輸出 `tools/results/_dress_shot.png`、`_dress_modal.png`；`node tools/_dress_tune.js` 截大圖。
