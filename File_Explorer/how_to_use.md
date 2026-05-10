# FileExplorer - Guía de Uso

## 1. Quick Start

```html
<link rel="stylesheet" href="file_explorer_styles.css">
<div id="explorer"></div>
<script src="file_explorer.js"></script>
<script src="tu_archivo.js"></script>
```

```javascript
const explorer = new FileExplorer('#explorer', {
  data: {
    name: "mi-proyecto",
    type: "folder",
    children: [
      { name: "src", type: "folder", children: [...] },
      { name: "README.md", type: "file" }
    ]
  },
  withToolbar: true,
  withResize: true
});

explorer.onSelect(item => {
  console.log('Seleccionado:', item.name);
});
```

---

## 2. Opciones de Configuración

| Opción | Tipo | Default | Descripción |
|--------|------|---------|-------------|
| `data` | `object` | `null` | Datos del árbol (ver estructura) |
| `withResize` | `boolean` | `false` | Permite redimensionar el sidebar |
| `withToolbar` | `boolean` | `false` | Muestra botones Nueva Carpeta/Nuevo Archivo/Eliminar |
| `initialSelection` | `string` | `null` | Nombre del item a seleccionar inicialmente |
| `rootName` | `string` | `"root"` | Nombre de la raíz (no se puede seleccionar) |
| `onReady` | `function` | `null` | Callback ejecutado cuando el explorer está listo |

### Estructura de Datos

```javascript
{
  name: "nombre-carpeta",
  type: "folder",
  id: "id-opcional-123",      // opcional: identificador del cliente
  children: [
    { name: "archivo.js", type: "file" },
    { name: "sub-carpeta", type: "folder", id: "otro-id", children: [...] }
  ]
}
```

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `name` | `string` | Nombre visible del archivo/carpeta |
| `type` | `"file"` / `"folder"` | Tipo de elemento |
| `id` | `string` | **Opcional**. Identificador personalizado para integración con APIs externas |
| `children` | `array` | Solo para folders, array de elementos hijos |

---

## 3. API - Métodos Públicos

### Datos

```javascript
// Establecer nuevos datos
explorer.setData(nuevoTreeData);

// Obtener copia de los datos actuales
const data = explorer.getData();

// Acceso a items renderizados (para debug)
const items = explorer.items;
```

### Selección

```javascript
// Obtener item seleccionado (devuelve copia inmutable)
const selected = explorer.getSelected();
// → { name, id, isFolder, children, depth, parent }

// Seleccionar por nombre
explorer.setSelected('archivo.js');
```

**Nota:** Todos los getters devuelven copias inmutables para evitar modificaciones accidentales del estado interno.

### IDs Personalizados

```javascript
// Buscar item por ID personalizado
const item = explorer.getItemById("mi-id-123");
// → { name, id, isFolder, children, depth, parent } o null

// Obtener ID de un item por nombre
const id = explorer.getItemId("mi-archivo.js");
// → "mi-id-123" o null

// Buscar por ID o nombre (busca primero por ID, luego por nombre)
const found = explorer.findItem("mi-id-123");  // o por nombre
// → copia del item o null
```

### Actualización de Items

```javascript
// Actualizar nombre (busca por ID o nombre)
explorer.updateItemName("mi-id-123", "nuevo-nombre");
explorer.updateItemName("nombre-antiguo", "nuevo-nombre");
// → true/false según validación

// Actualizar ID (busca por ID o nombre)
explorer.updateItemId("mi-id-123", "nuevo-id");

// Actualizar nombre y/o ID simultáneamente
explorer.updateItem("mi-id-123", { name: "nuevo-nombre", id: "otro-id" });
// → true/false según validación
```

### Operaciones CRUD

```javascript
// Crear item (sin abrir input visual)
explorer.createItem('folder', 'nueva-carpeta', 'parentName');
explorer.createItem('file', 'nuevo-archivo.js', 'parentName');
// → Retorna true/false según validación

// Eliminar item
explorer.deleteItem('nombre');

// Renombrar item
explorer.rename('nombre-antiguo', 'nombre-nuevo');
```

