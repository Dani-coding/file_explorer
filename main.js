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
  withToolbar: true,
  initialSelection: 'styles.css',
  rootName: 'proyecto',
  onReady: () => {
    document.getElementById('content').focus();
  }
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

// Mostrar selección inicial
const initial = explorer.getSelected();
if (initial) {
  content.textContent = initial.name;
}

