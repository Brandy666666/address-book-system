// 使用localStorage存储数据
let contacts = JSON.parse(localStorage.getItem('addressBookContacts')) || [];
let currentFilter = 'all';
let contactToDelete = null;
let currentEditId = null;

// DOM元素
const contactList = document.getElementById('contactList');
const addContactBtn = document.getElementById('addContactBtn');
const contactModal = document.getElementById('contactModal');
const confirmModal = document.getElementById('confirmModal');
const contactForm = document.getElementById('contactForm');
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const exportBtn = document.getElementById('exportBtn');
const importFile = document.getElementById('importFile');
const addMethodBtn = document.getElementById('addMethodBtn');
const contactMethodsContainer = document.getElementById('contactMethods');
const filterButtons = document.querySelectorAll('.filter-btn');
const totalContactsSpan = document.getElementById('totalContacts');
const favoriteContactsSpan = document.getElementById('favoriteContacts');

// 联系方式类型选项
const methodTypes = ['手机', '电话', '邮箱', '微信', 'QQ', '其他'];

// 初始化
document.addEventListener('DOMContentLoaded', function() {
    loadContacts();
    setupEventListeners();
    updateStats();
});

// 设置事件监听器
function setupEventListeners() {
    // 添加联系人按钮
    addContactBtn.addEventListener('click', () => openContactModal());
    
    // 搜索功能
    searchBtn.addEventListener('click', performSearch);
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') performSearch();
    });
    
    // 导出功能
    exportBtn.addEventListener('click', exportToExcel);
    
    // 导入功能
    importFile.addEventListener('change', importFromExcel);
    
    // 添加联系方式按钮
    addMethodBtn.addEventListener('click', addContactMethod);
    
    // 筛选按钮
    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            filterButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            renderContacts();
        });
    });
    
    // 模态框关闭按钮
    document.querySelectorAll('.close-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            contactModal.style.display = 'none';
            confirmModal.style.display = 'none';
        });
    });
    
    // 表单关闭按钮
    document.querySelectorAll('.close-form').forEach(btn => {
        btn.addEventListener('click', () => {
            contactModal.style.display = 'none';
        });
    });
    
    // 取消删除
    document.querySelector('.cancel-delete').addEventListener('click', () => {
        confirmModal.style.display = 'none';
    });
    
    // 确认删除
    document.querySelector('.confirm-delete').addEventListener('click', deleteContact);
    
    // 表单提交
    contactForm.addEventListener('submit', saveContact);
    
    // 点击模态框外部关闭
    window.addEventListener('click', (e) => {
        if (e.target === contactModal) contactModal.style.display = 'none';
        if (e.target === confirmModal) confirmModal.style.display = 'none';
    });
}

// 加载联系人
function loadContacts() {
    const saved = localStorage.getItem('addressBookContacts');
    if (saved) {
        contacts = JSON.parse(saved);
    }
    renderContacts();
}

// 保存联系人到localStorage
function saveContacts() {
    localStorage.setItem('addressBookContacts', JSON.stringify(contacts));
    updateStats();
}

// 更新统计信息
function updateStats() {
    const total = contacts.length;
    const favorites = contacts.filter(c => c.isFavorite).length;
    totalContactsSpan.textContent = total;
    favoriteContactsSpan.textContent = favorites;
}

