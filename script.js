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
let draggedItem = null;
let dropIndicator = null;
let currentDropTarget = null;
let currentDropPosition = null;
let expandTimer = null;
let isResizing = false;
let startX = 0;
let startWidth = 0;
const MIN_WIDTH = 100;
const MAX_WIDTH = 800;

function createId(name) {
  return 'item-' + name;
}

function findItemDataByName(name) {
  return allItems.find(item => item.name === name);
}

function findParentData(itemData) {
  if (!itemData.parent) {
    return treeData;
  }
  return itemData.parent;
}

function isDescendant(targetItem, potentialAncestor) {
  let parent = targetItem.parent;
  while (parent) {
    if (parent === potentialAncestor) {
      return true;
    }
    parent = parent.parent;
  }
  return false;
}

function findItemInTree(data, name) {
  if (data.name === name) return data;
  if (data.children) {
    for (const child of data.children) {
      const found = findItemInTree(child, name);
      if (found) return found;
    }
  }
  return null;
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
    itemContent.draggable = true;
    itemEl.appendChild(itemContent);

    itemContent.appendChild(chevron);
    itemContent.appendChild(nameEl);

    parentEl.appendChild(itemEl);
    itemData.element = itemEl;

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
  if (e.key === 'Escape' && draggedItem) {
    onDragEnd(e);
    return;
  }

  if (e.ctrlKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
    e.preventDefault();
    handleReorder(e.key === 'ArrowUp' ? 'up' : 'down');
    return;
  }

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

function getUniqueName(name, parentChildren, excludeItem) {
  let newName = '_' + name;
  let counter = 1;
  
  while (parentChildren.some(child => child.name === newName && child !== excludeItem)) {
    newName = '_'.repeat(counter + 1) + name;
    counter++;
  }
  
  return newName;
}

function createDropIndicator() {
  if (dropIndicator) return;
  dropIndicator = document.createElement('div');
  dropIndicator.className = 'drop-indicator';
  document.getElementById('sidebar').appendChild(dropIndicator);
}

function removeDropIndicator() {
  if (dropIndicator) {
    dropIndicator.remove();
    dropIndicator = null;
  }
}

function positionDropIndicator(targetEl, position) {
  if (!dropIndicator) return;
  
  const rect = targetEl.getBoundingClientRect();
  const containerRect = document.getElementById('sidebar').getBoundingClientRect();
  
  let top;
  if (position === 'inside') {
    top = rect.top - containerRect.top + 11;
  } else if (position === 'before') {
    top = rect.top - containerRect.top;
  } else {
    top = rect.bottom - containerRect.top;
  }
  
  dropIndicator.style.top = top + 'px';
  dropIndicator.style.display = 'block';
}

function getDropPosition(targetItemData, mouseY) {
  const targetEl = targetItemData.element;
  const rect = targetEl.getBoundingClientRect();
  const relativeY = mouseY - rect.top;
  const isUpperHalf = relativeY < rect.height / 2;
  
  if (targetItemData.isFolder) {
    const isExpanded = targetEl.classList.contains('expanded');
    if (isExpanded && !isUpperHalf) {
      const treeItem = findItemInTree(treeData, targetItemData.name);
      if (treeItem && treeItem.children && treeItem.children.length > 0) {
        return 'inside';
      }
    }
  }
  
  return isUpperHalf ? 'before' : 'after';
}

function scheduleExpand(targetItemData) {
  cancelExpand();
  const folderName = targetItemData.name;
  const targetEl = targetItemData.element;
  expandTimer = setTimeout(() => {
    if (targetEl && targetEl.parentNode && targetEl.classList.contains('collapsed')) {
      const itemData = allItems.find(item => item.element === targetEl);
      if (itemData) {
        toggleFolder(itemData);
      }
    }
  }, 300);
}

function cancelExpand() {
  if (expandTimer) {
    clearTimeout(expandTimer);
    expandTimer = null;
  }
}

function findItemAndParentInTree(data, name, parent = null) {
  if (data.name === name) return { item: data, parent };
  if (data.children) {
    for (const child of data.children) {
      const result = findItemAndParentInTree(child, name, data);
      if (result) return result;
    }
  }
  return null;
}

function isDescendantInTree(itemName, potentialAncestorName) {
  function check(data) {
    if (data.name === itemName) return true;
    if (data.children) {
      for (const child of data.children) {
        if (check(child)) return true;
      }
    }
    return false;
  }
  const ancestor = findItemInTree(treeData, potentialAncestorName);
  if (!ancestor || !ancestor.children) return false;
  return ancestor.children.some(child => child.name === itemName || check(child));
}

function moveItem(itemData, targetFolder, insertBeforeItem) {
  const itemInfo = findItemAndParentInTree(treeData, itemData.name);
  if (!itemInfo) return false;
  
  const { item: itemToMove, parent: oldParent } = itemInfo;
  
  const targetFolderData = findItemInTree(treeData, targetFolder.name);
  if (!targetFolderData || targetFolderData.type === 'file') return false;
  
  if (itemData.name === targetFolder.name) return false;
  
  function checkDescendant(ancestor) {
    if (!ancestor.children) return false;
    for (const child of ancestor.children) {
      if (child.name === itemData.name) return true;
      if (checkDescendant(child)) return true;
    }
    return false;
  }
  if (targetFolder.isFolder && checkDescendant(targetFolderData)) return false;
  
  const indexInOld = oldParent.children.findIndex(c => c.name === itemData.name);
  if (indexInOld !== -1) {
    oldParent.children.splice(indexInOld, 1);
  }
  
  if (insertBeforeItem === null) {
    if (!targetFolderData.children) targetFolderData.children = [];
    targetFolderData.children.push(itemToMove);
  } else {
    const insertInfo = findItemAndParentInTree(targetFolderData, insertBeforeItem.name);
    if (insertInfo) {
      const insertIndex = targetFolderData.children.findIndex(c => c.name === insertBeforeItem.name);
      targetFolderData.children.splice(insertIndex, 0, itemToMove);
    } else {
      targetFolderData.children.push(itemToMove);
    }
  }
  
  return true;
}

function handleReorder(direction) {
  if (selectedIndex === -1) return;
  
  const currentItem = allItems[selectedIndex];
  if (!currentItem) return;
  
  let parentItemData = currentItem.parent;
  while (parentItemData && !parentItemData.isFolder) {
    parentItemData = parentItemData.parent;
  }
  
  const parentData = parentItemData ? findItemInTree(treeData, parentItemData.name) : treeData;
  if (!parentData || !parentData.children) return;
  
  const siblings = parentData.children;
  const currentIdx = siblings.findIndex(s => s.name === currentItem.name);
  
  if (currentIdx === -1) return;
  
  const newIdx = direction === 'up' ? currentIdx - 1 : currentIdx + 1;
  if (newIdx < 0 || newIdx >= siblings.length) return;
  
  const [item] = siblings.splice(currentIdx, 1);
  siblings.splice(newIdx, 0, item);
  
  refreshTree(true);
  
  const reorderedItem = allItems.find(item => item.name === currentItem.name);
  if (reorderedItem) {
    selectItem(reorderedItem);
  }
}

function onDragStart(e, itemData) {
  draggedItem = itemData;
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', itemData.name);
  
  if (itemData.isFolder && itemData.element.classList.contains('expanded')) {
    toggleFolder(itemData);
  }
  
  setTimeout(() => {
    itemData.element.style.opacity = '0.5';
  }, 0);
}

function onDragEnd(e) {
  if (draggedItem) {
    draggedItem.element.style.opacity = '';
  }
  
  cancelExpand();
  removeDropIndicator();
  
  if (currentDropTarget) {
    currentDropTarget = null;
  }
  
  draggedItem = null;
  currentDropPosition = null;
}

function onDragOver(e, targetItemData) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  
  if (!draggedItem || targetItemData.name === draggedItem.name) return;
  
  if (targetItemData.isFolder && isDescendantInTree(draggedItem.name, targetItemData.name)) return;
  
  const position = getDropPosition(targetItemData, e.clientY);
  currentDropPosition = position;
  currentDropTarget = targetItemData;
  
  createDropIndicator();
  positionDropIndicator(targetItemData.element, position);
}