### Expansión/Colapso

```javascript
explorer.expand('carpeta');      // Expandir carpeta
explorer.collapse('carpeta');    // Colapsar carpeta
explorer.refresh();             // Re-renderizar
```

### Creación Visual

```javascript
// Abre el input inline para crear (como el toolbar)
explorer.startCreate('folder');  // Abrir input para carpeta
explorer.startCreate('file');    // Abrir input para archivo
```

---

## 4. Eventos

```javascript
explorer.onSelect(item => {
  // Se dispara al seleccionar cualquier item
  console.log(item.name);
});

explorer.onCreate(newItem => {
  // Se dispara después de crear un item
  console.log('Creado:', newItem.name);
});

explorer.onDelete(item => {
  // Se dispara después de eliminar un item
  console.log('Eliminado:', item.name);
});

explorer.onRename(oldItem, newItem => {
  // Se dispara después de renombrar
  console.log(`${oldItem.name} → ${newItem.name}`);
});
```

---

## 5. Navegación por Teclado

| Atajo | Acción |
|-------|--------|
| `↑` / `↓` | Mover cursor entre items visibles (sin seleccionar) |
| `→` | Expandir carpeta del cursor |
| `←` | Colapsar carpeta del cursor |
| `Enter` | Seleccionar item del cursor (también expande carpetas) |
| `F2` | Renombrar item del cursor |
| `Ctrl + ↑` | Mover item del cursor hacia arriba (reordenar) |
| `Ctrl + ↓` | Mover item del cursor hacia abajo (reordenar) |
| `Escape` | Cancelar drag activo |

**Nota:** El comportamiento del teclado es diferente al del ratón. Las teclas de cursor mueven el "cursor" (resaltado visual) sin confirmar la selección. Solo Enter confirma la selección. Esto permite navegar sin afectar la lógica de la aplicación hasta que el usuario confirme.

---

## 6. Drag & Drop

- Arrastrar archivos/carpetas a cualquier posición
- Carpeta abierta + soltar en mitad inferior = mover dentro
- Mitad superior = insertar antes, mitad inferior = insertar después
- Carpeta colapsada: hover 300ms auto-expande
- Carpeta arrastrada se cierra al iniciar drag
- No permite mover carpeta dentro de sí misma

---

## 7. Validación de Nombres

- No puede estar vacío (trim)
- Primer carácter debe ser `[a-zA-Z0-9_]`
- No puede duplicar nombre en la misma carpeta
- En renombrado: excluye el nombre actual de la validación

---

## 8. Ejemplos

### Mínimo

```javascript
new FileExplorer('#explorer', {
  data: {
    name: "root",
    type: "folder",
    children: [
      { name: "index.html", type: "file" }
    ]
  }
});
```

### Completo con Toolbar y Resize

```javascript
const explorer = new FileExplorer('#explorer', {
  data: treeData,
  withToolbar: true,
  withResize: true,
  initialSelection: 'index.html'
});

explorer.onSelect(item => updateMainPanel(item.name));
explorer.onCreate(item => console.log('Creado:', item));
explorer.onDelete(item => console.log('Eliminado:', item));
explorer.onRename((old, new_) => console.log('Renombrado:', old.name, '→', new_.name));
```

### Integración con Panel Principal

```javascript
const main = document.getElementById('main-content');

explorer.onSelect(item => {
  if (item.isFolder) {
    main.innerHTML = `<h2>${item.name}</h2><p>${item.children?.length || 0} elementos</p>`;
  } else {
    main.innerHTML = `<h2>${item.name}</h2><p>Archivo seleccionado</p>`;
  }
});

### Gestión del Foco Inicial

El explorer no roba el foco al cargarse. Para establecer el foco en otro elemento (ej: panel principal):

```javascript
const explorer = new FileExplorer('#explorer', {
  data: treeData,
  onReady: () => {
    document.getElementById('main-panel').focus();
  }
});
```