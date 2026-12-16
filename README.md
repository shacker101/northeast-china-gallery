# 北地初冬 · NORTH OF NOVEMBER

初冬纪实摄影作品画廊（哈尔滨与大庆四日影像志，共 51 幅作品）。

## 特性

- **环境变量配置作者署名**：通过 `VITE_AUTHOR_NAME`（及可选 `VITE_AUTHOR_NAME_EN`）在构建期注入页面标题、Meta 标签、封面署名、前言落款、页脚与展览志弹窗。
- **零大图入库 & Vercel 构建期拉取 S3**：`photos/`、`public/gallery/` 与 `src/data/photos-meta.generated.json` 均已加入 `.gitignore`。本地开发可直接使用 `photos/`；在 Vercel 部署时自动从 S3 / S3 兼容存储（AWS S3、Cloudflare R2、阿里云 OSS、腾讯云 COS、MinIO）或公开 CDN 拉取原图，使用纯 JS（`exifr` + `sharp`）提取 EXIF 并生成多阶 WebP/JPG，无需任何系统原生 `exiftool` 依赖。
- **ETag 增量构建缓存**：基于 `node_modules/.cache/ncg-gallery-cache/` 记录 S3 对象列表与 ETag；当照片未变化时，Vercel 重复部署会直接命中缓存跳过下载与图像转码。
- **跨平台自托管中文字体**：内嵌 `@fontsource-variable/noto-serif-sc` 与 `@fontsource-variable/noto-sans-sc`（按 unicode-range 自动分片按需加载），配合 `PingFang SC` / `Microsoft YaHei` / `Songti SC` 系统回退与 `font-size-adjust: from-font`，确保访客未安装本地思源字体时也能获得一致的排版效果。

## 本地开发

```bash
pnpm install
pnpm run prepare:photos
pnpm run dev
```

## Vercel 部署指南

1. **上传原图到对象存储**
   将本地 `photos/` 目录下的全部 `.jpg` 文件上传至 S3 存储桶的 `photos/` 前缀下（例如 `s3://your-bucket/photos/DSC_0635.jpg`）。

2. **推送代码到 Git 仓库**
   `.gitignore` 已自动排除 `photos/`、生成图与环境变量文件，无需手动清理即可提交推送。

3. **在 Vercel 项目设置中配置 Environment Variables**
   参考 `.env.example`：
   - `VITE_AUTHOR_NAME`：作者署名（如 `林川`）
   - `VITE_AUTHOR_NAME_EN`：可选英文/拼音署名（如 `Lin Chuan`，留空则不显示括号英文）
   - `S3_BUCKET`：存储桶名称
   - `S3_REGION`：区域（R2 可填 `auto`）
   - `S3_PREFIX`：对象前缀，默认 `photos/`（若直接放在桶根目录可设为 `""`）
   - `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY`：具有只读权限（`s3:ListBucket`、`s3:GetObject`）的凭证
   - `S3_ENDPOINT`：（可选）R2 / OSS / COS / MinIO 自定义 Endpoint
   - `S3_FORCE_PATH_STYLE`：（可选）MinIO 等自建兼容服务可设为 `true`

   > 如不想配置 S3 凭证且原图已开放公网访问，也可只设置 `PHOTOS_PUBLIC_BASE_URL`（如 `https://cdn.example.com/photos`）。

4. **触发部署**
   `vercel.json` 已预设 `pnpm install --frozen-lockfile` 与 `pnpm run build`（自动执行 `prepare:photos && vite build`）。

## 常用脚本

- `pnpm run sync:photos`：仅执行照片同步（本地检测 / S3 / 缓存恢复）
- `pnpm run prepare:photos`：同步照片并生成 `public/gallery/` 与 EXIF 元数据
- `pnpm run typecheck`：TypeScript 类型检查
- `pnpm run build`：完整生产构建（含照片处理）
- `pnpm run verify`：使用本机 Chromium 运行端到端浏览器验证
