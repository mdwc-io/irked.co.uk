import React from 'react';
import { Label } from '../../ui/label';

const EmailPreview = ({ showPreview, previewHtml }) => {
  if (!showPreview || !previewHtml) return null;

  return (
    <div className="pt-4 border-t">
      <Label className="font-sans mb-2 block">Email preview</Label>
      <div className="border rounded-lg overflow-hidden">
        <iframe
          srcDoc={previewHtml}
          title="Email Preview"
          className="w-full h-96 bg-gray-50"
          data-testid="email-preview-iframe"
        />
      </div>
    </div>
  );
};

export default EmailPreview;