// 渲染联系人列表
function renderContacts() {
    let filteredContacts = contacts;
    
    // 应用筛选
    if (currentFilter === 'favorite') {
        filteredContacts = contacts.filter(c => c.isFavorite);
    }
    
    // 清空列表
    contactList.innerHTML = '';
    
    if (filteredContacts.length === 0) {
        contactList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-address-book fa-3x"></i>
                <p>暂无联系人，点击"添加联系人"开始</p>
            </div>
        `;
        return;
    }
    
    // 渲染每个联系人卡片
    filteredContacts.forEach(contact => {
        const contactCard = document.createElement('div');
        contactCard.className = `contact-card ${contact.isFavorite ? 'favorite' : ''}`;
        contactCard.innerHTML = `
            <div class="contact-header">
                <div>
                    <div class="contact-name">${contact.name}</div>
                    ${contact.company ? `<div class="contact-company">${contact.company} ${contact.position ? ' - ' + contact.position : ''}</div>` : ''}
                </div>
                <div class="favorite-icon" onclick="toggleFavorite('${contact.id}')">
                    ${contact.isFavorite ? '<i class="fas fa-star"></i>' : '<i class="far fa-star"></i>'}
                </div>
            </div>
            
            ${contact.notes ? `<p style="margin-top: 10px; color: #666; font-size: 14px;">${contact.notes}</p>` : ''}
            
            <div class="contact-methods">
                ${contact.methods.map(method => `
                    <div class="method-item">
                        <span class="method-icon">
                            ${getMethodIcon(method.type)}
                        </span>
                        <span>${method.type}: ${method.value}</span>
                    </div>
                `).join('')}
            </div>
            
            <div class="contact-actions">
                <button class="action-btn edit" onclick="editContact('${contact.id}')">
                    <i class="fas fa-edit"></i> 编辑
                </button>
                <button class="action-btn delete" onclick="showDeleteConfirm('${contact.id}')">
                    <i class="fas fa-trash"></i> 删除
                </button>
            </div>
        `;
        contactList.appendChild(contactCard);
    });
}

// 获取联系方式图标
function getMethodIcon(type) {
    const icons = {
        '手机': '<i class="fas fa-mobile-alt"></i>',
        '电话': '<i class="fas fa-phone"></i>',
        '邮箱': '<i class="fas fa-envelope"></i>',
        '微信': '<i class="fab fa-weixin"></i>',
        'QQ': '<i class="fab fa-qq"></i>',
        '其他': '<i class="fas fa-link"></i>'
    };
    return icons[type] || icons['其他'];
}

// 打开添加联系人模态框
function openContactModal(contact = null) {
    document.getElementById('modalTitle').textContent = contact ? '编辑联系人' : '添加联系人';
    document.getElementById('contactId').value = contact ? contact.id : '';
    document.getElementById('name').value = contact ? contact.name : '';
    document.getElementById('company').value = contact ? contact.company : '';
    document.getElementById('position').value = contact ? contact.position : '';
    document.getElementById('notes').value = contact ? contact.notes : '';
    document.getElementById('isFavorite').checked = contact ? contact.isFavorite : false;
    
    // 清空联系方式
    contactMethodsContainer.innerHTML = '';
    
    // 添加联系方式
    if (contact && contact.methods) {
        contact.methods.forEach(method => {
            addContactMethod(method.type, method.value);
        });
    } else {
        addContactMethod();
    }
    
    contactModal.style.display = 'flex';
}

// 添加联系方式行
function addContactMethod(type = '', value = '') {
    const methodRow = document.createElement('div');
    methodRow.className = 'method-row';
    methodRow.innerHTML = `
        <select class="method-type">
            ${methodTypes.map(t => `<option value="${t}" ${t === type ? 'selected' : ''}>${t}</option>`).join('')}
        </select>
        <input type="text" class="method-value" value="${value}" placeholder="联系方式">
        <button type="button" class="remove-method" ${contactMethodsContainer.children.length === 0 ? 'disabled' : ''}>
            <i class="fas fa-times"></i>
        </button>
    `;
    
    contactMethodsContainer.appendChild(methodRow);
    
    // 添加删除事件
    const removeBtn = methodRow.querySelector('.remove-method');
    removeBtn.addEventListener('click', () => {
        methodRow.remove();
    });
}

// 保存联系人
function saveContact(e) {
    e.preventDefault();
    
    const id = document.getElementById('contactId').value || generateId();
    const name = document.getElementById('name').value.trim();
    const company = document.getElementById('company').value.trim();
    const position = document.getElementById('position').value.trim();
    const notes = document.getElementById('notes').value.trim();
    const isFavorite = document.getElementById('isFavorite').checked;
    
    if (!name) {
        alert('请输入姓名');
        return;
    }
    
    // 收集联系方式
    const methods = [];
    const methodRows = contactMethodsContainer.querySelectorAll('.method-row');
    methodRows.forEach(row => {
        const type = row.querySelector('.method-type').value;
        const value = row.querySelector('.method-value').value.trim();
        if (value) {
            methods.push({ type, value });
        }
    });
    
    const contactData = {
        id,
        name,
        company,
        position,
        notes,
        methods,
        isFavorite,
        createdAt: new Date().toISOString()
    };
    
    // 更新或添加联系人
    const index = contacts.findIndex(c => c.id === id);
    if (index > -1) {
        contacts[index] = contactData;
    } else {
        contacts.push(contactData);
    }
    
    saveContacts();
    renderContacts();
    contactModal.style.display = 'none';
    contactForm.reset();
}

// 编辑联系人
function editContact(id) {
    const contact = contacts.find(c => c.id === id);
    if (contact) {
        openContactModal(contact);
    }
}

// 显示删除确认框
function showDeleteConfirm(id) {
    contactToDelete = id;
    confirmModal.style.display = 'flex';
}

// 删除联系人
function deleteContact() {
    if (contactToDelete) {
        contacts = contacts.filter(c => c.id !== contactToDelete);
        saveContacts();
        renderContacts();
        confirmModal.style.display = 'none';
        contactToDelete = null;
    }
}

// 切换收藏状态
function toggleFavorite(id) {
    const contact = contacts.find(c => c.id === id);
    if (contact) {
        contact.isFavorite = !contact.isFavorite;
        saveContacts();
        renderContacts();
    }
}

// 搜索功能
function performSearch() {
    const searchTerm = searchInput.value.trim().toLowerCase();
    if (!searchTerm) {
        renderContacts();
        return;
    }
    
    const searchResults = contacts.filter(contact => 
        contact.name.toLowerCase().includes(searchTerm) ||
        contact.company?.toLowerCase().includes(searchTerm) ||
        contact.position?.toLowerCase().includes(searchTerm) ||
        contact.notes?.toLowerCase().includes(searchTerm) ||
        contact.methods.some(method => method.value.toLowerCase().includes(searchTerm))
    );
    
    // 临时显示搜索结果
    if (searchResults.length === 0) {
        contactList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-search fa-3x"></i>
                <p>未找到匹配的联系人</p>
            </div>
        `;
    } else {
        contactList.innerHTML = '';
        searchResults.forEach(contact => {
            const contactCard = document.createElement('div');
            contactCard.className = `contact-card ${contact.isFavorite ? 'favorite' : ''}`;
            contactCard.innerHTML = `
                <div class="contact-header">
                    <div>
                        <div class="contact-name">${contact.name}</div>
                        ${contact.company ? `<div class="contact-company">${contact.company} ${contact.position ? ' - ' + contact.position : ''}</div>` : ''}
                    </div>
                    <div class="favorite-icon" onclick="toggleFavorite('${contact.id}')">
                        ${contact.isFavorite ? '<i class="fas fa-star"></i>' : '<i class="far fa-star"></i>'}
                    </div>
                </div>
                
                ${contact.notes ? `<p style="margin-top: 10px; color: #666; font-size: 14px;">${contact.notes}</p>` : ''}
                
                <div class="contact-methods">
                    ${contact.methods.map(method => `
                        <div class="method-item">
                            <span class="method-icon">
                                ${getMethodIcon(method.type)}
                            </span>
                            <span>${method.type}: ${method.value}</span>
                        </div>
                    `).join('')}
                </div>
                
                <div class="contact-actions">
                    <button class="action-btn edit" onclick="editContact('${contact.id}')">
                        <i class="fas fa-edit"></i> 编辑
                    </button>
                    <button class="action-btn delete" onclick="showDeleteConfirm('${contact.id}')">
                        <i class="fas fa-trash"></i> 删除
                    </button>
                </div>
            `;
            contactList.appendChild(contactCard);
        });
    }
}

