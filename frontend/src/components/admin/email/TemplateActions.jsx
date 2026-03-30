import React from 'react';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { Label } from '../../ui/label';
import { Save, Eye, RotateCcw, Send, Loader2 } from 'lucide-react';

const TemplateActions = ({
  selectedTemplate,
  saving,
  sendingTest,
  testEmail,
  onTestEmailChange,
  onSave,
  onPreview,
  onReset,
  onSendTest
}) => {
  return (
    <>
      {/* Main Actions */}
      <div className="flex flex-wrap gap-2 pt-4 border-t">
        <Button
          onClick={onSave}
          disabled={saving}
          className="bg-[#B8860B] hover:bg-[#8B6914] text-white font-sans"
          data-testid="save-template-btn"
        >
          {saving ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <Save className="w-4 h-4 mr-2" />
          )}
          Save changes
        </Button>
        <Button
          variant="outline"
          onClick={onPreview}
          className="font-sans"
          data-testid="preview-btn"
        >
          <Eye className="w-4 h-4 mr-2" />
          Preview
        </Button>
        {selectedTemplate?.customized && (
          <Button
            variant="ghost"
            onClick={onReset}
            className="font-sans text-gray-600"
            data-testid="reset-btn"
          >
            <RotateCcw className="w-4 h-4 mr-2" />
            Reset to default
          </Button>
        )}
      </div>

      {/* Test Email */}
      <div className="pt-4 border-t">
        <Label className="font-sans mb-2 block">Send test email</Label>
        <div className="flex gap-2">
          <Input
            type="email"
            value={testEmail}
            onChange={(e) => onTestEmailChange(e.target.value)}
            placeholder="your@email.com"
            className="flex-1 font-sans"
            data-testid="test-email-input"
          />
          <Button
            onClick={onSendTest}
            disabled={sendingTest || !testEmail}
            variant="outline"
            className="font-sans"
            data-testid="send-test-btn"
          >
            {sendingTest ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <Send className="w-4 h-4 mr-2" />
                Send
              </>
            )}
          </Button>
        </div>
      </div>
    </>
  );
};

export default TemplateActions;