function onDragEnter(e, targetItemData) {
  e.preventDefault();
  if (!draggedItem || !targetItemData.isFolder) return;
  if (targetItemData.element.classList.contains('collapsed')) {
    scheduleExpand(targetItemData);
  }
}

function onDragLeave(e, targetItemData) {
  if (!currentDropTarget) return;
  
  const related = e.relatedTarget;
  if (related && targetItemData.element.contains(related)) return;
  
  cancelExpand();
}

function onDrop(e, targetItemData) {
  e.preventDefault();
  
  if (!draggedItem || !currentDropTarget || !currentDropPosition) {
    onDragEnd(e);
    return;
  }
  
  const position = currentDropPosition;
  const positionData = currentDropTarget;
  
  cancelExpand();
  removeDropIndicator();
  
  positionData.element.classList.remove('drop-target');
  
  let insertBeforeItem = null;
  let targetFolderData = null;
  
  if (position === 'inside') {
    insertBeforeItem = null;
    targetFolderData = findItemInTree(treeData, positionData.name);
  } else {
    const posItemInfo = findItemAndParentInTree(treeData, positionData.name);
    if (!posItemInfo) {
      onDragEnd(e);
      return;
    }
    
    const parentOfPos = posItemInfo.parent;
    
    if (position === 'before') {
      insertBeforeItem = findItemInTree(treeData, positionData.name);
    } else {
      const siblings = parentOfPos ? parentOfPos.children : treeData.children;
      const posIndex = siblings.findIndex(c => c.name === positionData.name);
      insertBeforeItem = posIndex < siblings.length - 1 ? siblings[posIndex + 1] : null;
    }
    
    targetFolderData = parentOfPos || treeData;
  }
  
  if (!targetFolderData) {
    onDragEnd(e);
    return;
  }
  
  const moved = moveItem(draggedItem, targetFolderData, insertBeforeItem);
  
  if (moved) {
    refreshTree(true);
    
    const movedItemData = allItems.find(item => item.name === draggedItem.name);
    if (movedItemData) {
      selectItem(movedItemData);
    }
    
    if (targetFolderData && targetFolderData.name !== treeData.name) {
      const targetFolderItemData = allItems.find(item => item.name === targetFolderData.name);
      if (targetFolderItemData && targetFolderItemData.isFolder) {
        toggleFolder(targetFolderItemData);
        toggleFolder(targetFolderItemData);
      }
    }
  }
  
  onDragEnd(e);
}

