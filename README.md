# 🧹 C Drive Cleaner

> **English** | **中文** | **日本語**

---

## English

### Overview

A local web-based tool for Windows 11 to scan junk files and safely move them to the **Recycle Bin** (never permanent delete).

### Features

- 📊 Disk usage donut chart (Used / Free / Total)
- ☑️ Checkbox-based scan selection — pick categories, then click **Scan**
- ⚡ Real-time WebSocket progress during scan and delete
- 🗑️ Recycle Bin safe delete — all files are recoverable
- 🔍 9 scan categories + Large File finder (> 50 MB)
- ✅ Confirm dialog before any deletion

### Requirements

- Windows 10 / 11
- [Node.js](https://nodejs.org/) v18+

### Install & Run

```bash
cd e:\code\cleaner
npm install
node server.js
```

Open your browser at **http://localhost:3399**

> **Tip:** To clean system folders (`C:\Windows\Temp`, Prefetch, Windows Update cache), right-click PowerShell → **Run as Administrator**, then run `node server.js`.

### How to Use

1. **Check** the scan types you want (click a card or its checkbox)
2. Click **"Scan Selected (N)"**
3. Review the file list and check files to delete
4. Click **"Move to Recycle Bin"** → confirm
5. Files go to the Recycle Bin — restore anytime

### Scan Types

| Type | Path | Notes |
|------|------|-------|
| 🗃️ Windows Temp | `C:\Windows\Temp` | Requires admin |
| 📁 User Temp | `%TEMP%` | Locked files auto-skipped |
| 🌐 Chrome Cache | `%LOCALAPPDATA%\Google\Chrome\...\Cache` | Safe |
| 🔷 Edge Cache | `%LOCALAPPDATA%\Microsoft\Edge\...\Cache` | Safe |
| 🦊 Firefox Cache | `%APPDATA%\Mozilla\Firefox\...\cache2` | Safe |
| 🔄 Windows Update | `C:\Windows\SoftwareDistribution\Download` | Requires admin |
| � System Logs | `C:\Windows\Logs` | Safe |
| ⚡ Prefetch Files | `C:\Windows\Prefetch` | Apps may start slower briefly |
| 🖼️ Thumbnail Cache | `%LOCALAPPDATA%\Microsoft\Windows\Explorer` | Fully safe |
| 📦 Large Files (>50 MB) | Downloads, Desktop, Documents, Videos, AppData, Program Files | Review before deleting |

#### About Prefetch Files
Windows records which files each program loads at startup to speed up future launches. Deleting is safe — no programs are harmed. Apps may launch slightly slower for a few times while Windows rebuilds the data. **SSD users** will notice minimal difference. Typically saves **100–300 MB**.

#### About Thumbnail Cache
When browsing folders in large-icon view, Windows saves thumbnail previews (`thumbcache_*.db`) here to avoid re-generating them every time. Deleting is completely safe — your original files are never touched. Windows regenerates thumbnails automatically. Typically saves **50–500 MB**.

#### About Large Files Scanner
Scans these directories for files over 50 MB:
`Downloads` · `Desktop` · `Documents` · `Videos` · `AppData\Local` · `Program Files` · `Program Files (x86)`

### FAQ

**Will this permanently delete my files?**
No. All files go to the Windows Recycle Bin. You can restore them anytime.

**Some files were skipped — why?**
Files locked by a running process cannot be moved. Reboot and run again to clean them.

**Do I need internet access?**
No. Everything runs locally. No data is sent anywhere.

---

## 中文

### 概述

一个运行在本地的 Windows 11 C 盘清理 Web 工具，扫描垃圾文件并安全移入**回收站**（绝不直接永久删除）。

### 功能特点

- 📊 磁盘使用环形图（已用 / 剩余 / 总容量）
- ☑️ 勾选式扫描选择 — 勾选类型后点击 **Scan** 按钮才开始扫描
- ⚡ 扫描和删除时通过 WebSocket 实时推送进度
- 🗑️ 删除走回收站，随时可还原
- 🔍 9 种扫描类型 + 大文件查找（> 50 MB）
- ✅ 删除前弹出确认对话框

### 环境要求

- Windows 10 / 11
- [Node.js](https://nodejs.org/) v18 及以上

### 安装和启动

```bash
cd e:\code\cleaner
npm install
node server.js
```

浏览器打开 **http://localhost:3399**

> **提示：** 清理 `C:\Windows\Temp`、预读取文件、Windows Update 缓存等系统目录时，需以**管理员身份**运行 PowerShell，再执行 `node server.js`。

### 使用方法

1. 勾选想扫描的类型（点击卡片或右上角的复选框）
2. 点击 **"Scan Selected (N)"** 开始扫描
3. 在结果列表中勾选要删除的文件
4. 点击 **"Move to Recycle Bin"** → 确认弹窗
5. 文件进入回收站 — 随时可从回收站还原

### 扫描类型说明

| 类型 | 路径 | 备注 |
|------|------|------|
| 🗃️ Windows Temp | `C:\Windows\Temp` | 需要管理员权限 |
| 📁 User Temp | `%TEMP%` | 被锁定的文件自动跳过 |
| 🌐 Chrome 缓存 | `%LOCALAPPDATA%\Google\Chrome\...\Cache` | 安全 |
| 🔷 Edge 缓存 | `%LOCALAPPDATA%\Microsoft\Edge\...\Cache` | 安全 |
| 🦊 Firefox 缓存 | `%APPDATA%\Mozilla\Firefox\...\cache2` | 安全 |
| 🔄 Windows Update | `C:\Windows\SoftwareDistribution\Download` | 需要管理员权限 |
| 📋 系统日志 | `C:\Windows\Logs` | 安全 |
| ⚡ 预读取文件 | `C:\Windows\Prefetch` | 清后程序启动暂时略慢 |
| 🖼️ 缩略图缓存 | `%LOCALAPPDATA%\Microsoft\Windows\Explorer` | 完全安全 |
| 📦 大文件 (>50MB) | 下载、桌面、文档、视频、AppData、Program Files | 删前请仔细确认 |

#### 关于预读取文件（Prefetch）
Windows 会记录每个程序启动时加载的文件，以便下次提前预读从而加速启动。删除后程序不会损坏，只是之后几次启动会略慢，Windows 会自动重建数据。SSD 用户几乎感觉不到差异。通常可以释放 **100–300 MB**。

#### 关于缩略图缓存（Thumbnail Cache）
用大图标浏览文件夹时，Windows 会把生成的缩略图预览保存在 `thumbcache_*.db` 文件里，下次打开时直接读取以加速显示。删除完全安全，原始文件不受任何影响，Windows 会在下次浏览时自动重新生成。通常释放 **50–500 MB**。

#### 关于大文件扫描
扫描以下目录中超过 50 MB 的文件：
`下载` · `桌面` · `文档` · `视频` · `AppData\Local` · `Program Files` · `Program Files (x86)`

### 常见问题

**会永久删除文件吗？**
不会。所有删除都走 Windows 回收站，随时可以还原。

**有些文件被跳过了，为什么？**
被其他程序占用（锁定）的文件无法移动。重启电脑后再次运行清理工具即可清除。

**需要联网吗？**
不需要。全部在本地运行，不向任何地方发送数据。

---

## 日本語

### 概要

Windows 11 向けのローカル Web ベースの C ドライブクリーナーです。不要なファイルをスキャンし、**ごみ箱**に安全に移動します（完全削除は一切行いません）。

### 主な機能

- 📊 ディスク使用量のドーナツグラフ（使用中 / 空き / 合計）
- ☑️ チェックボックス式のスキャン選択 — 種類を選んで **Scan** ボタンを押すだけ
- ⚡ WebSocket によるスキャン・削除のリアルタイム進捗表示
- 🗑️ ごみ箱経由の安全な削除 — いつでも復元可能
- 🔍 9 種類のスキャンカテゴリ + 大容量ファイル検索（50 MB 以上）
- ✅ 削除前の確認ダイアログ

### 必要環境

- Windows 10 / 11
- [Node.js](https://nodejs.org/) v18 以上

### インストールと起動

```bash
cd e:\code\cleaner
npm install
node server.js
```

ブラウザで **http://localhost:3399** を開いてください。

> **ヒント：** `C:\Windows\Temp`、プリフェッチ、Windows Update キャッシュなどのシステムフォルダを清掃するには、PowerShell を**管理者として実行**し、`node server.js` を起動してください。

### 使い方

1. スキャンしたい種類を**チェック**（カードまたは右上のチェックボックスをクリック）
2. **「Scan Selected (N)」** をクリックしてスキャン開始
3. 結果一覧でファイルを選択
4. **「Move to Recycle Bin」** をクリック → 確認ダイアログで決定
5. ファイルがごみ箱へ移動 — ごみ箱からいつでも復元できます

### スキャン種類の説明

| 種類 | パス | 備考 |
|------|------|------|
| 🗃️ Windows Temp | `C:\Windows\Temp` | 管理者権限が必要 |
| 📁 ユーザー Temp | `%TEMP%` | ロック中のファイルは自動スキップ |
| 🌐 Chrome キャッシュ | `%LOCALAPPDATA%\Google\Chrome\...\Cache` | 安全 |
| 🔷 Edge キャッシュ | `%LOCALAPPDATA%\Microsoft\Edge\...\Cache` | 安全 |
| 🦊 Firefox キャッシュ | `%APPDATA%\Mozilla\Firefox\...\cache2` | 安全 |
| 🔄 Windows Update | `C:\Windows\SoftwareDistribution\Download` | 管理者権限が必要 |
| 📋 システムログ | `C:\Windows\Logs` | 安全 |
| ⚡ プリフェッチ | `C:\Windows\Prefetch` | 削除後しばらく起動が遅くなる場合あり |
| 🖼️ サムネイルキャッシュ | `%LOCALAPPDATA%\Microsoft\Windows\Explorer` | 完全に安全 |
| 📦 大容量ファイル (>50MB) | ダウンロード・デスクトップ・ドキュメント・ビデオ・AppData・Program Files | 削除前に内容を確認 |

#### プリフェッチファイルについて
Windows は各プログラムの起動時に読み込むファイルを記録し、次回起動時に先読みすることで高速化します。削除してもプログラムに影響はありませんが、数回の起動後にデータが再構築されるまでわずかに遅くなる場合があります。**SSD ユーザー**はほとんど体感できません。通常 **100〜300 MB** の節約が可能です。

#### サムネイルキャッシュについて
大きいアイコン表示でフォルダを閲覧すると、Windows は `thumbcache_*.db` にサムネイルのプレビューを保存して再生成を省略します。削除しても元のファイルへの影響は一切ありません。次回フォルダを開いた際に Windows が自動的に再生成します。通常 **50〜500 MB** の節約が可能です。

#### 大容量ファイルスキャンについて
以下のフォルダで 50 MB を超えるファイルを検索します：
`ダウンロード` · `デスクトップ` · `ドキュメント` · `ビデオ` · `AppData\Local` · `Program Files` · `Program Files (x86)`

### よくある質問

**ファイルは完全に削除されますか？**
いいえ。すべてのファイルは Windows のごみ箱に移動されます。ごみ箱からいつでも復元できます。

**一部のファイルがスキップされました。なぜですか？**
他のプロセスに使用中（ロック）のファイルは移動できません。PC を再起動後に再度実行してください。

**インターネット接続は必要ですか？**
不要です。すべてローカルで動作します。データは外部に送信されません。

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Node.js + Express |
| Real-time | WebSocket (`ws`) |
| Recycle Bin | [`trash`](https://github.com/sindresorhus/trash) |
| Disk info | `systeminformation` |
| Frontend | Vanilla HTML / CSS / JavaScript |

## Project Structure

```
e:\code\cleaner\
├── server.js        # Express + WebSocket server (port 3399)
├── package.json
├── routes/
│   ├── disk.js      # GET  /api/disk
│   ├── scan.js      # POST /api/scan
│   └── clean.js     # POST /api/clean  (trash)
└── public/
    ├── index.html
    ├── style.css
    └── app.js
```
