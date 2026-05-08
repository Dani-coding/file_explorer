# CRUD - Tree File Explorer

## 1. UI - Botones en Header del Aside

Añadir toolbar en el aside, encima del tree:
```html
<div class="toolbar">
  <button id="btn-new-folder">Nueva Carpeta</button>
  <button id="btn-new-file">Nuevo Archivo</button>
  <button id="btn-delete">Eliminar</button>
</div>
```

**Estilos CSS**:
- Fondo `#333333`
- Botones con padding pequeño, estilo minimalista
- Estado disabled para cuando no aplica

## 2. Lógica de Determinación del Padre

Crear función `getParentFolder()` que retorne la carpeta donde crear:

- `selectedIndex === -1` → retornar `treeData` (raíz)
- Item seleccionado es folder y está expandido → retornar ese item
- Item seleccionado es folder y está colapsado → retornar su padre (buscar por ancestors)
- Item seleccionado es file → retornar la carpeta que lo contiene

## 3. Crear Input Inline

**Función**: `showInlineInput(parentData, type)` donde `type` = 'folder' o 'file'

**Implementación**:
- Crear elemento `<input>` con:
  - Clases para styling
  - `autofocus`
  - Evento `keydown` para Enter (crear) y Escape (cancelar)
  - Evento `blur` para cancelar
- Insertar el input en la posición correcta del DOM (dentro del children del padre)
- Guardar referencia para enfocarlo

## 4. Validación de Nombres

**Función**: `validateName(name, parentData, excludeName = null)`

**Parámetros**:
- `name`: Nombre a validar
- `parentData`: Objeto carpeta donde se creará el elemento
- `excludeName` (opcional): Nombre a excluir de la verificación de duplicados (usado en edición)

**Reglas**:
- Antes de validar, hacer `trim()` del nombre
- Retorna `true` si:
  - No vacío Y primer carácter es `[a-zA-Z0-9_]`
  - Y NO existe otro elemento con el mismo nombre en `parentData.children` (excepto `excludeName`)
- Retorna `false` si:
  - Vacío (después de trim)
  - Primer carácter no válido
  - Nombre duplicado dentro de la misma carpeta

**Comportamiento al fallar**:
- Cancelar el input
- No crear nada

**Validación de duplicados**:
- Comprobar que el nombre no exista ya en `parentData.children`
- Si existe, cancelar la creación
- En edición, usar `excludeName` para excluir el elemento actual de la verificación

## 5. Crear Elemento en treeData

**Crear carpeta**:
```js
const newFolder = { name: inputValue, type: 'folder', children: [] };
parent.children.push(newFolder);
```

**Crear archivo**:
```js
const newFile = { name: inputValue, type: 'file' };
parent.children.push(newFile);
```

**Post-creación**:
- Renderizar el árbol completo
- Seleccionar el nuevo item automáticamente

## 6. Editar Nombre

Permitir editar el nombre de carpetas y archivos existentes mediante:
- Doble click sobre el nombre del elemento
- Tecla F2 con el elemento seleccionado

### Activación de edición
1. Reemplazar visualmente el elemento `<span class="name">` por un `<input>`
2. El input debe contener el nombre actual para editar
3. El texto del input debe estar completamente preseleccionado (`input.select()`)
4. El input debe tener foco automáticamente

### Validación
- Usar función `validateName` existente con parámetro adicional `excludeName`
- Mismos requisitos que en creación:
  - No vacío después de trim
  - Primer carácter válido: `[a-zA-Z0-9_]`
  - No debe existir otro elemento con el mismo nombre en la carpeta padre (excluyendo el elemento actual)

### Cancelación (Escape, blur, o click fuera)
- Eliminar el input
- Mostrar el nombre original
- No realizar ningún cambio

### Confirmación (Enter)
1. Validar el nuevo nombre
2. Si es válido:
   - Actualizar el nombre en el objeto treeData
   - Ejecutar `refreshTree(true)` para re-renderizar manteniendo expansión
   - Buscar el elemento por nombre y seleccionarlo
   - Actualizar el panel central con el nuevo nombre
3. Si no es válido:
   - Cancelar la edición (igual que Escape)

### Posición en el árbol
- El elemento debe permanecer en la misma posición (mismo padre, mismo orden entre hermanos)
- El elemento debe seguir seleccionado después de la edición

### Funciones

**updateItemName(itemData, newName)**:
```javascript
function updateItemName(itemData, newName) {
  const parent = itemData.parent === null ? treeData : itemData.parent;
  const childIndex = parent.children.findIndex(child => child.name === itemData.name);
  if (childIndex !== -1) {
    parent.children[childIndex].name = newName;
  }
}
```

