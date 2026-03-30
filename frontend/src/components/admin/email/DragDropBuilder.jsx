import React from 'react';
import EmailEditor from 'react-email-editor';
import { Button } from '../../ui/button';
import { Badge } from '../../ui/badge';
import { Blocks, Save, X, Loader2 } from 'lucide-react';

const DragDropBuilder = ({
  editorRef,
  selectedTemplate,
  builderReady,
  editorOptions,
  onEditorLoad,
  onEditorReady,
  onExport,
  onClose
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-white" data-testid="email-builder-modal">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b bg-gray-50">
        <div className="flex items-center gap-3">
          <Blocks className="w-5 h-5 text-[#B8860B]" />
          <span className="font-bold font-sans">Visual email builder</span>
          <Badge className="bg-amber-100 text-amber-800 text-xs font-sans">
            {selectedTemplate?.name}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={onExport}
            disabled={!builderReady}
            className="bg-[#B8860B] hover:bg-[#8B6914] text-white font-sans"
            data-testid="export-design-btn"
          >
            <Save className="w-4 h-4 mr-2" />
            Export design
          </Button>
          <Button
            variant="outline"
            onClick={onClose}
            className="font-sans"
            data-testid="close-builder-btn"
          >
            <X className="w-4 h-4 mr-2" />
            Close
          </Button>
        </div>
      </div>
      
      {/* Editor */}
      <div className="h-[calc(100vh-60px)]">
        {!builderReady && (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <Loader2 className="w-8 h-8 text-[#B8860B] animate-spin mx-auto mb-2" />
              <p className="text-gray-600 font-sans">Loading visual builder...</p>
            </div>
          </div>
        )}
        <EmailEditor
          ref={editorRef}
          onLoad={onEditorLoad}
          onReady={onEditorReady}
          minHeight="calc(100vh - 60px)"
          options={editorOptions}
        />
      </div>
    </div>
  );
};

export default DragDropBuilder;
