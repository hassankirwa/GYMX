# GitHub setup — GYMX

Local git is initialized and the initial commit is on branch `main`.  
The remote `https://github.com/hassankirwa/GYMX` does **not** exist yet — create it, then push.

## Troubleshooting: HTTP 408 timeout on push

If you see `RPC failed; HTTP 408` or `the remote end hung up unexpectedly` on a slow connection, retry with HTTP/1.1 and a longer timeout (does not change global git config):

```bash
cd C:\Users\hassan.kirwa\Documents\GYMX
git -c http.version=HTTP/1.1 \
    -c http.postBuffer=524288000 \
    -c http.lowSpeedLimit=1000 \
    -c http.lowSpeedTime=600 \
    push -u origin main
```

Other options:

- **SSH (recommended long-term):** Add an SSH key to GitHub, then  
  `git remote set-url origin git@github.com:hassankirwa/GYMX.git`
- **SSH over port 443** (if port 22 blocked):  
  `git remote set-url origin ssh://git@ssh.github.com:443/hassankirwa/GYMX.git`
- Retry on a faster network (first push is ~5–6 MB including screenshots)

---

1. Open [github.com/new](https://github.com/new)
2. Repository name: **GYMX**
3. Owner: **hassankirwa**
4. **Do not** add README, .gitignore, or license (already in local repo)
5. Create repository
6. In your terminal:

```bash
cd C:\Users\hassan.kirwa\Documents\GYMX
git push -u origin main
```

Git Credential Manager should prompt for GitHub login if needed.

## Option B — Personal access token (for agent/automation)

If you want the agent to create the repo for you, provide a GitHub PAT with `repo` scope (do not paste it in chat if your policy forbids — use env var instead):

```bash
export GITHUB_TOKEN="ghp_..."
curl -X POST -H "Authorization: token $GITHUB_TOKEN" \
  -H "Accept: application/vnd.github+json" \
  https://api.github.com/user/repos \
  -d '{"name":"GYMX","description":"Unified gym management platform — Admin, Mobile, NestJS backend","private":false}'

cd C:\Users\hassan.kirwa\Documents\GYMX
git push -u origin main
```

## Option C — Install GitHub CLI

```bash
# Windows (PowerShell as admin)
winget install GitHub.cli

gh auth login
gh repo create hassankirwa/GYMX --public --source=. --remote=origin --push
```

## What was committed

- `GYMX-Admin-Portal/` — legacy admin + API
- `GYMX-Mobile/` — legacy mobile + API  
- `gymx-backend/` — NestJS scaffold (partial)
- `docs/` — context, logic inventory, architecture plan, tracking

**Note:** Previous separate `.git` folders inside Admin-Portal and Mobile were removed so this is one unified repository.

## After push

Update [docs/TRACKING.md](./TRACKING.md) checklist: mark GitHub remote pushed.

Repository URL: https://github.com/hassankirwa/GYMX
