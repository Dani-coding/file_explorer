# File Explorer - Plan de Encapsulación

## Objetivo

Transformar el actual File Explorer en un componente modular y reutilizable, manteniendo la funcionalidad actual pero con arquitectura de clase ES6 separada.

---

## Estructura de Archivos Objetivo

```
explorador/
├── index.html
├── main_styles.css       (estilos de aplicación)
├── file_explorer_styles.css  (estilos del componente)
├── file_explorer.js      (clase FileExplorer)
└── main.js               (datos + inicialización)
```

---

## Especificación de Componentes

### 1. file_explorer.js

**Clase:** `FileExplorer`

**Constructor:**
```javascript
constructor(containerSelector, options = {})
```

**Opciones (options):**
| Opción | Tipo | Default | Descripción |
|--------|------|---------|-------------|
| `data` | object | `null` | Árbol de datos inicial |
| `withResize` | boolean | `false` | Habilitar resize del sidebar |
| `rootName` | string | `"root"` | Nombre del elemento raíz |

**API Pública - Datos:**
| Método | Descripción |
|--------|-------------|
| `setData(data)` | Establecer árbol de datos |
| `getData()` | Obtener árbol de datos completo |
| `getSelected()` | Obtener elemento seleccionado (null si none) |
| `setSelected(name)` | Seleccionar elemento por nombre |

**API Pública - Operaciones:**
| Método | Descripción |
|--------|-------------|
| `createItem(type, name, parentName?)` | Crear archivo/carpeta |
| `deleteItem(name)` | Eliminar elemento por nombre |
| `rename(oldName, newName)` | Renombrar elemento |
| `expand(name)` | Expandir carpeta por nombre |
| `collapse(name)` | Colapsar carpeta por nombre |
| `refresh()` | Re-renderizar el árbol |

**API Pública - Eventos (Callbacks):**
| Método | Descripción |
|--------|-------------|
| `onSelect(callback)` | Callback al seleccionar item `(item) => void` |
| `onCreate(callback)` | Callback al crear item `(item) => void` |
| `onDelete(callback)` | Callback al eliminar item `(item) => void` |
| `onRename(callback)` | Callback al renombrar `(oldItem, newItem) => void` |

**Propiedades públicas:**
| Propiedad | Tipo | Descripción |
|-----------|------|-------------|
| `container` | HTMLElement | Elemento DOM del tree |
| `items` | array | Array de items renderizados |

---

### 2. file_explorer_styles.css

Contiene todos los estilos necesarios para el componente:
- `.tree` y `.tree-item`
- `.chevron` e iconos
- `.name`
- `.children` y `.children.visible`
- `.selected`, `.hover`
- `.inline-input`
- `.drop-indicator`
- `.resizer` (si withResize: true)

**No debe contener:**
- Estilos de toolbar
- Estilos del main/visor
- Estilos de layout general

---

### 3. main_styles.css

Contiene estilos de la aplicación:
- Layout general (body, container)
- Toolbar y botones
- Panel central (main, content)
- Estilos específicos de esta demo

---

### 4. main.js

**Responsabilidades:**
- Definir datos de ejemplo (`treeData`)
- Inicializar FileExplorer
- Conectar eventos con lógica de aplicación
- Gestionar el panel central (visor)

---

## Pasos de Implementación

### Fase 1: Preparación

1. Crear copia de `styles.css` como `file_explorer_styles.css`
2. Crear `main_styles.css` con estilos de aplicación
3. Crear archivo vacío `file_explorer.js`

---

### Fase 2: Extraer Clase FileExplorer

4. Crear clase básica con constructor
5. Mover variables de estado a propiedades de instancia:
   - `treeData` → `this.data`
   - `allItems` → `this.items`
   - `selectedIndex` → `this._selectedIndex`
   - `currentInput` → `this._currentInput`
   - Variables de drag & drop
   - Variables de resize

