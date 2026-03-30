import React from 'react';
import { Button } from '../../ui/button';
import { Blocks, CheckCircle } from 'lucide-react';

const VisualBuilderTab = ({ editingTemplate, onOpenBuilder }) => {
  return (
    <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
      <Blocks className="w-12 h-12 text-[#B8860B] mx-auto mb-4" />
      <h3 className="font-bold font-sans mb-2">Visual drag-and-drop builder</h3>
      <p className="text-gray-600 font-serif mb-6 max-w-md mx-auto">
        Design beautiful emails visually by dragging and dropping components. 
        No coding required.
      </p>
      <Button
        onClick={onOpenBuilder}
        className="bg-[#B8860B] hover:bg-[#8B6914] text-white font-sans"
        data-testid="open-visual-builder-btn"
      >
        <Blocks className="w-4 h-4 mr-2" />
        Open visual builder
      </Button>
      
      {editingTemplate?.builder_design && (
        <div className="mt-4 p-3 bg-green-50 rounded-lg">
          <p className="text-sm text-green-700 font-sans flex items-center justify-center gap-2">
            <CheckCircle className="w-4 h-4" />
            Visual design saved. Open builder to edit.
          </p>
        </div>
      )}
    </div>
  );
};

export default VisualBuilderTab;