// 生成唯一ID
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// 导出到Excel
function exportToExcel() {
    if (contacts.length === 0) {
        alert('没有联系人可以导出');
        return;
    }
    
    try {
        // 创建工作表数据
        const worksheetData = [
            ['姓名', '公司', '职位', '手机', '电话', '邮箱', '微信', 'QQ', '其他联系方式', '备注', '收藏']
        ];
        
        contacts.forEach(contact => {
            // 初始化联系方式
            const methods = {
                '手机': '',
                '电话': '',
                '邮箱': '',
                '微信': '',
                'QQ': '',
                '其他': ''
            };
            
            // 填充联系方式
            contact.methods.forEach(method => {
                if (methods.hasOwnProperty(method.type)) {
                    methods[method.type] = method.value;
                }
            });
            
            const row = [
                contact.name || '',
                contact.company || '',
                contact.position || '',
                methods['手机'],
                methods['电话'],
                methods['邮箱'],
                methods['微信'],
                methods['QQ'],
                methods['其他'],
                contact.notes || '',
                contact.isFavorite ? '是' : '否'
            ];
            
            worksheetData.push(row);
        });
        
        // 创建工作簿
        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.aoa_to_sheet(worksheetData);
        
        // 设置列宽
        const colWidths = [
            { wch: 15 }, // 姓名
            { wch: 20 }, // 公司
            { wch: 15 }, // 职位
            { wch: 15 }, // 手机
            { wch: 15 }, // 电话
            { wch: 25 }, // 邮箱
            { wch: 20 }, // 微信
            { wch: 15 }, // QQ
            { wch: 20 }, // 其他联系方式
            { wch: 30 }, // 备注
            { wch: 10 }  // 收藏
        ];
        ws['!cols'] = colWidths;
        
        // 添加到工作簿
        XLSX.utils.book_append_sheet(wb, ws, '通讯录');
        
        // 生成Excel文件并下载
        const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
        const blob = new Blob([wbout], { type: 'application/octet-stream' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `通讯录_${new Date().toISOString().split('T')[0]}.xlsx`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        alert(`成功导出 ${contacts.length} 个联系人`);
    } catch (error) {
        console.error('导出失败:', error);
        alert('导出失败，请重试');
    }
}

// 从Excel导入
function importFromExcel(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    // 检查文件类型
    if (!file.name.match(/\.(xlsx|xls)$/i)) {
        alert('请选择Excel文件 (.xlsx 或 .xls)');
        return;
    }
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
            const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });
            
            // 跳过表头
            const rows = jsonData.slice(1);
            const importedContacts = [];
            
            rows.forEach((row, index) => {
                if (!row[0] || !row[0].toString().trim()) return; // 跳过空行
                
                const name = (row[0] || '').toString().trim();
                const company = (row[1] || '').toString().trim();
                const position = (row[2] || '').toString().trim();
                const notes = (row[9] || '').toString().trim();
                const isFavorite = (row[10] || '').toString().trim() === '是';
                
                // 收集联系方式
                const methods = [];
                
                // 检查每种联系方式列
                const methodMapping = [
                    { type: '手机', index: 3 },
                    { type: '电话', index: 4 },
                    { type: '邮箱', index: 5 },
                    { type: '微信', index: 6 },
                    { type: 'QQ', index: 7 },
                    { type: '其他', index: 8 }
                ];
                
                methodMapping.forEach(mapping => {
                    const value = (row[mapping.index] || '').toString().trim();
                    if (value) {
                        methods.push({ type: mapping.type, value });
                    }
                });
                
                // 创建联系人对象
                const contact = {
                    id: generateId(),
                    name,
                    company,
                    position,
                    notes,
                    methods,
                    isFavorite,
                    createdAt: new Date().toISOString()
                };
                
                importedContacts.push(contact);
            });
            
            if (importedContacts.length === 0) {
                alert('Excel文件中没有有效数据');
                return;
            }
            
            // 询问用户是覆盖还是追加
            if (contacts.length > 0) {
                const choice = confirm(`找到 ${importedContacts.length} 个联系人。\n点击"确定"追加到现有通讯录，点击"取消"覆盖现有通讯录。`);
                if (choice) {
                    // 追加
                    contacts = contacts.concat(importedContacts);
                } else {
                    // 覆盖
                    contacts = importedContacts;
                }
            } else {
                // 直接导入
                contacts = importedContacts;
            }
            
            saveContacts();
            renderContacts();
            alert(`成功导入 ${importedContacts.length} 个联系人`);
            
            // 重置文件输入
            event.target.value = '';
            
        } catch (error) {
            console.error('导入失败:', error);
            alert('导入失败，请检查Excel文件格式是否正确');
        }
    };
    
    reader.readAsArrayBuffer(file);
}

// 注意：需要在HTML中引入xlsx库
// 在index.html的</body>前添加：
// <script src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"></script>