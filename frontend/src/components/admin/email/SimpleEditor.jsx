import React from 'react';
import { Input } from '../../ui/input';
import { Label } from '../../ui/label';
import { Palette } from 'lucide-react';

const SimpleEditor = ({ template, editingTemplate, onFieldUpdate }) => {
  if (!editingTemplate) return null;

  return (
    <div className="space-y-4">
      {/* Subject */}
      <div>
        <Label className="font-sans">Subject line</Label>
        <Input
          value={editingTemplate.subject || ''}
          onChange={(e) => onFieldUpdate('subject', e.target.value)}
          placeholder="Email subject"
          className="mt-1 font-sans"
          data-testid="email-subject-input"
        />
        <p className="text-xs text-gray-500 mt-1 font-sans">
          Variables: {template?.variables?.join(', ')}
        </p>
      </div>

      {/* Colors */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label className="font-sans flex items-center gap-2">
            <Palette className="w-4 h-4" />
            Header colour
          </Label>
          <div className="flex items-center gap-2 mt-1">
            <Input
              type="color"
              value={editingTemplate.header_color || '#B8860B'}
              onChange={(e) => onFieldUpdate('header_color', e.target.value)}
              className="w-12 h-9 p-1 cursor-pointer"
              data-testid="header-color-input"
            />
            <Input
              value={editingTemplate.header_color || '#B8860B'}
              onChange={(e) => onFieldUpdate('header_color', e.target.value)}
              className="flex-1 font-mono text-sm"
            />
          </div>
        </div>
        <div>
          <Label className="font-sans flex items-center gap-2">
            <Palette className="w-4 h-4" />
            Button colour
          </Label>
          <div className="flex items-center gap-2 mt-1">
            <Input
              type="color"
              value={editingTemplate.button_color || '#B8860B'}
              onChange={(e) => onFieldUpdate('button_color', e.target.value)}
              className="w-12 h-9 p-1 cursor-pointer"
              data-testid="button-color-input"
            />
            <Input
              value={editingTemplate.button_color || '#B8860B'}
              onChange={(e) => onFieldUpdate('button_color', e.target.value)}
              className="flex-1 font-mono text-sm"
            />
          </div>
        </div>
      </div>

      {/* Button Text */}
      <div>
        <Label className="font-sans">Button text</Label>
        <Input
          value={editingTemplate.button_text || ''}
          onChange={(e) => onFieldUpdate('button_text', e.target.value)}
          placeholder="Call to action button text"
          className="mt-1 font-sans"
          data-testid="button-text-input"
        />
      </div>

      {/* Footer Text */}
      <div>
        <Label className="font-sans">Footer text</Label>
        <Input
          value={editingTemplate.footer_text || ''}
          onChange={(e) => onFieldUpdate('footer_text', e.target.value)}
          placeholder="Footer message"
          className="mt-1 font-sans"
          data-testid="footer-text-input"
        />
      </div>
    </div>
  );
};

export default SimpleEditor;
