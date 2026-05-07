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

**Función**: `validateName(name, parentData)`

**Reglas**:
- Antes de validar, hacer `trim()` del nombre
- Retorna `true` si:
  - No vacío Y primer carácter es `[a-zA-Z0-9_]`
  - Y NO existe otro elemento con el mismo nombre en `parentData.children`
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

## 6. Eliminar con Confirmación

**Confirm dialog**: Usar `confirm()` nativo
- Mensaje: "¿Eliminar 'nombre'? Se eliminará todo su contenido."
- Si confirmado → eliminar del treeData y re-renderizar
- Si cancelado → no hacer nada

**Eliminar del treeData**:
- Si es folder: eliminar el objeto completo del array children del padre
- Si es file: eliminar del array children del padre
- Eliminación de carpeta incluye todo su contenido (el objeto completo)

## 7. Actualizar Referencias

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

## 8. Archivos a Modificar

| Archivo | Cambios |
|---------|---------|
| `index.html` | Añadir toolbar con 3 botones |
| `styles.css` | Estilar toolbar y botones, input inline |
| `script.js` | Añadir funciones: `getParentFolder()`, `showInlineInput()`, `validateName()`, `createItem()`, `deleteItem()` |

## 9.order de Implementación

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

## 11. Carpetas Vacías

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

## 12. Identificadores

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