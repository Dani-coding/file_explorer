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
let currentInput = null;

function createId(name) {
  return 'item-' + name;
}

function validateName(name, parentData, excludeName = null) {
  const trimmed = name.trim();
  if (trimmed.length === 0) return false;
  const firstChar = trimmed.charAt(0);
  if (!/[a-zA-Z0-9_]/.test(firstChar)) return false;

  if (parentData.children) {
    const exists = parentData.children.some(child => 
      child.name === trimmed && child.name !== excludeName
    );
    if (exists) return false;
  }

  return true;
}

function getParentFolder() {
  if (selectedIndex === -1) {
    return treeData;
  }

  const currentItem = allItems[selectedIndex];
  if (!currentItem) return null;

  if (currentItem.isFolder) {
    const isExpanded = currentItem.element.classList.contains('expanded');
    if (isExpanded) {
      return currentItem;
    } else {
      return currentItem.parent || treeData;
    }
  } else {
    return currentItem.parent || treeData;
  }
}

function showInlineInput(parentData, type) {
  if (currentInput) {
    currentInput.remove();
    currentInput = null;
  }

  let targetContainer;
  if (parentData === treeData) {
    targetContainer = document.getElementById('tree');
  } else if (parentData && parentData.childrenElement) {
    targetContainer = parentData.childrenElement;
    if (!targetContainer.classList.contains('visible')) {
      targetContainer.classList.add('visible');
    }
  } else {
    return;
  }

  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'inline-input';
  input.placeholder = type === 'folder' ? 'Nombre de carpeta' : 'Nombre de archivo';

  const wrapper = document.createElement('div');
  wrapper.className = 'tree-item';
  const depth = parentData === treeData ? 0 : (parentData.depth + 1);
  wrapper.style.paddingLeft = (depth * 16 + 8) + 'px';
  wrapper.appendChild(input);

  targetContainer.appendChild(wrapper);

  currentInput = input;
  input.focus();

  const cleanup = () => {
    if (currentInput === input) {
      currentInput = null;
      wrapper.remove();
    }
  };

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const name = input.value;
      if (validateName(name, parentData)) {
        const trimmedName = name.trim();
        createItem(trimmedName, type, parentData);
        if (currentInput === input) {
          currentInput = null;
          wrapper.remove();
        }
      } else {
        cleanup();
      }
    } else if (e.key === 'Escape') {
      cleanup();
    }
  });

  input.addEventListener('blur', () => {
    cleanup();
  });
}

function createItem(name, type, parentData) {
  const newItem = type === 'folder'
    ? { name, type: 'folder', children: [] }
    : { name, type: 'file' };

  if (!parentData.children) {
    parentData.children = [];
  }
  parentData.children.push(newItem);

  refreshTree(true);

  const newItemData = allItems.find(item => item.name === name);
  if (newItemData) {
    selectedIndex = allItems.indexOf(newItemData);
    newItemData.element.classList.add('selected');
    document.getElementById('content').textContent = newItemData.name;
  }
}

function updateItemName(itemData, newName) {
  const parent = itemData.parent === null ? treeData : itemData.parent;
  const childIndex = parent.children.findIndex(child => child.name === itemData.name);
  if (childIndex !== -1) {
    parent.children[childIndex].name = newName;
  }
}

function deleteItem() {
  if (selectedIndex === -1) return;

  const currentItem = allItems[selectedIndex];
  if (!currentItem) return;

  const parent = currentItem.parent;
  const parentData = parent === null ? treeData : parent;

  if (!parentData.children) return;

  const index = parentData.children.findIndex(child => child.name === currentItem.name);
  if (index === -1) return;

  const confirmDelete = confirm(`¿Eliminar '${currentItem.name}'? Se eliminará todo su contenido.`);
  if (!confirmDelete) return;

  parentData.children.splice(index, 1);

  refreshTree(true);

  if (parentData === treeData) {
selectedIndex = -1;
  }
}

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

