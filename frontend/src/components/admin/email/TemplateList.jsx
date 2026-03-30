import React from 'react';
import { Badge } from '../../ui/badge';
import { Mail } from 'lucide-react';

const TemplateList = ({ templates, selectedTemplate, onSelectTemplate }) => {
  return (
    <div className="space-y-2">
      <h3 className="font-bold text-sm text-gray-700 mb-3 font-sans">Available templates</h3>
      {templates.map((template) => (
        <button
          key={template.template_id}
          onClick={() => onSelectTemplate(template)}
          data-testid={`template-${template.template_id}`}
          className={`w-full text-left p-3 rounded-lg border-2 transition-all ${
            selectedTemplate?.template_id === template.template_id
              ? 'border-[#B8860B] bg-amber-50'
              : 'border-gray-200 hover:border-gray-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-gray-500" />
              <span className="font-medium font-sans text-sm">{template.name}</span>
            </div>
            {template.customized && (
              <Badge className="bg-blue-100 text-blue-800 text-xs font-sans">Edited</Badge>
            )}
          </div>
          <p className="text-xs text-gray-500 mt-1 font-sans truncate">
            {template.description}
          </p>
        </button>
      ))}
    </div>
  );
};

export default TemplateList;
