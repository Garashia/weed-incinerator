# 雑草焼却局 / WEED INCINERATOR

敵のいない、Three.jsの一人称視点の雑草焼却サンドボックス。

**プレイ:** https://garashia.github.io/weed-incinerator/

## 操作
- WASD: 移動 / Shift: ダッシュ
- マウス: 視点 / 左クリック長押し: 放射
- Esc: 一時停止 / R: 再配置
- タッチ端末: 左下のスティック、画面ドラッグ、右下の放射ボタン
- 燃料は無限。全ての草の葉の焼却が目標。ゲーム内の数値は演出用であり、現実の火災や装置を再現するものではありません。

## 残草レーダー
- 右上のミニマップ：緑は未焼却、橙は燃焼中、灰色は焼却済み。白い矢印はプレイヤーの現在位置と向き。
- 最寄りの未焼却の葉を自動選択し、方向・距離を表示。視野に入ると現地にマーカーが表示される。
- 最後の区画も見つけやすいよう、残り20区画未満では緑の点を拡大。既に燃焼中の区画は誘導対象から外す。

## Light & Wind グラフィック
- 草と地面：バーニングテクスチャ上で太陽方向の短い光線を6点サンプリングし、葉による遮蔽を近似（全シーンのハードウェアRT/パストレーシングではない）。
- 草：連続的なマルチオクターブ風ノイズ、葉の法線、拡散光、裏面透過の近似、葉先の反射と燃焼中の発光。状態によって揺れが減る。
- 地面：タイル可能な手続き生成のタンジェント空間法線マップと既存の動的焦げテクスチャを合成。周囲の静的オブジェクトはPCFソフトシャドウ。
- 深度：不透明なシーンをDepthTexture付きレンダーターゲットに描き、深度比較でスクリーンスペースの遮蔽を近似。炎と煙は地面や物体と交差したときに柔らかくフェードする。別のレンダーターゲットを使うため深度テクスチャへの読み書き競合がない。
- 光：燃焼中の近隣区画に動的ライトを配置。空のプロシージャル雲、太陽の光輪、ハーフフロート対応時はHDR合成、発光周辺のブルームとACESトーンマッピング。
- メニューから「高」と「軽量」を切替可能。軽量では光線サンプリング、SSAO近似、ブルームを省略、描画解像度を下げる。深度を使った粒子と法線は継続。

## 実装と調査メモ
Three.js r170（CDN固定バージョン）を使用。ビルド不要の単一HTMLで、アセットはすべて手続き生成。

- 草：ファー描画の shells + fins を応用したハイブリッド。中遠景は13枚の水平シェル、近景は交差フィンで葉の細さ、曲がり、風揺れ、葉先の焦げを表現。草を株ごとに独立したMeshとして描かず、近景フィンも8m単位のインスタンスバッチにまとめ、距離と視錐台で描画を絞る。
- バーニングテクスチャ：512×512のRGBA DataTexture。各葉に固有テクセルを対応付け、R=熱／乾燥、G=炭化、B=残火、A=個体シード（ゼロは草なし）を格納。シェーダーは葉の高さ、葉先の焼け、縁の欠け、色、発光をテクセルごとに変える。
- 延焼：従来の区画単位の隣接グラフは演出用の延焼管理に使い、さらに葉ごとに異なる露出、着火の遅れ、抵抗値、消費進捗を更新。焼却率は完全に炭化した葉の本数を表示する。これは現実の燃焼物理を模擬するものではない。
- 炎・煙・火の粉：種類別に上限つき配列を用い、BufferGeometryの点群とShaderMaterialで描画する。GLSLのノイズと円形マスクで輪郭を崩し、寿命に応じて発色・大きさ・透明度を変える。炎・火の粉は加算合成、煙は通常の透明合成。
- 地面：元のCanvasTextureに加え、128×128の動的な地表DataTextureを参照し、連続的な焦げ、黒い煤、赤熱の粒をシェーダーで混合。熱と残火は減衰し、炭化は残る。焼却後の短く黒い葉と立体炭カスも保持。
- FPS：Pointer Lock API、カメラのヨー／ピッチ、移動ベクトル、照準とカメラに取り付けた架空装置。タッチ端末も基本操作に対応。
- パーティクルには上限を設け、煙の描画順はカメラからの距離で更新する。
- GitHub Pages: mainブランチのルートから公開。

### 参考資料
- [Three.js DepthTexture](https://threejs.org/docs/pages/DepthTexture.html)
- [Three.js MeshStandardMaterial](https://threejs.org/docs/pages/MeshStandardMaterial.html) — 法線マップ。
- [Three.js WebGLRenderTarget](https://threejs.org/docs/pages/WebGLRenderTarget.html)
- [Three.js Color Management](https://threejs.org/manual/pages/color-management.html)
- [Lengyel et al., Real-Time Fur over Arbitrary Surfaces (2001)](https://gfx.cs.princeton.edu/pubs/Lengyel_2001_RFO/index.php) — shells + fins の原理。
- [Three.js Indexed Textures for Picking and Color](https://threejs.org/manual/pages/indexed-textures.html) — RGBA DataTexture の動的更新。
- [Three.js How to update things](https://threejs.org/manual/pages/how-to-update-things.html) — 属性・テクスチャによる描画状態の更新。
- [Three.js InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html)
- [Three.js ShaderMaterial](https://threejs.org/docs/pages/ShaderMaterial.html)
- [Three.js PointerLockControls](https://threejs.org/docs/pages/PointerLockControls.html)（設計の参考。ゲームは標準Pointer Lock APIを直接使用）
- [GitHub Pages 公開ソース設定](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## ローカル実行
```sh
python -m http.server 8000
```
http://localhost:8000 を開く。WebGL 2対応ブラウザとThree.js CDNへの接続が必要。
