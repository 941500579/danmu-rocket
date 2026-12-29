# bilibiliEx 小火箭版（Shadowrocket port）

上游：[nekosayax/bilibiliEx](https://github.com/nekosayax/bilibiliEx)（作者 nekosayax），AGPL-3.0。
本仓库是上游 Surge 脚本的拷贝，只加了 Shadowrocket 兼容兜底，功能逻辑未改：

- `$argument` 同时接受 JSON 和 `k=v;k=v` 两种写法（模块里用分号写法，避免逗号被脚本行解析切开）
- `$utils.ungzip` 改为可选：小火箭若没有这个 API，gzip 压缩的 gRPC 帧原样放行，不报错、不卡请求（该帧的去广告打折）
- `TextEncoder` / `TextDecoder` 缺失时用 UTF-8 兜底实现
- 清空 `$persistentStore` 时写空字符串代替 `null`

模块外壳相对上游 Surge 版的改动：

- 参数 `{{{...}}}` 全部替换为上游默认值（多数 1，关注页最常访问仅显示直播 0，CDN 主机名 0）；开关仍可在哔哩哔哩「我的」→「bilibiliEx」设置页调整
- `DEST-PORT` 改小火箭写法 `DST-PORT`（PCDN 端口 4480/4483/9102 拒绝）
- `[Map Local]`、`[Body Rewrite]`（jq）、`[MITM]`（含 `h2 = true`）原样保留，小火箭均支持
- 脚本指向本仓库，`script-update-interval=86400`

## 使用

1. 小火箭导入 `bilibiliEx.sgmodule` 并启用
2. 必须开启 HTTPS 解密（MITM）并安装、信任 CA 证书；模块已带 `h2 = true`（需 Shadowrocket 2.2.81+）
3. 打开哔哩哔哩，「我的」→「bilibiliEx」可调开关，保存后刷新页面生效

解密域名：manga.bilibili.com、api.live.bilibili.com、api.vc.bilibili.com、app.bilibili.com、app.biliapi.net、app.biliapi.com、api.bilibili.com、api.biliapi.net、grpc.biliapi.net、grpc.bilibili.com、api.live.biliapi.net

## 许可证

AGPL-3.0，与上游一致。许可证全文见上游仓库 LICENSE：
https://github.com/nekosayax/bilibiliEx/blob/main/LICENSE
