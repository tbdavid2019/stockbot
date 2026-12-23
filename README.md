<h2 align="center">
 <br>
 <img src="https://i.imgur.com/f1C7EdN.png" alt="AI StockBot Powered by Groq with Tool Use and Generative UI" width="250">
 <br>
 <br>
 股票機器人 (StockBot) 由 Groq 提供支援：閃電般快速的 AI 聊天機器人，能即時回應互動式股票圖表、財務數據、新聞、篩選器等功能
 <br>
</h2>

本專案fork自 https://github.com/bklieger-groq/stockbot-on-groq
修正後的分支

<p align="center">
 <a href="#概述">概述</a> •
 <a href="#功能特點">功能特點</a> •
 <a href="#Interfaces">界面展示</a> •
 <a href="#Quickstart">快速開始</a> •
 <a href="#Credits">致謝</a>
</p>

<br>
[股票機器人演示](https://github.com/user-attachments/assets/a50fa266-5ae9-4869-a37f-599d7db790d9)
> 股票機器人演示提供相關、即時和互動式的股票圖表和界面，現已支援台灣股票市場！

## 📸 系統介面實機截圖 (Live Workspace Showcase)

> 🌐 **線上體驗**：[https://bot.david888.com](https://bot.david888.com) — 無頂部導覽橫列、Antigravity 風格常駐可收合左側欄（自動保存「最近對話」＋放大鏡搜尋）、首頁全功能隨機提問卡片池、雙層即時行情跑馬燈（含 `@number-flow/react` 滾動數字）與共用底部控制列。

![888 StockBot 主工作區與左側欄實機截圖](docs/screenshots/home_workspace.png)

![全球重大總經日曆與跨資產風向儀實機截圖](docs/screenshots/macro_calendar_live.png)

[![使用 Vercel 部署](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Ftbdavid2019%2Fstockbot&env=GROQ_API_KEY&envDescription=Get%20a%20Groq%20API%20Key&envLink=https%3A%2F%2Fconsole.groq.com%2Fkeys&project-name=stockbot-clone&repository-name=stockbot-clone&demo-title=StockBot&demo-description=Build%20a%20lightning-fast%20AI%20chatbot%20powered%20by%20Groq%20and%20Vercel%20AI%20SDK%20that%20responds%20with%20live%20stock%20charts%2C%20financials%2C%20news%2C%20and%20screeners.&demo-url=https%3A%2F%2Fgroq-stockbot.vercel.app%2F&demo-image=https%3A%2F%2Fi.imgur.com%2FjJfm8mm.png)

## 概述

股票機器人是一個由 AI 驅動的聊天機器人，它利用 Groq 上的高速推理服務、Vercel 的 AI SDK 和 TradingView 的即時小工具，通過對話方式提供即時、互動式圖表和界面，專門根據您的請求定制。Groq 的高速處理能力使工具調用和響應幾乎瞬間完成，允許通過兩個 API 調用序列與專門的提示返回響應。現在已支援台灣股票市場查詢！

> [!IMPORTANT]
> 注意：股票機器人可能提供不準確的信息，並不提供投資建議。它僅供娛樂和教學使用。

## 功能特點

- 📈 **Stockdata 外部量化 Provider**：透過 server-only REST adapters 接入 **季線支撐回調（`ma-pullback`）**、**5 大時序基礎模型（`TimesFM 3.0` / `Timestral` / `MOIRAI-2` / `Chronos-2` / `Kronos`）**、**三模型同步看漲（`tri-bullish`）／`regime-consensus`**、**K 線形態（61 種 TA-Lib + 長上影爆量 Top-Wick）**、券商分點、全市場法人排行、公司簡介/新聞、宏觀 Regime、FedWatch、財報/經濟日曆、商品與 Polymarket 情緒；結果保留來源、時間戳、stale/partial 狀態，並以 `STOCKDATA_ENABLED` 與 domain flags 控制。REST 是正式執行路徑，MCP/WebMCP 僅作診斷。
- 🌍 **全球官方證券清冊 Registry 與 AnswerBook 跨資產目錄**：每日以台北自然日快取 TWSE/TPEx、NASDAQ Trader、NYSE/AMEX/ARCA/BATS/IEX、HKEX、JPX、SSE、SZSE 與 Euronext 官方清冊，並串接 `answerbook.david888.com` 擴充台美 ETF、能源/金屬/農產品/指數期貨與外匯目錄（如 `CL=F`、`GC=F`、`TWD=X`、`00679B`）。LSE 預設從官方公開頁面 API 取得每週 XLSX 清單；`GLOBAL_LSE_SOURCE_URL` 僅作額外的官方／授權 CSV 來源。

- 🤖 **即時 AI 聊天機器人**：與高速回應的 AI 互動，通過自然語言對話請求股票新聞、信息和圖表，所有提問入口均支援 **0ms 即時思考轉圈與骨架過場動畫**
- 📊 **互動式股票圖表與數字滾動特效**：接收幾乎即時的、上下文感知的響應，包含承載實時數據的互動式 TradingView 圖表，並於即時報價跑馬燈、宏觀 Regime、DCF 估值與三大法人籌碼導入 **`barvian/number-flow` (`@number-flow/react`)** 數字滾動動畫
- 🔄 **工具分流與精簡解說引擎**：`caption-engine.ts` 依工具類型切換 `research`、`macro`、`ranking/list` 與 `singleStock` 四套專用系統提示詞，確保總經日曆、排行與多資產查詢切題且不中斷截斷
- 🧱 **Antigravity 風格常駐左側欄與共用底部控制列**：完全取消頂部導覽橫列以釋放垂直空間；桌面版左側預設展開可收合對話欄（內建 `888 StockBot` Logo、放大鏡搜尋、`+ 新對話` 即時清空重置、`法說會總覽 MOPS`、自動保存之「最近對話」與 `BYOK` 設定），左下角固定品牌連結；跑馬燈顯示開關、漲跌配色、語系、寬/窄版與深淺色主題全面整合於共用底部列
- ⚡ **Groq 驅動的性能**：利用 Groq 的尖端推理技術，實現近乎即時的響應和無縫用戶體驗
- 🌐 **多資產市場覆蓋**：訪問股票、外匯、債券和加密貨幣的全面數據和分析
- 🇹🇼 **台灣股票市場支持**：現已支援台灣股票市場查詢，包括台積電等台灣上市公司
- 📈 **動態股票報價跑馬燈**：直接顯示 `/api/market-quotes` 回傳的台股／美股即時報價，60 秒自動更新，支援**使用者自訂紅漲綠跌 / 綠漲紅跌切換鈕**與暫停控制， API 離線時顯示 `—` 而不顯示假數字
- 🧭 **公司名稱自動轉代號**：支援常見中英文公司名稱與台股代號正規化；未知或模糊公司會先做即時金融搜尋，再交給 TradingView
- 🎯 **確定性對話路由**：訊息已包含 ticker 時，股價、圖表、財務、新聞與大師分析會直接呼叫指定卡片；不會再用 2MD 搜尋卡取代明確的大師分析要求
- 📌 **財務用語直接回答**：詢問 EBITDA、YoY/QoQ、TTM、EPS、FCF、ROIC、margin、ratio、估值倍數或其他財報科目時，後端優先讀取 Yahoo Finance Fundamentals 年度、季度與 TTM 結構化序列，直接計算同比、近四季合計與 CAGR；上方顯示精簡來源卡，下方回覆數值、期間、幣別與口徑，不再把搜尋摘要當成財務答案
- 🧾 **財務摘要直接回答**：「最新財務數據與估值」等多指標需求同樣走證據合成；台股會先由 AnswerBook Market Data 將代號解析回公司名，再並行查詢財報、估值與投資人關係來源。
- 🧠 **大師分析綜合判讀**：16 位大師三批資料完成後，由獨立合成流程整理多數共識、關鍵分歧、數字證據與風險，避免只把原始觀點卡丟給使用者自行閱讀
- 🛡️ **Vercel 卡片穩定性**：金融卡與 caption 已解除巢狀 RSC 串流，首頁與歷史對話 page function 設定 60 秒上限；卡片即時資料不再阻塞 Server Action，避免 `Connection closed.` 連帶摧毀整張卡片
- 🗺️ **TradingView 熱力圖市場清單**：支援北美、南美、歐洲、中東非洲、亞洲與太平洋等市場（註：TradingView 官方嵌入 widget 目前不支援台灣產業熱力圖）
- 📜 **自動保存對話紀錄與即時搜尋**：進行中的對話自動保存至左側欄「最近對話」（免手動按儲存），支援放大鏡即時搜尋、改名、複製與單筆刪除；點擊「`+ 新對話`」即時清空畫面並開啟新會話
- 🔒 **本機 LocalStorage 隱私存儲**：對話、互動圖表、即時報價、AI 大師分析與 2MD 搜尋結果完全保存在瀏覽器本機，0 伺服器依賴、隱私安全無虞且隨點隨看
- 💡 **上下文續問提示**：回答正文與續問生成已解耦；系統會讀取最近問題、工具參數、卡片結果與實際標的（並自動辨識 `GLOBAL-MACRO` 等非個股內部代號），於每輪產生 2 ~ 4 個可直接執行的續問
- 🎲 **隨機市場提示模板**：首頁提示卡等比例收錄 `ma-pullback`、5 大時序模型、`tri-bullish`、`regime-consensus`、宏觀風險 Regime、跨資產 ETF/期貨/FX 與 16 位投資大師圓桌會議，依 `answerbook.david888.com` 即時標的目錄隨機輪換，支援手動「換一批」
- 🔍 **2MD 全維度金融研調大腦**：統一切換至 `https://2md.david888.com`（主力）＋ `https://2md.glsoft.ai`（備援），徹底移除已退役舊節點，並具備 Singleflight + TTL + SWR 防驚群快取
- 📑 **財報與年報深度解讀 & 文件上傳** (新功能)：點擊輸入框 📎 即可上傳 PDF、Excel、Word 財報文件，或直接提供 10-K/10-Q 網址，由 2MD AnyDoc 引擎秒級萃取三大報表、計算關鍵財務比率並進行深度投資評價
- 🤖 **AI 投資分析** (新功能)：整合 AI Hedge Fund API，提供 16 位傳奇投資大師與量化模型（巴菲特、葛拉漢、艾克曼等）的專業投資建議
- 📐 **原生量化分析** (新功能)：提供 DCF/CAPM/WACC、同業倍數與 5×5 敏感度矩陣的合理價模型；缺少 beta 或負 EBITDA 時會使用可標示的產業預設並降級至 EV/Sales。
- 🚀 **SEPA 趨勢策略** (新功能)：檢查 Minervini 八項 Trend Template、Stage 1–4、VCP 收縮型態、5% 買入區、停損與風險式部位大小。
- 🧾 **財報前瞻** (新功能)：顯示公開 earnings 日期、EPS/營收共識區間、分析師目標價與最近四季 beat/miss surprise。
- 🧮 **衍生品與微結構** (新功能)：支援 Black-Scholes 多腿選擇權互動曲線、ETF NAV 溢折價/GEX 欄位，以及 Amihud、float turnover 與平方根市場衝擊估算。
- ⚡ **Clef-Flash System One 高速決策推論引擎**：移除已失效自架預設網域，整合現役 `api.typesafe.ai` 與 OpenAI Decisions API 備援、Singleflight 去重與 30 秒熔斷保護。

### 全球證券清冊更新與快取規則

全球清冊目前採用「台北自然日 + 首次請求觸發」的每日快取策略，涵蓋：

- TWSE / TPEx
- NASDAQ、NYSE、AMEX、ARCA、BATS、IEX
- HKEX、JPX、SSE、SZSE、Euronext
- LSE（官方公開頁面 API → SETS、SETSqx CCP、SETSqx Non-CCP、EQS 四份每週 XLSX；`GLOBAL_LSE_SOURCE_URL` 可額外載入授權 CSV）

實際更新規則如下：

1. 每日以 `Asia/Taipei` 的 **00:00** 作為新的清冊日期邊界。
2. 跨日後不會由背景程序自動抓取；該日第一個需要清冊解析的請求才會觸發全市場官方來源抓取。
3. 例如當日第一個相關請求在 09:15，當日快照就在約 09:15 建立；若直到 14:20 才有請求，則延後至 14:20 更新。
4. 同一台北自然日內的後續請求共用同一份快照；同時發生的重複請求會合併，避免重複抓取。
5. 快取重新驗證週期為 **24 小時（86,400 秒）**。目前不是固定時間排程，也不會依 NASDAQ 等來源的盤中發布頻率即時刷新。LSE 來源本身是公開頁面列出的**每週** XLSX 清單，不是即時行情資料。
6. 個別來源失敗時，其他成功來源仍會合併；若已有上一份成功快照，系統會回傳該快照並標記為 `stale`。
7. LSE 清冊只代表從公開頁面取得的證券目錄；抓到清單或解析出數千筆資料，**不代表 StockBot 取得 LSE 的即時、延遲、Redistribution、Derived Data、Non-display 或其他應用程式資料授權**。需要這些用途時，必須依 LSE 的市場資料授權規範確認權利。

因此，「每日更新」代表每天最多建立一份新的全市場快照，而不是保證每天固定在某個鐘點完成同步。實作見 `lib/global-market-universe-cache.ts`。

LSE 官方清單頁：[UK and European Securities](https://www.londonstockexchange.com/equities-trading/asset-classes/shares-trading/uk-and-european-securities)；市場資料授權規範：[Market Data Licensing](https://www.londonstockexchange.com/equities-trading/market-data/market-data-licensing)。

## AI 投資分析功能

StockBot 整合了 AI Hedge Fund API，可以模擬多位傳奇投資大師的投資風格，為您提供專業的股票分析建議。

### 使用方式

在聊天中直接詢問：

- "TSLA 值得買嗎？"
- "分析一下 NVDA"
- "Should I buy AAPL?"

### 分析師團隊

| 類別              | 分析師                                                                                           |
| ----------------- | ------------------------------------------------------------------------------------------------ |
| 📊 價值投資大師   | Ben Graham、Warren Buffett、Charlie Munger、Bill Ackman、Peter Lynch、Phil Fisher、Michael Burry |
| 🚀 成長與創新     | Cathie Wood                                                                                      |
| 📈 技術與情緒分析 | Technical Analyst、Sentiment Analyst、Nancy Pelosi、WSB                                          |
| 📐 基本面與估值   | Fundamentals Analyst、Valuation Analyst                                                          |

### 後端 API 設定

AI 投資分析由後端 AI Hedge Fund API 提供服務（主節點預設連線至 `https://hedgeapi.afpicapital.com:443`，備援節點為 `dns.glsoft.ai:6000`）。若需自訂可於環境變數設定：

```bash
# .env.local
AI_HEDGE_FUND_HOST=hedgeapi.afpicapital.com
AI_HEDGE_FUND_PORT=443
AI_HEDGE_FUND_FALLBACK_HOST=dns.glsoft.ai
AI_HEDGE_FUND_FALLBACK_PORT=6000
```

### 相關檔案

- `app/api/stock-analysis/route.ts` - API 代理路由
- `components/tradingview/stock-analysis.tsx` - 多輪委員會分析與辯論結果組件
- `lib/chat/actions.tsx` - 聊天工具定義 (analyzeStockWithAI)
- `lib/quant/valuation.ts`、`lib/quant/sepa.ts`、`lib/quant/black-scholes.ts`、`lib/quant/microstructure.ts` - 純 TypeScript 量化引擎
- `components/stocks/company-valuation-card.tsx`、`sepa-strategy-card.tsx`、`earnings-briefing-card.tsx`、`options-payoff-card.tsx`、`stock-liquidity-card.tsx`、`etf-premium-card.tsx` - 原生量化卡片

## 📊 原生金融情報與量化分析卡片一覽 (19 Financial Cards Reference)

StockBot 內建 19 套機構級原生 React 金融視覺化卡片，所有卡片均遵循現代金融終端 Design System 規範，支援高清晰字體層級、自適應響應式佈局，並具備純本機 `localStorage` 狀態還原機制：

| #      | 卡片名稱 / 組件                                                     | 調用工具                    | 資料來源與核心功能                                                                                                                                                                                                                                     | 提問範例                                                   |
| :----- | :------------------------------------------------------------------ | :-------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------- |
| **1**  | **🏛️ 三大法人籌碼情報卡**<br>`<InstitutionalFlowCard />`            | `showInstitutionalFlow`     | 直連 **TWSE 證交所 (T86/MI_QFIIS)** 與 **TPEX 櫃買中心** 官方 API。提供外資、投信、自營商（自行買賣+避險）今日買賣超**張數**、5 日累計、外資持股比率 %、連買連賣天數與四大籌碼訊號（🟢 土洋同買、⚔️ 土洋對作、🚀 投信連買認養、🔴 三大法人同步賣超）。 | `2330 法人買賣超`<br>`聯發科投信連買幾天？`                |
| **2**  | **📈 量化 DCF 估值合理價卡**<br>`<CompanyValuationCard />`          | `calculateCompanyValuation` | 採用 5 年 FCFF 現金流折現、CAPM/WACC 資本成本計算，結合同業 P/E、EV/EBITDA、EV/Sales 倍數加權中位數，並提供 **WACC × 終值成長率 5×5 敏感度分析矩陣**。針對負現金流擴張期企業套用標準化利潤率平滑。                                                     | `NVDA 合理價是多少？`<br>`特斯拉 DCF 估值`                 |
| **3**  | **📊 核心財務報表指標卡**<br>`<NativeFinancialsCard />`             | `showStockFinancials`       | 整合 4 大維度指標矩陣：(1) 估值倍數 (P/E, P/B, P/S)、(2) 獲利能力 (ROE, 淨利率, 營業利益率)、(3) 財務體質 (流動比率, 負債權益比)、(4) 成長動能 (營收 YoY, 獲利 YoY) 與 DCF 內在價值摘要。                                                              | `台積電財務報表`<br>`AAPL 財務指標分析`                    |
| **4**  | **📌 財務數據即時核實卡**<br>`<FinancialMetricCard />`              | `answerFinancialMetric`     | 針對特定財報科目、會計比率、成長率等問題，優先檢索結構化財報時間序列計算精確數值、期間與口徑，並在上方卡片直接標註核實之官方文件來源外鏈。                                                                                                             | `NVDA 最新一季 EBITDA 是多少？`<br>`台積電近三年營收 CAGR` |
| **5**  | **🎯 Minervini SEPA 趨勢動能卡**<br>`<SepaStrategyCard />`          | `analyzeSepaStrategy`       | 嚴格檢驗 Mark Minervini 8 項 Trend Template 趨勢模板、Stage 1–4 階段判定、RS 強度評級、VCP 波動收縮型態、Pivot 關鍵買點、5% 買入區、停損點與**風險部位股數計算機**。                                                                                   | `TSLA SEPA 趨勢分析`<br>`2330 符合 SEPA 買點嗎？`          |
| **6**  | **📅 財報前瞻與分析師共識卡**<br>`<EarningsBriefingCard />`         | `previewEarnings`           | 揭示預計公布日期（盤前/盤後）、華爾街分析師 EPS 與營收共識區間、分析師平均目標價與潛在空間，並提供過去四季實際 EPS vs 預估值之 Beat/Miss Surprise 驚喜度實績表。                                                                                       | `NVDA 什麼時候公布財報？`<br>`微軟財報預期與目標價`        |
| **7**  | **📊 US FDDK 20 年多因子資產配置卡**<br>`<MacroFactorRegimeCard />` | `showMacroFactorRegime`     | 串接 `voidful/us_fddk` 20 年可稽核歷史凍結數據與 Fama-French 多因子模型。提供扣除 10/50 bps 滑價成本之跨資產 ETF 策略回測，即時對比 SPY、QQQ、80/20 VUG/SHY、60/40 股債平衡之 CAGR、夏普比率、最大回撤與下跌捕獲率。                                   | `20年資產配置回測`<br>`80/20 股債平衡策略績效`             |
| **8**  | **⛓️ DeepEar 宏觀邏輯傳導鏈卡**<br>`<TransmissionChainCard />`      | `showTransmissionChain`     | 串接因果傳導引擎，深度剖析「一階總經/事件觸發 ➔ 二階產業鏈傳導 ➔ 三階企業獲利兌現」連鎖反應，標註利好/利空衝擊、情緒評分、信心度與**核心論點證偽判定點 (Falsification Criteria)**。                                                                    | `降息對科技股的傳導鏈`<br>`地緣政治對半導體的連鎖衝擊`     |
| **9**  | **🔍 AlphaEar 投資訊號演化追蹤卡**<br>`<SignalTrackerCard />`       | `trackInvestmentSignal`     | 實作投資假說 4 態演化（🟢 **Strengthened** / 🟡 **Weakened** / 🔴 **Falsified** / ⚪ **Unchanged**），列出最新佐證數據、關鍵證偽條件與動態風險控管部位調整建議。                                                                                       | `追蹤 NVDA 投資假說`<br>`特斯拉多頭論點是否被證偽？`       |
| **10** | **⚡ Black-Scholes 期權損益模擬卡**<br>`<OptionsPayoffCard />`      | `simulateOptionsPayoff`     | 提供 Black-Scholes 定價模型互動式多腿選擇權損益圖。支援即時調整現價 (Spot)、履約價 (Strike)、到期天數 (DTE) 與隱含波動率 (IV)，動態繪製到期損益 (Expiry) 與現值理論曲線 (Current) 及損益兩平點。                                                       | `AAPL 選擇權損益模擬`<br>`NVDA 跨式期權策略曲線`           |
| **11** | **💧 市場微結構流動性分析卡**<br>`<StockLiquidityCard />`           | `analyzeStockLiquidity`     | 計算 Amihud 非流動性指標、年化自由流通股週轉率 (Float Turnover)、流通盤出清天數 (Days to Liquidate) 與 Square-Root Market Impact 平方根市場衝擊曲線，精準估算大單進出場滑價成本 (bps)。                                                                | `2330 流動性分析`<br>`買進 5 萬股 NVDA 滑價衝擊`           |
| **12** | **🏷️ ETF 淨值溢折價監控卡**<br>`<EtfPremiumCard />`                 | `analyzeEtfPremium`         | 即時監控 ETF 市價與基金淨值 (NAV) 之溢價 (Premium) / 折價 (Discount) 幅度、Dealer GEX 伽瑪暴露狀態、買賣價差 (Bid-Ask Spread) 與同類 ETF 中位數對照。                                                                                                  | `0050 溢折價查詢`<br>`SPY NAV 淨值與 GEX 狀態`             |
| **13** | **🌐 2MD 即時連網研調來源卡**<br>`<WebSearchResults />`             | `searchFinancialWeb`        | 由 2MD 全網情報大腦並發檢索最新重大快訊、供應鏈上下游、法說會動態與總經環境，以摺疊清單呈現可信來源標題、網址與內文摘要。                                                                                                                              | `SpaceX 最新上市估值與新聞`<br>`全球人形機器人供應鏈`      |
| **14** | **📑 AnyDoc 財報文件解析卡**<br>`<FinancialReportCard />`           | `readFinancialReport`       | 支援線上財報網址或本機上傳之 PDF、Excel、Word、PPT 文件（最大 25MB）。秒級萃取三大報表、管理層指引與風險因子，支援一鍵複製與全文展開。                                                                                                                 | `閱讀這份台積電法說會簡報`<br>`分析上傳的財報 PDF`         |
| **15** | **🏛️ 傳奇大師多維度研調卡**<br>`<StockAnalysis />`                  | `analyzeStockWithAI`        | 整合 AI Hedge Fund API，由 16 位傳奇投資大師與量化模型（巴菲特、葛拉漢、蒙格、木頭姐、JEV等）分為 3 批次漸進式研調，呈現各分析師多空訊號、圓桌委員會辯論對話過程與投資委員會綜合決策判讀。                                                                            | `台積電值得買嗎？`<br>`16位大師分析 NVDA`                  |
| **16** | **📅 全球重大總經日曆卡**<br>`<EconomicCalendarCard />`             | `showEconomicCalendar`      | 透過 2MD Fast Reader 即時萃取 Investing.com 全球重大財經日曆（非農就業、CPI、PMI、央行決議與倒數時間）、三大期指盤前行情、美債殖利率曲線（10Y/2Y）與大宗商品（原油/黃金），具備 Singleflight 防驚群與 TTL 快取。                                       | `今晚有什麼重大總經數據？`<br>`美股盤前期貨與經濟日曆`     |
| **17** | **🎙️ 全球法人說明會與展望卡**<br>`<EarningsCallCard />`             | `showEarningsCalls`         | 聚合 BigGo Finance 全球數據、台灣公開資訊觀測站 (MOPS)、TWSE/TPEX 官方 Webcast、美股 Earnings Call、日本 (JPX) 與韓國 (KRX) 業績說明會。提供完整行事曆、簡報/音訊連結與 2MD AnyDoc 秒級萃取經營層指引與資本支出展望。                                   | `2330 什麼時候開法說會？`<br>`今日美股財報電話會議`        |
| **18** | **🏢 台灣公司關係網與股權圖譜卡**<br>`<CompanyNetworkCard />`         | `showCompanyNetwork`        | 串接 888 台灣公司關係網大腦與經濟部商業司登記資料。直觀呈現母子公司架構、集團控制核心、轉投資事業清單、持股比例、實收資本額與董監事關係網絡。                                                                                                         | `台積電關係企業有哪些？`<br>`聯發科轉投資事業與股權圖譜`    |
| **19** | **🏛️ ToBid 政府採購與黑天鵝風控卡**<br>`<GovBidsCard />`           | `showGovProcurement`        | 串接 ToBid 台灣政府採購公開情報 MCP 端點。涵蓋軍工航太、資訊資安、重電工程水資源、綠能儲能四大 B2G 族群營收先行指標，提供累計得標金額、投標勝率、前五大發包機關客戶、同業宿敵對抗勝負盤，以及《政府採購法》第 101 條停權黑天鵝風控查核。                   | `漢翔的政府標案表現如何？`<br>`中鼎有沒有被政府採購法停權？`|

---

## 🏛️ ToBid 台灣政府採購標案情報與黑天鵝風控 (B2G Procurement Intelligence)

StockBot 深度整合 **ToBid 台灣政府採購公開情報大腦**（串接 `https://api.tobid.tw/mcp`），針對高度依賴政府公標案之上市櫃族群，提供營收先行預測指標、同業宿敵對抗勝負盤與採購法停權黑天鵝風控查核。

### 🎯 四大關鍵 B2G 族群覆蓋（營收先行指標）

許多台股指標公司 50%～80% 以上營收來自政府公標案，得標金額與份額是預測未來營收與季報表現的關鍵領先指標：

| 題材族群 | 重點覆蓋上市櫃公司 | 核心指標意義 |
| :--- | :--- | :--- |
| **🛩️ 軍工 / 航太防務** | 漢翔 (2634)、龍德造船 (6753)、雷虎 (8033)、亞洲航空 (2630)、全訊 (5222) | 國防部與中科院標案得標金額、維修合約份額、宿敵對決勝負盤（如漢翔 vs 亞航） |
| **💻 資訊軟體 / 雲端 / 資安** | 精誠 (6214)、零壹 (3029)、邁達特 (6112)、凌群 (2453)、資通 (2471)、安碁資訊 (6690)、叡揚 (6752)、敦陽科 (2480)、宏碁資訊 (6811)、大世科 (8099) | 數位發展部、各級政府機關雲端移轉與資安維運年度採購標案得標份額 |
| **⚡ 重電 / 公共工程 / 水資源** | 中鼎 (9933)、欣陸 (3703)、工信 (5521)、山林水 (8473)、國統 (8936)、華城 (1519)、士電 (1503)、中興電 (1513)、亞力 (1514)、達欣工 (2535) | 台電強韌電網計畫、水利署海水淡化與水資源標案、重大軌道與交通基礎工程 |
| **🌱 綠能 / 儲能特許標案** | 泓德能源 (6873)、雲豹能源 (6869)、森崴能源 (6806)、崑鼎 (6803)、可寧衛 (8422) | 經濟部能源署光電、儲能案場、環保焚化特許標案與決標單價 |

### 🛡️ 基本面「黑天鵝」風控查核 (`vendor_compliance`)

上市櫃公司或其核心子公司若因採購爭議或違規，被依《政府採購法》第 101 條至 103 條刊登為「**拒絕往來廠商（停權）**」，在停權期間將**全面被剝奪投標資格**，對營造、重電與資服族群而言屬於極嚴重的基本面黑天鵝事件。

StockBot 在卡片頂部直接標示三態合規狀態：
- 🟢 **正常核實 (無停權)**：經查無任何採購法第 101 條停權紀錄，具備完全投標資格。
- 🔴 **停權懲處警報 (Debarred)**：目前處於停權懲處期間，標註依據法條款次、起訖日期與發包機關。
- ⚪ **連線待核實**：外部情報端點連線或超時時的保守安全狀態。

### 💬 實戰提問問句範例指南

您可以在聊天室直接輸入以下自然語言問句觸發情報卡片：

#### 1. 查詢公司歷史得標、勝率與最大客戶
- 「**漢翔的政府標案表現如何？主要得標客戶跟對手是誰？**」
- 「**2634 漢翔歷史得標金額與得標率**」
- 「**中鼎 9933 公共工程得標金額與前五大發包機關**」
- 「**精誠 6214 政府採購得標情況**」

#### 2. 基本面「黑天鵝」停權風控查核
- 「**查一下漢翔有沒有被政府採購法第 101 條停權？**」
- 「**中鼎 9933 目前有沒有被列為拒絕往來廠商？**」
- 「**欣陸 3703 政府採購法合規與停權檢查**」

#### 3. 特定族群與先行商機查詢
- 「**華城 1519 台電標案與政府採購狀況**」
- 「**龍德造船 6753 的政府標案紀錄與國防部得標狀況**」
- 「**安碁資訊 6690 的政府資安標案與得標率**」
- 「**雷虎 8033 最近有拿到哪些政府採購或無人機標案？**」

#### 4. 全市場招標與未來 3~6 個月採購預告（先行指標）
- 「**最近國防部有什麼公開招標或採購預告？**」
- 「**台電電網近期有哪些採購預告？**」
- 「**近期台灣公共工程有哪些重大標案？**」

---

## 📈 TradingView 互動組件 (TradingView Interactive Widgets)

| 組件名稱                            | 說明                                              | 預覽截圖                                                                                                     |
| :---------------------------------- | :------------------------------------------------ | :----------------------------------------------------------------------------------------------------------- |
| **互動式即時走勢圖** (`StockChart`) | 支援 Candlestick K 線、成交量與多週期指標分析。   | ![Candlestick Stock Charts](https://github.com/user-attachments/assets/ce9ea4a8-a1fe-4ce7-be60-3f5d64d50ced) |
| **全市場熱力圖** (`MarketHeatmap`)  | 支援北美、歐洲、亞洲與台灣全市場 (AllTW / TW50)。 | ![Heatmap of Daily Market](https://github.com/user-attachments/assets/2e3919a3-280b-4be4-adcd-a1ff636bff3e)  |
| **ETF 板塊熱力圖** (`ETFHeatmap`)   | 跨資產與產業板塊 ETF 表現視覺化。                 | ![ETF Heatmap](https://github.com/user-attachments/assets/cb2b29d9-acb7-4c8f-90c7-0390e72907f6)              |
| **股票篩選器** (`StockScreener`)    | 依基本面與技術指標篩選潛力標的。                  | ![Stock Screener](https://github.com/user-attachments/assets/8ecadec9-69a1-4e18-a9fe-7b30df9f6ff5)           |
| **市場概況行情** (`MarketOverview`) | 股票、期貨、債券、外匯即時行情看板。              | ![Market Overview](https://github.com/user-attachments/assets/79048f3b-9153-41f9-8de5-6b3d45f331dd)          |
| **熱門排行榜** (`MarketTrending`)   | 今日漲幅榜、跌幅榜與成交量榜。                    | ![Trending Stocks](https://github.com/user-attachments/assets/848c1ebf-7828-4116-a041-6f0ba7156bd5)          |

## LLM 與多階層備援設定 (LLM & Multi-Tier Fallback Configuration)

StockBot 支援 **無限階層動態容錯路由 (Multi-Tier Dynamic Failover Router)**，並將模型拆分為兩大職責：

- **`TOOL_MODEL` (工具模型)**：專用於 `streamUI` 的 Function Calling、意圖識別與圖表/分析卡片調用。
- **`MODEL` (文字模型)**：一般卡片使用短時限 `generateCaption`；即時研究答案與 16 位大師綜合判讀使用獨立、具證據上下文的合成流程。卡片正文完成後另以同一端點產生上下文續問；失敗時只依當輪標的、問題與工具意圖產生本機 fallback，不需要額外金鑰。

### ⚡ Clef-Flash System One 決策推論架構 (System One Decision Pipeline)

StockBot 實作「System 1 快思考 ➔ System 2 慢思考」分層推論體系，將毫秒級結構化決策與大型生成式 LLM 深度解說解耦：

- **Tier 0（0ms）**：本地正規表達式與全球官方證券清冊（明確 Ticker、強意圖關鍵字、問候與閒聊快速快篩）。
- **Tier 1.5（~190ms）**：**Cloudflare Clef-Flash System One** 決策推論 API，專精強型別多選分類 (`choice`)、有序量化評分 (`score`) 與真假機率 (`noul`)。
- **Tier 2（1.5s ~ 5s）**：大型生成式 LLM（GPT-4o-mini / Gemini-2.5-Flash / Groq）專注於深度文字合成與伴隨解說。

```mermaid
flowchart TD
    UserQuery["使用者輸入 (User Prompt)"] --> PlausibleCheck{"isPlausibleFinancialQuery<br/>(本地金融意圖快篩 & 排除非金融/閒聊)"}

    PlausibleCheck -- "普通閒聊/翻譯/重寫 (0ms)" --> LLMCaption["跳過 Clef ➔ 交付主模型流暢回覆"]
    PlausibleCheck -- "具金融/標的意圖" --> Tier0{"Tier 0: 本地正則 & 標的字典"}

    Tier0 -- "明確命中有 Ticker" --> Deterministic["確定性原生金融卡片"]
    Tier0 -- "語意模糊/多選意圖" --> ClefClient["Tier 1.5: Clef-Flash System One (~190ms)<br/>(Primary ➔ Fallback 2 ➔ Fallback 3)"]

    ClefClient --> Scenarios

    subgraph Scenarios ["四大核心落地場景"]
        A["場景 A: 語意工具意圖分流閘門<br/>(choice 18類金融工具+other_general, 置信度門檻 ≥ 0.72)"]
        B["場景 B: DeepEar 因果傳導鏈打分<br/>(score -1~+1 情緒衝擊, 嚴格 Unchanged 觀察態)"]
        C["場景 C: 16位大師共識量化<br/>(立場多空判讀, 衝突分歧指數 0~100, 尾部黑天鵝預警)"]
        D["場景 D: 2MD 搜尋關聯核驗與證據置頂<br/>(候選新聞與財務問題強型別關聯比對)"]
    end
```

### 常用環境變數一覽

```bash
# 1. 主要端點 (Primary LLM - 如 OpenAI / Azure / 自訂端點)
PRIMARY_BASE_URL=https://api.openai.com/v1
PRIMARY_API_KEY=your_primary_api_key
PRIMARY_TOOL_MODEL=gpt-4o-mini
PRIMARY_MODEL=gpt-4o-mini

# 2. 第 1 備用端點 (Fallback #1 - 如 Groq 極速推理)
FALLBACK_1_BASE_URL=https://api.groq.com/openai/v1
FALLBACK_1_API_KEY=gsk_your_groq_api_key
FALLBACK_1_TOOL_MODEL=openai/gpt-oss-20b
FALLBACK_1_MODEL=openai/gpt-oss-20b

# 3. 第 2 備用端點 (Fallback #2 - 如 Google Gemini / Azure OpenAI)
FALLBACK_2_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai/
FALLBACK_2_API_KEY=your_gemini_api_key
FALLBACK_2_TOOL_MODEL=gemini-flash-latest
FALLBACK_2_MODEL=gemini-flash-latest

# 4. 2MD 即時連網搜尋 (主力 david888 + 備援 glsoft)
TWOMD_PRIMARY_URL=https://2md.david888.com
TWOMD_BACKUP1_URL=https://2md.glsoft.ai

# 5. AI Hedge Fund 投資分析後端
AI_HEDGE_FUND_HOST=hedgeapi.afpicapital.com
AI_HEDGE_FUND_PORT=443
AI_HEDGE_FUND_FALLBACK_HOST=dns.glsoft.ai
AI_HEDGE_FUND_FALLBACK_PORT=6000

# 6. Clef-Flash / System One 決策推論端點（自架端點可選留空，預設使用官方 TypeSafe / OpenAI）
CLEF_FALLBACK_3_URL=https://api.typesafe.ai/v1/systemone
OPENAI_DECISIONS_URL=https://api.openai.com/v1/decisions
OPENAI_DECISIONS_MODEL=gpt-6-luna
CLEF_PRIMARY_TIMEOUT_MS=1200
CLEF_FALLBACK_TIMEOUT_MS=2500
```

## Quickstart

> [!IMPORTANT]
> To use StockBot, you can use a hosted version at [bot.david888.com](https://bot.david888.com/).
> Alternatively, you can run StockBot locally using the quickstart instructions.

To get started locally, you can run the following:

```bash
cp .env.example .env.local
```

Configure your LLM API keys in `.env.local`, then run:

```bash
pnpm install
pnpm dev
```

Your app should now be running on [localhost:3000](http://localhost:3000/).

## 🤖 LLMs.txt & AI Agent 協定支援 (llmstxt.org)

StockBot 2.0 原生支援由 Jeremy Howard 發起之 [llmstxt.org](https://llmstxt.org/) 開放標準協定，為外部 LLM 爬蟲、Perplexity、Cursor、ChatGPT、Claude 及各類 AI Agent 提供結構化、無廢話之機器可讀知識索引：

- **標準索引**：[`/llms.txt`](public/llms.txt)（符合 llms.txt v2 規範，包含 15 套卡片索引、核心架構與 Benchmark 題庫鏈接）
- **完整參考手冊**：[`/llms-full.txt`](public/llms-full.txt)（包含所有量化公式、API Schema、演算法細節與純文字提示詞集）
- **自動發現機制**：HTML `<head>` 內建 `<link rel="describedby" href="/llms.txt" />` 與 `<link rel="alternate" type="text/markdown" href="/llms-full.txt" />`，支援全網 AI 智能體自動識別與檢索。

## Credits

This app was originally developed by [Benjamin Klieger](https://x.com/benjaminklieger) at [Groq](https://groq.com) and uses the AI Chatbot template created by Vercel: [Github Repository](https://github.com/vercel/ai-chatbot). Taiwan stock market support was added by [tbdavid2019](https://github.com/tbdavid2019).

技術提供：[david888.com](https://david888.com)

### 品牌 Logo

目前採用純橘色底、白色「888／Stock Bot」的 `public/stockbot-logo-v3.png`；網站使用 256px 的 `public/stockbot-logo.png`。頁首、聊天頭像、favicon 與 PWA 圖示統一使用此版本，favicon metadata 直接指向 `stockbot-logo.png?v=4`。

### BYOK 即時模型清單與 Gemini Latest

- BYOK 設定在輸入金鑰或變更端點後，透過 `POST /api/byok-models` 即時取得供應商 `/models`；Gemini 使用原生 `v1beta/models`，包含分頁及 `generateContent` 篩選。
- Gemini 預設 `gemini-flash-latest`，由 Google 自動指向最新 Flash；既有官方端點的 `gemini-2.5-flash` 預設設定於讀取時升級為 latest。其他供應商要求明確選擇或手動輸入模型，沿用已儲存的自訂模型。
- 模型清單採 no-store、8 秒逾時、SSRF 校驗與禁止重新導向。金鑰只在請求記憶體中轉送，錯誤回覆不包含上游原始訊息；失敗時顯示重試與手動輸入，保留使用者選項。
- `/models` 的可見性不代表支援工具呼叫；模型選定後仍需測試實際對話能力。
