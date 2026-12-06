# maref.cc website (Astro)

生产站点：https://maref.cc（Cloudflare Pages 项目 `maref-cc`）。

## 发布

生产发布由 GitHub Actions 执行：`.github/workflows/deploy-maref-cc.yml`

- 触发：push 到 `main` 且改动 `website/**`（或手动 `workflow_dispatch`）
- 流程：`pnpm install --frozen-lockfile` → `pnpm build` → `wrangler pages deploy dist --project-name=maref-cc --branch main` → 核对 `maref.cc/llms.txt` 的 `Version:` 与仓库一致
- 依赖 secrets：`CLOUDFLARE_API_TOKEN`（Account → Cloudflare Pages → Edit）、`CLOUDFLARE_ACCOUNT_ID`

手工兜底（仅故障时）：

```sh
pnpm install --frozen-lockfile
pnpm deploy   # 需先 wrangler login
```

## 注意

`docs/website/` 是 **maref.org 的 Docusaurus 站点**，发布到 Cloudflare Pages 项目 `maref-docs`；不要在 `docs/website` 下执行 `wrangler pages deploy`，否则会用文档站覆盖 `maref-cc`。

## IndexNow 校验文件

`public/indexnow.txt` 与 `public/<key>.txt` 是 IndexNow 的公开校验文件，**必须入库**。
它们曾被 `.gitignore` 排除，导致 Actions 部署后 `https://maref.cc/indexnow.txt` 404，IndexNow 推送验签失败。
这两个文件是公开可访问的验证凭据，不是密钥，不要重新加回忽略规则。
