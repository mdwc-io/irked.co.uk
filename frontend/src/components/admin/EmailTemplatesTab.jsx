import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { Switch } from '../ui/switch';
import { Textarea } from '../ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { emailTemplatesApi } from '../../services/api';
import { 
  Mail, AlertCircle, CheckCircle, Loader2, Eye, RotateCcw, Send, Save, Palette, Code
} from 'lucide-react';

const EmailTemplatesTab = () => {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [previewHtml, setPreviewHtml] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editorMode, setEditorMode] = useState('simple'); // 'simple' or 'html'

  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    setLoading(true);
    try {
      const data = await emailTemplatesApi.getAll();
      setTemplates(data);
    } catch (err) {
      setError('Failed to load email templates');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectTemplate = (template) => {
    setSelectedTemplate(template);
    setEditingTemplate({ ...template });
    setShowPreview(false);
    setError('');
    setSuccess('');
  };

  const handlePreview = async () => {
    if (!selectedTemplate) return;
    try {
      const data = await emailTemplatesApi.preview(selectedTemplate.template_id);
      setPreviewHtml(data.html);
      setShowPreview(true);
    } catch (err) {
      setError('Failed to generate preview');
    }
  };

  const handleSave = async () => {
    if (!selectedTemplate || !editingTemplate) return;
    setSaving(true);
    setError('');
    try {
      const updated = await emailTemplatesApi.update(
        selectedTemplate.template_id,
        editingTemplate
      );
      setTemplates(prev => prev.map(t => 
        t.template_id === updated.template_id ? updated : t
      ));
      setSelectedTemplate(updated);
      setSuccess('Template saved successfully');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message || 'Failed to save template');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!selectedTemplate) return;
    if (!window.confirm('Reset this template to default? Your customizations will be lost.')) return;
    
    try {
      const data = await emailTemplatesApi.reset(selectedTemplate.template_id);
      setTemplates(prev => prev.map(t => 
        t.template_id === data.template_id ? data : t
      ));
      setSelectedTemplate(data);
      setEditingTemplate({ ...data });
      setSuccess('Template reset to default');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError('Failed to reset template');
    }
  };

  const handleSendTest = async () => {
    if (!selectedTemplate || !testEmail) return;
    setSendingTest(true);
    setError('');
    try {
      const result = await emailTemplatesApi.sendTest(selectedTemplate.template_id, testEmail);
      if (result.status === 'success') {
        setSuccess(`Test email sent to ${testEmail}`);
      } else {
        setError(result.message || 'Failed to send test email');
      }
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message || 'Failed to send test email');
    } finally {
      setSendingTest(false);
    }
  };

  const updateField = (field, value) => {
    setEditingTemplate(prev => ({ ...prev, [field]: value }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 text-[#B8860B] animate-spin" />
      </div>
    );
  }

  return (
    <div data-testid="email-templates-tab">
      <h2 className="text-2xl font-bold mb-6 font-sans">Email templates</h2>
      <p className="text-gray-600 mb-6 font-serif">
        Customise the emails sent to your users for various actions.
      </p>

      {error && (
        <div className="flex items-center gap-2 text-red-600 bg-red-50 p-3 rounded-lg mb-4">
          <AlertCircle className="w-5 h-5" />
          <span className="font-sans text-sm">{error}</span>
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 text-green-600 bg-green-50 p-3 rounded-lg mb-4">
          <CheckCircle className="w-5 h-5" />
          <span className="font-sans text-sm">{success}</span>
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-6">
        {/* Template List */}
        <div className="space-y-2">
          <h3 className="font-bold text-sm text-gray-700 mb-3 font-sans">Available templates</h3>
          {templates.map((template) => (
            <button
              key={template.template_id}
              onClick={() => handleSelectTemplate(template)}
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

        {/* Template Editor */}
        <div className="md:col-span-2">
          {selectedTemplate && editingTemplate ? (
            <Card className="border-2">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="font-sans">{selectedTemplate.name}</CardTitle>
                    <CardDescription className="font-serif">
                      {selectedTemplate.description}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Label className="text-sm font-sans">Enabled</Label>
                    <Switch
                      checked={editingTemplate.enabled}
                      onCheckedChange={(checked) => updateField('enabled', checked)}
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Editor Mode Tabs */}
                <Tabs value={editorMode} onValueChange={setEditorMode} className="w-full">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="simple" className="font-sans">
                      <Palette className="w-4 h-4 mr-2" />
                      Simple editor
                    </TabsTrigger>
                    <TabsTrigger value="html" className="font-sans">
                      <Code className="w-4 h-4 mr-2" />
                      HTML editor
                    </TabsTrigger>
                  </TabsList>

                  {/* Simple Editor */}
                  <TabsContent value="simple" className="space-y-4 mt-4">
                    {/* Subject */}
                    <div>
                      <Label className="font-sans">Subject line</Label>
                      <Input
                        value={editingTemplate.subject || ''}
                        onChange={(e) => updateField('subject', e.target.value)}
                        placeholder="Email subject"
                        className="mt-1 font-sans"
                      />
                      <p className="text-xs text-gray-500 mt-1 font-sans">
                        Variables: {selectedTemplate.variables?.join(', ')}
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
                            onChange={(e) => updateField('header_color', e.target.value)}
                            className="w-12 h-9 p-1 cursor-pointer"
                          />
                          <Input
                            value={editingTemplate.header_color || '#B8860B'}
                            onChange={(e) => updateField('header_color', e.target.value)}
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
                            onChange={(e) => updateField('button_color', e.target.value)}
                            className="w-12 h-9 p-1 cursor-pointer"
                          />
                          <Input
                            value={editingTemplate.button_color || '#B8860B'}
                            onChange={(e) => updateField('button_color', e.target.value)}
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
                        onChange={(e) => updateField('button_text', e.target.value)}
                        placeholder="Call to action button text"
                        className="mt-1 font-sans"
                      />
                    </div>

                    {/* Footer Text */}
                    <div>
                      <Label className="font-sans">Footer text</Label>
                      <Input
                        value={editingTemplate.footer_text || ''}
                        onChange={(e) => updateField('footer_text', e.target.value)}
                        placeholder="Footer message"
                        className="mt-1 font-sans"
                      />
                    </div>
                  </TabsContent>

                  {/* HTML Editor */}
                  <TabsContent value="html" className="space-y-4 mt-4">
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
                        onChange={(e) => updateField('custom_html', e.target.value)}
                        placeholder={`<!DOCTYPE html>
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
</html>`}
                        className="mt-1 font-mono text-sm min-h-[400px]"
                        rows={20}
                      />
                      <div className="flex items-center justify-between mt-2">
                        <p className="text-xs text-gray-500 font-sans">
                          Available variables: {'{'}site_name{'}'}, {'{'}site_url{'}'}, {'{'}user_name{'}'}, {'{'}header_color{'}'}, {'{'}button_color{'}'}, {'{'}button_text{'}'}, {'{'}footer_text{'}'}
                        </p>
                        {editingTemplate.custom_html && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => updateField('custom_html', '')}
                            className="text-red-600 font-sans text-xs"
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
                  </TabsContent>
                </Tabs>

                {/* Actions */}
                <div className="flex flex-wrap gap-2 pt-4 border-t">
                  <Button
                    onClick={handleSave}
                    disabled={saving}
                    className="bg-[#B8860B] hover:bg-[#8B6914] text-white font-sans"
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
                    onClick={handlePreview}
                    className="font-sans"
                  >
                    <Eye className="w-4 h-4 mr-2" />
                    Preview
                  </Button>
                  {selectedTemplate.customized && (
                    <Button
                      variant="ghost"
                      onClick={handleReset}
                      className="font-sans text-gray-600"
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
                      onChange={(e) => setTestEmail(e.target.value)}
                      placeholder="your@email.com"
                      className="flex-1 font-sans"
                    />
                    <Button
                      onClick={handleSendTest}
                      disabled={sendingTest || !testEmail}
                      variant="outline"
                      className="font-sans"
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

                {/* Preview */}
                {showPreview && previewHtml && (
                  <div className="pt-4 border-t">
                    <Label className="font-sans mb-2 block">Email preview</Label>
                    <div className="border rounded-lg overflow-hidden">
                      <iframe
                        srcDoc={previewHtml}
                        title="Email Preview"
                        className="w-full h-96 bg-gray-50"
                      />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card className="border-2">
              <CardContent className="py-12 text-center">
                <Mail className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-600 font-sans">Select a template to edit</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default EmailTemplatesTab;
