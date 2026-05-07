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

let allItems = [];
let selectedIndex = -1;

function createId() {
  return 'item-' + Math.random().toString(36).substr(2, 9);
}

function renderTree(data, parentEl, depth = 0) {
  if (!data.children) return;

  data.children.forEach((item) => {
    const isFolder = item.type === 'folder';
    const id = createId();

    const itemData = {
      id,
      name: item.name,
      isFolder,
      children: item.children || null,
      depth,
      element: null,
      childrenElement: null
    };
    allItems.push(itemData);

    const itemEl = document.createElement('div');
    itemEl.className = 'tree-item collapsed';
    itemEl.dataset.id = id;

    const chevron = document.createElement('span');
    chevron.className = 'chevron' + (isFolder ? '' : ' empty');
    if (isFolder) chevron.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16"><path fill="none" stroke="currentColor" stroke-width="1.5" d="M5 3l5 5-5 5"/></svg>';

    const nameEl = document.createElement('span');
    nameEl.className = 'name';
    nameEl.textContent = item.name;

    const itemContent = document.createElement('div');
    itemContent.className = 'item-content';
    itemContent.style.paddingLeft = (depth * 16 + 8) + 'px';
    itemEl.appendChild(itemContent);

    itemContent.appendChild(chevron);
    itemContent.appendChild(nameEl);

    parentEl.appendChild(itemEl);
    itemData.element = itemEl;

    if (isFolder && item.children && item.children.length > 0) {
      const childrenContainer = document.createElement('div');
      childrenContainer.className = 'children';
      parentEl.appendChild(childrenContainer);
      itemData.childrenElement = childrenContainer;

      renderTree(item, childrenContainer, depth + 1);
    }

    itemEl.addEventListener('click', (e) => {
      if (isFolder && e.target.closest('.chevron')) {
        toggleFolder(itemData);
      } else {
        selectItem(itemData);
      }
    });
  });
}

function toggleFolder(itemData) {
  const itemEl = itemData.element;
  const childrenEl = itemData.childrenElement;
  const chevron = itemEl.querySelector('.chevron');
  const isExpanded = itemEl.classList.contains('expanded');

  if (isExpanded) {
    itemEl.classList.remove('expanded');
    itemEl.classList.add('collapsed');
    childrenEl.classList.remove('visible');
    chevron.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16"><path fill="none" stroke="currentColor" stroke-width="1.5" d="M5 3l5 5-5 5"/></svg>';
  } else {
    itemEl.classList.remove('collapsed');
    itemEl.classList.add('expanded');
    childrenEl.classList.add('visible');
    chevron.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16"><path fill="none" stroke="currentColor" stroke-width="1.5" d="M3 5l5 5 5-5"/></svg>';
  }

  updateVisibleItems();
}

function selectItem(itemData) {
  document.querySelectorAll('.tree-item').forEach(el => el.classList.remove('selected'));
  itemData.element.classList.add('selected');
  selectedIndex = allItems.indexOf(itemData);
  document.getElementById('content').textContent = itemData.name;
}

function updateVisibleItems() {
  const visibleItems = allItems.filter(item => {
    let el = item.element;
    while (el && el !== document.getElementById('tree')) {
      if (el.classList.contains('children') && !el.classList.contains('visible')) {
        return false;
      }
      el = el.parentElement;
    }
    return true;
  });

  window.visibleItems = visibleItems;
}

function navigate(direction) {
  if (!window.visibleItems || window.visibleItems.length === 0) updateVisibleItems();
  const items = window.visibleItems;

  const currentItem = allItems[selectedIndex];
  if (!currentItem) return;

  const currentPos = items.indexOf(currentItem);
  if (currentPos === -1) return;

  if (direction === 'up' && currentPos > 0) {
    selectItem(items[currentPos - 1]);
  } else if (direction === 'down' && currentPos < items.length - 1) {
    selectItem(items[currentPos + 1]);
  }
}

function handleKeydown(e) {
  const currentItem = allItems[selectedIndex];

  switch (e.key) {
    case 'ArrowUp':
      e.preventDefault();
      navigate('up');
      break;
    case 'ArrowDown':
      e.preventDefault();
      navigate('down');
      break;
    case 'ArrowRight':
      e.preventDefault();
      if (currentItem && currentItem.isFolder && currentItem.childrenElement) {
        if (currentItem.element.classList.contains('collapsed')) {
          toggleFolder(currentItem);
        }
      }
      break;
    case 'ArrowLeft':
      e.preventDefault();
      if (currentItem && currentItem.isFolder && currentItem.childrenElement) {
        if (currentItem.element.classList.contains('expanded')) {
          toggleFolder(currentItem);
        }
      }
      break;
    case 'Enter':
      e.preventDefault();
      if (currentItem) {
        selectItem(currentItem);
      }
      break;
  }
}

document.getElementById('sidebar').addEventListener('keydown', handleKeydown);

const treeContainer = document.getElementById('tree');
renderTree(treeData, treeContainer);
updateVisibleItems();

if (allItems.length > 0) {
  selectItem(allItems[0]);
}