function refreshTree(keepExpanded = false) {
  const expandedNames = keepExpanded
    ? allItems.filter(item => item.isFolder && item.element.classList.contains('expanded')).map(item => item.name)
    : [];

  const selectedName = selectedIndex !== -1 && allItems[selectedIndex] ? allItems[selectedIndex].name : null;

  const treeContainer = document.getElementById('tree');
  treeContainer.innerHTML = '';
  allItems = [];
  selectedIndex = -1;
  renderTree(treeData, treeContainer, 0, null);

  if (keepExpanded) {
    expandedNames.forEach(name => {
      const item = allItems.find(i => i.name === name);
      if (item && item.childrenElement) {
        item.element.classList.remove('collapsed');
        item.element.classList.add('expanded');
        item.childrenElement.classList.add('visible');
      }
    });
  }

  if (selectedName) {
    const itemToSelect = allItems.find(i => i.name === selectedName);
    if (itemToSelect) {
      selectItem(itemToSelect);
    }
  }

  updateVisibleItems();
}

function renderTree(data, parentEl, depth = 0, parentData = null) {
  if (!data.children) return;

  data.children.forEach((item) => {
    const isFolder = item.type === 'folder';
    const id = createId(item.name);

    const itemData = {
      id,
      name: item.name,
      isFolder,
      children: item.children || null,
      depth,
      parent: parentData,
      element: null,
      childrenElement: null
    };
    allItems.push(itemData);

    const itemEl = document.createElement('div');
    itemEl.className = 'tree-item collapsed';

    const chevron = document.createElement('span');
    chevron.className = 'chevron' + (isFolder ? '' : ' empty');

    const isEmptyFolder = isFolder && (!item.children || item.children.length === 0);

    if (isFolder) {
      if (isEmptyFolder) {
        itemEl.className = 'tree-item expanded';
        chevron.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16"><path fill="none" stroke="currentColor" stroke-width="1.5" d="M3 5l5 5 5-5"/></svg>';
      } else {
        chevron.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16"><path fill="none" stroke="currentColor" stroke-width="1.5" d="M5 3l5 5-5 5"/></svg>';
      }
    }

    const nameEl = document.createElement('span');
    nameEl.className = 'name';
    nameEl.textContent = item.name;
    nameEl.addEventListener('dblclick', () => startEditing(itemData));

    const itemContent = document.createElement('div');
    itemContent.className = 'item-content';
    itemContent.style.paddingLeft = (depth * 16 + 8) + 'px';
    itemEl.appendChild(itemContent);

    itemContent.appendChild(chevron);
    itemContent.appendChild(nameEl);

    parentEl.appendChild(itemEl);
    itemData.element = itemEl;

    if (isFolder) {
      const childrenContainer = document.createElement('div');
      childrenContainer.className = 'children' + (isEmptyFolder ? ' visible' : '');
      parentEl.appendChild(childrenContainer);
      itemData.childrenElement = childrenContainer;

      if (item.children && item.children.length > 0) {
        renderTree(item, childrenContainer, depth + 1, itemData);
      }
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
    case 'F2':
      e.preventDefault();
      if (currentItem && document.activeElement === document.getElementById('sidebar')) {
        startEditing(currentItem);
      }
      break;
  }
}

document.getElementById('sidebar').addEventListener('keydown', handleKeydown);

document.getElementById('btn-new-folder').addEventListener('click', () => {
  const parent = getParentFolder();
  if (parent) {
    showInlineInput(parent, 'folder');
  }
});

document.getElementById('btn-new-file').addEventListener('click', () => {
  const parent = getParentFolder();
  if (parent) {
    showInlineInput(parent, 'file');
  }
});

document.getElementById('btn-delete').addEventListener('click', () => {
  deleteItem();
});

const treeContainer = document.getElementById('tree');
renderTree(treeData, treeContainer, 0, null);
updateVisibleItems();

if (allItems.length > 0) {
  selectItem(allItems[0]);
}