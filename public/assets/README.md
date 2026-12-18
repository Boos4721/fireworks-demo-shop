# 静态资源说明

本目录下的演示图片（jpg/webp）和预览视频（mp4）体积较大，未纳入源码仓库。本地运行时请把原始媒体文件放回本目录，前端 `index.html` 按以下文件名引用：

- `1155e947a4.jpg`
- `2a6428e023.webp`
- `65dc3f40fc.jpg`
- `8673813d9a.jpg`
- `957f1563be.webp`
- `eb01523f40.mp4`
- `f996981a9c.jpg`

如需在仓库中版本化管理这些媒体，建议启用 Git LFS：

```bash
git lfs track "public/assets/*.mp4" "public/assets/*.webp" "public/assets/*.jpg"
git add .gitattributes
```