**startEditing(itemData)**:
```javascript
function startEditing(itemData) {
  if (currentInput) {
    currentInput.remove();
    currentInput = null;
  }

  const nameEl = itemData.element.querySelector('.name');
  const parentData = itemData.parent === null ? treeData : itemData.parent;

  nameEl.style.display = 'none';

  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'inline-input';
  input.value = itemData.name;
  input.select();

  nameEl.parentNode.insertBefore(input, nameEl.nextSibling);
  currentInput = input;
  input.focus();

  const cancelEditing = () => {
    if (currentInput === input) {
      currentInput = null;
      input.remove();
      nameEl.style.display = '';
    }
  };

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const newName = input.value;
      if (validateName(newName, parentData, itemData.name)) {
        const trimmedName = newName.trim();
        updateItemName(itemData, trimmedName);
        cancelEditing();
        refreshTree(true);
        const newItem = allItems.find(i => i.name === trimmedName);
        if (newItem) {
          selectItem(newItem);
        }
      } else {
        cancelEditing();
      }
    } else if (e.key === 'Escape') {
      cancelEditing();
    }
  });

  input.addEventListener('blur', () => {
    cancelEditing();
  });
}
```

### Modificaciones a funciones existentes

**handleKeydown**: Agregar caso F2
```javascript
case 'F2':
  e.preventDefault();
  if (currentItem && document.activeElement === document.getElementById('sidebar')) {
    startEditing(currentItem);
  }
  break;
```
**Nota**: Solo permitir F2 si el foco está en el sidebar

**renderTree**: Agregar evento doble click en `nameEl`
```javascript
nameEl.addEventListener('dblclick', () => startEditing(itemData));
```

**refreshTree**: Usar nombre en lugar de índice para mantener selección
- Antes de re-renderizar: guardar `selectedName = currentItem ? currentItem.name : null`
- Después de re-renderizar: buscar por nombre y seleccionar

### Casos de prueba
1. Doble click en archivo → input aparece con nombre preseleccionado
2. F2 con elemento seleccionado → input aparece con nombre preseleccionado
3. Enter con nombre válido → elemento se renombra y selecciona
4. Enter con nombre duplicado → edición se cancela
5. Enter con nombre vacío → edición se cancela
6. Enter con primer carácter inválido → edición se cancela
7. Escape durante edición → edición se cancela, nombre original permanece
8. Blur durante edición → edición se cancela, nombre original permanece
9. F2 presionado pero foco no está en sidebar → no ocurre nada
10. Renombrar carpeta con hijos → la carpeta mantiene sus hijos

## 7. Eliminar con Confirmación

## 8. Actualizar Referencias

Después de cualquier cambio en treeData:
- Limpiar `allItems = []`
- Re-renderizar árbol completo
- Actualizar `window.visibleItems`
- Mantener estado de carpetas expandidas (opcional, controlado por parámetro `keepExpanded`)

**Función refreshTree**:
```javascript
function refreshTree(keepExpanded = false) {
  const expandedNames = keepExpanded
    ? allItems.filter(item => item.isFolder && item.element.classList.contains('expanded'))
        .map(item => item.name)
    : [];

  // ... re-render ...

  if (keepExpanded) {
    expandedNames.forEach(name => {
      const item = allItems.find(i => i.name === name);
      if (item && item.childrenElement) {
        item.element.classList.add('expanded');
        item.childrenElement.classList.add('visible');
      }
    });
  }
}
```

**Usos**:
- `refreshTree()` - sin mantener expansión (ej: al inicio)
- `refreshTree(true)` - manteniendo expansión (ej: después de crear/eliminar)

## 9. Archivos a Modificar

| Archivo | Cambios |
|---------|---------|
| `index.html` | Añadir toolbar con 3 botones |
| `styles.css` | Estilar toolbar y botones, input inline |
| `script.js` | Añadir funciones: `getParentFolder()`, `showInlineInput()`, `validateName()`, `createItem()`, `deleteItem()` |

## 10. Orden de Implementación

1. **HTML + CSS**: Toolbar + estilos input
2. **JS - Funciones auxiliares**: `getParentFolder`, `validateName`
3. **JS - Crear input inline**: `showInlineInput`, `createItem`
4. **JS - Eliminar**: `deleteItem`, `confirm`
5. **JS - Botones**: Conectar eventos a funciones

## 10. Casos de Uso Detallados