6. Mover funciones internas como métodos privados (convención `_methodName`):
   - `_createId`, `_findItemDataByName`, `_findParentData`, etc.
   - `_validateName`, `_getParentFolder`, etc.
   - `_showInlineInput`, `_createItem`, `_updateItemName`, `_deleteItem`
   - `_startEditing`, `_refreshTree`, `_renderTree`, `_toggleFolder`
   - `_selectItem`, `_updateVisibleItems`, `_navigate`, `_handleKeydown`
   - Drag & drop: `_getUniqueName`, `_createDropIndicator`, etc.
   - Resize: `_positionResizer`, `_initResize`

7. Convertir selectores DOM a usar el contenedor inyectado:
   - `document.getElementById('tree')` → `this.container`
   - Ajustar lógica para buscar elementos dentro del contenedor

---

### Fase 3: Implementar API Pública

8. Implementar métodos públicos de datos:
   - `setData(data)` - establecer datos y renderizar
   - `getData()` - retornar clon de datos
   - `getSelected()` - retornar item seleccionado
   - `setSelected(name)` - seleccionar por nombre

9. Implementar métodos públicos de operaciones:
   - `createItem(type, name, parentName?)`
   - `deleteItem(name)`
   - `rename(oldName, newName)`
   - `expand(name)`
   - `collapse(name)`
   - `refresh()`

10. Implementar sistema de eventos:
    - `_listeners` objeto para almacenar callbacks
    - `_emit(eventName, ...args)` método interno
    - `onSelect(callback)`, `onCreate(callback)`, `onDelete(callback)`, `onRename(callback)`

---

### Fase 4: Integrar Opciones

11. Implementar soporte para `withResize`:
    - Solo inicializar lógica de resize si opción true
    - Crear resizer dinámicamente dentro del contenedor

12. Implementar soporte para `rootName`:
    - Usar en la configuración inicial

---

### Fase 5: Crear main.js

13. Mover `treeData` desde script.js
14. Crear instancia de FileExplorer
15. Conectar eventos:
    - `onSelect` → actualizar panel central
    - `onCreate`, `onDelete`, `onRename` → lógica de app
16. Configurar toolbar y otros elementos de aplicación

---

### Fase 6: Actualizar index.html

17. Actualizar referencias de archivos:
    - Cambiar `styles.css` a `main_styles.css` + `file_explorer_styles.css`
    - Añadir `file_explorer.js` y `main.js`
    - Quitar `script.js`

---

### Fase 7: Verificación

18. Verificar funcionamiento:
    - Navegación ratón y teclado
    - Crear/editar/eliminar archivos y carpetas
    - Drag & drop
    - Resize del sidebar
    - Eventos callback

19. Verificar que API pública funciona:
    ```javascript
    const explorer = new FileExplorer('#tree', { data: treeData });
    explorer.getSelected();
    explorer.setSelected('nombre');
    explorer.createItem('file', 'test.txt');
    explorer.deleteItem('test.txt');
    explorer.onSelect(item => console.log(item));
    ```

---

## Notas de Implementación

1. **No modificar comportamiento**: El componente debe funcionar exactamente igual que ahora

2. **Nombres de métodos privados**: Usar prefijo `_` para indicar que no son parte de la API pública

3. **Inmutabilidad de datos**: `getData()` debe retornar una copia para evitar modificaciones externas

4. **Validación**: Mantener misma validación de nombres (primera letra alfanumérica, no duplicados)

5. **Drag & Drop**: Mantener toda la lógica de conflictos de nombres, expansión automática, etc.

6. **Resize**: El resizer debe ser parte del componente solo si `withResize: true`

7. **Test**: Probar integración con main.js antes de dar por terminado

---

## Criterios de Éxito

- [ ] FileExplorer funciona como clase independiente
- [ ] Puede incrustarse en cualquier proyecto con solo incluir JS + CSS
- [ ] API pública permite todas las operaciones necesarias
- [ ] Eventos callback permiten comunicación bidireccional
- [ ] Funciona igual que la versión actual
- [ ] Código de aplicación (main.js) es limpio y simple