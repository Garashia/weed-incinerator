# 雑草焼却局 / WEED INCINERATOR

敵のいない、Three.jsの一人称視点の雑草焼却サンドボックス。

**プレイ:** https://garashia.github.io/weed-incinerator/

## 操作
- WASD: 移動 / Shift: ダッシュ
- マウス: 視点 / 左クリック長押し: 放射
- Esc: 一時停止 / R: 再配置
- タッチ端末: 左下のスティック、画面ドラッグ、右下の放射ボタン
- 燃料は無限。全株の焼却が目標。ゲーム内の数値は演出用であり、現実の火災や装置を再現するものではありません。

## 実装と調査メモ
Three.js r170（CDN固定バージョン）を使用。ビルド不要の単一HTMLで、アセットはすべて手続き生成。

- 草：曲がった三角形の葉を独自生成。InstancedMeshで株をまとめて描画。インスタンス色・サイズを徐々に変えて炭化を表す。
- 延焼：近隣の株のインデックスを事前計算。各株に未燃焼／燃焼／炭化の状態と演出用の蓄積値を用意し、固定間隔で状態を更新する。ゲーム内の隣接グラフのみが燃える。
- 炎・煙・火の粉：種類別に上限つき配列を用い、BufferGeometryの点群とShaderMaterialで描画する。GLSLのノイズと円形マスクで輪郭を崩し、寿命に応じて発色・大きさ・透明度を変える。炎・火の粉は加算合成、煙は通常の透明合成。
- 焦げ跡：地面に貼ったCanvasTextureへ不規則な暗色グラデーションを描き足す。炭化した草の縮小メッシュと小さな不規則形状の炭カスを残す。
- FPS：Pointer Lock API、カメラのヨー／ピッチ、移動ベクトル、照準とカメラに取り付けた架空装置。タッチ端末も基本操作に対応。
- パーティクルには上限を設け、煙の描画順はカメラからの距離で更新する。
- GitHub Pages: mainブランチのルートから公開。

### 参考資料
- [Three.js InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html)
- [Three.js ShaderMaterial](https://threejs.org/docs/pages/ShaderMaterial.html)
- [Three.js PointerLockControls](https://threejs.org/docs/pages/PointerLockControls.html)（設計の参考。ゲームは標準Pointer Lock APIを直接使用）
- [GitHub Pages 公開ソース設定](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## ローカル実行
```sh
python -m http.server 8000
```
http://localhost:8000 を開く。WebGL 2対応ブラウザとThree.js CDNへの接続が必要。
