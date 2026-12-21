<!doctype html>
<html lang="zh-Hans">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="color-scheme" content="dark">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; base-uri 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; media-src 'self' file: blob:; img-src 'self' file: data:; connect-src 'self'">
<title>Forma · 放映室</title>
<link rel="icon" href="data:,">
<style>/*SCREEN_CSS*/</style>
</head>
<body>
<header class="mast">
 <div class="word"><em>Forma</em><span>放映室</span></div>
 <nav aria-label="片单来源"><button id="book" aria-pressed="true">X 收藏 <i></i></button><button id="source" aria-pressed="false">抖音对照 <i></i></button></nav>
 <div class="headright"><button id="keys" title="快捷键（?）" aria-label="快捷键">@keyboard@</button><button id="focus" aria-pressed="false" aria-label="专注模式" title="专注模式（H）">@focus-centered@</button></div>
</header>
<main>
 <section id="theater" aria-label="静音播放器">
  <div id="stage">
   <div id="spill"></div>
   <div id="matte">
    <div id="match" hidden><span>抖音原片</span><span>三维重建</span></div>
    <div id="picture">
     <video id="film" muted playsinline preload="auto" disablepictureinpicture aria-label="静音样片"></video>
     <canvas id="closeView" hidden aria-hidden="true"></canvas>
     <div id="preview" aria-hidden="true"></div>
    </div>
   </div>
   <button id="clear" aria-pressed="false" hidden title="切换水珠效果（M）"><span>@droplet@雾窗</span><span>@droplet-off@清晰</span></button>
   <button id="macro" hidden aria-pressed="false" title="切换局部或全景（C）"><span>@zoom-in@看局部</span><span>@zoom-out@看全景</span></button>
   <div id="loading" hidden>载入画面</div>
   <div id="fault" hidden role="alert"><p>这段视频暂时无法播放。</p><button id="retry">重新载入</button><a id="original">打开视频文件 @arrow-up-right@</a></div>
   <button id="back" hidden aria-label="退出专注模式" title="退出专注模式（H）">@arrows-minimize@</button>
  </div>
  <div id="transport">
   <div class="timeline"><input id="seek" type="range" min="0" max="1" step="1" value="0" aria-label="画面进度"><div id="marks"></div></div>
   <div class="deck">
    <div class="cluster">
     <button class="minor" id="prev" title="上一段（P）" aria-label="上一段">@player-skip-back@</button>
     <button id="play" title="播放或暂停（空格）" aria-label="播放"><span>@player-play@</span><span>@player-pause@</span></button>
     <button class="minor" id="next" title="下一段（N）" aria-label="下一段">@player-skip-forward@</button>
     <output id="clock"><b id="now">00.00</b><span> / </span><span id="length">00.00</span></output>
    </div>
    <div class="cluster frames">
     <button id="earlier" title="上一帧（左方向键）" aria-label="上一帧">@chevron-left@</button>
     <output id="number" aria-label="当前帧"></output>
     <button id="later" title="下一帧（右方向键）" aria-label="下一帧">@chevron-right@</button>
    </div>
    <div class="cluster">
     <button id="rate" title="切换播放速度（S）" aria-label="切换播放速度">1×</button>
     <button id="repeat" title="单段循环（L）" aria-label="单段循环" aria-pressed="false"><span>@repeat@</span><span>@repeat-once@</span></button>
     <button id="full" title="全屏（F）" aria-label="全屏"><span>@maximize@</span><span>@minimize@</span></button>
    </div>
   </div>
  </div>
 </section>
 <aside id="sidebar" aria-label="片单">
  <div class="record">
   <div class="kicker"><span id="collection"></span><span class="hair"></span><span id="count"></span></div>
   <div class="line"><h1 id="title" aria-live="polite"></h1><a id="open" href="forma-feet.html">@rotate-3d@<span>转动模型</span></a></div>
   <p id="info"></p>
   <div id="cues" aria-label="动作节点" hidden></div>
  </div>
  <div class="sectionhead"><h2>片单</h2><span id="byline"></span></div>
  <div id="queue" role="list"></div>
  <div class="foot"><span id="origin"></span><button id="detail" aria-label="查看制作说明">制作说明</button></div>
 </aside>
</main>
<dialog id="help" aria-labelledby="helpTitle">
 <div class="dialogHead"><h2 id="helpTitle">快捷键</h2><button aria-label="关闭">@x@</button></div>
 <dl>
  <dt>播放或暂停</dt><dd><kbd>空格</kbd></dd><dt>上一帧和下一帧</dt><dd><kbd>←</kbd> <kbd>→</kbd></dd>
  <dt>上一段和下一段</dt><dd><kbd>P</kbd> <kbd>N</kbd></dd><dt>播放速度</dt><dd><kbd>S</kbd></dd>
  <dt>单段循环</dt><dd><kbd>L</kbd></dd><dt>切换鞋款或雾窗</dt><dd><kbd>M</kbd></dd>
  <dt>抖音局部与全景</dt><dd><kbd>C</kbd></dd><dt>专注模式</dt><dd><kbd>H</kbd></dd><dt>全屏</dt><dd><kbd>F</kbd></dd>
 </dl>
</dialog>
<dialog id="about" aria-labelledby="notesTitle">
 <div class="dialogHead"><h2 id="notesTitle">制作说明</h2><button aria-label="关闭">@x@</button></div>
 <h3>抖音对照</h3><p>左边是原片选段，右边是相同时刻的模型。五组共跟踪 819 帧。根据单个机位看得清的位置推算关节角度，画面遮挡和镜头深度都会影响结果。</p>
 <h3>X 收藏</h3><p>根据收藏视频里的关键姿势和大致时序手工重建动作，用五款虚拟模型演示。片单中的每一项是一个动作片段，同一条收藏可能拆成几段。这里仅播放三维渲染。</p>
 <h3>逐帧查看</h3><p>点击画面暂停，用左右方向键或帧号两侧的按钮逐帧检查。「转动模型」打开相应的三维姿势，构图会适应屏幕。抖音选段可点「看局部」同步放大，拖动画面移动左右两个取景框。点「同帧对照」查看跟踪点。</p>
</dialog>
<noscript>请启用 JavaScript 以播放本地样片。</noscript>
<script>/*SCREEN_JS*/</script>
</body>
</html>
