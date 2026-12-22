# Updated Frontend RBAC Package (No Mock/Dummy Data)

## Included Files
- `auth/AuthContext.jsx` — reads populated `user.role` object & exposes `can(module, action)` (no fallback to legacy mock/string arrays)
- `components/common/PermissionRoute.jsx` — blocks direct URL access via `module` + `action`
- `components/common/CommandPalette.jsx` — filters `Cmd+K` search results using `can(module, action)`
- `config/routesConfig.js` — structured `module` + `action` sidebar config including `/roles`
- `components/common/AppShell.jsx` — permission-filtered sidebar, Quick Create menu, and Bell button (removed hardcoded `2` badge and `"superadmin"` fallback)
- `pages/roles/RolesPage.jsx` — Create / Edit / Delete buttons gated with `can("roles", "create" | "update" | "delete")`
- `pages/users/UsersPage.jsx` — Create / Edit / Delete / Permission Overrides buttons gated with `can("users", "create" | "update" | "delete")`
- `App.jsx` — all routes wrapped with `<PermissionRoute module="..." action="..." />`

Copy the files inside `Frontend/` into your project's `Frontend/` folder, replacing matching files.
