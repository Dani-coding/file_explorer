class FileExplorer {
  constructor(containerSelector, options = {}) {
    this.container = typeof containerSelector === 'string' 
      ? document.querySelector(containerSelector) 
      : containerSelector;
    
    this.options = {
      data: null,
      withResize: false,
      withToolbar: false,
      initialSelection: null,
      rootName: 'root',
      onReady: null,
      ...options
    };

    this._listeners = {
      select: [],
      create: [],
      delete: [],
      rename: []
    };

    this._cursorIndex = -1;

    this._init();
  }

  _init() {
    this._data = null;
    this._items = [];
    this._selectedIndex = -1;
    this._currentInput = null;
    this._draggedItem = null;
    this._dropIndicator = null;
    this._currentDropTarget = null;
    this._currentDropPosition = null;
    this._expandTimer = null;
    this._isResizing = false;
    this._startX = 0;
    this._startWidth = 0;
    this._resizer = null;

    this._MIN_WIDTH = 100;
    this._MAX_WIDTH = 800;

    this._setupDOM();
    this._setupEvents();

    if (this.options.data) {
      this.setData(this.options.data);
    }

    if (this.options.onReady) {
      setTimeout(() => this.options.onReady(), 0);
    }
  }

  _setupDOM() {
    this.container.classList.add('file-explorer');
    this.container.setAttribute('tabindex', '0');
    
    if (this.options.withToolbar) {
      this._createToolbar();
    }

    this._treeContainer = document.createElement('div');
    this._treeContainer.className = 'tree';
    this.container.appendChild(this._treeContainer);

    if (this.options.withResize) {
      this._resizer = document.createElement('div');
      this._resizer.className = 'resizer';
      this._resizer.id = 'resizer';
      document.querySelector('.container').appendChild(this._resizer);
      this._initResize();
    }
  }

  _createToolbar() {
    const toolbar = document.createElement('div');
    toolbar.className = 'toolbar';

    const btnFolder = document.createElement('button');
    btnFolder.textContent = 'Nueva Carpeta';
    btnFolder.addEventListener('click', () => this._showInlineInput(this._getParentFolder(), 'folder'));

    const btnFile = document.createElement('button');
    btnFile.textContent = 'Nuevo Archivo';
    btnFile.addEventListener('click', () => this._showInlineInput(this._getParentFolder(), 'file'));

    const btnDelete = document.createElement('button');
    btnDelete.textContent = 'Eliminar';
    btnDelete.addEventListener('click', () => {
      const selected = this._items[this._selectedIndex];
      if (selected) {
        this._deleteItem(selected.name);
      }
    });

    toolbar.appendChild(btnFolder);
    toolbar.appendChild(btnFile);
    toolbar.appendChild(btnDelete);

    this.container.appendChild(toolbar);
    this._toolbar = toolbar;
  }

  _setupEvents() {
    this.container.addEventListener('keydown', (e) => this._handleKeydown(e));

    this._treeContainer.addEventListener('mouseleave', () => {
      if (this._cursorIndex !== -1 && this._items[this._cursorIndex]) {
        this._items[this._cursorIndex].element.classList.remove('keyboard-cursor');
      }
      if (this._selectedIndex !== -1 && this._items[this._selectedIndex]) {
        this._cursorIndex = this._selectedIndex;
        this._items[this._selectedIndex].element.classList.add('keyboard-cursor');
      } else {
        this._cursorIndex = -1;
      }
    });

    this.container.addEventListener('contextmenu', (e) => {
      if (this._draggedItem) {
        e.preventDefault();
        this._onDragEnd(e);
      }
    });

    this.container.addEventListener('drop', (e) => {
      e.preventDefault();
    });

    this.container.addEventListener('dragover', (e) => {
      e.preventDefault();
      if (!this._draggedItem) {
        this._removeDropIndicator();
      }
    });

    this._treeContainer.addEventListener('dragleave', (e) => {
      if (!this._treeContainer.contains(e.relatedTarget)) {
        this._removeDropIndicator();
      }
    });
  }

  _findItemDataByName(name) {
    return this._items.find(item => item.name === name);
  }

  _findParentData(itemData) {
    if (!itemData.parent) {
      return this._data;
    }
    return itemData.parent;
  }

  _findItemInTree(data, name) {
    if (data.name === name) return data;
    if (data.children) {
      for (const child of data.children) {
        const found = this._findItemInTree(child, name);
        if (found) return found;
      }
    }
    return null;
  }

  _findItemAndParentInTree(data, name, parent = null) {
    if (data.name === name) return { item: data, parent };
    if (data.children) {
      for (const child of data.children) {
        const result = this._findItemAndParentInTree(child, name, data);
        if (result) return result;
      }
    }
    return null;
  }

  _validateName(name, parentData, excludeName = null) {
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

  _getParentFolder() {
    if (this._selectedIndex === -1) {
      return this._data;
    }

    const currentItem = this._items[this._selectedIndex];
    if (!currentItem) return null;

    if (currentItem.isFolder) {
      const isExpanded = currentItem.element.classList.contains('expanded');
      if (isExpanded) {
        return currentItem;
      } else {
        return currentItem.parent || this._data;
      }
    } else {
      return currentItem.parent || this._data;
    }
  }

  _showInlineInput(parentData, type) {
    if (this._currentInput) {
      this._currentInput.remove();
      this._currentInput = null;
    }

    let targetContainer;
    if (parentData === this._data) {
      targetContainer = this._treeContainer;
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
    const depth = parentData === this._data ? 1 : (parentData.depth + 2);
    wrapper.style.paddingLeft = (depth * 16 + 8) + 'px';
    wrapper.appendChild(input);

    targetContainer.appendChild(wrapper);

    this._currentInput = input;
    input.focus();

    const cleanup = () => {
      if (this._currentInput === input) {
        this._currentInput = null;
        wrapper.remove();
      }
    };

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const name = input.value;
        if (this._validateName(name, parentData)) {
          const trimmedName = name.trim();
          this._createItem(trimmedName, type, parentData);
          if (this._currentInput === input) {
            this._currentInput = null;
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

  _createItem(name, type, parentData) {
    const newItem = type === 'folder'
      ? { name, type: 'folder', children: [] }
      : { name, type: 'file' };

    if (!parentData.children) {
      parentData.children = [];
    }
    parentData.children.push(newItem);

    this._refreshTree(true);

    const newItemData = this._items.find(item => item.name === name);
    if (newItemData) {
      this._selectedIndex = this._items.indexOf(newItemData);
      newItemData.element.classList.add('selected');
    }

    this._emit('create', newItem);
  }

  _updateItemName(itemData, newName) {
    const parent = itemData.parent === null ? this._data : itemData.parent;
    const childIndex = parent.children.findIndex(child => child.name === itemData.name);
    if (childIndex !== -1) {
      const oldName = parent.children[childIndex].name;
      parent.children[childIndex].name = newName;
      this._emit('rename', { name: oldName }, { name: newName });
    }
  }

  _deleteItem(name) {
    const itemData = this._findItemDataByName(name);
    if (!itemData) return;

    const parent = itemData.parent;
    const parentData = parent === null ? this._data : parent;

    if (!parentData.children) return;

    const index = parentData.children.findIndex(child => child.name === name);
    if (index === -1) return;

    const confirmDelete = confirm(`¿Eliminar '${name}'? Se eliminará todo su contenido.`);
    if (!confirmDelete) return;

    parentData.children.splice(index, 1);

    this._refreshTree(true);

    if (parentData === this._data) {
      this._selectedIndex = -1;
    }

    this._emit('delete', itemData);
  }

  _startEditing(itemData) {
    if (this._currentInput) {
      this._currentInput.remove();
      this._currentInput = null;
    }

    const nameEl = itemData.element.querySelector('.name');
    const parentData = itemData.parent === null ? this._data : itemData.parent;

    nameEl.style.display = 'none';

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'inline-input';
    input.value = itemData.name;
    input.select();

    nameEl.parentNode.insertBefore(input, nameEl.nextSibling);
    this._currentInput = input;
    input.focus();

    const cancelEditing = () => {
      if (this._currentInput === input) {
        this._currentInput = null;
        input.remove();
        nameEl.style.display = '';
      }
    };

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const newName = input.value;
        if (this._validateName(newName, parentData, itemData.name)) {
          const trimmedName = newName.trim();
          this._updateItemName(itemData, trimmedName);
          cancelEditing();
          this._refreshTree(true);
          const newItem = this._items.find(i => i.name === trimmedName);
          if (newItem) {
            this._selectItem(newItem);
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

  _refreshTree(keepExpanded = false, initialSelectionName = null) {
    const expandedNames = keepExpanded
      ? this._items.filter(item => item.isFolder && item.element && item.element.classList.contains('expanded')).map(item => item.name)
      : [];

    const selectedName = this._selectedIndex !== -1 && this._items[this._selectedIndex] 
      ? this._items[this._selectedIndex].name 
      : null;

    this._treeContainer.innerHTML = '';
    this._items = [];
    this._selectedIndex = -1;
    this._renderTree(this._data, this._treeContainer, 0, null);

    if (keepExpanded) {
      expandedNames.forEach(name => {
        const item = this._items.find(i => i.name === name);
        if (item && item.childrenElement) {
          item.element.classList.remove('collapsed');
          item.element.classList.add('expanded');
          item.childrenElement.classList.add('visible');
        }
      });
    }

    // Aplicar selección: priority 1 = initialSelectionName, 2 = previous selection, 3 = first item
    let itemToSelect = null;
    
    if (initialSelectionName) {
      itemToSelect = this._items.find(i => i.name === initialSelectionName);
    } else if (selectedName) {
      itemToSelect = this._items.find(i => i.name === selectedName);
    } else if (this._items.length > 0) {
      itemToSelect = this._items[0];
    }

    if (itemToSelect) {
      this._selectItem(itemToSelect);
    }

    this._updateVisibleItems();

    if (this._cursorIndex === -1 && this._selectedIndex !== -1) {
      this._cursorIndex = this._selectedIndex;
      const selectedItem = this._items[this._selectedIndex];
      if (selectedItem && selectedItem.element) {
        selectedItem.element.classList.add('keyboard-cursor');
      }
    }

    this.container.focus();
  }

  _renderTree(data, parentEl, depth = 0, parentData = null) {
    if (!data.children) return;

    data.children.forEach((item) => {
      const isFolder = item.type === 'folder';

      const itemData = {
        name: item.name,
        id: item.id || null,
        isFolder,
        children: item.children || null,
        depth,
        parent: parentData,
        element: null,
        childrenElement: null
      };
      this._items.push(itemData);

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
      nameEl.addEventListener('dblclick', () => this._startEditing(itemData));

      const itemContent = document.createElement('div');
      itemContent.className = 'item-content';
      itemContent.style.paddingLeft = (depth * 16 + 8) + 'px';
      itemContent.draggable = true;
      itemEl.appendChild(itemContent);

      itemContent.appendChild(chevron);
      itemContent.appendChild(nameEl);

      parentEl.appendChild(itemEl);
      itemData.element = itemEl;

      itemContent.addEventListener('mouseenter', () => this._moveCursorToItem(itemData));
      itemContent.addEventListener('dragstart', (e) => this._onDragStart(e, itemData));
      itemContent.addEventListener('dragend', (e) => this._onDragEnd(e));
      itemContent.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'none';
        this._onDragOver(e, itemData);
      });
      itemContent.addEventListener('dragenter', (e) => this._onDragEnter(e, itemData));
      itemContent.addEventListener('dragleave', (e) => this._onDragLeave(e, itemData));
      itemContent.addEventListener('drop', (e) => this._onDrop(e, itemData));

      if (isFolder) {
        const childrenContainer = document.createElement('div');
        childrenContainer.className = 'children' + (isEmptyFolder ? ' visible' : '');
        parentEl.appendChild(childrenContainer);
        itemData.childrenElement = childrenContainer;

        if (item.children && item.children.length > 0) {
          this._renderTree(item, childrenContainer, depth + 1, itemData);
        }
      }

      itemEl.addEventListener('click', (e) => {
        if (isFolder && e.target.closest('.chevron')) {
          this._toggleFolder(itemData);
        } else {
          this._moveCursorToItem(itemData);
          this._selectItem(itemData);
        }
      });
    });
  }

  _toggleFolder(itemData) {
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

    this._updateVisibleItems();
  }

  _selectItem(itemData) {
    this.container.querySelectorAll('.tree-item').forEach(el => el.classList.remove('selected'));
    if (itemData.element) {
      itemData.element.classList.add('selected');
    }
    this._selectedIndex = this._items.indexOf(itemData);

    this._cursorIndex = this._selectedIndex;
    this.container.querySelectorAll('.tree-item').forEach(el => el.classList.remove('keyboard-cursor'));
    if (itemData.element) {
      itemData.element.classList.add('keyboard-cursor');
    }

    // Expandir padres para que el item sea visible
    let parent = itemData.parent;
    while (parent && parent !== this._data) {
      if (parent.element && parent.element.classList.contains('collapsed')) {
        parent.element.classList.remove('collapsed');
        parent.element.classList.add('expanded');
        if (parent.childrenElement) {
          parent.childrenElement.classList.add('visible');
        }
      }
      parent = parent.parent;
    }
    
    this._emit('select', itemData);
  }

  _moveCursorToItem(itemData) {
    if (this._cursorIndex !== -1 && this._items[this._cursorIndex]) {
      this._items[this._cursorIndex].element.classList.remove('keyboard-cursor');
    }

    const newIndex = this._items.indexOf(itemData);
    if (newIndex !== -1) {
      this._cursorIndex = newIndex;
      itemData.element.classList.add('keyboard-cursor');
    }
  }

  _updateVisibleItems() {
    const visibleItems = this._items.filter(item => {
      let el = item.element;
      while (el && el !== this._treeContainer) {
        if (el.classList.contains('children') && !el.classList.contains('visible')) {
          return false;
        }
        el = el.parentElement;
      }
      return true;
    });

    this._visibleItems = visibleItems;
  }

  _navigate(direction) {
    if (!this._visibleItems || this._visibleItems.length === 0) this._updateVisibleItems();
    const items = this._visibleItems;

    if (items.length === 0) return;

    let currentPos = -1;
    const currentItem = this._items[this._cursorIndex];
    if (currentItem) {
      currentPos = items.indexOf(currentItem);
    }

    if (currentPos === -1) {
      currentPos = 0;
    }

    let newPos = currentPos;

    if (direction === 'up' && currentPos > 0) {
      newPos = currentPos - 1;
    } else if (direction === 'down' && currentPos < items.length - 1) {
      newPos = currentPos + 1;
    }

    if (newPos !== currentPos || currentPos === -1) {
      this._moveCursorToItem(items[newPos]);
    }
  }

  _handleKeydown(e) {
    if (e.key === 'Escape' && this._draggedItem) {
      this._onDragEnd(e);
      return;
    }

    if (e.ctrlKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      const targetIndex = this._cursorIndex !== -1 ? this._cursorIndex : this._selectedIndex;
      if (targetIndex !== -1) {
        this._handleReorder(e.key === 'ArrowUp' ? 'up' : 'down', targetIndex);
      }
      return;
    }

    const currentItem = this._items[this._selectedIndex];

    switch (e.key) {
      case 'ArrowUp':
        e.preventDefault();
        this._navigate('up');
        break;
      case 'ArrowDown':
        e.preventDefault();
        this._navigate('down');
        break;
      case 'ArrowRight':
        e.preventDefault();
        const cursorItemRight = this._cursorIndex !== -1
          ? this._items[this._cursorIndex]
          : (this._selectedIndex !== -1 ? this._items[this._selectedIndex] : null);
        if (cursorItemRight && cursorItemRight.isFolder && cursorItemRight.childrenElement) {
          if (cursorItemRight.element.classList.contains('collapsed')) {
            this._toggleFolder(cursorItemRight);
          }
        }
        break;
      case 'ArrowLeft':
        e.preventDefault();
        const cursorItemLeft = this._cursorIndex !== -1
          ? this._items[this._cursorIndex]
          : (this._selectedIndex !== -1 ? this._items[this._selectedIndex] : null);
        if (cursorItemLeft && cursorItemLeft.isFolder && cursorItemLeft.childrenElement) {
          if (cursorItemLeft.element.classList.contains('expanded')) {
            this._toggleFolder(cursorItemLeft);
          }
        }
        break;
      case 'Enter':
        e.preventDefault();
        const itemToSelect = this._cursorIndex !== -1
          ? this._items[this._cursorIndex]
          : (this._selectedIndex !== -1 ? this._items[this._selectedIndex] : null);
        if (itemToSelect) {
          this._selectItem(itemToSelect);
          if (itemToSelect.isFolder && itemToSelect.element.classList.contains('collapsed')) {
            this._toggleFolder(itemToSelect);
          }
        }
        break;
      case 'F2':
        e.preventDefault();
        const itemToEdit = this._cursorIndex !== -1
          ? this._items[this._cursorIndex]
          : (this._selectedIndex !== -1 ? this._items[this._selectedIndex] : null);
        if (itemToEdit && document.activeElement === this.container) {
          this._startEditing(itemToEdit);
        }
        break;
    }
  }

  _getUniqueName(name, parentChildren, excludeItem) {
    let newName = '_' + name;
    let counter = 1;
    
    while (parentChildren.some(child => child.name === newName && child !== excludeItem)) {
      newName = '_'.repeat(counter + 1) + name;
      counter++;
    }
    
    return newName;
  }

  _createDropIndicator() {
    if (this._dropIndicator) return;
    this._dropIndicator = document.createElement('div');
    this._dropIndicator.className = 'drop-indicator';
    this.container.appendChild(this._dropIndicator);
  }

  _removeDropIndicator() {
    if (this._dropIndicator) {
      this._dropIndicator.remove();
      this._dropIndicator = null;
    }
  }

  _positionDropIndicator(targetEl, position) {
    if (!this._dropIndicator) return;
    
    const rect = targetEl.getBoundingClientRect();
    const containerRect = this.container.getBoundingClientRect();
    
    let top;
    if (position === 'inside') {
      top = rect.top - containerRect.top + 11;
    } else if (position === 'before') {
      top = rect.top - containerRect.top;
    } else {
      top = rect.bottom - containerRect.top;
    }
    
    this._dropIndicator.style.top = top + 'px';
    this._dropIndicator.style.display = 'block';
  }

  _getDropPosition(targetItemData, mouseY) {
    const targetEl = targetItemData.element;
    const rect = targetEl.getBoundingClientRect();
    const relativeY = mouseY - rect.top;
    const isUpperHalf = relativeY < rect.height / 2;
    
    if (targetItemData.isFolder) {
      const isExpanded = targetEl.classList.contains('expanded');
      if (isExpanded && !isUpperHalf) {
        const treeItem = this._findItemInTree(this._data, targetItemData.name);
        if (treeItem && treeItem.children && treeItem.children.length > 0) {
          return 'inside';
        }
      }
    }
    
    return isUpperHalf ? 'before' : 'after';
  }

  _scheduleExpand(targetItemData) {
    this._cancelExpand();
    const folderName = targetItemData.name;
    const targetEl = targetItemData.element;
    this._expandTimer = setTimeout(() => {
      if (targetEl && targetEl.parentNode && targetEl.classList.contains('collapsed')) {
        const itemData = this._items.find(item => item.element === targetEl);
        if (itemData) {
          this._toggleFolder(itemData);
        }
      }
    }, 300);
  }

  _cancelExpand() {
    if (this._expandTimer) {
      clearTimeout(this._expandTimer);
      this._expandTimer = null;
    }
  }

  _isDescendantInTree(itemName, potentialAncestorName) {
    const check = (data) => {
      if (data.name === itemName) return true;
      if (data.children) {
        for (const child of data.children) {
          if (check(child)) return true;
        }
      }
      return false;
    };
    const ancestor = this._findItemInTree(this._data, potentialAncestorName);
    if (!ancestor || !ancestor.children) return false;
    return ancestor.children.some(child => child.name === itemName || check(child));
  }

  _moveItem(itemData, targetFolder, insertBeforeItem) {
    const itemInfo = this._findItemAndParentInTree(this._data, itemData.name);
    if (!itemInfo) return false;
    
    const { item: itemToMove, parent: oldParent } = itemInfo;
    
    const targetFolderData = this._findItemInTree(this._data, targetFolder.name);
    if (!targetFolderData || targetFolderData.type === 'file') return false;
    
    if (itemData.name === targetFolder.name) return false;
    
    const checkDescendant = (ancestor) => {
      if (!ancestor.children) return false;
      for (const child of ancestor.children) {
        if (child.name === itemData.name) return true;
        if (checkDescendant(child)) return true;
      }
      return false;
    };
    if (targetFolder.isFolder && checkDescendant(targetFolderData)) return false;
    
    const indexInOld = oldParent.children.findIndex(c => c.name === itemData.name);
    if (indexInOld !== -1) {
      oldParent.children.splice(indexInOld, 1);
    }
    
    if (insertBeforeItem === null) {
      if (!targetFolderData.children) targetFolderData.children = [];
      targetFolderData.children.push(itemToMove);
    } else {
      const insertInfo = this._findItemAndParentInTree(targetFolderData, insertBeforeItem.name);
      if (insertInfo) {
        const insertIndex = targetFolderData.children.findIndex(c => c.name === insertBeforeItem.name);
        targetFolderData.children.splice(insertIndex, 0, itemToMove);
      } else {
        targetFolderData.children.push(itemToMove);
      }
    }
    
    return true;
  }

  _handleReorder(direction, targetIndex) {
    if (targetIndex === undefined || targetIndex === -1) {
      if (this._selectedIndex === -1) return;
      targetIndex = this._selectedIndex;
    }

    const currentItem = this._items[targetIndex];
    if (!currentItem) return;

    let parentItemData = currentItem.parent;
    while (parentItemData && !parentItemData.isFolder) {
      parentItemData = parentItemData.parent;
    }

    const parentData = parentItemData ? this._findItemInTree(this._data, parentItemData.name) : this._data;
    if (!parentData || !parentData.children) return;

    const siblings = parentData.children;
    const currentIdx = siblings.findIndex(s => s.name === currentItem.name);

    if (currentIdx === -1) return;

    const newIdx = direction === 'up' ? currentIdx - 1 : currentIdx + 1;
    if (newIdx < 0 || newIdx >= siblings.length) return;

    const [item] = siblings.splice(currentIdx, 1);
    siblings.splice(newIdx, 0, item);

    this._refreshTree(true);

    const reorderedItem = this._items.find(item => item.name === currentItem.name);
    if (reorderedItem) {
      this._selectItem(reorderedItem);
    }
  }

  _onDragStart(e, itemData) {
    this._draggedItem = itemData;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', itemData.name);
    
    if (itemData.isFolder && itemData.element.classList.contains('expanded')) {
      this._toggleFolder(itemData);
    }
    
    setTimeout(() => {
      itemData.element.style.opacity = '0.5';
    }, 0);
  }

  _onDragEnd(e) {
    if (this._draggedItem) {
      this._draggedItem.element.style.opacity = '';
    }
    
    this._cancelExpand();
    this._removeDropIndicator();
    
    if (this._currentDropTarget) {
      this._currentDropTarget = null;
    }
    
    this._draggedItem = null;
    this._currentDropPosition = null;
  }

  _onDragOver(e, targetItemData) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    
    if (!this._draggedItem || targetItemData.name === this._draggedItem.name) return;
    
    if (targetItemData.isFolder && this._isDescendantInTree(this._draggedItem.name, targetItemData.name)) return;
    
    const position = this._getDropPosition(targetItemData, e.clientY);
    this._currentDropPosition = position;
    this._currentDropTarget = targetItemData;
    
    this._createDropIndicator();
    this._positionDropIndicator(targetItemData.element, position);
  }

  _onDragEnter(e, targetItemData) {
    e.preventDefault();
    if (!this._draggedItem || !targetItemData.isFolder) return;
    if (targetItemData.element.classList.contains('collapsed')) {
      this._scheduleExpand(targetItemData);
    }
  }

  _onDragLeave(e, targetItemData) {
    if (!this._currentDropTarget) return;
    
    const related = e.relatedTarget;
    if (related && targetItemData.element.contains(related)) return;
    
    this._cancelExpand();
  }

  _onDrop(e, targetItemData) {
    e.preventDefault();
    
    if (!this._draggedItem || !this._currentDropTarget || !this._currentDropPosition) {
      this._onDragEnd(e);
      return;
    }
    
    const position = this._currentDropPosition;
    const positionData = this._currentDropTarget;
    
    this._cancelExpand();
    this._removeDropIndicator();
    
    positionData.element.classList.remove('drop-target');
    
    let insertBeforeItem = null;
    let targetFolderData = null;
    
    if (position === 'inside') {
      insertBeforeItem = null;
      targetFolderData = this._findItemInTree(this._data, positionData.name);
    } else {
      const posItemInfo = this._findItemAndParentInTree(this._data, positionData.name);
      if (!posItemInfo) {
        this._onDragEnd(e);
        return;
      }
      
      const parentOfPos = posItemInfo.parent;
      
      if (position === 'before') {
        insertBeforeItem = this._findItemInTree(this._data, positionData.name);
      } else {
        const siblings = parentOfPos ? parentOfPos.children : this._data.children;
        const posIndex = siblings.findIndex(c => c.name === positionData.name);
        insertBeforeItem = posIndex < siblings.length - 1 ? siblings[posIndex + 1] : null;
      }
      
      targetFolderData = parentOfPos || this._data;
    }
    
    if (!targetFolderData) {
      this._onDragEnd(e);
      return;
    }
    
    const moved = this._moveItem(this._draggedItem, targetFolderData, insertBeforeItem);
    
    if (moved) {
      this._refreshTree(true);
      
      const movedItemData = this._items.find(item => item.name === this._draggedItem.name);
      if (movedItemData) {
        this._selectItem(movedItemData);
      }
      
      if (targetFolderData && targetFolderData.name !== this._data.name) {
        const targetFolderItemData = this._items.find(item => item.name === targetFolderData.name);
        if (targetFolderItemData && targetFolderItemData.isFolder) {
          this._toggleFolder(targetFolderItemData);
          this._toggleFolder(targetFolderItemData);
        }
      }
    }
    
    this._onDragEnd(e);
  }

  _initResize() {
    this._positionResizer();

    window.addEventListener('resize', () => this._positionResizer());

    this._resizer.addEventListener('mousedown', (e) => {
      this._isResizing = true;
      this._startX = e.clientX;
      this._startWidth = this.container.offsetWidth;
      this._resizer.classList.add('resizing');
      document.body.style.userSelect = 'none';
      document.body.style.cursor = 'col-resize';
    });

    window.addEventListener('mousemove', (e) => {
      if (!this._isResizing) return;

      const diff = e.clientX - this._startX;
      let newWidth = this._startWidth + diff;

      if (newWidth < this._MIN_WIDTH) newWidth = this._MIN_WIDTH;
      if (newWidth > this._MAX_WIDTH) newWidth = this._MAX_WIDTH;

      this.container.style.width = newWidth + 'px';
      this._positionResizer();
    });

    window.addEventListener('mouseup', () => {
      if (this._isResizing) {
        this._isResizing = false;
        this._resizer.classList.remove('resizing');
        document.body.style.userSelect = '';
        document.body.style.cursor = '';
      }
    });
  }

  _positionResizer() {
    if (!this._resizer) return;
    this._resizer.style.left = this.container.offsetLeft + this.container.offsetWidth + 'px';
  }

  _emit(eventName, ...args) {
    if (this._listeners[eventName]) {
      this._listeners[eventName].forEach(callback => callback(...args));
    }
  }

  // ==================== API PÚBLICA ====================

  setData(data) {
    // 1. Guardar datos
    this._data = JSON.parse(JSON.stringify(data));
    
    // 2. Determinar item inicial (buscar en datos crudos, no en items renderizados)
    let initialName = null;
    if (this.options.initialSelection) {
      const found = this._findItemInTree(this._data, this.options.initialSelection);
      if (found) {
        initialName = this.options.initialSelection;
      }
    }
    
    // 3. Renderizar y aplicar selección inicial
    this._refreshTree(false, initialName);

    return this;
  }

  getData() {
    return JSON.parse(JSON.stringify(this._data));
  }

  getSelected() {
    if (this._selectedIndex === -1) return null;
    const item = this._items[this._selectedIndex];
    return {
      name: item.name,
      id: item.id,
      isFolder: item.isFolder,
      children: item.children,
      depth: item.depth,
      parent: item.parent
    };
  }

  setSelected(name) {
    const item = this._findItemDataByName(name);
    if (item) {
      this._selectItem(item);
    }
    return this;
  }

  getItemById(id) {
    const item = this._items.find(item => item.id === id);
    if (!item) return null;
    return {
      name: item.name,
      id: item.id,
      isFolder: item.isFolder,
      children: item.children,
      depth: item.depth,
      parent: item.parent
    };
  }

  getItemId(name) {
    const item = this._findItemDataByName(name);
    return item ? item.id : null;
  }

  findItem(identifier) {
    let item = this._items.find(i => i.id === identifier);
    if (!item) {
      item = this._findItemDataByName(identifier);
    }
    if (!item) return null;
    return {
      name: item.name,
      id: item.id,
      isFolder: item.isFolder,
      children: item.children,
      depth: item.depth,
      parent: item.parent
    };
  }

  updateItemName(identifier, newName) {
    const item = this.findItem(identifier);
    if (!item) return false;

    const parent = item.parent === null ? this._data : item.parent;
    if (!this._validateName(newName, parent, item.name)) {
      return false;
    }

    const treeItem = this._findItemInTree(this._data, item.name);
    if (treeItem) {
      treeItem.name = newName;
      this._refreshTree(true);
      return true;
    }
    return false;
  }

  updateItemId(identifier, newId) {
    const item = this.findItem(identifier);
    if (!item) return false;

    const treeItem = this._findItemInTree(this._data, item.name);
    if (treeItem) {
      treeItem.id = newId;
      this._refreshTree(true);
      return true;
    }
    return false;
  }

  updateItem(identifier, updates) {
    const item = this.findItem(identifier);
    if (!item) return false;

    const parent = item.parent === null ? this._data : item.parent;
    const newName = updates.name || item.name;

    if (updates.name && !this._validateName(newName, parent, item.name)) {
      return false;
    }

    const treeItem = this._findItemInTree(this._data, item.name);
    if (!treeItem) return false;

    if (updates.name) {
      treeItem.name = updates.name;
    }
    if (updates.id !== undefined) {
      treeItem.id = updates.id;
    }

    this._refreshTree(true);
    return true;
  }

  createItem(type, name, parentName) {
    let parentData;
    
    if (parentName) {
      const parentItemData = this._findItemDataByName(parentName);
      if (parentItemData && parentItemData.isFolder) {
        parentData = parentItemData;
      } else {
        parentData = this._getParentFolder();
      }
    } else {
      parentData = this._getParentFolder();
    }
    
    if (!parentData) return false;
    
    if (!this._validateName(name, parentData)) {
      return false;
    }
    
    const newItem = type === 'folder'
      ? { name, type: 'folder', children: [] }
      : { name, type: 'file' };

    if (!parentData.children) {
      parentData.children = [];
    }
    parentData.children.push(newItem);

    this._refreshTree(true);

    const newItemData = this._items.find(item => item.name === name);
    if (newItemData) {
      this._selectedIndex = this._items.indexOf(newItemData);
      newItemData.element.classList.add('selected');
    }

    this._emit('create', newItem);
    return true;
  }

  deleteItem(name) {
    const itemData = this._findItemDataByName(name);
    if (!itemData) return this;

    const parent = itemData.parent;
    const parentData = parent === null ? this._data : parent;

    if (!parentData.children) return this;

    const index = parentData.children.findIndex(child => child.name === name);
    if (index === -1) return this;

    const confirmDelete = confirm(`¿Eliminar '${name}'? Se eliminará todo su contenido.`);
    if (!confirmDelete) return this;

    parentData.children.splice(index, 1);

    this._refreshTree(true);

    if (parentData === this._data) {
      this._selectedIndex = -1;
    }

    this._emit('delete', itemData);
    return this;
  }

  rename(oldName, newName) {
    const itemData = this._findItemDataByName(oldName);
    if (!itemData) return this;

    const parent = itemData.parent === null ? this._data : itemData.parent;
    
    if (!this._validateName(newName, parent, oldName)) {
      return this;
    }

    const childIndex = parent.children.findIndex(child => child.name === oldName);
    if (childIndex !== -1) {
      parent.children[childIndex].name = newName;
      this._refreshTree(true);
      
      const renamedItem = this._findItemDataByName(newName);
      if (renamedItem) {
        this._selectItem(renamedItem);
      }
      
      this._emit('rename', { name: oldName }, { name: newName });
    }
    
    return this;
  }

  expand(name) {
    const itemData = this._findItemDataByName(name);
    if (itemData && itemData.isFolder && itemData.element.classList.contains('collapsed')) {
      this._toggleFolder(itemData);
    }
    return this;
  }

  collapse(name) {
    const itemData = this._findItemDataByName(name);
    if (itemData && itemData.isFolder && itemData.element.classList.contains('expanded')) {
      this._toggleFolder(itemData);
    }
    return this;
  }

  refresh() {
    this._refreshTree();
    return this;
  }

  startCreate(type) {
    const parent = this._getParentFolder();
    if (parent) {
      this._showInlineInput(parent, type);
    }
    return this;
  }

  onSelect(callback) {
    this._listeners.select.push(callback);
    return this;
  }

  onCreate(callback) {
    this._listeners.create.push(callback);
    return this;
  }

  onDelete(callback) {
    this._listeners.delete.push(callback);
    return this;
  }

  onRename(callback) {
    this._listeners.rename.push(callback);
    return this;
  }

  // Propiedades públicas
  get items() {
    return this._items;
  }

  get containerElement() {
    return this.container;
  }
}