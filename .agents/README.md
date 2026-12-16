# .agents — Skills locales para agentes

Esta carpeta contiene las skills instaladas para trabajar en Faro. El contenido de `.agents/skills/` **no se versiona** (son skills de terceros con sus propias licencias); solo se guarda el lockfile `skills-lock.json` en la raíz del repositorio.

## Estructura

```text
.agents/
├─ README.md          este archivo
└─ skills/            skills instaladas localmente (ignoradas por git)
   ├─ vercel-react-best-practices/
   ├─ vercel-composition-patterns/
   ├─ vite/
   ├─ tailwind-design-system/
   ├─ frontend-design/
   ├─ web-design-guidelines/
   ├─ accessibility/
   ├─ supabase/
   ├─ supabase-postgres-best-practices/
   ├─ playwright-best-practices/
   ├─ webapp-testing/
   ├─ playwright-cli/
   ├─ ui-ux-pro-max/
   ├─ deploy-to-vercel/
   └─ find-skills/
```

La configuración de agentes y permisos de OpenCode para este proyecto está en `.opencode/` (`opencode.json` y `agents/`), y las instrucciones del repositorio en `AGENTS.md`.

## Restaurar las skills

```bash
npx skills install
npx skills ls
```

## Añadir una skill nueva

```bash
npx skills add <owner/repo@skill> -p -y
```

Esto actualiza `.agents/skills/` y `skills-lock.json`. Revisa siempre el código de una skill antes de usarla en un proyecto público.
