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

**Función**: `validateName(name)`

**Reglas**:
- Antes de validar, hacer `trim()` del nombre
- Retorna `true` si: no vacío Y primer carácter es `[a-zA-Z0-9_]`
- Retorna `false` si: vacío (después de trim) o primer carácter no válido

**Comportamiento al fallar**:
- Cancelar el input
- No crear nada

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
3. Se crea un input inline al inicio de los hijos de esa carpeta
4. Usuario escribe nombre y presiona Enter
5. Se valida el nombre con `validateName()`
6. Si válido: se crea el objeto en treeData, se re-renderiza, se selecciona el nuevo item
7. Si no válido: se cancela el input

### Crear archivo
1. Usuario hace click en "Nuevo Archivo"
2. Se determina la carpeta padre con `getParentFolder()`
3. Se crea un input inline al inicio de los hijos de esa carpeta
4. Usuario escribe nombre y presiona Enter
5. Se valida el nombre con `validateName()`
6. Si válido: se crea el objeto en treeData, se re-renderiza, se selecciona el nuevo item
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

## 11. Notas Adicionales

- La raíz "proyecto" no se puede seleccionar directamente
- Los botones pueden estar deshabilitados cuando no hay selección válida
- Después de crear, la carpeta debe mantenerse expandida para ver el nuevo elemento