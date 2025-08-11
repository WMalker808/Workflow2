// Content Management System
class ContentManager {
    constructor() {
        this.contents = [];
        this.nextId = 1;
        this.selectedStatuses = ['commissioned', 'writers', 'desk', 'subs', 'revise', 'scheduled', 'published'];
        this.columnOrders = {
            'commissioned': [],
            'writers': [],
            'desk': [],
            'subs': [],
            'revise': [],
            'scheduled': [],
            'published': []
        };
        this.hiddenColumns = new Set();
        this.dragState = {
            draggedElement: null,
            draggedId: null,
            originalColumn: null,
            lastDropZone: null,
            debounceTimer: null
        };
        this.init();
    }

    init() {
        console.log('🏁 INITIALIZING ContentManager...');
        this.setupEventListeners();
        console.log('🏁 Event listeners set up');
        this.loadSampleData();
        console.log('🏁 Sample data loaded');
        this.generateHistoricalData();
        console.log('🏁 Historical data generated');
        this.render();
        console.log('🏁 Initial render complete');
        this.setupDragAndDrop();
        console.log('🏁 Drag and drop set up');
        this.currentView = 'workflow';
        console.log('🏁 INITIALIZATION COMPLETE');
    }

    setupEventListeners() {
        // Modal controls
        const addContentBtn = document.getElementById('addContentBtn');
        const modal = document.getElementById('addContentModal');
        const closeButtons = document.querySelectorAll('.close');
        const cancelBtn = document.getElementById('cancelBtn');
        const contentForm = document.getElementById('contentForm');
        const contentFormat = document.getElementById('contentFormat');

        addContentBtn.addEventListener('click', () => this.openModal());
        closeButtons.forEach(btn => btn.addEventListener('click', () => this.closeModal()));
        cancelBtn.addEventListener('click', () => this.closeModal());
        contentForm.addEventListener('submit', (e) => this.handleFormSubmit(e));
        contentFormat.addEventListener('change', () => this.toggleFormatFields());

        // Edit form event listeners
        const editForm = document.getElementById('editForm');
        const editCancelBtn = document.getElementById('editCancelBtn');
        const editContentFormat = document.getElementById('editContentFormat');
        
        editForm.addEventListener('submit', (e) => this.handleEditFormSubmit(e));
        editCancelBtn.addEventListener('click', () => this.closeModal());
        editContentFormat.addEventListener('change', () => this.toggleEditFormatFields());

        // View navigation
        document.getElementById('workflowViewBtn').addEventListener('click', () => this.switchView('workflow'));
        document.getElementById('analyticsViewBtn').addEventListener('click', () => this.switchView('analytics'));

        // Filters and search
        document.getElementById('formatFilter').addEventListener('change', () => this.applyFilters());
        document.getElementById('departmentFilter').addEventListener('change', () => this.applyFilters());
        document.getElementById('assigneeFilter').addEventListener('change', () => this.applyFilters());
        document.getElementById('searchInput').addEventListener('input', () => this.applyFilters());

        // Analytics controls
        document.getElementById('analyticsTimeRange').addEventListener('change', () => this.updateAnalytics());
        document.getElementById('analyticsDepartment').addEventListener('change', () => this.updateAnalytics());
        document.getElementById('analyticsFormat').addEventListener('change', () => this.updateAnalytics());
        document.getElementById('analyticsAssignee').addEventListener('change', () => this.updateAnalytics());
        document.getElementById('analyticsPriority').addEventListener('change', () => this.updateAnalytics());
        document.getElementById('analyticsLegalled').addEventListener('change', () => this.updateAnalytics());

        // Status card filtering in analytics
        document.addEventListener('click', (e) => {
            if (e.target.closest('.status-card')) {
                this.toggleStatusFilter(e.target.closest('.status-card'));
            }
        });

        // Column visibility controls
        const columnVisibilityBtn = document.getElementById('columnVisibilityBtn');
        const columnVisibilityPanel = document.getElementById('columnVisibilityPanel');
        const showAllColumnsBtn = document.getElementById('showAllColumnsBtn');

        columnVisibilityBtn.addEventListener('click', () => this.toggleColumnVisibilityPanel());
        showAllColumnsBtn.addEventListener('click', () => this.showAllColumns());

        // Column visibility checkboxes
        document.querySelectorAll('.column-visibility-control input[type="checkbox"]').forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                const status = e.target.closest('.column-visibility-control').dataset.column;
                if (e.target.checked) {
                    this.showColumn(status);
                } else {
                    this.hideColumn(status);
                }
            });
        });

        // Close column visibility panel when clicking outside
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.column-controls') && columnVisibilityPanel.classList.contains('active')) {
                this.hideColumnVisibilityPanel();
            }
        });

        // Close modal when clicking outside
        window.addEventListener('click', (e) => {
            if (e.target === modal) {
                this.closeModal();
            }
        });
    }

    openModal() {
        document.getElementById('addContentModal').style.display = 'block';
        this.resetForm();
    }

    closeModal() {
        document.getElementById('addContentModal').style.display = 'none';
        document.getElementById('editContentModal').style.display = 'none';
    }

    resetForm() {
        document.getElementById('contentForm').reset();
        document.querySelectorAll('.format-fields').forEach(field => {
            field.classList.remove('active');
        });
    }

    toggleFormatFields() {
        const format = document.getElementById('contentFormat').value;
        document.querySelectorAll('.format-fields').forEach(field => {
            field.classList.remove('active');
        });
        
        if (format) {
            let fieldId;
            switch (format) {
                case 'article':
                    fieldId = 'articleFields';
                    break;
                case 'video':
                    fieldId = 'videoFields';
                    break;
                case 'podcast':
                    fieldId = 'podcastFields';
                    break;
                case 'newsletter':
                    fieldId = 'newsletterFields';
                    break;
                case 'image-gallery':
                    fieldId = 'galleryFields';
                    break;
            }
            
            if (fieldId) {
                const targetField = document.getElementById(fieldId);
                if (targetField) {
                    targetField.classList.add('active');
                }
            }
        }
    }

    handleFormSubmit(e) {
        e.preventDefault();
        const formData = new FormData(e.target);
        const content = this.createContentFromForm(formData);
        this.addContent(content);
        this.closeModal();
        this.render();
    }

    handleEditFormSubmit(e) {
        e.preventDefault();
        
        try {
            const contentId = parseInt(document.getElementById('editContentId').value);
            const updatedContent = this.createContentFromEditForm();
            
            // Validate required fields
            const validationResult = this.validateEditForm(updatedContent);
            if (!validationResult.isValid) {
                this.showNotification(validationResult.message, 'error');
                return;
            }
            
            // Update the content
            this.updateContent(contentId, updatedContent);
            this.closeModal();
            
            // Show success message
            this.showNotification('Content updated successfully!', 'success');
            
        } catch (error) {
            console.error('Error updating content:', error);
            this.showNotification('Error updating content. Please try again.', 'error');
        }
    }

    createContentFromEditForm() {
        const format = document.getElementById('editContentFormat').value;
        const content = {
            title: document.getElementById('editContentTitle').value,
            format: format,
            status: document.getElementById('editContentStatus').value,
            assignee: document.getElementById('editContentAssignee').value,
            deadline: document.getElementById('editContentDeadline').value,
            priority: document.getElementById('editContentPriority').value,
            brief: document.getElementById('editContentBrief').value,
            department: document.getElementById('editContentDepartment').value,
            legalled: document.getElementById('editContentLegalled').value
        };

        // Add format-specific fields
        switch (format) {
            case 'article':
                content.wordCount = document.getElementById('editWordCount').value;
                content.category = document.getElementById('editArticleCategory').value;
                break;
            case 'video':
                content.duration = document.getElementById('editVideoDuration').value;
                content.talent = document.getElementById('editVideoTalent').value;
                break;
            case 'podcast':
                content.duration = document.getElementById('editPodcastDuration').value;
                content.guest = document.getElementById('editPodcastGuest').value;
                break;
            case 'newsletter':
                content.template = document.getElementById('editNewsletterTemplate').value;
                content.subscribers = document.getElementById('editNewsletterSubscribers').value;
                break;
            case 'image-gallery':
                content.imageCount = document.getElementById('editGalleryImageCount').value;
                content.theme = document.getElementById('editGalleryTheme').value;
                break;
        }

        return content;
    }

    validateEditForm(content) {
        // Check required fields
        const requiredFields = [
            { field: 'title', name: 'Title' },
            { field: 'format', name: 'Format' },
            { field: 'assignee', name: 'Assignee' },
            { field: 'department', name: 'Department' },
            { field: 'status', name: 'Status' }
        ];

        for (const { field, name } of requiredFields) {
            if (!content[field] || content[field].trim() === '') {
                return {
                    isValid: false,
                    message: `${name} is required.`
                };
            }
        }

        // Validate title length
        if (content.title.length > 200) {
            return {
                isValid: false,
                message: 'Title must be 200 characters or less.'
            };
        }

        // Validate numeric fields if present
        if (content.wordCount && content.wordCount !== '') {
            const wordCount = parseInt(content.wordCount);
            if (isNaN(wordCount) || wordCount <= 0 || wordCount > 50000) {
                return {
                    isValid: false,
                    message: 'Word count must be a positive number up to 50,000.'
                };
            }
        }

        if (content.duration && content.duration !== '') {
            const duration = parseInt(content.duration);
            if (isNaN(duration) || duration <= 0 || duration > 1440) {
                return {
                    isValid: false,
                    message: 'Duration must be a positive number up to 1,440 minutes (24 hours).'
                };
            }
        }

        if (content.imageCount && content.imageCount !== '') {
            const imageCount = parseInt(content.imageCount);
            if (isNaN(imageCount) || imageCount <= 0 || imageCount > 1000) {
                return {
                    isValid: false,
                    message: 'Image count must be a positive number up to 1,000.'
                };
            }
        }

        // Validate deadline if provided
        if (content.deadline && content.deadline !== '') {
            const deadlineDate = new Date(content.deadline);
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);
            
            if (deadlineDate < yesterday) {
                return {
                    isValid: false,
                    message: 'Deadline cannot be in the past.'
                };
            }
        }

        return {
            isValid: true,
            message: 'Validation passed.'
        };
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        
        // Style the notification
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'success' ? '#27ae60' : type === 'error' ? '#e74c3c' : '#3498db'};
            color: white;
            padding: 1rem 2rem;
            border-radius: 4px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 1000;
            font-weight: 500;
            opacity: 0;
            transform: translateX(100%);
            transition: all 0.3s ease;
        `;
        
        document.body.appendChild(notification);
        
        // Animate in
        setTimeout(() => {
            notification.style.opacity = '1';
            notification.style.transform = 'translateX(0)';
        }, 10);
        
        // Animate out and remove
        setTimeout(() => {
            notification.style.opacity = '0';
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }

    createContentFromForm(formData) {
        const format = document.getElementById('contentFormat').value;
        const content = {
            id: this.nextId++,
            title: document.getElementById('contentTitle').value,
            format: format,
            assignee: document.getElementById('contentAssignee').value,
            deadline: document.getElementById('contentDeadline').value,
            priority: document.getElementById('contentPriority').value,
            brief: document.getElementById('contentBrief').value,
            department: document.getElementById('contentDepartment').value,
            legalled: document.getElementById('contentLegalled').value,
            status: 'commissioned',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        // Add format-specific fields
        switch (format) {
            case 'article':
                content.wordCount = document.getElementById('wordCount').value;
                content.category = document.getElementById('articleCategory').value;
                break;
            case 'video':
                content.duration = document.getElementById('videoDuration').value;
                content.talent = document.getElementById('videoTalent').value;
                break;
            case 'podcast':
                content.duration = document.getElementById('podcastDuration').value;
                content.guest = document.getElementById('podcastGuest').value;
                break;
            case 'newsletter':
                content.template = document.getElementById('newsletterTemplate').value;
                content.subscribers = document.getElementById('newsletterSubscribers').value;
                break;
            case 'image-gallery':
                content.imageCount = document.getElementById('galleryImageCount').value;
                content.theme = document.getElementById('galleryTheme').value;
                break;
        }

        return content;
    }

    addContent(content) {
        this.contents.push(content);
        // Add to end of column order
        if (!this.columnOrders[content.status].includes(content.id)) {
            this.columnOrders[content.status].push(content.id);
        }
        this.updateAssigneeFilter();
    }

    updateContent(id, updates) {
        const contentIndex = this.contents.findIndex(c => c.id === id);
        if (contentIndex !== -1) {
            const oldStatus = this.contents[contentIndex].status;
            const newStatus = updates.status || oldStatus;
            
            this.contents[contentIndex] = { 
                ...this.contents[contentIndex], 
                ...updates,
                updatedAt: new Date().toISOString()
            };
            
            // Handle status change - move to new column
            if (oldStatus !== newStatus) {
                this.moveContentInOrdering(id, oldStatus, newStatus);
            }
            
            this.render();
        }
    }

    deleteContent(id) {
        // Remove from column orders
        Object.keys(this.columnOrders).forEach(status => {
            this.columnOrders[status] = this.columnOrders[status].filter(contentId => contentId !== id);
        });
        this.contents = this.contents.filter(c => c.id !== id);
        this.render();
    }

    moveContent(id, newStatus) {
        this.updateContent(id, { status: newStatus });
    }

    moveContentInOrdering(id, oldStatus, newStatus) {
        // Remove from old column
        if (this.columnOrders[oldStatus]) {
            this.columnOrders[oldStatus] = this.columnOrders[oldStatus].filter(contentId => contentId !== id);
        }
        
        // Add to end of new column
        if (this.columnOrders[newStatus] && !this.columnOrders[newStatus].includes(id)) {
            this.columnOrders[newStatus].push(id);
        }
    }

    reorderContentInColumn(status, draggedId, targetId, position) {
        const columnOrder = this.columnOrders[status];
        const draggedIndex = columnOrder.indexOf(draggedId);
        const targetIndex = columnOrder.indexOf(targetId);
        
        if (draggedIndex === -1 || targetIndex === -1) return;
        
        // Remove dragged item
        columnOrder.splice(draggedIndex, 1);
        
        // Calculate new position
        let newIndex;
        if (position === 'before') {
            newIndex = targetIndex > draggedIndex ? targetIndex - 1 : targetIndex;
        } else {
            newIndex = targetIndex >= draggedIndex ? targetIndex + 1 : targetIndex + 1;
        }
        
        // Insert at new position
        columnOrder.splice(newIndex, 0, draggedId);
        
        this.render();
    }

    reorderContentAtPosition(columnId, draggedId, position) {
        console.log('🔄 REORDERING:', { columnId, draggedId, position });
        
        const columnOrder = this.columnOrders[columnId];
        console.log('🔄 Column order before:', [...columnOrder]);
        
        // Remove dragged item from its current position
        const currentIndex = columnOrder.indexOf(draggedId);
        console.log('🔄 Current index of dragged item:', currentIndex);
        
        if (currentIndex !== -1) {
            columnOrder.splice(currentIndex, 1);
            console.log('🔄 After removal:', [...columnOrder]);
        }
        
        // Insert at new position
        // Position 0 means top of column, position 1 means after first card, etc.
        const insertIndex = Math.min(position, columnOrder.length);
        console.log('🔄 Inserting at index:', insertIndex);
        
        columnOrder.splice(insertIndex, 0, draggedId);
        console.log('🔄 Column order after:', [...columnOrder]);
        
        // Re-render to show the new order
        this.render();
    }

    updateAssigneeFilter() {
        const assigneeFilter = document.getElementById('assigneeFilter');
        const analyticsAssigneeFilter = document.getElementById('analyticsAssignee');
        const assignees = [...new Set(this.contents.map(c => c.assignee))];
        
        // Clear existing options except "All Assignees"
        while (assigneeFilter.children.length > 1) {
            assigneeFilter.removeChild(assigneeFilter.lastChild);
        }
        while (analyticsAssigneeFilter.children.length > 1) {
            analyticsAssigneeFilter.removeChild(analyticsAssigneeFilter.lastChild);
        }
        
        assignees.forEach(assignee => {
            if (assignee) {
                // Main workflow filter
                const option = document.createElement('option');
                option.value = assignee;
                option.textContent = assignee;
                assigneeFilter.appendChild(option);

                // Analytics filter
                const analyticsOption = document.createElement('option');
                analyticsOption.value = assignee;
                analyticsOption.textContent = assignee;
                analyticsAssigneeFilter.appendChild(analyticsOption);
            }
        });
    }

    render() {
        console.log('🎨 RENDER started');
        const statuses = ['commissioned', 'writers', 'desk', 'subs', 'revise', 'scheduled', 'published'];
        
        statuses.forEach(status => {
            const column = document.getElementById(status);
            const filteredContents = this.getFilteredContents().filter(c => c.status === status);
            
            // Sort contents based on column order
            const orderedContents = this.getSortedContentsForColumn(status, filteredContents);
            
            // Update count
            const countElement = column.parentElement.querySelector('.count');
            countElement.textContent = orderedContents.length;
            
            // Render content cards
            column.innerHTML = orderedContents.length === 0 
                ? '<div class="empty-column">No items</div>'
                : orderedContents.map(content => this.renderContentCard(content)).join('');
                
            console.log(`🎨 Rendered ${orderedContents.length} cards in ${status} column`);
        });
        
        console.log('🎨 About to re-setup drag listeners...');
        // Re-setup drag listeners after rendering with a small delay
        setTimeout(() => {
            console.log('🎨 Setting up drag listeners now...');
            this.setupCardDragListeners();
        }, 10);
        console.log('🎨 RENDER complete');
    }

    getSortedContentsForColumn(status, contents) {
        const columnOrder = this.columnOrders[status] || [];
        const orderedContents = [];
        const unorderedContents = [];
        
        // First, add items that are in the order array
        columnOrder.forEach(id => {
            const content = contents.find(c => c.id === id);
            if (content) {
                orderedContents.push(content);
            }
        });
        
        // Then add any items that aren't in the order array (new items)
        contents.forEach(content => {
            if (!columnOrder.includes(content.id)) {
                unorderedContents.push(content);
                // Add to column order for future renders
                this.columnOrders[status].push(content.id);
            }
        });
        
        return [...orderedContents, ...unorderedContents];
    }

    renderContentCard(content) {
        const deadlineClass = this.getDeadlineClass(content.deadline);
        const formatClass = `format-${content.format}`;
        
        return `
            <div class="content-card" draggable="true" data-id="${content.id}">
                <div class="card-priority priority-${content.priority}"></div>
                <div class="card-header">
                    <div class="card-title">${content.title}</div>
                    <div class="card-format ${formatClass}">${content.format.replace('-', ' ')}</div>
                </div>
                <div class="card-meta">
                    <div class="card-assignee">Assigned to: ${content.assignee}</div>
                    <div class="card-department">Department: ${content.department}</div>
                    <div class="card-legalled legalled-${content.legalled.replace('/', '-')}">Legalled: ${content.legalled.toUpperCase()}</div>
                    ${content.deadline ? `<div class="card-deadline ${deadlineClass}">Due: ${this.formatDate(content.deadline)}</div>` : ''}
                </div>
                ${content.brief ? `<div class="card-brief">${content.brief}</div>` : ''}
                <div class="card-actions">
                    <button class="card-action" onclick="contentManager.editContent(${content.id})">Edit</button>
                    <button class="card-action" onclick="contentManager.deleteContent(${content.id})">Delete</button>
                </div>
            </div>
        `;
    }

    getDeadlineClass(deadline) {
        if (!deadline) return '';
        
        const today = new Date();
        const deadlineDate = new Date(deadline);
        const diffTime = deadlineDate - today;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays < 0) return 'deadline-overdue';
        if (diffDays <= 2) return 'deadline-warning';
        return '';
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString();
    }

    editContent(id) {
        const content = this.contents.find(c => c.id === id);
        if (!content) return;

        // Open edit modal
        document.getElementById('editContentModal').style.display = 'block';
        
        // Populate form with current data
        document.getElementById('editContentId').value = content.id;
        document.getElementById('editContentTitle').value = content.title || '';
        document.getElementById('editContentFormat').value = content.format || '';
        document.getElementById('editContentStatus').value = content.status || '';
        document.getElementById('editContentAssignee').value = content.assignee || '';
        document.getElementById('editContentDepartment').value = content.department || '';
        document.getElementById('editContentDeadline').value = content.deadline || '';
        document.getElementById('editContentPriority').value = content.priority || '';
        document.getElementById('editContentLegalled').value = content.legalled || '';
        document.getElementById('editContentBrief').value = content.brief || '';
        
        // Populate format-specific fields
        this.populateEditFormatFields(content);
        
        // Show appropriate format fields
        this.toggleEditFormatFields();
        
        // Update metadata display
        document.getElementById('editCreatedAt').textContent = this.formatDateTime(content.createdAt);
        document.getElementById('editUpdatedAt').textContent = this.formatDateTime(content.updatedAt);
    }

    populateEditFormatFields(content) {
        // Clear all format-specific fields first
        document.getElementById('editWordCount').value = '';
        document.getElementById('editArticleCategory').value = '';
        document.getElementById('editVideoDuration').value = '';
        document.getElementById('editVideoTalent').value = '';
        document.getElementById('editPodcastDuration').value = '';
        document.getElementById('editPodcastGuest').value = '';
        document.getElementById('editNewsletterTemplate').value = '';
        document.getElementById('editNewsletterSubscribers').value = '';
        document.getElementById('editGalleryImageCount').value = '';
        document.getElementById('editGalleryTheme').value = '';
        
        // Populate based on content format
        switch (content.format) {
            case 'article':
                document.getElementById('editWordCount').value = content.wordCount || '';
                document.getElementById('editArticleCategory').value = content.category || '';
                break;
            case 'video':
                document.getElementById('editVideoDuration').value = content.duration || '';
                document.getElementById('editVideoTalent').value = content.talent || '';
                break;
            case 'podcast':
                document.getElementById('editPodcastDuration').value = content.duration || '';
                document.getElementById('editPodcastGuest').value = content.guest || '';
                break;
            case 'newsletter':
                document.getElementById('editNewsletterTemplate').value = content.template || '';
                document.getElementById('editNewsletterSubscribers').value = content.subscribers || '';
                break;
            case 'image-gallery':
                document.getElementById('editGalleryImageCount').value = content.imageCount || '';
                document.getElementById('editGalleryTheme').value = content.theme || '';
                break;
        }
    }

    toggleEditFormatFields() {
        const format = document.getElementById('editContentFormat').value;
        document.querySelectorAll('#editContentModal .format-fields').forEach(field => {
            field.classList.remove('active');
        });
        
        if (format) {
            let fieldId;
            switch (format) {
                case 'article':
                    fieldId = 'editArticleFields';
                    break;
                case 'video':
                    fieldId = 'editVideoFields';
                    break;
                case 'podcast':
                    fieldId = 'editPodcastFields';
                    break;
                case 'newsletter':
                    fieldId = 'editNewsletterFields';
                    break;
                case 'image-gallery':
                    fieldId = 'editGalleryFields';
                    break;
            }
            
            if (fieldId) {
                const targetField = document.getElementById(fieldId);
                if (targetField) {
                    targetField.classList.add('active');
                }
            }
        }
    }

    formatDateTime(dateString) {
        if (!dateString) return '-';
        const date = new Date(dateString);
        return date.toLocaleString();
    }

    setupDragAndDrop() {
        console.log('🔧 SETUP DRAG AND DROP called');
        
        // Add drag event listeners to existing cards
        this.setupCardDragListeners();
        
        // Add basic column drop handlers for cross-column moves
        document.querySelectorAll('.column-content').forEach(column => {
            column.addEventListener('dragover', this.handleBasicDragOver.bind(this));
            column.addEventListener('drop', this.handleBasicDrop.bind(this));
            console.log('🔧 Added drop handlers to column:', column.id);
        });
        
        console.log('🔧 DRAG AND DROP SETUP COMPLETE');
    }

    setupCardDragListeners() {
        console.log('🔧 Setting up card drag listeners...');
        
        // Remove existing listeners first
        document.querySelectorAll('.content-card').forEach(card => {
            card.removeEventListener('dragstart', this.handleDragStart);
            card.removeEventListener('dragend', this.handleDragEnd);
        });
        
        // Add new listeners to cards
        const cards = document.querySelectorAll('.content-card');
        console.log('🔧 Found', cards.length, 'cards to set up');
        
        cards.forEach((card, index) => {
            console.log(`🔧 Setting up card ${index}: ID ${card.dataset.id}`);
            
            // Add mouse event listener to test basic interaction
            card.addEventListener('mousedown', () => {
                console.log('🖱️ MOUSE DOWN on card:', card.dataset.id);
            });
            
            // Add drag listeners
            card.addEventListener('dragstart', this.handleDragStart.bind(this));
            card.addEventListener('dragend', this.handleDragEnd.bind(this));
            
            // Test if the card is actually draggable
            console.log(`🔧 Card ${index} draggable attribute:`, card.draggable);
            console.log(`🔧 Card ${index} getAttribute('draggable'):`, card.getAttribute('draggable'));
        });
    }

    handleDragStart(e) {
        console.log('🚀🚀🚀 DRAG START FIRED!!! 🚀🚀🚀');
        console.log('🚀 DRAG START - ID:', e.target.dataset.id);
        
        // Store basic drag info
        this.dragState.draggedElement = e.target;
        this.dragState.draggedId = parseInt(e.target.dataset.id);
        this.dragState.originalColumn = e.target.closest('.column-content').id;
        
        console.log('🚀 DRAG STATE set to:', this.dragState);
        
        // Set drag data
        e.dataTransfer.setData('text/plain', e.target.dataset.id);
        e.dataTransfer.effectAllowed = 'move';
        e.target.classList.add('dragging');
        
        // Create drop zones for vertical reordering
        setTimeout(() => {
            console.log('🚀 Creating drop zones for vertical dragging...');
            this.createSimpleDropZones();
        }, 50);
        
        console.log('🚀 Drag start setup complete');
    }

    handleDragEnd(e) {
        console.log('🏁 DRAG END');
        e.target.classList.remove('dragging');
        
        // Clean up all drag indicators and drop zones
        this.cleanupDragIndicators();
        this.removeSimpleDropZones();
        
        // Reset drag state
        this.dragState = {
            draggedElement: null,
            draggedId: null,
            originalColumn: null,
            lastDropZone: null,
            debounceTimer: null
        };
    }

    createSimpleDropZones() {
        console.log('📍 Creating simple drop zones...');
        
        // Remove any existing drop zones first
        this.removeSimpleDropZones();
        
        const columns = document.querySelectorAll('.column-content');
        
        columns.forEach(column => {
            const cards = Array.from(column.querySelectorAll('.content-card:not(.dragging)'));
            console.log(`📍 Column ${column.id} has ${cards.length} non-dragging cards`);
            
            // Add drop zone at the top of each column
            this.insertDropZone(column, null, 0);
            
            // Add drop zones after each card
            cards.forEach((card, index) => {
                this.insertDropZone(column, card, index + 1);
            });
        });
        
        const totalZones = document.querySelectorAll('.drop-zone').length;
        console.log(`📍 Created ${totalZones} drop zones total`);
    }

    insertDropZone(column, afterElement, position) {
        const dropZone = document.createElement('div');
        dropZone.className = 'drop-zone';
        dropZone.dataset.column = column.id;
        dropZone.dataset.position = position.toString();
        
        // Make drop zones bigger and more visible
        dropZone.style.cssText = `
            height: 30px;
            background: rgba(52, 152, 219, 0.2);
            border: 2px dashed #3498db;
            margin: 8px 0;
            opacity: 0.8;
            transition: all 0.2s ease;
            border-radius: 4px;
        `;
        
        // Add event listeners
        dropZone.addEventListener('dragover', this.handleDropZoneOver.bind(this));
        dropZone.addEventListener('drop', this.handleDropZoneDrop.bind(this));
        dropZone.addEventListener('dragenter', () => {
            dropZone.style.background = 'rgba(52, 152, 219, 0.5)';
            dropZone.style.height = '40px';
            dropZone.style.border = '3px dashed #2980b9';
        });
        dropZone.addEventListener('dragleave', () => {
            dropZone.style.background = 'rgba(52, 152, 219, 0.2)';
            dropZone.style.height = '30px';
            dropZone.style.border = '2px dashed #3498db';
        });
        
        // Insert the drop zone
        if (afterElement) {
            column.insertBefore(dropZone, afterElement.nextSibling);
        } else {
            column.insertBefore(dropZone, column.firstChild);
        }
        
        console.log(`📍 Inserted drop zone at position ${position} in ${column.id}`);
    }

    removeSimpleDropZones() {
        document.querySelectorAll('.drop-zone').forEach(zone => {
            zone.remove();
        });
    }

    // Legacy drop zone methods - kept for compatibility but using simpler system above

    cleanupDragIndicators() {
        document.querySelectorAll('.content-card').forEach(card => {
            card.classList.remove('drag-over-top', 'drag-over-bottom', 'drag-hover');
        });
        document.querySelectorAll('.column-content').forEach(column => {
            column.classList.remove('drag-target');
        });
        document.querySelectorAll('.drop-zone').forEach(zone => {
            zone.classList.remove('active');
        });
    }


    // Legacy drop zone event handlers - now using simpler inline handlers

    handleDropZoneOver(e) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        console.log('📍 Drop zone over:', e.currentTarget.dataset.column, 'position:', e.currentTarget.dataset.position);
    }

    handleDropZoneDrop(e) {
        console.log('🎯🎯🎯 DROP ZONE DROP!!! 🎯🎯🎯');
        e.preventDefault();
        e.stopPropagation();
        
        const draggedId = this.dragState.draggedId;
        const targetColumn = e.currentTarget.dataset.column;
        const position = parseInt(e.currentTarget.dataset.position);
        
        console.log('🎯 Dropping card ID:', draggedId, 'into column:', targetColumn, 'at position:', position);
        
        const draggedContent = this.contents.find(c => c.id === draggedId);
        if (!draggedContent) {
            console.error('🎯 Could not find dragged content with ID:', draggedId);
            return;
        }
        
        console.log('🎯 Found dragged content:', draggedContent.title);
        console.log('🎯 Current status:', draggedContent.status, '→ Target column:', targetColumn);
        
        // If moving to different column, update status first
        if (draggedContent.status !== targetColumn) {
            console.log('🎯 Cross-column move: updating status');
            this.moveContent(draggedId, targetColumn);
            setTimeout(() => {
                console.log('🎯 Now reordering at position:', position);
                this.reorderContentAtPosition(targetColumn, draggedId, position);
            }, 50);
        } else {
            console.log('🎯 Same column move: just reordering');
            this.reorderContentAtPosition(targetColumn, draggedId, position);
        }
    }


    handleBasicDragOver(e) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        console.log('🌊🌊🌊 DRAG OVER COLUMN:', e.currentTarget.id);
    }

    handleBasicDrop(e) {
        e.preventDefault();
        console.log('🎯🎯🎯 BASIC DROP FIRED!!! 🎯🎯🎯');
        console.log('🎯 Drop in column:', e.currentTarget.id);
        
        const draggedId = parseInt(e.dataTransfer.getData('text/plain'));
        const newStatus = e.currentTarget.id;
        
        console.log('🎯 Moving content', draggedId, 'to status', newStatus);
        
        if (draggedId && newStatus) {
            this.moveContent(draggedId, newStatus);
        } else {
            console.error('🎯 Missing draggedId or newStatus:', { draggedId, newStatus });
        }
    }

    applyFilters() {
        this.render();
    }

    getFilteredContents() {
        const formatFilter = document.getElementById('formatFilter').value;
        const departmentFilter = document.getElementById('departmentFilter').value;
        const assigneeFilter = document.getElementById('assigneeFilter').value;
        const searchQuery = document.getElementById('searchInput').value.toLowerCase();

        return this.contents.filter(content => {
            const matchesFormat = !formatFilter || content.format === formatFilter;
            const matchesDepartment = !departmentFilter || content.department === departmentFilter;
            const matchesAssignee = !assigneeFilter || content.assignee === assigneeFilter;
            const matchesSearch = !searchQuery || 
                content.title.toLowerCase().includes(searchQuery) ||
                content.brief.toLowerCase().includes(searchQuery) ||
                content.assignee.toLowerCase().includes(searchQuery) ||
                content.department.toLowerCase().includes(searchQuery);

            return matchesFormat && matchesDepartment && matchesAssignee && matchesSearch;
        });
    }

    loadSampleData() {
        const sampleContents = [
            // Commissioned
            {
                id: this.nextId++,
                title: "Summer Festival Photos",
                format: "image-gallery",
                assignee: "David Brown",
                deadline: "2025-08-01",
                priority: "low",
                brief: "Photo gallery from the annual summer music festival",
                department: "Features",
                status: "commissioned",
                legalled: "n/a",
                imageCount: "25",
                theme: "Music Festival",
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: this.nextId++,
                title: "Breaking News Package",
                format: "video",
                assignee: "Bob Smith",
                deadline: "2025-07-25",
                priority: "high",
                brief: "Emergency coverage of developing news story",
                department: "UK",
                status: "commissioned",
                legalled: "n",
                duration: "3",
                talent: "Sarah Chen",
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: this.nextId++,
                title: "Morning News Digest",
                format: "newsletter",
                assignee: "Carol Williams",
                deadline: "2025-08-09",
                priority: "high",
                brief: "Daily morning newsletter with top stories and analysis",
                department: "UK",
                status: "commissioned",
                legalled: "n/a",
                template: "daily-brief",
                subscribers: "all",
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: this.nextId++,
                title: "Startup Spotlight Series",
                format: "podcast",
                assignee: "Emma Davis",
                deadline: "2025-08-05",
                priority: "medium",
                brief: "Monthly feature on emerging tech startups",
                department: "US",
                status: "commissioned",
                legalled: "n/a",
                duration: "45",
                guest: "TBD",
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            
            // Writers
            {
                id: this.nextId++,
                title: "Climate Change Impact Report",
                format: "article",
                assignee: "Alice Johnson",
                deadline: "2025-07-30",
                priority: "high",
                brief: "Comprehensive analysis of climate change effects on local agriculture",
                department: "Foreign",
                status: "writers",
                legalled: "y",
                wordCount: "1200",
                category: "Environment",
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: this.nextId++,
                title: "Tech CEO Interview",
                format: "video",
                assignee: "Bob Smith",
                deadline: "2025-07-28",
                priority: "medium",
                brief: "Interview with startup founder about AI integration",
                department: "US",
                status: "writers",
                legalled: "n/a",
                duration: "15",
                talent: "Sarah Chen",
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: this.nextId++,
                title: "Travel Guide: Hidden Gems",
                format: "article",
                assignee: "Carol Williams",
                deadline: "2025-08-10",
                priority: "low",
                brief: "Discover lesser-known tourist destinations in the region",
                department: "Features",
                status: "writers",
                legalled: "n/a",
                wordCount: "900",
                category: "Travel & Leisure",
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: this.nextId++,
                title: "Food Photography Collection",
                format: "image-gallery",
                assignee: "David Brown",
                deadline: "2025-07-27",
                priority: "medium",
                brief: "Artistic shots of local restaurants and dishes",
                department: "Features",
                status: "writers",
                legalled: "n/a",
                imageCount: "15",
                theme: "Culinary Arts",
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            
            // Subs
            {
                id: this.nextId++,
                title: "Weekly News Roundup",
                format: "podcast",
                assignee: "Carol Williams",
                deadline: "2025-07-26",
                priority: "high",
                brief: "Summary of the week's top political stories",
                department: "UK",
                status: "subs",
                legalled: "n",
                duration: "30",
                guest: "Political Analyst John Doe",
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: this.nextId++,
                title: "Healthcare Reform Analysis",
                format: "article",
                assignee: "Emma Davis",
                deadline: "2025-07-29",
                priority: "high",
                brief: "Deep dive into proposed healthcare policy changes",
                department: "US",
                status: "subs",
                legalled: "y",
                wordCount: "1500",
                category: "Politics",
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: this.nextId++,
                title: "Behind the Scenes: Newsroom",
                format: "video",
                assignee: "Alice Johnson",
                deadline: "2025-08-02",
                priority: "low",
                brief: "Documentary-style look at daily operations",
                department: "Features",
                status: "subs",
                legalled: "n/a",
                duration: "8",
                talent: "Multiple Staff",
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            
            // Revise
            {
                id: this.nextId++,
                title: "Local Election Preview",
                format: "article",
                assignee: "Emma Davis",
                deadline: "2025-07-25",
                priority: "high",
                brief: "Preview of upcoming mayoral election candidates",
                department: "UK",
                status: "revise",
                legalled: "n",
                wordCount: "800",
                category: "Politics",
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: this.nextId++,
                title: "Sports Highlights Reel",
                format: "video",
                assignee: "Bob Smith",
                deadline: "2025-07-26",
                priority: "medium",
                brief: "Weekly compilation of local sports moments",
                department: "Australia",
                status: "revise",
                legalled: "n/a",
                duration: "5",
                talent: "Sports Commentator",
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: this.nextId++,
                title: "Tech Weekly Roundup",
                format: "newsletter",
                assignee: "David Brown",
                deadline: "2025-07-26",
                priority: "medium",
                brief: "Weekly technology news and trends for premium subscribers",
                department: "US",
                status: "revise",
                legalled: "n/a",
                template: "weekly-roundup",
                subscribers: "premium",
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            
            // Desk
            {
                id: this.nextId++,
                title: "Economic Forecast Discussion",
                format: "podcast",
                assignee: "Alice Johnson",
                deadline: "2025-07-31",
                priority: "medium",
                brief: "Expert panel on regional economic outlook",
                department: "Opinion",
                status: "desk",
                legalled: "y",
                duration: "40",
                guest: "Economics Professor Dr. Smith",
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: this.nextId++,
                title: "Community Event Gallery",
                format: "image-gallery",
                assignee: "Carol Williams",
                deadline: "2025-07-28",
                priority: "low",
                brief: "Photos from last weekend's charity fundraiser",
                department: "Features",
                status: "desk",
                legalled: "n/a",
                imageCount: "30",
                theme: "Community Events",
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            
            // Scheduled
            {
                id: this.nextId++,
                title: "Weekend Weather Update",
                format: "video",
                assignee: "David Brown",
                deadline: "2025-07-24",
                priority: "high",
                brief: "Extended forecast for weekend weather patterns",
                department: "UK",
                status: "scheduled",
                legalled: "n/a",
                duration: "2",
                talent: "Weather Anchor",
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: this.nextId++,
                title: "Technology Trends 2025",
                format: "article",
                assignee: "Bob Smith",
                deadline: "2025-07-26",
                priority: "medium",
                brief: "Predictions for tech developments in the coming year",
                department: "Opinion",
                status: "scheduled",
                legalled: "y",
                wordCount: "1000",
                category: "Technology",
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            
            // Published
            {
                id: this.nextId++,
                title: "Restaurant Review: Downtown Bistro",
                format: "article",
                assignee: "Alice Johnson",
                deadline: "",
                priority: "medium",
                brief: "Review of the new French bistro that opened downtown",
                department: "Features",
                status: "published",
                legalled: "n/a",
                wordCount: "600",
                category: "Food & Dining",
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: this.nextId++,
                title: "Morning Coffee Chat",
                format: "podcast",
                assignee: "Emma Davis",
                deadline: "",
                priority: "low",
                brief: "Casual discussion about local morning routines",
                department: "Features",
                status: "published",
                legalled: "n/a",
                duration: "25",
                guest: "Local Business Owner",
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: this.nextId++,
                title: "City Architecture Showcase",
                format: "image-gallery",
                assignee: "David Brown",
                deadline: "",
                priority: "low",
                brief: "Stunning architectural photography from downtown",
                department: "Features",
                status: "published",
                legalled: "n/a",
                imageCount: "20",
                theme: "Urban Architecture",
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: this.nextId++,
                title: "Breaking: Market Update",
                format: "video",
                assignee: "Carol Williams",
                deadline: "",
                priority: "high",
                brief: "Latest financial market developments and analysis",
                department: "Foreign",
                status: "published",
                legalled: "y",
                duration: "4",
                talent: "Financial Reporter",
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            }
        ];

        this.contents = sampleContents;
        
        // Initialize column orders with sample data
        this.initializeColumnOrders();
        this.updateAssigneeFilter();
    }

    initializeColumnOrders() {
        // Reset column orders
        Object.keys(this.columnOrders).forEach(status => {
            this.columnOrders[status] = [];
        });
        
        // Add content IDs to appropriate columns in order they appear
        this.contents.forEach(content => {
            if (!this.columnOrders[content.status].includes(content.id)) {
                this.columnOrders[content.status].push(content.id);
            }
        });
    }

    // View Management
    switchView(view) {
        const workflowView = document.getElementById('workflowView');
        const analyticsView = document.getElementById('analyticsView');
        const workflowBtn = document.getElementById('workflowViewBtn');
        const analyticsBtn = document.getElementById('analyticsViewBtn');
        const headerControls = document.querySelector('.header-controls');

        if (view === 'workflow') {
            workflowView.style.display = 'flex';
            analyticsView.style.display = 'none';
            workflowBtn.classList.add('active');
            analyticsBtn.classList.remove('active');
            headerControls.style.display = 'flex';
            this.currentView = 'workflow';
        } else {
            workflowView.style.display = 'none';
            analyticsView.style.display = 'block';
            workflowBtn.classList.remove('active');
            analyticsBtn.classList.add('active');
            headerControls.style.display = 'none';
            this.currentView = 'analytics';
            this.updateAnalytics();
        }
    }

    toggleStatusFilter(statusCard) {
        if (this.currentView !== 'analytics') return;

        const status = statusCard.dataset.status;
        const statusIndex = this.selectedStatuses.indexOf(status);

        if (statusIndex > -1) {
            // Remove status from selection
            this.selectedStatuses.splice(statusIndex, 1);
            statusCard.classList.add('status-filtered-out');
        } else {
            // Add status to selection
            this.selectedStatuses.push(status);
            statusCard.classList.remove('status-filtered-out');
        }

        // Update analytics with new filter
        this.updateAnalytics();
    }

    // Historical Data Generation
    generateHistoricalData() {
        this.historicalData = [];
        const now = new Date();
        const hoursBack = 672; // 28 days * 24 hours

        // Generate hourly snapshots for the last 28 days
        for (let i = hoursBack; i >= 0; i--) {
            const timestamp = new Date(now.getTime() - (i * 60 * 60 * 1000));
            const snapshot = {
                timestamp: timestamp.toISOString(),
                counts: {
                    commissioned: Math.floor(Math.random() * 8) + 1,
                    writers: Math.floor(Math.random() * 12) + 2,
                    desk: Math.floor(Math.random() * 10) + 1,
                    subs: Math.floor(Math.random() * 8) + 1,
                    revise: Math.floor(Math.random() * 5) + 1,
                    scheduled: Math.floor(Math.random() * 4) + 1,
                    published: Math.floor(Math.random() * 15) + 5
                }
            };
            this.historicalData.push(snapshot);
        }
    }

    // Analytics Update
    updateAnalytics() {
        if (this.currentView !== 'analytics') return;

        this.updateStatusOverview();
        this.updateDepartmentBreakdown();
        this.drawHistoricalChart();
        this.updateBottleneckAnalysis();
    }

    getAnalyticsFilteredContents() {
        const departmentFilter = document.getElementById('analyticsDepartment').value;
        const formatFilter = document.getElementById('analyticsFormat').value;
        const assigneeFilter = document.getElementById('analyticsAssignee').value;
        const priorityFilter = document.getElementById('analyticsPriority').value;
        const legalledFilter = document.getElementById('analyticsLegalled').value;

        return this.contents.filter(content => {
            const matchesDepartment = !departmentFilter || content.department === departmentFilter;
            const matchesFormat = !formatFilter || content.format === formatFilter;
            const matchesAssignee = !assigneeFilter || content.assignee === assigneeFilter;
            const matchesPriority = !priorityFilter || content.priority === priorityFilter;
            const matchesLegalled = !legalledFilter || content.legalled === legalledFilter;

            return matchesDepartment && matchesFormat && matchesAssignee && matchesPriority && matchesLegalled;
        });
    }

    updateStatusOverview() {
        const statuses = ['commissioned', 'writers', 'desk', 'subs', 'revise', 'scheduled', 'published'];
        const filteredContents = this.getAnalyticsFilteredContents();

        statuses.forEach(status => {
            const count = filteredContents.filter(c => c.status === status).length;
            const card = document.querySelector(`[data-status="${status}"]`);
            const cardCountElement = document.querySelector(`[data-status="${status}"] .status-count`);
            const changeElement = document.querySelector(`[data-status="${status}"] .status-change`);
            
            if (cardCountElement && card) {
                cardCountElement.textContent = count;
                
                // Update visual state based on filter selection
                if (!this.selectedStatuses.includes(status)) {
                    card.classList.add('status-filtered-out');
                } else {
                    card.classList.remove('status-filtered-out');
                }
                
                // Calculate change from previous period (mock data)
                const change = Math.floor(Math.random() * 6) - 3;
                if (change > 0) {
                    changeElement.textContent = `+${change}`;
                    changeElement.className = 'status-change positive';
                } else if (change < 0) {
                    changeElement.textContent = change;
                    changeElement.className = 'status-change negative';
                } else {
                    changeElement.textContent = '0';
                    changeElement.className = 'status-change';
                }
            }
        });
    }

    updateDepartmentBreakdown() {
        const departments = ['UK', 'Foreign', 'Features', 'Opinion', 'US', 'Australia'];
        const deptStats = document.querySelector('.department-stats');
        const filteredContents = this.getAnalyticsFilteredContents();
        
        // Count content by department, but only for selected statuses
        const deptCounts = {};
        departments.forEach(dept => {
            deptCounts[dept] = filteredContents.filter(c => 
                c.department === dept && this.selectedStatuses.includes(c.status)
            ).length;
        });

        const total = Object.values(deptCounts).reduce((a, b) => a + b, 0);

        // Update display
        deptStats.innerHTML = departments.map(dept => {
            const count = deptCounts[dept];
            const percentage = total > 0 ? (count / total) * 100 : 0;
            
            return `
                <div class="dept-stat">
                    <div class="dept-name">${dept}</div>
                    <div class="dept-bar">
                        <div class="dept-fill" style="width: ${percentage}%"></div>
                    </div>
                    <div class="dept-count">${count} item${count !== 1 ? 's' : ''}</div>
                </div>
            `;
        }).join('');
    }

    drawHistoricalChart() {
        const canvas = document.getElementById('workflowChart');
        const ctx = canvas.getContext('2d');
        const timeRange = parseInt(document.getElementById('analyticsTimeRange').value);
        
        // Set canvas to use full container width
        const container = canvas.parentElement;
        canvas.style.width = '100%';
        canvas.style.height = 'auto';
        
        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Get data for selected time range - adjust sampling for better detail
        let sampleInterval = 1;
        let maxDataPoints = 60; // Show more data points for detail
        
        if (timeRange <= 24) {
            sampleInterval = 1; // Every hour for 24 hours
            maxDataPoints = 24;
        } else if (timeRange <= 168) {
            sampleInterval = 2; // Every 2 hours for 7 days  
            maxDataPoints = 84;
        } else {
            sampleInterval = 4; // Every 4 hours for 28 days
            maxDataPoints = 168;
        }
        
        const allDataPoints = this.historicalData.slice(-timeRange);
        let dataPoints = allDataPoints.filter((_, index) => index % sampleInterval === 0);
        
        // Ensure we don't exceed maxDataPoints for readability
        if (dataPoints.length > maxDataPoints) {
            const step = Math.ceil(dataPoints.length / maxDataPoints);
            dataPoints = dataPoints.filter((_, index) => index % step === 0);
        }
        
        // Only show selected statuses, maintaining visual order
        const allStatuses = ['published', 'scheduled', 'revise', 'subs', 'desk', 'writers', 'commissioned'];
        const statuses = allStatuses.filter(status => this.selectedStatuses.includes(status));
        const colors = {
            commissioned: '#95a5a6',
            writers: '#3498db',
            desk: '#16a085',
            subs: '#e67e22',
            revise: '#e74c3c',
            scheduled: '#9b59b6',
            published: '#27ae60'
        };

        const padding = 70; // Increased padding for better date labels
        const chartWidth = canvas.width - (padding * 2);
        const chartHeight = canvas.height - (padding * 2);
        
        // Calculate bar width and spacing - use full width more effectively  
        const barSpacing = Math.max(1, Math.floor(chartWidth / dataPoints.length * 0.1)); // Dynamic spacing
        const availableWidth = chartWidth - (barSpacing * Math.max(0, dataPoints.length - 1));
        const barWidth = Math.max(3, availableWidth / dataPoints.length); // Minimum 3px bars

        // Find max total for scaling (sum of selected statuses only)
        const maxTotal = Math.max(...dataPoints.map(point => 
            statuses.reduce((sum, status) => sum + (point.counts[status] || 0), 0)
        ));

        // Draw grid lines
        ctx.strokeStyle = '#ecf0f1';
        ctx.lineWidth = 1;
        
        // Horizontal grid lines
        for (let i = 0; i <= 5; i++) {
            const y = padding + (chartHeight / 5) * i;
            ctx.beginPath();
            ctx.moveTo(padding, y);
            ctx.lineTo(padding + chartWidth, y);
            ctx.stroke();
        }

        // Draw stacked bars
        dataPoints.forEach((point, index) => {
            const x = padding + (barWidth + barSpacing) * index;
            let currentY = padding + chartHeight; // Start from bottom

            // Draw each status segment from bottom to top
            statuses.forEach(status => {
                const count = point.counts[status];
                const segmentHeight = (count / maxTotal) * chartHeight;
                
                // Draw the bar segment
                ctx.fillStyle = colors[status];
                ctx.fillRect(x, currentY - segmentHeight, barWidth, segmentHeight);
                
                // Move up for next segment
                currentY -= segmentHeight;
            });

            // Add a subtle border around each bar
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1;
            ctx.strokeRect(x, padding, barWidth, chartHeight);
        });

        // Draw axis labels
        ctx.fillStyle = '#7f8c8d';
        ctx.font = '11px -apple-system, BlinkMacSystemFont, sans-serif';
        
        // Y-axis labels
        for (let i = 0; i <= 5; i++) {
            const value = Math.round((maxTotal / 5) * (5 - i));
            const y = padding + (chartHeight / 5) * i;
            ctx.textAlign = 'right';
            ctx.fillText(value, padding - 8, y + 4);
        }

        // X-axis labels with detailed date/time information
        ctx.fillStyle = '#7f8c8d';
        ctx.font = '10px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'center';
        
        // Show more labels for better detail - aim for about 10-15 labels max
        const maxLabels = Math.min(15, dataPoints.length);
        const labelInterval = Math.max(1, Math.floor(dataPoints.length / maxLabels));
        
        dataPoints.forEach((point, index) => {
            if (index % labelInterval === 0 || index === dataPoints.length - 1) {
                const x = padding + (barWidth + barSpacing) * index + barWidth / 2;
                const date = new Date(point.timestamp);
                
                let primaryLabel, secondaryLabel;
                
                if (timeRange <= 24) {
                    // For 24 hours: show hour and AM/PM
                    const hour = date.getHours();
                    const ampm = hour >= 12 ? 'PM' : 'AM';
                    const hour12 = hour % 12 || 12;
                    primaryLabel = `${hour12}${ampm}`;
                    secondaryLabel = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                } else if (timeRange <= 168) {
                    // For 7 days: show day and date
                    primaryLabel = date.toLocaleDateString('en-US', { weekday: 'short' });
                    secondaryLabel = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                } else {
                    // For 28 days: show date and time
                    primaryLabel = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                    const hour = date.getHours();
                    const ampm = hour >= 12 ? 'PM' : 'AM';
                    const hour12 = hour % 12 || 12;
                    secondaryLabel = `${hour12}${ampm}`;
                }
                
                // Draw primary label
                ctx.save();
                ctx.translate(x, canvas.height - 35);
                if (dataPoints.length > maxLabels) {
                    ctx.rotate(-Math.PI / 8); // Slight rotation for space
                }
                ctx.fillStyle = '#2c3e50';
                ctx.font = 'bold 10px -apple-system, BlinkMacSystemFont, sans-serif';
                ctx.fillText(primaryLabel, 0, 0);
                ctx.restore();
                
                // Draw secondary label
                ctx.save();
                ctx.translate(x, canvas.height - 20);
                if (dataPoints.length > maxLabels) {
                    ctx.rotate(-Math.PI / 8);
                }
                ctx.fillStyle = '#7f8c8d';
                ctx.font = '9px -apple-system, BlinkMacSystemFont, sans-serif';
                ctx.fillText(secondaryLabel, 0, 0);
                ctx.restore();
            }
        });

        // Draw enhanced chart title with time range info
        ctx.fillStyle = '#2c3e50';
        ctx.font = 'bold 15px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'center';
        
        let titleSuffix = '';
        if (timeRange <= 24) {
            titleSuffix = ' (Last 24 Hours)';
        } else if (timeRange <= 168) {
            titleSuffix = ' (Last 7 Days)';
        } else {
            titleSuffix = ' (Last 28 Days)';
        }
        
        ctx.fillText('Content Distribution Over Time' + titleSuffix, canvas.width / 2, 25);
        
        // Add subtitle with current data point info
        ctx.font = '11px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.fillStyle = '#7f8c8d';
        const totalPoints = dataPoints.length;
        const intervalText = timeRange <= 24 ? 'hourly' : timeRange <= 168 ? '2-hour' : '4-hour';
        ctx.fillText(`${totalPoints} data points • ${intervalText} intervals • Click status cards to filter`, canvas.width / 2, 45);

        // Draw y-axis title
        ctx.save();
        ctx.translate(15, canvas.height / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.font = '12px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Number of Items', 0, 0);
        ctx.restore();
    }

    updateBottleneckAnalysis() {
        // This would analyze actual content timing in a real implementation
        // For now, show static alerts based on current content distribution
        const filteredContents = this.getAnalyticsFilteredContents();
        const subsCount = filteredContents.filter(c => c.status === 'subs' && this.selectedStatuses.includes('subs')).length;
        const reviseCount = filteredContents.filter(c => c.status === 'revise' && this.selectedStatuses.includes('revise')).length;
        
        const alertsContainer = document.querySelector('.bottleneck-alerts');
        let alerts = [];

        // Only show subs alert if subs status is selected
        if (subsCount > 2 && this.selectedStatuses.includes('subs')) {
            alerts.push({
                icon: '⚠️',
                title: 'High Volume in Subs',
                description: `${subsCount} items currently in Subs stage - potential bottleneck`,
                type: 'warning'
            });
        }

        // Only show revise alert if revise status is selected
        if (reviseCount > 1 && this.selectedStatuses.includes('revise')) {
            alerts.push({
                icon: '🔄',
                title: 'Revise Backlog',
                description: `${reviseCount} items need revision - may impact delivery times`,
                type: 'info'
            });
        }

        // Show trend alert only if writers stage is selected
        if (this.selectedStatuses.includes('writers')) {
            alerts.push({
                icon: '📈',
                title: 'Workflow Trending',
                description: 'Writers stage volume increased 25% in last 24 hours',
                type: 'info'
            });
        }

        // Add general filtering info
        const selectedCount = this.selectedStatuses.length;
        const totalStatuses = 7;
        if (selectedCount < totalStatuses) {
            alerts.push({
                icon: '🔍',
                title: 'Filtered View Active',
                description: `Showing ${selectedCount} of ${totalStatuses} workflow stages. Click status cards to toggle.`,
                type: 'info'
            });
        }

        alertsContainer.innerHTML = alerts.map(alert => `
            <div class="alert-item">
                <div class="alert-icon">${alert.icon}</div>
                <div class="alert-content">
                    <div class="alert-title">${alert.title}</div>
                    <div class="alert-description">${alert.description}</div>
                </div>
            </div>
        `).join('');
    }

    // Column visibility methods
    toggleColumnVisibility(columnStatus) {
        if (this.hiddenColumns.has(columnStatus)) {
            this.hiddenColumns.delete(columnStatus);
        } else {
            this.hiddenColumns.add(columnStatus);
        }
        this.updateColumnVisibility();
    }

    hideColumn(columnStatus) {
        this.hiddenColumns.add(columnStatus);
        this.updateColumnVisibility();
    }

    showColumn(columnStatus) {
        this.hiddenColumns.delete(columnStatus);
        this.updateColumnVisibility();
    }

    showAllColumns() {
        this.hiddenColumns.clear();
        this.updateColumnVisibility();
    }

    updateColumnVisibility() {
        const statuses = ['commissioned', 'writers', 'desk', 'subs', 'revise', 'scheduled', 'published'];
        
        statuses.forEach(status => {
            const column = document.querySelector(`[data-status="${status}"]`);
            if (column) {
                if (this.hiddenColumns.has(status)) {
                    column.style.display = 'none';
                } else {
                    column.style.display = 'flex';
                }
            }
        });
        
        // Update column visibility controls if they exist
        this.updateColumnVisibilityControls();
    }

    updateColumnVisibilityControls() {
        const controls = document.querySelectorAll('.column-visibility-control');
        controls.forEach(control => {
            const status = control.dataset.column;
            const checkbox = control.querySelector('input[type="checkbox"]');
            if (checkbox) {
                checkbox.checked = !this.hiddenColumns.has(status);
            }
        });
    }

    toggleColumnVisibilityPanel() {
        const panel = document.getElementById('columnVisibilityPanel');
        const btn = document.getElementById('columnVisibilityBtn');
        
        if (panel.classList.contains('active')) {
            this.hideColumnVisibilityPanel();
        } else {
            this.showColumnVisibilityPanel();
        }
    }

    showColumnVisibilityPanel() {
        const panel = document.getElementById('columnVisibilityPanel');
        const btn = document.getElementById('columnVisibilityBtn');
        
        panel.classList.add('active');
        btn.textContent = 'Columns ▲';
    }

    hideColumnVisibilityPanel() {
        const panel = document.getElementById('columnVisibilityPanel');
        const btn = document.getElementById('columnVisibilityBtn');
        
        panel.classList.remove('active');
        btn.textContent = 'Columns ▼';
    }
}

// Initialize the application
let contentManager;
document.addEventListener('DOMContentLoaded', () => {
    contentManager = new ContentManager();
});