### Crear carpeta
1. Usuario hace click en "Nueva Carpeta"
2. Se determina la carpeta padre con `getParentFolder()`
3. Se crea un input inline al final de los hijos de esa carpeta
4. Usuario escribe nombre y presiona Enter
5. Se valida el nombre con `validateName(name, parentData)`:
   - Verifica que no esté vacío y primer carácter sea válido
   - Verifica que no exista un elemento con el mismo nombre en esa carpeta
6. Si válido: se crea el objeto en treeData, se re-renderiza (manteniendo carpetas expandidas), se selecciona el nuevo item
7. Si no válido: se cancela el input

### Crear archivo
1. Usuario hace click en "Nuevo Archivo"
2. Se determina la carpeta padre con `getParentFolder()`
3. Se crea un input inline al final de los hijos de esa carpeta
4. Usuario escribe nombre y presiona Enter
5. Se valida el nombre con `validateName(name, parentData)`:
   - Verifica que no esté vacío y primer carácter sea válido
   - Verifica que no exista un elemento con el mismo nombre en esa carpeta
6. Si válido: se crea el objeto en treeData, se re-renderiza (manteniendo carpetas expandidas), se selecciona el nuevo item
7. Si no válido: se cancela el input

### Eliminar
1. Usuario hace click en "Eliminar"
2. Si no hay selección → no hacer nada
3. Mostrar `confirm()` con mensaje de confirmación
4. Si confirmado:
   - Buscar el elemento en el treeData (recursivamente)
   - Eliminar del array children de su padre
   - Re-renderizar árbol
   - Seleccionar el padre del elemento eliminado
5. Si cancelado → no hacer nada

### Editar nombre
1. Usuario hace doble click en el nombre del elemento O presiona F2 con elemento seleccionado
2. El nombre se reemplaza por un input con el texto preseleccionado
3. Usuario escribe el nuevo nombre y presiona Enter
4. Se valida con `validateName(newName, parentData, itemData.name)`:
   - Verifica que no esté vacío y primer carácter sea válido
   - Verifica que no exista otro elemento con el mismo nombre (excluyendo el actual)
5. Si válido: se actualiza el nombre en treeData, se re-renderiza, se selecciona el elemento
6. Si no válido: se cancela la edición, nombre original permanece
7. Si usuario presiona Escape o hace blur: se cancela la edición, nombre original permanece

## 12. Carpetas Vacías

Las carpetas sin contenido se renderizan con el carot en estado "expandido" (ˇ) aunque no tengan hijos.

**Comportamiento**:
- El carot siempre apunta hacia abajo (ˇ) para carpetas vacías
- Se crea un `childrenElement` vacío pero visible
- Esto permite crear contenido dentro de carpetas vacías

**Lógica en renderTree**:
```javascript
const isEmptyFolder = isFolder && (!item.children || item.children.length === 0);

if (isEmptyFolder) {
  itemEl.className = 'tree-item expanded';
  childrenContainer.className = 'children visible';
}
```

## 13. Identificadores

**Anterior**: Se usaban IDs aleatorios generados con `Math.random()`
**Actual**: Se usan los nombres de los elementos como identificadores

**Función createId**:
```javascript
function createId(name) {
  return 'item-' + name;
}
```

**Razón**: Los IDs aleatorios cambiaban en cada renderizado, causando problemas al mantener el estado de carpetas expandidas. Usar nombres es más estable.

## 13. Notas Adicionales

- La raíz "proyecto" no se puede seleccionar directamente
- Los botones pueden estar deshabilitados cuando no hay selección válida
- Después de crear, la carpeta debe mantenerse expandida para ver el nuevo elemento
- Los elementos se identifican por nombre, no por ID

---

# Move - Drag & Drop

## Resumen

Funcionalidad que permite mover elementos (archivos/carpetas) arrastrándolos a nuevas posiciones dentro del árbol.

---

## Comportamiento

| Feature | Estado |
|---------|--------|
| Arrastrar archivo/carpeta a otra posición | ✅ |
| Carpeta arrastrada se cierra al iniciar drag | ✅ |
| Soltar dentro de carpeta abierta | ✅ |
| Reordenar entre hermanos (misma carpeta) | ✅ |
| Ctrl+↑↓ para reordenar | ✅ |
| Escape para cancelar drag | ✅ |
| Click derecho para cancelar drag | ✅ |
| Carpeta dentro de sí misma (prohibido) | ✅ |
| Conflicto de nombre → `_nombre`, `__nombre` | ✅ |
| Indicador visual (línea azul) | ✅ |
| Expansión automática de carpeta colapsada (0.3s hover) | ✅ |

---

## Variables Globales

```javascript
let draggedItem = null;
let dropIndicator = null;
let currentDropTarget = null;
let currentDropPosition = null;
let expandTimer = null;
```

