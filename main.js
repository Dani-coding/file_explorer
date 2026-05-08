const treeData = {
  name: "proyecto",
  type: "folder",
  children: [
    { name: "src", type: "folder", children: [
      { name: "index.js", type: "file" },
      { name: "utils.js", type: "file" },
      { name: "components", type: "folder", children: [
        { name: "Button.js", type: "file" },
        { name: "Modal.js", type: "file" }
      ]}
    ]},
    { name: "public", type: "folder", children: [
      { name: "index.html", type: "file" },
      { name: "styles.css", type: "file" }
    ]},
    { name: "package.json", type: "file" },
    { name: "README.md", type: "file" },
    { name: ".gitignore", type: "file" }
  ]
};

const sidebar = document.getElementById('sidebar');
const content = document.getElementById('content');

const explorer = new FileExplorer(sidebar, {
  data: treeData,
  withResize: true,
  rootName: 'proyecto'
});

explorer.onSelect((item) => {
  content.textContent = item.name;
});

explorer.onCreate((item) => {
  console.log('Creado:', item);
});

explorer.onDelete((item) => {
  console.log('Eliminado:', item);
});

explorer.onRename((oldItem, newItem) => {
  console.log('Renombrado:', oldItem.name, '->', newItem.name);
});

document.getElementById('btn-new-folder').addEventListener('click', () => {
  const parent = explorer.getSelected();
  const parentName = parent ? parent.name : null;
  explorer.createItem('folder', 'NuevaCarpeta', parentName);
});

document.getElementById('btn-new-file').addEventListener('click', () => {
  const parent = explorer.getSelected();
  const parentName = parent ? parent.name : null;
  explorer.createItem('file', 'NuevoArchivo.txt', parentName);
});

document.getElementById('btn-delete').addEventListener('click', () => {
  const selected = explorer.getSelected();
  if (selected) {
    explorer.deleteItem(selected.name);
  }
});

const selected = explorer.getSelected();
if (selected) {
  content.textContent = selected.name;
} else if (explorer.items.length > 0) {
  explorer.setSelected(explorer.items[0].name);
}