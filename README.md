# KABU DRIVE 🚗

投資スタイル診断＆生涯シミュレーションのWebアプリ。

- **8タイプ診断**：リスク姿勢 × 判断スタイル × 関与度の3軸で分類
- **投資の安全運転チェック**：運転免許メタファーで安全運転アドバイス（🟢点検OK / 🟡要注意 / 🔴危険）
- **生涯シミュレーション**：複利＋積立で65歳時点の予想資産を可視化

## 技術スタック
React + Vite + TypeScript + Tailwind CSS v4。データは `localStorage` に保存（ログイン不要）。

## 開発
```bash
npm install
npm run dev
```

## ビルド
```bash
npm run build
```

## デプロイ
`main` ブランチへ push すると GitHub Actions が自動で GitHub Pages にデプロイします。
公開URL: `https://<user>.github.io/kabu-drive/`

> 本アプリは教育目的のシミュレーションツールです。投資は自己責任で。将来の成果を保証するものではありません。
