# Run the stack on a Google Compute Engine VM

This guide covers syncing the repo from your laptop to an Ubuntu VM on GCP, running the Docker stack, opening ports, and fixing common issues (SSH, `rsync`, Docker permissions, firewall tags).

Replace placeholders:

- `<USER>` — Linux user on the VM (e.g. `sunil`)
- `<VM_IP>` — instance external IP (e.g. from Cloud Console or `gcloud compute instances list`)
- `<ZONE>` — instance zone (e.g. `asia-south1-a`)
- `<INSTANCE>` — instance name
- `<PROJECT>` — GCP project ID

---

## 1. Prerequisites

- **On the VM:** Ubuntu (or similar) with Docker available (`docker.io` + Compose plugin, or Docker Engine).
- **On your laptop:** Repo with a filled-in `.env` (see [.env.example](../.env.example)), `rsync`, `ssh`, and optionally `gcloud` and `scp`.
- **GCP:** A VM with SSH access (project SSH keys, OS Login, or your public key in instance metadata).

### Deploy later changes from your laptop

After the VM has a first-time copy of the repo, use the helper script (from the repo root):

```bash
cp scripts/deploy-vm.env.example scripts/deploy-vm.env
# Edit scripts/deploy-vm.env — set DEPLOY_VM_HOST (and user/key if needed)

./scripts/deploy-vm.sh              # rsync only
./scripts/deploy-vm.sh --rebuild    # rsync + docker compose up -d --build on the VM
```

`scripts/deploy-vm.env` is gitignored. By default **`.env` is not synced** so the VM keeps its own `AUTH_URL` and secrets; use `--sync-env` if you intentionally want to overwrite the remote `.env`.

---

## 2. SSH into the VM

If you use a Google-generated key on your Mac:

```bash
ssh -i ~/.ssh/google_compute_engine <USER>@<VM_IP>
```

Or:

```bash
gcloud compute ssh <INSTANCE> --project=<PROJECT> --zone=<ZONE>
```

**`Permission denied (publickey)`:** Ensure your **public** key is on the VM (Console → VM → Edit → SSH keys, or metadata), and use the matching **private** key with `-i`. Run heavy `gcloud` / firewall commands from your **laptop** if the VM’s service account has limited API scopes.

---

## 3. Install `rsync` on the VM (required for laptop → VM `rsync`)

`rsync` must exist **on both** ends. On minimal Ubuntu:

```bash
sudo apt update
sudo apt install -y rsync
```

---

## 4. Copy the project from your laptop (not from inside SSH)

**Run these on your Mac** (or wherever the repo lives). The prompt must **not** be `<USER>@<INSTANCE>`.

From the repo root:

```bash
cd /path/to/Gusto-Resto

rsync -avz -e "ssh -i ~/.ssh/google_compute_engine" \
  --exclude '.git' \
  --exclude 'node_modules' \
  --exclude '**/target' \
  --exclude '**/.next' \
  ./ <USER>@<VM_IP>:~/Gusto-Resto/
```

Copy `.env` if it was not included or you keep it only locally:

```bash
scp -i ~/.ssh/google_compute_engine .env <USER>@<VM_IP>:~/Gusto-Resto/.env
```

**Common mistakes**

- Running `rsync`/`scp` **on the VM** with paths like `/Users/...` (those paths exist only on macOS).
- Using `-e "ssh -i ..."` on the VM when the private key only exists on the laptop.

---

## 5. Docker: non-root user

If you see `permission denied` on `/var/run/docker.sock`:

```bash
sudo usermod -aG docker <USER>
```

Then **start a new session** (log out and SSH again, or run `newgrp docker`) and verify:

```bash
groups    # should include docker
docker ps
```

---

## 6. Start the stack

On the VM:

```bash
cd ~/Gusto-Resto
./scripts/run-local.sh
```

Or: `docker compose up --build` from the repo root.

Default UI port: **13000**; gateway: **13070** (see [README](../README.md) and [docker/compose/frontend.yml](../docker/compose/frontend.yml)).

Confirm locally on the VM:

