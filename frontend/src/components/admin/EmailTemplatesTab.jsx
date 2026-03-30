import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Label } from '../ui/label';
import { Switch } from '../ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { useToast } from '../../hooks/use-toast';
import { emailTemplatesApi } from '../../services/api';
import { Mail, AlertCircle, CheckCircle, Loader2, Palette, Code, Blocks } from 'lucide-react';

// Import extracted sub-components
import {
  TemplateList,
  SimpleEditor,
  HtmlEditor,
  VisualBuilderTab,
  TemplateActions,
  EmailPreview,
  DragDropBuilder
} from './email';

const EmailTemplatesTab = () => {
  const { toast } = useToast();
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
  const [editorMode, setEditorMode] = useState('simple');
  const [showDragDropBuilder, setShowDragDropBuilder] = useState(false);
  const [builderReady, setBuilderReady] = useState(false);
  
  const emailEditorRef = useRef(null);

  // Memoize editor options to avoid recreating on each render
  const editorOptions = useMemo(() => ({
    displayMode: 'email',
    features: {
      textEditor: {
        spellChecker: true
      }
    },
    appearance: {
      theme: 'light',
      panels: {
        tools: {
          dock: 'left'
        }
      }
    },
    tools: {
      image: {
        enabled: true
      }
    },
    mergeTags: [
      { name: 'Site name', value: '{site_name}' },
      { name: 'User name', value: '{user_name}' },
      { name: 'Site URL', value: '{site_url}' },
      { name: 'Button text', value: '{button_text}' }
    ]
  }), []);

  const fetchTemplates = useCallback(async () => {
    setLoading(true);
    try {
      const data = await emailTemplatesApi.getAll();
      setTemplates(data);
    } catch (err) {
      setError('Failed to load email templates');
      toast({ title: 'Failed to load email templates', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  const handleSelectTemplate = useCallback((template) => {
    setSelectedTemplate(template);
    setEditingTemplate({ ...template });
    setShowPreview(false);
    setShowDragDropBuilder(false);
    setBuilderReady(false);
    setError('');
    setSuccess('');
  }, []);

  const handlePreview = useCallback(async () => {
    if (!selectedTemplate) return;
    try {
      const data = await emailTemplatesApi.preview(selectedTemplate.template_id);
      setPreviewHtml(data.html);
      setShowPreview(true);
    } catch (err) {
      setError('Failed to generate preview');
      toast({ title: 'Failed to generate preview', variant: 'destructive' });
    }
  }, [selectedTemplate, toast]);

  const handleSave = useCallback(async () => {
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
      toast({ title: 'Failed to save template', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  }, [selectedTemplate, editingTemplate, toast]);

  const handleReset = useCallback(async () => {
    if (!selectedTemplate) return;
    if (!window.confirm('Reset this template to default? Your customisations will be lost.')) return;
    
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
      toast({ title: 'Failed to reset template', variant: 'destructive' });
    }
  }, [selectedTemplate, toast]);

  const handleSendTest = useCallback(async () => {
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
      toast({ title: 'Failed to send test email', variant: 'destructive' });
    } finally {
      setSendingTest(false);
    }
  }, [selectedTemplate, testEmail, toast]);

  const updateField = useCallback((field, value) => {
    setEditingTemplate(prev => ({ ...prev, [field]: value }));
  }, []);

  // Drag and drop builder handlers
  const onEditorLoad = useCallback(() => {
    setBuilderReady(true);
    if (editingTemplate?.builder_design) {
      try {
        const design = JSON.parse(editingTemplate.builder_design);
        emailEditorRef.current?.editor?.loadDesign(design);
      } catch (e) {
        // No valid design to load
      }
    }
  }, [editingTemplate?.builder_design]);

  const onEditorReady = useCallback(() => {
    setBuilderReady(true);
  }, []);

  const exportHtmlFromBuilder = useCallback(() => {
    emailEditorRef.current?.editor?.exportHtml((data) => {
      const { design, html } = data;
      updateField('builder_design', JSON.stringify(design));
      updateField('custom_html', html);
      setSuccess('Design exported! Click Save to keep your changes.');
      setTimeout(() => setSuccess(''), 3000);
    });
  }, [updateField]);

  const openDragDropBuilder = useCallback(() => {
    setShowDragDropBuilder(true);
    setBuilderReady(false);
  }, []);

  const closeDragDropBuilder = useCallback(() => {
    setShowDragDropBuilder(false);
    setBuilderReady(false);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 text-[#B8860B] animate-spin" />
      </div>
    );
  }

  // Full-screen drag-and-drop builder modal
  if (showDragDropBuilder && selectedTemplate) {
    return (
      <DragDropBuilder
        editorRef={emailEditorRef}
        selectedTemplate={selectedTemplate}
        builderReady={builderReady}
        editorOptions={editorOptions}
        onEditorLoad={onEditorLoad}
        onEditorReady={onEditorReady}
        onExport={exportHtmlFromBuilder}
        onClose={closeDragDropBuilder}
      />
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
        <TemplateList
          templates={templates}
          selectedTemplate={selectedTemplate}
          onSelectTemplate={handleSelectTemplate}
        />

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
                      data-testid="template-enabled-switch"
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Editor Mode Tabs */}
                <Tabs value={editorMode} onValueChange={setEditorMode} className="w-full">
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="simple" className="font-sans" data-testid="simple-editor-tab">
                      <Palette className="w-4 h-4 mr-2" />
                      Simple
                    </TabsTrigger>
                    <TabsTrigger value="builder" className="font-sans" data-testid="builder-tab">
                      <Blocks className="w-4 h-4 mr-2" />
                      Visual builder
                    </TabsTrigger>
                    <TabsTrigger value="html" className="font-sans" data-testid="html-editor-tab">
                      <Code className="w-4 h-4 mr-2" />
                      HTML
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="simple" className="mt-4">
                    <SimpleEditor
                      template={selectedTemplate}
                      editingTemplate={editingTemplate}
                      onFieldUpdate={updateField}
                    />
                  </TabsContent>

                  <TabsContent value="builder" className="mt-4">
                    <VisualBuilderTab
                      editingTemplate={editingTemplate}
                      onOpenBuilder={openDragDropBuilder}
                    />
                  </TabsContent>

                  <TabsContent value="html" className="mt-4">
                    <HtmlEditor
                      editingTemplate={editingTemplate}
                      onFieldUpdate={updateField}
                    />
                  </TabsContent>
                </Tabs>

                {/* Actions */}
                <TemplateActions
                  selectedTemplate={selectedTemplate}
                  saving={saving}
                  sendingTest={sendingTest}
                  testEmail={testEmail}
                  onTestEmailChange={setTestEmail}
                  onSave={handleSave}
                  onPreview={handlePreview}
                  onReset={handleReset}
                  onSendTest={handleSendTest}
                />

                {/* Preview */}
                <EmailPreview showPreview={showPreview} previewHtml={previewHtml} />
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
