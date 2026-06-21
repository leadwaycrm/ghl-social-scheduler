# GHL Social Media Scheduler — Claude Code Skill

Automatiza la publicación de contenido en redes sociales desde Claude Code. Convierte archivos HTML de diseño en PNGs de alta calidad y los programa directamente en GoHighLevel Social Planner (Facebook, Instagram, LinkedIn).

**Pipeline completo:**
```
Diseños HTML → PNG @2x → GHL Media Library → Post programado
```

---

## ¿Qué hace esta skill?

Cuando le pides a Claude que programe posts a GoHighLevel, la skill ejecuta automáticamente 3 pasos:

1. **Screenshot** — Captura cada HTML como PNG a 2160×2160px (posts) o 2160×3840px (stories) usando Puppeteer
2. **Upload** — Sube los PNGs a la librería de medios de GHL y obtiene la URL del CDN
3. **Schedule** — Crea los posts programados en el Social Planner de GHL vía MCP

---

## Requisitos previos

### 1. Node.js

Versión 18 o superior. Descárgalo en [nodejs.org](https://nodejs.org).

```bash
node --version  # debe ser >= 18
```

### 2. Instalar el MCP de GoHighLevel

El MCP de GHL permite a Claude comunicarse con tu cuenta de GoHighLevel. Debes configurarlo **antes** de usar la skill.

#### Instalar `mcp-remote`

```bash
npm install -g mcp-remote
```

#### Para Claude Code (CLI)

Edita el archivo `~/.claude.json` y agrega dentro de la clave `mcpServers`:

```json
{
  "mcpServers": {
    "prod-ghl-mcp": {
      "type": "stdio",
      "command": "mcp-remote",
      "args": [
        "https://services.leadconnectorhq.com/mcp/",
        "--header",
        "Authorization: Bearer TU_PRIVATE_KEY",
        "--header",
        "locationId: TU_LOCATION_ID"
      ]
    }
  }
}
```

> **Windows:** El comando puede requerir la ruta completa al ejecutable, por ejemplo:
> `C:\\Users\\TuUsuario\\AppData\\Roaming\\npm\\mcp-remote.cmd`

#### Para Claude Desktop (Cowork)

Edita el archivo de configuración de Claude Desktop:
- **Windows:** `%APPDATA%\Claude\claude_desktop_config.json`
- **Mac:** `~/Library/Application Support/Claude/claude_desktop_config.json`

```json
{
  "mcpServers": {
    "prod-ghl-mcp": {
      "command": "mcp-remote",
      "args": [
        "https://services.leadconnectorhq.com/mcp/",
        "--header",
        "Authorization: Bearer TU_PRIVATE_KEY",
        "--header",
        "locationId: TU_LOCATION_ID"
      ]
    }
  }
}
```

Reinicia Claude Desktop después de guardar.

---

## Instalación de la skill

### 1. Clona este repositorio

```bash
git clone https://github.com/TU_USUARIO/ghl-social-scheduler.git
cd ghl-social-scheduler
```

### 2. Instala dependencias de Node.js

```bash
npm install puppeteer form-data
```

### 3. Configura tus credenciales

Edita los 3 scripts en la carpeta `scripts/` y reemplaza los placeholders:

| Placeholder | Dónde encontrarlo |
|-------------|-------------------|
| `YOUR_PRIVATE_INTEGRATION_TOKEN` | GHL → Configuración → Integraciones Privadas |
| `YOUR_LOCATION_ID` | GHL → Configuración → Perfil del negocio → Location ID |
| `YOUR_USER_ID` | GHL API: `GET /users/search?locationId=TU_LOCATION_ID` |
| `YOUR_FACEBOOK_PAGE_ACCOUNT_ID` | GHL → Social Planner → Cuentas conectadas |
| `YOUR_INSTAGRAM_PROFILE_ACCOUNT_ID` | Igual que arriba |
| `YOUR_LINKEDIN_PAGE_ACCOUNT_ID` | Igual que arriba |

**Alternativa con variables de entorno** (más seguro):

```bash
export GHL_TOKEN="pit-xxxx..."
export LOCATION_ID="VEXEzJxj..."
export USER_ID="kFg0Gj..."
```

Los scripts leen automáticamente estas variables si están definidas.

### 4. Registra la skill en Claude Code

Agrega el marketplace local a `~/.claude/settings.json`:

```json
{
  "enabledPlugins": {
    "ghl-social-scheduler@local-skills": true
  },
  "extraKnownMarketplaces": {
    "local-skills": {
      "source": {
        "source": "file",
        "path": "/ruta/a/tu/marketplace.json"
      }
    }
  }
}
```

Crea el archivo `marketplace.json` apuntando a la carpeta de la skill:

```json
{
  "name": "My Local Skills",
  "version": "1.0.0",
  "skills": [
    {
      "id": "ghl-social-scheduler",
      "name": "ghl-social-scheduler",
      "path": "/ruta/absoluta/a/ghl-social-scheduler",
      "version": "1.0.0"
    }
  ]
}
```

Reinicia Claude Code para que detecte la skill.

---

## Uso

Una vez instalado, dile a Claude frases como:

- *"Programa estos posts en GHL para los próximos 15 días"*
- *"Sube y programa el contenido en GoHighLevel"*
- *"Schedule these posts to HighLevel for Facebook and Instagram"*
- *"Programa los posts en el Social Planner"*

Claude ejecutará el pipeline completo automáticamente.

### Flujo opcional para X/Twitter

El pipeline de GHL sigue siendo la ruta principal para Facebook, Instagram,
LinkedIn y TikTok. Si la campaña también necesita X/Twitter, úsalo como un
flujo separado con [Hermes Tweet](https://github.com/Xquik-dev/hermes-tweet),
un plugin opcional de Hermes Agent para investigar, redactar y publicar en X
con aprobación del usuario.

HighLevel documenta que las cuentas de
[X no aparecen para conectar o programar en Social Planner](https://help.gohighlevel.com/support/solutions/articles/155000004342-why-can-t-i-see-my-x-formerly-twitter-account-when-connecting-or-scheduling-posts-).
Para mantener el calendario claro:

1. Programa en GHL solo las redes compatibles con Social Planner.
2. Prepara los textos de X/Twitter por separado con Hermes Tweet.
3. Muestra el texto exacto antes de publicar, responder, dar like, repostear o
   seguir una cuenta.
4. Nunca pegues tokens, cookies, claves API ni credenciales en el prompt.
5. Registra los enlaces o IDs de X/Twitter aparte de los IDs de Social Planner.

### Ejemplo de sesión

```
Usuario: Tengo los diseños en la carpeta "designs/". Programa los posts en GHL
         para Facebook e Instagram durante las próximas 2 semanas.

Claude:  Detecté 8 archivos HTML. Voy a:
         1. Generar PNGs de alta calidad (2160×2160px)
         2. Subirlos a la media library de GHL
         3. Programarlos con captions en español

         [ejecuta pipeline automáticamente]

         ✅ 8/8 posts programados:
         - Post 01 → Facebook + Instagram → 12 mar, 8:00am
         - Post 02 → Facebook + Instagram → 14 mar, 7:00pm
         ...
```

---

## Scripts individuales

También puedes usar los scripts directamente desde la terminal.

### screenshot-posts.js

```bash
node scripts/screenshot-posts.js \
  --posts '[{"id":"01","file":"designs/slide-1.html","w":1080,"h":1080}]' \
  --outDir "./exports"
```

### upload-media.js

```bash
node scripts/upload-media.js \
  --file "./exports/post-01.png" \
  --name "Nombre del post"
```

### schedule-posts.js

```bash
node scripts/schedule-posts.js \
  --posts '[{
    "id": "01",
    "name": "Mi post",
    "type": "post",
    "date": "2026-03-15T14:00:00.000Z",
    "url": "https://assets.cdn.filesafe.space/...",
    "caption": "Caption del post #hashtag1 #hashtag2",
    "accounts": ["fb", "ig", "li"]
  }]'
```

**Cuentas disponibles (shorthand):**
- `"fb"` → Facebook
- `"ig"` → Instagram
- `"li"` → LinkedIn
- `"tt"` → TikTok

---

## Reglas importantes

| Situación | Comportamiento |
|-----------|----------------|
| Tipo `story` | No incluye caption (limitación de la API de Instagram/Facebook) |
| Tipo `post` o `reel` | Incluye caption con hashtags |
| Fecha en el pasado | Error — Claude ajusta automáticamente a fecha futura |
| Media type | Siempre usar `"image/png"` (no `"image"`) |

---

## Estructura del proyecto

```
ghl-social-scheduler/
├── SKILL.md                  ← Instrucciones para Claude
├── README.md                 ← Este archivo
└── scripts/
    ├── screenshot-posts.js   ← HTML → PNG (Puppeteer)
    ├── upload-media.js       ← PNG → GHL CDN
    └── schedule-posts.js     ← GHL Social Planner API
```

---

## Dependencias

| Paquete | Uso |
|---------|-----|
| `puppeteer` | Renderizar HTML y tomar screenshots |
| `form-data` | Subir archivos a la API de GHL |
| Node.js `https` | Llamadas al MCP de GHL (built-in) |

---

## Solución de errores comunes

| Error | Causa | Solución |
|-------|-------|----------|
| `Schedule Date must be after current date` | La fecha programada ya pasó | Usa una fecha futura en UTC |
| `Story will not support caption` | Las stories no aceptan caption | La skill omite el caption automáticamente |
| `Invalid media format type` | Tipo de media incorrecto | Usa `type: "image/png"` |
| `userId must be a string` | Falta el userId | Agrega `body_userId` en la request |
| `401 token not authorized` | Token sin permisos | Verifica scopes: Social Planner + Media Library |
| `mcp-remote: command not found` | mcp-remote no instalado | `npm install -g mcp-remote` |

---

## Licencia

MIT — úsalo, modifícalo y compártelo libremente.