```bash
curl -sS -o /dev/null -w "%{http_code}\n" http://127.0.0.1:13000/
```

You want a normal HTTP response (e.g. `200` or redirect).

---

## 7. GCP firewall: expose the app

**Production ([https://gustokitchen.hopto.org](https://gustokitchen.hopto.org/)):** nginx terminates TLS on **443** and proxies to the Docker UI on **127.0.0.1:13000**. Allow **TCP 443** (and **80** if you redirect HTTP→HTTPS). You can omit **13000** from public firewall rules if nginx is the only ingress and the frontend port is bound to localhost.

**Direct Docker ports (no reverse proxy):** Create an **ingress** rule for **TCP 13000** (and **13070** only if the browser calls the gateway directly; the default Next.js setup uses same-origin `/api/gateway` and does not need 13070 open to browsers).

**Critical:** If the rule uses **target tags**, the VM must have **those exact tags**. Tags are **not** inferred from the instance name.

Example: VM tags are often `http-server` and `https-server`. A rule with `--target-tags=my-instance-name` will **not** apply until you either:

- add that tag to the VM, or  
- change the rule to use a tag the VM already has (e.g. `http-server`).

Example (adjust tags to match your VM — check **Compute Engine → VM instance → Edit → Network tags**):

```bash
gcloud compute firewall-rules create allow-gusto-ui \
  --project=<PROJECT> \
  --network=default \
  --direction=INGRESS \
  --action=ALLOW \
  --rules=tcp:13000,tcp:13070 \
  --source-ranges=0.0.0.0/0 \
  --target-tags=http-server
```

HTTPS in front of nginx (production hostname **gustokitchen.hopto.org**): allow **443** (and **80** if you serve ACME or HTTP→HTTPS redirects):

```bash
gcloud compute firewall-rules create allow-gusto-https \
  --project=<PROJECT> \
  --network=default \
  --direction=INGRESS \
  --action=ALLOW \
  --rules=tcp:443,tcp:80 \
  --source-ranges=0.0.0.0/0 \
  --target-tags=https-server
```

Prefer running this from your **laptop** with `gcloud auth login` if `gcloud` on the VM reports **insufficient authentication scopes**.

**Verify rule vs VM:**

```bash
gcloud compute firewall-rules describe allow-gusto-ui --project=<PROJECT> \
  --format="yaml(targetTags,sourceRanges,allowed)"

gcloud compute instances describe <INSTANCE> --zone=<ZONE> --project=<PROJECT> \
  --format="get(tags.items)"
```

`targetTags` on the rule must overlap the VM’s tags (or use a rule with no target tags that applies to all instances in the network, if acceptable for your environment).

---

## 8. Environment URL and OAuth

**Rule:** `AUTH_URL` must be exactly the origin in the browser address bar (scheme + host + port, no path, no trailing slash). NextAuth uses it for OAuth callbacks and session cookies.

Compose sets `NEXTAUTH_URL` from the same value (see [docker/compose/frontend.yml](../docker/compose/frontend.yml)).

**CORS:** If you do **not** set `GATEWAY_CORS_ALLOWED_ORIGINS`, the API gateway default list includes `localhost`, `127.0.0.1`, **and your `AUTH_URL`** (see [docker/compose/api-gateway.yml](../docker/compose/api-gateway.yml)). Override `GATEWAY_CORS_ALLOWED_ORIGINS` only if you need extra origins (comma-separated).

### Production: `https://gustokitchen.hopto.org` (nginx + HTTPS)

Users open **[https://gustokitchen.hopto.org](https://gustokitchen.hopto.org/)** (port **443**; no `:13000` in the URL). On the VM, in `~/Gusto-Resto/.env`:

```env
AUTH_URL=https://gustokitchen.hopto.org
```

In [Google Cloud Console](https://console.cloud.google.com/apis/credentials) → your **Web application** OAuth client:

- **Authorized JavaScript origins:** `https://gustokitchen.hopto.org`
- **Authorized redirect URIs:** `https://gustokitchen.hopto.org/api/auth/callback/google`

**nginx** should proxy to the Docker frontend (e.g. `http://127.0.0.1:13000`) and forward:

```nginx
proxy_set_header Host              $host;
proxy_set_header X-Real-IP         $remote_addr;
proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
proxy_set_header X-Forwarded-Proto $scheme;
proxy_set_header X-Forwarded-Host  $host;
```

A complete production example for this domain is committed at [docs/nginx/gustokitchen.hopto.org.conf](./nginx/gustokitchen.hopto.org.conf).

Use `$scheme` = `https` on your TLS `server` block. The frontend enables `trustHost` for NextAuth; **`AUTH_URL` must still match the public HTTPS origin** so Google receives the correct `redirect_uri`.

**CORS / checkout / reservations:** Prefer proxying **`/`** (all paths) to the Docker **frontend** (`127.0.0.1:13000`) so browser calls stay on `/api/gateway/...` and Next.js rewrites them to the gateway internally (no browser CORS). If you instead proxy **`/api/...`** straight to the gateway (`:13070`), the browser sends `Origin: https://gustokitchen.hopto.org` and the gateway must allow it — set **`AUTH_URL=https://gustokitchen.hopto.org`**; the stack passes it into the gateway and merges it into CORS (see [docker/compose/api-gateway.yml](../docker/compose/api-gateway.yml)).

Restart the stack after changing `.env` (`docker compose up -d` or `./scripts/run-local.sh`).

Verify gateway preflight from any machine:

```bash
curl -i -X OPTIONS "https://gustokitchen.hopto.org/api/gateway/actuator/health" \
  -H "Origin: https://gustokitchen.hopto.org" \
  -H "Access-Control-Request-Method: GET"
```

Expected: `2xx` response with `Access-Control-Allow-Origin: https://gustokitchen.hopto.org`.

### Other access patterns

**Google OAuth and raw IPs:** For **Web application** clients, Google often **rejects redirect URIs that use a bare public IP**. Use a DNS name (like `gustokitchen.hopto.org`), not `http://1.2.3.4:...`.

1. **HTTP on port 13000 with your own hostname**  
   A record → VM IP, open `http://your.host:13000`, set `AUTH_URL=http://your.host:13000`, and register the matching **JavaScript origin** and `.../api/auth/callback/google` in Google.

2. **Quick test hostname ([sslip.io](https://sslip.io) / [nip.io](https://nip.io))**  
   Example for IP `34.93.196.96`: `34-93-196-96.sslip.io` (see sslip.io rules). Use `AUTH_URL=http://34-93-196-96.sslip.io:13000` and the matching Google redirect URI. Convenience only, not a substitute for HTTPS in production.

3. **Localhost + Google sign-in**  
   SSH port forward (`ssh -L 13000:127.0.0.1:13000 ...`), open `http://localhost:13000`, `AUTH_URL=http://localhost:13000`, and keep localhost redirect URIs in Google.

---

## 9. Quick troubleshooting

| Symptom | Likely cause |
|--------|----------------|
| `rsync: command not found` from laptop | Install `rsync` **on the VM** (`apt install rsync`). |
| `Permission denied (publickey)` from laptop | Wrong key, wrong user, or key not in VM metadata. |
| UI works on VM (`curl 127.0.0.1:13000`) but not from browser | Firewall rule missing, wrong VPC, or **target tags don’t match** the VM. |
| Sign-in or API errors when opening by **public URL** but `AUTH_URL` is still `localhost` | Set `AUTH_URL` to the browser origin (e.g. `https://gustokitchen.hopto.org`); add the matching redirect URI in Google. |
| `redirect_uri_mismatch` | Google redirect URI must **exactly** match `{AUTH_URL}/api/auth/callback/google` (scheme, host, port). |
| Docker `permission denied` on socket | User not in `docker` group; need new login session after `usermod`. |

---

## 10. Security notes

- Restrict `--source-ranges` to your IP in non-dev environments.
- Do not commit `.env`; rotate secrets if they may have been exposed.
- Production uses **HTTPS** and **gustokitchen.hopto.org**; keep secrets out of git and rotate if exposed.
