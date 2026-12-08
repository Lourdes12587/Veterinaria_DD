# Desplegar la agenda en el VPS

Caddy (en el servidor) → `127.0.0.1:4000` → contenedor `app` → contenedor `db`. No toca n8n.

Ejecuta los comandos del servidor como `root` (si entras con otro usuario, `sudo -i` antes).

## Instalar (una sola vez)

### 1. DNS

En el proveedor del dominio, crea un registro **A** `demo.holaclarea.com` → IP del VPS. Compruébalo en el servidor (debe salir su IP):

```bash
getent ahostsv4 demo.holaclarea.com
```

### 2. Descargar la app (servidor)

```bash
docker compose version          # debe ser v2
ss -ltn | grep ':4000 '         # no debe salir nada: puerto libre
git clone -b agenda-demo https://github.com/Lourdes12587/Veterinaria_DD.git /opt/agenda
mkdir -p /opt/agenda-secrets
```

### 3. Subir la clave de Google (en tu ordenador, PowerShell)

Cambia `IP_DEL_VPS`:

```powershell
scp "C:\Users\Lenovo\OneDrive\Desktop\DOG DREMAS\app\secrets\google-sa.json" root@IP_DEL_VPS:/opt/agenda-secrets/google-sa.json
```

De vuelta en el servidor, que solo pueda leerla la app (uid 1000 dentro del contenedor):

```bash
chown -R 1000:1000 /opt/agenda-secrets
chmod 700 /opt/agenda-secrets
chmod 400 /opt/agenda-secrets/google-sa.json
```

### 4. Configurar (servidor)

Crea los archivos y genera las contraseñas. **Solo la primera vez**: repetirlo cambiaría contraseñas que la base ya usa.

```bash
cd /opt/agenda
cp -n env/.env.production.example env/.env
cp -n env/db.env.example env/db.env
chmod 600 env/.env env/db.env
CLAVE=$(openssl rand -hex 24)
sed -i "s|^DB_PASS=.*|DB_PASS=$CLAVE|" env/.env env/db.env
sed -i "s|^MARIADB_ROOT_PASSWORD=.*|MARIADB_ROOT_PASSWORD=$(openssl rand -hex 24)|" env/db.env
sed -i "s|^TOKEN_PEPPER=.*|TOKEN_PEPPER=$(openssl rand -hex 32)|" env/.env
unset CLAVE
nano env/.env
```

En `nano`, rellena `RESEND_API_KEY`, `EMAIL_FROM`, `N8N_WEBHOOK_URL` y `N8N_WEBHOOK_SECRET`. Guarda con Ctrl+O, Intro y Ctrl+X.

### 5. Arrancar

```bash
cd /opt/agenda
docker compose up -d --build
docker compose ps               # app y db deben salir "healthy" (espera un minuto)
docker compose logs app         # "Conectado a MySQL" y "Google Calendar: activado"
curl -I http://127.0.0.1:4000   # 200 OK
```

### 6. Publicar con Caddy

```bash
cp /etc/caddy/Caddyfile /etc/caddy/Caddyfile.copia
nano /etc/caddy/Caddyfile
```

Añade **al final**, sin tocar lo que haya (ahí puede estar n8n):

```caddyfile
demo.holaclarea.com {
	reverse_proxy 127.0.0.1:4000
}
```

```bash
caddy validate --config /etc/caddy/Caddyfile && systemctl reload caddy
curl -I https://demo.holaclarea.com   # 200
```

Abre https://demo.holaclarea.com y haz una reserva de prueba.

## Actualizar

```bash
cd /opt/agenda
mkdir -p -m 700 /opt/agenda-copias
(umask 077; docker compose exec -T db sh -c 'MYSQL_PWD="$MARIADB_ROOT_PASSWORD" exec mariadb-dump -uroot --single-transaction agenda' > /opt/agenda-copias/agenda-$(date +%F-%H%M).sql)
ls -lh /opt/agenda-copias       # la copia nueva no debe ocupar 0
git pull --ff-only
docker compose up -d --build
docker compose ps
```

`schema.sql` solo se carga la primera vez. Si una actualización cambia las tablas, ejecuta su `ALTER TABLE` **antes** de `docker compose up`, en la consola de la base:

```bash
docker compose exec db sh -c 'MYSQL_PWD="$MARIADB_ROOT_PASSWORD" exec mariadb -uroot agenda'
```

Para aplicar cambios de `env/.env`: `docker compose up -d`.

## Si algo falla

| Síntoma | Qué hacer |
|---|---|
| La app no arranca | `docker compose logs --tail 50 app` |
| `bind source path does not exist` | Falta la clave: paso 3 |
| Google: `EACCES` | Repite el `chown` y los `chmod` del paso 3 |
| `db` no llega a "healthy" | `docker compose logs --tail 50 db` |
| Error de certificado o 502 | `journalctl -u caddy -n 50`; revisa el DNS y que los puertos 80 y 443 estén abiertos |
| Volver a la versión anterior | `git log --oneline`, `git checkout <commit>` y `docker compose up -d --build`. Para volver al día: `git checkout agenda-demo` |

**Nunca ejecutes `docker compose down -v`** con citas reales: `-v` borra la base de datos.
