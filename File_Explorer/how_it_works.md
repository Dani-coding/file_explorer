# FileExplorer - Cómo Funciona

## 1. Arquitectura General

FileExplorer es una clase encapsulada que gestiona un árbol de archivos interactivo.

```
┌─────────────────────────────────────────────────────────┐
│                      FileExplorer                       │
├─────────────────────────────────────────────────────────┤
│  _data          → Estructura jerárquica (treeData)      │
│  _items         → Array de items renderizados con refs  │
│  _selectedIndex → Índice del item seleccionado          │
│  _listeners     → Callbacks de eventos                  │
└─────────────────────────────────────────────────────────┘
```

### Flujo de Datos

```
treeData (jerárquico)
    ↓ setData()
_renderTree() → _items[] (plano, con refs DOM)
    ↓
UI renderizada + eventos
    ↓
_eventos → callbacks de usuario
```

---

## 2. Estructura de Clases

### Métodos Privados (orden de ejecución)

#### Inicialización
- `_init()` - Configura estado inicial
- `_setupDOM()` - Crea estructura HTML (toolbar, tree container, resizer)
- `_setupEvents()` - Vincula eventos globales (keyboard, drag-drop)

#### Renderizado
- `_renderTree(data, parentEl, depth, parentData)` - Recursivo, construye DOM
- `_refreshTree(keepExpanded, initialSelectionName)` - Re-render completo
- `_updateVisibleItems()` - Calcula items visibles para navegación

#### Interacción
- `_selectItem(itemData)` - Selecciona y emite evento
- `_toggleFolder(itemData)` - Expande/colapsa carpeta
- `_navigate(direction)` - Navegación ↑↓

#### CRUD
- `_getParentFolder()` - Determina carpeta padre para crear
- `_showInlineInput(parentData, type)` - Crea input visual
- `_validateName(name, parentData, excludeName)` - Valida nombre
- `_createItem(name, type, parentData)` - Crea en treeData
- `_updateItemName(itemData, newName)` - Actualiza nombre
- `_deleteItem(name)` - Elimina con confirmación

#### Edición Inline
- `_startEditing(itemData)` - Inicia edición con input
- `_finishEditing()` / `_cancelEditing()` - Confirma/cancela

#### Drag & Drop
- `_onDragStart/End/Over/Enter/Leave/Drop()` - Handlers de drag
- `_moveItem(itemData, targetFolder, insertBeforeItem)` - Ejecuta movimiento
- `_scheduleExpand() / _cancelExpand()` - Auto-expand con timer
- `_getDropPosition()` - Calcula before/after/inside
- `_positionDropIndicator()` / `_removeDropIndicator()` - Línea visual

#### Redimensionar
- `_initResize()` - Configura eventos de mouse
- `_positionResizer()` - Actualiza posición del resizer

#### Búsqueda en árbol
- `_findItemInTree(data, name)` - Busca recursivamente
- `_findItemAndParentInTree(data, name)` - Busca y retorna padre
- `_isDescendantInTree(itemName, ancestorName)` - Verifica descendencia

---

## 3. Sistema de Identificación

### Por Nombre + ID Opcional del Cliente

Los items se identifican principalmente por `name`. Opcionalmente, el cliente puede proporcionar un `id` personalizado que se guarda en el itemData. Este ID es para uso externo (integración con APIs) y no afecta la navegación interna.

```javascript
// Estructura de treeData con ID opcional
{
  name: "src",
  type: "folder",
  id: "folder-api-123"  // ID personalizado del cliente (opcional)
}
```

### Búsqueda por ID o Nombre

El método `findItem(identifier)` busca primero por ID y luego por nombre:

```javascript
findItem(identifier) {
  // 1. Buscar por ID
  let item = this._items.find(i => i.id === identifier);
  if (item) return item;

  // 2. Buscar por nombre
  return this._findItemDataByName(identifier);
}
```

### Implicaciones

- Nombres únicos por carpeta (validación en `_validateName`)
- `_refreshTree` puede mantener selección por nombre
- Búsqueda O(n) en `_items[]` por nombre
- El cliente es responsable de garantizar IDs únicos si los usa

---

## 4. Estados de Items

### Carpetas
```
collapsed → expanded
```

```css
.tree-item.collapsed .children { display: none; }
.tree-item.expanded .children { display: block; }
```

### Items Renderizados

Cada item en `_items[]` tiene:

```javascript
{
  name: 'nombre',           // Identificador único por carpeta
  id: 'id-del-cliente',     // ID opcional del cliente (puede ser null)
  isFolder: true/false,
  children: [...] | null,  // Referencia a hijos (solo folders)
  depth: 0,                 // Nivel de anidamiento
  parent: itemData | null,  // Referencia al padre
  element: DOMElement,      // div.tree-item
  childrenElement: DOMElement | null  // Contenedor de hijos
}
```

---

## 5. Cursor vs Selección

El explorador mantiene dos estados visuales independientes:

### `_selectedIndex` (Selección)

- Representa el item "confirmado" por el usuario
- Se activa con Enter o click
- Afecta la lógica de la aplicación (eventos `onSelect`)
- CSS: `.selected` (background más oscuro)

### `_cursorIndex` (Cursor)

- Representa la posición actual del foco visual
- Se mueve con teclado (flechas) o mouse (hover)
- NO dispara eventos `onSelect`
- CSS: `.keyboard-cursor` (mismo color que hover)

### Sincronización