document.getElementById('sidebar').addEventListener('contextmenu', (e) => {
  if (draggedItem) {
    e.preventDefault();
    onDragEnd(e);
  }
});

document.getElementById('sidebar').addEventListener('drop', (e) => {
  e.preventDefault();
});

document.getElementById('sidebar').addEventListener('dragover', (e) => {
  e.preventDefault();
  if (!draggedItem) {
    removeDropIndicator();
  }
});

document.getElementById('tree').addEventListener('dragleave', (e) => {
  if (!document.getElementById('tree').contains(e.relatedTarget)) {
    removeDropIndicator();
  }
});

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

function positionResizer() {
  const sidebar = document.getElementById('sidebar');
  const resizer = document.getElementById('resizer');
  resizer.style.left = sidebar.offsetLeft + sidebar.offsetWidth + 'px';
}

function initResize() {
  const sidebar = document.getElementById('sidebar');
  const resizer = document.getElementById('resizer');

  positionResizer();

  window.addEventListener('resize', positionResizer);

  resizer.addEventListener('mousedown', (e) => {
    isResizing = true;
    startX = e.clientX;
    startWidth = sidebar.offsetWidth;
    resizer.classList.add('resizing');
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'col-resize';
  });

  window.addEventListener('mousemove', (e) => {
    if (!isResizing) return;

    const diff = e.clientX - startX;
    let newWidth = startWidth + diff;

    if (newWidth < MIN_WIDTH) newWidth = MIN_WIDTH;
    if (newWidth > MAX_WIDTH) newWidth = MAX_WIDTH;

    sidebar.style.width = newWidth + 'px';
    positionResizer();
  });

  window.addEventListener('mouseup', () => {
    if (isResizing) {
      isResizing = false;
      resizer.classList.remove('resizing');
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
    }
  });
}

initResize();

if (allItems.length > 0) {
  selectItem(allItems[0]);
}