---

## Funciones Principales

### Drag & Drop

| Función | Descripción |
|---------|-------------|
| `onDragStart(e, itemData)` | Captura item, cierra carpeta si abierta, opacidad reducida |
| `onDragEnd(e)` | Limpia estado, cancela timer, restaura cursor |
| `onDragOver(e, targetItemData)` | Muestra indicador de posición (before/after/inside) |
| `onDragEnter(e, targetItemData)` | Inicia timer de expansión si carpeta colapsada |
| `onDragLeave(e, targetItemData)` | Cancela timer de expansión |
| `onDrop(e, targetItemData)` | Ejecuta move, refresh, restaura selección |

### Lógica de Movimiento

| Función | Descripción |
|---------|-------------|
| `moveItem(itemData, targetFolder, insertBeforeItem)` | Mueve elemento en treeData |
| `findItemAndParentInTree(data, name, parent)` | Busca item y su padre en treeData |
| `isDescendantInTree(itemName, ancestorName)` | Verifica si item es descendiente |
| `findItemInTree(data, name)` | Busca item por nombre en treeData |

### Utilidades

| Función | Descripción |
|---------|-------------|
| `scheduleExpand(targetItemData)` | Timer 300ms para expandir carpeta |
| `cancelExpand()` | Cancela timer de expansión |
| `createDropIndicator()` | Crea línea visual |
| `positionDropIndicator(targetEl, position)` | Posiciona línea (before/after/inside) |
| `removeDropIndicator()` | Elimina línea |
| `getDropPosition(targetItemData, mouseY)` | Calcula posición según cursor |
| `handleReorder(direction)` | Ctrl+↑↓ reordena en misma carpeta |

---

## Lógica de Expansión Automática

```
dragenter sobre carpeta COLLAPSED → scheduleExpand() → timer 300ms
    ↓
dragleave antes de 300ms → cancelExpand() → NO se expande
    ↓
timer completa → toggleFolder() → carpeta se expande
```

**Nota**: Se usa `dragenter` en lugar de `dragover` porque dragover se dispara constantemente. `dragenter` se dispara una vez al entrar en el elemento.

---

## Lógica de Drop

### Indicador de posición

- Mitad superior del elemento → `before` (línea encima)
- Mitad inferior del elemento → `after` (línea debajo)
- Carpeta abierta + mitad inferior → `inside` (línea dentro de carpeta)

### Ejecución del move

1. Validar que destino no sea archivo
2. Validar que no se mueva carpeta dentro de sí misma (evitar ciclos)
3. Remover del padre actual usando `findItemAndParentInTree`
4. Insertar en nueva posición
5. `refreshTree(true)` + restaurar selección

---

## Lógica de moveItem

```javascript
function moveItem(itemData, targetFolder, insertBeforeItem) {
  // 1. Encontrar item y su padre actual
  const { item: itemToMove, parent: oldParent } = findItemAndParentInTree(treeData, itemData.name);
  
  // 2. Validar destino
  const targetFolderData = findItemInTree(treeData, targetFolder.name);
  if (!targetFolderData || targetFolderData.type === 'file') return false;
  
  // 3. Verificar que no se mueva carpeta dentro de sí misma
  if (checkDescendant(targetFolderData)) return false;
  
  // 4. Remover del padre actual
  oldParent.children.splice(indexInOld, 1);
  
  // 5. Insertar en nueva posición
  if (insertBeforeItem === null) {
    targetFolderData.children.push(itemToMove);
  } else {
    targetFolderData.children.splice(insertIndex, 0, itemToMove);
  }
  
  return true;
}
```

---

## Estilos CSS

```css
.sidebar {
  position: relative; /* Contenedor para drop-indicator */
}

.drop-indicator {
  position: absolute;
  left: 0;
  right: 0;
  height: 2px;
  background: #007acc;
  pointer-events: none;
  z-index: 1000;
}
```

---

## Atajos de Teclado

| Atajo | Acción |
|-------|--------|
| Escape | Cancela drag activo |
| Ctrl+↑ | Mueve elemento hacia arriba |
| Ctrl+↓ | Mueve elemento hacia abajo |

---

## Casos de Borde Manejados

- [x] Carpeta dentro de sí misma → rechazado
- [x] Soltar archivo sobre archivo → indicador antes/después, no drop
- [x] Suelta fuera del sidebar → cancelar
- [x] Conflicto de nombre → `_nombre`, `__nombre`, etc.
- [x] Escape durante drag → cancelar
- [x] Click derecho durante drag → cancelar
- [x] Ctrl+↑↓ en límites → no hace nada
- [x] Reordenar entre carpetas → no permitido (Ctrl+↑↓ solo misma carpeta)