- Cuando el usuario hace click: cursor → selección
- Cuando el usuario presiona Enter: cursor → selección
- Cuando el mouse sale del tree: cursor → selección actual
- El CSS aplica: `.keyboard-cursor:not(.selected)` para que selection tenga prioridad

### Inicialización

Al cargar, si no hay cursor posicionado, se inicializa en la posición de selección actual.

---

## 6. Navegación y Visibilidad

### `_updateVisibleItems()`

Calcula qué items son visibles (padres expandidos). Usa algoritmo:

```javascript
_item.element → recorrer .parentElement
  → si encuentra .children.visible → item visible
  → si llega a _treeContainer → item visible
```

### `_selectItem()`

1. Quita `.selected` de todos los items
2. Añade `.selected` al elemento
3. Expande automáticamente los padres para hacer visible el item
4. Emite evento `onSelect`

---

## 7. Drag & Drop

### Indicador de Posición

```
before ──────────── (mitad superior)
after ───────────── (mitad inferior)
inside ──────────── (carpeta expandida + mitad inferior)
```

### Timer de Auto-expand

```
dragenter carpeta colapsada → scheduleExpand(300ms)
    ↓
dragleave antes de 300ms → cancelExpand() → NO expande
    ↓
timer completa → toggleFolder() → se expande
```

### Validaciones de Drop

1. No soltar sobre sí mismo
2. No mover carpeta dentro de sí misma (`_isDescendantInTree`)
3. No soltar archivo sobre archivo

---

## 8. Redimensionar Sidebar

### Límites

```javascript
_MIN_WIDTH = 100;
_MAX_WIDTH = 800;
```

### Flujo

```
mousedown en .resizer → _isResizing = true
    ↓
mousemove (window) → calcular nuevo ancho → aplicar límites
    ↓
mouseup (window) → _isResizing = false
```

---

## 9. Event System

```javascript
_listeners = {
  select: [],
  create: [],
  delete: [],
  rename: []
};

// Agregar callback
explorer.onSelect(callback);

// Emitir evento
_emit(eventName, ...args) {
  _listeners[eventName].forEach(cb => cb(...args));
}
```

---

## 10. Refresh y Estado

### `_refreshTree(keepExpanded, initialSelection)`

1. Guarda nombres de carpetas expandidas (si `keepExpanded`)
2. Guarda nombre de item seleccionado
3. Limpia `_items[]` y `_treeContainer`
4. Re-renderiza con `_renderTree`
5. Restaura estado de expansión (si `keepExpanded`)
6. Aplica selección (prioridad: `initialSelectionName` > `selectedName` > primer item)
7. Ejecuta `this.container.focus()` para mantener navegación por teclado funcional

---

## 11. Opciones de Inicialización

### Callback `onReady`

Se ejecuta cuando el explorer está completamente inicializado:

```javascript
const explorer = new FileExplorer('#explorer', {
  data: treeData,
  onReady: () => {
    // El explorer está listo, es seguro establecer foco u otras inicializaciones
  }
});
```

**Implementación en `_init()`:**

```javascript
if (this.options.data) {
  this.setData(this.options.data);
}

if (this.options.onReady) {
  setTimeout(() => this.options.onReady(), 0);
}
```

**Utilidad:** Permite al integrador controlar el foco y otras configuraciones sin depender de timers arbitrarios.

---

## 12. Estructura del DOM Generado

```html
<div class="file-explorer" tabindex="0">
  <!-- Toolbar (opcional) -->
  <div class="toolbar">
    <button>Nueva Carpeta</button>
    <button>Nuevo Archivo</button>
    <button>Eliminar</button>
  </div>
  
  <!-- Árbol -->
  <div class="tree">
    <div class="tree-item collapsed expanded">
      <div class="item-content" draggable="true">
        <span class="chevron"><!-- SVG --></span>
        <span class="name">nombre</span>
      </div>
      <div class="children visible">
        <!-- hijos recursivos -->
      </div>
    </div>
  </div>
</div>

<!-- Resizer (si withResize) -->
<div class="resizer"></div>

<!-- Drop indicator -->
<div class="drop-indicator"></div>
```

---

## 13. Decisiones de Implementación

| Decisión | Razón |
|----------|-------|
| Identificación por nombre | Evita problemas de estado en re-renders |
| `_items[]` plano paralelo | Facilita navegación y búsqueda por índice |
| Referencias bidireccionales (parent → child) | Necesario para operaciones de move/delete |
| Timer 300ms para auto-expand | Evita expansión accidental en hover rápido |
| Getters inmutables | Protege el estado interno de modificaciones accidentales |

---

## 14. Inmutabilidad de Getters

### Por qué getters devuelven copias

Los métodos públicos que retornan items (`getSelected()`, `getItemById()`, `findItem()`) devuelven copias superficiales de los objetos internos, no referencias directas.

```javascript
//getSelected() devuelve una copia, no referencia
getSelected() {
  const item = this._items[this._selectedIndex];
  return {
    name: item.name,
    id: item.id,
    isFolder: item.isFolder,
    children: item.children,
    depth: item.depth,
    parent: item.parent
    // NO incluye: element, childrenElement
  };
}
```

### Implicaciones

- El cliente no puede modificar accidentalmente el estado interno
- Los cambios deben hacerse a través de métodos específicos (`updateItem`, `updateItemName`, etc.)
- Se pierde acceso a `element` y `childrenElement` en las copias (no son necesarios para la mayoría de integraciones)
| Indicador absoluto en container relativo | Posicionamiento preciso en árbol anidado |