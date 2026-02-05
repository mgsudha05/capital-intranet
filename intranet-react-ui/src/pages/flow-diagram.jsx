import React, { useState, useRef, useEffect } from 'react';
import { Plus, Edit2, Trash2, Save, X, Download, Square, Circle, Diamond, ArrowRight, Maximize2 } from 'lucide-react';

const FlowDiagram = () => {
  const [nodes, setNodes] = useState([
    { id: '1', type: 'start', x: 100, y: 50, width: 150, height: 60, text: 'Start', color: '#10b981' },
    { id: '2', type: 'process', x: 100, y: 180, width: 180, height: 80, text: 'Process Request', color: '#3b82f6' },
    { id: '3', type: 'decision', x: 100, y: 330, width: 160, height: 100, text: 'Valid?', color: '#f59e0b' },
    { id: '4', type: 'process', x: 350, y: 330, width: 180, height: 80, text: 'Reject Request', color: '#ef4444' },
    { id: '5', type: 'process', x: 100, y: 500, width: 180, height: 80, text: 'Approve Request', color: '#10b981' },
    { id: '6', type: 'end', x: 100, y: 650, width: 150, height: 60, text: 'End', color: '#6b7280' }
  ]);

  const [connections, setConnections] = useState([
    { from: '1', to: '2', label: '' },
    { from: '2', to: '3', label: '' },
    { from: '3', to: '4', label: 'No' },
    { from: '3', to: '5', label: 'Yes' },
    { from: '4', to: '6', label: '' },
    { from: '5', to: '6', label: '' }
  ]);

  const [selectedNode, setSelectedNode] = useState(null);
  const [draggingNode, setDraggingNode] = useState(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [editingNode, setEditingNode] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [connectingFrom, setConnectingFrom] = useState(null);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const canvasRef = useRef(null);

  // Node type configurations
  const nodeTypes = {
    start: { icon: Circle, shape: 'rounded', defaultColor: '#10b981', label: 'Start/End' },
    process: { icon: Square, shape: 'rectangle', defaultColor: '#3b82f6', label: 'Process' },
    decision: { icon: Diamond, shape: 'diamond', defaultColor: '#f59e0b', label: 'Decision' },
    end: { icon: Circle, shape: 'rounded', defaultColor: '#6b7280', label: 'End' }
  };

  // Handle node drag start
  const handleMouseDown = (e, nodeId) => {
    if (editingNode) return;
    
    const node = nodes.find(n => n.id === nodeId);
    const rect = e.currentTarget.getBoundingClientRect();
    
    setDraggingNode(nodeId);
    setSelectedNode(nodeId);
    setDragOffset({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    });
  };

  // Handle node drag
  const handleMouseMove = (e) => {
    if (!draggingNode || editingNode) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left - dragOffset.x;
    const y = e.clientY - rect.top - dragOffset.y;

    setNodes(nodes.map(node =>
      node.id === draggingNode
        ? { ...node, x: Math.max(0, x), y: Math.max(0, y) }
        : node
    ));
  };

  // Handle node drag end
  const handleMouseUp = () => {
    setDraggingNode(null);
  };

  useEffect(() => {
    if (draggingNode) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [draggingNode, dragOffset]);

  // Add new node
  const addNode = (type) => {
    const newNode = {
      id: Date.now().toString(),
      type,
      x: 300,
      y: 200,
      width: type === 'decision' ? 160 : 180,
      height: type === 'decision' ? 100 : type === 'start' || type === 'end' ? 60 : 80,
      text: `New ${nodeTypes[type].label}`,
      color: nodeTypes[type].defaultColor
    };
    setNodes([...nodes, newNode]);
    setShowAddMenu(false);
  };

  // Start editing node
  const startEdit = (node) => {
    setEditingNode(node.id);
    setEditForm({ ...node });
  };

  // Save edited node
  const saveEdit = () => {
    setNodes(nodes.map(node =>
      node.id === editingNode ? editForm : node
    ));
    setEditingNode(null);
    setEditForm({});
  };

  // Delete node
  const deleteNode = (nodeId) => {
    setNodes(nodes.filter(n => n.id !== nodeId));
    setConnections(connections.filter(c => c.from !== nodeId && c.to !== nodeId));
    setSelectedNode(null);
  };

  // Start connecting nodes
  const startConnection = (nodeId) => {
    setConnectingFrom(nodeId);
  };

  // Complete connection
  const completeConnection = (toNodeId) => {
    if (connectingFrom && connectingFrom !== toNodeId) {
      const exists = connections.find(c => c.from === connectingFrom && c.to === toNodeId);
      if (!exists) {
        setConnections([...connections, { from: connectingFrom, to: toNodeId, label: '' }]);
      }
    }
    setConnectingFrom(null);
  };

  // Delete connection
  const deleteConnection = (from, to) => {
    setConnections(connections.filter(c => !(c.from === from && c.to === to)));
  };

  // Get node center point
  const getNodeCenter = (node) => {
    return {
      x: node.x + node.width / 2,
      y: node.y + node.height / 2
    };
  };

  // Calculate arrow path
  const getArrowPath = (fromNode, toNode) => {
    const from = getNodeCenter(fromNode);
    const to = getNodeCenter(toNode);
    
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const angle = Math.atan2(dy, dx);
    
    // Calculate connection points on node edges
    const fromX = from.x + (fromNode.width / 2) * Math.cos(angle);
    const fromY = from.y + (fromNode.height / 2) * Math.sin(angle);
    const toX = to.x - (toNode.width / 2) * Math.cos(angle);
    const toY = to.y - (toNode.height / 2) * Math.sin(angle);

    return { fromX, fromY, toX, toY, angle };
  };

  // Render node shape
  const renderNodeShape = (node) => {
    const isSelected = selectedNode === node.id;
    const isEditing = editingNode === node.id;
    const isConnecting = connectingFrom === node.id;

    const baseClasses = `absolute cursor-move transition-all ${
      isSelected ? 'ring-4 ring-blue-400 ring-opacity-50' : ''
    } ${isConnecting ? 'ring-4 ring-green-400 ring-opacity-50' : ''}`;

    const style = {
      left: node.x,
      top: node.y,
      width: node.width,
      height: node.height,
      backgroundColor: node.color,
    };

    if (isEditing) {
      return (
        <div
          key={node.id}
          className={`${baseClasses} rounded-lg p-3 bg-white border-2 border-blue-500`}
          style={{ ...style, backgroundColor: 'white' }}
        >
          <div className="space-y-2">
            <input
              type="text"
              value={editForm.text}
              onChange={(e) => setEditForm({ ...editForm, text: e.target.value })}
              className="w-full px-2 py-1 text-sm border rounded"
              placeholder="Text"
              autoFocus
            />
            <input
              type="color"
              value={editForm.color}
              onChange={(e) => setEditForm({ ...editForm, color: e.target.value })}
              className="w-full h-8 cursor-pointer"
            />
            <div className="flex gap-1">
              <button
                onClick={saveEdit}
                className="flex-1 px-2 py-1 bg-green-500 text-white text-xs rounded hover:bg-green-600"
              >
                <Save className="w-3 h-3 inline mr-1" />
                Save
              </button>
              <button
                onClick={() => { setEditingNode(null); setEditForm({}); }}
                className="flex-1 px-2 py-1 bg-gray-500 text-white text-xs rounded hover:bg-gray-600"
              >
                <X className="w-3 h-3 inline mr-1" />
                Cancel
              </button>
            </div>
          </div>
        </div>
      );
    }

    const shapeClass = node.type === 'decision' 
      ? 'transform rotate-45' 
      : node.type === 'start' || node.type === 'end'
      ? 'rounded-full'
      : 'rounded-lg';

    return (
      <div
        key={node.id}
        className={`${baseClasses} ${shapeClass} shadow-lg flex items-center justify-center`}
        style={style}
        onMouseDown={(e) => handleMouseDown(e, node.id)}
        onClick={() => {
          if (connectingFrom) {
            completeConnection(node.id);
          } else {
            setSelectedNode(node.id);
          }
        }}
      >
        <div className={node.type === 'decision' ? 'transform -rotate-45' : ''}>
          <p className="text-white font-semibold text-center text-sm px-2">
            {node.text}
          </p>
        </div>

        {/* Action buttons */}
        {isSelected && !connectingFrom && (
          <div className="absolute -top-10 left-1/2 transform -translate-x-1/2 flex gap-1 bg-white rounded-lg shadow-lg p-1">
            <button
              onClick={(e) => { e.stopPropagation(); startEdit(node); }}
              className="p-1 text-blue-600 hover:bg-blue-50 rounded"
              title="Edit"
            >
              <Edit2 className="w-4 h-4" />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); startConnection(node.id); }}
              className="p-1 text-green-600 hover:bg-green-50 rounded"
              title="Connect"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); deleteNode(node.id); }}
              className="p-1 text-red-600 hover:bg-red-50 rounded"
              title="Delete"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    );
  };

  // Export as JSON
  const exportDiagram = () => {
    const data = { nodes, connections };
    const dataStr = JSON.stringify(data, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'flow-diagram.json';
    link.click();
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-md p-4 mb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Maximize2 className="w-6 h-6 text-blue-600" />
              <div>
                <h1 className="text-2xl font-bold text-gray-800">Flow Diagram Builder</h1>
                <p className="text-sm text-gray-600">Create and edit process flowcharts</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setShowAddMenu(!showAddMenu)}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Plus className="w-5 h-5" />
                Add Node
              </button>
              <button
                onClick={exportDiagram}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                <Download className="w-5 h-5" />
                Export
              </button>
            </div>
          </div>

          {/* Add Node Menu */}
          {showAddMenu && (
            <div className="mt-4 grid grid-cols-4 gap-2 p-4 bg-gray-50 rounded-lg">
              {Object.entries(nodeTypes).map(([type, config]) => {
                const Icon = config.icon;
                return (
                  <button
                    key={type}
                    onClick={() => addNode(type)}
                    className="flex flex-col items-center gap-2 p-3 bg-white border-2 border-gray-200 rounded-lg hover:border-blue-400 hover:shadow-md transition-all"
                  >
                    <Icon className="w-8 h-8" style={{ color: config.defaultColor }} />
                    <span className="text-sm font-medium">{config.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Canvas */}
        <div className="bg-white rounded-lg shadow-md p-4">
          <div
            ref={canvasRef}
            className="relative bg-gray-50 border-2 border-gray-200 rounded-lg overflow-hidden"
            style={{ minHeight: '800px', position: 'relative' }}
            onClick={() => {
              setSelectedNode(null);
              setConnectingFrom(null);
            }}
          >
            {/* Connection Lines */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ zIndex: 1 }}>
              <defs>
                <marker
                  id="arrowhead"
                  markerWidth="10"
                  markerHeight="10"
                  refX="9"
                  refY="3"
                  orient="auto"
                >
                  <polygon points="0 0, 10 3, 0 6" fill="#374151" />
                </marker>
              </defs>
              {connections.map((conn, idx) => {
                const fromNode = nodes.find(n => n.id === conn.from);
                const toNode = nodes.find(n => n.id === conn.to);
                if (!fromNode || !toNode) return null;

                const { fromX, fromY, toX, toY, angle } = getArrowPath(fromNode, toNode);
                const midX = (fromX + toX) / 2;
                const midY = (fromY + toY) / 2;

                return (
                  <g key={idx}>
                    <line
                      x1={fromX}
                      y1={fromY}
                      x2={toX}
                      y2={toY}
                      stroke="#374151"
                      strokeWidth="2"
                      markerEnd="url(#arrowhead)"
                    />
                    {conn.label && (
                      <g>
                        <rect
                          x={midX - 30}
                          y={midY - 12}
                          width="60"
                          height="24"
                          fill="white"
                          stroke="#374151"
                          strokeWidth="1"
                          rx="4"
                        />
                        <text
                          x={midX}
                          y={midY}
                          textAnchor="middle"
                          dominantBaseline="middle"
                          className="text-xs font-semibold"
                          fill="#374151"
                        >
                          {conn.label}
                        </text>
                      </g>
                    )}
                    <circle
                      cx={midX}
                      cy={midY}
                      r="8"
                      fill="white"
                      stroke="#ef4444"
                      strokeWidth="2"
                      className="cursor-pointer pointer-events-auto"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteConnection(conn.from, conn.to);
                      }}
                    >
                      <title>Click to delete connection</title>
                    </circle>
                    <text
                      x={midX}
                      y={midY}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      className="text-xs font-bold pointer-events-none"
                      fill="#ef4444"
                    >
                      ×
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Nodes */}
            <div style={{ position: 'relative', zIndex: 2 }}>
              {nodes.map(node => renderNodeShape(node))}
            </div>

            {/* Helper Text */}
            {connectingFrom && (
              <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-green-500 text-white px-4 py-2 rounded-lg shadow-lg z-50">
                Click on another node to create a connection
              </div>
            )}
          </div>
        </div>

        {/* Instructions */}
        <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="font-semibold text-gray-800 mb-2">How to use:</h3>
          <ul className="text-sm text-gray-700 space-y-1 grid grid-cols-2 gap-x-4">
            <li>• Click "Add Node" to add shapes to the canvas</li>
            <li>• Drag nodes to reposition them</li>
            <li>• Click a node to select it and see action buttons</li>
            <li>• Click the edit icon to modify node text and color</li>
            <li>• Click the arrow icon to start connecting nodes</li>
            <li>• Click the red circle on connections to delete them</li>
            <li>• Click "Export" to download your diagram as JSON</li>
            <li>• Click on empty canvas to deselect</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default FlowDiagram;