---

## Eventos de Drag en renderTree

```javascript
itemContent.draggable = true;
itemContent.addEventListener('dragstart', (e) => onDragStart(e, itemData));
itemContent.addEventListener('dragend', onDragEnd);
itemContent.addEventListener('dragover', (e) => {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'none';
  onDragOver(e, itemData);
});
itemContent.addEventListener('dragenter', (e) => onDragEnter(e, itemData));
itemContent.addEventListener('dragleave', (e) => onDragLeave(e, itemData));
itemContent.addEventListener('drop', (e) => onDrop(e, itemData));
```

---

## Eventos Globales del Sidebar

```javascript
// Cancelar drag con click derecho
document.getElementById('sidebar').addEventListener('contextmenu', (e) => {
  if (draggedItem) {
    e.preventDefault();
    onDragEnd(e);
  }
});

// Prevenir drop fuera de elementos del tree
document.getElementById('sidebar').addEventListener('drop', (e) => {
  e.preventDefault();
});

// Eliminar indicador cuando sale del sidebar
document.getElementById('sidebar').addEventListener('dragover', (e) => {
  e.preventDefault();
  if (!draggedItem) {
    removeDropIndicator();
  }
});

// Eliminar indicador cuando sale del tree
document.getElementById('tree').addEventListener('dragleave', (e) => {
  if (!document.getElementById('tree').contains(e.relatedTarget)) {
    removeDropIndicator();
  }
});
```

---

## Notas de Implementación

1. **Identificación por nombre**: Los items se identifican por nombre en lugar de IDs para evitar problemas de estado en re-renders.

2. **Dos sistemas de objetos**:
   - `allItems` (array de objetos renderizados con `.element` DOM)
   - `treeData` (estructura jerárquica real)
   - Se usa `findItemInTree` y `findItemAndParentInTree` para buscar en `treeData`

3. **Cierre de carpeta arrastrada**: Al iniciar drag sobre una carpeta abierta, se cierra automáticamente.

4. **Indicador de drop**: El indicador se posiciona con CSS `position: absolute` dentro del sidebar que tiene `position: relative`.

---

# Resize Lateral del Sidebar

## Resumen

Funcionalidad que permite redimensionar el ancho del sidebar arrastrando una línea divisoria.

---

## Comportamiento

| Feature | Estado |
|---------|--------|
| Línea divisoria de 3px entre sidebar y main | ✅ |
| Cursor col-resize en hover | ✅ |
| Arrastrar para resize | ✅ |
| Ancho mínimo 100px | ✅ |
| Ancho máximo 800px | ✅ |
| Ancho inicial 250px | ✅ |
| Color cambia en hover y resize | ✅ |

---

## Lógica de Implementación

### HTML

```html
<div class="container">
  <div class="resizer" id="resizer"></div>
  <aside class="sidebar" id="sidebar" tabindex="0">...</aside>
  ...
</div>
```

### CSS

```css
.container {
  position: relative;
}

.resizer {
  width: 3px;
  background: #555555;
  cursor: col-resize;
  position: absolute;
  top: 0;
  bottom: 0;
  z-index: 100;
  transition: background 0.15s ease;
}

.resizer:hover {
  background: #888888;
}

.resizer.resizing {
  background: #007acc;
}
```

### JavaScript

**Variables globales:**
```javascript
let isResizing = false;
let startX = 0;
let startWidth = 0;
const MIN_WIDTH = 100;
const MAX_WIDTH = 800;
```

**Funciones:**

| Función | Descripción |
|---------|-------------|
| `positionResizer()` | Calcula y posiciona el resizer a la derecha del sidebar |
| `initResize()` | Inicializa los eventos de mouse para el resize |

**Eventos:**
- `mousedown` en resizer → inicia el resize, guarda posición inicial y ancho
- `mousemove` en window → calcula nuevo ancho, aplica límites, actualiza sidebar
- `mouseup` en window → finaliza el resize

**Durante el resize:**
- Se deshabilita `userSelect` para evitar selección de texto
- Se cambia el cursor a `col-resize`
- El resizer cambia a color azul `#007acc`

---

## Consideraciones

1. **Posición del resizer**: Se recalcula en cada `mousemove` y en `resize` de window

2. **Límites**: El sidebar nunca será menor a 100px ni mayor a 800px

3. **Eventos en window**: Se usan eventos en window para `mousemove` y `mouseup` para permitir que el resize continúe aunque el mouse salga del área del resizer