# Tree File Explorer - Especificaciones

## 1. Descripción General

Barra lateral de exploración de archivos estilo VS Code con navegación mediante ratón y teclado. Modo oscuro minimalista.

## 2. Estructura de Datos

Formato tipo filesystem (objetos con `type` explícito):

```js
{
  name: "proyecto",
  type: "folder",
  children: [
    { name: "src", type: "folder", children: [
      { name: "index.js", type: "file" },
      { name: "utils.js", type: "file" }
    ]},
    { name: "carpeta2", type: "folder", children: [...] },
    { name: "README.md", type: "file" }
  ]
}
```

### Propiedades
| Campo | Tipo | Descripción |
|-------|------|-------------|
| `name` | string | Nombre del archivo/carpeta |
| `type` | string | `"file"` o `"folder"` |
| `children` | array | Solo para folders, contiene más objetos |

## 3. UI/UX

### Layout
- **Sidebar (izquierda)**: 250px ancho, fondo `#252526`
- **Panel central (main)**: resto del espacio, fondo `#1e1e1e`
- **Modo oscuro** con tema minimalista

### Colores (Dark Mode)
| Elemento | Color |
|----------|-------|
| Fondo sidebar | `#252526` |
| Fondo main | `#1e1e1e` |
| Texto | `#cccccc` |
| Hover | `#2a2d2e` |
| Seleccionado | `#37373d` |
| Carot | `#cccccc` |

### Iconos
- **Carpeta**: `>` (carot) como indicador de expansión
- **Archivo**: punto `•` o espacio vacío
- **Indicador visual**: prefix simple para distinguir folder vs file

### Componentes Tree
- **Carot**: `>` (collapsed), `ˇ` (expanded) - texto plano CSS
- **Anidamiento**: 16px de indentación por nivel
- **Seleccionado**: Fondo destacado `#37373d`

### Panel Central
- Muestra el nombre del elemento seleccionado
- Texto centrado, color `#cccccc`

## 4. Funcionalidad

### Ratón
- Click en carot → expandir/colapsar carpeta
- Click en nombre → seleccionar elemento

### Teclado (keyboard navigation)
| Tecla | Acción |
|-------|--------|
| ↑ | Navegar arriba |
| ↓ | Navegar abajo |
| → | Expandir carpeta (si tiene hijos y está colapsada) |
| ← | Colapsar carpeta (si está expandida) |
| Enter | Seleccionar elemento actual |

### Estados
- **Collapsed** (por defecto): solo muestra elementos raíz
- **Expanded**: muestra todos los hijos
- **Selected**: elemento activo, se muestra en panel central

## 5. Archivos

- `index.html` - Estructura base
- `styles.css` - Estilos CSS
- `script.js` - Lógica JS

## 6. Criterios de Éxito

- [ ] Tree se renderiza correctamente desde objeto estructurado
- [ ] Carots funcionan (ˇ / >) para expandir/colapsar carpetas
- [ ] Iconos visuales distinguen folder vs file
- [ ] Anidamiento visual correcto
- [ ] Navegación keyboard funciona (↑↓←→ Enter)
- [ ] Elemento seleccionado se marca visualmente
- [ ] Panel central muestra elemento seleccionado
- [ ] Modo oscuro aplicado