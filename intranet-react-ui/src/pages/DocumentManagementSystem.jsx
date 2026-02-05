import React, { useState } from 'react';
import { FileText, Folder, Search, Upload, Download, Trash2, Eye, Edit, Share2, Filter, Grid, List, ChevronRight, Clock, User, Tag, MoreVertical, Star, FolderOpen } from 'lucide-react';

export default function DocumentManagementSystem() {
  const [viewMode, setViewMode] = useState('grid');
  const [selectedFolder, setSelectedFolder] = useState('All Documents');
  const [selectedItems, setSelectedItems] = useState([]);
  const [showCreateFolder, setShowCreateFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [folderCategory, setFolderCategory] = useState('General');

  const folders = [
    { name: 'All Documents', icon: FolderOpen, count: 145 },
    { name: 'My Documents', icon: User, count: 28 },
    { name: 'Shared with Me', icon: Share2, count: 17 },
    { name: 'Recent', icon: Clock, count: 12 },
    { name: 'Starred', icon: Star, count: 8 },
  ];

  const categories = [
    { name: 'HR & Policies', count: 34, color: 'bg-blue-100 text-blue-700' },
    { name: 'Finance', count: 28, color: 'bg-green-100 text-green-700' },
    { name: 'Projects', count: 52, color: 'bg-purple-100 text-purple-700' },
    { name: 'Legal', count: 19, color: 'bg-red-100 text-red-700' },
    { name: 'Marketing', count: 12, color: 'bg-orange-100 text-orange-700' },
  ];

  const [customFolders, setCustomFolders] = useState([
    { id: 1, name: 'Client Contracts 2025', category: 'Legal', items: 15, color: 'text-red-600' },
    { id: 2, name: 'Annual Reports', category: 'Finance', items: 8, color: 'text-green-600' },
    { id: 3, name: 'Team Resources', category: 'HR & Policies', items: 23, color: 'text-blue-600' },
    { id: 4, name: 'Product Launch 2025', category: 'Projects', items: 42, color: 'text-purple-600' },
  ]);

  const folderTemplates = [
    { name: 'Project Folder', icon: '📁', description: 'For project documentation and deliverables' },
    { name: 'Department Folder', icon: '🏢', description: 'For department-specific documents' },
    { name: 'Client Folder', icon: '👥', description: 'For client-related files and contracts' },
    { name: 'Archive Folder', icon: '📦', description: 'For historical or archived documents' },
  ];

  const handleCreateFolder = () => {
    if (newFolderName.trim()) {
      const newFolder = {
        id: customFolders.length + 1,
        name: newFolderName,
        category: folderCategory,
        items: 0,
        color: categories.find(c => c.name === folderCategory)?.color.split(' ')[1].replace('text', 'text') || 'text-gray-600'
      };
      setCustomFolders([...customFolders, newFolder]);
      setNewFolderName('');
      setShowCreateFolder(false);
    }
  };

  const documents = [
    { id: 1, name: 'Q4 Financial Report 2024.pdf', type: 'PDF', size: '2.4 MB', modified: '2 hours ago', author: 'John Smith', category: 'Finance', starred: true },
    { id: 2, name: 'Employee Handbook 2025.docx', type: 'DOCX', size: '1.8 MB', modified: '1 day ago', author: 'Sarah Johnson', category: 'HR & Policies', starred: false },
    { id: 3, name: 'Project Roadmap Q1.xlsx', type: 'XLSX', size: '856 KB', modified: '3 days ago', author: 'Mike Chen', category: 'Projects', starred: true },
    { id: 4, name: 'Brand Guidelines.pdf', type: 'PDF', size: '5.2 MB', modified: '1 week ago', author: 'Emma Davis', category: 'Marketing', starred: false },
    { id: 5, name: 'Contract Template.docx', type: 'DOCX', size: '124 KB', modified: '2 weeks ago', author: 'Legal Team', category: 'Legal', starred: false },
    { id: 6, name: 'Meeting Notes Jan 2025.pdf', type: 'PDF', size: '445 KB', modified: '3 hours ago', author: 'You', category: 'Projects', starred: false },
  ];

  const getFileIcon = (type) => {
    return <FileText className="w-8 h-8 text-blue-500" />;
  };

  const toggleSelection = (id) => {
    setSelectedItems(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <Folder className="w-8 h-8 text-blue-600" />
              <h1 className="text-2xl font-bold text-gray-900">Document Management</h1>
            </div>
            <div className="flex items-center space-x-3">
              <button 
                onClick={() => setShowCreateFolder(true)}
                className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 flex items-center space-x-2 transition-colors">
                <Folder className="w-4 h-4" />
                <span>New Folder</span>
              </button>
              <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center space-x-2 transition-colors">
                <Upload className="w-4 h-4" />
                <span>Upload</span>
              </button>
              <button className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
                <User className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Search Bar */}
          <div className="flex items-center space-x-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search documents, folders, or content..."
                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <button className="px-4 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center space-x-2 transition-colors">
              <Filter className="w-4 h-4" />
              <span>Filter</span>
            </button>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside className="w-64 bg-white border-r border-gray-200 min-h-screen">
          <div className="p-4">
            {/* Quick Access */}
            <div className="mb-6">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Quick Access</h3>
              <nav className="space-y-1">
                {folders.map((folder) => {
                  const Icon = folder.icon;
                  return (
                    <button
                      key={folder.name}
                      onClick={() => setSelectedFolder(folder.name)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-colors ${
                        selectedFolder === folder.name
                          ? 'bg-blue-50 text-blue-700'
                          : 'text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <Icon className="w-5 h-5" />
                        <span className="text-sm font-medium">{folder.name}</span>
                      </div>
                      <span className="text-xs text-gray-500">{folder.count}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Categories */}
            <div>
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Categories</h3>
              <nav className="space-y-2">
                {categories.map((cat) => (
                  <button
                    key={cat.name}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center space-x-3">
                      <Tag className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-gray-700">{cat.name}</span>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${cat.color}`}>
                      {cat.count}
                    </span>
                  </button>
                ))}
              </nav>
            </div>

            {/* Custom Folders */}
            <div className="mt-6">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">My Folders</h3>
              <nav className="space-y-1">
                {customFolders.map((folder) => (
                  <button
                    key={folder.id}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors group"
                  >
                    <div className="flex items-center space-x-3">
                      <Folder className={`w-4 h-4 ${folder.color}`} />
                      <span className="text-sm text-gray-700">{folder.name}</span>
                    </div>
                    <span className="text-xs text-gray-500">{folder.items}</span>
                  </button>
                ))}
              </nav>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-6">
          {/* Breadcrumb & View Toggle */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span>Documents</span>
              <ChevronRight className="w-4 h-4" />
              <span className="text-gray-900 font-medium">{selectedFolder}</span>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-lg transition-colors ${
                  viewMode === 'grid' ? 'bg-gray-200 text-gray-900' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Grid className="w-5 h-5" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded-lg transition-colors ${
                  viewMode === 'list' ? 'bg-gray-200 text-gray-900' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <List className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Action Bar */}
          {selectedItems.length > 0 && (
            <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg flex items-center justify-between">
              <span className="text-sm font-medium text-blue-900">
                {selectedItems.length} item{selectedItems.length > 1 ? 's' : ''} selected
              </span>
              <div className="flex items-center space-x-2">
                <button className="px-3 py-1.5 text-sm bg-white border border-blue-300 text-blue-700 rounded hover:bg-blue-50 flex items-center space-x-1">
                  <Download className="w-4 h-4" />
                  <span>Download</span>
                </button>
                <button className="px-3 py-1.5 text-sm bg-white border border-blue-300 text-blue-700 rounded hover:bg-blue-50 flex items-center space-x-1">
                  <Share2 className="w-4 h-4" />
                  <span>Share</span>
                </button>
                <button className="px-3 py-1.5 text-sm bg-white border border-red-300 text-red-700 rounded hover:bg-red-50 flex items-center space-x-1">
                  <Trash2 className="w-4 h-4" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          )}

          {/* Documents Grid/List */}
          {viewMode === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {documents.map((doc) => (
                <div
                  key={doc.id}
                  onClick={() => toggleSelection(doc.id)}
                  className={`bg-white rounded-lg border-2 p-4 hover:shadow-md transition-all cursor-pointer ${
                    selectedItems.includes(doc.id) ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
                  }`}
                >
                  <div className="flex items-start justify-between mb-3">
                    {getFileIcon(doc.type)}
                    <div className="flex items-center space-x-1">
                      {doc.starred && <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />}
                      <button className="p-1 hover:bg-gray-100 rounded transition-colors">
                        <MoreVertical className="w-4 h-4 text-gray-400" />
                      </button>
                    </div>
                  </div>
                  <h3 className="font-medium text-gray-900 mb-1 truncate" title={doc.name}>
                    {doc.name}
                  </h3>
                  <div className="flex items-center justify-between text-xs text-gray-500 mb-2">
                    <span>{doc.type}</span>
                    <span>{doc.size}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-600">{doc.author}</span>
                    <span className="text-gray-500">{doc.modified}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="w-8 px-4 py-3"></th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Name</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Author</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Category</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Modified</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Size</th>
                    <th className="w-16 px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {documents.map((doc) => (
                    <tr
                      key={doc.id}
                      onClick={() => toggleSelection(doc.id)}
                      className={`hover:bg-gray-50 cursor-pointer transition-colors ${
                        selectedItems.includes(doc.id) ? 'bg-blue-50' : ''
                      }`}
                    >
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={selectedItems.includes(doc.id)}
                          onChange={() => {}}
                          className="w-4 h-4 text-blue-600 rounded"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center space-x-3">
                          {getFileIcon(doc.type)}
                          <div className="flex items-center space-x-2">
                            <span className="font-medium text-gray-900">{doc.name}</span>
                            {doc.starred && <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">{doc.author}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2 py-1 rounded-full ${
                          categories.find(c => c.name === doc.category)?.color
                        }`}>
                          {doc.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">{doc.modified}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">{doc.size}</td>
                      <td className="px-4 py-3">
                        <button className="p-1 hover:bg-gray-100 rounded transition-colors">
                          <MoreVertical className="w-5 h-5 text-gray-400" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>

      {/* Create Folder Modal */}
      {showCreateFolder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl mx-4">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">Create New Folder</h2>
            </div>
            
            <div className="px-6 py-4">
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Folder Name
                </label>
                <input
                  type="text"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="Enter folder name..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  autoFocus
                />
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Category
                </label>
                <select
                  value={folderCategory}
                  onChange={(e) => setFolderCategory(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {categories.map((cat) => (
                    <option key={cat.name} value={cat.name}>{cat.name}</option>
                  ))}
                </select>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Folder Templates
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {folderTemplates.map((template) => (
                    <button
                      key={template.name}
                      onClick={() => setNewFolderName(template.name)}
                      className="p-4 border-2 border-gray-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-all text-left"
                    >
                      <div className="text-2xl mb-2">{template.icon}</div>
                      <div className="font-medium text-gray-900 mb-1">{template.name}</div>
                      <div className="text-xs text-gray-500">{template.description}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-gray-50 rounded-b-lg flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowCreateFolder(false);
                  setNewFolderName('');
                }}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateFolder}
                disabled={!newFolderName.trim()}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
              >
                Create Folder
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}