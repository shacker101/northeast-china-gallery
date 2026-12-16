import { AUTHOR_INFO, PHOTOS, TELEMETRY } from '../data/catalog';
import { closeTopLayerDialog, wireDialogBehavior } from '../utils/top-layer';

export function createAboutDialog(dialog: HTMLDialogElement): { open: () => void } {
  dialog.innerHTML = `
    <div class="about-dialog-inner">
      <div class="about-dialog-head">
        <div>
          <p class="section-kicker" style="margin-bottom:4px;">COLOPHON · 展览志</p>
          <h1 class="about-dialog-title" id="about-dialog-title">${AUTHOR_INFO.exhibitionZh} / ${AUTHOR_INFO.exhibitionEn}</h1>
        </div>
        <button type="button" class="icon-btn" id="about-close-btn" autofocus>关闭</button>
      </div>

      <div class="about-dialog-body">
        <p>
          本在线摄影画廊由作者 <strong>${AUTHOR_INFO.displayNameZhParen}</strong> 于 2026 年 11 月拍摄并整理，完整收录哈尔滨与大庆四日行程中的全部 <strong>${PHOTOS.length} 幅</strong>作品，未做任何删减或比例裁切。
        </p>
        <p>
          站点采用「北国暗房画册」视觉体系：默认暗房深黑底色还原银盐观片体验，亦可一键切换至宣纸浅色阅读模式；每幅作品均基于原始高分辨率底片生成多阶响应图像，并实时提取主色调色板与完整 EXIF 档案。
        </p>
        <dl class="about-spec-list">
          <div class="about-spec-item"><dt>作者署名</dt><dd>${AUTHOR_INFO.displayName}</dd></div>
          <div class="about-spec-item"><dt>拍摄时间</dt><dd>2026.11.12 — 2026.11.15</dd></div>
          <div class="about-spec-item"><dt>摄影器材</dt><dd>NIKON Z 7 · 24–70mm f/2.8 S</dd></div>
          <div class="about-spec-item"><dt>作品规模</dt><dd>${TELEMETRY.total} 幅（${TELEMETRY.landscapeCount} 横 · ${TELEMETRY.portraitCount} 竖 · ${TELEMETRY.panoramaCount} 宽银幕）</dd></div>
          <div class="about-spec-item"><dt>快捷键</dt><dd>← / → 切图 · Z 缩放 · I 信息栏 · Esc 退出</dd></div>
          <div class="about-spec-item"><dt>排版字体</dt><dd>Noto Serif SC / Noto Sans SC / Cormorant Garamond / IBM Plex Mono</dd></div>
        </dl>
      </div>
    </div>
  `;

  wireDialogBehavior(dialog);

  dialog.querySelector('#about-close-btn')?.addEventListener('click', () => {
    void closeTopLayerDialog(dialog);
  });

  return {
    open() {
      if (!dialog.open) {
        dialog.showModal();
      }
    },
  };
}
