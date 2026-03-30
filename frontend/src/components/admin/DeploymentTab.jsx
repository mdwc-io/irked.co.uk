import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { deploymentApi } from '../../services/api';
import { 
  CheckCircle, XCircle, AlertTriangle, Loader2, RefreshCw, 
  Database, CreditCard, Mail, Shield, Settings, Rocket
} from 'lucide-react';

const DeploymentTab = () => {
  const [checkResult, setCheckResult] = useState(null);
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [newStripeKey, setNewStripeKey] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    runChecks();
  }, []);

  const runChecks = async () => {
    setChecking(true);
    setError('');
    try {
      const [checkData, configData] = await Promise.all([
        deploymentApi.check(),
        deploymentApi.getConfig()
      ]);
      setCheckResult(checkData);
      setConfig(configData);
    } catch (err) {
      setError('Failed to run deployment checks');
    } finally {
      setChecking(false);
      setLoading(false);
    }
  };

  const handleUpdateStripe = async () => {
    if (!newStripeKey) return;
    setSaving(true);
    setError('');
    try {
      await deploymentApi.prepareProduction({ stripe_api_key: newStripeKey });
      setSuccess('Stripe API key updated');
      setNewStripeKey('');
      await runChecks();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message || 'Failed to update Stripe key');
    } finally {
      setSaving(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'ok':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-amber-500" />;
      case 'error':
        return <XCircle className="w-5 h-5 text-red-500" />;
      default:
        return <AlertTriangle className="w-5 h-5 text-gray-400" />;
    }
  };

  const getCheckIcon = (checkName) => {
    switch (checkName) {
      case 'database':
        return <Database className="w-5 h-5" />;
      case 'stripe':
        return <CreditCard className="w-5 h-5" />;
      case 'email':
        return <Mail className="w-5 h-5" />;
      case 'google_oauth':
        return <Shield className="w-5 h-5" />;
      case 'environment':
        return <Settings className="w-5 h-5" />;
      default:
        return <Settings className="w-5 h-5" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 text-[#B8860B] animate-spin" />
      </div>
    );
  }

  return (
    <div data-testid="deployment-tab">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold font-sans">Deployment readiness</h2>
          <p className="text-gray-600 font-serif">
            Check your configuration before going live
          </p>
        </div>
        <Button
          variant="outline"
          onClick={runChecks}
          disabled={checking}
          className="font-sans"
        >
          {checking ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4 mr-2" />
          )}
          Refresh
        </Button>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-red-600 bg-red-50 p-3 rounded-lg mb-4">
          <XCircle className="w-5 h-5" />
          <span className="font-sans text-sm">{error}</span>
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 text-green-600 bg-green-50 p-3 rounded-lg mb-4">
          <CheckCircle className="w-5 h-5" />
          <span className="font-sans text-sm">{success}</span>
        </div>
      )}

      {/* Overall Status */}
      {checkResult && (
        <Card className={`border-2 mb-6 ${
          checkResult.overall_status === 'ready' ? 'border-green-200 bg-green-50' :
          checkResult.overall_status === 'warning' ? 'border-amber-200 bg-amber-50' :
          'border-red-200 bg-red-50'
        }`}>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className={`w-16 h-16 rounded-full flex items-center justify-center ${
                checkResult.overall_status === 'ready' ? 'bg-green-100' :
                checkResult.overall_status === 'warning' ? 'bg-amber-100' :
                'bg-red-100'
              }`}>
                {checkResult.overall_status === 'ready' ? (
                  <Rocket className="w-8 h-8 text-green-600" />
                ) : checkResult.overall_status === 'warning' ? (
                  <AlertTriangle className="w-8 h-8 text-amber-600" />
                ) : (
                  <XCircle className="w-8 h-8 text-red-600" />
                )}
              </div>
              <div>
                <h3 className="text-xl font-bold font-sans">
                  {checkResult.overall_status === 'ready' ? 'Ready for production' :
                   checkResult.overall_status === 'warning' ? 'Ready with warnings' :
                   'Not ready for production'}
                </h3>
                <p className="text-gray-600 font-sans">
                  {checkResult.ready_for_production 
                    ? 'All systems are configured correctly'
                    : `${checkResult.issues?.length || 0} issues, ${checkResult.warnings?.length || 0} warnings`}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Check Details */}
      <div className="grid md:grid-cols-2 gap-4 mb-6">
        {checkResult && Object.entries(checkResult.checks || {}).map(([key, check]) => (
          <Card key={key} className="border-2">
            <CardContent className="pt-6">
              <div className="flex items-start gap-3">
                <div className={`p-2 rounded-lg ${
                  check.status === 'ok' ? 'bg-green-100 text-green-600' :
                  check.status === 'warning' ? 'bg-amber-100 text-amber-600' :
                  'bg-red-100 text-red-600'
                }`}>
                  {getCheckIcon(key)}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold font-sans capitalize">
                      {key.replace('_', ' ')}
                    </h4>
                    {getStatusIcon(check.status)}
                  </div>
                  <p className="text-sm text-gray-600 font-sans mt-1">
                    {check.message}
                  </p>
                  {check.is_live !== undefined && (
                    <Badge className={`mt-2 ${check.is_live ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'} font-sans`}>
                      {check.is_live ? 'LIVE MODE' : 'TEST MODE'}
                    </Badge>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Issues and Warnings */}
      {checkResult && (checkResult.issues?.length > 0 || checkResult.warnings?.length > 0) && (
        <Card className="border-2 mb-6">
          <CardHeader>
            <CardTitle className="font-sans">Action required</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {checkResult.issues?.map((issue, idx) => (
              <div key={`issue-${idx}-${issue.slice(0, 20)}`} className="flex items-center gap-2 text-red-600">
                <XCircle className="w-4 h-4 flex-shrink-0" />
                <span className="font-sans text-sm">{issue}</span>
              </div>
            ))}
            {checkResult.warnings?.map((warning, idx) => (
              <div key={`warning-${idx}-${warning.slice(0, 20)}`} className="flex items-center gap-2 text-amber-600">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span className="font-sans text-sm">{warning}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Update Stripe Key */}
      <Card className="border-2">
        <CardHeader>
          <CardTitle className="font-sans">Update Stripe API key</CardTitle>
          <CardDescription className="font-serif">
            Switch from test mode to live mode for production
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <Label className="font-sans">Current key</Label>
              <Input
                value={config?.stripe?.key_preview || 'Not set'}
                disabled
                className="mt-1 font-mono text-sm"
              />
            </div>
            <div>
              <Label className="font-sans">New Stripe secret key</Label>
              <div className="flex gap-2 mt-1">
                <Input
                  type="password"
                  value={newStripeKey}
                  onChange={(e) => setNewStripeKey(e.target.value)}
                  placeholder="sk_live_..."
                  className="flex-1 font-mono"
                />
                <Button
                  onClick={handleUpdateStripe}
                  disabled={saving || !newStripeKey}
                  className="bg-[#B8860B] hover:bg-[#8B6914] text-white font-sans"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    'Update'
                  )}
                </Button>
              </div>
              <p className="text-xs text-gray-500 mt-1 font-sans">
                Use <code className="bg-gray-100 px-1 rounded">sk_live_</code> prefix for production
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default DeploymentTab;
