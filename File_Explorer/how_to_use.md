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
  children: [
    { name: "archivo.js", type: "file" },
    { name: "sub-carpeta", type: "folder", children: [...] }
  ]
}
```

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `name` | `string` | Nombre visible del archivo/carpeta |
| `type` | `"file"` / `"folder"` | Tipo de elemento |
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
// Obtener item seleccionado
const selected = explorer.getSelected();
// → { id, name, isFolder, depth, parent, element, childrenElement }

// Seleccionar por nombre
explorer.setSelected('archivo.js');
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
| `↑` / `↓` | Navegar entre items visibles |
| `→` | Expandir carpeta seleccionada |
| `←` | Colapsar carpeta seleccionada |
| `Enter` | Seleccionar item actual |
| `F2` | Renombrar item seleccionado |
| `Ctrl + ↑` | Mover item hacia arriba (reordenar) |
| `Ctrl + ↓` | Mover item hacia abajo (reordenar) |
| `Escape` | Cancelar drag activo |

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