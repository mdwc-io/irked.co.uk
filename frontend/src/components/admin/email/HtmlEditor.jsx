import React from 'react';
import { Textarea } from '../../ui/textarea';
import { Label } from '../../ui/label';
import { Badge } from '../../ui/badge';
import { Button } from '../../ui/button';
import { Code } from 'lucide-react';

const HTML_PLACEHOLDER = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: sans-serif; margin: 0; padding: 20px; background: #f5f5f5; }
    .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 8px; }
    .header { background: {header_color}; color: white; padding: 24px; text-align: center; }
    .body { padding: 32px; }
    .button { display: inline-block; background: {button_color}; color: white; padding: 14px 28px; border-radius: 6px; text-decoration: none; }
    .footer { background: #f3f4f6; padding: 24px; text-align: center; color: #6b7280; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>{site_name}</h1>
    </div>
    <div class="body">
      <p>Hello {user_name},</p>
      <p>Your custom content here...</p>
      <a href="{site_url}" class="button">{button_text}</a>
    </div>
    <div class="footer">
      <p>{footer_text}</p>
    </div>
  </div>
</body>
</html>`;

const HtmlEditor = ({ editingTemplate, onFieldUpdate }) => {
  if (!editingTemplate) return null;

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between mb-2">
          <Label className="font-sans flex items-center gap-2">
            <Code className="w-4 h-4" />
            Custom HTML template
          </Label>
          {editingTemplate.custom_html && (
            <Badge className="bg-purple-100 text-purple-800 text-xs font-sans">Custom HTML active</Badge>
          )}
        </div>
        <Textarea
          value={editingTemplate.custom_html || ''}
          onChange={(e) => onFieldUpdate('custom_html', e.target.value)}
          placeholder={HTML_PLACEHOLDER}
          className="mt-1 font-mono text-sm min-h-[400px]"
          rows={20}
          data-testid="custom-html-textarea"
        />
        <div className="flex items-center justify-between mt-2">
          <p className="text-xs text-gray-500 font-sans">
            Available variables: {'{'}site_name{'}'}, {'{'}site_url{'}'}, {'{'}user_name{'}'}, {'{'}header_color{'}'}, {'{'}button_color{'}'}, {'{'}button_text{'}'}, {'{'}footer_text{'}'}
          </p>
          {editingTemplate.custom_html && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onFieldUpdate('custom_html', '')}
              className="text-red-600 font-sans text-xs"
              data-testid="clear-html-btn"
            >
              Clear custom HTML
            </Button>
          )}
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mt-3">
          <p className="text-sm text-amber-800 font-sans">
            <strong>Note:</strong> When custom HTML is set, the simple editor settings (colours, button text, footer) are ignored. 
            Clear the custom HTML to use the simple editor again.
          </p>
        </div>
      </div>
    </div>
  );
};

export default HtmlEditor;
